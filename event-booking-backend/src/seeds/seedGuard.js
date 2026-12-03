const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Kiểm tra an toàn trước khi chạy bất kỳ script nạp dữ liệu mẫu (seed) nào:
 * 1. Đọc chuỗi kết nối từ MONGODB_URI (hoặc tương thích MONGO_URI).
 * 2. Cảnh báo rõ bằng tiếng Việt rằng seed sẽ XÓA dữ liệu cũ.
 * 3. Nếu NODE_ENV=production, bắt buộc có biến CONFIRM_SEED=yes mới cho phép chạy.
 */
function assertSeedAllowed(scriptName = 'seedAll.js') {
  if (!process.env.MONGODB_URI && process.env.MONGO_URI) {
    process.env.MONGODB_URI = process.env.MONGO_URI;
  }

  const mongoUri = (process.env.MONGODB_URI || '').trim();
  if (!mongoUri) {
    console.error(`❌ [${scriptName}] Thiếu biến môi trường MONGODB_URI! Vui lòng cung cấp chuỗi kết nối MongoDB Atlas / cục bộ.`);
    process.exit(1);
  }

  const maskedUri = mongoUri.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:***@');
  const nodeEnv = (process.env.NODE_ENV || 'development').trim();

  console.warn('========================================================================');
  console.warn(`⚠️  [CẢNH BÁO DỮ LIỆU] Script "${scriptName}" SẼ XÓA DỮ LIỆU CŨ`);
  console.warn(`   Môi trường (NODE_ENV): ${nodeEnv}`);
  console.warn(`   Cơ sở dữ liệu đích  : ${maskedUri}`);
  console.warn('========================================================================');

  if (nodeEnv === 'production' && process.env.CONFIRM_SEED !== 'yes') {
    console.error('❌ [CHẶN AN TOÀN PRODUCTION] Bạn đang chạy nạp dữ liệu mẫu ở môi trường NODE_ENV=production.');
    console.error('👉 Để xác nhận chấp nhận xóa dữ liệu cũ và nạp dữ liệu mẫu mới, hãy đặt biến CONFIRM_SEED=yes rồi chạy lại.');
    process.exit(1);
  }

  return mongoUri;
}

module.exports = { assertSeedAllowed };
