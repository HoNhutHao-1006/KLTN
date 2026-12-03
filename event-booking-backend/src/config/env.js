/**
 * Kiểm tra và chuẩn hóa biến môi trường cho Backend (Render / Local)
 * Không lưu bất kỳ bí mật viết cứng nào trong mã nguồn.
 */
function parseClientOrigins(rawClientUrl, nodeEnv) {
  const origins = new Set();
  if (rawClientUrl) {
    rawClientUrl
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean)
      .forEach((o) => origins.add(o));
  }
  if (nodeEnv !== 'production') {
    origins.add('http://localhost:5173');
    origins.add('http://127.0.0.1:5173');
  }
  return Array.from(origins);
}

function loadAndValidateEnv() {
  const nodeEnv = (process.env.NODE_ENV || 'development').trim();
  const isProduction = nodeEnv === 'production';

  // Hỗ trợ tương thích tên biến cũ sang tên biến chuẩn triển khai
  if (!process.env.MONGODB_URI && process.env.MONGO_URI) {
    process.env.MONGODB_URI = process.env.MONGO_URI;
  }
  if (!process.env.CLIENT_URL && process.env.FRONTEND_URL) {
    process.env.CLIENT_URL = process.env.FRONTEND_URL;
  }

  const missing = [];
  if (!process.env.MONGODB_URI || !process.env.MONGODB_URI.trim()) {
    missing.push('MONGODB_URI (Chuỗi kết nối cơ sở dữ liệu MongoDB / MongoDB Atlas)');
  }
  if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
    missing.push('JWT_SECRET (Khóa bí mật ký xác thực JWT)');
  }
  if (isProduction && (!process.env.CLIENT_URL || !process.env.CLIENT_URL.trim())) {
    missing.push('CLIENT_URL (Địa chỉ giao diện Frontend Vercel để cấu hình CORS)');
  }

  if (missing.length > 0) {
    console.error('================================================================');
    console.error('❌ [KHỞI ĐỘNG THẤT BẠI] Thiếu biến môi trường bắt buộc:');
    for (const item of missing) {
      console.error(`   - ${item}`);
    }
    console.error('👉 Vui lòng thiết lập đầy đủ trong tệp .env (cục bộ) hoặc mục Environment trên Render.');
    console.error('================================================================');
    process.exit(1);
  }

  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
    console.warn('⚠️ [CẢNH BÁO MÔI TRƯỜNG] Chưa cấu hình GEMINI_API_KEY — Các tính năng trợ lý AI sẽ dùng chế độ dự phòng.');
  }

  const port = Number(process.env.PORT) || 4000;
  const allowedOrigins = parseClientOrigins(process.env.CLIENT_URL || '', nodeEnv);
  const primaryClientUrl = allowedOrigins[0] || 'http://localhost:5173';

  return {
    nodeEnv,
    isProduction,
    port,
    mongodbUri: process.env.MONGODB_URI.trim(),
    jwtSecret: process.env.JWT_SECRET.trim(),
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    allowedOrigins,
    primaryClientUrl
  };
}

module.exports = {
  loadAndValidateEnv,
  parseClientOrigins
};
