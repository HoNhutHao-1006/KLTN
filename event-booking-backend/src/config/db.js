const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoUri = (process.env.MONGODB_URI || process.env.MONGO_URI || '').trim();
  if (!mongoUri) {
    console.error('❌ [CSDL] Thiếu biến môi trường MONGODB_URI. Dừng máy chủ.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000
    });
    const maskedUri = mongoUri.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:***@');
    console.log(`📦 Đã kết nối MongoDB thành công: ${maskedUri}`);
  } catch (err) {
    console.error('❌ [CSDL] Không thể kết nối tới MongoDB:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
module.exports.connectDB = connectDB;
