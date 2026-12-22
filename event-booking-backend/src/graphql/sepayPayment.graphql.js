const crypto = require('crypto');
const PartnerPaymentAccount = require('../models/PartnerPaymentAccount');
const EventPaymentConfig = require('../models/EventPaymentConfig');
const PaymentIntent = require('../models/PaymentIntent');
const ProviderTransaction = require('../models/ProviderTransaction');
const PaymentException = require('../models/PaymentException');
const LedgerEntry = require('../models/LedgerEntry');
const PaymentAuditLog = require('../models/PaymentAuditLog');
const PaymentWebhookLog = require('../models/PaymentWebhookLog');
const AccountChangeRequest = require('../models/AccountChangeRequest');
const Event = require('../models/Event');
const Order = require('../models/Order');
const User = require('../models/User');
const { Seat } = require('../models/Floorplan');
const { getSeatHoldMinutes } = require('../services/systemConfig.service');
const { ensureEventPricingConsistency } = require('../services/ticketTierSync.service');
const {
  hashApiKey,
  generatePaymentCode,
  generateQrImageUrl,
  maskAccountNumber,
  isLegacyFakeSeedAccount,
  syncDefaultSepayAccountOnBoot,
  pollSepayUserApiForIntent,
  processSepayWebhook,
  PAYMENT_HOLD_MINUTES,
  PAYMENT_ENV
} = require('../services/sepayPayment.service');

function requireAuth(context) {
  if (!context || !context.user) {
    throw new Error('Yêu cầu đăng nhập để thực hiện thao tác này!');
  }
  return context.user;
}

/**
 * Tự động xác định URL công khai của máy chủ Backend (Render) để cấu hình Webhook trên my.sepay.vn
 * Tuyệt đối tránh trả về domain Frontend tĩnh (Vercel) hoặc localhost khi đang chạy trên Render
 */
function getBaseUrl(context) {
  const clientOrigins = String(process.env.CLIENT_URL || '')
    .split(',')
    .map(s => s.trim().replace(/\/+$/, '').toLowerCase())
    .filter(Boolean);

  const isProd = process.env.NODE_ENV === 'production';
  const configuredBase = String(process.env.PAYMENT_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');

  if (configuredBase) {
    const lowerCfg = configuredBase.toLowerCase();
    const isLocalCfg = lowerCfg.includes('localhost') || lowerCfg.includes('127.0.0.1');
    const isFrontendDomain = clientOrigins.includes(lowerCfg);
    if ((!isProd || !isLocalCfg) && !isFrontendDomain) {
      return configuredBase;
    }
  }

  const renderUrl = String(process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '');
  if (renderUrl) {
    return renderUrl;
  }

  const req = context?.req;
  if (req && req.headers) {
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (rawHost) {
      const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || (rawHost.includes('localhost') ? 'http' : 'https'))
        .split(',')[0]
        .trim();
      const candidate = `${rawProto}://${rawHost}`.replace(/\/+$/, '');
      if (!clientOrigins.includes(candidate.toLowerCase())) {
        return candidate;
      }
    }
  }

  return configuredBase || 'http://localhost:4000';
}

const sepayPaymentTypeDefs = `#graphql
  enum TrangThaiTaiKhoanThanhToan {
    NHAP
    CHO_DUYET
    DA_XAC_MINH
    TU_CHOI
    TAM_NGUNG
    DA_THAY_THE
  }

  enum TrangThaiKetNoi {
    CHUA_KIEM_TRA
    DANG_CHO_GIAO_DICH_THU
    DAT
    THAT_BAI
  }

  enum TrangThaiThanhToan {
    CHO_THANH_TOAN
    DA_THANH_TOAN
    HET_HAN
    DA_HUY
    CAN_XU_LY
  }

  type TaiKhoanNhanTien {
    id: ID!
    nganHang: String!
    soTaiKhoanChe: String!
    soTaiKhoanDayDu: String
    tenChuTaiKhoan: String!
    maSoThue: String
    moiTruong: String!
    trangThai: TrangThaiTaiKhoanThanhToan!
    ketNoi: TrangThaiKetNoi!
    lanKiemTraCuoi: String
    diaChiNhanThongBao: String!
    diaChiWebhookChung: String!
    coKhoaThongBao: Boolean!
    khoaThongBaoBon: String
    khoaGoc: String
    soTaiKhoanPhu: String
    partnerId: ID!
    partnerName: String
    thoiDiemXacMinh: String
    nguoiXacMinhTen: String
    lyDoTuChoi: String
    lyDoTamNgung: String
  }

  type KetQuaTaoKhoa {
    khoaGoc: String!
  }

  type DieuKienMoBan {
    ten: String!
    dat: Boolean!
    lyDo: String
  }

  type ThongTinThanhToan {
    intentId: ID!
    orderId: ID
    soTien: Float!
    nganHang: String!
    soTaiKhoan: String!
    tenChuTaiKhoan: String!
    noiDungChuyenKhoan: String!
    hetHanLuc: String!
    conLaiGiay: Int
    thoiGianGiuPhut: Int
    duongDanAnhQr: String!
    trangThai: TrangThaiThanhToan!
  }

  type GiaoDichCanXuLy {
    id: ID!
    loai: String!
    soTienNhan: Float!
    soTienYeuCau: Float
    noiDungChuyenKhoan: String
    ngayGiaoDich: String
    maThanhToanTachDuoc: String
    intentId: ID
    orderId: ID
    accountId: ID
    tenChuTaiKhoan: String
    nganHang: String
    trangThai: String!
    ghiChu: String
    huongXuLy: String
    nguoiXuLy: String
    xuLyLuc: String
  }

  type BatToanSoCai {
    id: ID!
    loai: String!
    eventId: ID!
    eventTitle: String
    partnerId: ID!
    partnerName: String
    orderId: ID
    soTien: Float!
    thamChieu: String
    trangThaiDoiSoat: String!
    doiSoatBoiTen: String
    doiSoatLuc: String
    ghiChu: String
    taoLuc: String!
  }

  type YeuCauDoiTaiKhoan {
    id: ID!
    eventId: ID!
    eventTitle: String
    taiKhoanHienTai: TaiKhoanNhanTien
    taiKhoanMoi: TaiKhoanNhanTien
    lyDo: String!
    trangThai: String!
    nguoiYeuCau: String
    ngayYeuCau: String
  }

  type NhatKyWebhookSepay {
    id: ID!
    accountId: ID
    nhanLuc: String
    ip: String
    ketQuaXacThuc: String!
    ketQuaXuLy: String
    ghiChuLoi: String
    rawBody: String
  }

  input KhaiBaoTaiKhoanInput {
    nganHang: String!
    soTaiKhoan: String!
    soTaiKhoanPhu: String
    tenChuTaiKhoan: String!
    maSoThue: String
    moiTruong: String
  }

  extend type Query {
    taiKhoanNhanTienCuaToi: [TaiKhoanNhanTien!]!
    taiKhoanChoDuyet: [TaiKhoanNhanTien!]!
    tatCaTaiKhoanDoiTac: [TaiKhoanNhanTien!]!
    kiemTraDieuKienMoBan(eventId: ID!): [DieuKienMoBan!]!
    trangThaiThanhToanDon(orderId: ID!): ThongTinThanhToan!
    giaoDichCanXuLy(trangThai: String): [GiaoDichCanXuLy!]!
    soCaiDongTienSuKien(eventId: ID): [BatToanSoCai!]!
    danhSachYeuCauDoiTaiKhoan: [YeuCauDoiTaiKhoan!]!
    cauHinhThanhToanSuKien(eventId: ID!): TaiKhoanNhanTien
    nhatKyWebhookSepay(limit: Int): [NhatKyWebhookSepay!]!
    danhSachYeuCauThanhToanGanDay(limit: Int): [ThongTinThanhToan!]!
  }

  extend type Mutation {
    khaiBaoTaiKhoanNhanTien(input: KhaiBaoTaiKhoanInput!): TaiKhoanNhanTien!
    suaTaiKhoanNhanTien(id: ID!, input: KhaiBaoTaiKhoanInput!): TaiKhoanNhanTien!
    taoKhoaThongBao(id: ID!): KetQuaTaoKhoa!
    taoGiaoDichKiemTraKetNoi(id: ID!): ThongTinThanhToan!
    giaLapWebhookKiemTraKetNoi(id: ID!): TaiKhoanNhanTien!
    guiDuyetTaiKhoan(id: ID!): TaiKhoanNhanTien!
    duyetTaiKhoan(id: ID!, ghiChu: String): TaiKhoanNhanTien!
    tuChoiTaiKhoan(id: ID!, lyDo: String!): TaiKhoanNhanTien!
    tamNgungTaiKhoan(id: ID!, lyDo: String!): TaiKhoanNhanTien!
    kichHoatLaiTaiKhoan(id: ID!): TaiKhoanNhanTien!
    ganTaiKhoanChoSuKien(eventId: ID!, accountId: ID!): Boolean!
    yeuCauDoiTaiKhoanSuKien(eventId: ID!, accountId: ID!, lyDo: String!): ID!
    duyetDoiTaiKhoanSuKien(yeuCauId: ID!): Boolean!
    taoThanhToanVe(orderId: ID!): ThongTinThanhToan!
    xuLyGiaoDichLech(id: ID!, huongXuLy: String!, ghiChu: String!): Boolean!
    danhDauDaDoiSoat(ledgerIds: [ID!]!): Boolean!
    moBanVeSuKien(eventId: ID!): Event!
  }
`;

function mapAccountToGql(acc, baseUrl, viewer, extra = {}) {
  const isAccountantOrAdmin = viewer && ['accountant', 'admin', 'manager'].includes(String(viewer.role || '').toLowerCase());
  const isOwner = viewer && String(acc.partnerId?._id || acc.partnerId || '') === String(viewer._id || viewer.id || '');
  return {
    id: acc._id.toString(),
    nganHang: acc.nganHang,
    soTaiKhoanChe: maskAccountNumber(acc.soTaiKhoan),
    soTaiKhoanDayDu: (isAccountantOrAdmin || isOwner) ? acc.soTaiKhoan : null,
    soTaiKhoanPhu: acc.soTaiKhoanPhu || '',
    tenChuTaiKhoan: acc.tenChuTaiKhoan,
    maSoThue: acc.maSoThue || '',
    moiTruong: acc.moiTruong,
    trangThai: acc.trangThai,
    ketNoi: acc.ketNoi?.trangThai || 'CHUA_KIEM_TRA',
    lanKiemTraCuoi: acc.ketNoi?.lanKiemTraCuoi ? acc.ketNoi.lanKiemTraCuoi.toISOString() : null,
    diaChiNhanThongBao: `${baseUrl}/payments/sepay/webhook/${acc._id}`,
    diaChiWebhookChung: `${baseUrl}/payments/sepay/webhook`,
    coKhoaThongBao: Boolean(acc.khoaThongBaoBam),
    khoaThongBaoBon: acc.khoaThongBaoBon || '',
    khoaGoc: extra.khoaGoc || null,
    partnerId: acc.partnerId?._id ? acc.partnerId._id.toString() : (acc.partnerId ? acc.partnerId.toString() : ''),
    partnerName: acc.partnerId?.fullname || acc.partnerId?.username || '',
    thoiDiemXacMinh: acc.thoiDiemXacMinh ? acc.thoiDiemXacMinh.toISOString() : null,
    nguoiXacMinhTen: acc.nguoiXacMinh?.fullname || acc.nguoiXacMinh?.username || '',
    lyDoTuChoi: acc.lyDoTuChoi || '',
    lyDoTamNgung: acc.lyDoTamNgung || ''
  };
}

const sepayPaymentResolvers = {
  Query: {
    taiKhoanNhanTienCuaToi: async (_, __, context) => {
      const user = requireAuth(context);
      const baseUrl = getBaseUrl(context);
      const accounts = await PartnerPaymentAccount.find({
        partnerId: user._id,
        trangThai: { $ne: 'DA_THAY_THE' }
      }).populate('partnerId nguoiXacMinh').sort({ createdAt: -1 });

      return accounts.map(a => mapAccountToGql(a, baseUrl, user));
    },

    taiKhoanChoDuyet: async (_, __, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Kế toán hoặc Quản trị viên mới có quyền xem danh sách tài khoản chờ duyệt!');
      }

      const baseUrl = getBaseUrl(context);
      const accounts = await PartnerPaymentAccount.find({
        trangThai: 'CHO_DUYET'
      }).populate('partnerId nguoiXacMinh').sort({ createdAt: -1 });

      return accounts.map(a => mapAccountToGql(a, baseUrl, user));
    },

    tatCaTaiKhoanDoiTac: async (_, __, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'manager', 'admin', 'employee', 'organizer'].includes(userRole)) {
        throw new Error('Bạn không có quyền xem toàn bộ tài khoản đối tác!');
      }

      const baseUrl = getBaseUrl(context);
      const accounts = await PartnerPaymentAccount.find({
        trangThai: { $ne: 'DA_THAY_THE' }
      }).populate('partnerId nguoiXacMinh').sort({ createdAt: -1 });

      return accounts.map(a => mapAccountToGql(a, baseUrl, user));
    },

    cauHinhThanhToanSuKien: async (_, { eventId }, context) => {
      const config = await EventPaymentConfig.findOne({ eventId }).populate('accountId');
      if (!config || !config.accountId) return null;
      const baseUrl = getBaseUrl(context);
      return mapAccountToGql(config.accountId, baseUrl, context.user);
    },

    kiemTraDieuKienMoBan: async (_, { eventId }, context) => {
      const event = await Event.findById(eventId);
      if (!event) throw new Error('Không tìm thấy sự kiện!');

      const conditions = [];

      // Điều kiện 1: Sự kiện thuộc mô hình A và đã có hợp đồng
      const isModelA = (event.pricingModel || event.moHinhKinhDoanh || 'A') === 'A';
      conditions.push({
        ten: 'Sự kiện thuộc Mô hình A (Đối tác tự bán vé & tự thu tiền)',
        dat: isModelA,
        lyDo: isModelA ? 'Đúng mô hình A theo hợp đồng' : 'Sự kiện không thuộc mô hình bán vé A'
      });

      // Điều kiện 2: Có cấu hình tài khoản nhận tiền
      const config = await EventPaymentConfig.findOne({ eventId }).populate('accountId');
      const hasConfig = Boolean(config && config.accountId);
      conditions.push({
        ten: 'Đã gắn tài khoản ngân hàng nhận tiền vé của Đối tác',
        dat: hasConfig,
        lyDo: hasConfig ? `Tài khoản: ${config.thongTinChup?.nganHang} - ${maskAccountNumber(config.thongTinChup?.soTaiKhoan)}` : 'Chưa gắn tài khoản ngân hàng cho sự kiện'
      });

      if (!hasConfig) {
        conditions.push({
          ten: 'Tài khoản ngân hàng đã được Kế toán xác minh',
          dat: false,
          lyDo: 'Chưa có tài khoản nhận tiền'
        });
        conditions.push({
          ten: 'Kết nối SePay hoạt động tốt (Đã kiểm tra thử nghiệm)',
          dat: false,
          lyDo: 'Chưa có tài khoản nhận tiền'
        });
        return conditions;
      }

      const account = config.accountId;

      // Điều kiện 3: Tài khoản đã được Kế toán xác minh
      const isApproved = account.trangThai === 'DA_XAC_MINH';
      conditions.push({
        ten: 'Tài khoản ngân hàng đã được Kế toán xác minh',
        dat: isApproved,
        lyDo: isApproved 
          ? `Đã duyệt lúc ${account.thoiDiemXacMinh ? new Date(account.thoiDiemXacMinh).toLocaleDateString('vi-VN') : 'Trước đó'}` 
          : `Trạng thái hiện tại: ${account.trangThai}`
      });

      // Điều kiện 4: Tài khoản không bị tạm ngưng
      const notSuspended = account.trangThai !== 'TAM_NGUNG';
      conditions.push({
        ten: 'Tài khoản ngân hàng hoạt động bình thường (Không bị tạm ngưng)',
        dat: notSuspended,
        lyDo: notSuspended ? 'Tài khoản đang hoạt động' : `Tài khoản bị tạm ngưng: ${account.lyDoTamNgung}`
      });

      // Điều kiện 5: Kết nối SePay đạt
      const isConnected = account.ketNoi?.trangThai === 'DAT';
      const daysSinceLastCheck = account.ketNoi?.lanKiemTraCuoi 
        ? (Date.now() - new Date(account.ketNoi.lanKiemTraCuoi).getTime()) / (1000 * 3600 * 24)
        : 999;
      const isRecent = daysSinceLastCheck <= 30;

      conditions.push({
        ten: 'Kết nối SePay hoạt động tốt (Đã kiểm tra thử nghiệm trong 30 ngày)',
        dat: isConnected && isRecent,
        lyDo: isConnected 
          ? (isRecent ? 'Kết nối đạt chuẩn kiểm tra thử nghiệm SePay' : 'Lần kiểm tra gần nhất đã quá 30 ngày, cần kiểm tra lại')
          : 'Chưa thực hiện kiểm tra giao dịch thử nghiệm thành công'
      });

      return conditions;
    },

    trangThaiThanhToanDon: async (_, { orderId }, context) => {
      let intent = await PaymentIntent.findOne({ orderId }).sort({ createdAt: -1 });
      if (!intent) {
        throw new Error('Chưa có thông tin thanh toán cho đơn hàng này.');
      }

      if (intent.trangThai === 'CHO_THANH_TOAN') {
        intent = await pollSepayUserApiForIntent(intent, context?.io);
      }

      const qrUrl = generateQrImageUrl({
        bank: intent.thongTinChup?.nganHang,
        accountNumber: intent.thongTinChup?.soTaiKhoan,
        amount: intent.soTien,
        code: intent.maThanhToan,
        accountName: intent.thongTinChup?.tenChuTaiKhoan
      });

      const holdMinutes = await getSeatHoldMinutes();
      const remainSec = intent.hetHanLuc
        ? Math.max(0, Math.floor((new Date(intent.hetHanLuc).getTime() - Date.now()) / 1000))
        : 0;

      return {
        intentId: intent._id.toString(),
        orderId: intent.orderId.toString(),
        soTien: intent.soTien,
        nganHang: intent.thongTinChup?.nganHang || '',
        soTaiKhoan: intent.thongTinChup?.soTaiKhoan || '',
        tenChuTaiKhoan: intent.thongTinChup?.tenChuTaiKhoan || '',
        noiDungChuyenKhoan: intent.maThanhToan,
        hetHanLuc: intent.hetHanLuc.toISOString(),
        conLaiGiay: remainSec,
        thoiGianGiuPhut: holdMinutes,
        duongDanAnhQr: qrUrl,
        trangThai: intent.trangThai
      };
    },

    giaoDichCanXuLy: async (_, { trangThai }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin', 'manager'].includes(userRole)) {
        throw new Error('Chỉ Kế toán hoặc Quản lý mới có quyền truy cập hàng chờ giao dịch cần xử lý!');
      }

      const query = {};
      if (trangThai) query.trangThai = trangThai;

      const exceptions = await PaymentException.find(query)
        .populate('providerTransactionId accountId nguoiXuLy')
        .sort({ createdAt: -1 });

      return exceptions.map(ex => ({
        id: ex._id.toString(),
        loai: ex.loai,
        soTienNhan: ex.soTienNhan,
        soTienYeuCau: ex.soTienYeuCau || null,
        noiDungChuyenKhoan: ex.providerTransactionId?.noiDung || '',
        ngayGiaoDich: ex.providerTransactionId?.ngayGiaoDich ? ex.providerTransactionId.ngayGiaoDich.toISOString() : null,
        maThanhToanTachDuoc: ex.providerTransactionId?.maThanhToanTachDuoc || '',
        intentId: ex.intentId ? ex.intentId.toString() : null,
        orderId: ex.orderId ? ex.orderId.toString() : null,
        accountId: ex.accountId?._id ? ex.accountId._id.toString() : null,
        tenChuTaiKhoan: ex.accountId?.tenChuTaiKhoan || '',
        nganHang: ex.accountId?.nganHang || '',
        trangThai: ex.trangThai,
        ghiChu: ex.ghiChu || '',
        huongXuLy: ex.huongXuLy || '',
        nguoiXuLy: ex.nguoiXuLy?.fullname || ex.nguoiXuLy?.username || '',
        xuLyLuc: ex.xuLyLuc ? ex.xuLyLuc.toISOString() : null
      }));
    },

    soCaiDongTienSuKien: async (_, { eventId }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();

      const query = {};
      if (eventId) query.eventId = eventId;

      // Nếu là đối tác, chỉ xem sự kiện của chính mình
      if (['partner', 'b2b'].includes(userRole)) {
        query.partnerId = user._id;
      }

      const entries = await LedgerEntry.find(query)
        .populate('eventId partnerId doiSoatBoi')
        .sort({ taoLuc: -1 });

      return entries.map(e => ({
        id: e._id.toString(),
        loai: e.loai,
        eventId: e.eventId?._id ? e.eventId._id.toString() : String(e.eventId),
        eventTitle: e.eventId?.title || 'Sự kiện âm nhạc',
        partnerId: e.partnerId?._id ? e.partnerId._id.toString() : String(e.partnerId),
        partnerName: e.partnerId?.fullname || e.partnerId?.username || '',
        orderId: e.orderId ? e.orderId.toString() : null,
        soTien: e.soTien,
        thamChieu: e.thamChieu || '',
        trangThaiDoiSoat: e.trangThaiDoiSoat,
        doiSoatBoiTen: e.doiSoatBoi?.fullname || e.doiSoatBoi?.username || '',
        doiSoatLuc: e.doiSoatLuc ? e.doiSoatLuc.toISOString() : null,
        ghiChu: e.ghiChu || '',
        taoLuc: e.taoLuc.toISOString()
      }));
    },

    danhSachYeuCauDoiTaiKhoan: async (_, __, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['manager', 'admin', 'bizadmin'].includes(userRole)) {
        throw new Error('Chỉ Quản lý mới có quyền duyệt yêu cầu đổi tài khoản sự kiện!');
      }

      const baseUrl = getBaseUrl(context);
      const list = await AccountChangeRequest.find()
        .populate('eventId taiKhoanHienTaiId taiKhoanMoiId nguoiYeuCau')
        .sort({ createdAt: -1 });

      return list.map(req => ({
        id: req._id.toString(),
        eventId: req.eventId?._id ? req.eventId._id.toString() : '',
        eventTitle: req.eventId?.title || '',
        taiKhoanHienTai: req.taiKhoanHienTaiId ? mapAccountToGql(req.taiKhoanHienTaiId, baseUrl, user) : null,
        taiKhoanMoi: req.taiKhoanMoiId ? mapAccountToGql(req.taiKhoanMoiId, baseUrl, user) : null,
        lyDo: req.lyDo,
        trangThai: req.trangThai,
        nguoiYeuCau: req.nguoiYeuCau?.fullname || req.nguoiYeuCau?.username || '',
        ngayYeuCau: req.createdAt ? req.createdAt.toISOString() : null
      }));
    },

    nhatKyWebhookSepay: async (_, { limit = 20 }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin', 'manager'].includes(userRole)) {
        throw new Error('Chỉ Kế toán hoặc Quản trị viên mới có quyền xem nhật ký Webhook SePay!');
      }
      const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
      const logs = await PaymentWebhookLog.find().sort({ nhanLuc: -1 }).limit(safeLimit);
      return logs.map(l => ({
        id: l._id.toString(),
        accountId: l.accountId ? l.accountId.toString() : null,
        nhanLuc: l.nhanLuc ? l.nhanLuc.toISOString() : null,
        ip: l.ip || '',
        ketQuaXacThuc: l.ketQuaXacThuc,
        ketQuaXuLy: l.ketQuaXuLy || '',
        ghiChuLoi: l.ghiChuLoi || '',
        rawBody: l.rawBody || ''
      }));
    },

    danhSachYeuCauThanhToanGanDay: async (_, { limit = 15 }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin', 'manager'].includes(userRole)) {
        throw new Error('Chỉ Kế toán hoặc Quản trị viên mới có quyền xem danh sách yêu cầu thanh toán!');
      }
      const safeLimit = Math.min(Math.max(Number(limit) || 15, 1), 50);
      const intents = await PaymentIntent.find().sort({ createdAt: -1 }).limit(safeLimit);
      const holdMinutes = await getSeatHoldMinutes();
      return intents.map(intent => ({
        intentId: intent._id.toString(),
        orderId: intent.orderId ? intent.orderId.toString() : null,
        soTien: intent.soTien,
        nganHang: intent.thongTinChup?.nganHang || '',
        soTaiKhoan: intent.thongTinChup?.soTaiKhoan || '',
        tenChuTaiKhoan: intent.thongTinChup?.tenChuTaiKhoan || '',
        noiDungChuyenKhoan: intent.maThanhToan,
        hetHanLuc: intent.hetHanLuc ? intent.hetHanLuc.toISOString() : new Date().toISOString(),
        conLaiGiay: intent.hetHanLuc ? Math.max(0, Math.floor((new Date(intent.hetHanLuc).getTime() - Date.now()) / 1000)) : 0,
        thoiGianGiuPhut: holdMinutes,
        duongDanAnhQr: generateQrImageUrl({
          bank: intent.thongTinChup?.nganHang,
          accountNumber: intent.thongTinChup?.soTaiKhoan,
          amount: intent.soTien,
          code: intent.maThanhToan,
          accountName: intent.thongTinChup?.tenChuTaiKhoan
        }),
        trangThai: intent.trangThai
      }));
    }
  },

  Mutation: {
    // 8.1 Đối tác khai báo tài khoản
    khaiBaoTaiKhoanNhanTien: async (_, { input }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['partner', 'b2b', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Đối tác (B2B) mới có quyền khai báo tài khoản nhận tiền vé!');
      }

      if (!input.nganHang || !input.soTaiKhoan || !input.tenChuTaiKhoan) {
        throw new Error('Vui lòng nhập đầy đủ ngân hàng, số tài khoản và tên chủ tài khoản!');
      }

      // Kiểm tra trùng tài khoản đang hoạt động
      const env = input.moiTruong || (PAYMENT_ENV === 'production' ? 'THAT' : 'THU_NGHIEM');
      const existing = await PartnerPaymentAccount.findOne({
        partnerId: user._id,
        nganHang: input.nganHang.trim(),
        soTaiKhoan: input.soTaiKhoan.trim(),
        moiTruong: env,
        trangThai: { $ne: 'DA_THAY_THE' }
      });

      if (existing) {
        throw new Error(`Tài khoản ${input.soTaiKhoan} tại ngân hàng ${input.nganHang} đã được khai báo trên hệ thống!`);
      }

      // Tự động sinh Khóa xác thực API đầu tiên và trả khóa gốc ngay 1 lần cho người khai báo
      const rawApiKey = crypto.randomBytes(32).toString('hex');
      const hashedKey = hashApiKey(rawApiKey);
      const last4 = rawApiKey.slice(-4);

      const account = new PartnerPaymentAccount({
        partnerId: user._id,
        nganHang: input.nganHang.trim(),
        soTaiKhoan: input.soTaiKhoan.trim(),
        soTaiKhoanPhu: (input.soTaiKhoanPhu || '').trim(),
        tenChuTaiKhoan: input.tenChuTaiKhoan.trim().toUpperCase(),
        maSoThue: (input.maSoThue || '').trim(),
        moiTruong: env,
        trangThai: 'NHAP',
        ketNoi: { trangThai: 'CHUA_KIEM_TRA' },
        khoaThongBaoBam: hashedKey,
        khoaThongBaoBon: last4,
        khoaThongBaoDoiLuc: new Date(),
        nguoiKhaiBao: user._id
      });

      await account.save();

      await PaymentAuditLog.create({
        thaoTac: 'KHAI_BAO_TAI_KHOAN',
        doiTuong: 'PartnerPaymentAccount',
        doiTuongId: String(account._id),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        giaTriMoi: {
          nganHang: account.nganHang,
          soTaiKhoanChe: maskAccountNumber(account.soTaiKhoan),
          tenChuTaiKhoan: account.tenChuTaiKhoan
        },
        ghiChu: 'Khai báo tài khoản nhận tiền vé mới (Trạng thái Nháp)'
      });

      const baseUrl = getBaseUrl(context);
      return mapAccountToGql(account, baseUrl, user, { khoaGoc: rawApiKey });
    },

    // Sửa tài khoản (chỉ khi ở trạng thái Nháp hoặc Từ chối)
    suaTaiKhoanNhanTien: async (_, { id, input }, context) => {
      const user = requireAuth(context);
      const account = await PartnerPaymentAccount.findById(id);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      if (String(account.partnerId) !== String(user._id) && !['admin'].includes(String(user.role || '').toLowerCase())) {
        throw new Error('Bạn chỉ có quyền sửa tài khoản của chính mình!');
      }

      if (!['NHAP', 'TU_CHOI'].includes(account.trangThai)) {
        throw new Error('Tài khoản đã được gửi duyệt hoặc đã xác minh, không được sửa trực tiếp! Vui lòng khai báo tài khoản mới thay thế.');
      }

      account.nganHang = input.nganHang.trim();
      account.soTaiKhoan = input.soTaiKhoan.trim();
      account.tenChuTaiKhoan = input.tenChuTaiKhoan.trim().toUpperCase();
      if (input.maSoThue !== undefined) account.maSoThue = input.maSoThue.trim();
      account.trangThai = 'NHAP';
      account.ketNoi.trangThai = 'CHUA_KIEM_TRA';
      await account.save();

      const baseUrl = getBaseUrl(context);
      return mapAccountToGql(account, baseUrl, user);
    },

    // Xoay khóa / Tạo khóa xác thực mới (Trả khóa gốc đúng một lần)
    taoKhoaThongBao: async (_, { id }, context) => {
      const user = requireAuth(context);
      const account = await PartnerPaymentAccount.findById(id);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      if (String(account.partnerId) !== String(user._id) && !['admin'].includes(String(user.role || '').toLowerCase())) {
        throw new Error('Bạn không có quyền xoay khóa cho tài khoản này!');
      }

      const rawApiKey = crypto.randomBytes(32).toString('hex');
      const hashedKey = hashApiKey(rawApiKey);
      const last4 = rawApiKey.slice(-4);

      account.khoaThongBaoBam = hashedKey;
      account.khoaThongBaoBon = last4;
      account.khoaThongBaoDoiLuc = new Date();
      await account.save();

      await PaymentAuditLog.create({
        thaoTac: 'XOAY_KHOA_XAC_THUC',
        doiTuong: 'PartnerPaymentAccount',
        doiTuongId: String(account._id),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        ghiChu: `Đã tạo khóa xác thực mới (4 số cuối: ${last4}). Khóa cũ lập tức vô hiệu lực.`
      });

      return { khoaGoc: rawApiKey };
    },

    // Tạo giao dịch kiểm tra kết nối (Mã LMNTEST...)
    taoGiaoDichKiemTraKetNoi: async (_, { id }, context) => {
      const user = requireAuth(context);
      const account = await PartnerPaymentAccount.findById(id);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      const testCode = generatePaymentCode('LMNTEST');
      const testAmount = 2000; // 2.000 đồng thử nghiệm

      account.maKiemTraKetNoi = testCode;
      account.ketNoi = {
        ...(account.ketNoi || {}),
        trangThai: 'DANG_CHO_GIAO_DICH_THU',
        maKiemTraKetNoi: testCode
      };
      await account.save();

      const qrUrl = generateQrImageUrl({
        bank: account.nganHang,
        accountNumber: account.soTaiKhoanPhu || account.soTaiKhoan,
        amount: testAmount,
        code: testCode,
        accountName: account.tenChuTaiKhoan
      });

      const expireAt = new Date(Date.now() + 30 * 60 * 1000); // 30 phút

      return {
        intentId: account._id.toString(),
        soTien: testAmount,
        nganHang: account.nganHang,
        soTaiKhoan: account.soTaiKhoanPhu || account.soTaiKhoan,
        tenChuTaiKhoan: account.tenChuTaiKhoan,
        noiDungChuyenKhoan: testCode,
        hetHanLuc: expireAt.toISOString(),
        conLaiGiay: 30 * 60,
        thoiGianGiuPhut: 30,
        duongDanAnhQr: qrUrl,
        trangThai: 'CHO_THANH_TOAN'
      };
    },

    // Giả lập bắn Webhook thử nghiệm ngay trên hệ thống để xác nhận luồng xử lý nội bộ (chế độ Thử nghiệm / kiểm tra nhanh)
    giaLapWebhookKiemTraKetNoi: async (_, { id }, context) => {
      const user = requireAuth(context);
      const account = await PartnerPaymentAccount.findById(id);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      if (
        String(account.partnerId) !== String(user._id) &&
        !['admin', 'accountant', 'manager'].includes(String(user.role || '').toLowerCase())
      ) {
        throw new Error('Bạn không có quyền kiểm tra kết nối cho tài khoản này!');
      }

      const simCode = account.maKiemTraKetNoi || account.ketNoi?.maKiemTraKetNoi || generatePaymentCode('LMNTEST');
      await processSepayWebhook({
        accountId: String(account._id),
        headers: {},
        rawBody: {
          id: Number(`${Date.now()}`.slice(-9)),
          gateway: account.nganHang,
          transactionDate: new Date().toISOString().slice(0, 19).replace('T', ' '),
          accountNumber: account.soTaiKhoan,
          subAccount: account.soTaiKhoanPhu || '',
          code: simCode,
          content: `GIA LAP SEPAY ${simCode}`,
          transferType: 'in',
          transferAmount: 2000,
          referenceCode: `SIM_${Date.now()}`
        },
        clientIp: context.ip || '127.0.0.1',
        io: context.io
      });

      const updated = await PartnerPaymentAccount.findById(id).populate('partnerId nguoiXacMinh');
      const baseUrl = getBaseUrl(context);
      return mapAccountToGql(updated, baseUrl, user);
    },

    // Gửi duyệt tài khoản (chỉ khi kết nối đã Đạt)
    guiDuyetTaiKhoan: async (_, { id }, context) => {
      const user = requireAuth(context);
      const account = await PartnerPaymentAccount.findById(id);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      if (String(account.partnerId) !== String(user._id) && !['admin'].includes(String(user.role || '').toLowerCase())) {
        throw new Error('Bạn không có quyền gửi duyệt tài khoản này!');
      }

      if (account.ketNoi.trangThai !== 'DAT') {
        throw new Error('Bạn cần thực hiện kiểm tra kết nối giao dịch thử nghiệm đạt chuẩn SePay trước khi gửi duyệt!');
      }

      account.trangThai = 'CHO_DUYET';
      await account.save();

      await PaymentAuditLog.create({
        thaoTac: 'GUI_DUYET_TAI_KHOAN',
        doiTuong: 'PartnerPaymentAccount',
        doiTuongId: String(account._id),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        ghiChu: 'Gửi yêu cầu Kế toán thẩm định tài khoản nhận tiền vé'
      });

      const baseUrl = getBaseUrl(context);
      return mapAccountToGql(account, baseUrl, user);
    },

    // 8.2 Kế toán duyệt tài khoản (Kiểm tra nguoiXacMinh != nguoiKhaiBao)
    duyetTaiKhoan: async (_, { id, ghiChu }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Kế toán mới có thẩm quyền phê duyệt tài khoản nhận tiền của đối tác!');
      }

      const account = await PartnerPaymentAccount.findById(id);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      // Quy tắc kiểm soát 4 mắt bắt buộc (Four-Eyes Principle)
      if (String(account.nguoiKhaiBao) === String(user._id)) {
        throw new Error('Vi phạm nguyên tắc kiểm soát 4 mắt: Người xác minh tài khoản phải khác với người khai báo tài khoản!');
      }

      account.trangThai = 'DA_XAC_MINH';
      account.nguoiXacMinh = user._id;
      account.thoiDiemXacMinh = new Date();
      account.lyDoTuChoi = '';

      // Nếu đây là bản thay thế cho tài khoản cũ, chuyển bản cũ sang DA_THAY_THE
      if (account.thayTheCho) {
        await PartnerPaymentAccount.findByIdAndUpdate(account.thayTheCho, {
          trangThai: 'DA_THAY_THE'
        });
      }

      await account.save();

      await PaymentAuditLog.create({
        thaoTac: 'DUYET_TAI_KHOAN',
        doiTuong: 'PartnerPaymentAccount',
        doiTuongId: String(account._id),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        giaTriMoi: { trangThai: 'DA_XAC_MINH' },
        ghiChu: ghiChu || 'Kế toán đã đối soát hồ sơ pháp nhân và phê duyệt tài khoản thành công'
      });

      const baseUrl = getBaseUrl(context);
      return mapAccountToGql(account, baseUrl, user);
    },

    tuChoiTaiKhoan: async (_, { id, lyDo }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Kế toán mới có thẩm quyền từ chối tài khoản!');
      }

      if (!lyDo || !lyDo.trim()) {
        throw new Error('Bắt buộc phải nhập lý do từ chối tài khoản!');
      }

      const account = await PartnerPaymentAccount.findById(id);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      account.trangThai = 'TU_CHOI';
      account.lyDoTuChoi = lyDo.trim();
      account.nguoiXacMinh = user._id;
      account.thoiDiemXacMinh = new Date();
      await account.save();

      await PaymentAuditLog.create({
        thaoTac: 'TU_CHOI_TAI_KHOAN',
        doiTuong: 'PartnerPaymentAccount',
        doiTuongId: String(account._id),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        lyDo: lyDo.trim(),
        ghiChu: `Từ chối tài khoản nhận tiền: ${lyDo.trim()}`
      });

      const baseUrl = getBaseUrl(context);
      return mapAccountToGql(account, baseUrl, user);
    },

    tamNgungTaiKhoan: async (_, { id, lyDo }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Kế toán mới có thẩm quyền tạm ngưng tài khoản!');
      }

      if (!lyDo || !lyDo.trim()) {
        throw new Error('Bắt buộc phải nhập lý do tạm ngưng tài khoản!');
      }

      const account = await PartnerPaymentAccount.findById(id);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      account.trangThai = 'TAM_NGUNG';
      account.lyDoTamNgung = lyDo.trim();
      await account.save();

      await PaymentAuditLog.create({
        thaoTac: 'TAM_NGUNG_TAI_KHOAN',
        doiTuong: 'PartnerPaymentAccount',
        doiTuongId: String(account._id),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        lyDo: lyDo.trim(),
        ghiChu: `Tạm ngưng tài khoản nhận tiền: ${lyDo.trim()}`
      });

      const baseUrl = getBaseUrl(context);
      return mapAccountToGql(account, baseUrl, user);
    },

    kichHoatLaiTaiKhoan: async (_, { id }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Kế toán mới có thẩm quyền kích hoạt lại tài khoản!');
      }

      const account = await PartnerPaymentAccount.findById(id);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      account.trangThai = 'DA_XAC_MINH';
      account.lyDoTamNgung = '';
      await account.save();

      const baseUrl = getBaseUrl(context);
      return mapAccountToGql(account, baseUrl, user);
    },

    // 8.3 Gắn tài khoản vào sự kiện (Nhân viên tổ chức)
    ganTaiKhoanChoSuKien: async (_, { eventId, accountId }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['organizer', 'employee', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân viên tổ chức hoặc Quản lý mới có quyền gắn tài khoản vào sự kiện!');
      }

      const event = await Event.findById(eventId);
      if (!event) throw new Error('Không tìm thấy sự kiện!');

      const account = await PartnerPaymentAccount.findById(accountId);
      if (!account) throw new Error('Không tìm thấy tài khoản nhận tiền!');

      if (account.trangThai !== 'DA_XAC_MINH') {
        throw new Error('Chỉ được gắn tài khoản đã được Kế toán xác minh (Đã xác minh)!');
      }

      await EventPaymentConfig.findOneAndUpdate(
        { eventId },
        {
          $set: {
            eventId,
            moHinhBanVe: 'A',
            accountId: account._id,
            thongTinChup: {
              nganHang: account.nganHang,
              soTaiKhoan: account.soTaiKhoan,
              tenChuTaiKhoan: account.tenChuTaiKhoan
            },
            ganBoi: user._id,
            ganLuc: new Date(),
            khoaSauKyHopDong: true
          }
        },
        { upsert: true, new: true }
      );

      await PaymentAuditLog.create({
        thaoTac: 'GAN_TAI_KHOAN_SU_KIEN',
        doiTuong: 'EventPaymentConfig',
        doiTuongId: String(eventId),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        giaTriMoi: { accountId: String(account._id), eventTitle: event.title },
        ghiChu: `Gắn tài khoản ${account.nganHang} - ${maskAccountNumber(account.soTaiKhoan)} cho sự kiện "${event.title}"`
      });

      return true;
    },

    // Yêu cầu đổi tài khoản sự kiện (khi đã mở bán)
    yeuCauDoiTaiKhoanSuKien: async (_, { eventId, accountId, lyDo }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['organizer', 'employee', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân viên tổ chức hoặc Quản lý mới có quyền tạo yêu cầu đổi tài khoản sự kiện!');
      }

      if (!lyDo || !lyDo.trim()) {
        throw new Error('Bắt buộc phải nhập lý do đổi tài khoản nhận tiền!');
      }

      const config = await EventPaymentConfig.findOne({ eventId });
      if (!config) throw new Error('Sự kiện chưa được cấu hình tài khoản nhận tiền trước đó!');

      const newAccount = await PartnerPaymentAccount.findById(accountId);
      if (!newAccount) throw new Error('Không tìm thấy tài khoản mới chỉ định!');
      if (newAccount.trangThai !== 'DA_XAC_MINH') {
        throw new Error('Tài khoản mới chỉ định phải ở trạng thái Đã xác minh!');
      }

      const req = await AccountChangeRequest.create({
        eventId,
        taiKhoanHienTaiId: config.accountId,
        taiKhoanMoiId: newAccount._id,
        lyDo: lyDo.trim(),
        trangThai: 'CHO_DUYET',
        nguoiYeuCau: user._id
      });

      return req._id.toString();
    },

    // Quản lý duyệt đổi tài khoản sự kiện
    duyetDoiTaiKhoanSuKien: async (_, { yeuCauId }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['manager', 'admin', 'bizadmin'].includes(userRole)) {
        throw new Error('Chỉ Quản lý hoặc Ban giám đốc mới có thẩm quyền phê duyệt đổi tài khoản nhận tiền của sự kiện!');
      }

      const req = await AccountChangeRequest.findById(yeuCauId).populate('taiKhoanMoiId');
      if (!req) throw new Error('Không tìm thấy yêu cầu đổi tài khoản!');
      if (req.trangThai !== 'CHO_DUYET') throw new Error('Yêu cầu này đã được xử lý trước đó!');

      const newAcc = req.taiKhoanMoiId;
      await EventPaymentConfig.findOneAndUpdate(
        { eventId: req.eventId },
        {
          $set: {
            accountId: newAcc._id,
            thongTinChup: {
              nganHang: newAcc.nganHang,
              soTaiKhoan: newAcc.soTaiKhoan,
              tenChuTaiKhoan: newAcc.tenChuTaiKhoan
            },
            ganBoi: user._id,
            ganLuc: new Date()
          }
        }
      );

      req.trangThai = 'DA_DUYET';
      req.nguoiDuyet = user._id;
      req.duyetLuc = new Date();
      await req.save();

      return true;
    },

    // 8.5 Khán giả đặt vé -> Sinh PaymentIntent
    taoThanhToanVe: async (_, { orderId }, context) => {
      const user = requireAuth(context);
      const order = await Order.findById(orderId);
      if (!order) throw new Error('Không tìm thấy đơn hàng đặt vé!');

      // Tìm cấu hình thanh toán của sự kiện (tự động loại bỏ tài khoản mẫu giả 9974174376 & gắn tài khoản SePay thật)
      let config = await EventPaymentConfig.findOne({ eventId: order.eventId }).populate('accountId');
      let account = config?.accountId || null;

      const isInvalidOrFakeAccount =
        !account ||
        account.trangThai !== 'DA_XAC_MINH' ||
        isLegacyFakeSeedAccount(account);

      if (isInvalidOrFakeAccount) {
        let fallbackAccount = await PartnerPaymentAccount.findOne({
          trangThai: 'DA_XAC_MINH',
          tenChuTaiKhoan: { $not: /TRAN\s+NHAT\s+HAO/i }
        }).sort({ updatedAt: -1 });

        if (!fallbackAccount) {
          fallbackAccount = await syncDefaultSepayAccountOnBoot();
        }

        if (!fallbackAccount) {
          throw new Error('Sự kiện chưa được cấu hình tài khoản nhận tiền của Ban tổ chức.');
        }

        account = fallbackAccount;
        config = await EventPaymentConfig.findOneAndUpdate(
          { eventId: order.eventId },
          {
            $set: {
              accountId: fallbackAccount._id,
              moHinhBanVe: config?.moHinhBanVe || 'A',
              thongTinChup: {
                nganHang: fallbackAccount.nganHang,
                soTaiKhoan: fallbackAccount.soTaiKhoanPhu || fallbackAccount.soTaiKhoan,
                tenChuTaiKhoan: fallbackAccount.tenChuTaiKhoan
              },
              ganLuc: new Date(),
              khoaSauKyHopDong: true
            }
          },
          { upsert: true, new: true }
        );
      }

      const activeRecvAccNumber = account.soTaiKhoanPhu || account.soTaiKhoan;

      // Kiểm tra nếu đã có PaymentIntent đang chờ thanh toán
      let intent = await PaymentIntent.findOne({
        orderId: order._id,
        trangThai: 'CHO_THANH_TOAN',
        hetHanLuc: { $gt: new Date() }
      });

      if (intent && (isLegacyFakeSeedAccount(intent.thongTinChup) || String(intent.accountId) !== String(account._id))) {
        intent.accountId = account._id;
        intent.thongTinChup = {
          nganHang: account.nganHang,
          soTaiKhoan: activeRecvAccNumber,
          tenChuTaiKhoan: account.tenChuTaiKhoan
        };
        await intent.save();
      }

      const configuredHoldMinutes = await getSeatHoldMinutes();

      if (!intent) {
        // Sinh mã thanh toán ngẫu nhiên duy nhất
        let code = generatePaymentCode();
        let isDup = true;
        let attempts = 0;
        while (isDup && attempts < 5) {
          const check = await PaymentIntent.findOne({ maThanhToan: code });
          if (!check) isDup = false;
          else {
            code = generatePaymentCode();
            attempts++;
          }
        }

        // Bám sát đúng mốc holdExpiresAt của phiên giữ ghế (hoặc cấu hình giữ ghế của Admin, tuyệt đối không ghi đè thành 15 phút cứng)
        const nowMs = Date.now();
        const orderHoldMs = order.holdExpiresAt ? new Date(order.holdExpiresAt).getTime() : 0;
        const expireAt = orderHoldMs > nowMs
          ? new Date(orderHoldMs)
          : new Date(nowMs + configuredHoldMinutes * 60 * 1000);

        if (!orderHoldMs || orderHoldMs <= nowMs) {
          order.holdExpiresAt = expireAt;
          await order.save();
          const allSeatIds = (order.seatIds && order.seatIds.length > 0)
            ? order.seatIds
            : (order.seatId ? [order.seatId] : []);
          if (allSeatIds.length > 0) {
            await Seat.updateMany(
              { _id: { $in: allSeatIds }, status: 'held' },
              { $set: { heldUntil: expireAt } }
            );
          }
        }

        intent = new PaymentIntent({
          orderId: order._id,
          eventId: order.eventId,
          memberId: user._id,
          accountId: account._id,
          thongTinChup: {
            nganHang: account.nganHang,
            soTaiKhoan: activeRecvAccNumber,
            tenChuTaiKhoan: account.tenChuTaiKhoan
          },
          maThanhToan: code,
          soTien: Math.round(order.totalAmount),
          trangThai: 'CHO_THANH_TOAN',
          hetHanLuc: expireAt
        });

        await intent.save();
      } else if (order.holdExpiresAt) {
        // Nếu đã có intent nhưng hạn lệch với hạn giữ ghế hiện tại của đơn thì đồng bộ về đúng hạn giữ ghế
        const orderHoldMs = new Date(order.holdExpiresAt).getTime();
        if (orderHoldMs > Date.now() && Math.abs(new Date(intent.hetHanLuc).getTime() - orderHoldMs) > 2000) {
          intent.hetHanLuc = new Date(orderHoldMs);
          await intent.save();
        }
      }

      const qrUrl = generateQrImageUrl({
        bank: intent.thongTinChup.nganHang,
        accountNumber: intent.thongTinChup.soTaiKhoan,
        amount: intent.soTien,
        code: intent.maThanhToan,
        accountName: intent.thongTinChup.tenChuTaiKhoan
      });

      const conLaiGiay = Math.max(
        1,
        Math.min(
          configuredHoldMinutes * 60,
          Math.round((new Date(intent.hetHanLuc).getTime() - Date.now()) / 1000)
        )
      );

      return {
        intentId: intent._id.toString(),
        orderId: intent.orderId.toString(),
        soTien: intent.soTien,
        nganHang: intent.thongTinChup.nganHang,
        soTaiKhoan: intent.thongTinChup.soTaiKhoan,
        tenChuTaiKhoan: intent.thongTinChup.tenChuTaiKhoan,
        noiDungChuyenKhoan: intent.maThanhToan,
        hetHanLuc: intent.hetHanLuc.toISOString(),
        conLaiGiay,
        thoiGianGiuPhut: configuredHoldMinutes,
        duongDanAnhQr: qrUrl,
        trangThai: intent.trangThai
      };
    },

    // 11. Kế toán xử lý giao dịch lệch trong hàng chờ
    xuLyGiaoDichLech: async (_, { id, huongXuLy, ghiChu }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Kế toán mới có quyền xử lý các giao dịch lệch trong hàng chờ!');
      }

      if (!ghiChu || !ghiChu.trim()) {
        throw new Error('Bắt buộc phải ghi chú rõ hướng giải quyết giao dịch lệch!');
      }

      const ex = await PaymentException.findById(id);
      if (!ex) throw new Error('Không tìm thấy bản ghi giao dịch lệch!');

      ex.trangThai = 'DA_XU_LY';
      ex.huongXuLy = huongXuLy;
      ex.ghiChu = ghiChu.trim();
      ex.nguoiXuLy = user._id;
      ex.xuLyLuc = new Date();
      await ex.save();

      // Nếu hướng xử lý là xác nhận khớp đơn, phát hành vé & ghi sổ cái bổ sung
      if (['XAC_NHAN_DON', 'XU_LY_THU_CONG_KHOP_DON'].includes(huongXuLy) && ex.intentId) {
        const intent = await PaymentIntent.findById(ex.intentId);
        if (intent) {
          intent.trangThai = 'DA_THANH_TOAN';
          intent.daThanhToanLuc = new Date();
          await intent.save();

          const order = await Order.findById(intent.orderId);
          if (order && order.status !== 'Paid') {
            order.status = 'Paid';
            order.qrCode = order.qrCode || `EMS-${order._id}-${Date.now()}`;
            await order.save();
          }

          if (context.io) {
            context.io.emit('sepay-payment-confirmed', {
              orderId: String(intent.orderId),
              intentId: String(intent._id),
              maThanhToan: intent.maThanhToan,
              soTien: intent.soTien,
              trangThai: 'DA_THANH_TOAN'
            });
          }

          await LedgerEntry.create({
            loai: 'THU_VE_TRUC_TIEP',
            eventId: intent.eventId,
            partnerId: ex.accountId ? (await PartnerPaymentAccount.findById(ex.accountId))?.partnerId || intent.memberId : intent.memberId,
            orderId: intent.orderId,
            intentId: intent._id,
            soTien: ex.soTienNhan || intent.soTien,
            thamChieu: `XU_LY_LECH_${ex._id}`,
            trangThaiDoiSoat: 'CHUA_DOI_SOAT',
            ghiChu: `Kế toán xử lý ngoại lệ: ${ghiChu.trim()}`
          });
        }
      }

      await PaymentAuditLog.create({
        thaoTac: 'XU_LY_GIAO_DICH_LECH',
        doiTuong: 'PaymentException',
        doiTuongId: String(ex._id),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        giaTriMoi: { huongXuLy, ghiChu: ghiChu.trim() },
        ghiChu: `Kế toán xử lý giao dịch lệch loại ${ex.loai}`
      });

      return true;
    },

    // Kế toán đánh dấu đã đối soát với sao kê ngân hàng thật
    danhDauDaDoiSoat: async (_, { ledgerIds }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Kế toán mới có quyền đánh dấu đã đối soát sổ cái!');
      }

      const now = new Date();
      for (const lid of ledgerIds) {
        await LedgerEntry.findByIdAndUpdate(lid, {
          $set: {
            trangThaiDoiSoat: 'DA_DOI_SOAT',
            doiSoatBoi: user._id,
            doiSoatLuc: now
          }
        });
      }

      await PaymentAuditLog.create({
        thaoTac: 'DANH_DAU_DA_DOI_SOAT',
        doiTuong: 'LedgerEntry',
        doiTuongId: ledgerIds.join(','),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        ghiChu: `Đã đối soát khớp sao kê ngân hàng thực tế cho ${ledgerIds.length} bút toán`
      });

      return true;
    },

    // 8.4 Cổng kiểm soát mở bán: Mở bán vé sự kiện khi và chỉ khi mọi điều kiện ĐẠT
    moBanVeSuKien: async (_, { eventId }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['sales', 'organizer', 'employee', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân viên bán vé, Nhân viên tổ chức hoặc Quản lý mới có quyền mở bán vé sự kiện!');
      }

      const event = await Event.findById(eventId);
      if (!event) throw new Error('Không tìm thấy sự kiện!');

      // Chạy cổng kiểm tra điều kiện mở bán (Section 8.4)
      const conditions = await sepayPaymentResolvers.Query.kiemTraDieuKienMoBan(_, { eventId }, context);
      const failedCond = conditions.find(c => !c.dat);
      if (failedCond) {
        throw new Error(`CỔNG CHẶN MỞ BÁN: Chưa đủ điều kiện mở bán! Điều kiện chưa đạt: "${failedCond.ten}" (${failedCond.lyDo}).`);
      }

      await ensureEventPricingConsistency(eventId);
      event.ticketingEnabled = true;
      event.isTicketSaleOpen = true;
      event.ticketSaleOpenedAt = new Date();
      await event.save();

      await PaymentAuditLog.create({
        thaoTac: 'MO_BAN_VE_SU_KIEN',
        doiTuong: 'Event',
        doiTuongId: String(event._id),
        thucHienBoi: user._id,
        tenNguoiThucHien: user.fullname || user.username,
        vaiTroNguoiThucHien: user.role,
        giaTriMoi: { ticketingEnabled: true, moBanLuc: new Date() },
        ghiChu: `Mở bán vé chính thức cho sự kiện "${event.title}" sau khi đạt toàn bộ điều kiện cổng kiểm soát thanh toán`
      });

      return event;
    }
  }
};

module.exports = {
  sepayPaymentTypeDefs,
  sepayPaymentResolvers
};
