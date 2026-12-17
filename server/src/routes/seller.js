const router = require('express').Router();
const Seller = require('../models/Seller');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Cart = require('../models/Cart');
const User = require('../models/User');
const StockLog = require('../models/StockLog');
const Order = require('../models/Order');
const Payout = require('../models/Payout');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { protect, authorize } = require('../middleware/auth');
const { changeStock } = require('../utils/stock');
const { pushStatus, notifyCustomer, shapeOrder } = require('../utils/orderFlow');

router.use(protect, authorize('seller'));

// Attach seller profile; block write actions until approved
router.use(asyncHandler(async (req, res, next) => {
  req.seller = await Seller.findOne({ user: req.user._id });
  if (!req.seller) throw httpError(404, 'Seller profile not found');
  next();
}));
const approvedOnly = (req, res, next) =>
  req.seller.status === 'approved' ? next() : next(httpError(403, `Your seller account is ${req.seller.status}. Wait for admin approval.`));

async function permanentlyDeleteProducts(productIds, sellerId) {
  if (!productIds.length) return [];
  await Promise.all([
    Cart.updateMany({ 'items.product': { $in: productIds } }, { $pull: { items: { product: { $in: productIds } } } }),
    User.updateMany({ wishlist: { $in: productIds } }, { $pull: { wishlist: { $in: productIds } } }),
    StockLog.deleteMany({ product: { $in: productIds } }),
  ]);
  const result = await Product.deleteMany({ _id: { $in: productIds }, seller: sellerId });
  if (result.deletedCount !== productIds.length) throw httpError(500, 'Could not delete all selected products.');
  return productIds;
}

router.get('/profile', (req, res) => res.json(req.seller));
router.put('/profile', asyncHandler(async (req, res) => {
  const { shopName, description, bankAccount } = req.body;
  if (shopName) req.seller.shopName = shopName;
  if (description !== undefined) req.seller.description = description;
  if (bankAccount) req.seller.bankAccount = bankAccount;
  await req.seller.save();
  res.json(req.seller);
}));

// ---------- Dashboard ----------
router.get('/dashboard', asyncHandler(async (req, res) => {
  const id = req.user._id;
  const [products, lowStock, outOfStock, orderCount, revenueAgg, pendingPayout, salesByDay, topProducts, byStatus] = await Promise.all([
    Product.countDocuments({ seller: id }),
    Product.countDocuments({ seller: id, isActive: true, $expr: { $lte: ['$stock', '$reorderPoint'] }, stock: { $gt: 0 } }),
    Product.countDocuments({ seller: id, stock: 0 }),
    Order.countDocuments({ 'items.seller': id }),
    Order.aggregate([
      { $match: { 'items.seller': id, status: 'delivered' } }, { $unwind: '$items' }, { $match: { 'items.seller': id } },
      { $group: { _id: null, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }, units: { $sum: '$items.quantity' } } },
    ]),
    Payout.aggregate([{ $match: { seller: id, status: 'pending' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Order.aggregate([
      { $match: { 'items.seller': id, status: { $nin: ['cancelled'] }, createdAt: { $gte: new Date(Date.now() - 14 * 86400000) } } },
      { $unwind: '$items' }, { $match: { 'items.seller': id } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, sales: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }, orders: { $addToSet: '$_id' } } },
      { $project: { _id: 0, date: '$_id', sales: 1, orders: { $size: '$orders' } } }, { $sort: { date: 1 } },
    ]),
    Order.aggregate([
      { $match: { 'items.seller': id, status: { $nin: ['cancelled', 'returned'] } } }, { $unwind: '$items' }, { $match: { 'items.seller': id } },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, units: { $sum: '$items.quantity' } } },
      { $sort: { units: -1 } }, { $limit: 5 },
    ]),
    Order.aggregate([{ $match: { 'items.seller': id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({
    products, lowStock, outOfStock, orders: orderCount,
    revenue: revenueAgg[0] ? revenueAgg[0].revenue : 0,
    unitsSold: revenueAgg[0] ? revenueAgg[0].units : 0,
    pendingPayout: pendingPayout[0] ? pendingPayout[0].total : 0,
    salesByDay, topProducts, byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })),
  });
}));

// ---------- Products ----------
router.get('/products', asyncHandler(async (req, res) => {
  const filter = { seller: req.user._id };
  if (req.query.search) filter.name = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const requestedLimit = parseInt(req.query.limit, 10);
  const query = Product.find(filter).populate('category', 'name').sort('-createdAt');
  if (Number.isInteger(requestedLimit) && requestedLimit > 0) query.limit(Math.min(requestedLimit, 100));
  res.json(await query);
}));

router.post('/products', approvedOnly, asyncHandler(async (req, res) => {
  const { name, brand, description, price, mrp, images, variants, sku, stock = 0, reorderPoint, category } = req.body;
  if (!(await Category.findById(category))) throw httpError(400, 'Valid category is required');
  const product = await Product.create({
    seller: req.user._id, name, brand, description, price, mrp, images: images || [], variants: variants || [],
    sku, stock: 0, reorderPoint, category,
  });
  if (Number(stock) > 0) await changeStock(product._id, Number(stock), 'initial', { user: req.user._id, note: 'Initial stock' });
  res.status(201).json(await Product.findById(product._id).populate('category', 'name'));
}));

router.post('/products/bulk', approvedOnly, asyncHandler(async (req, res) => {
  const rows = req.body.products;
  if (!Array.isArray(rows) || rows.length === 0) throw httpError(400, 'Upload a JSON array containing at least one product.');
  if (rows.length > 500) throw httpError(400, 'Bulk uploads are limited to 500 products at a time.');

  const errors = [];
  const seenSkus = new Set();
  const categories = await Category.find().select('_id name').lean();
  const categoryById = new Map(categories.map((c) => [String(c._id), c]));
  const categoryByName = new Map(categories.map((c) => [c.name.trim().toLowerCase(), c]));
  const normalized = [];

  rows.forEach((row, index) => {
    const label = `Product ${index + 1}`;
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      errors.push(`${label} must be an object.`);
      return;
    }

    const name = typeof row.name === 'string' ? row.name.trim() : '';
    const sku = typeof row.sku === 'string' ? row.sku.trim() : '';
    const categoryValue = typeof row.category === 'string' ? row.category.trim() : '';
    const category = categoryById.get(categoryValue) || categoryByName.get(categoryValue.toLowerCase());
    const stock = row.stock === undefined ? 0 : row.stock;
    const reorderPoint = row.reorderPoint === undefined ? 5 : row.reorderPoint;
    const images = row.images === undefined ? [] : row.images;
    const variants = row.variants === undefined ? [] : row.variants;

    if (!name || name.length > 200) errors.push(`${label}: name is required and must be 200 characters or fewer.`);
    if (!sku || sku.length > 80) errors.push(`${label}: SKU is required and must be 80 characters or fewer.`);
    else if (seenSkus.has(sku.toLowerCase())) errors.push(`${label}: duplicate SKU "${sku}" in upload.`);
    else seenSkus.add(sku.toLowerCase());
    if (!category) errors.push(`${label}: category must match an existing category ID or name.`);
    if (typeof row.price !== 'number' || !Number.isFinite(row.price) || row.price < 0) errors.push(`${label}: price must be a non-negative number.`);
    if (row.mrp !== undefined && (typeof row.mrp !== 'number' || !Number.isFinite(row.mrp) || row.mrp < 0)) errors.push(`${label}: MRP must be a non-negative number.`);
    if (!Number.isInteger(stock) || stock < 0) errors.push(`${label}: stock must be a non-negative integer.`);
    if (!Number.isInteger(reorderPoint) || reorderPoint < 0) errors.push(`${label}: reorderPoint must be a non-negative integer.`);
    if (!Array.isArray(images) || images.some((image) => typeof image !== 'string')) errors.push(`${label}: images must be an array of URLs.`);
    if (!Array.isArray(variants) || variants.some((v) => !v || typeof v.name !== 'string' || !Array.isArray(v.options) || v.options.some((option) => typeof option !== 'string'))) {
      errors.push(`${label}: variants must contain a name and an array of options.`);
    }
    if (row.brand !== undefined && typeof row.brand !== 'string') errors.push(`${label}: brand must be text.`);
    if (row.description !== undefined && typeof row.description !== 'string') errors.push(`${label}: description must be text.`);

    if (name && sku && category && Number.isFinite(row.price) && Number.isInteger(stock) && Number.isInteger(reorderPoint)
      && Array.isArray(images) && Array.isArray(variants)) {
      normalized.push({
        name, sku, category: category._id, brand: row.brand || '', description: row.description || '',
        price: row.price, mrp: row.mrp, images, variants, stock, reorderPoint,
      });
    }
  });

  if (errors.length) throw httpError(400, errors.slice(0, 20).join(' '));
  const skus = normalized.map((p) => p.sku);
  const existing = await Product.find({ seller: req.user._id, sku: { $in: skus } }).distinct('sku');
  if (existing.length) throw httpError(409, `These SKUs already exist in your catalog: ${existing.join(', ')}`);

  const productDocs = normalized.map((product) => new Product({ ...product, seller: req.user._id }));
  try {
    await Promise.all(productDocs.map((product) => product.validate()));
  } catch (error) {
    throw httpError(400, error.message);
  }

  const inserted = await Product.insertMany(productDocs);
  try {
    const stockLogs = inserted.filter((product) => product.stock > 0).map((product) => ({
      product: product._id, seller: req.user._id, change: product.stock, previousStock: 0,
      newStock: product.stock, reason: 'initial', by: req.user._id, note: 'Initial stock from seller bulk upload',
    }));
    if (stockLogs.length) await StockLog.insertMany(stockLogs);
  } catch (error) {
    await StockLog.deleteMany({ product: { $in: inserted.map((product) => product._id) } });
    await Product.deleteMany({ _id: { $in: inserted.map((product) => product._id) }, seller: req.user._id });
    throw error;
  }

  res.status(201).json({ created: inserted.length });
}));

const ownProduct = async (req) => {
  const p = await Product.findOne({ _id: req.params.id, seller: req.user._id });
  if (!p) throw httpError(404, 'Product not found');
  return p;
};

router.put('/products/:id', approvedOnly, asyncHandler(async (req, res) => {
  const p = await ownProduct(req);
  const fields = ['name', 'brand', 'description', 'price', 'mrp', 'images', 'variants', 'sku', 'reorderPoint', 'category', 'isActive'];
  fields.forEach((f) => { if (req.body[f] !== undefined) p[f] = req.body[f]; });
  await p.save();
  res.json(await p.populate('category', 'name'));
}));

router.delete('/products/:id', approvedOnly, asyncHandler(async (req, res) => {
  const p = await ownProduct(req);
  if (await Order.exists({ 'items.product': p._id })) {
    throw httpError(400, 'This product has order history and cannot be permanently deleted. Deactivate it instead.');
  }

  await permanentlyDeleteProducts([p._id], req.user._id);
  res.json({ message: 'Product deleted' });
}));

router.post('/products/bulk-delete', approvedOnly, asyncHandler(async (req, res) => {
  const ids = req.body.ids;
  if (!Array.isArray(ids) || ids.length === 0) throw httpError(400, 'Select at least one product to delete.');
  if (ids.length > 100) throw httpError(400, 'You can delete up to 100 products at a time.');
  if (ids.some((id) => typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id))) {
    throw httpError(400, 'One or more selected product IDs are invalid.');
  }
  const productIds = [...new Set(ids)];
  if (productIds.length !== ids.length) throw httpError(400, 'Duplicate product IDs were submitted.');

  const products = await Product.find({ _id: { $in: productIds }, seller: req.user._id }).select('_id name').lean();
  if (products.length !== productIds.length) throw httpError(404, 'One or more selected products were not found in your catalog.');

  const orderedIds = await Order.distinct('items.product', { 'items.product': { $in: productIds } });
  const orderedSet = new Set(orderedIds.map(String));
  const blockedProducts = products.filter((p) => orderedSet.has(String(p._id))).map((p) => ({ id: p._id, name: p.name }));
  const deletableIds = products.filter((p) => !orderedSet.has(String(p._id))).map((p) => p._id);
  const deletedIds = await permanentlyDeleteProducts(deletableIds, req.user._id);
  res.json({ deleted: deletedIds.length, deletedIds, blockedProducts });
}));

// ---------- Inventory ----------
// PUT /products/:id/stock { mode: 'add' | 'set', quantity, note }
router.put('/products/:id/stock', approvedOnly, asyncHandler(async (req, res) => {
  const p = await ownProduct(req);
  const qty = Number(req.body.quantity);
  if (!Number.isFinite(qty)) throw httpError(400, 'Quantity must be a number');
  const delta = req.body.mode === 'set' ? qty - p.stock : qty;
  if (p.stock + delta < 0) throw httpError(400, 'Stock cannot be negative');
  if (delta === 0) return res.json(p);
  const updated = await changeStock(p._id, delta, req.body.mode === 'set' ? 'adjustment' : 'restock', { user: req.user._id, note: req.body.note });
  if (!updated) throw httpError(400, 'Stock cannot be negative');
  res.json(updated);
}));

router.get('/inventory', asyncHandler(async (req, res) => {
  const products = await Product.find({ seller: req.user._id, isActive: true }).populate('category', 'name').sort('stock');
  res.json(products.map((p) => ({ ...p.toObject(), lowStock: p.stock <= p.reorderPoint, outOfStock: p.stock === 0 })));
}));

router.get('/stock-logs', asyncHandler(async (req, res) => {
  const filter = { seller: req.user._id };
  if (req.query.product) filter.product = req.query.product;
  res.json(await StockLog.find(filter).populate('product', 'name').sort('-createdAt').limit(200));
}));

// ---------- Orders ----------
router.get('/orders', asyncHandler(async (req, res) => {
  const filter = { 'items.seller': req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const orders = await Order.find(filter).populate('customer', 'name').sort('-createdAt');
  res.json(orders.map((o) => shapeOrder(o, 'seller', req.user._id)));
}));

// confirm / pack
router.put('/orders/:id/status', approvedOnly, asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, 'items.seller': req.user._id });
  if (!order) throw httpError(404, 'Order not found');
  const flow = { placed: 'confirmed', confirmed: 'packed' };
  const next = flow[order.status];
  if (!next || req.body.status !== next) throw httpError(400, `Order cannot move from "${order.status}" to "${req.body.status}"`);
  pushStatus(order, next, `Updated by ${req.seller.shopName}`);
  await order.save();
  await notifyCustomer(order);
  res.json(shapeOrder(order, 'seller', req.user._id));
}));

// approve / reject a return
router.put('/orders/:id/return', approvedOnly, asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, 'items.seller': req.user._id });
  if (!order) throw httpError(404, 'Order not found');
  if (order.status !== 'return_requested') throw httpError(400, 'No pending return request');
  if (req.body.action === 'approve') pushStatus(order, 'return_approved', 'Return approved by seller');
  else if (req.body.action === 'reject') pushStatus(order, 'return_rejected', req.body.note || 'Return rejected by seller');
  else throw httpError(400, 'action must be approve or reject');
  await order.save();
  await notifyCustomer(order);
  res.json(shapeOrder(order, 'seller', req.user._id));
}));

// ---------- Earnings ----------
router.get('/earnings', asyncHandler(async (req, res) => {
  const payouts = await Payout.find({ seller: req.user._id }).populate('order', 'createdAt').sort('-createdAt');
  const sum = (st) => payouts.filter((p) => p.status === st).reduce((s, p) => s + p.amount, 0);
  res.json({ payouts, pending: sum('pending'), paid: sum('paid'), commission: payouts.filter((p) => p.status !== 'reversed').reduce((s, p) => s + p.commission, 0) });
}));

module.exports = router;
