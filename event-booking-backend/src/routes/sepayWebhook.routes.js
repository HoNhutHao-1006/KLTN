const express = require('express');
const router = express.Router();
const {
  processSepayWebhook,
  normalizeSepayPayload,
  extractPaymentCode,
  extractApiKeyFromHeaders,
  verifyApiKey,
  isBankAccountMatch,
  syncDefaultSepayAccountOnBoot,
  LEGACY_FAKE_SEED_ACCOUNT
} = require('../services/sepayPayment.service');
const PaymentIntent = require('../models/PaymentIntent');
const PartnerPaymentAccount = require('../models/PartnerPaymentAccount');

function resolveClientIp(req) {
  return req.headers['x-forwarded-for']
    ? req.headers['x-forwarded-for'].split(',')[0].trim()
    : (req.socket?.remoteAddress || req.ip || '');
}

// Kiểm tra trạng thái sẵn sàng của cổng Webhook khi truy cập qua trình duyệt trên Render
const handleWebhookHealth = (req, res) => {
  return res.status(200).json({
    success: true,
    status: 'ready',
    service: 'lumina-sepay-webhook',
    accountId: req.params.accountId || 'universal',
    message: 'Cổng nhận thông báo biến động số dư SePay của Lumina EMS đang hoạt động (sử dụng phương thức POST từ my.sepay.vn).'
  });
};

router.get('/', handleWebhookHealth);
router.get('/webhook', handleWebhookHealth);
router.get('/webhook/:accountId', handleWebhookHealth);

// Xử lý chung cho Webhook toàn cục (chỉ cần cấu hình 1 URL duy nhất trên my.sepay.vn: POST /payments/sepay/webhook)
async function handleUniversalWebhook(req, res) {
  try {
    const clientIp = resolveClientIp(req);
    const normalized = normalizeSepayPayload(req.body || {});
    const code = extractPaymentCode(normalized);
    const apiKey = extractApiKeyFromHeaders(req.headers, req.query);
    let resolvedAccountId = null;

    // 1. Ưu tiên tuyệt đối: Tìm đúng PaymentIntent theo mã nội dung LMN...
    if (code && !code.startsWith('LMNTEST')) {
      const intent = await PaymentIntent.findOne({ maThanhToan: code }).sort({ createdAt: -1 });
      if (intent?.accountId) {
        const intentAcc = await PartnerPaymentAccount.findById(intent.accountId);
        if (intentAcc && intentAcc.trangThai !== 'DA_THAY_THE' && intentAcc.soTaiKhoan !== LEGACY_FAKE_SEED_ACCOUNT) {
          resolvedAccountId = String(intentAcc._id);
        }
      }
    }

    // 2. Giao dịch kiểm tra kết nối LMNTEST... -> khớp đúng tài khoản vừa bấm "Tạo giao dịch thử"
    if (!resolvedAccountId && code && code.startsWith('LMNTEST')) {
      const testingAcc = await PartnerPaymentAccount.findOne({
        trangThai: { $ne: 'DA_THAY_THE' },
        $or: [
          { maKiemTraKetNoi: code },
          { 'ketNoi.maKiemTraKetNoi': code }
        ]
      }).sort({ updatedAt: -1 });
      if (testingAcc) {
        resolvedAccountId = String(testingAcc._id);
      }
    }

    // 3. Tải danh sách tài khoản đang hoạt động để khớp theo Apikey hoặc Số tài khoản / Tài khoản ảo VA
    const activeAccounts = await PartnerPaymentAccount.find({
      trangThai: { $ne: 'DA_THAY_THE' }
    }).sort({ updatedAt: -1 });

    if (!resolvedAccountId && apiKey) {
      const keyMatched = activeAccounts.find(acc =>
        verifyApiKey(apiKey, acc.khoaThongBaoBam) ||
        (apiKey.length >= 16 && acc.khoaThongBaoBon && apiKey.slice(-4) === acc.khoaThongBaoBon)
      );
      if (keyMatched) {
        resolvedAccountId = String(keyMatched._id);
      }
    }

    // 4. Khớp theo accountNumber hoặc subAccount (VA) trên SePay (ưu tiên tài khoản DA_XAC_MINH hoặc đang chờ test)
    if (!resolvedAccountId && (normalized.accountNumber || normalized.subAccount)) {
      const bankMatched = activeAccounts.filter(acc =>
        isBankAccountMatch(acc.soTaiKhoan, normalized.accountNumber, normalized.subAccount) ||
        (acc.soTaiKhoanPhu && isBankAccountMatch(acc.soTaiKhoanPhu, normalized.accountNumber, normalized.subAccount))
      );
      const preferred =
        bankMatched.find(a => a.trangThai === 'DA_XAC_MINH') ||
        bankMatched.find(a => a.ketNoi?.trangThai === 'DANG_CHO_GIAO_DICH_THU') ||
        bankMatched[0];
      if (preferred) {
        resolvedAccountId = String(preferred._id);
      }
    }

    // 5. Nếu đang test LMNTEST mà chưa lưu mã cụ thể, chọn tài khoản đang ở trạng thái DANG_CHO_GIAO_DICH_THU
    if (!resolvedAccountId && code && code.startsWith('LMNTEST')) {
      const waitingTest = activeAccounts.find(a => a.ketNoi?.trangThai === 'DANG_CHO_GIAO_DICH_THU');
      if (waitingTest) {
        resolvedAccountId = String(waitingTest._id);
      }
    }

    // 6. Fallback cuối: tài khoản DA_XAC_MINH thực tế hoặc tự đồng bộ tài khoản mặc định
    if (!resolvedAccountId) {
      const verifiedReal =
        activeAccounts.find(a => a.trangThai === 'DA_XAC_MINH' && a.soTaiKhoan !== LEGACY_FAKE_SEED_ACCOUNT) ||
        activeAccounts[0] ||
        (await syncDefaultSepayAccountOnBoot());
      if (verifiedReal) {
        resolvedAccountId = String(verifiedReal._id);
      }
    }

    const result = await processSepayWebhook({
      accountId: resolvedAccountId || '000000000000000000000000',
      headers: req.headers,
      query: req.query,
      rawBody: req.body,
      clientIp,
      io: req.app.get('io')
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[SePay Universal Webhook Error]:', err);
    return res.status(500).json({ success: false, message: 'Lỗi xử lý nội bộ máy chủ' });
  }
}

router.post('/', handleUniversalWebhook);
router.post('/webhook', handleUniversalWebhook);

// Đường dẫn riêng theo từng tài khoản: POST /payments/sepay/webhook/:accountId
router.post('/webhook/:accountId', async (req, res) => {
  try {
    const { accountId } = req.params;
    const clientIp = resolveClientIp(req);

    const result = await processSepayWebhook({
      accountId,
      headers: req.headers,
      query: req.query,
      rawBody: req.body,
      clientIp,
      io: req.app.get('io')
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[SePay Webhook Error]:', err);
    return res.status(500).json({ success: false, message: 'Lỗi xử lý nội bộ máy chủ' });
  }
});

module.exports = router;
