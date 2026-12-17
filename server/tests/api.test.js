const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_secret';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const User = require('../src/models/User');
const Seller = require('../src/models/Seller');
const Category = require('../src/models/Category');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');

let mongod;
const auth = (t) => ({ Authorization: `Bearer ${t}` });
let adminToken, sellerToken, customerToken, deliveryToken, category, product, deliveryUser;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await User.create({ name: 'Admin', email: 'admin@test.com', password: 'secret123', role: 'admin', phone: '9000000000' });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Authentication & roles', () => {
  it('registers a customer and logs in', async () => {
    const reg = await request(app).post('/api/auth/register').send({ name: 'Cust', email: 'c@test.com', password: 'secret123', phone: '9000000001' });
    expect(reg.status).toBe(201);
    expect(reg.body.user.password).toBeUndefined();
    const login = await request(app).post('/api/auth/login').send({ email: 'c@test.com', password: 'secret123' });
    expect(login.status).toBe(200);
    customerToken = login.body.token;
  });

  it('rejects wrong password and duplicate email', async () => {
    const bad = await request(app).post('/api/auth/login').send({ email: 'c@test.com', password: 'nope' });
    expect(bad.status).toBe(401);
    const dup = await request(app).post('/api/auth/register').send({ name: 'x', email: 'c@test.com', password: 'secret123', phone: '9000000002' });
    expect(dup.status).toBe(409);
  });

  it('requires a valid Indian mobile number and validates delivery addresses', async () => {
    const invalidMobile = await request(app).post('/api/auth/register').send({
      name: 'Invalid', email: 'invalid@test.com', password: 'secret123', phone: '12345',
    });
    expect(invalidMobile.status).toBe(400);

    const invalidAddress = await request(app).post('/api/auth/addresses').set(auth(customerToken)).send({
      name: 'Cust', phone: '9000000001', line1: '1 Main St', city: 'Hyderabad', state: 'Telangana', pincode: '1234',
    });
    expect(invalidAddress.status).toBe(400);
  });

  it('does not allow public admin registration', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'x', email: 'a2@test.com', password: 'secret123', role: 'admin' });
    expect(res.status).toBe(400);
  });

  it('protects routes by role', async () => {
    expect((await request(app).get('/api/admin/dashboard')).status).toBe(401);
    expect((await request(app).get('/api/admin/dashboard').set(auth(customerToken))).status).toBe(403);
  });
});

describe('Seller, catalog and inventory', () => {
  it('seller registers, needs approval, then adds a product', async () => {
    const reg = await request(app).post('/api/auth/register').send({ name: 'Sel', email: 's@test.com', password: 'secret123', phone: '9000000003', role: 'seller', shopName: 'Test Shop' });
    sellerToken = reg.body.token;
    adminToken = (await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'secret123' })).body.token;
    category = (await request(app).post('/api/admin/categories').set(auth(adminToken)).send({ name: 'Gadgets' })).body;

    const blocked = await request(app).post('/api/seller/products').set(auth(sellerToken)).send({ name: 'X', price: 10, category: category._id });
    expect(blocked.status).toBe(403);

    const seller = await Seller.findOne({ shopName: 'Test Shop' });
    await request(app).put(`/api/admin/sellers/${seller._id}`).set(auth(adminToken)).send({ status: 'approved' });

    const created = await request(app).post('/api/seller/products').set(auth(sellerToken))
      .send({ name: 'Phone', price: 1000, stock: 10, reorderPoint: 3, category: category._id });
    expect(created.status).toBe(201);
    expect(created.body.stock).toBe(10);
    product = created.body;
  });

  it('bulk uploads valid products and rejects invalid records without partial imports', async () => {
    const before = await Product.countDocuments({ seller: (await Seller.findOne({ shopName: 'Test Shop' })).user });
    const invalid = await request(app).post('/api/seller/products/bulk').set(auth(sellerToken)).send({
      products: [{ name: 'Invalid bulk product', sku: 'BULK-INVALID', price: 10, stock: 1, category: 'missing-category' }],
    });
    expect(invalid.status).toBe(400);
    expect(await Product.countDocuments({ seller: (await Seller.findOne({ shopName: 'Test Shop' })).user })).toBe(before);

    const uploaded = await request(app).post('/api/seller/products/bulk').set(auth(sellerToken)).send({
      products: [{ name: 'Bulk demo item', sku: 'BULK-001', price: 100, stock: 4, reorderPoint: 1, category: category._id }],
    });
    expect(uploaded.status).toBe(201);
    expect(uploaded.body.created).toBe(1);
    const bulkProduct = await Product.findOne({ sku: 'BULK-001' });
    expect(String(bulkProduct.seller)).toBe(String(product.seller));
    expect(bulkProduct.stock).toBe(4);
    expect((await request(app).get('/api/seller/products?limit=1').set(auth(sellerToken))).body).toHaveLength(1);

    const otherSeller = await request(app).post('/api/auth/register').send({
      name: 'Other seller', email: 'other-seller@test.com', password: 'secret123', phone: '9000000006',
      role: 'seller', shopName: 'Other Shop',
    });
    const otherProfile = await Seller.findOne({ user: otherSeller.body.user._id });
    await request(app).put(`/api/admin/sellers/${otherProfile._id}`).set(auth(adminToken)).send({ status: 'approved' });
    const otherProducts = await request(app).get('/api/seller/products').set(auth(otherSeller.body.token));
    expect(otherProducts.body).toHaveLength(0);
  });

  it('lists and filters public products', async () => {
    const res = await request(app).get('/api/products?search=pho&minPrice=500');
    expect(res.body.products).toHaveLength(1);
    const none = await request(app).get('/api/products?search=zzz');
    expect(none.body.products).toHaveLength(0);
  });

  it('adjusts stock and records a stock log', async () => {
    const res = await request(app).put(`/api/seller/products/${product._id}/stock`).set(auth(sellerToken)).send({ mode: 'add', quantity: 5 });
    expect(res.body.stock).toBe(15);
    const logs = await request(app).get('/api/seller/stock-logs').set(auth(sellerToken));
    expect(logs.body.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Cart, order and delivery flow', () => {
  let orderId, deliveryOtp;
  let otherCustomerToken;

  it('keeps customer carts and wishlists separate', async () => {
    const other = await request(app).post('/api/auth/register').send({
      name: 'Other customer', email: 'other@test.com', password: 'secret123', phone: '9000000004',
    });
    otherCustomerToken = other.body.token;
    await request(app).post('/api/cart').set(auth(customerToken)).send({ productId: product._id, quantity: 1 });
    await request(app).post(`/api/wishlist/${product._id}`).set(auth(customerToken));

    const otherCart = await request(app).get('/api/cart').set(auth(otherCustomerToken));
    const otherWishlist = await request(app).get('/api/wishlist').set(auth(otherCustomerToken));
    expect(otherCart.body.items).toHaveLength(0);
    expect(otherWishlist.body).toHaveLength(0);
    await request(app).delete('/api/cart').set(auth(customerToken));
  });

  it('adds to cart and refuses more than available stock', async () => {
    const ok = await request(app).post('/api/cart').set(auth(customerToken)).send({ productId: product._id, quantity: 2 });
    expect(ok.status).toBe(201);
    const tooMany = await request(app).post('/api/cart').set(auth(customerToken)).send({ productId: product._id, quantity: 100 });
    expect(tooMany.status).toBe(400);
  });

  it('places an order and reduces stock', async () => {
    const res = await request(app).post('/api/orders').set(auth(customerToken)).send({
      address: { line1: '1 Main St', city: 'Hyd', state: 'TS', pincode: '500001' }, paymentMethod: 'cod',
    });
    expect(res.status).toBe(201);
    expect(res.body.itemsTotal).toBe(2000);
    orderId = res.body._id;
    expect((await Product.findById(product._id)).stock).toBe(13);
    expect((await request(app).get('/api/cart').set(auth(customerToken))).body.items).toHaveLength(0);
  });

  it('seller confirms and packs; admin assigns delivery; OTP completes delivery', async () => {
    await request(app).put(`/api/seller/orders/${orderId}/status`).set(auth(sellerToken)).send({ status: 'confirmed' });
    await request(app).put(`/api/seller/orders/${orderId}/status`).set(auth(sellerToken)).send({ status: 'packed' });

    const d = await request(app).post('/api/auth/register').send({ name: 'Del', email: 'd@test.com', password: 'secret123', phone: '9000000005', role: 'delivery' });
    deliveryToken = d.body.token;
    deliveryUser = d.body.user;
    const assign = await request(app).put(`/api/admin/orders/${orderId}/assign`).set(auth(adminToken)).send({ partnerId: deliveryUser._id });
    expect(assign.status).toBe(200);

    await request(app).put(`/api/delivery/${orderId}/start`).set(auth(deliveryToken));
    deliveryOtp = (await Order.findById(orderId)).deliveryOtp;

    const wrong = await request(app).post(`/api/delivery/${orderId}/verify`).set(auth(deliveryToken)).send({ otp: '000000' });
    expect(wrong.status).toBe(400);
    const done = await request(app).post(`/api/delivery/${orderId}/verify`).set(auth(deliveryToken)).send({ otp: deliveryOtp });
    expect(done.body.status).toBe('delivered');
    expect((await request(app).get(`/api/orders/${orderId}`).set(auth(otherCustomerToken))).status).toBe(404);

    const earnings = await request(app).get('/api/seller/earnings').set(auth(sellerToken));
    expect(earnings.body.pending).toBe(1800); // 2000 minus 10% commission
  });

  it('delivery partner never sees the OTP', async () => {
    const res = await request(app).get('/api/delivery/assignments?scope=history').set(auth(deliveryToken));
    expect(res.body[0].deliveryOtp).toBeUndefined();
  });

  it('customer can return a delivered order; stock is restored after pickup', async () => {
    const ret = await request(app).post(`/api/orders/${orderId}/return`).set(auth(customerToken)).send({ reason: 'Defective' });
    expect(ret.body.status).toBe('return_requested');
    await request(app).put(`/api/seller/orders/${orderId}/return`).set(auth(sellerToken)).send({ action: 'approve' });
    const returnOtp = (await Order.findById(orderId)).returnOtp;
    const res = await request(app).post(`/api/delivery/${orderId}/verify`).set(auth(deliveryToken)).send({ otp: returnOtp });
    expect(res.body.status).toBe('returned');
    expect((await Product.findById(product._id)).stock).toBe(15);
  });
});

describe('Admin dashboard', () => {
  it('returns aggregated statistics', async () => {
    const res = await request(app).get('/api/admin/dashboard').set(auth(adminToken));
    expect(res.status).toBe(200);
    expect(res.body.orders).toBe(1);
  });
});
