const router = require('express').Router();
const User = require('../models/User');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('customer'));

router.get('/', asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('wishlist');
  res.json(user.wishlist.filter((p) => p && p.isActive));
}));

// Toggle a product in the wishlist
router.post('/:productId', asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) throw httpError(404, 'Product not found');
  const idx = req.user.wishlist.findIndex((id) => String(id) === String(product._id));
  let added;
  if (idx >= 0) { req.user.wishlist.splice(idx, 1); added = false; }
  else { req.user.wishlist.push(product._id); added = true; }
  await req.user.save();
  res.json({ added, ids: req.user.wishlist });
}));

router.get('/ids', asyncHandler(async (req, res) => res.json(req.user.wishlist)));

module.exports = router;
