// Customer orders
const router = require('express').Router();
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const notify = require('../utils/notify');
const { protect, authorize } = require('../middleware/auth');
const { changeStock } = require('../utils/stock');
const { getSettings } = require('../utils/settings');
const { pushStatus, notifyCustomer, restoreStock, shapeOrder } = require('../utils/orderFlow');
const { isValidIndianMobile, isValidIndianPincode } = require('../utils/validation');
const Coupon = require('../models/Coupon');
const { quoteCoupon, claimCoupon } = require('../utils/coupons');

router.use(protect, authorize('customer'));

const otp = () => String(Math.floor(100000 + Math.random() * 900000));

// POST /api/orders  { addressId | address, paymentMethod }
router.post('/', asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) throw httpError(400, 'Your cart is empty');

  let address = req.body.address;
  if (req.body.addressId) address = req.user.addresses.id(req.body.addressId);
  if (!address || !address.line1) throw httpError(400, 'A delivery address is required');
  address = {
    name: address.name || req.user.name, phone: address.phone || req.user.phone,
    line1: address.line1, city: address.city, state: address.state, pincode: address.pincode,
  };
  if (!isValidIndianMobile(address.phone)) throw httpError(400, 'Enter a valid 10-digit Indian mobile number');
  if (!isValidIndianPincode(address.pincode)) throw httpError(400, 'Enter a valid 6-digit Indian pincode');

  const settings = await getSettings();
  const items = [];
  for (const ci of cart.items) {
    const p = ci.product;
    if (!p || !p.isActive) throw httpError(400, 'Some products in your cart are no longer available');
    items.push({
      product: p._id, seller: p.seller, name: p.name, image: p.images[0], price: p.price,
      quantity: ci.quantity, variant: ci.variant,
    });
  }
  const itemsTotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const couponCode = String(req.body.couponCode || '').trim();
  const couponQuote = couponCode ? await quoteCoupon(couponCode, items) : null;
  const discountTotal = couponQuote ? couponQuote.discountAmount : 0;
  const shippingFee = itemsTotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const paymentMethod = req.body.paymentMethod === 'online' ? 'online' : 'cod';

  const order = new Order({
    customer: req.user._id, items, shippingAddress: address, paymentMethod,
    paymentStatus: paymentMethod === 'online' ? 'paid' : 'pending', // online payment is simulated
    itemsTotal, discountTotal, shippingFee, total: itemsTotal - discountTotal + shippingFee,
    coupon: couponQuote ? {
      couponId: couponQuote.coupon._id,
      code: couponQuote.coupon.code,
      scope: couponQuote.coupon.scope,
      seller: couponQuote.coupon.seller,
      eligibleAmount: couponQuote.eligibleAmount,
      discountAmount: couponQuote.discountAmount,
    } : undefined,
    deliveryOtp: otp(),
    statusHistory: [{ status: 'placed', note: 'Order placed' }],
  });

  // Reserve stock atomically; roll back if any item fails
  const reserved = [];
  let couponClaimed = false;
  try {
    for (const it of items) {
      const p = await changeStock(it.product, -it.quantity, 'order', { order: order._id, user: req.user._id });
      if (!p) throw httpError(400, `Not enough stock for "${it.name}"`);
      reserved.push(it);
    }
    if (couponQuote) {
      const claimed = await claimCoupon(couponQuote.coupon._id);
      if (!claimed) throw httpError(400, 'This coupon is no longer available. Please try another code.');
      couponClaimed = true;
    }
    await order.save();
  } catch (err) {
    for (const it of reserved) await changeStock(it.product, it.quantity, 'cancel', { order: order._id, user: req.user._id, note: 'Checkout failed' });
    if (couponClaimed) {
      await Coupon.updateOne({ _id: couponQuote.coupon._id, usageCount: { $gt: 0 } }, { $inc: { usageCount: -1 } });
    }
    throw err;
  }

  cart.items = [];
  await cart.save();

  await notifyCustomer(order);
  const sellerIds = [...new Set(items.map((i) => String(i.seller)))];
  for (const s of sellerIds) await notify(s, 'New order', `You received a new order #${String(order._id).slice(-6).toUpperCase()}.`, 'order', '/seller/orders');

  res.status(201).json(shapeOrder(order, 'customer'));
}));

router.get('/', asyncHandler(async (req, res) => {
  const orders = await Order.find({ customer: req.user._id }).sort('-createdAt');
  res.json(orders.map((o) => shapeOrder(o, 'customer')));
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, customer: req.user._id }).populate('deliveryPartner', 'name phone');
  if (!order) throw httpError(404, 'Order not found');
  res.json(shapeOrder(order, 'customer'));
}));

router.put('/:id/cancel', asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
  if (!order) throw httpError(404, 'Order not found');
  if (!['placed', 'confirmed'].includes(order.status)) throw httpError(400, 'This order can no longer be cancelled');
  await restoreStock(order, 'cancel', req.user._id);
  if (order.coupon?.couponId) {
    await Coupon.updateOne({ _id: order.coupon.couponId, usageCount: { $gt: 0 } }, { $inc: { usageCount: -1 } });
  }
  if (order.paymentStatus === 'paid') order.paymentStatus = 'refunded';
  pushStatus(order, 'cancelled', 'Cancelled by customer');
  await order.save();
  await notifyCustomer(order);
  res.json(shapeOrder(order, 'customer'));
}));

router.post('/:id/return', asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
  if (!order) throw httpError(404, 'Order not found');
  if (order.status !== 'delivered') throw httpError(400, 'Only delivered orders can be returned');
  const { returnWindowDays } = await getSettings();
  if (Date.now() - new Date(order.deliveredAt).getTime() > returnWindowDays * 86400000) {
    throw httpError(400, `Return window of ${returnWindowDays} days has passed`);
  }
  if (!req.body.reason) throw httpError(400, 'Please provide a reason for the return');
  order.returnReason = req.body.reason;
  order.returnOtp = otp();
  pushStatus(order, 'return_requested', req.body.reason);
  await order.save();
  await notifyCustomer(order);
  for (const s of new Set(order.items.map((i) => String(i.seller)))) {
    await notify(s, 'Return requested', `Order #${String(order._id).slice(-6).toUpperCase()} has a return request.`, 'order', '/seller/orders');
  }
  res.json(shapeOrder(order, 'customer'));
}));

module.exports = router;
