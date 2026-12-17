const mongoose = require('mongoose');

module.exports = async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/shopez';
  await mongoose.connect(uri, { dbName: 'shopez' });
  console.log('MongoDB connected:', mongoose.connection.host);
};
