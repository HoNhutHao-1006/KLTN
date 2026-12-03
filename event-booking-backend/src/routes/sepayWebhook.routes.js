const express = require('express');
const router = express.Router();
const { processSepayWebhook, normalizeSepayPayload, extractPaymentCode } = require('../services/sepayPayment.service');
const PaymentIntent = require('../models/PaymentIntent');
const PartnerPaymentAccount = require('../models/PartnerPaymentAccount');

// Route dùng chung (chỉ cần cài 1 URL duy nhất trên my.sepay.vn: POST /payments/sepay/webhook)
router.post('/webhook', async (req, res) => {
  try {
    const clientIp = req.headers['x-forwarded-for']
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : (req.socket.remoteAddress || '');

    const normalized = normalizeSepayPayload(req.body || {});
    let resolvedAccountId = null;

    // 1. Ưu tiên tìm đúng PaymentIntent theo mã nội dung LMN...
    const code = extractPaymentCode(normalized);
    if (code) {
      const intent = await PaymentIntent.findOne({ maThanhToan: code }).sort({ createdAt: -1 });
      if (intent?.accountId) {
        resolvedAccountId = String(intent.accountId);
      }
    }

    // 2. Fallback: tìm tài khoản đối tác đang hoạt động khớp số tài khoản nhận
    if (!resolvedAccountId && normalized.accountNumber) {
      const acc = await PartnerPaymentAccount.findOne({
        soTaiKhoan: String(normalized.accountNumber).trim(),
        daLuuTru: { $ne: true }
      }).sort({ updatedAt: -1 });
      if (acc) resolvedAccountId = String(acc._id);
    }

    if (!resolvedAccountId) {
      const fallbackAcc = await PartnerPaymentAccount.findOne({ daLuuTru: { $ne: true } }).sort({ updatedAt: -1 });
      if (fallbackAcc) resolvedAccountId = String(fallbackAcc._id);
    }

    const result = await processSepayWebhook({
      accountId: resolvedAccountId || '000000000000000000000000',
      headers: req.headers,
      rawBody: req.body,
      clientIp
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[SePay Universal Webhook Error]:', err);
    return res.status(500).json({ success: false, message: 'Lỗi xử lý nội bộ máy chủ' });
  }
});

// Route nhận thông báo biến động số dư từ SePay
// Đường dẫn riêng theo từng tài khoản: POST /payments/sepay/webhook/:accountId
router.post('/webhook/:accountId', async (req, res) => {
  try {
    const { accountId } = req.params;
    const clientIp = req.headers['x-forwarded-for'] 
      ? req.headers['x-forwarded-for'].split(',')[0].trim() 
      : (req.socket.remoteAddress || '');

    const result = await processSepayWebhook({
      accountId,
      headers: req.headers,
      rawBody: req.body,
      clientIp
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[SePay Webhook Error]:', err);
    // Trả mã 500 nếu lỗi máy chủ nội bộ tạm thời để SePay thử lại theo chu kỳ Fibonacci
    return res.status(500).json({ success: false, message: 'Lỗi xử lý nội bộ máy chủ' });
  }
});

module.exports = router;
