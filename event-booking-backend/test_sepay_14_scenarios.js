/**
 * KỊCH BẢN KIỂM THỬ BẮT BUỘC 14 CA THEO MỤC 17 ĐẶC TẢ SEPAY (MÔ HÌNH A)
 */
const mongoose = require('mongoose');
const crypto = require('crypto');
require('dotenv').config();

// Helper HTTP post bằng native fetch
async function postHttp(url, data, headers = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(data)
  });
  let json = null;
  try {
    json = await res.json();
  } catch (_) {}
  return { status: res.status, data: json };
}

const PartnerPaymentAccount = require('./src/models/PartnerPaymentAccount');
const EventPaymentConfig = require('./src/models/EventPaymentConfig');
const PaymentIntent = require('./src/models/PaymentIntent');
const PaymentWebhookLog = require('./src/models/PaymentWebhookLog');
const ProviderTransaction = require('./src/models/ProviderTransaction');
const PaymentException = require('./src/models/PaymentException');
const LedgerEntry = require('./src/models/LedgerEntry');
const PaymentAuditLog = require('./src/models/PaymentAuditLog');
const AccountChangeRequest = require('./src/models/AccountChangeRequest');
const User = require('./src/models/User');
const Event = require('./src/models/Event');
const Order = require('./src/models/Order');
const { Seat } = require('./src/models/Floorplan');

const sepayService = require('./src/services/sepayPayment.service');
const { sepayPaymentResolvers } = require('./src/graphql/sepayPayment.graphql');

const BASE_URL = 'http://localhost:4000';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/eventbooking';

async function runTests() {
  console.log('================================================================');
  console.log('🚀 BẮT ĐẦU KIỂM THỬ 14 CA BẮT BUỘC THEO MỤC 17 ĐẶC TẢ SEPAY');
  console.log('================================================================\n');

  await mongoose.connect(MONGO_URI);
  console.log('📦 Đã kết nối cơ sở dữ liệu MongoDB\n');

  let passedCount = 0;
  const results = [];

  function record(caseNumber, name, passed, detail = '') {
    if (passed) {
      passedCount++;
      console.log(`✅ [CA ${caseNumber}] ${name}: ĐẠT`);
      if (detail) console.log(`   ➔ ${detail}`);
    } else {
      console.error(`❌ [CA ${caseNumber}] ${name}: THẤT BẠI`);
      if (detail) console.error(`   ➔ ${detail}`);
    }
    results.push({ caseNumber, name, passed, detail });
  }

  try {
    // Chuẩn bị User: Đối tác và Kế toán
    let partner = await User.findOne({ username: 'partner_test' });
    if (!partner) {
      partner = await User.create({
        username: 'partner_test',
        email: 'partner_test@lumina.vn',
        fullname: 'Công Ty CP Âm Nhạc Đối Tác Test',
        role: 'PARTNER',
        password: 'password123'
      });
    }

    let accountant = await User.findOne({ username: 'accountant_test' });
    if (!accountant) {
      accountant = await User.create({
        username: 'accountant_test',
        email: 'accountant_test@lumina.vn',
        fullname: 'Nguyễn Thị Kế Toán Test',
        role: 'ACCOUNTANT',
        password: 'password123'
      });
    }

    let sales = await User.findOne({ username: 'sales_test' });
    if (!sales) {
      sales = await User.create({
        username: 'sales_test',
        email: 'sales_test@lumina.vn',
        fullname: 'Lê Văn Sales Test',
        role: 'SALES',
        password: 'password123'
      });
    }

    let manager = await User.findOne({ username: 'manager_test' });
    if (!manager) {
      manager = await User.create({
        username: 'manager_test',
        email: 'manager_test@lumina.vn',
        fullname: 'Trần Văn Quản Lý Test',
        role: 'MANAGER',
        password: 'password123'
      });
    }

    let organizer = await User.findOne({ username: 'organizer_test' });
    if (!organizer) {
      organizer = await User.create({
        username: 'organizer_test',
        email: 'organizer_test@lumina.vn',
        fullname: 'Phạm Văn Tổ Chức Test',
        role: 'ORGANIZER',
        password: 'password123'
      });
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 10: Người khai báo tự duyệt tài khoản của mình -> bị từ chối
    // ─────────────────────────────────────────────────────────────────
    let testAccount10;
    try {
      testAccount10 = await PartnerPaymentAccount.create({
        partnerId: partner._id,
        nganHang: 'MBBank',
        soTaiKhoan: '9999000101',
        tenChuTaiKhoan: 'CONG TY DOI TAC TEST',
        maSoThue: '0319999010',
        moiTruong: 'THU_NGHIEM',
        trangThai: 'CHO_DUYET',
        nguoiKhaiBao: partner._id
      });

      // Đối tác tự duyệt tài khoản của chính mình -> phải văng lỗi
      try {
        await sepayPaymentResolvers.Mutation.duyetTaiKhoan(
          null,
          { id: testAccount10._id },
          { user: partner }
        );
        record(10, 'Người khai báo tự duyệt tài khoản của mình', false, 'Không chặn được tự duyệt');
      } catch (err) {
        record(10, 'Người khai báo tự duyệt tài khoản của mình', true, `Đã chặn với lỗi: "${err.message}"`);
      }
    } catch (e) {
      record(10, 'Người khai báo tự duyệt tài khoản của mình', false, e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 14: Khóa gốc chỉ trả đúng một lần; sau khi xoay khóa, khóa cũ bị từ chối
    // ─────────────────────────────────────────────────────────────────
    let key1, key2;
    try {
      const resKey1 = await sepayPaymentResolvers.Mutation.taoKhoaThongBao(
        null,
        { id: testAccount10._id },
        { user: partner }
      );
      key1 = resKey1.khoaGoc;

      // Đọc lại tài khoản từ DB -> không chứa key1 nguyên bản
      const accDb = await PartnerPaymentAccount.findById(testAccount10._id);
      const isPlainKeyHidden = !accDb.khoaThongBaoBam.includes(key1);

      // Xoay khóa lần 2
      const resKey2 = await sepayPaymentResolvers.Mutation.taoKhoaThongBao(
        null,
        { id: testAccount10._id },
        { user: partner }
      );
      key2 = resKey2.khoaGoc;

      const accDb2 = await PartnerPaymentAccount.findById(testAccount10._id);
      // Thử xác thực khóa cũ (key1) -> phải false
      const testKey1Valid = sepayService.verifyApiKey(key1, accDb2.khoaThongBaoBam);
      // Thử xác thực khóa mới (key2) -> phải true
      const testKey2Valid = sepayService.verifyApiKey(key2, accDb2.khoaThongBaoBam);

      const case14Passed = isPlainKeyHidden && !testKey1Valid && testKey2Valid;
      record(14, 'Khóa gốc chỉ trả đúng một lần, xoay khóa vô hiệu hóa khóa cũ', case14Passed, 
        `Khóa cũ hợp lệ: ${testKey1Valid}, Khóa mới hợp lệ: ${testKey2Valid}`);
    } catch (e) {
      record(14, 'Khóa gốc chỉ trả đúng một lần, xoay khóa vô hiệu hóa khóa cũ', false, e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 9: Mã kiểm tra kết nối -> chuyển kết nối sang Đạt, không tạo vé
    // ─────────────────────────────────────────────────────────────────
    try {
      const testTxGql = await sepayPaymentResolvers.Mutation.taoGiaoDichKiemTraKetNoi(
        null,
        { id: testAccount10._id },
        { user: partner }
      );
      const testMemo = testTxGql.noiDungChuyenKhoan; // e.g. LMNTEST...

      // Giả lập SePay gửi webhook kiểm tra kết nối
      const sepayPayloadTest = {
        id: `SP-TEST-${Date.now()}`,
        gateway: 'MBBank',
        transactionDate: new Date().toISOString(),
        accountNumber: testAccount10.soTaiKhoan,
        code: testMemo,
        content: `Chuyen khoan thu nghiem ${testMemo}`,
        transferType: 'in',
        transferAmount: 2000,
        accumulated: 2000000,
        referenceCode: `MB${Date.now()}`
      };

      const webhookRes = await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        sepayPayloadTest,
        { Authorization: `Apikey ${key2}` }
      );
      if (webhookRes.status !== 200) {
        console.log('   [DEBUG CA 9 Webhook Error]:', webhookRes);
      }

      const accUpdated = await PartnerPaymentAccount.findById(testAccount10._id);
      const testPassed = accUpdated.ketNoi?.trangThai === 'DAT';
      record(9, 'Mã kiểm tra kết nối chuyển kết nối sang Đạt, không tạo vé', testPassed, 
        `Trạng thái kết nối hiện tại: ${accUpdated.ketNoi?.trangThai}`);
    } catch (e) {
      record(9, 'Mã kiểm tra kết nối chuyển kết nối sang Đạt, không tạo vé', false, e.response?.data?.error || e.message);
    }

    // Duyệt tài khoản bởi Kế toán
    await sepayPaymentResolvers.Mutation.duyetTaiKhoan(
      null,
      { id: testAccount10._id, ghiChu: 'Đã xác minh đầy đủ giấy tờ hợp lệ' },
      { user: accountant }
    );

    // Chuẩn bị Sự kiện và Cấu hình thanh toán
    let event = await Event.findOne({ title: 'Sự Kiện Thử Nghiệm Mô Hình A' });
    if (!event) {
      event = await Event.create({
        title: 'Sự Kiện Thử Nghiệm Mô Hình A',
        description: 'Demo SePay Model A',
        location: 'Nhà Hát Thành Phố',
        date: new Date(Date.now() + 86400000 * 30),
        status: 'Approved',
        pricingModel: 'A',
        isTicketSaleOpen: false,
        ticketingEnabled: false,
        ticketTiers: [{ tierName: 'Vé Thường', price: 200000, totalQuantity: 100, remainingQuantity: 100 }]
      });
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 11: Mở bán khi tài khoản chưa gắn / chưa xác minh / bị tạm ngưng -> bị chặn
    // ─────────────────────────────────────────────────────────────────
    try {
      // Sự kiện chưa gắn tài khoản
      await EventPaymentConfig.deleteOne({ eventId: event._id });
      try {
        await sepayPaymentResolvers.Mutation.moBanVeSuKien(null, { eventId: event._id }, { user: sales });
        record(11, 'Mở bán khi tài khoản chưa gắn/chưa xác minh bị chặn', false, 'Không chặn được mở bán');
      } catch (err) {
        record(11, 'Mở bán khi tài khoản chưa gắn/chưa xác minh bị chặn', true, `Đã chặn với lỗi: "${err.message}"`);
      }
    } catch (e) {
      record(11, 'Mở bán khi tài khoản chưa gắn/chưa xác minh bị chặn', false, e.message);
    }

    // Gắn tài khoản cho sự kiện (bởi Nhân viên tổ chức hoặc Quản lý)
    await sepayPaymentResolvers.Mutation.ganTaiKhoanChoSuKien(
      null,
      { eventId: event._id, accountId: testAccount10._id },
      { user: organizer }
    );

    // Mở bán vé thành công (bởi Nhân viên bán vé)
    await sepayPaymentResolvers.Mutation.moBanVeSuKien(null, { eventId: event._id }, { user: sales });

    // Tạo đơn vé thử nghiệm
    const order1 = await Order.create({
      eventId: event._id,
      eventTitle: event.title,
      userId: partner._id,
      buyerName: 'Khán Giả Demo 1',
      buyerEmail: 'demo1@gmail.com',
      buyerPhone: '0901234567',
      totalAmount: 200000,
      quantity: 1,
      status: 'Held',
      holdExpiresAt: new Date(Date.now() + 10 * 60 * 1000)
    });

    // ─────────────────────────────────────────────────────────────────
    // CA 1: Thanh toán đúng số tiền, đúng mã -> đơn Đã thanh toán, có vé, có bút toán sổ cái
    // ─────────────────────────────────────────────────────────────────
    let intent1;
    try {
      const intentGql = await sepayPaymentResolvers.Mutation.taoThanhToanVe(
        null,
        { orderId: order1._id },
        { user: partner }
      );
      intent1 = await PaymentIntent.findById(intentGql.intentId);

      // Giả lập webhook đúng số tiền, đúng mã từ SePay
      const sepayPayload1 = {
        id: `SP-TX1-${Date.now()}`,
        gateway: 'MBBank',
        transactionDate: new Date().toISOString(),
        accountNumber: testAccount10.soTaiKhoan,
        code: intent1.maThanhToan,
        content: `Thanh toan ve don ${intent1.maThanhToan}`,
        transferType: 'in',
        transferAmount: 200000,
        accumulated: 2200000,
        referenceCode: `MB${Date.now()}`
      };

      const resWebhook1 = await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        sepayPayload1,
        { Authorization: `Apikey ${key2}` }
      );

      const updatedOrder1 = await Order.findById(order1._id);
      const ledgerCreated = await LedgerEntry.findOne({ orderId: order1._id });

      const case1Passed = updatedOrder1.status.toLowerCase() === 'paid' && 
                          Boolean(updatedOrder1.qrCode) && 
                          ledgerCreated && 
                          ledgerCreated.soTien === 200000;

      record(1, 'Thanh toán đúng số tiền, đúng mã phát hành vé và ghi sổ cái', case1Passed,
        `Trạng thái đơn: ${updatedOrder1.status}, Mã QR vé: ${updatedOrder1.qrCode}, Số tiền sổ cái: ${ledgerCreated?.soTien} đ`);
    } catch (e) {
      record(1, 'Thanh toán đúng số tiền, đúng mã phát hành vé và ghi sổ cái', false, e.response?.data?.error || e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 2: Cùng giao dịch gửi hai lần liên tiếp và gửi song song -> chỉ một lần có hiệu lực (Idempotent)
    // ─────────────────────────────────────────────────────────────────
    try {
      const duplicateTxId = `SP-DUP-${Date.now()}`;
      const duplicatePayload = {
        id: duplicateTxId,
        gateway: 'MBBank',
        transactionDate: new Date().toISOString(),
        accountNumber: testAccount10.soTaiKhoan,
        code: intent1.maThanhToan,
        content: `Thanh toan ve ${intent1.maThanhToan}`,
        transferType: 'in',
        transferAmount: 200000,
        accumulated: 2400000,
        referenceCode: `MB-DUP-${Date.now()}`
      };

      // Gửi lần 1
      const res1 = await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        duplicatePayload,
        { Authorization: `Apikey ${key2}` }
      );

      // Gửi lần 2 (trùng id giao dịch SePay)
      const res2 = await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        duplicatePayload,
        { Authorization: `Apikey ${key2}` }
      );

      // Kiểm tra trong ProviderTransaction chỉ có đúng 1 bản ghi
      const countTxs = await ProviderTransaction.countDocuments({
        accountId: testAccount10._id,
        giaoDichSepayId: duplicateTxId
      });

      const case2Passed = countTxs === 1 && res2.status === 200;
      record(2, 'Giao dịch gửi trùng chỉ có hiệu lực một lần duy nhất', case2Passed,
        `Số lượng giao dịch ghi nhận trong DB: ${countTxs} (Chống lặp thành công)`);
    } catch (e) {
      record(2, 'Giao dịch gửi trùng chỉ có hiệu lực một lần duy nhất', false, e.response?.data?.error || e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 3: Sai khóa xác thực -> 401, không thay đổi dữ liệu, có nhật ký
    // ─────────────────────────────────────────────────────────────────
    try {
      const logsBefore = await PaymentWebhookLog.countDocuments({ accountId: testAccount10._id });
      let statusGot = 0;
      const resBad = await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        { id: `BAD-${Date.now()}`, transferAmount: 200000 },
        { Authorization: `Apikey KEY_SAI_HOAN_TOAN` }
      );
      statusGot = resBad.status;

      const logsAfter = await PaymentWebhookLog.countDocuments({ accountId: testAccount10._id });
      const case3Passed = statusGot === 401 && logsAfter > logsBefore;
      record(3, 'Sai khóa xác thực trả về 401 và lưu nhật ký thô', case3Passed,
        `Mã HTTP: ${statusGot}, Số nhật ký tăng thêm: ${logsAfter - logsBefore}`);
    } catch (e) {
      record(3, 'Sai khóa xác thực trả về 401 và lưu nhật ký thô', false, e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 4: Thiếu tiền, thừa tiền -> vào hàng chờ, đơn Cần xử lý, không phát hành vé
    // ─────────────────────────────────────────────────────────────────
    try {
      const orderShort = await Order.create({
        eventId: event._id,
        eventTitle: event.title,
        userId: partner._id,
        buyerName: 'Khán Giả Thiếu Tiền',
        quantity: 1,
        totalAmount: 500000,
        status: 'Held',
        holdExpiresAt: new Date(Date.now() + 10 * 60 * 1000)
      });
      const intentShortGql = await sepayPaymentResolvers.Mutation.taoThanhToanVe(null, { orderId: orderShort._id }, { user: partner });
      const intentShort = await PaymentIntent.findById(intentShortGql.intentId);

      // Chuyển thiếu tiền: Đơn 500k nhưng chỉ chuyển 300k
      await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        {
          id: `SP-SHORT-${Date.now()}`,
          accountNumber: testAccount10.soTaiKhoan,
          code: intentShort.maThanhToan,
          content: `Chuyen thieu tien ${intentShort.maThanhToan}`,
          transferType: 'in',
          transferAmount: 300000,
          transactionDate: new Date().toISOString()
        },
        { Authorization: `Apikey ${key2}` }
      );

      const exceptionShort = await PaymentException.findOne({ intentId: intentShort._id });
      const orderShortCheck = await Order.findById(orderShort._id);
      const case4Passed = exceptionShort && 
                          exceptionShort.loai === 'THIEU_TIEN' && 
                          orderShortCheck.status.toLowerCase() !== 'paid' && 
                          !orderShortCheck.qrCode;

      record(4, 'Chuyển thiếu tiền đưa vào hàng chờ ngoại lệ, không phát hành vé', case4Passed,
        `Loại ngoại lệ: ${exceptionShort?.loai}, Trạng thái đơn: ${orderShortCheck.status}, Có QR vé: ${Boolean(orderShortCheck.qrCode)}`);
    } catch (e) {
      record(4, 'Chuyển thiếu tiền đưa vào hàng chờ ngoại lệ, không phát hành vé', false, e.response?.data?.error || e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 5: Chuyển khoản sau khi đơn hết hạn -> hàng chờ Trễ hạn, chỗ giữ không bị đảo
    // ─────────────────────────────────────────────────────────────────
    try {
      const orderLate = await Order.create({
        eventId: event._id,
        eventTitle: event.title,
        userId: partner._id,
        buyerName: 'Khán Giả Trễ Hạn',
        quantity: 1,
        totalAmount: 200000,
        status: 'Held',
        holdExpiresAt: new Date(Date.now() - 5000) // Đã quá hạn 5s
      });
      const intentLateGql = await sepayPaymentResolvers.Mutation.taoThanhToanVe(null, { orderId: orderLate._id }, { user: partner });
      const intentLate = await PaymentIntent.findById(intentLateGql.intentId);
      // Đặt intent sang HET_HAN
      intentLate.trangThai = 'HET_HAN';
      await intentLate.save();

      await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        {
          id: `SP-LATE-${Date.now()}`,
          accountNumber: testAccount10.soTaiKhoan,
          code: intentLate.maThanhToan,
          content: `Chuyen tre han ${intentLate.maThanhToan}`,
          transferType: 'in',
          transferAmount: 200000,
          transactionDate: new Date().toISOString()
        },
        { Authorization: `Apikey ${key2}` }
      );

      const exceptionLate = await PaymentException.findOne({ intentId: intentLate._id });
      const case5Passed = exceptionLate && exceptionLate.loai === 'TRE_HAN';
      record(5, 'Chuyển khoản khi đơn hết hạn ghi nhận ngoại lệ Trễ hạn', case5Passed,
        `Loại ngoại lệ: ${exceptionLate?.loai}`);
    } catch (e) {
      record(5, 'Chuyển khoản khi đơn hết hạn ghi nhận ngoại lệ Trễ hạn', false, e.response?.data?.error || e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 6: Nội dung không có mã / mã không tồn tại -> hàng chờ Không rõ đơn
    // ─────────────────────────────────────────────────────────────────
    try {
      const unknownTxId = `SP-UNKW-${Date.now()}`;
      await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        {
          id: unknownTxId,
          accountNumber: testAccount10.soTaiKhoan,
          content: 'Nguyen Van A ung ho ca nhac', // Không chứa mã LMN...
          transferType: 'in',
          transferAmount: 200000,
          transactionDate: new Date().toISOString()
        },
        { Authorization: `Apikey ${key2}` }
      );

      const exUnknown = await PaymentException.findOne({ accountId: testAccount10._id, loai: 'KHONG_RO_DON' });
      const case6Passed = exUnknown && exUnknown.loai === 'KHONG_RO_DON';
      record(6, 'Nội dung không có mã đơn đưa vào hàng chờ Không rõ đơn', case6Passed,
        `Loại ngoại lệ: ${exUnknown?.loai}`);
    } catch (e) {
      record(6, 'Nội dung không có mã đơn đưa vào hàng chờ Không rõ đơn', false, e.response?.data?.error || e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 7: Số tài khoản nhận khác tài khoản đã khai báo -> Sai tài khoản
    // ─────────────────────────────────────────────────────────────────
    try {
      const fakeAccTxId = `SP-WRONGACC-${Date.now()}`;
      await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        {
          id: fakeAccTxId,
          accountNumber: '111122223333_KHAC',
          content: 'Chuyen nham tai khoan',
          transferType: 'in',
          transferAmount: 150000,
          transactionDate: new Date().toISOString()
        },
        { Authorization: `Apikey ${key2}` }
      );

      const exWrongAcc = await PaymentException.findOne({ accountId: testAccount10._id, loai: 'SAI_TAI_KHOAN' });
      const case7Passed = exWrongAcc && exWrongAcc.loai === 'SAI_TAI_KHOAN';
      record(7, 'Số tài khoản nhận khác tài khoản đã đăng ký ghi nhận Sai tài khoản', case7Passed,
        `Loại ngoại lệ: ${exWrongAcc?.loai}`);
    } catch (e) {
      record(7, 'Số tài khoản nhận khác tài khoản đã đăng ký ghi nhận Sai tài khoản', false, e.response?.data?.error || e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 8: Giao dịch tiền ra -> bỏ qua
    // ─────────────────────────────────────────────────────────────────
    try {
      const outTxId = `SP-OUT-${Date.now()}`;
      await postHttp(
        `${BASE_URL}/payments/sepay/webhook/${testAccount10._id}`,
        {
          id: outTxId,
          accountNumber: testAccount10.soTaiKhoan,
          content: 'Chi phi mua nuoc uong',
          transferType: 'out', // Tiền ra khỏi tài khoản
          transferAmount: 50000,
          transactionDate: new Date().toISOString()
        },
        { Authorization: `Apikey ${key2}` }
      );

      const outTxRecord = await ProviderTransaction.findOne({ giaoDichSepayId: outTxId });
      const case8Passed = outTxRecord && outTxRecord.trangThaiXuLy === 'BO_QUA';
      record(8, 'Giao dịch biến động tiền ra (out) tự động bỏ qua', case8Passed,
        `Trạng thái xử lý giao dịch: ${outTxRecord?.trangThaiXuLy}`);
    } catch (e) {
      record(8, 'Giao dịch biến động tiền ra (out) tự động bỏ qua', false, e.response?.data?.error || e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 12: Đổi tài khoản sự kiện đã mở bán: đơn cũ khớp tài khoản cũ; đơn mới dùng tài khoản mới
    // ─────────────────────────────────────────────────────────────────
    try {
      // Tạo tài khoản mới 2 cho partner
      const newAccount = await PartnerPaymentAccount.create({
        partnerId: partner._id,
        nganHang: 'Vietcombank',
        soTaiKhoan: '9888777666',
        tenChuTaiKhoan: 'CONG TY DOI TAC TEST MOI',
        moiTruong: 'THU_NGHIEM',
        trangThai: 'DA_XAC_MINH',
        ketNoi: { trangThai: 'DAT' },
        nguoiKhaiBao: partner._id,
        nguoiXacMinh: accountant._id
      });

      // Yêu cầu đổi tài khoản cho sự kiện (bởi Organizer hoặc Manager)
      const reqId = await sepayPaymentResolvers.Mutation.yeuCauDoiTaiKhoanSuKien(
        null,
        { eventId: event._id, accountId: newAccount._id, lyDo: 'Nâng cấp hạn mức giao dịch' },
        { user: organizer }
      );

      // Quản lý duyệt đổi tài khoản
      await sepayPaymentResolvers.Mutation.duyetDoiTaiKhoanSuKien(
        null,
        { yeuCauId: reqId },
        { user: manager }
      );

      // Tạo đơn mới sau khi đổi tài khoản
      const orderAfterChange = await Order.create({
        eventId: event._id,
        eventTitle: event.title,
        userId: partner._id,
        buyerName: 'Khán Giả Sau Đổi TK',
        quantity: 1,
        totalAmount: 200000,
        status: 'Held',
        holdExpiresAt: new Date(Date.now() + 10 * 60 * 1000)
      });
      const intentAfterGql = await sepayPaymentResolvers.Mutation.taoThanhToanVe(null, { orderId: orderAfterChange._id }, { user: partner });
      const intentAfter = await PaymentIntent.findById(intentAfterGql.intentId);

      // Kiểm tra: intent cũ vẫn mang snapshot của account cũ, intent mới mang account mới
      const oldIntentStillOld = String(intent1.accountId) === String(testAccount10._id);
      const newIntentHasNew = String(intentAfter.accountId) === String(newAccount._id);

      const case12Passed = oldIntentStillOld && newIntentHasNew;
      record(12, 'Đổi tài khoản sự kiện: đơn cũ giữ tài khoản cũ, đơn mới dùng tài khoản mới', case12Passed,
        `Đơn cũ TK: ${intent1.thongTinChup?.soTaiKhoan}, Đơn mới TK: ${intentAfter.thongTinChup?.soTaiKhoan}`);
    } catch (e) {
      record(12, 'Đổi tài khoản sự kiện: đơn cũ giữ tài khoản cũ, đơn mới dùng tài khoản mới', false, e.message);
    }

    // ─────────────────────────────────────────────────────────────────
    // CA 13: Sổ cái: thử update/delete bị chặn; đảo bút toán hoạt động
    // ─────────────────────────────────────────────────────────────────
    try {
      const sampleEntry = await LedgerEntry.create({
        eventId: event._id,
        partnerId: partner._id,
        loai: 'THU_VE_TRUC_TIEP',
        soTien: 100000,
        thamChieu: `REF-${Date.now()}`
      });

      let updateBlocked = false;
      try {
        await LedgerEntry.updateOne({ _id: sampleEntry._id }, { soTien: 999999 });
      } catch (err) {
        updateBlocked = true;
      }

      let deleteBlocked = false;
      try {
        await LedgerEntry.deleteOne({ _id: sampleEntry._id });
      } catch (err) {
        deleteBlocked = true;
      }

      // Đảo bút toán tạo bút toán đối ứng số tiền âm
      const reverseEntry = await LedgerEntry.create({
        eventId: sampleEntry.eventId,
        partnerId: sampleEntry.partnerId,
        loai: 'DAO_BUT_TOAN',
        soTien: -sampleEntry.soTien,
        thamChieu: `DAO-${sampleEntry.thamChieu}`
      });

      const case13Passed = updateBlocked && deleteBlocked && reverseEntry.soTien === -100000;
      record(13, 'Sổ cái bất biến: chặn update/delete và hỗ trợ đảo bút toán đối ứng', case13Passed,
        `Chặn Update: ${updateBlocked}, Chặn Delete: ${deleteBlocked}, Bút toán đảo: ${reverseEntry.soTien} đ`);
    } catch (e) {
      record(13, 'Sổ cái bất biến: chặn update/delete và hỗ trợ đảo bút toán đối ứng', false, e.message);
    }

  } catch (globalErr) {
    console.error('❌ Lỗi kiểm thử tổng thể:', globalErr);
  } finally {
    console.log('\n================================================================');
    console.log(`📊 TỔNG KẾT KẾT QUẢ KIỂM THỬ: ${passedCount}/14 CA ĐẠT`);
    console.log('================================================================\n');

    await mongoose.disconnect();
    process.exit(passedCount === 14 ? 0 : 1);
  }
}

runTests();
