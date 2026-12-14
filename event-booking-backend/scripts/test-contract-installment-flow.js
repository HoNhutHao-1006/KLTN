#!/usr/bin/env node
/**
 * scripts/test-contract-installment-flow.js
 * Kiểm thử tự động toàn diện luồng Thanh toán các đợt hợp đồng B2B & Xác nhận của Kế toán:
 *   1) Giao diện "Hợp đồng & Thanh toán" của đối tác: bỏ hẳn mã QR/VietQR/webhook ở các đợt hợp đồng,
 *      thay bằng nút "In hóa đơn" + hiển thị thông tin chuyển khoản (số tiền, hạn, nội dung chuyển khoản, tài khoản nhận),
 *      thuần tiếng Việt; trong khi bán vé cho khán giả (MemberExperience.jsx) vẫn giữ nguyên VietQR.
 *   2) Kiểm tra quyền ở GraphQL Resolver: Chỉ vai trò Kế toán (role = 'accountant') được xác nhận;
 *      mọi vai trò khác (partner, organizer, manager, admin, member, khách chưa đăng nhập) đều bị chặn.
 *   3) Kế toán xác nhận từng đợt (Đợt 1: Cọc, Đợt 2: Tạm ứng, Đợt 3: Thanh toán cuối):
 *      đổi sang "Đã thanh toán" (PAID), ghi Sổ cái (LedgerEntry), phát hành Phiếu thu, cập nhật Công nợ và mở các bước phụ thuộc.
 *   4) Mỗi đợt chỉ xác nhận đúng MỘT LẦN: bấm xác nhận lần 2 bị từ chối, không ghi trùng sổ cái, có nhật ký chặn trùng.
 *   5) Ghi nhật ký đầy đủ: Ai xác nhận, Lúc nào, Số tiền bao nhiêu.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const Contract = require('../src/models/Contract');
const Event = require('../src/models/Event');
const EventProposal = require('../src/models/EventProposal');
const User = require('../src/models/User');
const LedgerEntry = require('../src/models/LedgerEntry');
const AuditLog = require('../src/models/AuditLog');
const PaymentAuditLog = require('../src/models/PaymentAuditLog');
const Notification = require('../src/models/Notification');

// ── KHO DỮ LIỆU TRONG BỘ NHỚ CHO KIỂM THỬ TÍCH HỢP 100% DETERMINISTIC ──
const stores = {
  contracts: [],
  events: [],
  proposals: [],
  ledgerEntries: [],
  auditLogs: [],
  paymentAuditLogs: []
};

function attachSave(doc, storeArr) {
  if (!doc._id) doc._id = new mongoose.Types.ObjectId();
  doc.save = async function () {
    const idx = storeArr.findIndex(x => String(x._id) === String(doc._id));
    if (idx >= 0) storeArr[idx] = doc;
    else storeArr.push(doc);
    return doc;
  };
  return doc;
}

// Stub các phương thức truy vấn Mongoose trên bộ nhớ
Contract.findById = async (id) => stores.contracts.find(c => String(c._id) === String(id)) || null;
Contract.findOne = async (q = {}) => {
  return stores.contracts.find(c => {
    if (q.eventId && String(c.eventId) !== String(q.eventId)) return false;
    if (q.proposalId && String(c.proposalId) !== String(q.proposalId)) return false;
    return true;
  }) || null;
};
Contract.create = async (data) => {
  const doc = attachSave({ ...data, createdAt: new Date() }, stores.contracts);
  await doc.save();
  return doc;
};

Event.findById = async (id) => stores.events.find(e => String(e._id) === String(id)) || null;
Event.findOne = async (q = {}) => stores.events.find(e => (q.proposalId ? String(e.proposalId) === String(q.proposalId) : true)) || null;
Notification.create = async (d) => d;
User.find = () => ({ select: async () => [] });
Event.findByIdAndUpdate = async (id, update = {}) => {
  const doc = stores.events.find(e => String(e._id) === String(id));
  if (!doc) return null;
  if (update.$set) Object.assign(doc, update.$set);
  if (update.$push) {
    for (const [k, v] of Object.entries(update.$push)) {
      doc[k] = doc[k] || [];
      doc[k].push(v);
    }
  }
  return doc;
};
User.findOne = async () => null;
EventProposal.findById = async (id) => stores.proposals.find(p => String(p._id) === String(id)) || null;

LedgerEntry.create = async (data) => {
  // Kiểm tra schema hợp lệ thông qua instance Mongoose thực tế
  const instance = new LedgerEntry(data);
  const err = instance.validateSync();
  if (err) throw err;
  const obj = instance.toObject();
  stores.ledgerEntries.push(obj);
  return obj;
};

AuditLog.create = async (data) => {
  const rec = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...data };
  stores.auditLogs.push(rec);
  return rec;
};

PaymentAuditLog.create = async (data) => {
  const instance = new PaymentAuditLog(data);
  const err = instance.validateSync();
  if (err) throw err;
  const obj = instance.toObject();
  stores.paymentAuditLogs.push(obj);
  return obj;
};

const { resolvers } = require('../src/schema');

async function expectThrowsAsync(fn, expectedSubstring, label) {
  let threw = false;
  try {
    await fn();
  } catch (err) {
    threw = true;
    if (expectedSubstring) {
      assert(
        String(err.message || err).includes(expectedSubstring),
        `[${label}] Thông báo lỗi không khớp. Mong đợi chứa "${expectedSubstring}", nhận được: "${err.message}"`
      );
    }
  }
  assert(threw, `[${label}] Phải ném lỗi nhưng lại chạy thành công!`);
}

async function runTests() {
  console.log('═══════════════════════════════════════════════════════════════════');
  console.log(' BẮT ĐẦU KIỂM THỬ LUỒNG THANH TOÁN ĐỢT HỢP ĐỒNG B2B & KẾ TOÁN');
  console.log('═══════════════════════════════════════════════════════════════════\n');

  // ── KỊCH BẢN 1: KIỂM TRA TỆP GIAO DIỆN ĐỐI TÁC & GIỮ NGUYÊN VIETQR BÁN VÉ KHÁN GIẢ ──
  const partnerUiPath = path.resolve(__dirname, '../../event-booking-frontend/src/features/partner/PartnerContractsPayments.jsx');
  const partnerQuotePath = path.resolve(__dirname, '../../event-booking-frontend/src/features/partner/PartnerQuotationsView.jsx');
  const partnerModalsPath = path.resolve(__dirname, '../../event-booking-frontend/src/features/partner/PartnerDocumentModals.jsx');
  const audienceTicketPath = path.resolve(__dirname, '../../event-booking-frontend/src/pages/MemberExperience.jsx');
  const sepayServicePath = path.resolve(__dirname, '../src/services/sepayPayment.service.js');

  const partnerUiCode = fs.readFileSync(partnerUiPath, 'utf8');
  const partnerQuoteCode = fs.readFileSync(partnerQuotePath, 'utf8');
  const partnerModalsCode = fs.readFileSync(partnerModalsPath, 'utf8');
  const audienceTicketCode = fs.readFileSync(audienceTicketPath, 'utf8');
  const sepayServiceCode = fs.readFileSync(sepayServicePath, 'utf8');

  assert(!partnerUiCode.includes('img.vietqr.io'), 'PartnerContractsPayments.jsx không được chứa img.vietqr.io');
  assert(!partnerQuoteCode.includes('img.vietqr.io'), 'PartnerQuotationsView.jsx không được chứa img.vietqr.io ở thẻ cọc B2B');
  assert(partnerQuoteCode.includes('Xác nhận chọn phương án này'), 'PartnerQuotationsView.jsx phải có nút "Xác nhận chọn phương án này"');
  assert(partnerUiCode.includes('Xác nhận đã chuyển khoản'), 'PartnerContractsPayments.jsx phải có nút "Xác nhận đã chuyển khoản" gửi sang Kế toán');
  assert(!partnerUiCode.includes('QrCode'), 'PartnerContractsPayments.jsx không được chứa biểu tượng/nút QrCode');
  assert(!partnerUiCode.includes('showQrModal'), 'PartnerContractsPayments.jsx không được còn modal QR');
  assert(partnerUiCode.includes('In hóa đơn'), 'PartnerContractsPayments.jsx phải có nút "In hóa đơn"');
  assert(partnerUiCode.includes('Nội dung chuyển khoản'), 'PartnerContractsPayments.jsx phải hiển thị Nội dung chuyển khoản');
  assert(partnerUiCode.includes('Tài khoản nhận'), 'PartnerContractsPayments.jsx phải hiển thị Tài khoản nhận');
  assert(partnerUiCode.includes('Hạn thanh toán'), 'PartnerContractsPayments.jsx phải hiển thị Hạn thanh toán');
  assert(!partnerModalsCode.includes('VAT E-Invoice'), 'PartnerDocumentModals.jsx phải thuần tiếng Việt (đã bỏ VAT E-Invoice)');
  assert(audienceTicketCode.includes('Thanh Toán VietQR') && sepayServiceCode.includes('img.vietqr.io'), 'Luồng bán vé cho khán giả vẫn phải giữ nguyên VietQR');
  console.log('✅ [1/7] Giao diện Báo giá & Hợp đồng đã có nút xác nhận chọn phương án, xác nhận đã chuyển khoản gửi Kế toán, bỏ QR/VietQR B2B; bán vé khán giả giữ nguyên VietQR.');

  // Khởi tạo dữ liệu Sự kiện, Đề xuất & Hợp đồng 1.850.000.000 đ (3 đợt: 30% - 50% - 20%)
  const accountantId = new mongoose.Types.ObjectId();
  const partnerId = new mongoose.Types.ObjectId();
  const proposalId = new mongoose.Types.ObjectId();
  const eventId = new mongoose.Types.ObjectId();
  const contractId = new mongoose.Types.ObjectId();

  const proposalDoc = attachSave({
    _id: proposalId,
    title: 'Đại Nhạc Hội Kosmik Live Concert 2026',
    status: 'CONTRACT_SIGNED',
    statusHistory: []
  }, stores.proposals);
  await proposalDoc.save();

  const eventDoc = attachSave({
    _id: eventId,
    title: 'Đại Nhạc Hội Kosmik Live Concert 2026',
    clientId: partnerId,
    proposalId,
    lifecycleStatus: 'AWAITING_DEPOSIT',
    status: 'AWAITING_DEPOSIT',
    contractSigned: true,
    depositConfirmed: false,
    advancePaymentConfirmed: false,
    finalPaymentConfirmed: false,
    contractValue: 1850000000
  }, stores.events);
  await eventDoc.save();

  const contractDoc = attachSave({
    _id: contractId,
    memberId: partnerId,
    eventId,
    proposalId,
    details: 'Hợp đồng tổ chức trọn gói Đại Nhạc Hội Kosmik 2026',
    totalAmount: 1850000000,
    totalPaid: 0,
    remainingDebt: 1850000000,
    isFullyPaid: false,
    status: 'Approved',
    paymentSchedule: [
      {
        installment: 1,
        percentage: 30,
        amount: 555000000,
        description: 'Đợt 1: Tiền đặt cọc 30% giữ hội trường và vật tư sân khấu',
        dueDate: new Date('2026-09-20T00:00:00.000Z'),
        status: 'PENDING'
      },
      {
        installment: 2,
        percentage: 50,
        amount: 925000000,
        description: 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật sân khấu',
        dueDate: new Date('2026-09-25T00:00:00.000Z'),
        status: 'PENDING'
      },
      {
        installment: 3,
        percentage: 20,
        amount: 370000000,
        description: 'Đợt 3: Thanh toán 20% còn lại và quyết toán hợp đồng',
        dueDate: new Date('2026-10-02T00:00:00.000Z'),
        status: 'PENDING'
      }
    ]
  }, stores.contracts);
  await contractDoc.save();

  // ── KỊCH BẢN 2: CHỈ VAI TRÒ KẾ TOÁN ĐƯỢC XÁC NHẬN (KIỂM TRA Ở RESOLVER) ──
  const forbiddenActors = [
    { label: 'Chưa đăng nhập', user: null, expected: 'Yêu cầu đăng nhập tài khoản Kế toán' },
    { label: 'Đối tác (partner)', user: { _id: partnerId, role: 'partner', fullname: 'Đối tác B2B' }, expected: 'Chỉ vai trò Kế toán' },
    { label: 'Ban tổ chức (organizer)', user: { _id: new mongoose.Types.ObjectId(), role: 'organizer', fullname: 'BTC' }, expected: 'Chỉ vai trò Kế toán' },
    { label: 'Quản lý (manager)', user: { _id: new mongoose.Types.ObjectId(), role: 'manager', fullname: 'Quản lý' }, expected: 'Chỉ vai trò Kế toán' },
    { label: 'Quản trị viên (admin)', user: { _id: new mongoose.Types.ObjectId(), role: 'admin', fullname: 'Admin' }, expected: 'Chỉ vai trò Kế toán' },
    { label: 'Khán giả (member)', user: { _id: new mongoose.Types.ObjectId(), role: 'member', fullname: 'Khán giả' }, expected: 'Chỉ vai trò Kế toán' }
  ];

  for (const item of forbiddenActors) {
    await expectThrowsAsync(
      () => resolvers.Mutation.confirmContractInstallmentPayment(
        null,
        { contractId: String(contractId), installment: 1 },
        { user: item.user }
      ),
      item.expected,
      `Chặn quyền ${item.label} ở confirmContractInstallmentPayment`
    );
    await expectThrowsAsync(
      () => resolvers.Mutation.accountantConfirmDeposit(
        null,
        { eventId: String(eventId), depositAmount: 555000000 },
        { user: item.user }
      ),
      item.expected,
      `Chặn quyền ${item.label} ở accountantConfirmDeposit`
    );
  }
  console.log('✅ [2/6] Kiểm tra phân quyền tại Resolver: Chỉ vai trò Kế toán được phép; mọi vai trò khác (kể cả Admin/Manager/Organizer/Partner) đều bị từ chối.');

  // ── KỊCH BẢN 2b: ĐỐI TÁC BÁO ĐÃ CHUYỂN KHOẢN ĐỢT 1 GỬI KẾ TOÁN (CHỈ ĐÁNH DẤU CHỜ XÁC NHẬN, KHÔNG ĐƯỢC TỰ CHỐT PAID) ──
  const partnerReportRes = await resolvers.Mutation.partnerReportInstallmentTransfer(
    null,
    {
      contractId: String(contractId),
      installment: 1,
      reportedAmount: 555000000,
      bankReference: 'MB-FT26263998811',
      transferContent: 'LUMINA HD-2026 DOT1',
      note: 'Đối tác đã chuyển khoản xong cọc đợt 1'
    },
    { user: { _id: partnerId, id: String(partnerId), role: 'partner', fullname: 'SpaceSpeakers' } }
  );
  assert.strictEqual(partnerReportRes.success, true);
  assert.strictEqual(partnerReportRes.status, 'PENDING_CONFIRM', 'Báo chuyển khoản của Đối tác chỉ được chuyển sang PENDING_CONFIRM');
  assert.strictEqual(stores.ledgerEntries.length, 0, 'Báo chuyển khoản của Đối tác tuyệt đối không được tự ghi sổ cái trước khi Kế toán xác nhận');
  console.log('✅ [2b/7] Đối tác bấm "Xác nhận đã chuyển khoản" -> trạng thái PENDING_CONFIRM chuyển sang Kế toán, chưa tự ghi sổ cái/phiếu thu.');

  // ── KỊCH BẢN 3: KẾ TOÁN XÁC NHẬN ĐỢT 1 (ĐẶT CỌC 30% = 555.000.000 Đ) ──
  const accountantUser = {
    _id: accountantId,
    id: String(accountantId),
    role: 'accountant',
    fullname: 'Trần Thị Thu Thảo (Kế toán)'
  };

  const resDot1 = await resolvers.Mutation.confirmContractInstallmentPayment(
    null,
    {
      contractId: String(contractId),
      installment: 1,
      amount: 555000000,
      bankReference: 'MB-FT26263998811',
      note: 'Đã đối soát sao kê ngân hàng MBBank Đợt 1'
    },
    { user: accountantUser }
  );

  assert.strictEqual(resDot1.success, true);
  assert.strictEqual(resDot1.status, 'PAID');
  assert.strictEqual(resDot1.statusLabel, 'Đã thanh toán');
  assert(resDot1.receiptNo && resDot1.receiptNo.startsWith('PT-'), 'Phải phát hành mã phiếu thu PT-...');
  assert.strictEqual(resDot1.totalPaid, 555000000);
  assert.strictEqual(resDot1.remainingDebt, 1295000000);
  assert.strictEqual(resDot1.isFullyPaid, false);

  // Kiểm tra Sổ cái (LedgerEntry)
  assert.strictEqual(stores.ledgerEntries.length, 1, 'Phải ghi đúng 1 bút toán sổ cái cho Đợt 1');
  assert.strictEqual(stores.ledgerEntries[0].loai, 'THU_HOP_DONG_B2B');
  assert.strictEqual(stores.ledgerEntries[0].soTien, 555000000);
  assert.strictEqual(stores.ledgerEntries[0].receiptNo, resDot1.receiptNo);

  // Kiểm tra mở khóa các bước phụ thuộc sau Đợt 1
  assert.strictEqual(eventDoc.depositConfirmed, true, 'Phải mở khóa event.depositConfirmed = true (cho phép tạo PO/thuê NCC/mở bán vé)');
  assert.strictEqual(eventDoc.depositAmount, 555000000);
  assert.strictEqual(eventDoc.lifecycleStatus, 'DEPOSITED_CONFIRMED', 'Sự kiện phải chuyển sang DEPOSITED_CONFIRMED');
  assert.strictEqual(proposalDoc.status, 'DEPOSITED_CONFIRMED', 'Hồ sơ đề xuất phải đồng bộ sang DEPOSITED_CONFIRMED');

  // Kiểm tra Nhật ký kiểm toán: Ai, Lúc nào, Số tiền
  const logDot1 = stores.auditLogs.find(l => l.action === 'CONFIRM_CONTRACT_INSTALLMENT_PAYMENT' && l.newValue?.installment === 1);
  assert(logDot1, 'Phải có bản ghi AuditLog cho Đợt 1');
  assert.strictEqual(String(logDot1.actorId), String(accountantId), 'Nhật ký phải ghi đúng ID Kế toán');
  assert.strictEqual(logDot1.userName, 'Trần Thị Thu Thảo (Kế toán)', 'Nhật ký phải ghi đúng họ tên Kế toán');
  assert(Boolean(logDot1.newValue.confirmedAt), 'Nhật ký phải ghi thời điểm xác nhận ISO');
  assert.strictEqual(logDot1.newValue.amount, 555000000, 'Nhật ký phải ghi đúng số tiền 555.000.000');
  console.log(`✅ [3/6] Kế toán xác nhận Đợt 1 thành công: đổi sang "${resDot1.statusLabel}", cấp Phiếu thu ${resDot1.receiptNo}, ghi Sổ cái, giảm công nợ còn ${resDot1.remainingDebt.toLocaleString('vi-VN')} đ và mở khóa các bước phụ thuộc.`);

  // ── KỊCH BẢN 4: MỖI ĐỢT CHỈ XÁC NHẬN MỘT LẦN (CHẶN XÁC NHẬN LẶP) ──
  await expectThrowsAsync(
    () => resolvers.Mutation.confirmContractInstallmentPayment(
      null,
      { contractId: String(contractId), installment: 1, amount: 555000000 },
      { user: accountantUser }
    ),
    'Mỗi đợt chỉ được xác nhận một lần',
    'Chặn xác nhận Đợt 1 lần thứ 2'
  );
  assert.strictEqual(stores.ledgerEntries.length, 1, 'Không được sinh thêm bút toán sổ cái khi bấm xác nhận trùng');
  assert.strictEqual(contractDoc.remainingDebt, 1295000000, 'Công nợ không được bị trừ 2 lần');
  const dupLog = stores.auditLogs.find(l => l.action === 'CONFIRM_CONTRACT_INSTALLMENT_DUPLICATE_BLOCKED');
  assert(dupLog, 'Phải ghi nhật ký chặn hành vi xác nhận trùng');
  console.log('✅ [4/6] Quy tắc "Mỗi đợt chỉ xác nhận một lần" hoạt động chính xác: chặn xác nhận lặp, bảo toàn sổ cái & công nợ.');

  // ── KỊCH BẢN 5: KẾ TOÁN XÁC NHẬN ĐỢT 2 (TẠM ỨNG 50%) & ĐỢT 3 (THANH TOÁN CUỐI 20%) ──
  const resDot2 = await resolvers.Mutation.confirmContractInstallmentPayment(
    null,
    {
      contractId: String(contractId),
      installment: 2,
      bankReference: 'MB-FT26268001122',
      note: 'Đã nhận tiền tạm ứng Đợt 2 trước tổng duyệt'
    },
    { user: accountantUser }
  );
  assert.strictEqual(resDot2.statusLabel, 'Đã thanh toán');
  assert.strictEqual(resDot2.totalPaid, 1480000000);
  assert.strictEqual(resDot2.remainingDebt, 370000000);
  assert.strictEqual(eventDoc.advancePaymentConfirmed, true, 'Phải mở khóa mốc tổng duyệt kỹ thuật Đợt 2');

  // Chuyển sự kiện sang giai đoạn chờ thanh toán cuối (AWAITING_FINAL_PAYMENT) để kiểm tra Đợt 3 mở khóa quyết toán P&L
  eventDoc.lifecycleStatus = 'AWAITING_FINAL_PAYMENT';
  eventDoc.status = 'AWAITING_FINAL_PAYMENT';

  const resDot3 = await resolvers.Mutation.confirmContractInstallmentPayment(
    null,
    {
      contractId: String(contractId),
      installment: 3,
      bankReference: 'MB-FT26275009999',
      note: 'Đã nhận đủ 20% thanh toán cuối hợp đồng'
    },
    { user: accountantUser }
  );
  assert.strictEqual(resDot3.statusLabel, 'Đã thanh toán');
  assert.strictEqual(resDot3.totalPaid, 1850000000);
  assert.strictEqual(resDot3.remainingDebt, 0);
  assert.strictEqual(resDot3.isFullyPaid, true);
  assert.strictEqual(contractDoc.status, 'Paid');
  assert.strictEqual(eventDoc.finalPaymentConfirmed, true);
  assert.strictEqual(eventDoc.lifecycleStatus, 'SETTLEMENT_AUDIT', 'Đợt 3 phải mở khóa sang bước đối soát quyết toán sự kiện (SETTLEMENT_AUDIT)');
  assert.strictEqual(stores.ledgerEntries.length, 3, 'Sổ cái phải có đủ 3 bút toán cho 3 đợt');
  assert.strictEqual(stores.paymentAuditLogs.length, 3, 'PaymentAuditLog phải ghi đủ 3 lần xác nhận với ai, lúc nào, số tiền');
  console.log(`✅ [5/6] Đợt 2 & Đợt 3 hoàn tất: Tổng thu ${resDot3.totalPaid.toLocaleString('vi-VN')} đ, Công nợ = 0 đ, đủ 3 Phiếu thu & 3 bút toán Sổ cái, mở khóa SETTLEMENT_AUDIT.`);

  // ── KỊCH BẢN 6: FIELD RESOLVERS TRÊN GRAPHQL CONTRACT TRẢ ĐÚNG NHÃN TIẾNG VIỆT ──
  const resolvedSchedule = resolvers.Contract.paymentSchedule(contractDoc);
  assert.strictEqual(resolvedSchedule.length, 3);
  assert(resolvedSchedule.every(item => item.status === 'PAID' && item.statusLabel === 'Đã thanh toán' && item.receiptNo));
  assert.strictEqual(resolvers.Contract.totalPaid(contractDoc), 1850000000);
  assert.strictEqual(resolvers.Contract.remainingDebt(contractDoc), 0);
  assert.strictEqual(resolvers.Contract.isFullyPaid(contractDoc), true);
  console.log('✅ [6/6] GraphQL Contract resolvers trả chuẩn paymentSchedule, statusLabel = "Đã thanh toán", totalPaid, remainingDebt = 0, isFullyPaid = true.');

  console.log('\n🎉 TẤT CẢ 6/6 KỊCH BẢN KIỂM THỬ ĐỀU VƯỢT QUA 100%!');
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('\n❌ KIỂM THỬ THẤT BẠI:', err);
    process.exit(1);
  });
