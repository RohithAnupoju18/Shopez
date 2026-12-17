const Product = require('../models/Product');
const StockLog = require('../models/StockLog');
const notify = require('./notify');

/**
 * Atomically change product stock and write a stock log entry.
 * Returns the updated product, or null if there was not enough stock.
 */
async function changeStock(productId, delta, reason, { order, user, note } = {}) {
  const filter = { _id: productId };
  if (delta < 0) filter.stock = { $gte: -delta };
  const p = await Product.findOneAndUpdate(filter, { $inc: { stock: delta } }, { new: true });
  if (!p) return null;
  await StockLog.create({
    product: p._id,
    seller: p.seller,
    change: delta,
    previousStock: p.stock - delta,
    newStock: p.stock,
    reason,
    order,
    by: user,
    note,
  });
  if (delta < 0 && p.stock <= p.reorderPoint) {
    await notify(p.seller, 'Low stock alert', `${p.name} has only ${p.stock} left (reorder point ${p.reorderPoint}).`, 'inventory', '/seller/inventory');
  }
  return p;
}

module.exports = { changeStock };
