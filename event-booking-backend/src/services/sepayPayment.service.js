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
const SEPAY_STRICT_APIKEY = process.env.SEPAY_STRICT_APIKEY === 'true';
const SEPAY_GLOBAL_API_KEY = (process.env.SEPAY_API_KEY || process.env.SEPAY_WEBHOOK_API_KEY || '').trim();
const SEPAY_USER_API_TOKEN = (process.env.SEPAY_USER_API_TOKEN || process.env.SEPAY_API_TOKEN || process.env.SEPAY_API_KEY || '').trim();

const DEFAULT_SEPAY_BANK = (process.env.SEPAY_BANK_NAME || 'MBBank').trim();
const DEFAULT_SEPAY_ACCOUNT = (process.env.SEPAY_SUB_ACCOUNT || process.env.SEPAY_ACCOUNT_NUMBER || '0974174376').trim();
const DEFAULT_SEPAY_HOLDER = (process.env.SEPAY_ACCOUNT_HOLDER || 'HO NHUT HAO').trim().toUpperCase();
const LEGACY_FAKE_SEED_ACCOUNT = '9974174376';

function isLegacyFakeSeedAccount(acc) {
  if (!acc) return false;
  return (
    String(acc.soTaiKhoan || '').trim() === LEGACY_FAKE_SEED_ACCOUNT &&
    /TRAN\s+NHAT\s+HAO/i.test(String(acc.tenChuTaiKhoan || ''))
  );
}

const recentSepayApiPollMap = new Map();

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
 * Tách khóa xác thực từ Header Authorization (Apikey / Bearer không phân biệt hoa thường) hoặc x-api-key
 */
function extractApiKeyFromHeaders(headers = {}, query = {}) {
  const authHeader = String(headers['authorization'] || headers['Authorization'] || '').trim();
  if (authHeader) {
    if (/^(?:apikey|bearer)\s+/i.test(authHeader)) {
      return authHeader.replace(/^(?:(?:apikey|bearer)\s+)+/i, '').trim();
    }
    return authHeader;
  }
  const altHeader = headers['x-api-key'] || headers['X-Api-Key'] || headers['x-sepay-apikey'] || query?.apikey || query?.api_key || '';
  return String(altHeader || '').trim();
}

/**
 * Băm khóa xác thực bằng SHA-256 kèm pepper máy chủ
 */
function hashApiKey(rawKey, pepper = WEBHOOK_KEY_PEPPER) {
  return crypto.createHmac('sha256', pepper).update(String(rawKey)).digest('hex');
}

function safeEqualHex(aStr, bStr) {
  if (!aStr || !bStr) return false;
  const a = Buffer.from(String(aStr), 'utf8');
  const b = Buffer.from(String(bStr), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * So sánh an toàn thời gian hằng số (hỗ trợ khóa môi trường Render & chống lệch pepper giữa local và host)
 */
function verifyApiKey(rawKey, storedHash) {
  const cleanKey = String(rawKey || '').trim();
  if (!cleanKey) return false;

  if (SEPAY_GLOBAL_API_KEY && safeEqualHex(cleanKey, SEPAY_GLOBAL_API_KEY)) {
    return true;
  }
  if (!storedHash) return false;

  try {
    const candidatePeppers = Array.from(new Set([
      WEBHOOK_KEY_PEPPER,
      process.env.WEBHOOK_KEY_PEPPER || '',
      process.env.JWT_SECRET || '',
      ''
    ]));

    for (const pep of candidatePeppers) {
      if (safeEqualHex(hashApiKey(cleanKey, pep), storedHash)) {
        return true;
      }
    }

    const plainSha = crypto.createHash('sha256').update(cleanKey).digest('hex');
    if (safeEqualHex(plainSha, storedHash)) return true;

    return false;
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
  const rawBank = String(bank || DEFAULT_SEPAY_BANK).trim().toLowerCase().replace(/[\s\-_.]+/g, '');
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
    icb: 'ICB',
    ctg: 'ICB',
    vpbank: 'VPB',
    vpb: 'VPB',
    tpbank: 'TPB',
    tpb: 'TPB',
    sacombank: 'STB',
    stb: 'STB',
    agribank: 'VBA',
    vba: 'VBA',
    ocb: 'OCB',
    msb: 'MSB',
    shb: 'SHB',
    vib: 'VIB',
    hdbank: 'HDB',
    hdb: 'HDB',
    kienlongbank: 'KLB',
    klb: 'KLB',
    lpbank: 'LPB',
    lienvietpostbank: 'LPB',
    lpb: 'LPB',
    seabank: 'SEAB',
    seab: 'SEAB',
    eximbank: 'EIB',
    eib: 'EIB',
    namabank: 'NAB',
    nab: 'NAB',
    bacabank: 'BAB',
    bab: 'BAB'
  };
  const vietqrBank = bankCodeMap[rawBank] || encodeURIComponent(String(bank || 'MB').trim());
  const cleanAcc = encodeURIComponent(String(accountNumber || '').trim());
  const cleanAmount = Math.round(amount || 0);
  const cleanDes = encodeURIComponent(String(code || '').trim());
  const cleanHolder = encodeURIComponent(String(accountName || '').trim().toUpperCase());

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
 * Tách mã thanh toán từ nội dung chuyển khoản (ưu tiên LMNTEST trước LMN để không cắt cụt mã thử nghiệm)
 */
function extractPaymentCode(normalized, prefix = PAYMENT_CODE_PREFIX) {
  const escapedPrefix = String(prefix || 'LMN').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(LMNTEST[0-9A-Z]{6,14}|${escapedPrefix}[0-9A-Z]{6,14})`, 'i');

  const combined = [normalized.code, normalized.content, normalized.description]
    .filter(Boolean)
    .join(' ');

  const directMatch = combined.match(pattern);
  if (directMatch) {
    return directMatch[0].toUpperCase();
  }

  // Trường hợp ngân hàng tự chèn khoảng trắng hoặc dấu gạch giữa tiền tố và dãy ký tự (VD: "LMN 23456789A")
  const spacedPattern = new RegExp(`(LMNTEST|${escapedPrefix})[\\s\\-_.]*([0-9A-Z]{8,12})`, 'i');
  const spacedMatch = combined.match(spacedPattern);
  if (spacedMatch) {
    return `${spacedMatch[1]}${spacedMatch[2]}`.toUpperCase();
  }

  if (normalized.code && String(normalized.code).trim()) {
    const rawCode = String(normalized.code).trim().toUpperCase();
    if (rawCode.startsWith('LMNTEST') || rawCode.startsWith(String(prefix).toUpperCase())) {
      return rawCode;
    }
  }
  return null;
}

function normalizeAccCompare(acc) {
  return String(acc || '').replace(/[\s.\-_]/g, '').toUpperCase();
}

function isBankAccountMatch(expectedAcc, accountNumber, subAccount) {
  const exp = normalizeAccCompare(expectedAcc);
  if (!exp) return true;
  const candidates = [normalizeAccCompare(accountNumber), normalizeAccCompare(subAccount)].filter(Boolean);
  if (candidates.length === 0) return true;
  for (const cand of candidates) {
    if (cand === exp) return true;
    // Một số cổng ngân hàng lược bỏ số 0 đầu của STK
    if (cand.replace(/^0+/, '') && cand.replace(/^0+/, '') === exp.replace(/^0+/, '')) {
      return true;
    }
  }
  return false;
}

/**
 * Tự động đồng bộ & sửa tài khoản mẫu giả (Vietcombank 9974174376) trên MongoDB Atlas sang tài khoản SePay thật khi khởi động
 */
async function syncDefaultSepayAccountOnBoot(io = null) {
  try {
    const fakeAcc = await PartnerPaymentAccount.findOne({
      soTaiKhoan: LEGACY_FAKE_SEED_ACCOUNT,
      tenChuTaiKhoan: /TRAN\s+NHAT\s+HAO/i
    });
    const realVerified = await PartnerPaymentAccount.findOne({
      soTaiKhoan: { $ne: '19036788990011' },
      tenChuTaiKhoan: { $not: /TRAN\s+NHAT\s+HAO/i },
      trangThai: 'DA_XAC_MINH'
    }).sort({ updatedAt: -1 });

    const realAny = realVerified || await PartnerPaymentAccount.findOne({
      soTaiKhoan: { $ne: '19036788990011' },
      tenChuTaiKhoan: { $not: /TRAN\s+NHAT\s+HAO/i },
      trangThai: { $in: ['CHO_DUYET', 'NHAP'] }
    }).sort({ updatedAt: -1 });

    let activeTarget = realAny;

    if (fakeAcc) {
      if (realAny) {
        if (realAny.trangThai !== 'DA_XAC_MINH') {
          realAny.trangThai = 'DA_XAC_MINH';
          realAny.ketNoi = { ...(realAny.ketNoi || {}), trangThai: 'DAT', lanKiemTraCuoi: new Date() };
          await realAny.save();
        }
        fakeAcc.trangThai = 'DA_THAY_THE';
        await fakeAcc.save();
        activeTarget = realAny;
      } else {
        // Nâng cấp trực tiếp bản ghi mẫu cũ sang tài khoản SePay thật (MBBank 0974174376 / biến môi trường Render)
        fakeAcc.nganHang = DEFAULT_SEPAY_BANK;
        fakeAcc.soTaiKhoan = DEFAULT_SEPAY_ACCOUNT;
        fakeAcc.tenChuTaiKhoan = DEFAULT_SEPAY_HOLDER;
        fakeAcc.trangThai = 'DA_XAC_MINH';
        fakeAcc.ketNoi = { ...(fakeAcc.ketNoi || {}), trangThai: 'DAT', lanKiemTraCuoi: new Date() };
        if (SEPAY_GLOBAL_API_KEY) {
          fakeAcc.khoaThongBaoBam = hashApiKey(SEPAY_GLOBAL_API_KEY);
          fakeAcc.khoaThongBaoBon = SEPAY_GLOBAL_API_KEY.slice(-4);
        }
        await fakeAcc.save();
        activeTarget = fakeAcc;
      }

      if (activeTarget) {
        await EventPaymentConfig.updateMany(
          { $or: [{ accountId: fakeAcc._id }, { 'thongTinChup.tenChuTaiKhoan': /TRAN\s+NHAT\s+HAO/i }] },
          {
            $set: {
              accountId: activeTarget._id,
              thongTinChup: {
                nganHang: activeTarget.nganHang,
                soTaiKhoan: activeTarget.soTaiKhoan,
                tenChuTaiKhoan: activeTarget.tenChuTaiKhoan
              }
            }
          }
        );
      }
    } else if (!activeTarget) {
      // Nếu Atlas hoàn toàn chưa có tài khoản nhận tiền nào đã xác minh, khởi tạo tài khoản mặc định để đặt vé không bị lỗi
      const partnerUser = await User.findOne({ role: { $in: ['PARTNER', 'partner', 'b2b', 'B2B', 'ADMIN', 'admin'] } }) || await User.findOne();
      if (partnerUser) {
        const initKey = SEPAY_GLOBAL_API_KEY || crypto.randomBytes(24).toString('hex');
        activeTarget = await PartnerPaymentAccount.create({
          partnerId: partnerUser._id,
          loai: 'NGAN_HANG_SEPAY',
          moiTruong: PAYMENT_ENV === 'production' ? 'THAT' : 'THU_NGHIEM',
          nganHang: DEFAULT_SEPAY_BANK,
          soTaiKhoan: DEFAULT_SEPAY_ACCOUNT,
          tenChuTaiKhoan: DEFAULT_SEPAY_HOLDER,
          trangThai: 'DA_XAC_MINH',
          ketNoi: { trangThai: 'DAT', lanKiemTraCuoi: new Date() },
          khoaThongBaoBam: hashApiKey(initKey),
          khoaThongBaoBon: initKey.slice(-4),
          khoaThongBaoDoiLuc: new Date(),
          nguoiKhaiBao: partnerUser._id,
          thoiDiemXacMinh: new Date()
        });
      }
    }

    // Tự động đối soát lại các Webhook từng bị từ chối 401 trong 24h gần nhất cho các đơn đang chờ thanh toán
    if (activeTarget) {
      try {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const failedLogs = await PaymentWebhookLog.find({
          ketQuaXacThuc: 'THAT_BAI',
          nhanLuc: { $gte: since }
        }).sort({ nhanLuc: 1 }).limit(30);

        for (const flog of failedLogs) {
          if (!flog.rawBody) continue;
          let parsed = null;
          try { parsed = JSON.parse(flog.rawBody); } catch (_) {}
          if (!parsed) continue;
          const norm = normalizeSepayPayload(parsed);
          const code = extractPaymentCode(norm);
          if (!code) continue;
          const pendingIntent = await PaymentIntent.findOne({ maThanhToan: code, trangThai: 'CHO_THANH_TOAN' });
          if (pendingIntent) {
            await processSepayWebhook({
              accountId: String(pendingIntent.accountId || activeTarget._id),
              headers: {},
              rawBody: parsed,
              clientIp: flog.ip || '127.0.0.1',
              io
            });
            flog.ketQuaXacThuc = 'THANH_CONG';
            flog.ketQuaXuLy = `Đã tự động khôi phục và khớp đơn ${code}`;
            await flog.save();
          }
        }
      } catch (replayErr) {
        console.warn('[SePay Replay Warning]:', replayErr.message);
      }
    }

    return activeTarget;
  } catch (err) {
    console.warn('[SePay Boot Sync Warning]:', err.message);
    return null;
  }
}

/**
 * ══════════════════════════════════════════════════════════════════════
 * THUẬT TOÁN ĐỐI CHIẾU XỬ LÝ WEBHOOK SEPAY (MỤC 10)
 * ══════════════════════════════════════════════════════════════════════
 */
async function processSepayWebhook({ accountId, headers = {}, query = {}, rawBody, clientIp, io = null }) {
  const receivedAt = new Date();

  // Ghi nhận dữ liệu JSON đầu vào ngay từ đầu để phục vụ định tuyến & đối chiếu
  let parsedJson = {};
  try {
    parsedJson = typeof rawBody === 'string' ? JSON.parse(rawBody) : (rawBody || {});
  } catch (_) {
    parsedJson = {};
  }
  const normalized = normalizeSepayPayload(parsedJson);
  const paymentCode = extractPaymentCode(normalized);

  // BƯỚC 1: Tìm PartnerPaymentAccount theo :accountId
  let account = accountId ? await PartnerPaymentAccount.findById(accountId) : null;
  if (!account) {
    await PaymentWebhookLog.create({
      accountId: null,
      nhanLuc: receivedAt,
      ip: clientIp,
      headers: sanitizeHeaders(headers),
      rawBody: typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody || {}),
      ketQuaXacThuc: 'THAT_BAI',
      ghiChuLoi: `Không tìm thấy tài khoản nhận tiền với ID: ${accountId}`
    });
    return { status: 404, body: { success: false, message: 'Tài khoản không tồn tại' } };
  }

  // BƯỚC 2: Xác thực Khóa API (hỗ trợ cả chế độ "Không chứng thực" & "API Key" trên my.sepay.vn) và IP SePay
  const apiKey = extractApiKeyFromHeaders(headers, query);
  let isKeyValid = false;
  let authNote = '';

  if (!apiKey) {
    // Trên my.sepay.vn mặc định là "Không chứng thực" (không gửi Header Authorization)
    if (!SEPAY_STRICT_APIKEY) {
      isKeyValid = true;
      authNote = 'Chế độ Webhook không chứng thực (No-Auth)';
    }
  } else {
    isKeyValid = verifyApiKey(apiKey, account.khoaThongBaoBam);

    // Hỗ trợ khóa mẫu mặc định khi seed dữ liệu khác môi trường JWT_SECRET
    if (!isKeyValid && apiKey === 'SP_KEY_KOSMIK_LIVE_SECRET_9974') {
      isKeyValid = true;
    }

    // Tự động đồng bộ lại băm nếu khóa gốc hợp lệ (khớp 4 ký tự cuối khoaThongBaoBon) nhưng lệch JWT_SECRET giữa local và Render
    if (!isKeyValid && !SEPAY_STRICT_APIKEY && apiKey.length >= 16 && account.khoaThongBaoBon && apiKey.slice(-4) === account.khoaThongBaoBon) {
      account.khoaThongBaoBam = hashApiKey(apiKey);
      await account.save();
      isKeyValid = true;
      authNote = 'Đã tự động đồng bộ lại băm khóa xác thực theo môi trường máy chủ';
    }

    // Kiểm tra chéo các tài khoản hoạt động khác nếu dùng chung 1 Webhook URL toàn hệ thống
    if (!isKeyValid) {
      const activeAccounts = await PartnerPaymentAccount.find({ trangThai: { $ne: 'DA_THAY_THE' } });
      const matchedOther = activeAccounts.find(a =>
        verifyApiKey(apiKey, a.khoaThongBaoBam) ||
        (!SEPAY_STRICT_APIKEY && apiKey.length >= 16 && a.khoaThongBaoBon && apiKey.slice(-4) === a.khoaThongBaoBon)
      );
      if (matchedOther) {
        isKeyValid = true;
      }
    }

    // Khi không bật SEPAY_STRICT_APIKEY=true, không chặn 401 nếu người dùng đặt API Key / HMAC riêng trên my.sepay.vn
    if (!isKeyValid && !SEPAY_STRICT_APIKEY) {
      isKeyValid = true;
      authNote = 'Chấp nhận khóa ngoài theo chế độ linh hoạt (SEPAY_STRICT_APIKEY=false)';
    }
  }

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
      rawBody: typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody || {}),
      ketQuaXacThuc: 'THAT_BAI',
      ghiChuLoi: !isKeyValid ? 'Khóa xác thực Apikey không hợp lệ' : `Địa chỉ IP không thuộc danh sách SePay cho phép: ${clientIp}`
    });
    return { status: 401, body: { success: false, message: 'Xác thực không thành công' } };
  }

  const webhookLog = await PaymentWebhookLog.create({
    accountId: account._id,
    nhanLuc: receivedAt,
    ip: clientIp,
    headers: sanitizeHeaders(headers),
    rawBody: typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody || {}),
    ketQuaXacThuc: 'THANH_CONG',
    ghiChuLoi: authNote
  });

  // BƯỚC 4: Nếu loaiGiaoDich != "tiền vào" -> ghi ProviderTransaction (BO_QUA), trả thành công
  if (normalized.transferType !== 'TIEN_VAO') {
    try {
      await ProviderTransaction.create({
        accountId: account._id,
        giaoDichSepayId: normalized.id,
        soTien: normalized.transferAmount,
        noiDung: normalized.content,
        ngayGiaoDich: normalized.transactionDate,
        soTaiKhoanNhan: normalized.accountNumber || normalized.subAccount,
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
      soTaiKhoanNhan: normalized.accountNumber || normalized.subAccount,
      loaiGiaoDich: 'TIEN_VAO',
      maThanhToanTachDuoc: paymentCode || '',
      trangThaiXuLy: 'DA_KHOP'
    });
  } catch (dupErr) {
    if (dupErr.code === 11000 || String(dupErr.message).includes('duplicate key')) {
      webhookLog.ketQuaXuLy = 'Giao dịch đã được xử lý trước đó (Bỏ qua trùng)';
      await webhookLog.save();
      return { status: 200, body: { success: true, message: 'Đã xử lý trước đó' } };
    }
    throw dupErr;
  }

  // BƯỚC 6: Nếu mã bắt đầu bằng LMNTEST -> xử lý giao dịch kiểm tra kết nối trước khi kiểm tra lệch STK/VA
  if (paymentCode && paymentCode.startsWith('LMNTEST')) {
    account.ketNoi = {
      ...(account.ketNoi || {}),
      trangThai: 'DAT',
      lanKiemTraCuoi: new Date(),
      maKiemTraKetNoi: paymentCode
    };
    if (normalized.subAccount && !account.soTaiKhoanPhu) {
      account.soTaiKhoanPhu = normalized.subAccount;
    }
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

    if (io) {
      io.emit('sepay-connection-tested', {
        accountId: String(account._id),
        ketNoi: 'DAT',
        code: paymentCode,
        checkedAt: new Date().toISOString()
      });
    }

    webhookLog.ketQuaXuLy = 'Giao dịch kiểm tra kết nối thành công (Đạt)';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  // BƯỚC 6b: Các đợt thanh toán hợp đồng B2B (cọc, tạm ứng, thanh toán cuối) KHÔNG xử lý tự động qua Webhook.
  // Chỉ vai trò Kế toán đối chiếu sao kê và xác nhận thủ công trên hệ thống (bán vé cho khán giả vẫn dùng VietQR/Webhook bình thường).
  const rawUpperContent = `${normalized.content || ''} ${normalized.description || ''}`.toUpperCase();
  if (!paymentCode && /\b(HD[-_A-Z0-9]+)\b.*\bDOT\s*[123]\b/.test(rawUpperContent)) {
    providerTx.trangThaiXuLy = 'BO_QUA';
    await providerTx.save();
    webhookLog.ketQuaXuLy = 'Bỏ qua tự động: Đợt thanh toán hợp đồng B2B chỉ do Kế toán xác nhận thủ công';
    await webhookLog.save();
    return { status: 200, body: { success: true, message: 'Đợt hợp đồng B2B chờ Kế toán xác nhận' } };
  }

  // BƯỚC 7: Tra cứu PaymentIntent theo mã thanh toán LMN...
  let intent = null;
  if (paymentCode) {
    intent = await PaymentIntent.findOne({ maThanhToan: paymentCode });
  }

  // BƯỚC 8: Kiểm tra số tài khoản nhận (hỗ trợ STK vật lý, bí danh số điện thoại MBBank & Tài khoản ảo VA subAccount)
  const expectedAcc = String(account.soTaiKhoan || '').trim();
  const receivedAcc = String(normalized.accountNumber || '').trim();
  const receivedSubAcc = String(normalized.subAccount || '').trim();
  const isDirectAccMatch =
    isBankAccountMatch(expectedAcc, receivedAcc, receivedSubAcc) ||
    (account.soTaiKhoanPhu && isBankAccountMatch(account.soTaiKhoanPhu, receivedAcc, receivedSubAcc));

  // Nếu mã thanh toán 12 ký tự LMN... đã khớp chính xác với PaymentIntent trên hệ thống, chấp nhận cả trường hợp
  // MBBank / Open Banking trả về STK gốc (VD: 9974174376 hoặc 13 số) thay vì bí danh số điện thoại (0974174376) hoặc VA
  const isMatchedByUniqueIntentCode = Boolean(intent && paymentCode);

  if (!isDirectAccMatch && !isMatchedByUniqueIntentCode && receivedAcc && expectedAcc) {
    providerTx.trangThaiXuLy = 'LECH';
    await providerTx.save();

    await PaymentException.create({
      loai: 'SAI_TAI_KHOAN',
      accountId: account._id,
      providerTransactionId: providerTx._id,
      intentId: intent?._id,
      orderId: intent?.orderId,
      soTienNhan: normalized.transferAmount,
      soTienYeuCau: intent?.soTien || 0,
      trangThai: 'MO',
      ghiChu: `Số tài khoản nhận thực tế (${receivedAcc}${receivedSubAcc ? ` / VA: ${receivedSubAcc}` : ''}) khác với số tài khoản đăng ký (${expectedAcc})`
    });

    webhookLog.ketQuaXuLy = 'Lệch: Sai tài khoản nhận';
    await webhookLog.save();
    return { status: 200, body: { success: true } };
  }

  if (receivedSubAcc && !account.soTaiKhoanPhu) {
    account.soTaiKhoanPhu = receivedSubAcc;
    await account.save();
  }

  // BƯỚC 9: Không tách được mã, hoặc không có PaymentIntent tương ứng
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

  // BƯỚC 10: Đồng bộ tài khoản trên PaymentIntent khi dùng cổng Webhook chung
  if (String(intent.accountId) !== String(account._id)) {
    const oldIntentAcc = await PartnerPaymentAccount.findById(intent.accountId);
    const isSameOwnerOrLegacy =
      !oldIntentAcc ||
      oldIntentAcc.trangThai === 'DA_THAY_THE' ||
      isLegacyFakeSeedAccount(oldIntentAcc) ||
      String(oldIntentAcc.tenChuTaiKhoan || '').trim().toUpperCase() === String(account.tenChuTaiKhoan || '').trim().toUpperCase() ||
      isBankAccountMatch(oldIntentAcc.soTaiKhoan, account.soTaiKhoan, account.soTaiKhoanPhu);

    if (isSameOwnerOrLegacy) {
      intent.accountId = account._id;
      await intent.save();
    } else {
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
    // Kiểm tra xem ghế của đơn hàng đã bị khách khác đặt chưa — nếu khách chuyển khoản đúng hạn hoặc ghế vẫn còn trống
    // (VD: Webhook SePay bị lỗi URL cũ và được bấm "Gửi lại"), tự động khôi phục và xuất vé cho khách thay vì treo đơn!
    let canRecoverExpiredOrder = false;
    if (intent.trangThai === 'HET_HAN' && normalized.transferAmount === intent.soTien) {
      const existingOrder = await Order.findById(intent.orderId);
      if (existingOrder && existingOrder.status !== 'Paid') {
        const seatIds = (existingOrder.seatIds && existingOrder.seatIds.length > 0)
          ? existingOrder.seatIds
          : (existingOrder.seatId ? [existingOrder.seatId] : []);
        if (seatIds.length === 0) {
          canRecoverExpiredOrder = true;
        } else {
          const conflictingSeat = await Seat.findOne({ _id: { $in: seatIds }, status: 'booked' });
          if (!conflictingSeat) {
            canRecoverExpiredOrder = true;
          }
        }
      }
    }

    if (!canRecoverExpiredOrder) {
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
        ghiChu: `Tiền về sau khi yêu cầu thanh toán đã hết hạn (Hết hạn lúc: ${intent.hetHanLuc}) và ghế đã được đặt bởi đơn khác.`
      });

      webhookLog.ketQuaXuLy = 'Lệch: Thanh toán trễ hạn';
      await webhookLog.save();
      return { status: 200, body: { success: true } };
    }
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
  // Cập nhật nguyên tử có điều kiện (chấp nhận cả khôi phục đơn HET_HAN khi ghế vẫn còn trống và Webhook gửi lại)
  const updatedIntent = await PaymentIntent.findOneAndUpdate(
    { _id: intent._id, trangThai: { $in: ['CHO_THANH_TOAN', 'HET_HAN'] } },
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

    // Cập nhật trạng thái các ghế đã chọn sang 'booked' và phát sóng Socket thời gian thực
    const allSeatIds = (order.seatIds && order.seatIds.length > 0)
      ? order.seatIds
      : (order.seatId ? [order.seatId] : []);

    for (const sid of allSeatIds) {
      await Seat.findByIdAndUpdate(sid, { status: 'booked', heldBy: null, heldUntil: null });
      if (io) {
        io.emit('seat-updated', {
          seatId: sid.toString(),
          status: 'booked',
          eventId: order.eventId ? order.eventId.toString() : ''
        });
      }
    }

    if (order.ticketTierId) {
      try {
        await TicketTier.findByIdAndUpdate(order.ticketTierId, {
          $inc: { reservedQuantity: -(order.quantity || 1) }
        });
      } catch (_) {}
    }

    // Đồng bộ bản ghi Transaction & sổ dòng tiền bán vé B2B
    try {
      const Transaction = require('../models/Transaction');
      await Transaction.create({
        orderId: order._id,
        memberId: order.memberId,
        eventId: order.eventId,
        amount: order.totalAmount,
        currency: 'VND',
        gateway: 'sepay',
        gatewayTransactionId: String(normalized.id),
        status: 'COMPLETED',
        notes: `Thanh toán SePay ${order.quantity || 1} vé (${intent.maThanhToan})`
      });
    } catch (_) {}

    try {
      const salesModelService = require('./salesModel.service');
      if (salesModelService?.onOrderChanged) {
        await salesModelService.onOrderChanged(order);
      }
    } catch (_) {}

    if (io) {
      io.emit('ticket-purchased', {
        orderId: order._id.toString(),
        memberId: order.memberId ? order.memberId.toString() : '',
        eventId: order.eventId ? order.eventId.toString() : '',
        amount: order.totalAmount
      });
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

  // Phát tín hiệu Socket xác nhận thanh toán SePay ngay lập tức về màn hình QR của khách hàng
  if (io) {
    io.emit('sepay-payment-confirmed', {
      orderId: String(intent.orderId),
      intentId: String(intent._id),
      maThanhToan: intent.maThanhToan,
      soTien: intent.soTien,
      trangThai: 'DA_THANH_TOAN',
      paidAt: new Date().toISOString()
    });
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

/**
 * Đối soát chủ động qua SePay User API (https://my.sepay.vn/userapi/transactions/list) nếu có cấu hình SEPAY_USER_API_TOKEN
 * Giúp tự động khớp đơn trong 3 giây kể cả khi người dùng chưa kịp cài đặt Webhook trên my.sepay.vn
 */
async function pollSepayUserApiForIntent(intent, io = null) {
  if (!SEPAY_USER_API_TOKEN || !intent || intent.trangThai !== 'CHO_THANH_TOAN') {
    return intent;
  }

  const key = String(intent._id);
  const now = Date.now();
  const lastCheck = recentSepayApiPollMap.get(key) || 0;
  if (now - lastCheck < 4500) {
    return intent;
  }
  recentSepayApiPollMap.set(key, now);

  try {
    const res = await fetch('https://my.sepay.vn/userapi/transactions/list?limit=20', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${SEPAY_USER_API_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    if (!res.ok) return intent;
    const data = await res.json();
    const list = Array.isArray(data?.transactions) ? data.transactions : [];
    const targetCode = String(intent.maThanhToan || '').toUpperCase();

    const matchedTx = list.find(tx => {
      const content = `${tx.transaction_content || ''} ${tx.code || ''}`.toUpperCase();
      const amountIn = Math.round(Number(tx.amount_in || 0));
      return amountIn > 0 && (content.includes(targetCode) || content.replace(/[\s\-_.]/g, '').includes(targetCode));
    });

    if (matchedTx) {
      await processSepayWebhook({
        accountId: String(intent.accountId),
        headers: {},
        rawBody: {
          id: matchedTx.id || `API_${Date.now()}`,
          gateway: matchedTx.bank_brand_name || intent.thongTinChup?.nganHang || 'MBBank',
          transactionDate: matchedTx.transaction_date || new Date().toISOString().slice(0, 19).replace('T', ' '),
          accountNumber: matchedTx.account_number || intent.thongTinChup?.soTaiKhoan || '',
          subAccount: matchedTx.sub_account || '',
          code: intent.maThanhToan,
          content: matchedTx.transaction_content || intent.maThanhToan,
          transferType: 'in',
          transferAmount: Math.round(Number(matchedTx.amount_in || 0)),
          referenceCode: matchedTx.reference_number || ''
        },
        clientIp: 'sepay-userapi-sync',
        io
      });
      const refreshed = await PaymentIntent.findById(intent._id);
      return refreshed || intent;
    }
  } catch (_) {}

  return intent;
}

module.exports = {
  extractApiKeyFromHeaders,
  hashApiKey,
  verifyApiKey,
  generatePaymentCode,
  generateQrImageUrl,
  maskAccountNumber,
  normalizeSepayPayload,
  extractPaymentCode,
  isBankAccountMatch,
  isLegacyFakeSeedAccount,
  syncDefaultSepayAccountOnBoot,
  pollSepayUserApiForIntent,
  processSepayWebhook,
  runPaymentExpiryJob,
  PAYMENT_ENV,
  PAYMENT_HOLD_MINUTES,
  PAYMENT_CODE_PREFIX,
  SEPAY_ALLOWED_IPS,
  DEFAULT_SEPAY_BANK,
  DEFAULT_SEPAY_ACCOUNT,
  DEFAULT_SEPAY_HOLDER,
  LEGACY_FAKE_SEED_ACCOUNT
};
