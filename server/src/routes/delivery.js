const router = require('express').Router();
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { protect, authorize } = require('../middleware/auth');
const { changeStock } = require('../utils/stock');
const { pushStatus, notifyCustomer, createPayouts, reversePayouts, shapeOrder } = require('../utils/orderFlow');

router.use(protect, authorize('delivery'));

// Orders assigned to this delivery partner (deliveries + return pickups)
router.get('/assignments', asyncHandler(async (req, res) => {
  const { scope = 'active' } = req.query;
  const statuses = scope === 'history' ? ['delivered', 'returned'] : ['packed', 'out_for_delivery', 'return_approved'];
  const orders = await Order.find({ deliveryPartner: req.user._id, status: { $in: statuses } })
    .populate('customer', 'name phone').sort('-updatedAt');
  res.json(orders.map((o) => shapeOrder(o, 'delivery')));
}));

// Start delivery
router.put('/:id/start', asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, deliveryPartner: req.user._id });
  if (!order) throw httpError(404, 'Assignment not found');
  if (order.status !== 'packed') throw httpError(400, 'Order is not ready for pickup');
  pushStatus(order, 'out_for_delivery', `Picked up by ${req.user.name}`);
  await order.save();
  await notifyCustomer(order, 'Share the delivery OTP with the delivery partner when you receive it.');
  res.json(shapeOrder(order, 'delivery'));
}));

// Verify OTP -> complete delivery or return pickup
router.post('/:id/verify', asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, deliveryPartner: req.user._id });
  if (!order) throw httpError(404, 'Assignment not found');
  const code = String(req.body.otp || '');

  if (order.status === 'out_for_delivery') {
    if (code !== order.deliveryOtp) throw httpError(400, 'Incorrect delivery OTP');
    pushStatus(order, 'delivered', 'Delivered - OTP verified');
    order.deliveredAt = new Date();
    if (order.paymentMethod === 'cod') order.paymentStatus = 'paid';
    await order.save();
    await createPayouts(order);
    await notifyCustomer(order);
  } else if (order.status === 'return_approved') {
    if (code !== order.returnOtp) throw httpError(400, 'Incorrect return OTP');
    for (const it of order.items) {
      await changeStock(it.product, it.quantity, 'return', { order: order._id, user: req.user._id });
    }
    order.paymentStatus = 'refunded';
    pushStatus(order, 'returned', 'Return picked up - OTP verified');
    await order.save();
    await reversePayouts(order);
    await notifyCustomer(order, 'Your refund has been initiated.');
  } else {
    throw httpError(400, 'Nothing to verify for this order');
  }
  res.json(shapeOrder(order, 'delivery'));
}));

module.exports = router;
