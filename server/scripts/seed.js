// Run: npm run seed   (wipes the database and inserts demo data)
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Seller = require('../src/models/Seller');
const Category = require('../src/models/Category');
const Product = require('../src/models/Product');
const Banner = require('../src/models/Banner');
const Order = require('../src/models/Order');
const Cart = require('../src/models/Cart');
const Payout = require('../src/models/Payout');
const StockLog = require('../src/models/StockLog');
const Notification = require('../src/models/Notification');
const Setting = require('../src/models/Setting');
const { changeStock } = require('../src/utils/stock');

const img = (seed) => `https://picsum.photos/seed/${seed}/600/600`;

(async () => {
  await connectDB();
  await Promise.all([User, Seller, Category, Product, Banner, Order, Cart, Payout, StockLog, Notification, Setting].map((m) => m.deleteMany({})));

  await User.create({ name: 'Admin', email: 'admin@shopez.com', password: 'Admin@123', role: 'admin', phone: '9000000000' });
  const sellerUser = await User.create({ name: 'Ravi Seller', email: 'seller@shopez.com', password: 'Seller@123', role: 'seller', phone: '9000000001' });
  const seller2User = await User.create({ name: 'Sita Store', email: 'seller2@shopez.com', password: 'Seller@123', role: 'seller', phone: '9000000002' });
  await Seller.create({ user: sellerUser._id, shopName: 'Ravi Electronics', description: 'Gadgets & accessories', status: 'approved' });
  await Seller.create({ user: seller2User._id, shopName: 'Sita Fashion House', description: 'Trendy clothing', status: 'approved' });
  await User.create({ name: 'Dev Delivery', email: 'delivery@shopez.com', password: 'Delivery@123', role: 'delivery', phone: '9000000003' });
  await User.create({
    name: 'Anu Customer', email: 'customer@shopez.com', password: 'Customer@123', role: 'customer', phone: '9000000004',
    addresses: [{ label: 'Home', name: 'Anu Customer', phone: '9000000004', line1: '12-3, MG Road', city: 'Hyderabad', state: 'Telangana', pincode: '500001', isDefault: true }],
  });

  const cats = await Category.insertMany([
    { name: 'Electronics', description: 'Phones, audio and gadgets' },
    { name: 'Fashion', description: 'Clothing and accessories' },
    { name: 'Home & Kitchen', description: 'Everything for your home' },
    { name: 'Books', description: 'Read more' },
  ]);
  const c = Object.fromEntries(cats.map((x) => [x.name, x._id]));

  const items = [
    [sellerUser, 'Electronics', 'Wireless Earbuds Pro', 'SoundMax', 1999, 2999, 40, 'earbuds', 'Bluetooth 5.3 earbuds with noise cancellation.'],
    [sellerUser, 'Electronics', 'Smart Watch Series 5', 'FitGear', 3499, 4999, 25, 'watch', 'AMOLED display, heart-rate and sleep tracking.'],
    [sellerUser, 'Electronics', 'Power Bank 20000mAh', 'ChargeIt', 1299, 1799, 4, 'powerbank', 'Fast charging power bank with dual USB output.'],
    [sellerUser, 'Electronics', 'Mechanical Keyboard', 'KeyCraft', 2499, 3299, 15, 'keyboard', 'RGB hot-swappable mechanical keyboard.'],
    [seller2User, 'Fashion', 'Cotton Casual T-Shirt', 'UrbanWear', 499, 799, 80, 'tshirt', 'Soft breathable cotton t-shirt.', [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }]],
    [seller2User, 'Fashion', 'Slim Fit Jeans', 'DenimCo', 1299, 1999, 35, 'jeans', 'Stretchable slim fit jeans.', [{ name: 'Size', options: ['30', '32', '34', '36'] }]],
    [seller2User, 'Fashion', 'Running Shoes', 'SprintX', 2199, 2999, 3, 'shoes', 'Lightweight running shoes with cushioned sole.', [{ name: 'Size', options: ['7', '8', '9', '10'] }]],
    [seller2User, 'Home & Kitchen', 'Non-stick Cookware Set', 'HomeChef', 1799, 2599, 20, 'cookware', '5-piece non-stick cookware set.'],
    [seller2User, 'Home & Kitchen', 'Ceramic Coffee Mug (Set of 4)', 'CozyCup', 599, 899, 60, 'mug', 'Dishwasher safe ceramic mugs.'],
    [seller2User, 'Books', 'Atomic Habits', 'Penguin', 399, 599, 100, 'book1', 'An easy way to build good habits and break bad ones.'],
  ];
  for (const [s, cat, name, brand, price, mrp, stock, seed, description, variants] of items) {
    const p = await Product.create({ seller: s._id, category: c[cat], name, brand, price, mrp, description, images: [img(seed), img(seed + '2')], variants: variants || [], stock: 0, reorderPoint: 5, sku: seed.toUpperCase() });
    await changeStock(p._id, stock, 'initial', { user: s._id, note: 'Initial stock' });
  }

  await Banner.insertMany([
    { title: 'Mega Winter Sale', subtitle: 'Up to 40% off on electronics', image: img('banner1'), link: '/products' },
    { title: 'New Fashion Arrivals', subtitle: 'Fresh styles for the season', image: img('banner2'), link: '/products' },
  ]);

  console.log('\nSeed complete. Demo logins:');
  console.log('  admin@shopez.com      / Admin@123');
  console.log('  seller@shopez.com     / Seller@123   (Ravi Electronics)');
  console.log('  seller2@shopez.com    / Seller@123   (Sita Fashion House)');
  console.log('  delivery@shopez.com   / Delivery@123');
  console.log('  customer@shopez.com   / Customer@123\n');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
