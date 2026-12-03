const mongoose = require('mongoose');
const RFQ = require('../models/RFQ');
const RFQQuotation = require('../models/RFQQuotation');
const SupplierProfile = require('../models/SupplierProfile');
const VendorContract = require('../models/VendorContract');
const Event = require('../models/Event');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const RFQClarification = require('../models/RFQClarification');
const SupplierNotification = require('../models/SupplierNotification');

/**
 * Helper: Record audit log entry
 */
async function recordLog({ actor, action, entity, entityId, oldValue, newValue, reason, eventId, ipAddress = '127.0.0.1' }) {
  try {
    const log = new AuditLog({
      actorId: actor?._id || actor?.id,
      userId: actor?._id || actor?.id,
      userName: actor?.fullname || actor?.username || 'Hệ thống',
      userRole: actor?.role || 'SUPPLIER',
      action,
      entity,
      entityType: entity,
      entityId: String(entityId || ''),
      oldValue: oldValue || null,
      newValue: newValue || null,
      reason: reason || 'Ghi nhận thao tác nhà cung cấp',
      eventId: eventId || null,
      ipAddress: ipAddress || '127.0.0.1',
      at: new Date()
    });
    await log.save();
    return log;
  } catch (err) {
    console.warn('⚠️ Lỗi ghi AuditLog nhà cung cấp:', err.message);
  }
}

/**
 * 1. KPI & DASHBOARD NHÀ CUNG CẤP
 * Quy tắc nhất quán 100%: Tổng RFQ = Chờ nộp + Đã gửi + Trúng + Không trúng + Quá hạn
 */
async function getSupplierDashboardData({ supplierId, actor }) {
  const targetSupplierId = (actor?.role === 'SUPPLIER') 
    ? (actor._id || actor.id) 
    : (supplierId || actor?._id || actor?.id);

  if (!targetSupplierId) {
    throw new Error('Không xác định được danh tính nhà cung cấp.');
  }

  // Lấy toàn bộ RFQQuotation gửi cho nhà cung cấp này
  const quotations = await RFQQuotation.find({ supplierId: targetSupplierId }).lean();

  if (quotations.length === 0) {
    // Trường hợp chưa có RFQ nào: Tất cả số liệu trả về 0, không mock
    const userDoc = await User.findById(targetSupplierId).lean();
    let profile = await SupplierProfile.findOne({ userId: targetSupplierId }).lean();
    if (!profile && userDoc) {
      const newP = new SupplierProfile({
        userId: targetSupplierId,
        companyName: userDoc.fullname || 'Nhà Cung Cấp Đối Tác',
        serviceCategories: ['AV', 'STAGE', 'LIGHTING'],
        email: userDoc.email || '',
        phone: userDoc.phone || ''
      });
      await newP.save();
      profile = newP.toObject();
    }

    return {
      totalRFQs: 0,
      pendingRFQs: 0,
      submittedRFQs: 0,
      selectedRFQs: 0,
      rejectedRFQs: 0,
      expiredRFQs: 0,
      hasRatingData: false,
      reliabilityScore: null,
      avgRating: null,
      responseRate: null,
      timelinessRate: null,
      qualityRate: null,
      formulaExplanation: 'Điểm uy tín = (40% × Tỷ lệ phản hồi đúng hạn) + (30% × Tỷ lệ giao đúng hẹn) + (30% × Chất lượng nghiệm thu thực tế). Thang điểm 100.',
      todoList: [],
      profile: profile ? {
        id: String(profile._id),
        userId: String(profile.userId),
        companyName: profile.companyName,
        serviceCategories: profile.serviceCategories || [],
        taxCode: profile.taxCode || '',
        phone: profile.phone || '',
        email: profile.email || '',
        address: profile.address || '',
        contactPerson: profile.contactPerson || '',
        licenseNumber: profile.licenseNumber || '',
        legalRepresentative: profile.legalRepresentative || '',
        legalPosition: profile.legalPosition || 'Đại diện pháp luật',
        bankAccount: profile.bankAccount || null,
        pendingBankChange: profile.pendingBankChange || null,
        pendingLegalChange: profile.pendingLegalChange || null,
        status: profile.status || 'ACTIVE'
      } : null
    };
  }

  // Load RFQs và Events tương ứng
  const rfqIds = quotations.map(q => q.rfqId).filter(Boolean);
  const rfqs = await RFQ.find({ _id: { $in: rfqIds } }).lean();
  const rfqMap = new Map(rfqs.map(r => [String(r._id), r]));

  const eventIds = rfqs.map(r => r.eventId).filter(Boolean);
  const events = await Event.find({ _id: { $in: eventIds } }).lean();
  const eventMap = new Map(events.map(e => [String(e._id), e]));

  const now = new Date();
  let pendingRFQs = 0;
  let submittedRFQs = 0;
  let selectedRFQs = 0;
  let rejectedRFQs = 0;
  let expiredRFQs = 0;
  const todoList = [];

  quotations.forEach(q => {
    const rfq = rfqMap.get(String(q.rfqId));
    const deadline = rfq?.deadline ? new Date(rfq.deadline) : null;
    const isPastDeadline = deadline ? (deadline < now) : false;

    if (q.status === 'SELECTED') {
      selectedRFQs++;
    } else if (q.status === 'REJECTED') {
      rejectedRFQs++;
    } else if (q.status === 'SUBMITTED') {
      submittedRFQs++;
    } else if (q.status === 'EXPIRED' || (q.status === 'SENT' && isPastDeadline)) {
      expiredRFQs++;
    } else if (q.status === 'SENT') {
      pendingRFQs++;
      // Thêm vào danh sách Việc cần làm
      const ev = rfq ? eventMap.get(String(rfq.eventId)) : null;
      let remainingText = 'Đã hết hạn';
      let isExpired = true;

      if (deadline && deadline > now) {
        isExpired = false;
        const diffMs = deadline - now;
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffHours / 24);
        const remHours = diffHours % 24;
        if (diffDays > 0) {
          remainingText = `Còn ${diffDays} ngày ${remHours} giờ`;
        } else {
          const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
          remainingText = `Còn ${remHours} giờ ${diffMins} phút`;
        }
      }

      todoList.push({
        id: String(q._id),
        quotationId: String(q._id),
        rfqId: rfq ? String(rfq._id) : '',
        eventTitle: ev?.title || 'Sự kiện âm nhạc',
        eventDate: ev?.date ? new Date(ev.date).toLocaleDateString('vi-VN') : 'Sắp diễn ra',
        serviceCategory: rfq?.serviceCategory || 'AV',
        title: rfq?.title || 'Yêu cầu báo giá',
        deadline: deadline ? deadline.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '',
        deadlineDate: deadline ? deadline.toISOString() : '',
        remainingTimeText: remainingText,
        isExpired,
        status: isExpired ? 'EXPIRED' : 'PENDING_QUOTE'
      });
    }
  });

  const totalRFQs = quotations.length;
  // Sắp xếp todoList: hạn chót gần nhất lên đầu
  todoList.sort((a, b) => new Date(a.deadlineDate || 0) - new Date(b.deadlineDate || 0));

  // Tính điểm uy tín từ dữ liệu thực tế
  let profile = await SupplierProfile.findOne({ userId: targetSupplierId }).lean();
  if (!profile) {
    const userDoc = await User.findById(targetSupplierId).lean();
    const newP = new SupplierProfile({
      userId: targetSupplierId,
      companyName: userDoc?.fullname || 'Nhà Cung Cấp Đối Tác',
      serviceCategories: ['AV', 'STAGE', 'LIGHTING'],
      email: userDoc?.email || '',
      phone: userDoc?.phone || ''
    });
    await newP.save();
    profile = newP.toObject();
  }

  // Thu thập điểm đánh giá từ quotation và vendor contracts
  const contracts = await VendorContract.find({ vendorId: targetSupplierId }).lean();
  const ratedQuotes = quotations.filter(q => (q.qualityRating != null || q.timelinessRating != null));
  const ratedContracts = contracts.filter(c => (c.qualityRating != null || c.deliveryRating != null));

  const hasRatingData = (ratedQuotes.length > 0 || ratedContracts.length > 0);
  let avgRating = null;
  let reliabilityScore = null;
  let responseRate = null;
  let timelinessRate = null;
  let qualityRate = null;

  if (totalRFQs > 0) {
    const respondedCount = submittedRFQs + selectedRFQs + rejectedRFQs;
    responseRate = parseFloat(((respondedCount / totalRFQs) * 100).toFixed(1));
  }

  if (hasRatingData) {
    let totalQ = 0, totalT = 0, countQ = 0, countT = 0;
    ratedQuotes.forEach(q => {
      if (q.qualityRating != null) { totalQ += q.qualityRating; countQ++; }
      if (q.timelinessRating != null) { totalT += q.timelinessRating; countT++; }
    });
    ratedContracts.forEach(c => {
      if (c.qualityRating != null) { totalQ += c.qualityRating; countQ++; }
      if (c.deliveryRating != null) { totalT += c.deliveryRating; countT++; }
    });

    const avgQ = countQ > 0 ? (totalQ / countQ) : 5;
    const avgT = countT > 0 ? (totalT / countT) : 5;
    avgRating = parseFloat(((avgQ + avgT) / 2).toFixed(1));
    timelinessRate = parseFloat(((avgT / 5) * 100).toFixed(1));
    qualityRate = parseFloat(((avgQ / 5) * 100).toFixed(1));

    const respComponent = (responseRate !== null) ? responseRate : 100;
    reliabilityScore = Math.round(0.4 * respComponent + 0.3 * timelinessRate + 0.3 * qualityRate);
  }

  return {
    totalRFQs,
    pendingRFQs,
    submittedRFQs,
    selectedRFQs,
    rejectedRFQs,
    expiredRFQs,
    hasRatingData,
    reliabilityScore,
    avgRating,
    responseRate,
    timelinessRate,
    qualityRate,
    formulaExplanation: 'Điểm uy tín = (40% × Tỷ lệ phản hồi đúng hạn) + (30% × Tỷ lệ giao đúng hẹn) + (30% × Kết quả nghiệm thu thực tế). Thang điểm 100.',
    todoList,
    profile: profile ? {
      id: String(profile._id),
      userId: String(profile.userId),
      companyName: profile.companyName,
      serviceCategories: profile.serviceCategories || [],
      taxCode: profile.taxCode || '',
      phone: profile.phone || '',
      email: profile.email || '',
      address: profile.address || '',
      contactPerson: profile.contactPerson || '',
      licenseNumber: profile.licenseNumber || '',
      legalRepresentative: profile.legalRepresentative || '',
      legalPosition: profile.legalPosition || 'Đại diện pháp luật',
      bankAccount: profile.bankAccount || null,
      pendingBankChange: profile.pendingBankChange || null,
      pendingLegalChange: profile.pendingLegalChange || null,
      status: profile.status || 'ACTIVE'
    } : null
  };
}

/**
 * 2. LẤY DANH SÁCH RFQ BẢO MẬT THEO NHÀ CUNG CẤP
 * Bảo mật: Chỉ thấy RFQ gửi cho chính mình, KHÔNG rò rỉ ngân sách nội bộ (referenceBudget), KHÔNG thấy báo giá khác
 */
async function getSupplierRFQsSecure({ supplierId, filterStatus, actor }) {
  const targetSupplierId = (actor?.role === 'SUPPLIER') 
    ? (actor._id || actor.id) 
    : (supplierId || actor?._id || actor?.id);

  if (!targetSupplierId) return [];

  // Kiểm tra phân quyền: Nếu là NCC, không được tra cứu supplierId của người khác
  if (actor?.role === 'SUPPLIER' && supplierId && String(supplierId) !== String(actor._id || actor.id)) {
    throw new Error('Từ chối truy cập: Nhà cung cấp chỉ được xem RFQ và báo giá của chính mình.');
  }

  const quotations = await RFQQuotation.find({ supplierId: targetSupplierId }).sort({ createdAt: -1 }).lean();
  if (quotations.length === 0) return [];

  const rfqIds = quotations.map(q => q.rfqId).filter(Boolean);
  const rfqs = await RFQ.find({ _id: { $in: rfqIds } }).lean();
  const rfqMap = new Map(rfqs.map(r => [String(r._id), r]));

  const eventIds = rfqs.map(r => r.eventId).filter(Boolean);
  const events = await Event.find({ _id: { $in: eventIds } }).lean();
  const eventMap = new Map(events.map(e => [String(e._id), e]));

  const now = new Date();
  const results = [];

  for (const q of quotations) {
    const rfq = rfqMap.get(String(q.rfqId));
    if (!rfq) continue;

    const ev = eventMap.get(String(rfq.eventId));
    const deadline = rfq.deadline ? new Date(rfq.deadline) : null;
    const isPastDeadline = deadline ? (deadline < now) : false;

    let computedStatus = q.status;
    let statusLabel = 'Chờ nộp báo giá';

    if (q.status === 'SELECTED') {
      computedStatus = 'SELECTED';
      statusLabel = 'Trúng thầu';
    } else if (q.status === 'REJECTED') {
      computedStatus = 'REJECTED';
      statusLabel = 'Không trúng thầu';
    } else if (q.status === 'SUBMITTED') {
      computedStatus = 'SUBMITTED';
      statusLabel = 'Đang được xem xét'; // Chuẩn hóa thuật ngữ, không dùng "Bảng so sánh"
    } else if (q.status === 'EXPIRED' || (q.status === 'SENT' && isPastDeadline)) {
      computedStatus = 'EXPIRED';
      statusLabel = 'Đã quá hạn';
    } else if (q.status === 'SENT') {
      computedStatus = 'SENT';
      statusLabel = 'Chờ nộp báo giá';
    }

    // Lọc theo filterStatus nếu có
    if (filterStatus && filterStatus !== 'ALL') {
      if (filterStatus === 'PENDING' && computedStatus !== 'SENT') continue;
      if (filterStatus === 'SUBMITTED' && computedStatus !== 'SUBMITTED') continue;
      if (filterStatus === 'SELECTED' && computedStatus !== 'SELECTED') continue;
      if (filterStatus === 'REJECTED' && computedStatus !== 'REJECTED') continue;
      if (filterStatus === 'EXPIRED' && computedStatus !== 'EXPIRED') continue;
    }

    results.push({
      id: String(q._id),
      quotationId: String(q._id),
      rfqId: {
        id: String(rfq._id),
        title: rfq.title,
        description: rfq.description || '',
        serviceCategory: rfq.serviceCategory,
        quantity: rfq.quantity || 1,
        requiredDate: rfq.requiredDate ? new Date(rfq.requiredDate).toISOString() : null,
        deadline: deadline ? deadline.toISOString() : null,
        status: rfq.status,
        expectedQuality: rfq.expectedQuality || '',
        expectedPackaging: rfq.expectedPackaging || '',
        expectedDeliveryCondition: rfq.expectedDeliveryCondition || '',
        // BẢO MẬT: Ẩn ngân sách tham khảo nội bộ đối với nhà cung cấp
        referenceBudget: null,
        eventId: ev ? {
          id: String(ev._id),
          title: ev.title,
          date: ev.date ? new Date(ev.date).toISOString() : null,
          location: ev.location || 'TP. Hồ Chí Minh'
        } : null
      },
      status: computedStatus,
      statusLabel,
      isExpired: computedStatus === 'EXPIRED',
      isLocked: computedStatus === 'EXPIRED' || computedStatus === 'SELECTED' || computedStatus === 'REJECTED',
      totalAmount: q.totalAmount || 0,
      grandTotal: q.grandTotal || (q.totalAmount || 0),
      depositPercent: q.depositPercent || 30,
      paymentTerms: q.paymentTerms || '',
      deliveryDays: q.deliveryDays || 2,
      deliveryNote: q.deliveryNote || '',
      notes: q.notes || '',
      submittedAt: q.submittedAt ? new Date(q.submittedAt).toISOString() : null,
      qualityRating: q.qualityRating || null,
      timelinessRating: q.timelinessRating || null,
      reviewNote: q.reviewNote || '',
      lineItems: q.lineItems || []
    });
  }

  return results;
}

/**
 * 3. NỘP HOẶC CHỈNH SỬA BÁO GIÁ (BẢO MẬT & KIỂM TRA HẠN CHÓT)
 */
async function submitQuotationSecure({ quotationId, lineItems, totalAmount, depositPercent, paymentTerms, deliveryDays, deliveryNote, notes, actor, ipAddress }) {
  const quotation = await RFQQuotation.findById(quotationId);
  if (!quotation) throw new Error('Báo giá không tồn tại.');

  // Kiểm tra quyền sở hữu
  if (actor?.role === 'SUPPLIER' && String(quotation.supplierId) !== String(actor._id || actor.id)) {
    throw new Error('Từ chối truy cập: Bạn không có quyền nộp hoặc chỉnh sửa báo giá của nhà cung cấp khác.');
  }

  const rfq = await RFQ.findById(quotation.rfqId);
  if (!rfq) throw new Error('Yêu cầu báo giá (RFQ) không tồn tại.');

  // Kiểm tra hạn chót nộp báo giá
  const now = new Date();
  if (rfq.deadline && new Date(rfq.deadline) < now) {
    quotation.status = 'EXPIRED';
    await quotation.save();
    throw new Error(`Đã quá hạn chót nộp báo giá (${new Date(rfq.deadline).toLocaleString('vi-VN')}). Hệ thống đã khóa nộp hoặc chỉnh sửa báo giá.`);
  }

  const oldAmount = quotation.totalAmount;
  const isFirstSubmission = !quotation.submittedAt;

  // Cập nhật thông tin báo giá
  quotation.lineItems = (lineItems || []).map(li => ({
    itemName: li.itemName || 'Hạng mục thiết bị / dịch vụ',
    quantity: Number(li.quantity) || 1,
    unitPrice: Number(li.unitPrice) || 0,
    subtotal: (Number(li.quantity) || 1) * (Number(li.unitPrice) || 0)
  }));

  const calculatedTotal = quotation.lineItems.reduce((sum, item) => sum + (item.subtotal || 0), 0);
  quotation.totalAmount = calculatedTotal > 0 ? calculatedTotal : (Number(totalAmount) || 0);
  quotation.depositPercent = Number(depositPercent) || 30;
  quotation.paymentTerms = paymentTerms || '30% tạm ứng sau khi ký HĐ, 70% tất toán sau sự kiện';
  quotation.deliveryDays = Number(deliveryDays) || 2;
  quotation.deliveryNote = deliveryNote || '';
  quotation.notes = notes || '';
  quotation.status = 'SUBMITTED';
  quotation.submittedAt = now;

  await quotation.save();

  // Cập nhật hồ sơ nhà cung cấp
  if (isFirstSubmission) {
    await SupplierProfile.findOneAndUpdate(
      { userId: quotation.supplierId },
      { $inc: { totalRFQsResponded: 1 } }
    );
  }

  // Ghi nhật ký AuditLog bắt buộc
  await recordLog({
    actor,
    action: isFirstSubmission ? 'SUBMIT_QUOTATION' : 'UPDATE_QUOTATION',
    entity: 'RFQQuotation',
    entityId: quotation._id,
    oldValue: { status: quotation.status, totalAmount: oldAmount },
    newValue: { status: 'SUBMITTED', totalAmount: quotation.totalAmount, depositPercent: quotation.depositPercent, lineItems: quotation.lineItems },
    reason: isFirstSubmission ? 'Nhà cung cấp nộp báo giá ban đầu' : 'Nhà cung cấp cập nhật báo giá trước hạn chót',
    eventId: rfq.eventId,
    ipAddress
  });

  return quotation;
}

/**
 * 4. KÝ SỐ HỢP ĐỒNG (KHÓA CỨNG HỢP ĐỒNG, GHI NHẬT KÝ IP & THỜI ĐIỂM)
 */
async function signSupplierContract({ contractId, signerName, signerPosition, pinCode, actor, ipAddress }) {
  let contract = await VendorContract.findById(contractId);
  if (!contract) {
    // Tìm theo rfqId hoặc quotationId nếu contractId truyền dạng này
    contract = await VendorContract.findOne({
      $or: [{ _id: contractId }, { rfqId: contractId }, { quotationId: contractId }]
    });
  }

  if (!contract) throw new Error('Không tìm thấy hợp đồng tương ứng.');

  // Kiểm tra quyền
  if (actor?.role === 'SUPPLIER' && String(contract.vendorId) !== String(actor._id || actor.id)) {
    throw new Error('Từ chối truy cập: Bạn không có quyền ký hợp đồng này.');
  }

  if (contract.isLocked && contract.signedBySupplier) {
    throw new Error('Hợp đồng này đã được ký số và khóa trước đó. Không thể ký lại.');
  }

  const now = new Date();
  const certCode = `CERT-LUMINA-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

  contract.isLocked = true;
  contract.signedBySupplier = true;
  contract.signedAt = now;
  contract.signerName = signerName || actor?.fullname || 'Đại diện nhà cung cấp';
  contract.signerPosition = signerPosition || 'Đại diện theo pháp luật';
  contract.signerIp = ipAddress || '127.0.0.1';
  contract.signatureCertificate = certCode;
  contract.status = 'ACTIVE';
  contract.orderStage = 'ORDERED';

  await contract.save();

  // Ghi nhật ký AuditLog
  await recordLog({
    actor,
    action: 'DIGITAL_SIGN_CONTRACT',
    entity: 'VendorContract',
    entityId: contract._id,
    oldValue: { isLocked: false, signedBySupplier: false },
    newValue: { isLocked: true, signedBySupplier: true, signedAt: now, signerName: contract.signerName, signerIp: contract.signerIp, certCode },
    reason: `Nhà cung cấp ký số hợp đồng điện tử thành công (Chứng chỉ số ${certCode})`,
    eventId: contract.eventId,
    ipAddress
  });

  return contract;
}

/**
 * 5. THEO DÕI ĐƠN HÀNG: CẬP NHẬT TIẾN ĐỘ BÀN GIAO HIỆN TRƯỜNG
 */
async function updateSupplierDeliveryProgress({ contractId, orderStage, deliveryNotes, actor, ipAddress }) {
  const contract = await VendorContract.findById(contractId);
  if (!contract) throw new Error('Không tìm thấy hợp đồng / đơn hàng.');

  if (actor?.role === 'SUPPLIER' && String(contract.vendorId) !== String(actor._id || actor.id)) {
    throw new Error('Từ chối truy cập: Bạn không có quyền cập nhật đơn hàng này.');
  }

  const oldStage = contract.orderStage;
  contract.orderStage = orderStage || 'IN_DELIVERY';
  contract.deliveryNotes = deliveryNotes || '';
  contract.actualDeliveryAt = new Date();
  if (orderStage === 'DELIVERED') {
    contract.deliveryStatus = 'DELIVERED';
  } else if (orderStage === 'IN_DELIVERY') {
    contract.deliveryStatus = 'IN_PROGRESS';
  }

  await contract.save();

  await recordLog({
    actor,
    action: 'UPDATE_DELIVERY_PROGRESS',
    entity: 'VendorContract',
    entityId: contract._id,
    oldValue: { orderStage: oldStage },
    newValue: { orderStage: contract.orderStage, deliveryNotes: contract.deliveryNotes },
    reason: `Nhà cung cấp cập nhật tiến độ bàn giao: ${deliveryNotes || orderStage}`,
    eventId: contract.eventId,
    ipAddress
  });

  return contract;
}

/**
 * 6. XÁC NHẬN NGHIỆM THU HIỆN TRƯỜNG (DÀNH CHO NHÂN VIÊN TỔ CHỨC)
 */
async function confirmGoodsReceiptByOrganizer({ contractId, passed, notes, qualityRating, timelinessRating, actor, ipAddress }) {
  const contract = await VendorContract.findById(contractId);
  if (!contract) throw new Error('Không tìm thấy đơn hàng / hợp đồng.');

  const grNumber = `GR-${Date.now().toString(36).toUpperCase()}`;
  contract.goodsReceiptNumber = grNumber;
  contract.goodsReceiptPassed = !!passed;
  contract.goodsReceiptNotes = notes || (passed ? 'Nghiệm thu đạt chuẩn kỹ thuật hiện trường' : 'Nghiệm thu chưa đạt');
  contract.goodsReceiptInspectedBy = actor?._id || actor?.id;
  contract.goodsReceiptAt = new Date();
  contract.deliveryStatus = passed ? 'VERIFIED' : 'REJECTED';
  contract.orderStage = passed ? 'INSPECTED' : 'DELIVERED';

  if (qualityRating) contract.qualityRating = Number(qualityRating);
  if (timelinessRating) contract.deliveryRating = Number(timelinessRating);
  if (notes) contract.reviewNote = notes;

  await contract.save();

  // Đồng bộ đánh giá sang RFQQuotation nếu có
  if (contract.quotationId) {
    await RFQQuotation.findByIdAndUpdate(contract.quotationId, {
      qualityRating: Number(qualityRating) || 5,
      timelinessRating: Number(timelinessRating) || 5,
      reviewNote: notes || ''
    });
  }

  await recordLog({
    actor,
    action: 'CONFIRM_GOODS_RECEIPT',
    entity: 'VendorContract',
    entityId: contract._id,
    oldValue: { goodsReceiptPassed: false },
    newValue: { goodsReceiptPassed: passed, goodsReceiptNumber: grNumber, qualityRating, timelinessRating },
    reason: `Nhân viên tổ chức xác nhận nghiệm thu: ${contract.goodsReceiptNotes}`,
    eventId: contract.eventId,
    ipAddress
  });

  return contract;
}

/**
 * 7. GỬI HÓA ĐƠN ĐIỆN TỬ & ĐỐI CHIẾU 3 BÊN (3-WAY MATCHING)
 */
async function submitSupplierInvoice({ contractId, invoiceNumber, invoiceDate, invoicePreTax, invoiceVat, invoiceTotal, invoiceLegalName, invoiceUrl, actor, ipAddress }) {
  const contract = await VendorContract.findById(contractId);
  if (!contract) throw new Error('Không tìm thấy hợp đồng / đơn hàng.');

  if (actor?.role === 'SUPPLIER' && String(contract.vendorId) !== String(actor._id || actor.id)) {
    throw new Error('Từ chối truy cập: Bạn không có quyền gửi hóa đơn cho đơn hàng này.');
  }

  const preTax = Number(invoicePreTax) || 0;
  const vat = Number(invoiceVat) || 0;
  const total = Number(invoiceTotal) || (preTax + vat);

  // Đối chiếu 3 bên (3-Way Matching):
  // 1. So khớp giá trị hóa đơn với giá trị hợp đồng/PO
  // 2. So khớp biên bản nghiệm thu đã đạt chưa
  const amountDiff = Math.abs((contract.amount || 0) - total);
  const isAmountMatched = amountDiff <= 1000; // Sai số dưới 1.000 VNĐ
  const isInspectionPassed = (contract.goodsReceiptPassed === true) || (contract.orderStage === 'INSPECTED');

  let matchingResult = 'MATCHED';
  if (!isAmountMatched || !isInspectionPassed) {
    matchingResult = 'DISCREPANCY';
  }

  contract.invoiceNumber = invoiceNumber || `INV-${Date.now()}`;
  contract.invoiceDate = invoiceDate ? new Date(invoiceDate) : new Date();
  contract.invoicePreTax = preTax;
  contract.invoiceVat = vat;
  contract.invoiceTotal = total;
  contract.invoiceLegalName = invoiceLegalName || contract.vendorName;
  contract.invoiceUrl = invoiceUrl || '';
  contract.invoiceMatching3Way = matchingResult;
  contract.invoiceSubmittedAt = new Date();
  contract.orderStage = 'INVOICED';

  await contract.save();

  await recordLog({
    actor,
    action: 'SUBMIT_VENDOR_INVOICE',
    entity: 'VendorContract',
    entityId: contract._id,
    oldValue: null,
    newValue: { invoiceNumber: contract.invoiceNumber, invoiceTotal: total, matching3Way: matchingResult },
    reason: `Nhà cung cấp gửi hóa đơn điện tử. Kết quả đối chiếu 3 bên: ${matchingResult}`,
    eventId: contract.eventId,
    ipAddress
  });

  return contract;
}

/**
 * 8. QUẢN LÝ TÀI KHOẢN NGÂN HÀNG & PHÊ DUYỆT ĐỔI TÀI KHOẢN (2 NGƯỜI)
 */
async function requestSupplierBankChange({ supplierId, newBankData, reason, documentUrl, actor, ipAddress }) {
  const targetSupplierId = (actor?.role === 'SUPPLIER') ? (actor._id || actor.id) : supplierId;
  let profile = await SupplierProfile.findOne({ userId: targetSupplierId });
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhà cung cấp.');

  if (!reason || !String(reason).trim()) {
    throw new Error('Bắt buộc phải ghi rõ lý do yêu cầu thay đổi tài khoản ngân hàng.');
  }

  const parsed = typeof newBankData === 'string' ? JSON.parse(newBankData) : newBankData;

  profile.pendingBankChange = {
    bankName: parsed.bankName || '',
    accountNumber: parsed.accountNumber || '',
    accountHolderName: (parsed.accountHolderName || '').toUpperCase(),
    branch: parsed.branch || '',
    reason: String(reason).trim(),
    documentUrl: documentUrl || '',
    requestedBy: actor?._id || actor?.id,
    requestedAt: new Date(),
    status: 'PENDING_CONFIRMATION',
    rejectionReason: ''
  };

  await profile.save();

  await recordLog({
    actor,
    action: 'REQUEST_CHANGE_BANK_ACCOUNT',
    entity: 'SupplierProfile',
    entityId: profile._id,
    oldValue: profile.bankAccount,
    newValue: profile.pendingBankChange,
    reason: `Yêu cầu đổi tài khoản ngân hàng: ${reason}`,
    ipAddress
  });

  return profile;
}

async function confirmSupplierBankChangeByAccountant({ supplierProfileId, isApproved, reason, actor, ipAddress }) {
  const profile = await SupplierProfile.findById(supplierProfileId);
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhà cung cấp.');

  const pending = profile.pendingBankChange;
  if (!pending || pending.status !== 'PENDING_CONFIRMATION') {
    throw new Error('Không có yêu cầu đổi số tài khoản ngân hàng nào đang chờ xác nhận.');
  }

  // Nguyên tắc phân lập trách nhiệm: Người đề xuất không được tự duyệt
  if (pending.requestedBy && String(pending.requestedBy) === String(actor?._id || actor?.id)) {
    throw new Error('Quy tắc phân lập trách nhiệm: Người đề xuất không được tự xác nhận yêu cầu của chính mình. Kế toán độc lập phải thực hiện.');
  }

  if (isApproved) {
    const oldBank = { ...profile.bankAccount };
    profile.bankAccount = {
      bankName: pending.bankName,
      accountNumber: pending.accountNumber,
      accountHolderName: pending.accountHolderName,
      branch: pending.branch
    };
    profile.pendingBankChange.status = 'CONFIRMED';
    profile.pendingBankChange.confirmedBy = actor?._id || actor?.id;
    profile.pendingBankChange.confirmedAt = new Date();
    await profile.save();

    await recordLog({
      actor,
      action: 'CONFIRM_CHANGE_BANK_ACCOUNT',
      entity: 'SupplierProfile',
      entityId: profile._id,
      oldValue: oldBank,
      newValue: profile.bankAccount,
      reason: `Kế toán xác nhận tài khoản ngân hàng mới hợp lệ: ${reason || 'Đạt chuẩn chứng từ'}`,
      ipAddress
    });
  } else {
    profile.pendingBankChange.status = 'REJECTED';
    profile.pendingBankChange.rejectionReason = reason || 'Kế toán từ chối do chứng từ chưa hợp lệ';
    await profile.save();

    await recordLog({
      actor,
      action: 'REJECT_CHANGE_BANK_ACCOUNT',
      entity: 'SupplierProfile',
      entityId: profile._id,
      oldValue: pending,
      newValue: null,
      reason: `Kế toán từ chối đổi tài khoản: ${reason}`,
      ipAddress
    });
  }

  return profile;
}

/**
 * 9. SỬA HỒ SƠ PHÁP LÝ (MST / TÊN PHÁP NHÂN QUA DUYỆT)
 */
async function requestSupplierLegalChange({ supplierId, taxCode, companyName, reason, documentUrl, actor, ipAddress }) {
  const targetSupplierId = (actor?.role === 'SUPPLIER') ? (actor._id || actor.id) : supplierId;
  let profile = await SupplierProfile.findOne({ userId: targetSupplierId });
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhà cung cấp.');

  profile.pendingLegalChange = {
    taxCode: taxCode || profile.taxCode,
    companyName: companyName || profile.companyName,
    reason: reason || 'Thay đổi giấy phép đăng ký kinh doanh',
    documentUrl: documentUrl || '',
    status: 'PENDING',
    requestedAt: new Date(),
    rejectionReason: ''
  };

  await profile.save();

  await recordLog({
    actor,
    action: 'REQUEST_CHANGE_LEGAL_INFO',
    entity: 'SupplierProfile',
    entityId: profile._id,
    oldValue: { taxCode: profile.taxCode, companyName: profile.companyName },
    newValue: profile.pendingLegalChange,
    reason: `Yêu cầu đổi thông tin pháp nhân/MST: ${reason}`,
    ipAddress
  });

  return profile;
}

async function confirmSupplierLegalChangeByAdmin({ supplierProfileId, isApproved, reason, actor, ipAddress }) {
  const profile = await SupplierProfile.findById(supplierProfileId);
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhà cung cấp.');

  const pending = profile.pendingLegalChange;
  if (!pending || pending.status !== 'PENDING') {
    throw new Error('Không có yêu cầu đổi thông tin pháp nhân nào đang chờ duyệt.');
  }

  if (isApproved) {
    const oldLegal = { taxCode: profile.taxCode, companyName: profile.companyName };
    profile.taxCode = pending.taxCode;
    profile.companyName = pending.companyName;
    profile.pendingLegalChange.status = 'APPROVED';
    profile.pendingLegalChange.reviewedBy = actor?._id || actor?.id;
    profile.pendingLegalChange.reviewedAt = new Date();
    await profile.save();

    await recordLog({
      actor,
      action: 'APPROVE_CHANGE_LEGAL_INFO',
      entity: 'SupplierProfile',
      entityId: profile._id,
      oldValue: oldLegal,
      newValue: { taxCode: profile.taxCode, companyName: profile.companyName },
      reason: `Quản lý duyệt thay đổi thông tin pháp lý: ${reason || 'Hợp lệ'}`,
      ipAddress
    });
  } else {
    profile.pendingLegalChange.status = 'REJECTED';
    profile.pendingLegalChange.rejectionReason = reason || 'Thông tin pháp lý chưa trùng khớp';
    await profile.save();

    await recordLog({
      actor,
      action: 'REJECT_CHANGE_LEGAL_INFO',
      entity: 'SupplierProfile',
      entityId: profile._id,
      oldValue: pending,
      newValue: null,
      reason: `Quản lý từ chối đổi thông tin pháp lý: ${reason}`,
      ipAddress
    });
  }

  return profile;
}

/**
 * 10. HỎI ĐÁP LÀM RÕ RFQ (ẨN DANH NGƯỜI HỎI, CÔNG KHAI KHI ẢNH HƯỞNG BÁO GIÁ)
 */
async function askRFQClarification({ rfqId, question, actor }) {
  if (!question || !String(question).trim()) throw new Error('Vui lòng nhập nội dung câu hỏi.');

  const clarification = new RFQClarification({
    rfqId,
    supplierId: actor?._id || actor?.id,
    question: String(question).trim(),
    isAnonymous: true,
    askedAt: new Date(),
    isPublicToInvited: true
  });

  await clarification.save();
  return clarification;
}

async function answerRFQClarification({ clarificationId, answer, affectsQuotation, actor }) {
  const clarification = await RFQClarification.findById(clarificationId);
  if (!clarification) throw new Error('Câu hỏi không tồn tại.');

  clarification.answer = answer;
  clarification.answeredBy = actor?._id || actor?.id;
  clarification.answeredByName = actor?.fullname || 'Ban Điều Phối Sự Kiện';
  clarification.answeredAt = new Date();
  clarification.affectsQuotation = !!affectsQuotation;
  clarification.isPublicToInvited = true;

  await clarification.save();
  return clarification;
}

async function getRFQClarifications({ rfqId }) {
  const list = await RFQClarification.find({ rfqId }).sort({ createdAt: -1 }).lean();
  return list.map(item => ({
    id: String(item._id),
    rfqId: String(item.rfqId),
    question: item.question,
    askerName: 'Nhà cung cấp ẩn danh', // Luôn ẩn danh người hỏi theo yêu cầu 10
    askedAt: item.askedAt ? new Date(item.askedAt).toISOString() : null,
    answer: item.answer || '',
    answeredByName: item.answeredByName || '',
    answeredAt: item.answeredAt ? new Date(item.answeredAt).toISOString() : null,
    affectsQuotation: item.affectsQuotation || false
  }));
}

/**
 * 11. TRUNG TÂM THÔNG BÁO NHÀ CUNG CẤP
 */
async function getSupplierNotifications({ supplierId, actor }) {
  const targetSupplierId = (actor?.role === 'SUPPLIER') ? (actor._id || actor.id) : supplierId;
  const list = await SupplierNotification.find({ supplierId: targetSupplierId }).sort({ createdAt: -1 }).limit(30).lean();
  return list.map(n => ({
    id: String(n._id),
    title: n.title,
    message: n.message,
    type: n.type,
    isRead: n.isRead || false,
    createdAt: n.createdAt ? new Date(n.createdAt).toISOString() : null
  }));
}

async function markSupplierNotificationRead({ notificationId, actor }) {
  await SupplierNotification.findByIdAndUpdate(notificationId, { isRead: true });
  return true;
}

module.exports = {
  getSupplierDashboardData,
  getSupplierRFQsSecure,
  submitQuotationSecure,
  signSupplierContract,
  updateSupplierDeliveryProgress,
  confirmGoodsReceiptByOrganizer,
  submitSupplierInvoice,
  requestSupplierBankChange,
  confirmSupplierBankChangeByAccountant,
  requestSupplierLegalChange,
  confirmSupplierLegalChangeByAdmin,
  askRFQClarification,
  answerRFQClarification,
  getRFQClarifications,
  getSupplierNotifications,
  markSupplierNotificationRead,
  recordLog
};
