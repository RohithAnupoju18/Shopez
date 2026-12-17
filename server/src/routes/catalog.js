// Public catalog: products, categories, banners
const router = require('express').Router();
const Product = require('../models/Product');
const Category = require('../models/Category');
const Banner = require('../models/Banner');
const Seller = require('../models/Seller');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { getSettings } = require('../utils/settings');

// Only products from approved sellers are visible publicly
async function approvedSellerIds() {
  const sellers = await Seller.find({ status: 'approved' }).select('user shopName');
  return sellers;
}

router.get('/categories', asyncHandler(async (req, res) => {
  res.json(await Category.find({ isActive: true }).sort('name'));
}));

router.get('/settings/public', asyncHandler(async (req, res) => {
  const s = await getSettings();
  res.json({ storeName: s.storeName, shippingFee: s.shippingFee, freeShippingThreshold: s.freeShippingThreshold, returnWindowDays: s.returnWindowDays });
}));

router.get('/banners', asyncHandler(async (req, res) => {
  res.json(await Banner.find({ isActive: true }).sort('-createdAt'));
}));

// GET /api/products?search=&category=&minPrice=&maxPrice=&inStock=&sort=&page=&limit=
router.get('/products', asyncHandler(async (req, res) => {
  const { search, category, minPrice, maxPrice, inStock, sort = '-createdAt', brand } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 12, 48);

  const sellers = await approvedSellerIds();
  const filter = { isActive: true, seller: { $in: sellers.map((s) => s.user) } };
  if (search) filter.$or = [
    { name: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
    { brand: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
  ];
  if (category) filter.category = category;
  if (brand) filter.brand = brand;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (inStock === 'true') filter.stock = { $gt: 0 };

  const sortMap = { price_asc: 'price', price_desc: '-price', newest: '-createdAt', name: 'name' };
  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .populate('category', 'name')
    .sort(sortMap[sort] || '-createdAt')
    .skip((page - 1) * limit)
    .limit(limit);
  res.json({ products, page, pages: Math.ceil(total / limit), total });
}));

router.get('/products/:id', asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isActive: true }).populate('category', 'name');
  if (!product) throw httpError(404, 'Product not found');
  const seller = await Seller.findOne({ user: product.seller }).select('shopName status');
  const related = await Product.find({ category: product.category._id, _id: { $ne: product._id }, isActive: true }).limit(4);
  res.json({ product, seller, related });
}));

module.exports = router;
