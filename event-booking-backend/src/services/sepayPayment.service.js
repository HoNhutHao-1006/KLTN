const crypto = require('crypto');
const PartnerPaymentAccount = require('../models/PartnerPaymentAccount');
const EventPaymentConfig = require('../models/EventPaymentConfig');
const PaymentIntent = require('../models/PaymentIntent');
const PaymentWebhookLog = require('../models/PaymentWebhookLog');
const ProviderTransaction = require('../models/ProviderTransaction');
const PaymentException = require('../models/PaymentException');
const LedgerEntry = require('../models/LedgerEntry');
const PaymentAuditLog = require('../models/PaymentAuditLog');
const Order = require('../models/Order');
const Event = require('../models/Event');
const { Seat } = require('../models/Floorplan');
const TicketTier = require('../models/TicketTier');
const User = require('../models/User');
const { sendTicketOrderConfirmationEmail } = require('./email.service');

const PAYMENT_ENV = process.env.PAYMENT_ENV || 'sandbox';
const PAYMENT_HOLD_MINUTES = parseInt(process.env.PAYMENT_HOLD_MINUTES || '15', 10);
const PAYMENT_CODE_PREFIX = process.env.PAYMENT_CODE_PREFIX || 'LMN';
const WEBHOOK_KEY_PEPPER = process.env.WEBHOOK_KEY_PEPPER || process.env.JWT_SECRET || '';
const SEPAY_IP_FILTER_ENABLED = process.env.SEPAY_IP_FILTER_ENABLED === 'true';

// Danh sách IP SePay chính thức theo tài liệu developer.sepay.vn
const DEFAULT_SEPAY_IPS = [
  '172.236.138.20',
  '172.233.83.68',
  '171.244.35.2',
  '151.158.108.68',
  '151.158.109.79',
  '103.255.238.139',
  '45.57.137.67',
  '2400:8905::2000:8cff:fe98:45cd',
  '2600:3c15::2000:8aff:fedd:874b',
  '127.0.0.1',
  '::1'
];

const SEPAY_ALLOWED_IPS = process.env.SEPAY_ALLOWED_IPS
  ? process.env.SEPAY_ALLOWED_IPS.split(',').map(s => s.trim())
  : DEFAULT_SEPAY_IPS;

/**
 * Băm khóa xác thực bằng SHA-256 kèm pepper máy chủ
 */
function hashApiKey(rawKey) {
  return crypto.createHmac('sha256', WEBHOOK_KEY_PEPPER).update(String(rawKey)).digest('hex');
}

/**
 * So sánh an toàn thời gian hằng số (chống timing attack)
 */
function verifyApiKey(rawKey, storedHash) {
  if (!rawKey || !storedHash) return false;
  try {
    const computedHash = hashApiKey(rawKey);
    const a = Buffer.from(computedHash, 'utf8');
    const b = Buffer.from(storedHash, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch (_) {
    return false;
  }
}

/**
 * Sinh mã thanh toán ngẫu nhiên: Tiền tố + 9 ký tự (loại bỏ 0, O, 1, I, L)
 */
function generatePaymentCode(prefix = PAYMENT_CODE_PREFIX) {
  const chars = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const bytes = crypto.randomBytes(9);
  let res = '';
  for (let i = 0; i < 9; i++) {
    res += chars[bytes[i] % chars.length];
  }
  return `${prefix}${res}`;
}

/**
 * Sinh URL mã QR chuyển khoản theo chuẩn SePay / VietQR
 */
function generateQrImageUrl({ bank, accountNumber, amount, code, accountName }) {
  const bankKey = String(bank || 'Vietcombank').trim().toLowerCase();
  const bankCodeMap = {
    vietcombank: 'VCB',
    vcb: 'VCB',
    mbbank: 'MB',
    mb: 'MB',
    techcombank: 'TCB',
    tcb: 'TCB',
    acb: 'ACB',
    bidv: 'BIDV',
    vietinbank: 'ICB',
    vpbank: 'VPB',
    tpbank: 'TPB',
    sacombank: 'STB',
    agribank: 'VBA'
  };
  const vietqrBank = bankCodeMap[bankKey] || encodeURIComponent(bank || 'VCB');
  const cleanAcc = encodeURIComponent(accountNumber || '');
  const cleanAmount = Math.round(amount || 0);
  const cleanDes = encodeURIComponent(code || '');
  const cleanHolder = encodeURIComponent((accountName || '').toUpperCase());

  return `https://img.vietqr.io/image/${vietqrBank}-${cleanAcc}-compact2.png?amount=${cleanAmount}&addInfo=${cleanDes}&accountName=${cleanHolder}`;
}

/**
 * Che số tài khoản ngân hàng, chỉ giữ lại 4 số cuối
 */
function maskAccountNumber(acc) {
  if (!acc) return '****';
  const s = String(acc);
  if (s.length <= 4) return s;
  return '****' + s.slice(-4);
}

/**
 * Chuẩn hóa payload nhận từ webhook SePay theo một điểm duy nhất
 */
function normalizeSepayPayload(body = {}) {
  const amount = Math.round(Number(body.transferAmount || body.amount || 0));
  const transferType = String(body.transferType || 'in').toLowerCase() === 'out' ? 'TIEN_RA' : 'TIEN_VAO';
  
  let txDate = new Date();
  if (body.transactionDate) {
    const parsed = new Date(body.transactionDate.replace(' ', 'T') + '+07:00');
    if (!isNaN(parsed.getTime())) txDate = parsed;
  }

  const rawId = body.id !== undefined && body.id !== null ? body.id : Date.now();
  const normalizedId = !isNaN(Number(rawId)) ? Number(rawId) : String(rawId);

  return {
    id: normalizedId,
    gateway: String(body.gateway || ''),
    transactionDate: txDate,
    accountNumber: String(body.accountNumber || '').trim(),
    subAccount: String(body.subAccount || '').trim(),
    code: body.code ? String(body.code).trim() : null,
    content: String(body.content || '').trim(),
    transferType,
    description: String(body.description || '').trim(),
    transferAmount: amount,
    accumulated: Number(body.accumulated || 0),
    referenceCode: String(body.referenceCode || '').trim()
  };
}

/**
 * Tách mã thanh toán từ nội dung chuyển khoản
 */
function extractPaymentCode(normalized, prefix = PAYMENT_CODE_PREFIX) {
  if (normalized.code && normalized.code.trim()) {
    return normalized.code.trim().toUpperCase();
  }
  const content = (normalized.content || '') + ' ' + (normalized.description || '');
  const regex = new RegExp(`(${prefix}|LMNTEST)[23456789A-Z]{6,12}`, 'i');
  const match = content.match(regex);
  if (match) {
    return match[0].toUpperCase();
  }
  return null;
}

/**
 * ══════════════════════════════════════════════════════════════════════
 * THUẬT TOÁN ĐỐI CHIẾU XỬ LÝ WEBHOOK SEPAY (MỤC 10)
 * ══════════════════════════════════════════════════════════════════════
 */
async function processSepayWebhook({ accountId, headers, rawBody, clientIp }) {
  const receivedAt = new Date();

  // BƯỚC 1: Tìm PartnerPaymentAccount theo :accountId
  const account = await PartnerPaymentAccount.findById(accountId);
  if (!account) {
    await PaymentWebhookLog.create({
      accountId: null,
      nhanLuc: receivedAt,
      ip: clientIp,
      headers: sanitizeHeaders(headers),
      rawBody: String(rawBody),
      ketQuaXacThuc: 'THAT_BAI',
      ghiChuLoi: `Không tìm thấy tài khoản nhận tiền với ID: ${accountId}`
    });
    return { status: 404, body: { success: false, message: 'Tài khoản không tồn tại' } };
  }

  // BƯỚC 2: Xác thực Khóa API và IP SePay
  let authHeader = headers['authorization'] || headers['Authorization'] || '';
  let apiKey = '';
  if (authHeader.startsWith('Apikey ') || authHeader.startsWith('apikey ')) {
    apiKey = authHeader.slice(7).trim();
  } else if (authHeader.startsWith('Bearer ') || authHeader.startsWith('bearer ')) {
    apiKey = authHeader.slice(7).trim();
  }

  const isKeyValid = verifyApiKey(apiKey, account.khoaThongBaoBam);
  let isIpAllowed = true;
  if (SEPAY_IP_FILTER_ENABLED && clientIp) {
    isIpAllowed = SEPAY_ALLOWED_IPS.includes(clientIp) || clientIp.includes('127.0.0.1') || clientIp === '::1';
  }

  if (!isKeyValid || !isIpAllowed) {
    await PaymentWebhookLog.create({
      accountId: account._id,
      nhanLuc: receivedAt,
      ip: clientIp,
      headers: sanitizeHeaders(headers),
      rawBody: String(rawBody),
      ketQuaXacThuc: 'THAT_BAI',
      ghiChuLoi: !isKeyValid ? 'Khóa xác thực Apikey không hợp lệ' : `Địa chỉ IP không thuộc danh sách SePay cho phép: ${clientIp}`
    });
    return { status: 401, body: { success: false, message: 'Xác thực không thành công' } };
  }

  // Ghi nhật ký thô trước mọi xử lý
  let parsedJson = {};
  try {
    parsedJson = typeof rawBody === 'string' ? JSON.parse(rawBody) : (rawBody || {});
  } catch (parseErr) {
    parsedJson = {};
  }

  const webhookLog = await PaymentWebhookLog.create({
    accountId: account._id,
    nhanLuc: receivedAt,
    ip: clientIp,
    headers: sanitizeHeaders(headers),
    rawBody: typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody),
    ketQuaXacThuc: 'THANH_CONG'
  });

  // BƯỚC 3: Chuẩn hóa nội dung thành đối tượng nội bộ
  const normalized = normalizeSepayPayload(parsedJson);

  // BƯỚC 4: Nếu loaiGiaoDich != "tiền vào" -> ghi ProviderTransaction (BO_QUA), trả thành công
  if (normalized.transferType !== 'TIEN_VAO') {
    try {
      await ProviderTransaction.create({
        accountId: account._id,
        giaoDichSepayId: normalized.id,
        soTien: normalized.transferAmount,
        noiDung: normalized.content,
        ngayGiaoDich: normalized.transactionDate,
        soTaiKhoanNhan: normalized.accountNumber,
        loaiGiaoDich: 'TIEN_RA',
        trangThaiXuLy: 'BO_QUA'
      });
    } catch (_) {}
    webhookLog.ketQuaXuLy = 'Bỏ qua giao dịch tiền ra';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  // BƯỚC 5: Chèn ProviderTransaction với chỉ mục duy nhất (accountId, giaoDichSepayId) để chống lặp
  let providerTx;
  try {
    providerTx = await ProviderTransaction.create({
      accountId: account._id,
      giaoDichSepayId: normalized.id,
      soTien: normalized.transferAmount,
      noiDung: normalized.content,
      ngayGiaoDich: normalized.transactionDate,
      soTaiKhoanNhan: normalized.accountNumber,
      loaiGiaoDich: 'TIEN_VAO',
      trangThaiXuLy: 'DA_KHOP'
    });
  } catch (dupErr) {
    if (dupErr.code === 11000 || String(dupErr.message).includes('duplicate key')) {
      // Đã xử lý trước đó (Idempotent), trả thành công ngay lập tức
      webhookLog.ketQuaXuLy = 'Giao dịch đã được xử lý trước đó (Bỏ qua trùng)';
      await webhookLog.save();
      return { status: 200, body: { success: true, message: 'Đã xử lý trước đó' } };
    }
    throw dupErr;
  }

  // BƯỚC 6: Kiểm tra số tài khoản nhận
  const expectedAcc = String(account.soTaiKhoan).trim();
  const receivedAcc = String(normalized.accountNumber).trim();
  if (receivedAcc && expectedAcc && receivedAcc !== expectedAcc) {
    providerTx.trangThaiXuLy = 'LECH';
    await providerTx.save();

    await PaymentException.create({
      loai: 'SAI_TAI_KHOAN',
      accountId: account._id,
      providerTransactionId: providerTx._id,
      soTienNhan: normalized.transferAmount,
      trangThai: 'MO',
      ghiChu: `Số tài khoản nhận thực tế (${receivedAcc}) khác với số tài khoản đăng ký (${expectedAcc})`
    });

    webhookLog.ketQuaXuLy = 'Lệch: Sai tài khoản nhận';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  // BƯỚC 7: Tách mã thanh toán
  const paymentCode = extractPaymentCode(normalized);
  providerTx.maThanhToanTachDuoc = paymentCode || '';
  await providerTx.save();

  // BƯỚC 8: Nếu mã bắt đầu bằng LMNTEST -> xử lý giao dịch kiểm tra kết nối
  if (paymentCode && paymentCode.startsWith('LMNTEST')) {
    account.ketNoi.trangThai = 'DAT';
    account.ketNoi.lanKiemTraCuoi = new Date();
    await account.save();

    providerTx.trangThaiXuLy = 'DA_KHOP';
    await providerTx.save();

    await PaymentAuditLog.create({
      thaoTac: 'KIEM_TRA_KET_NOI_THANH_CONG',
      doiTuong: 'PartnerPaymentAccount',
      doiTuongId: String(account._id),
      thucHienBoi: account.partnerId,
      tenNguoiThucHien: 'Hệ thống SePay Webhook',
      vaiTroNguoiThucHien: 'SYSTEM',
      giaTriMoi: { ketNoi: 'DAT', maGiaoDich: normalized.id, soTien: normalized.transferAmount },
      ghiChu: `Nhận giao dịch thử nghiệm SePay thành công qua mã ${paymentCode}`
    });

    webhookLog.ketQuaXuLy = 'Giao dịch kiểm tra kết nối thành công (Đạt)';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  // BƯỚC 9: Không tách được mã, hoặc không có PaymentIntent tương ứng
  let intent = null;
  if (paymentCode) {
    intent = await PaymentIntent.findOne({ maThanhToan: paymentCode });
  }

  if (!paymentCode || !intent) {
    providerTx.trangThaiXuLy = 'LECH';
    await providerTx.save();

    await PaymentException.create({
      loai: 'KHONG_RO_DON',
      accountId: account._id,
      providerTransactionId: providerTx._id,
      soTienNhan: normalized.transferAmount,
      trangThai: 'MO',
      ghiChu: !paymentCode 
        ? `Không tìm thấy mã thanh toán hợp lệ trong nội dung chuyển khoản: "${normalized.content}"`
        : `Mã thanh toán ${paymentCode} không tồn tại trên hệ thống`
    });

    webhookLog.ketQuaXuLy = 'Lệch: Không rõ đơn hàng';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  providerTx.intentId = intent._id;
  await providerTx.save();

  // BƯỚC 10: PaymentIntent có accountId khác tài khoản nhận thông báo -> SAI_TAI_KHOAN
  if (String(intent.accountId) !== String(account._id)) {
    providerTx.trangThaiXuLy = 'LECH';
    await providerTx.save();

    await PaymentException.create({
      loai: 'SAI_TAI_KHOAN',
      accountId: account._id,
      providerTransactionId: providerTx._id,
      intentId: intent._id,
      orderId: intent.orderId,
      soTienNhan: normalized.transferAmount,
      soTienYeuCau: intent.soTien,
      trangThai: 'MO',
      ghiChu: `Đơn hàng thuộc tài khoản ${intent.accountId} nhưng tiền về tài khoản ${account._id}`
    });

    webhookLog.ketQuaXuLy = 'Lệch: Sai tài khoản nhận của đơn';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  // BƯỚC 11: Tùy trạng thái PaymentIntent
  if (intent.trangThai === 'DA_THANH_TOAN') {
    // Trùng thanh toán (tiền về lần 2)
    providerTx.trangThaiXuLy = 'LECH';
    await providerTx.save();

    await PaymentException.create({
      loai: 'TRUNG_THANH_TOAN',
      accountId: account._id,
      providerTransactionId: providerTx._id,
      intentId: intent._id,
      orderId: intent.orderId,
      soTienNhan: normalized.transferAmount,
      soTienYeuCau: intent.soTien,
      trangThai: 'MO',
      ghiChu: `Đơn hàng ${intent.maThanhToan} đã được thanh toán trước đó lúc ${intent.daThanhToanLuc}. Khách chuyển thừa thêm giao dịch.`
    });

    webhookLog.ketQuaXuLy = 'Lệch: Trùng thanh toán (Tiền về lần hai)';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  if (intent.trangThai === 'HET_HAN' || intent.trangThai === 'DA_HUY') {
    // Tiền về trễ hạn
    providerTx.trangThaiXuLy = 'LECH';
    await providerTx.save();

    await PaymentException.create({
      loai: 'TRE_HAN',
      accountId: account._id,
      providerTransactionId: providerTx._id,
      intentId: intent._id,
      orderId: intent.orderId,
      soTienNhan: normalized.transferAmount,
      soTienYeuCau: intent.soTien,
      trangThai: 'MO',
      ghiChu: `Tiền về sau khi yêu cầu thanh toán đã hết hạn (Hết hạn lúc: ${intent.hetHanLuc}). Chỗ giữ đã bị giải phóng.`
    });

    webhookLog.ketQuaXuLy = 'Lệch: Thanh toán trễ hạn';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  // Trường hợp: CHO_THANH_TOAN
  const diffAmount = normalized.transferAmount - intent.soTien;

  if (diffAmount < 0) {
    // THIẾU TIỀN
    providerTx.trangThaiXuLy = 'LECH';
    await providerTx.save();

    intent.trangThai = 'CAN_XU_LY';
    intent.soTienNhan = (intent.soTienNhan || 0) + normalized.transferAmount;
    await intent.save();

    await PaymentException.create({
      loai: 'THIEU_TIEN',
      accountId: account._id,
      providerTransactionId: providerTx._id,
      intentId: intent._id,
      orderId: intent.orderId,
      soTienNhan: normalized.transferAmount,
      soTienYeuCau: intent.soTien,
      trangThai: 'MO',
      ghiChu: `Khách chuyển thiếu ${Math.abs(diffAmount).toLocaleString('vi-VN')} đ (Đã nhận ${normalized.transferAmount.toLocaleString('vi-VN')} đ / Yêu cầu ${intent.soTien.toLocaleString('vi-VN')} đ)`
    });

    webhookLog.ketQuaXuLy = 'Lệch: Thiếu tiền (Đơn chuyển Cần xử lý)';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  if (diffAmount > 0) {
    // THỪA TIỀN
    providerTx.trangThaiXuLy = 'LECH';
    await providerTx.save();

    intent.trangThai = 'CAN_XU_LY';
    intent.soTienNhan = normalized.transferAmount;
    await intent.save();

    await PaymentException.create({
      loai: 'THUA_TIEN',
      accountId: account._id,
      providerTransactionId: providerTx._id,
      intentId: intent._id,
      orderId: intent.orderId,
      soTienNhan: normalized.transferAmount,
      soTienYeuCau: intent.soTien,
      trangThai: 'MO',
      ghiChu: `Khách chuyển thừa ${diffAmount.toLocaleString('vi-VN')} đ (Đã nhận ${normalized.transferAmount.toLocaleString('vi-VN')} đ / Yêu cầu ${intent.soTien.toLocaleString('vi-VN')} đ)`
    });

    webhookLog.ketQuaXuLy = 'Lệch: Thừa tiền (Đơn chuyển Cần xử lý)';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  // ════ BƯỚC 12: KHỚP 100% SỐ TIỀN VÀ MÃ ĐƠN ════
  // Cập nhật nguyên tử có điều kiện (Atomic Conditional Update)
  const updatedIntent = await PaymentIntent.findOneAndUpdate(
    { _id: intent._id, trangThai: 'CHO_THANH_TOAN' },
    {
      $set: {
        trangThai: 'DA_THANH_TOAN',
        giaoDichSepayId: normalized.id,
        soTienNhan: normalized.transferAmount,
        daThanhToanLuc: new Date()
      }
    },
    { new: true }
  );

  if (!updatedIntent) {
    // Race condition: Trạng thái đã bị đổi ở luồng khác
    providerTx.trangThaiXuLy = 'LECH';
    await providerTx.save();
    webhookLog.ketQuaXuLy = 'Xung đột phiên: Intent đã được cập nhật trước đó';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  // Phát hành vé cho đơn hàng (Order)
  const order = await Order.findById(intent.orderId);
  if (order && order.status !== 'Paid') {
    const qrPayload = `EMS-${order._id}-${Date.now()}`;
    order.status = 'Paid';
    order.qrCode = qrPayload;
    await order.save();

    // Cập nhật trạng thái các ghế đã chọn sang 'booked'
    const allSeatIds = (order.seatIds && order.seatIds.length > 0)
      ? order.seatIds
      : (order.seatId ? [order.seatId] : []);
    
    for (const sid of allSeatIds) {
      await Seat.findByIdAndUpdate(sid, { status: 'booked', heldBy: null, heldUntil: null });
    }

    // Tự động gửi email xác nhận vé điện tử QR cho khách hàng
    try {
      const [customerUser, eventDoc] = await Promise.all([
        User.findById(order.memberId),
        Event.findById(order.eventId)
      ]);
      const customerEmail = customerUser?.email;
      if (customerEmail && customerEmail.includes('@')) {
        sendTicketOrderConfirmationEmail(customerEmail, {
          customerName: customerUser.fullname || customerUser.name || customerUser.username,
          eventTitle: eventDoc?.title || eventDoc?.name || 'Sự kiện Lumina EMS',
          eventDate: eventDoc?.date ? new Date(eventDoc.date).toLocaleDateString('vi-VN') : 'Theo lịch sự kiện',
          eventLocation: eventDoc?.location || 'TP.HCM',
          orderId: order._id.toString(),
          zoneName: order.zoneName || 'Vé Tiêu Chuẩn',
          seatLabels: order.seatLabels?.join(', ') || order.seatLabel || '',
          quantity: order.quantity || 1,
          totalAmount: order.totalAmount,
          qrCode: qrPayload
        }).catch(err => console.error('[SePay Email Error]', err.message));
      }
    } catch (emailErr) {
      console.error('[SePay Email Prep Error]', emailErr.message);
    }
  }

  // Ghi bút toán sổ cái THU_VE_TRUC_TIEP (chỉ thêm, không sửa)
  await LedgerEntry.create({
    loai: 'THU_VE_TRUC_TIEP',
    eventId: intent.eventId,
    partnerId: account.partnerId,
    orderId: intent.orderId,
    intentId: intent._id,
    soTien: intent.soTien,
    thamChieu: String(normalized.id),
    trangThaiDoiSoat: 'CHUA_DOI_SOAT',
    ghiChu: `Khán giả thanh toán vé sự kiện qua SePay (${normalized.gateway} - ${normalized.accountNumber})`,
    taoLuc: new Date()
  });

  providerTx.trangThaiXuLy = 'DA_KHOP';
  await providerTx.save();

  await PaymentAuditLog.create({
    thaoTac: 'THANH_TOAN_VE_THANH_CONG',
    doiTuong: 'PaymentIntent',
    doiTuongId: String(intent._id),
    thucHienBoi: intent.memberId,
    tenNguoiThucHien: 'Hệ thống SePay Webhook',
    vaiTroNguoiThucHien: 'SYSTEM',
    giaTriMoi: {
      maThanhToan: intent.maThanhToan,
      soTien: intent.soTien,
      giaoDichSepayId: normalized.id,
      trangThai: 'DA_THANH_TOAN'
    },
    ghiChu: `Thanh toán thành công đơn vé #${String(intent.orderId).slice(-6)}`
  });

  webhookLog.ketQuaXuLy = `Khớp thành công 100% đơn vé #${String(intent.orderId).slice(-6)}`;
  await webhookLog.save();

  return { status: 200, body: { success: true } };
}

/**
 * Loại bỏ các trường nhạy cảm trong Header trước khi ghi log
 */
function sanitizeHeaders(headers = {}) {
  const sanitized = { ...headers };
  if (sanitized.authorization) sanitized.authorization = '[DA_CHE_KHUAT]';
  if (sanitized.Authorization) sanitized.Authorization = '[DA_CHE_KHUAT]';
  return sanitized;
}

/**
 * ══════════════════════════════════════════════════════════════════════
 * JOB TỰ ĐỘNG QUÉT VÀ GIẢI PHÓNG YÊU CẦU THANH TOÁN HẾT HẠN (MỤC 8.6)
 * ══════════════════════════════════════════════════════════════════════
 */
async function runPaymentExpiryJob() {
  const now = new Date();
  const expiredIntents = await PaymentIntent.find({
    trangThai: 'CHO_THANH_TOAN',
    hetHanLuc: { $lt: now }
  });

  let expiredCount = 0;
  for (const intent of expiredIntents) {
    // Cập nhật nguyên tử sang HET_HAN
    const updated = await PaymentIntent.findOneAndUpdate(
      { _id: intent._id, trangThai: 'CHO_THANH_TOAN' },
      { $set: { trangThai: 'HET_HAN' } },
      { new: true }
    );

    if (updated) {
      expiredCount++;
      // Hủy nguyên tử đơn hàng và giải phóng ghế về kho (an toàn khi khởi động lại)
      const order = await Order.findOneAndUpdate(
        { _id: intent.orderId, status: 'Held' },
        { $set: { status: 'Cancelled', cancelledAt: now } },
        { new: true }
      );
      if (order) {
        const allSeatIds = (order.seatIds && order.seatIds.length > 0)
          ? order.seatIds
          : (order.seatId ? [order.seatId] : []);
        
        for (const sid of allSeatIds) {
          await Seat.findOneAndUpdate(
            { _id: sid, status: 'held' },
            { $set: { status: 'available', heldBy: null, heldUntil: null } }
          );
        }

        if (order.ticketTierId) {
          await TicketTier.findByIdAndUpdate(order.ticketTierId, {
            $inc: { availableQuantity: order.quantity || 1, reservedQuantity: -(order.quantity || 1) }
          });
        }
      }
    }
  }

  return { expiredCount, checkedAt: now };
}

module.exports = {
  hashApiKey,
  verifyApiKey,
  generatePaymentCode,
  generateQrImageUrl,
  maskAccountNumber,
  normalizeSepayPayload,
  extractPaymentCode,
  processSepayWebhook,
  runPaymentExpiryJob,
  PAYMENT_ENV,
  PAYMENT_HOLD_MINUTES,
  PAYMENT_CODE_PREFIX,
  SEPAY_ALLOWED_IPS
};
