const router = require('express').Router();
const User = require('../models/User');
const Seller = require('../models/Seller');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const Banner = require('../models/Banner');
const Payout = require('../models/Payout');
const StockLog = require('../models/StockLog');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const notify = require('../utils/notify');
const { protect, authorize } = require('../middleware/auth');
const { getSettings, saveSettings } = require('../utils/settings');
const { pushStatus, notifyCustomer, shapeOrder } = require('../utils/orderFlow');

router.use(protect, authorize('admin'));

// ---------- Dashboard ----------
router.get('/dashboard', asyncHandler(async (req, res) => {
  const [users, sellers, pendingSellers, products, lowStock, orders, revenueAgg, byStatus, salesByDay, topProducts, pendingPayout] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Seller.countDocuments({ status: 'approved' }),
    Seller.countDocuments({ status: 'pending' }),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ isActive: true, $expr: { $lte: ['$stock', '$reorderPoint'] } }),
    Order.countDocuments(),
    Order.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: null, revenue: { $sum: '$total' } } }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: new Date(Date.now() - 14 * 86400000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, sales: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $project: { _id: 0, date: '$_id', sales: 1, orders: 1 } }, { $sort: { date: 1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $nin: ['cancelled', 'returned'] } } }, { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, units: { $sum: '$items.quantity' } } },
      { $sort: { units: -1 } }, { $limit: 5 },
    ]),
    Payout.aggregate([{ $match: { status: 'pending' } }, { $group: { _id: null, total: { $sum: '$amount' }, commission: { $sum: '$commission' } } }]),
  ]);
  const commissionEarned = await Payout.aggregate([{ $match: { status: { $ne: 'reversed' } } }, { $group: { _id: null, total: { $sum: '$commission' } } }]);
  res.json({
    customers: users, sellers, pendingSellers, products, lowStock, orders,
    revenue: revenueAgg[0] ? revenueAgg[0].revenue : 0,
    commissionEarned: commissionEarned[0] ? commissionEarned[0].total : 0,
    pendingPayouts: pendingPayout[0] ? pendingPayout[0].total : 0,
    byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })), salesByDay, topProducts,
  });
}));

// ---------- Users ----------
router.get('/users', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const re = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: re }, { email: re }];
  }
  res.json(await User.find(filter).sort('-createdAt'));
}));

router.put('/users/:id/active', asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  if (user.role === 'admin') throw httpError(400, 'Admin accounts cannot be deactivated here');
  user.isActive = !!req.body.isActive;
  await user.save();
  res.json(user);
}));

// ---------- Sellers ----------
router.get('/sellers', asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  res.json(await Seller.find(filter).populate('user', 'name email phone isActive').sort('-createdAt'));
}));

router.put('/sellers/:id', asyncHandler(async (req, res) => {
  const seller = await Seller.findById(req.params.id);
  if (!seller) throw httpError(404, 'Seller not found');
  const { status, commissionRate } = req.body;
  if (status) {
    if (!['pending', 'approved', 'rejected'].includes(status)) throw httpError(400, 'Invalid status');
    seller.status = status;
    await notify(seller.user, `Seller account ${status}`, `Your seller account has been ${status}.`, 'seller', '/seller');
  }
  if (commissionRate !== undefined) seller.commissionRate = commissionRate === '' || commissionRate === null ? null : Number(commissionRate);
  await seller.save();
  res.json(await seller.populate('user', 'name email phone isActive'));
}));

// ---------- Products & categories ----------
router.get('/products', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) filter.name = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  res.json(await Product.find(filter).populate('category', 'name').populate('seller', 'name').sort('-createdAt').limit(300));
}));

router.put('/products/:id/active', asyncHandler(async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, { isActive: !!req.body.isActive }, { new: true });
  if (!p) throw httpError(404, 'Product not found');
  res.json(p);
}));

router.get('/categories', asyncHandler(async (req, res) => res.json(await Category.find().sort('name'))));
router.post('/categories', asyncHandler(async (req, res) => res.status(201).json(await Category.create(req.body))));
router.put('/categories/:id', asyncHandler(async (req, res) => {
  const c = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!c) throw httpError(404, 'Category not found');
  res.json(c);
}));
router.delete('/categories/:id', asyncHandler(async (req, res) => {
  if (await Product.exists({ category: req.params.id })) throw httpError(400, 'Category has products. Deactivate it instead.');
  await Category.findByIdAndDelete(req.params.id);
  res.json({ message: 'Category deleted' });
}));

// ---------- Inventory ----------
router.get('/inventory', asyncHandler(async (req, res) => {
  const products = await Product.find({ isActive: true }).populate('seller', 'name').populate('category', 'name').sort('stock');
  const rows = products.map((p) => ({ ...p.toObject(), lowStock: p.stock <= p.reorderPoint, outOfStock: p.stock === 0 }));
  res.json(req.query.low === 'true' ? rows.filter((r) => r.lowStock) : rows);
}));

router.get('/stock-logs', asyncHandler(async (req, res) => {
  res.json(await StockLog.find().populate('product', 'name').populate('by', 'name').sort('-createdAt').limit(200));
}));

// ---------- Orders ----------
router.get('/orders', asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const orders = await Order.find(filter).populate('customer', 'name email').populate('deliveryPartner', 'name').sort('-createdAt').limit(300);
  res.json(orders.map((o) => shapeOrder(o, 'admin')));
}));

router.get('/delivery-partners', asyncHandler(async (req, res) => {
  res.json(await User.find({ role: 'delivery', isActive: true }).select('name phone email'));
}));

// assign a delivery partner (for deliveries once packed, or return pickups)
router.put('/orders/:id/assign', asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw httpError(404, 'Order not found');
  const partner = await User.findOne({ _id: req.body.partnerId, role: 'delivery', isActive: true });
  if (!partner) throw httpError(400, 'Valid delivery partner is required');
  if (!['packed', 'return_approved', 'confirmed'].includes(order.status)) throw httpError(400, 'Order is not ready for assignment');
  order.deliveryPartner = partner._id;
  order.statusHistory.push({ status: order.status, note: `Assigned to ${partner.name}` });
  await order.save();
  await notify(partner._id, 'New assignment', `Order #${String(order._id).slice(-6).toUpperCase()} assigned to you.`, 'delivery', '/delivery');
  res.json(shapeOrder(order, 'admin'));
}));

// admin override: approve/reject returns, cancel
router.put('/orders/:id/return', asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || order.status !== 'return_requested') throw httpError(400, 'No pending return request');
  if (req.body.action === 'approve') pushStatus(order, 'return_approved', 'Return approved by admin');
  else if (req.body.action === 'reject') pushStatus(order, 'return_rejected', 'Return rejected by admin');
  else throw httpError(400, 'action must be approve or reject');
  await order.save();
  await notifyCustomer(order);
  res.json(shapeOrder(order, 'admin'));
}));

// ---------- Banners ----------
router.get('/banners', asyncHandler(async (req, res) => res.json(await Banner.find().sort('-createdAt'))));
router.post('/banners', asyncHandler(async (req, res) => res.status(201).json(await Banner.create(req.body))));
router.put('/banners/:id', asyncHandler(async (req, res) => {
  const b = await Banner.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!b) throw httpError(404, 'Banner not found');
  res.json(b);
}));
router.delete('/banners/:id', asyncHandler(async (req, res) => {
  await Banner.findByIdAndDelete(req.params.id);
  res.json({ message: 'Banner deleted' });
}));

// ---------- Settings, commissions & payouts ----------
router.get('/settings', asyncHandler(async (req, res) => res.json(await getSettings())));
router.put('/settings', asyncHandler(async (req, res) => res.json(await saveSettings(req.body))));

router.get('/payouts', asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  res.json(await Payout.find(filter).populate('seller', 'name email').populate('order', 'createdAt').sort('-createdAt').limit(300));
}));

router.put('/payouts/:id/pay', asyncHandler(async (req, res) => {
  const payout = await Payout.findById(req.params.id);
  if (!payout) throw httpError(404, 'Payout not found');
  if (payout.status !== 'pending') throw httpError(400, `Payout is already ${payout.status}`);
  payout.status = 'paid';
  payout.paidAt = new Date();
  await payout.save();
  await notify(payout.seller, 'Payout released', `₹${payout.amount.toFixed(2)} has been paid out to you.`, 'payout', '/seller/earnings');
  res.json(payout);
}));

// ---------- Reports ----------
router.get('/reports/sales', asyncHandler(async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 30, 365);
  const from = new Date(Date.now() - days * 86400000);
  const [daily, byCategory, bySeller] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $nin: ['cancelled', 'returned'] }, createdAt: { $gte: from } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, sales: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $project: { _id: 0, date: '$_id', sales: 1, orders: 1 } }, { $sort: { date: 1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $nin: ['cancelled', 'returned'] }, createdAt: { $gte: from } } }, { $unwind: '$items' },
      { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'p' } }, { $unwind: '$p' },
      { $lookup: { from: 'categories', localField: 'p.category', foreignField: '_id', as: 'c' } }, { $unwind: '$c' },
      { $group: { _id: '$c.name', sales: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }, units: { $sum: '$items.quantity' } } },
      { $project: { _id: 0, category: '$_id', sales: 1, units: 1 } }, { $sort: { sales: -1 } },
    ]),
    Order.aggregate([
      { $match: { status: { $nin: ['cancelled', 'returned'] }, createdAt: { $gte: from } } }, { $unwind: '$items' },
      { $group: { _id: '$items.seller', sales: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }, units: { $sum: '$items.quantity' } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'u' } }, { $unwind: '$u' },
      { $project: { _id: 0, seller: '$u.name', sales: 1, units: 1 } }, { $sort: { sales: -1 } },
    ]),
  ]);
  res.json({ days, daily, byCategory, bySeller });
}));

module.exports = router;
