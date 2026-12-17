const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Seller = require('../models/Seller');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { protect } = require('../middleware/auth');
const { isValidIndianMobile, isValidIndianPincode } = require('../utils/validation');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const userPayload = async (user) => {
  const out = user.toObject();
  delete out.password;
  if (user.role === 'seller') out.seller = await Seller.findOne({ user: user._id });
  return out;
};

// POST /api/auth/register  (customer | seller | delivery)
router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password, phone, role = 'customer', shopName } = req.body;
  if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
  if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');
  if (!['customer', 'seller', 'delivery'].includes(role)) throw httpError(400, 'Invalid role');
  if (!isValidIndianMobile(phone)) throw httpError(400, 'Enter a valid 10-digit Indian mobile number');
  if (role === 'seller' && !shopName) throw httpError(400, 'Shop name is required for sellers');

  const user = await User.create({ name, email, password, phone, role });
  if (role === 'seller') await Seller.create({ user: user._id, shopName });
  res.status(201).json({ token: sign(user._id), user: await userPayload(user) });
}));

// POST /api/auth/login
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw httpError(401, 'Invalid email or password');
  if (!user.isActive) throw httpError(403, 'Your account has been deactivated');
  res.json({ token: sign(user._id), user: await userPayload(user) });
}));

// GET /api/auth/me
router.get('/me', protect, asyncHandler(async (req, res) => {
  res.json(await userPayload(req.user));
}));

// PUT /api/auth/me  (profile)
router.put('/me', protect, asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name) req.user.name = name;
  if (phone !== undefined) {
    if (!isValidIndianMobile(phone)) throw httpError(400, 'Enter a valid 10-digit Indian mobile number');
    req.user.phone = phone;
  }
  await req.user.save();
  res.json(await userPayload(req.user));
}));

// PUT /api/auth/password
router.put('/password', protect, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword || ''))) throw httpError(400, 'Current password is incorrect');
  if (!newPassword || newPassword.length < 6) throw httpError(400, 'New password must be at least 6 characters');
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated' });
}));

// Addresses
router.post('/addresses', protect, asyncHandler(async (req, res) => {
  const addr = req.body;
  if (!isValidIndianMobile(addr.phone)) throw httpError(400, 'Enter a valid 10-digit Indian mobile number');
  if (!isValidIndianPincode(addr.pincode)) throw httpError(400, 'Enter a valid 6-digit Indian pincode');
  if (addr.isDefault || req.user.addresses.length === 0) {
    req.user.addresses.forEach((a) => { a.isDefault = false; });
    addr.isDefault = true;
  }
  req.user.addresses.push(addr);
  await req.user.save();
  res.status(201).json(req.user.addresses);
}));

router.put('/addresses/:id', protect, asyncHandler(async (req, res) => {
  const addr = req.user.addresses.id(req.params.id);
  if (!addr) throw httpError(404, 'Address not found');
  if (!isValidIndianMobile(req.body.phone === undefined ? addr.phone : req.body.phone)) {
    throw httpError(400, 'Enter a valid 10-digit Indian mobile number');
  }
  if (!isValidIndianPincode(req.body.pincode === undefined ? addr.pincode : req.body.pincode)) {
    throw httpError(400, 'Enter a valid 6-digit Indian pincode');
  }
  if (req.body.isDefault) req.user.addresses.forEach((a) => { a.isDefault = false; });
  addr.set(req.body);
  await req.user.save();
  res.json(req.user.addresses);
}));

router.delete('/addresses/:id', protect, asyncHandler(async (req, res) => {
  const addr = req.user.addresses.id(req.params.id);
  if (!addr) throw httpError(404, 'Address not found');
  addr.deleteOne();
  await req.user.save();
  res.json(req.user.addresses);
}));

module.exports = router;
