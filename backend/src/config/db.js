const mongoose = require('mongoose');

let cached = global._mongooseConnection;

const connectDB = async () => {
  if (cached || mongoose.connection.readyState === 1) return;
  try {
    cached = await mongoose.connect(process.env.MONGO_URI);
    global._mongooseConnection = cached;
    console.log('Ket noi MongoDB thanh cong!');
  } catch (err) {
    console.error('Ket noi MongoDB that bai!:', err.message);
    if (typeof window === 'undefined' && require.main === module) process.exit(1);
    throw err;
  }
};

module.exports = connectDB;