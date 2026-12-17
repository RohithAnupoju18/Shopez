const router = require('express').Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('customer'));

const load = async (userId) => {
  const cart = (await Cart.findOne({ user: userId })) || (await Cart.create({ user: userId, items: [] }));
  await cart.populate('items.product', 'name price images stock isActive variants');
  // drop products that no longer exist
  cart.items = cart.items.filter((i) => i.product);
  return cart;
};

router.get('/', asyncHandler(async (req, res) => res.json(await load(req.user._id))));

router.post('/', asyncHandler(async (req, res) => {
  const { productId, quantity = 1, variant = '' } = req.body;
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw httpError(404, 'Product not found');
  if (product.stock < 1) throw httpError(400, 'Product is out of stock');
  const qty = Math.max(parseInt(quantity) || 1, 1);

  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
  const existing = cart.items.find((i) => String(i.product) === String(productId) && i.variant === variant);
  const newQty = (existing ? existing.quantity : 0) + qty;
  if (newQty > product.stock) throw httpError(400, `Only ${product.stock} in stock`);
  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: productId, quantity: qty, variant });
  await cart.save();
  res.status(201).json(await load(req.user._id));
}));

router.put('/:itemId', asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart && cart.items.id(req.params.itemId);
  if (!item) throw httpError(404, 'Cart item not found');
  const qty = parseInt(req.body.quantity);
  if (!qty || qty < 1) throw httpError(400, 'Quantity must be at least 1');
  const product = await Product.findById(item.product);
  if (!product || qty > product.stock) throw httpError(400, `Only ${product ? product.stock : 0} in stock`);
  item.quantity = qty;
  await cart.save();
  res.json(await load(req.user._id));
}));

router.delete('/:itemId', asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    const item = cart.items.id(req.params.itemId);
    if (item) item.deleteOne();
    await cart.save();
  }
  res.json(await load(req.user._id));
}));

router.delete('/', asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
  res.json(await load(req.user._id));
}));

module.exports = router;
