/**
 * Script nạp toàn bộ dữ liệu mẫu Lumina EMS (tương thích MongoDB Atlas M0 & chạy cục bộ)
 * Cách chạy:
 *   - Môi trường cục bộ : npm run seed
 *   - Môi trường production (Atlas): NODE_ENV=production CONFIRM_SEED=yes MONGODB_URI="mongodb+srv://..." npm run seed
 */
const path = require('path');
const { spawnSync } = require('child_process');
const { assertSeedAllowed } = require('./seedGuard');

function runStep(label, scriptRelativePath, env) {
  console.log(`\n▶ [${label}] Đang chạy ${scriptRelativePath}...`);
  const scriptFullPath = path.resolve(__dirname, '../../', scriptRelativePath);
  const result = spawnSync(process.execPath, [scriptFullPath], {
    stdio: 'inherit',
    env
  });
  if (result.status !== 0) {
    console.error(`❌ [${label}] Thất bại với mã thoát ${result.status}. Dừng tiến trình nạp dữ liệu mẫu.`);
    process.exit(result.status || 1);
  }
}

function main() {
  const mongoUri = assertSeedAllowed('src/seeds/seedAll.js');

  const sharedEnv = {
    ...process.env,
    MONGODB_URI: mongoUri,
    MONGO_URI: mongoUri
  };

  runStep('1/5 - Dữ liệu cốt lõi, 10 vai trò & sự kiện', 'seed.js', sharedEnv);
  runStep('2/5 - Sơ đồ khu vực & ghế ngồi sự kiện', 'seed-seats.js', sharedEnv);
  runStep('3/5 - Cấu hình đối tác thanh toán SePay', 'seed-sepay.js', sharedEnv);
  runStep('4/5 - Hồ sơ nhà cung cấp & mời thầu RFQ', 'seed-rfq.js', sharedEnv);
  runStep('5/5 - Phân ca & lịch sử điểm danh nhân sự', 'seed-attendance.js', sharedEnv);

  console.log('\n🎉 Hoàn tất nạp toàn bộ dữ liệu mẫu Lumina EMS lên cơ sở dữ liệu!');
}

main();
