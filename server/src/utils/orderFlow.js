const Order = require('../models/Order');
const Seller = require('../models/Seller');
const Payout = require('../models/Payout');
const { changeStock } = require('./stock');
const { getSettings } = require('./settings');
const notify = require('./notify');

const pushStatus = (order, status, note) => {
  order.status = status;
  order.statusHistory.push({ status, note });
};

const STATUS_LABEL = {
  placed: 'placed', confirmed: 'confirmed by the seller', packed: 'packed and ready for pickup',
  out_for_delivery: 'out for delivery', delivered: 'delivered', cancelled: 'cancelled',
  return_requested: 'return requested', return_approved: 'return approved', return_rejected: 'return rejected',
  returned: 'returned',
};

async function notifyCustomer(order, extra = '') {
  await notify(order.customer, `Order ${STATUS_LABEL[order.status] || order.status}`,
    `Your order #${String(order._id).slice(-6).toUpperCase()} is ${STATUS_LABEL[order.status] || order.status}. ${extra}`.trim(),
    'order', `/orders/${order._id}`);
}

// Put stock back for every item of an order
async function restoreStock(order, reason, userId) {
  for (const it of order.items) {
    await changeStock(it.product, it.quantity, reason, { order: order._id, user: userId });
  }
}

// Create seller payouts when an order is delivered
async function createPayouts(order) {
  const settings = await getSettings();
  const bySeller = {};
  for (const it of order.items) {
    const key = String(it.seller);
    bySeller[key] = (bySeller[key] || 0) + it.price * it.quantity;
  }
  for (const [sellerId, gross] of Object.entries(bySeller)) {
    const seller = await Seller.findOne({ user: sellerId });
    const rate = seller && seller.commissionRate != null ? seller.commissionRate : settings.commissionRate;
    const sellerDiscount = order.coupon?.scope === 'seller' && String(order.coupon.seller) === sellerId
      ? Math.min(order.coupon.discountAmount || 0, gross)
      : 0;
    const adjustedGross = +(gross - sellerDiscount).toFixed(2);
    const commission = +(adjustedGross * rate / 100).toFixed(2);
    await Payout.create({
      seller: sellerId, order: order._id, gross: adjustedGross, commissionRate: rate, commission,
      amount: +(adjustedGross - commission).toFixed(2),
    });
    await notify(sellerId, 'Earnings added', `Order #${String(order._id).slice(-6).toUpperCase()} delivered. Net earning ₹${(adjustedGross - commission).toFixed(2)}.`, 'payout', '/seller/earnings');
  }
}

async function reversePayouts(order) {
  await Payout.updateMany({ order: order._id, status: 'pending' }, { status: 'reversed' });
}

// Hide OTPs and (optionally) items that belong to other sellers
function shapeOrder(order, role, userId) {
  const o = order.toObject ? order.toObject() : order;
  if (role !== 'customer') { delete o.deliveryOtp; delete o.returnOtp; }
  if (role === 'seller') o.items = o.items.filter((i) => String(i.seller) === String(userId));
  if (role === 'customer' && !['out_for_delivery'].includes(o.status)) delete o.deliveryOtp;
  if (role === 'customer' && o.status !== 'return_approved') delete o.returnOtp;
  return o;
}

module.exports = { pushStatus, notifyCustomer, restoreStock, createPayouts, reversePayouts, shapeOrder, Order };
