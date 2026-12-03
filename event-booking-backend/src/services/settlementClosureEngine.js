/**
 * settlementClosureEngine.js
 * Động cơ Hậu kỳ, Nghiệm thu, Đối soát, Báo cáo lãi lỗ theo mô hình A/B/C và Đóng sự kiện (Read-only)
 * Nguồn sự thật: Tài liệu "Kế hoạch triển khai Lumina EMS cho AI lập trình" (Mục 5.6, 8, 9, 10, 11)
 */

const mongoose = require('mongoose');
const Event = require('../models/Event');
const EventSettlement = require('../models/EventSettlement');
const TicketLedger = require('../models/TicketLedger');
const { ROLES, enforceRole, recordAuditLog } = require('../middleware/authGuard');
const { transitionEventStatus, EVENT_STATUS } = require('./eventLifecycleEngine');

/**
 * 1. Bàn giao mặt bằng & tài sản (Mục 9.2: Nhân viên tổ chức xác nhận đã dọn dẹp và trả địa điểm, có ảnh)
 */
async function recordHandoverReport({ eventId, notes = '', photos = [], user }) {
  enforceRole(user, [ROLES.EMPLOYEE, ROLES.MANAGER, ROLES.BIZADMIN], 'lập biên bản bàn giao mặt bằng và tài sản');

  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện!');
  if (event.isClosedReadOnly) {
    throw new Error('SỰ KIỆN ĐÃ ĐÓNG (CLOSED): Toàn bộ dữ liệu sự kiện đã chuyển sang chế độ Chỉ xem (Read-only).');
  }

  event.handoverReport = {
    status: 'COMPLETED',
    notes,
    photos: Array.isArray(photos) ? photos : [],
    completedAt: new Date(),
    completedBy: user?._id || user?.id
  };

  if (!event.postEvent) event.postEvent = {};
  event.postEvent.materialsReturned = true;

  await event.save();

  await recordAuditLog({
    actor: user,
    action: 'RECORD_HANDOVER_REPORT',
    entity: 'EVENT',
    entityId: eventId.toString(),
    newValue: { status: 'COMPLETED', notes, photosCount: photos.length },
    reason: notes || 'Hoàn tất bàn giao mặt bằng và hoàn trả tài sản'
  });

  return event;
}

/**
 * 2. Nghiệm thu nhà cung cấp (Mục 9.2: Nội bộ đánh dấu từng nhà cung cấp Đạt/Chưa đạt, chỉ Đạt mới đi tiếp thanh toán)
 */
async function recordSupplierAcceptance({
  eventId,
  supplierId,
  supplierName,
  category = 'Âm thanh - Ánh sáng',
  isPassed = true,
  rating = 10,
  notes = '',
  user
}) {
  enforceRole(user, [ROLES.EMPLOYEE, ROLES.ACCOUNTANT, ROLES.MANAGER, ROLES.BIZADMIN], 'nghiệm thu nhà cung cấp');

  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện!');
  if (event.isClosedReadOnly) {
    throw new Error('SỰ KIỆN ĐÃ ĐÓNG (CLOSED): Toàn bộ dữ liệu sự kiện đã chuyển sang chế độ Chỉ xem (Read-only).');
  }

  if (!event.supplierAcceptances) event.supplierAcceptances = [];

  const existingIndex = event.supplierAcceptances.findIndex(
    s => (supplierId && s.supplierId && s.supplierId.toString() === supplierId.toString()) || s.supplierName === supplierName
  );

  const acceptanceItem = {
    supplierId: supplierId || null,
    supplierName,
    category,
    status: isPassed ? 'PASSED' : 'FAILED',
    rating: Number(rating) || 10,
    notes,
    evaluatedBy: user?._id || user?.id,
    evaluatedAt: new Date()
  };

  if (existingIndex >= 0) {
    event.supplierAcceptances[existingIndex] = acceptanceItem;
  } else {
    event.supplierAcceptances.push(acceptanceItem);
  }

  if (!event.postEvent) event.postEvent = {};
  const allPassed = event.supplierAcceptances.length > 0 && event.supplierAcceptances.every(s => s.status === 'PASSED');
  if (allPassed) {
    event.postEvent.supplierAcceptanceDone = true;
  }

  await event.save();

  await recordAuditLog({
    actor: user,
    action: 'RECORD_SUPPLIER_ACCEPTANCE',
    entity: 'EVENT',
    entityId: eventId.toString(),
    newValue: acceptanceItem,
    reason: `Nghiệm thu NCC ${supplierName}: ${isPassed ? 'ĐẠT' : 'CHƯA ĐẠT'} - ${notes}`
  });

  return event;
}

/**
 * 3. Báo cáo lãi lỗ theo mô hình A/B/C (Mục 5.6, Mục 8 & Bước 10):
 *    - Mô hình A: Khách tự bán, Lumina thu phí dịch vụ/hợp đồng, lãi gộp = Phí DV - Chi phí thực tế - Thuế
 *    - Mô hình B: Lumina bán hộ, thu hoa hồng trên vé bán được, đối soát chi trả tiền ròng cho khách
 *    - Mô hình C: Lumina tự sản xuất, hưởng toàn bộ doanh thu vé, tự chịu chi phí và lãi lỗ
 */
async function generateSettlementReport({ eventId, user, customData = {} }) {
  enforceRole(user, [ROLES.ACCOUNTANT, ROLES.MANAGER, ROLES.BIZADMIN], 'lập báo cáo quyết toán và lãi lỗ');

  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện!');

  // Lấy mô hình bán vé đã chốt
  const salesModel = customData.salesModel || event.ticketModel || event.salesModelSelected || 'A';

  // 1. Tổng hợp doanh thu vé thực tế từ Sổ cái vé (TicketLedger)
  const purchases = await TicketLedger.aggregate([
    { $match: { eventId: new mongoose.Types.ObjectId(eventId), entryType: { $in: ['TICKET_SALE', 'PURCHASE'] } } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]);
  const refunds = await TicketLedger.aggregate([
    { $match: { eventId: new mongoose.Types.ObjectId(eventId), entryType: { $in: ['TICKET_REFUND', 'REFUND'] } } },
    { $group: { _id: null, total: { $sum: { $abs: '$amount' } } } }
  ]);

  const grossTicketRevenue = (purchases[0]?.total || 0) + (customData.grossTicketRevenue || 0);
  const refundDeductions = (refunds[0]?.total || 0) + (customData.refundDeductions || 0);
  const netTicketRevenue = Math.max(0, grossTicketRevenue - refundDeductions);

  // 2. Chi phí thực tế: Tự động tổng hợp chi phí nhân sự từ giờ công thực tế (BangCong) và hóa đơn NCC
  let actualLaborCostFromBangCong = 0;
  try {
    const BangCong = mongoose.models.BangCong || require('../models/BangCong');
    const bangCongList = await BangCong.find({ suKien: new mongoose.Types.ObjectId(eventId) });
    for (const bangCong of bangCongList) {
      if (Array.isArray(bangCong.danhSachChiTiet) && bangCong.danhSachChiTiet.length > 0) {
        const detailSum = bangCong.danhSachChiTiet.reduce((sum, d) => sum + (Number(d.thanhTien) || 0), 0);
        actualLaborCostFromBangCong += detailSum > 0 ? detailSum : Number(bangCong.tongTienCong || 0);
      } else {
        actualLaborCostFromBangCong += Number(bangCong.tongTienCong || 0);
      }
    }
  } catch (err) {
    console.warn('Lỗi tự động lấy chi phí nhân sự từ BangCong:', err.message);
  }

  let actualVendorPayments = 0;
  try {
    const { PurchaseOrder } = require('../models/ProcurementChain');
    const pos = await PurchaseOrder.find({
      eventId: new mongoose.Types.ObjectId(eventId),
      status: { $in: ['CONFIRMED', 'APPROVED'] }
    });
    actualVendorPayments = pos.reduce((sum, po) => sum + (Number(po.totalAmount) || 0), 0);
  } catch (err) {
    console.warn('Lỗi tự động lấy chi phí hóa đơn NCC:', err.message);
  }

  const totalVendorPayments = Number(customData.totalVendorPayments || customData.vendorPayments || actualVendorPayments);
  const totalStaffCosts = Number(customData.totalStaffCosts || customData.staffCosts || actualLaborCostFromBangCong);
  const otherExpenses = Number(customData.otherExpenses || 0);
  const totalActualCost = totalVendorPayments + totalStaffCosts + otherExpenses;

  // 3. Tính toán theo mô hình
  let contractRevenue = 0;
  let luminaRevenue = 0;
  let clientRevenue = 0;
  let platformCommission = 0;
  let commissionRate = 0;
  let netPayableToPartner = 0;
  let advancedCostsForPartner = 0;
  let taxAmount = 0;
  let grossProfit = 0;
  let netProfit = 0;
  let grossMargin = 0;

  if (salesModel === 'A') {
    // ── MÔ HÌNH A: KHÁCH TỰ BÁN ──
    // Khách thu tiền vé trực tiếp vào TK của khách
    clientRevenue = netTicketRevenue;
    // Lumina thu phí dịch vụ / giá trị hợp đồng
    contractRevenue = Number(customData.contractRevenue || event.depositAmount || 0);
    luminaRevenue = contractRevenue;
    taxAmount = Math.round(luminaRevenue * 0.1); // Thuế GTGT dịch vụ 10%
    grossProfit = luminaRevenue - totalActualCost;
    netProfit = grossProfit - taxAmount;
    grossMargin = luminaRevenue > 0 ? Number(((grossProfit / luminaRevenue) * 100).toFixed(2)) : 0;
  } else if (salesModel === 'B') {
    // ── MÔ HÌNH B: LUMINA BÁN HỘ (CONSIGNMENT) ──
    // Lumina bán và thu vào tài khoản thu hộ riêng
    commissionRate = Number(customData.commissionRate || 10); // Mặc định 10%
    platformCommission = Math.round(netTicketRevenue * (commissionRate / 100));
    contractRevenue = Number(customData.contractRevenue || 0);
    luminaRevenue = platformCommission + contractRevenue;
    // Chi phí sự kiện do Lumina tạm ứng hộ khách
    advancedCostsForPartner = totalActualCost;
    // Số tiền ròng trả cho khách = Doanh thu vé - Hoa hồng - Chi phí tạm ứng
    netPayableToPartner = Math.max(0, netTicketRevenue - platformCommission - advancedCostsForPartner);
    taxAmount = Math.round(luminaRevenue * 0.1); // Thuế GTGT 10% trên hoa hồng và phí dịch vụ
    grossProfit = luminaRevenue; // Do chi phí sản xuất đã trừ vào tiền chi trả khách
    netProfit = grossProfit - taxAmount;
    grossMargin = luminaRevenue > 0 ? Number(((grossProfit / luminaRevenue) * 100).toFixed(2)) : 0;
  } else if (salesModel === 'C') {
    // ── MÔ HÌNH C: LUMINA TỰ SẢN XUẤT ──
    // Lumina thu toàn bộ doanh thu vé + tài trợ, tự chịu lãi lỗ
    const sponsorship = Number(customData.sponsorship || 0);
    luminaRevenue = netTicketRevenue + sponsorship;
    taxAmount = Math.round(luminaRevenue * 0.1); // Thuế GTGT vé
    grossProfit = luminaRevenue - totalActualCost;
    netProfit = grossProfit - taxAmount;
    grossMargin = luminaRevenue > 0 ? Number(((grossProfit / luminaRevenue) * 100).toFixed(2)) : 0;
  }

  // 4. Lưu vào bảng quyết toán EventSettlement
  let settlement = await EventSettlement.findOne({ eventId });
  if (!settlement) {
    settlement = new EventSettlement({ eventId });
  }

  settlement.salesModel = salesModel;
  settlement.grossTicketRevenue = grossTicketRevenue;
  settlement.refundDeductions = refundDeductions;
  settlement.luminaRevenue = luminaRevenue;
  settlement.clientRevenue = clientRevenue;
  settlement.contractRevenue = contractRevenue;
  settlement.totalVendorPayments = totalVendorPayments;
  settlement.totalStaffCosts = totalStaffCosts;
  settlement.otherExpenses = otherExpenses;
  settlement.totalActualCost = totalActualCost;
  settlement.platformCommission = platformCommission;
  settlement.commissionRate = commissionRate;
  settlement.advancedCostsForPartner = advancedCostsForPartner;
  settlement.netPayableToPartner = netPayableToPartner;
  settlement.taxAmount = taxAmount;
  settlement.grossProfit = grossProfit;
  settlement.netProfit = netProfit;
  settlement.grossMargin = grossMargin;
  // BƯỚC 14: Kế toán lập báo cáo quyết toán tài chính P&L, trình Quản lý duyệt
  settlement.status = 'PENDING_APPROVAL';
  settlement.preparedBy = user?._id || user?.id;
  settlement.approvedBy = null;
  settlement.approvedAt = null;
  settlement.notes = customData.notes || `Quyết toán lãi lỗ P&L hoàn tất theo mô hình ${salesModel}, đang chờ Quản lý phê duyệt`;

  await settlement.save();

  // Đánh dấu cờ costReportFinalized trong Event nếu sự kiện chưa đóng
  if (!event.isClosedReadOnly) {
    if (!event.postEvent) event.postEvent = {};
    event.postEvent.costReportFinalized = true;
    event.settlementPreparedAt = new Date();
    await event.save();
  }

  // Chuyển trạng thái sự kiện sang BƯỚC 14 (SETTLEMENT_PENDING_APPROVAL)
  try {
    await transitionEventStatus(eventId, EVENT_STATUS.SETTLEMENT_PENDING_APPROVAL, {
      user,
      reason: `Kế toán lập xong báo cáo tài chính P&L (Doanh thu: ${luminaRevenue.toLocaleString('vi-VN')} đ, Chi phí: ${totalActualCost.toLocaleString('vi-VN')} đ, Lợi nhuận: ${netProfit.toLocaleString('vi-VN')} đ), chuyển Quản lý duyệt`
    });
  } catch (transErr) {
    console.warn('[generateSettlementReport] transitionEventStatus error:', transErr.message);
  }

  await recordAuditLog({
    actor: user,
    action: 'PREPARE_EVENT_SETTLEMENT',
    entity: 'EVENT_SETTLEMENT',
    entityId: settlement._id.toString(),
    newValue: {
      salesModel,
      luminaRevenue,
      totalActualCost,
      grossProfit,
      netProfit,
      status: 'PENDING_APPROVAL'
    },
    reason: `Kế toán hoàn tất lập báo cáo quyết toán lãi lỗ sự kiện mô hình ${salesModel}, gửi Quản lý phê duyệt`
  });

  return settlement;
}

/**
 * 3b. Quản lý phê duyệt quyết toán (BƯỚC 15)
 * Quy tắc cứng: Người lập quyết toán không được tự duyệt cái mình tạo!
 */
async function approveSettlementReport({ eventId, user, reason }) {
  const { enforceNotCreator } = require('../middleware/authGuard');
  enforceRole(user, [ROLES.MANAGER, ROLES.BIZADMIN, ROLES.ADMIN], 'phê duyệt báo cáo quyết toán tài chính P&L');

  const settlement = await EventSettlement.findOne({ eventId });
  if (!settlement) throw new Error('Không tìm thấy bảng quyết toán P&L của sự kiện.');

  // Người lập quyết toán không được tự duyệt
  if (settlement.preparedBy) {
    enforceNotCreator(user, settlement.preparedBy, 'báo cáo quyết toán tài chính P&L');
  }

  settlement.status = 'APPROVED';
  settlement.approvedBy = user?._id || user?.id;
  settlement.approvedAt = new Date();
  settlement.approvalNotes = reason || 'Quản lý phê duyệt báo cáo quyết toán P&L';
  await settlement.save();

  const event = await Event.findById(eventId);
  if (event) {
    event.settlementApprovedAt = new Date();
    event.settlementApprovedBy = user?._id || user?.id;
    await event.save();
  }

  // Chuyển trạng thái sự kiện sang BƯỚC 15 (SETTLEMENT_APPROVED)
  const approvedEvent = await transitionEventStatus(eventId, EVENT_STATUS.SETTLEMENT_APPROVED, {
    user,
    reason: reason || 'Quản lý phê duyệt chính thức báo cáo quyết toán P&L'
  });

  await recordAuditLog({
    actor: user,
    action: 'APPROVE_EVENT_SETTLEMENT',
    entity: 'EVENT_SETTLEMENT',
    entityId: settlement._id.toString(),
    newValue: { status: 'APPROVED', approvedBy: user?._id || user?.id },
    reason: reason || 'Quản lý phê duyệt quyết toán'
  });

  return approvedEvent;
}

/**
 * 3c. Xác nhận chi trả tiền vé ròng cho Đối tác (Mô hình B - S4)
 * Lumina chuyển tiền vé ròng cho Đối tác, ghi Sổ cái vé chỉ thêm (append-only)
 */
async function confirmPartnerTicketPayout({ eventId, user, paymentRef, notes = '' }) {
  enforceRole(user, [ROLES.ACCOUNTANT, ROLES.MANAGER, ROLES.BIZADMIN], 'xác nhận chi trả doanh thu vé ròng cho Đối tác');

  const settlement = await EventSettlement.findOne({ eventId });
  if (!settlement) throw new Error('Không tìm thấy bản quyết toán tài chính P&L.');

  if (settlement.salesModel !== 'B') {
    throw new Error('Chức năng chi trả tiền vé ròng (Net Payout) chỉ áp dụng cho sự kiện Mô hình B (Lumina bán vé hộ).');
  }

  const netPayout = Number(settlement.netPayableToPartner || 0);
  if (netPayout <= 0) {
    throw new Error('Số tiền vé ròng chi trả cho đối tác bằng 0 ₫, không cần thực hiện lệnh chi trả.');
  }

  settlement.payoutConfirmed = true;
  settlement.payoutConfirmedAt = new Date();
  settlement.payoutRef = paymentRef || `PAYOUT-B2B-${Date.now()}`;
  settlement.payoutConfirmedBy = user?._id || user?.id;
  await settlement.save();

  const event = await Event.findById(eventId);
  if (event) {
    event.partnerPayoutConfirmed = true;
    event.partnerPayoutConfirmedAt = new Date();
    await event.save();
  }

  // Ghi Sổ cái vé chỉ thêm (Append-only) theo Mục 10 Quy tắc 11
  try {
    await TicketLedger.create({
      eventId: new mongoose.Types.ObjectId(eventId),
      entryType: 'PAYOUT_TO_PARTNER',
      amount: -netPayout,
      paymentMethod: 'BANK_TRANSFER',
      referenceCode: settlement.payoutRef,
      notes: notes || `Lumina EMS chi trả doanh thu vé ròng cho Đối tác sau khi trừ hoa hồng sàn 10% và chi phí tạm ứng (Tham chiếu: ${settlement.payoutRef})`,
      createdBy: user?._id || user?.id
    });
  } catch (ledErr) {
    console.warn('Lỗi ghi sổ cái vé chi trả đối tác:', ledErr.message);
  }

  await recordAuditLog({
    actor: user,
    action: 'CONFIRM_PARTNER_TICKET_PAYOUT',
    entity: 'EVENT_SETTLEMENT',
    entityId: settlement._id.toString(),
    newValue: { payoutConfirmed: true, netPayout, paymentRef: settlement.payoutRef },
    reason: `Kế toán xác nhận chuyển khoản chi trả tiền vé ròng ${netPayout.toLocaleString('vi-VN')} ₫ cho Đối tác (Mã GD: ${settlement.payoutRef})`
  });

  return settlement;
}

/**
 * 4. Kiểm tra đủ 4 điều kiện độc lập để Đóng sự kiện (S3 - Bước 23)
 * (1) Mọi ca công nhân sự đã chi trả
 * (2) Mọi nhà cung cấp đã tất toán
 * (3) Sổ cái vé cân bằng 100%
 * (4) Công nợ đối tác bằng 0
 */
async function validateEventClosureReadiness(eventId) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện!');

  const settlement = await EventSettlement.findOne({ eventId });
  const conditions = [];
  const errors = [];

  // ── ĐIỀU KIỆN 1: MỌI CA CÔNG ĐÃ CHI TRẢ ──
  let laborPassed = true;
  let unpaidLaborAmount = 0;
  let unpaidShiftCount = 0;
  try {
    const CaLam = mongoose.models.CaLam || require('../models/CaLam');
    const DeNghiChiTienCong = mongoose.models.DeNghiChiTienCong || require('../models/DeNghiChiTienCong');

    const completedShifts = await CaLam.find({ 
      suKien: new mongoose.Types.ObjectId(eventId), 
      trangThai: { $in: ['hoan_thanh', 'dang_lam'] } 
    });
    for (const shift of completedShifts) {
      if (!shift.daChiTienCong) {
        unpaidLaborAmount += Number(shift.thanhTien || (shift.donGia || 65000) * 4);
        unpaidShiftCount++;
      }
    }

    const pendingRequests = await DeNghiChiTienCong.find({ 
      suKien: new mongoose.Types.ObjectId(eventId), 
      trangThai: { $nin: ['DA_CHI'] } 
    });
    for (const req of pendingRequests) {
      unpaidLaborAmount += Number(req.tongTien || 0);
    }

    if (unpaidShiftCount > 0 || pendingRequests.length > 0) {
      laborPassed = false;
    }
  } catch (err) {
    console.warn('[validateEventClosure] Lỗi kiểm tra tiền công:', err.message);
  }

  conditions.push({
    code: 'LABOR_SETTLED',
    title: '1. Tiền công nhân sự hiện trường',
    passed: laborPassed,
    summary: laborPassed 
      ? 'Đã tất toán 100% tiền công cho toàn bộ nhân sự hiện trường'
      : `Còn ${unpaidShiftCount} ca trực/đề nghị chi chưa thanh toán (Nợ công: ${unpaidLaborAmount.toLocaleString('vi-VN')} ₫)`,
    unpaidAmount: unpaidLaborAmount,
    unsettledCount: unpaidShiftCount
  });
  if (!laborPassed) {
    errors.push(`• [Điều kiện 1] Tiền công nhân sự: Còn ${unpaidShiftCount} ca công chưa chi trả (Tổng số tiền nợ công: ${unpaidLaborAmount.toLocaleString('vi-VN')} ₫). Bắt buộc phải chi trả hết.`);
  }

  // ── ĐIỀU KIỆN 2: MỌI NHÀ CUNG CẤP ĐÃ TẤT TOÁN ──
  let vendorPassed = true;
  let unpaidVendorAmount = 0;
  let unsettledPOCount = 0;
  try {
    const { PurchaseOrder, PaymentRequest } = require('../models/ProcurementChain');
    const pos = await PurchaseOrder.find({
      eventId: new mongoose.Types.ObjectId(eventId),
      status: { $in: ['CONFIRMED', 'APPROVED'] }
    });

    for (const po of pos) {
      const payReqs = await PaymentRequest.find({ poId: po._id });
      const paidAmount = payReqs.filter(r => r.status === 'PAID').reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
      if (paidAmount < (Number(po.totalAmount) || 0) && po.status !== 'PAID_SETTLED') {
        const remaining = (Number(po.totalAmount) || 0) - paidAmount;
        if (remaining > 0) {
          unpaidVendorAmount += remaining;
          unsettledPOCount++;
        }
      }
    }

    if (unsettledPOCount > 0) {
      vendorPassed = false;
    }
  } catch (err) {
    console.warn('[validateEventClosure] Lỗi kiểm tra NCC:', err.message);
  }

  conditions.push({
    code: 'VENDOR_SETTLED',
    title: '2. Thanh toán nhà cung cấp',
    passed: vendorPassed,
    summary: vendorPassed
      ? 'Toàn bộ đơn đặt hàng nhà cung cấp (sân bãi, AV, thiết bị) đã được tất toán đủ'
      : `Còn ${unsettledPOCount} đơn hàng NCC chưa tất toán (Số tiền còn nợ: ${unpaidVendorAmount.toLocaleString('vi-VN')} ₫)`,
    unpaidAmount: unpaidVendorAmount,
    unsettledCount: unsettledPOCount
  });
  if (!vendorPassed) {
    errors.push(`• [Điều kiện 2] Nhà cung cấp: Còn ${unsettledPOCount} đơn NCC chưa thanh toán đủ (Số tiền còn nợ: ${unpaidVendorAmount.toLocaleString('vi-VN')} ₫). Bắt buộc phải tất toán.`);
  }

  // ── ĐIỀU KIỆN 3: SỔ CÁI VÉ CÂN BẰNG 100% ──
  let ticketPassed = true;
  let ticketDiff = 0;
  try {
    const TicketLedger = mongoose.models.TicketLedger || require('../models/TicketLedger');
    const Order = mongoose.models.Order || require('../models/Order');

    const purchases = await TicketLedger.aggregate([
      { $match: { eventId: new mongoose.Types.ObjectId(eventId), entryType: { $in: ['TICKET_SALE', 'PURCHASE'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const refunds = await TicketLedger.aggregate([
      { $match: { eventId: new mongoose.Types.ObjectId(eventId), entryType: { $in: ['TICKET_REFUND', 'REFUND'] } } },
      { $group: { _id: null, total: { $sum: { $abs: '$amount' } } } }
    ]);
    const ledgerNet = (purchases[0]?.total || 0) - (refunds[0]?.total || 0);

    const orders = await Order.aggregate([
      { $match: { eventId: new mongoose.Types.ObjectId(eventId), status: { $in: ['Paid', 'CheckedIn'] } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const orderTotal = orders[0]?.total || 0;

    ticketDiff = Math.abs(ledgerNet - orderTotal);
    // Nếu có đơn hàng thật nhưng sổ cái lệch
    if (ticketDiff > 0 && orderTotal > 0) {
      ticketPassed = false;
    }
  } catch (err) {
    console.warn('[validateEventClosure] Lỗi kiểm tra sổ cái vé:', err.message);
  }

  conditions.push({
    code: 'TICKET_LEDGER_BALANCED',
    title: '3. Sổ cái bán vé đối soát',
    passed: ticketPassed,
    summary: ticketPassed
      ? 'Sổ cái bán vé cân bằng 100% với đơn hàng thực tế (Chênh lệch: 0 ₫)'
      : `Sổ cái bán vé lệch đơn hàng thực tế ${ticketDiff.toLocaleString('vi-VN')} ₫. Cần rà soát lại giao dịch.`,
    unpaidAmount: ticketDiff,
    unsettledCount: ticketDiff > 0 ? 1 : 0
  });
  if (!ticketPassed) {
    errors.push(`• [Điều kiện 3] Sổ cái vé: Chưa cân bằng 100% (Lệch giữa Sổ cái vé và Đơn hàng thực tế: ${ticketDiff.toLocaleString('vi-VN')} ₫). Bắt buộc phải khớp 100%.`);
  }

  // ── ĐIỀU KIỆN 4: CÔNG NỢ ĐỐI TÁC BẰNG 0 ──
  let partnerPassed = true;
  let partnerDebt = 0;
  let partnerSummary = '';
  const salesModel = event.salesModelSelected || event.ticketModel || settlement?.salesModel || 'A';

  if (salesModel === 'A') {
    // Mô hình A: Đối tác tự bán vé -> Đối tác phải thanh toán đủ 100% giá trị hợp đồng dịch vụ cho Lumina
    const totalContract = event.budgetTotal || event.contractValue || settlement?.contractRevenue || 0;
    const depositAmount = event.depositAmount || 0;
    const isFullyPaid = event.status === 'FULLY_PAID' || event.status === 'SETTLEMENT_APPROVED' || event.finalPaymentConfirmed;
    partnerDebt = isFullyPaid ? 0 : Math.max(0, totalContract - depositAmount);
    partnerPassed = isFullyPaid || partnerDebt === 0;
    partnerSummary = partnerPassed
      ? 'Đối tác đã thanh toán đủ 100% hợp đồng dịch vụ tổ chức sự kiện (Dư nợ: 0 ₫)'
      : `Đối tác còn nợ hợp đồng dịch vụ: ${partnerDebt.toLocaleString('vi-VN')} ₫ (Chưa tất toán đợt cuối)`;
  } else if (salesModel === 'B') {
    // Mô hình B: Lumina bán hộ -> Lumina phải hoàn tất chi trả tiền vé ròng (Net Payout) cho đối tác
    const netPayout = Number(settlement?.netPayableToPartner || 0);
    const isPaidOut = settlement?.payoutConfirmed || event.partnerPayoutConfirmed || netPayout === 0;
    partnerDebt = isPaidOut ? 0 : netPayout;
    partnerPassed = Boolean(isPaidOut);
    partnerSummary = partnerPassed
      ? 'Đã hoàn tất lệnh chi trả doanh thu bán vé ròng cho Đối tác (Công nợ: 0 ₫)'
      : `Lumina chưa hoàn tất lệnh chi trả doanh thu vé ròng (${netPayout.toLocaleString('vi-VN')} ₫) cho Đối tác`;
  } else {
    // Mô hình C: Tự sản xuất -> Công nợ đối tác = 0
    partnerDebt = 0;
    partnerPassed = true;
    partnerSummary = 'Mô hình C (Lumina tự sản xuất & hưởng 100% doanh thu): Không áp dụng công nợ đối tác';
  }

  conditions.push({
    code: 'PARTNER_DEBT_ZERO',
    title: '4. Công nợ đối tác B2B',
    passed: partnerPassed,
    summary: partnerSummary,
    unpaidAmount: partnerDebt,
    unsettledCount: partnerDebt > 0 ? 1 : 0
  });
  if (!partnerPassed) {
    errors.push(`• [Điều kiện 4] Công nợ đối tác: ${partnerSummary}. Bắt buộc công nợ phải bằng 0 ₫.`);
  }

  const canClose = laborPassed && vendorPassed && ticketPassed && partnerPassed;

  return {
    canClose,
    conditions,
    errorSummary: errors.length > 0 ? errors.join('\n') : null
  };
}

/**
 * 5. Đóng sự kiện: Quản lý bấm Đóng, toàn bộ dữ liệu sự kiện chuyển Read-only (Mục 11 - Bước 10)
 * Bắt buộc kiểm tra đủ 4 điều kiện nghiệp vụ độc lập (S3)
 */
async function closeEvent({ eventId, user, reason }) {
  // Quy tắc 3: Quản lý là cấp duyệt duy nhất
  enforceRole(user, [ROLES.MANAGER, ROLES.BIZADMIN], 'đóng sự kiện');

  // S3: Kiểm tra đủ 4 điều kiện nghiệp vụ độc lập
  const readiness = await validateEventClosureReadiness(eventId);
  if (!readiness.canClose) {
    throw new Error(
      `CỔNG KIỂM SOÁT BƯỚC 23: Không thể đóng sự kiện! Chưa thỏa mãn đủ 4 điều kiện bắt buộc:\n\n${readiness.errorSummary}\n\nVui lòng hoàn tất toàn bộ các điều kiện tài chính và công nợ trên trước khi đóng sự kiện.`
    );
  }

  // Gọi động cơ chuyển trạng thái duy nhất transitionEventStatus
  const closedEvent = await transitionEventStatus(eventId, EVENT_STATUS.CLOSED, {
    user,
    reason: reason || 'Quản lý phê duyệt đóng sự kiện sau khi quyết toán xong và đủ 4 điều kiện tài chính'
  });

  return closedEvent;
}

module.exports = {
  recordHandoverReport,
  recordSupplierAcceptance,
  generateSettlementReport,
  approveSettlementReport,
  confirmPartnerTicketPayout,
  validateEventClosureReadiness,
  closeEvent
};
