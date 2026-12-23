/**
 * KIỂM THỬ TỰ ĐỘNG QUY TRÌNH HOÀN VÉ KHÉP KÍN (KHÁCH HÀNG -> KẾ TOÁN -> NHẢ GHẾ & GHI SỔ CÁI)
 * Chạy bằng lệnh:
 *   node tests/ticketRefund.verify.js
 */

const assert = require('assert');
const fs = require('fs');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('../src/models/User');
const Event = require('../src/models/Event');
const TicketTier = require('../src/models/TicketTier');
const { SeatZone, Seat } = require('../src/models/Floorplan');
const Order = require('../src/models/Order');
const RefundRequest = require('../src/models/RefundRequest');
const TicketLedger = require('../src/models/TicketLedger');
const LedgerEntry = require('../src/models/LedgerEntry');
const Transaction = require('../src/models/Transaction');
const AuditLog = require('../src/models/AuditLog');

const { resolvers } = require('../src/schema');

async function startInMemoryMongo() {
  const systemMongod = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
  const opts = fs.existsSync(systemMongod)
    ? { binary: { systemBinary: systemMongod } }
    : {};
  const mongod = await MongoMemoryServer.create(opts);
  await mongoose.connect(mongod.getUri(), { dbName: 'ticket_refund_verify' });
  return mongod;
}

async function run() {
  console.log('=== BẮT ĐẦU KIỂM THỬ QUY TRÌNH HOÀN VÉ KHÉP KÍN ===');
  const mongod = await startInMemoryMongo();

  try {
    // Khởi tạo người dùng các vai trò
    const member = await User.create({
      username: 'khachhang_hoanve',
      email: 'member.refund@lumina.vn',
      password: 'hashed_password',
      fullName: 'Nguyễn Văn Khán Giả',
      role: 'MEMBER'
    });
    const salesUser = await User.create({
      username: 'sales_hoanve',
      email: 'sales.refund@lumina.vn',
      password: 'hashed_password',
      fullName: 'Trần Sales Vé',
      role: 'SALES'
    });
    const accountant = await User.create({
      username: 'ketoan_hoanve',
      email: 'accountant.refund@lumina.vn',
      password: 'hashed_password',
      fullName: 'Lê Thị Kế Toán',
      role: 'ACCOUNTANT'
    });

    const dayMs = 24 * 60 * 60 * 1000;
    const toYmd = (offsetDays) => new Date(Date.now() + offsetDays * dayMs).toISOString().slice(0, 10);

    // 3 sự kiện ở 3 mốc thời gian: >= 7 ngày (10 ngày), 3..6 ngày (5 ngày), < 3 ngày (1 ngày)
    const event10Days = await Event.create({
      title: 'Concert Ánh Sáng (Còn 10 ngày)',
      date: toYmd(10),
      status: 'OPERATING'
    });
    const event5Days = await Event.create({
      title: 'Đêm Nhạc Acoustic (Còn 5 ngày)',
      date: toYmd(5),
      status: 'OPERATING'
    });
    const event1Day = await Event.create({
      title: 'Show Sát Giờ (Còn 1 ngày)',
      date: toYmd(1),
      status: 'OPERATING'
    });

    const tier10 = await TicketTier.create({
      eventId: event10Days._id,
      tierName: 'VIP Hạng Nhất',
      price: 500000,
      totalQuantity: 50,
      availableQuantity: 48
    });
    const zone10 = await SeatZone.create({
      eventId: event10Days._id,
      name: 'VIP Hạng Nhất',
      price: 500000,
      rows: 5,
      seatsPerRow: 10
    });
    const seatA1 = await Seat.create({
      eventId: event10Days._id,
      zoneId: zone10._id,
      row: 'A',
      number: 1,
      label: 'A1',
      status: 'booked',
      heldBy: member._id
    });
    const seatA2 = await Seat.create({
      eventId: event10Days._id,
      zoneId: zone10._id,
      row: 'A',
      number: 2,
      label: 'A2',
      status: 'booked',
      heldBy: member._id
    });

    const order10Days = await Order.create({
      memberId: member._id,
      eventId: event10Days._id,
      ticketTierId: tier10._id,
      seatIds: [seatA1._id, seatA2._id],
      quantity: 2,
      totalAmount: 1000000,
      status: 'Paid',
      qrCode: 'LUMINA_TEST_10DAYS_QR'
    });

    const tier5 = await TicketTier.create({
      eventId: event5Days._id,
      tierName: 'Vé Tiêu Chuẩn',
      price: 400000,
      totalQuantity: 30,
      availableQuantity: 29
    });
    const zone5 = await SeatZone.create({
      eventId: event5Days._id,
      name: 'Vé Tiêu Chuẩn',
      price: 400000,
      rows: 3,
      seatsPerRow: 10
    });
    const seatB1 = await Seat.create({
      eventId: event5Days._id,
      zoneId: zone5._id,
      row: 'B',
      number: 1,
      label: 'B1',
      status: 'booked',
      heldBy: member._id
    });
    const order5Days = await Order.create({
      memberId: member._id,
      eventId: event5Days._id,
      ticketTierId: tier5._id,
      seatIds: [seatB1._id],
      quantity: 1,
      totalAmount: 400000,
      status: 'Paid',
      qrCode: 'LUMINA_TEST_5DAYS_QR'
    });

    const order1Day = await Order.create({
      memberId: member._id,
      eventId: event1Day._id,
      quantity: 1,
      totalAmount: 300000,
      status: 'Paid',
      qrCode: 'LUMINA_TEST_1DAY_QR'
    });

    // ------------------------------------------------------------------
    // CA 1: Chặn gọi cancelOrder trực tiếp trên vé đã thanh toán (Paid)
    // ------------------------------------------------------------------
    await assert.rejects(
      () => resolvers.Mutation.cancelOrder(null, { orderId: String(order10Days._id) }, { user: member }),
      /Yêu cầu hoàn vé/i,
      'Vé Paid không được hủy tắt qua cancelOrder mà phải qua quy trình hoàn vé'
    );
    console.log('[PASS] CA 1: Chặn hủy tắt cancelOrder trên vé đã thanh toán.');

    // ------------------------------------------------------------------
    // CA 2: Chính sách 3 mốc thời gian (>= 7 ngày -> 100%, 3..6 ngày -> 50%, < 3 ngày -> 0%)
    // ------------------------------------------------------------------
    const preview10 = await resolvers.Query.getTicketRefundPreview(
      null,
      { orderId: String(order10Days._id) },
      { user: member }
    );
    assert.strictEqual(preview10.eligible, true);
    assert.strictEqual(preview10.refundPercent, 100);
    assert.strictEqual(preview10.refundAmount, 1000000);
    assert.strictEqual(preview10.feeAmount, 0);

    const preview5 = await resolvers.Query.getTicketRefundPreview(
      null,
      { orderId: String(order5Days._id) },
      { user: member }
    );
    assert.strictEqual(preview5.eligible, true);
    assert.strictEqual(preview5.refundPercent, 50);
    assert.strictEqual(preview5.refundAmount, 200000);
    assert.strictEqual(preview5.feeAmount, 200000);

    const preview1 = await resolvers.Query.getTicketRefundPreview(
      null,
      { orderId: String(order1Day._id) },
      { user: member }
    );
    assert.strictEqual(preview1.eligible, false);
    assert.strictEqual(preview1.refundPercent, 0);
    assert.strictEqual(preview1.refundAmount, 0);

    await assert.rejects(
      () => resolvers.Mutation.requestTicketRefund(
        null,
        {
          orderId: String(order1Day._id),
          bankName: 'MB',
          bankAccount: '0123456789',
          accountHolder: 'NGUYEN VAN KHAN GIA',
          reason: 'Bận việc đột xuất sát giờ diễn'
        },
        { user: member }
      ),
      /3 ngày|chính sách/i
    );
    console.log('[PASS] CA 2: Tính đúng chính sách 100% (>= 7 ngày), 50% (3-6 ngày) và chặn < 3 ngày.');

    // ------------------------------------------------------------------
    // CA 3: Khách gửi yêu cầu hoàn vé + tạm khóa QR check-in + Rút yêu cầu
    // ------------------------------------------------------------------
    const req10First = await resolvers.Mutation.requestTicketRefund(
      null,
      {
        orderId: String(order10Days._id),
        bankName: 'Vietcombank',
        bankAccount: '9988776655',
        accountHolder: 'NGUYEN VAN KHAN GIA',
        reason: 'Trùng lịch công tác nước ngoài'
      },
      { user: member }
    );
    assert.strictEqual(req10First.status, 'Pending');
    assert.strictEqual(req10First.amount, 1000000);

    // Không cho gửi trùng yêu cầu khi đang Pending
    await assert.rejects(
      () => resolvers.Mutation.requestTicketRefund(
        null,
        {
          orderId: String(order10Days._id),
          bankName: 'Vietcombank',
          bankAccount: '9988776655',
          accountHolder: 'NGUYEN VAN KHAN GIA',
          reason: 'Gửi lần 2'
        },
        { user: member }
      ),
      /đang chờ Kế toán/i
    );

    // Khi đang chờ hoàn vé, cổng check-in phải tạm khóa
    const checkinWhilePending = await resolvers.Mutation.verifyTicketCheckin(
      null,
      { ticketId: 'LUMINA_TEST_10DAYS_QR' }
    );
    assert.strictEqual(checkinWhilePending.success, false);
    assert.match(checkinWhilePending.message, /chờ Kế toán xử lý hoàn tiền/i);

    // Khách hàng rút lại yêu cầu hoàn vé -> mở khóa lại vé
    await resolvers.Mutation.withdrawTicketRefundRequest(
      null,
      { orderId: String(order10Days._id) },
      { user: member }
    );
    const orderAfterWithdraw = await Order.findById(order10Days._id);
    assert.strictEqual(orderAfterWithdraw.status, 'Paid');
    assert.strictEqual(orderAfterWithdraw.refundStatus, 'NONE');
    console.log('[PASS] CA 3: Tạm khóa QR khi chờ hoàn vé và khôi phục vé khi khách rút yêu cầu.');

    // ------------------------------------------------------------------
    // CA 4: Kiểm tra phân quyền RBAC (chỉ ACCOUNTANT được duyệt chi / từ chối)
    // ------------------------------------------------------------------
    const req5 = await resolvers.Mutation.requestTicketRefund(
      null,
      {
        orderId: String(order5Days._id),
        bankName: 'MB',
        bankAccount: '0909123456',
        accountHolder: 'NGUYEN VAN KHAN GIA',
        reason: 'Xin hoàn vé mức 50% trước 5 ngày'
      },
      { user: member }
    );
    assert.strictEqual(req5.refundPercent, 50);
    assert.strictEqual(req5.amount, 200000);

    await assert.rejects(
      () => resolvers.Mutation.processTicketRefundRequest(
        null,
        {
          requestId: req5.id,
          action: 'APPROVE',
          bankReference: 'FT_FAKE_BY_SALES'
        },
        { user: salesUser }
      ),
      /Kế toán/i
    );
    await assert.rejects(
      () => resolvers.Mutation.processTicketRefundRequest(
        null,
        {
          requestId: req5.id,
          action: 'APPROVE',
          bankReference: 'FT_FAKE_BY_MEMBER'
        },
        { user: member }
      ),
      /Kế toán/i
    );
    console.log('[PASS] CA 4: Chặn tuyệt đối vai trò khác ngoài Kế toán duyệt chi hoàn vé.');

    // ------------------------------------------------------------------
    // CA 5: Kế toán TỪ CHỐI (bắt buộc nhập lý do) -> Vé giữ nguyên hiệu lực Paid
    // ------------------------------------------------------------------
    await assert.rejects(
      () => resolvers.Mutation.processTicketRefundRequest(
        null,
        { requestId: req5.id, action: 'REJECT', adminNote: '' },
        { user: accountant }
      ),
      /lý do phản hồi/i
    );

    const rejectedReq = await resolvers.Mutation.processTicketRefundRequest(
      null,
      {
        requestId: req5.id,
        action: 'REJECT',
        adminNote: 'Số tài khoản nhận tiền không khớp tên chủ tài khoản'
      },
      { user: accountant }
    );
    assert.strictEqual(rejectedReq.status, 'Rejected');
    const order5AfterReject = await Order.findById(order5Days._id);
    assert.strictEqual(order5AfterReject.status, 'Paid');
    assert.strictEqual(order5AfterReject.refundStatus, 'REJECTED');
    const seatB1AfterReject = await Seat.findById(seatB1._id);
    assert.strictEqual(seatB1AfterReject.status, 'booked');
    console.log('[PASS] CA 5: Kế toán từ chối yêu cầu sai STK -> giữ nguyên vé Paid và ghế booked.');

    // ------------------------------------------------------------------
    // CA 6: Kế toán XÁC NHẬN ĐÃ CHUYỂN KHOẢN HOÀN TIỀN -> Nhả ghế, phục hồi kho vé, ghi âm Sổ cái
    // ------------------------------------------------------------------
    const req10Final = await resolvers.Mutation.requestTicketRefund(
      null,
      {
        orderId: String(order10Days._id),
        bankName: 'TPBank',
        bankAccount: '0338889999',
        accountHolder: 'NGUYEN VAN KHAN GIA',
        reason: 'Xác nhận hoàn 2 ghế VIP A1, A2'
      },
      { user: member }
    );

    const processedReq = await resolvers.Mutation.processTicketRefundRequest(
      null,
      {
        requestId: req10Final.id,
        action: 'APPROVE',
        bankReference: 'FT26357999888',
        adminNote: 'Đã chuyển khoản hoàn 100% qua TPBank'
      },
      { user: accountant }
    );
    assert.strictEqual(processedReq.status, 'Processed');
    assert.strictEqual(processedReq.bankReference, 'FT26357999888');

    // Chống duyệt trùng lần 2 (Idempotency)
    await assert.rejects(
      () => resolvers.Mutation.processTicketRefundRequest(
        null,
        {
          requestId: req10Final.id,
          action: 'APPROVE',
          bankReference: 'FT_DUPLICATE'
        },
        { user: accountant }
      ),
      /đã được xử lý|không tồn tại/i
    );

    // Kiểm tra Order đã sang Cancelled + REFUNDED
    const refundedOrder = await Order.findById(order10Days._id);
    assert.strictEqual(refundedOrder.status, 'Cancelled');
    assert.strictEqual(refundedOrder.refundStatus, 'REFUNDED');
    assert.strictEqual(refundedOrder.refundAmount, 1000000);
    assert.strictEqual(refundedOrder.refundBankReference, 'FT26357999888');

    // Kiểm tra cả 2 ghế A1 & A2 đã được nhả về 'available' và kho vé tăng từ 48 lên 50
    const freedSeats = await Seat.find({ _id: { $in: [seatA1._id, seatA2._id] } });
    assert.strictEqual(freedSeats.length, 2);
    freedSeats.forEach((s) => {
      assert.strictEqual(s.status, 'available');
      assert.strictEqual(s.heldBy, null);
    });
    const updatedTier10 = await TicketTier.findById(tier10._id);
    assert.strictEqual(updatedTier10.availableQuantity, 50);

    // Kiểm tra Sổ cái bất biến (LedgerEntry & TicketLedger) + Transaction + AuditLog
    const ledgerEntry = await LedgerEntry.findOne({ orderId: order10Days._id, loai: 'HOAN_VE' });
    assert.ok(ledgerEntry, 'Phải ghi bút toán âm vào LedgerEntry (loai: HOAN_VE)');
    assert.strictEqual(ledgerEntry.soTien, -1000000);

    const ticketLedger = await TicketLedger.findOne({ orderId: order10Days._id, entryType: 'TICKET_REFUND' });
    assert.ok(ticketLedger, 'Phải ghi bút toán âm vào TicketLedger (TICKET_REFUND)');
    assert.strictEqual(ticketLedger.amount, -1000000);

    const refundTx = await Transaction.findOne({ orderId: order10Days._id, status: 'REFUNDED' });
    assert.ok(refundTx, 'Phải ghi nhận bản ghi Transaction REFUNDED');

    const audit = await AuditLog.findOne({ action: 'ACCOUNTANT_CONFIRM_TICKET_REFUND', entityId: String(req10Final.id) });
    assert.ok(audit, 'Phải có nhật ký kiểm toán ACCOUNTANT_CONFIRM_TICKET_REFUND');

    // Kiểm tra vé đã hoàn tiền bị chặn vĩnh viễn tại cổng QR check-in
    const checkinAfterRefund = await resolvers.Mutation.verifyTicketCheckin(
      null,
      { ticketId: 'LUMINA_TEST_10DAYS_QR' }
    );
    assert.strictEqual(checkinAfterRefund.success, false);
    assert.match(checkinAfterRefund.message, /hoàn tiền và hủy hiệu lực/i);

    console.log('[PASS] CA 6: Kế toán duyệt chi hoàn tiền -> nhả ghế, hồi kho vé, ghi âm LedgerEntry & TicketLedger, vô hiệu QR vĩnh viễn.');

    // ------------------------------------------------------------------
    // CA 7: XỬ LÝ HOÀN VÉ HÀNG LOẠT THEO LÔ SỐ LƯỢNG LỚN & TIỀN LỚN (>= 20 TRIỆU VND)
    // ------------------------------------------------------------------
    const batchReqIds = [];
    const batchSeatIds = [];
    for (let i = 1; i <= 3; i += 1) {
      const s = await Seat.create({
        eventId: event10Days._id,
        zoneId: zone10._id,
        row: 'C',
        number: i,
        label: `C${i}`,
        status: 'booked',
        heldBy: member._id
      });
      batchSeatIds.push(s._id);
      const ord = await Order.create({
        memberId: member._id,
        eventId: event10Days._id,
        ticketTierId: tier10._id,
        seatIds: [s._id],
        quantity: 1,
        totalAmount: 8000000, // 8 triệu / đơn -> 3 đơn = 24 triệu (>= ngưỡng lô lớn 20 triệu)
        status: 'Paid',
        qrCode: `LUMINA_BATCH_QR_${i}`
      });
      const r = await resolvers.Mutation.requestTicketRefund(
        null,
        {
          orderId: String(ord._id),
          bankName: 'Vietcombank',
          bankAccount: `001100223344${i}`,
          accountHolder: `KHACH HANG LO ${i}`,
          reason: 'Hoàn vé theo lô giá trị lớn'
        },
        { user: member }
      );
      batchReqIds.push(r.id);
    }

    // Chặn vai trò khác ngoài Kế toán chạy lệnh chi lô
    await assert.rejects(
      () => resolvers.Mutation.batchProcessTicketRefundRequests(
        null,
        {
          requestIds: batchReqIds,
          action: 'APPROVE',
          batchBankReference: 'UNC-FAKE'
        },
        { user: salesUser }
      ),
      /Kế toán/i
    );

    // Chặn duyệt lô không nhập Mã lô Ủy nhiệm chi
    await assert.rejects(
      () => resolvers.Mutation.batchProcessTicketRefundRequests(
        null,
        {
          requestIds: batchReqIds,
          action: 'APPROVE',
          batchBankReference: ''
        },
        { user: accountant }
      ),
      /Ủy nhiệm chi|Mã giao dịch/i
    );

    const batchRes = await resolvers.Mutation.batchProcessTicketRefundRequests(
      null,
      {
        requestIds: batchReqIds,
        action: 'APPROVE',
        batchBankReference: 'UNC-LO-20261223-01',
        adminNote: 'Chi hoàn lô 3 đơn lớn qua Ủy nhiệm chi Vietcombank'
      },
      { user: accountant }
    );
    assert.strictEqual(batchRes.processedCount, 3);
    assert.strictEqual(batchRes.skippedCount, 0);
    assert.strictEqual(batchRes.totalAmount, 24000000);
    assert.strictEqual(batchRes.isHighValueBatch, true);

    const freedBatchSeats = await Seat.find({ _id: { $in: batchSeatIds } });
    freedBatchSeats.forEach((s) => assert.strictEqual(s.status, 'available'));

    const batchLedgers = await LedgerEntry.find({ thamChieu: /^UNC-LO-20261223-01-/ }).sort({ thamChieu: 1 });
    assert.strictEqual(batchLedgers.length, 3);
    assert.strictEqual(batchLedgers[0].thamChieu, 'UNC-LO-20261223-01-001');
    assert.strictEqual(batchLedgers[2].thamChieu, 'UNC-LO-20261223-01-003');

    const batchAudit = await AuditLog.findOne({ action: 'ACCOUNTANT_BATCH_CONFIRM_TICKET_REFUND', entityId: 'UNC-LO-20261223-01' });
    assert.ok(batchAudit, 'Phải lưu nhật ký kiểm toán lô ACCOUNTANT_BATCH_CONFIRM_TICKET_REFUND');

    console.log('[PASS] CA 7: Xử lý hoàn vé hàng loạt theo lô số lượng lớn & tiền lớn (24.000.000 ₫), tách mã tham chiếu -001..-003, nhả ghế & ghi AuditLog lô.');
    console.log('=== TẤT CẢ 7/7 CA KIỂM THỬ HOÀN VÉ ĐỀU THÀNH CÔNG ===');
  } finally {
    await mongoose.disconnect();
    await mongod.stop();
  }
}

run().catch((err) => {
  console.error('KIỂM THỬ HOÀN VÉ THẤT BẠI:', err);
  process.exit(1);
});
