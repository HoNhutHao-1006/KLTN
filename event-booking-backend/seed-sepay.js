const mongoose = require('mongoose');
require('dotenv').config();
const { assertSeedAllowed } = require('./src/seeds/seedGuard');

const PartnerPaymentAccount = require('./src/models/PartnerPaymentAccount');
const EventPaymentConfig = require('./src/models/EventPaymentConfig');
const PaymentException = require('./src/models/PaymentException');
const ProviderTransaction = require('./src/models/ProviderTransaction');
const LedgerEntry = require('./src/models/LedgerEntry');
const User = require('./src/models/User');
const Event = require('./src/models/Event');
const { hashApiKey } = require('./src/services/sepayPayment.service');

async function seedSepayData() {
  const mongoUri = assertSeedAllowed('seed-sepay.js');
  await mongoose.connect(mongoUri);
  console.log('📦 Kết nối MongoDB để khởi tạo dữ liệu mẫu SePay...');

  const partner = await User.findOne({ role: { $in: ['PARTNER', 'b2b', 'B2B'] } }) || await User.findOne();
  const accountant = await User.findOne({ role: { $in: ['ACCOUNTANT', 'accountant'] } }) || await User.findOne();
  const event = await Event.findOne({ title: /KOSMIK/i }) || await Event.findOne();

  if (!partner || !event) {
    console.log('⚠️ Không tìm thấy đối tác hoặc sự kiện để seed SePay');
    await mongoose.disconnect();
    return;
  }

  // 1. Tạo tài khoản nhận tiền đã xác minh của Đối tác cho KOSMIK 2026 (sử dụng tài khoản SePay thật hoặc biến môi trường)
  const targetBank = (process.env.SEPAY_BANK_NAME || 'MBBank').trim();
  const targetAcc = (process.env.SEPAY_SUB_ACCOUNT || process.env.SEPAY_ACCOUNT_NUMBER || '0974174376').trim();
  const targetHolder = (process.env.SEPAY_ACCOUNT_HOLDER || 'HO NHUT HAO').trim().toUpperCase();

  let accVerified = await PartnerPaymentAccount.findOne({
    partnerId: partner._id,
    soTaiKhoan: targetAcc
  });

  if (!accVerified) {
    const rawKey = (process.env.SEPAY_API_KEY || 'SP_KEY_KOSMIK_LIVE_SECRET_9974').trim();
    accVerified = await PartnerPaymentAccount.create({
      partnerId: partner._id,
      loai: 'NGAN_HANG_SEPAY',
      moiTruong: 'THU_NGHIEM',
      nganHang: targetBank,
      soTaiKhoan: targetAcc,
      tenChuTaiKhoan: targetHolder,
      maSoThue: '0316889988',
      trangThai: 'DA_XAC_MINH',
      ketNoi: {
        trangThai: 'DAT',
        lanKiemTraCuoi: new Date()
      },
      khoaThongBaoBam: hashApiKey(rawKey),
      khoaThongBaoBon: rawKey.slice(-4),
      khoaThongBaoDoiLuc: new Date(),
      nguoiKhaiBao: partner._id,
      nguoiXacMinh: accountant?._id,
      thoiDiemXacMinh: new Date()
    });
    console.log('✅ Đã tạo tài khoản đối tác ĐÃ XÁC MINH:', accVerified.tenChuTaiKhoan);
  }

  // 2. Tạo tài khoản đối tác CHỜ DUYỆT để Kế toán trải nghiệm duyệt/từ chối
  let accPending = await PartnerPaymentAccount.findOne({
    partnerId: partner._id,
    soTaiKhoan: '19036788990011'
  });

  if (!accPending) {
    accPending = await PartnerPaymentAccount.create({
      partnerId: partner._id,
      loai: 'NGAN_HANG_SEPAY',
      moiTruong: 'THU_NGHIEM',
      nganHang: 'Techcombank',
      soTaiKhoan: '19036788990011',
      tenChuTaiKhoan: 'CONG TY TNHH TRUYEN THONG SAO KIM',
      maSoThue: '0315778899',
      trangThai: 'CHO_DUYET',
      ketNoi: {
        trangThai: 'DANG_CHO_GIAO_DICH_THU'
      },
      nguoiKhaiBao: partner._id
    });
    console.log('✅ Đã tạo tài khoản đối tác CHỜ DUYỆT:', accPending.tenChuTaiKhoan);
  }

  // 3. Gắn tài khoản vào Sự kiện KOSMIK 2026
  let config = await EventPaymentConfig.findOne({ eventId: event._id });
  if (!config) {
    config = await EventPaymentConfig.create({
      eventId: event._id,
      moHinhBanVe: 'A',
      accountId: accVerified._id,
      thongTinChup: {
        nganHang: accVerified.nganHang,
        soTaiKhoan: accVerified.soTaiKhoan,
        tenChuTaiKhoan: accVerified.tenChuTaiKhoan
      },
      ganBoi: accountant?._id,
      ganLuc: new Date(),
      khoaSauKyHopDong: true
    });
    console.log(`✅ Đã gắn tài khoản thanh toán cho sự kiện "${event.title}"`);
  }

  // 4. Tạo bút toán sổ cái mẫu
  const countLedger = await LedgerEntry.countDocuments({ eventId: event._id });
  if (countLedger === 0) {
    await LedgerEntry.create({
      loai: 'THU_VE_TRUC_TIEP',
      eventId: event._id,
      partnerId: partner._id,
      soTien: 1250000,
      thamChieu: 'LMN8K9X2P3A',
      trangThaiDoiSoat: 'CHUA_DOI_SOAT',
      ghiChu: 'Thanh toán 2 vé VIP Siêu Nhạc Hội KOSMIK 2026'
    });

    await LedgerEntry.create({
      loai: 'THU_VE_TRUC_TIEP',
      eventId: event._id,
      partnerId: partner._id,
      soTien: 650000,
      thamChieu: 'LMN3B7Y4Q8C',
      trangThaiDoiSoat: 'DA_DOI_SOAT',
      doiSoatBoi: accountant?._id,
      doiSoatLuc: new Date(),
      ghiChu: 'Thanh toán 1 vé Standard - Đã khớp sao kê Vietcombank'
    });
    console.log('✅ Đã tạo các bút toán sổ cái tiền vé mẫu');
  }

  // 5. Tạo ngoại lệ thanh toán mẫu cho Kế toán xử lý
  const countEx = await PaymentException.countDocuments({ accountId: accVerified._id });
  if (countEx === 0) {
    const fakeTx = await ProviderTransaction.create({
      accountId: accVerified._id,
      giaoDichSepayId: 88812345,
      soTien: 450000,
      noiDung: 'Nguyen Van B chuyen khoan ve LMN9Z8X7C6V',
      ngayGiaoDich: new Date(),
      soTaiKhoanNhan: accVerified.soTaiKhoan,
      loaiGiaoDich: 'TIEN_VAO',
      maThanhToanTachDuoc: 'LMN9Z8X7C6V',
      trangThaiXuLy: 'LECH'
    });

    await PaymentException.create({
      loai: 'THIEU_TIEN',
      accountId: accVerified._id,
      providerTransactionId: fakeTx._id,
      soTienNhan: 450000,
      soTienYeuCau: 650000,
      trangThai: 'MO',
      ghiChu: 'Khách hàng chuyển thiếu 200.000 đ so với giá trị vé đơn hàng'
    });
    console.log('✅ Đã tạo giao dịch lệch mẫu trong hàng chờ của Kế toán');
  }

  console.log('🎉 Hoàn tất nạp dữ liệu mẫu SePay Mô hình A!\n');
  await mongoose.disconnect();
}

if (require.main === module) {
  seedSepayData().catch(console.error);
}

module.exports = seedSepayData;
