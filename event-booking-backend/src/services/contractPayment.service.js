const crypto = require('crypto');
const Contract = require('../models/Contract');
const Event = require('../models/Event');
const EventProposal = require('../models/EventProposal');
const LedgerEntry = require('../models/LedgerEntry');
const AuditLog = require('../models/AuditLog');
const PaymentAuditLog = require('../models/PaymentAuditLog');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { EVENT_STATUS, transitionEventStatus } = require('./eventLifecycleEngine');

/**
 * Kiểm tra quyền cứng: Chỉ duy nhất vai trò Kế toán (ACCOUNTANT) được xác nhận đã nhận tiền đợt hợp đồng.
 */
function assertStrictlyAccountant(actor) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập tài khoản Kế toán để xác nhận thanh toán hợp đồng!');
  }
  const roleNorm = String(actor.role || '').trim().toLowerCase();
  if (roleNorm !== 'accountant') {
    throw new Error('Chỉ vai trò Kế toán mới được phép xác nhận đã nhận tiền thanh toán hợp đồng!');
  }
}

/**
 * Chuẩn hóa lịch thanh toán 3 đợt mặc định nếu bản ghi hợp đồng cũ trong CSDL chưa khởi tạo mảng paymentSchedule.
 */
function ensurePaymentScheduleOnContract(contract) {
  const total = Math.max(0, Math.round(Number(contract.totalAmount) || 0));
  if (Array.isArray(contract.paymentSchedule) && contract.paymentSchedule.length > 0) {
    return contract.paymentSchedule;
  }

  const baseDate = contract.createdAt ? new Date(contract.createdAt) : new Date();
  const addDays = (days) => new Date(baseDate.getTime() + days * 86400000);
  const d1 = Math.round(total * 0.3);
  const d2 = Math.round(total * 0.5);
  const d3 = Math.max(0, total - d1 - d2);

  contract.paymentSchedule = [
    {
      installment: 1,
      percentage: 30,
      amount: d1,
      description: 'Đợt 1: Tiền đặt cọc 30% giá trị hợp đồng',
      dueDate: addDays(3),
      status: contract.status === 'Deposited' || contract.status === 'Paid' || contract.status === 'Completed' ? 'PAID' : 'PENDING'
    },
    {
      installment: 2,
      percentage: 50,
      amount: d2,
      description: 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật',
      dueDate: addDays(14),
      status: contract.status === 'Paid' || contract.status === 'Completed' ? 'PAID' : 'PENDING'
    },
    {
      installment: 3,
      percentage: 20,
      amount: d3,
      description: 'Đợt 3: Thanh toán cuối 20% và quyết toán hợp đồng',
      dueDate: addDays(25),
      status: contract.status === 'Paid' || contract.status === 'Completed' ? 'PAID' : 'PENDING'
    }
  ];
  return contract.paymentSchedule;
}

function generateOfficialReceiptNo(installment = 1, now = new Date()) {
  const year = now.getFullYear();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const timeTail = String(now.getTime()).slice(-4);
  return `PT-${year}-D${installment}-${timeTail}${suffix}`;
}

/**
 * Kế toán xác nhận đã nhận tiền cho một đợt thanh toán hợp đồng (Đợt 1: Cọc, Đợt 2: Tạm ứng, Đợt 3: Thanh toán cuối):
 *   1. Kiểm tra chỉ vai trò Kế toán được phép thực hiện.
 *   2. Đảm bảo mỗi đợt chỉ được xác nhận đúng MỘT LẦN (chặn xác nhận trùng).
 *   3. Đổi trạng thái đợt sang "Đã thanh toán" (PAID), phát hành Phiếu thu chính thức.
 *   4. Ghi bút toán vào Sổ cái bất biến (LedgerEntry - Append-only).
 *   5. Cập nhật tổng tiền đã thanh toán và Công nợ còn lại trên Hợp đồng.
 *   6. Mở khóa các bước nghiệp vụ phụ thuộc (cổng đặt thuê NCC, giữ chỗ NCC, điều kiện mở bán vé, nghiệm thu & quyết toán P&L).
 *   7. Ghi nhật ký kiểm toán (AuditLog & PaymentAuditLog): ai xác nhận, lúc nào, số tiền bao nhiêu.
 */
async function confirmContractInstallmentPayment({
  contractId,
  eventId,
  installment = 1,
  amount,
  bankReference = '',
  note = '',
  actor
}) {
  // 1. Chỉ vai trò Kế toán
  assertStrictlyAccountant(actor);

  const actorId = actor._id || actor.id;
  const actorName = actor.fullname || actor.name || actor.username || 'Kế toán viên';
  const instNo = Number(installment) || 1;
  if (instNo < 1 || instNo > 10) {
    throw new Error('Số thứ tự đợt thanh toán không hợp lệ!');
  }

  // 2. Tra cứu Hợp đồng và Sự kiện liên kết
  let contract = null;
  if (contractId) {
    contract = await Contract.findById(contractId);
  }
  if (!contract && eventId) {
    contract = await Contract.findOne({ eventId });
  }

  let event = null;
  const resolvedEventId = eventId || contract?.eventId;
  if (resolvedEventId) {
    event = await Event.findById(resolvedEventId);
  }
  if (!contract && event && event.proposalId) {
    contract = await Contract.findOne({ proposalId: event.proposalId });
  }

  if (!contract && !event) {
    throw new Error('Không tìm thấy hồ sơ hợp đồng hoặc sự kiện tương ứng để xác nhận thanh toán!');
  }

  // Nếu sự kiện đã có nhưng chưa tạo bản ghi Contract trong DB, khởi tạo bản ghi Contract chuẩn từ Event để lưu lịch đợt bền vững
  if (!contract && event) {
    const baseTotal = Math.max(
      Number(event.contractValue) || 0,
      Number(event.budgetTotal) || 0,
      amount ? Math.round(Number(amount) / (instNo === 1 ? 0.3 : instNo === 2 ? 0.5 : 0.2)) : 0
    );
    contract = await Contract.create({
      memberId: event.clientId || event.organizerId || actorId,
      eventId: event._id,
      proposalId: event.proposalId || undefined,
      details: `Hợp đồng dịch vụ tổ chức sự kiện: ${event.title}`,
      totalAmount: baseTotal,
      remainingDebt: baseTotal,
      status: 'Approved'
    });
  }

  ensurePaymentScheduleOnContract(contract);

  const targetItem = contract.paymentSchedule.find(p => Number(p.installment) === instNo);
  if (!targetItem) {
    throw new Error(`Không tìm thấy Đợt ${instNo} trong lịch thanh toán của hợp đồng!`);
  }

  // 3. Chặn xác nhận trùng — Mỗi đợt chỉ xác nhận MỘT LẦN duy nhất
  const alreadyPaidOnSchedule = targetItem.status === 'PAID' || Boolean(targetItem.confirmedAt) || Boolean(targetItem.receiptNo);
  const alreadyPaidDepositOnEvent = instNo === 1 && Boolean(event?.depositConfirmed) && alreadyPaidOnSchedule;
  const alreadyPaidFinalOnEvent = instNo === 3 && Boolean(event?.finalPaymentConfirmed) && alreadyPaidOnSchedule;

  if (alreadyPaidOnSchedule || alreadyPaidDepositOnEvent || alreadyPaidFinalOnEvent) {
    await AuditLog.create({
      actorId,
      userName: actorName,
      userRole: 'ACCOUNTANT',
      action: 'CONFIRM_CONTRACT_INSTALLMENT_DUPLICATE_BLOCKED',
      entity: 'Contract',
      entityId: String(contract._id),
      newValue: {
        installment: instNo,
        previousConfirmedAt: targetItem.confirmedAt || targetItem.paidDate || null,
        previousReceiptNo: targetItem.receiptNo || null
      },
      reason: `Chặn xác nhận lặp Đợt ${instNo}: mỗi đợt chỉ được xác nhận một lần`
    });
    throw new Error(`Đợt ${instNo} của hợp đồng này đã được xác nhận thanh toán trước đó (Phiếu thu: ${targetItem.receiptNo || 'Đã cấp'}). Mỗi đợt chỉ được xác nhận một lần!`);
  }

  const confirmedAmount = Math.round(Number(amount != null ? amount : targetItem.amount) || 0);
  if (confirmedAmount <= 0) {
    throw new Error('Số tiền xác nhận thanh toán đợt hợp đồng phải lớn hơn 0!');
  }

  const confirmedAt = new Date();
  const receiptNo = generateOfficialReceiptNo(instNo, confirmedAt);
  const cleanTransferContent = targetItem.transferContent || `LUMINA ${String(contract._id).slice(-6).toUpperCase()} DOT${instNo}`;
  const cleanNote = String(note || `Kế toán xác nhận đã nhận tiền Đợt ${instNo} theo sao kê ngân hàng`).trim();

  // 4. Ghi bút toán vào Sổ cái bất biến (Append-only LedgerEntry)
  const partnerUserId = contract.memberId || event?.clientId || event?.organizerId || actorId;
  const ledgerEventId = event?._id || contract.eventId || contract._id;
  const ledgerEntry = await LedgerEntry.create({
    loai: 'THU_HOP_DONG_B2B',
    eventId: ledgerEventId,
    partnerId: partnerUserId,
    contractId: contract._id,
    installment: instNo,
    receiptNo,
    soTien: confirmedAmount,
    thamChieu: bankReference || receiptNo,
    trangThaiDoiSoat: 'DA_DOI_SOAT',
    doiSoatBoi: actorId,
    doiSoatLuc: confirmedAt,
    ghiChu: `[Phiếu thu ${receiptNo}] ${targetItem.description || `Thanh toán Đợt ${instNo}`} — Xác nhận bởi Kế toán ${actorName}. ${cleanNote}`,
    taoLuc: confirmedAt
  });

  // 5. Đổi đợt sang "Đã thanh toán" (PAID), gắn Phiếu thu & tính lại Công nợ còn lại
  targetItem.status = 'PAID';
  targetItem.paidAmount = confirmedAmount;
  targetItem.paidDate = confirmedAt;
  targetItem.receiptNo = receiptNo;
  targetItem.ledgerEntryId = String(ledgerEntry._id);
  targetItem.bankReference = bankReference || '';
  targetItem.transferContent = cleanTransferContent;
  targetItem.confirmedBy = actorId;
  targetItem.confirmedByName = actorName;
  targetItem.confirmedAt = confirmedAt;

  const totalPaid = contract.paymentSchedule
    .filter(p => p.status === 'PAID')
    .reduce((sum, p) => sum + (Number(p.paidAmount || p.amount) || 0), 0);

  const contractTotal = Math.max(Number(contract.totalAmount) || 0, totalPaid);
  const remainingDebt = Math.max(0, contractTotal - totalPaid);
  const allInstallmentsPaid = contract.paymentSchedule.every(p => p.status === 'PAID') || remainingDebt === 0;

  contract.totalAmount = contractTotal;
  contract.totalPaid = totalPaid;
  contract.remainingDebt = remainingDebt;
  contract.isFullyPaid = allInstallmentsPaid;
  if (allInstallmentsPaid) {
    contract.status = 'Paid';
  } else if (instNo === 1 || contract.paymentSchedule.some(p => Number(p.installment) === 1 && p.status === 'PAID')) {
    contract.status = 'Deposited';
  }
  await contract.save();

  // 6. Mở các bước nghiệp vụ phụ thuộc theo từng đợt thanh toán
  const unlockedSteps = [];
  if (event) {
    if (instNo === 1) {
      event.depositConfirmed = true;
      event.depositAmount = confirmedAmount;
      event.depositConfirmedAt = confirmedAt;
      event.depositConfirmedBy = actorId;
      await event.save();

      unlockedSteps.push(
        'Mở cổng đặt mua hàng & ký thuê Nhà cung cấp (PO / Rental Order)',
        'Khóa giữ lịch chính thức trên danh mục Nhà cung cấp',
        'Đạt điều kiện tài chính mở bán vé sự kiện (DEPOSIT_CONFIRMED)',
        'Mở khóa lập kế hoạch chi tiết & triển khai sự kiện'
      );

      try {
        if (event.lifecycleStatus === 'CONTRACT_SIGNED' || event.status === 'CONTRACT_SIGNED') {
          event.lifecycleStatus = EVENT_STATUS.AWAITING_DEPOSIT;
          event.status = EVENT_STATUS.AWAITING_DEPOSIT;
          await event.save();
        }
        event = await transitionEventStatus(event._id, EVENT_STATUS.DEPOSITED_CONFIRMED, {
          user: actor,
          reason: cleanNote,
          metadata: { depositAmount: confirmedAmount, receiptNo }
        });
      } catch (_) {
        // Nếu sự kiện đã ở bước sau DEPOSITED_CONFIRMED thì giữ nguyên trạng thái tiến độ hiện tại
      }

      if (event.proposalId) {
        try {
          const prop = await EventProposal.findById(event.proposalId);
          if (prop) {
            const prevStatus = prop.status;
            prop.status = 'DEPOSITED_CONFIRMED';
            prop.statusHistory = prop.statusHistory || [];
            prop.statusHistory.push({
              fromStatus: prevStatus,
              toStatus: 'DEPOSITED_CONFIRMED',
              changedBy: actorId,
              changedByName: actorName,
              changedByRole: 'ACCOUNTANT',
              changedAt: confirmedAt,
              note: `[${receiptNo}] ${cleanNote}`
            });
            await prop.save();
          }
        } catch (_) {}
      }
    } else if (instNo === 2) {
      event.advancePaymentConfirmed = true;
      event.advancePaymentAmount = confirmedAmount;
      event.advancePaymentConfirmedAt = confirmedAt;
      await event.save();
      unlockedSteps.push(
        'Mở khóa tổng duyệt kỹ thuật sân khấu, âm thanh, ánh sáng trước ngày diễn',
        'Cập nhật giảm công nợ phải thu hợp đồng đợt 2'
      );
    } else if (instNo >= 3 || allInstallmentsPaid) {
      event.finalPaymentConfirmed = true;
      event.finalPaymentConfirmedAt = confirmedAt;
      event.finalPaymentAmount = confirmedAmount;
      event.finalPaymentConfirmedBy = actorId;
      await event.save();

      unlockedSteps.push(
        'Hoàn tất 100% nghĩa vụ thanh toán hợp đồng đối tác (Công nợ = 0 đ)',
        'Mở khóa đối soát quyết toán lãi lỗ sự kiện (P&L) và đóng hồ sơ sự kiện'
      );

      try {
        if (['POST_EVENT', 'COMPLETED', 'AWAITING_ACCEPTANCE'].includes(event.lifecycleStatus)) {
          event.lifecycleStatus = EVENT_STATUS.AWAITING_FINAL_PAYMENT;
          event.status = EVENT_STATUS.AWAITING_FINAL_PAYMENT;
          await event.save();
        }
        await transitionEventStatus(event._id, EVENT_STATUS.FULLY_PAID, {
          user: actor,
          reason: cleanNote
        });
        event = await transitionEventStatus(event._id, EVENT_STATUS.SETTLEMENT_AUDIT, {
          user: actor,
          reason: 'Chuyển sang bước Kế toán đối soát quyết toán sự kiện sau khi thu đủ đợt cuối'
        });
      } catch (_) {}
    }
  } else {
    if (instNo === 1) {
      unlockedSteps.push('Mở khóa triển khai hợp đồng và đặt thuê Nhà cung cấp');
    } else if (instNo === 2) {
      unlockedSteps.push('Mở khóa giai đoạn tổng duyệt kỹ thuật hiện trường');
    } else {
      unlockedSteps.push('Hoàn tất công nợ hợp đồng, mở khóa quyết toán P&L');
    }
  }

  // 7. Ghi nhật ký kiểm toán bắt buộc: Ai, Lúc nào, Số tiền
  const auditPayload = {
    confirmedById: String(actorId),
    confirmedByName: actorName,
    confirmedByRole: 'ACCOUNTANT',
    confirmedAt: confirmedAt.toISOString(),
    contractId: String(contract._id),
    eventId: event ? String(event._id) : null,
    installment: instNo,
    installmentStatusLabel: 'Đã thanh toán',
    amount: confirmedAmount,
    receiptNo,
    ledgerEntryId: String(ledgerEntry._id),
    bankReference: bankReference || '',
    totalPaid,
    remainingDebt,
    isFullyPaid: allInstallmentsPaid,
    unlockedSteps
  };

  await AuditLog.create({
    actorId,
    userName: actorName,
    userRole: 'ACCOUNTANT',
    action: 'CONFIRM_CONTRACT_INSTALLMENT_PAYMENT',
    entity: 'Contract',
    entityId: String(contract._id),
    newValue: auditPayload,
    reason: `${actorName} xác nhận Đợt ${instNo} số tiền ${confirmedAmount.toLocaleString('vi-VN')} đ lúc ${confirmedAt.toISOString()} (Phiếu thu ${receiptNo})`
  });

  try {
    await PaymentAuditLog.create({
      thaoTac: `XAC_NHAN_THANH_TOAN_HOP_DONG_DOT_${instNo}`,
      doiTuong: 'Contract',
      doiTuongId: String(contract._id),
      thucHienBoi: actorId,
      tenNguoiThucHien: actorName,
      vaiTroNguoiThucHien: 'ACCOUNTANT',
      giaTriMoi: auditPayload,
      ghiChu: `Kế toán ${actorName} xác nhận đã nhận ${confirmedAmount.toLocaleString('vi-VN')} đ cho Đợt ${instNo} (Phiếu thu: ${receiptNo})`,
      thucHienLuc: confirmedAt
    });
  } catch (_) {}

  return {
    success: true,
    message: `Đã xác nhận thanh toán Đợt ${instNo} (${confirmedAmount.toLocaleString('vi-VN')} ₫) — Phát hành Phiếu thu ${receiptNo}, ghi sổ cái và cập nhật công nợ còn lại ${remainingDebt.toLocaleString('vi-VN')} ₫.`,
    contractId: String(contract._id),
    eventId: event ? String(event._id) : null,
    installment: instNo,
    status: 'PAID',
    statusLabel: 'Đã thanh toán',
    amount: confirmedAmount,
    receiptNo,
    ledgerEntryId: String(ledgerEntry._id),
    confirmedById: String(actorId),
    confirmedByName: actorName,
    confirmedAt: confirmedAt.toISOString(),
    totalAmount: contractTotal,
    totalPaid,
    remainingDebt,
    isFullyPaid: allInstallmentsPaid,
    unlockedSteps,
    contract,
    event
  };
}

/**
 * Đối tác báo đã chuyển khoản cho một đợt thanh toán hợp đồng (CHỈ ĐÁNH DẤU CHỜ KẾ TOÁN XÁC NHẬN, KHÔNG ĐƯỢC CHỐT ĐÃ THANH TOÁN).
 * Đồng bộ dữ liệu sang Kế toán (MongoDB + Notification) để Kế toán kiểm tra sao kê và bấm xác nhận nhận tiền.
 */
async function reportContractInstallmentTransfer({
  contractId,
  proposalId,
  eventId,
  contractCode = '',
  title = '',
  totalAmount = 0,
  installment = 1,
  reportedAmount,
  bankReference = '',
  transferContent = '',
  note = '',
  actor
}) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập để gửi xác nhận đã chuyển khoản cho Kế toán!');
  }

  const actorId = actor._id || actor.id;
  const actorName = actor.companyName || actor.fullname || actor.username || 'Đối tác doanh nghiệp';
  const instNo = Number(installment) || 1;
  if (instNo < 1 || instNo > 10) {
    throw new Error('Số thứ tự đợt thanh toán không hợp lệ!');
  }

  let contract = null;
  if (contractId && /^[0-9a-fA-F]{24}$/.test(String(contractId))) {
    contract = await Contract.findById(contractId);
  }
  if (!contract && proposalId && /^[0-9a-fA-F]{24}$/.test(String(proposalId))) {
    contract = await Contract.findOne({ proposalId });
  }
  if (!contract && eventId && /^[0-9a-fA-F]{24}$/.test(String(eventId))) {
    contract = await Contract.findOne({ eventId });
  }

  let linkedEvent = null;
  if (eventId && /^[0-9a-fA-F]{24}$/.test(String(eventId))) {
    linkedEvent = await Event.findById(eventId);
  } else if (proposalId && /^[0-9a-fA-F]{24}$/.test(String(proposalId))) {
    linkedEvent = await Event.findOne({ proposalId });
  }

  if (!contract) {
    const inferredTotal = Math.max(
      Number(totalAmount) || 0,
      Number(linkedEvent?.contractValue) || 0,
      Number(linkedEvent?.budgetTotal) || 0,
      reportedAmount ? Math.round(Number(reportedAmount) / (instNo === 1 ? 0.3 : instNo === 2 ? 0.5 : 0.2)) : 0
    );
    contract = await Contract.create({
      memberId: actorId,
      eventId: linkedEvent?._id || undefined,
      proposalId: (proposalId && /^[0-9a-fA-F]{24}$/.test(String(proposalId))) ? proposalId : undefined,
      details: `Hợp đồng dịch vụ tổ chức sự kiện: ${title || linkedEvent?.title || contractCode || 'Hợp đồng đối tác'}`,
      totalAmount: inferredTotal,
      remainingDebt: inferredTotal,
      status: 'Pending'
    });
  } else {
    const roleNorm = String(actor.role || '').trim().toLowerCase();
    const isAdminOrStaff = ['admin', 'bizadmin', 'business_administrator', 'manager', 'organizer', 'employee', 'accountant'].includes(roleNorm);
    if (!isAdminOrStaff && String(contract.memberId) !== String(actorId)) {
      throw new Error('Bạn không có quyền gửi xác nhận chuyển khoản cho hợp đồng của đối tác khác!');
    }
    if (linkedEvent && !contract.eventId) {
      contract.eventId = linkedEvent._id;
    }
    if (Number(totalAmount) > 0 && Number(contract.totalAmount || 0) !== Number(totalAmount) && !contract.isFullyPaid && contract.status !== 'Deposited') {
      contract.totalAmount = Number(totalAmount);
      contract.remainingDebt = Number(totalAmount);
      contract.paymentSchedule = [];
    }
  }

  ensurePaymentScheduleOnContract(contract);
  const targetItem = contract.paymentSchedule.find(p => Number(p.installment) === instNo);
  if (!targetItem) {
    throw new Error(`Không tìm thấy Đợt ${instNo} trong lịch thanh toán hợp đồng!`);
  }
  if (targetItem.status === 'PAID') {
    throw new Error(`Đợt ${instNo} đã được Kế toán xác nhận thanh toán trước đó (Phiếu thu: ${targetItem.receiptNo || 'Đã cấp'}).`);
  }

  const now = new Date();
  const cleanReportedAmt = Math.round(Number(reportedAmount != null ? reportedAmount : targetItem.amount) || 0);
  const cleanCode = contractCode || `HD-${String(contract._id).slice(-6).toUpperCase()}`;
  const cleanTransferContent = transferContent || targetItem.transferContent || `LUMINA ${cleanCode} DOT${instNo}`;
  const cleanBankRef = String(bankReference || '').trim() || `CK-${now.getTime().toString().slice(-6)}`;
  const cleanNote = String(note || `Đối tác ${actorName} xác nhận đã chuyển khoản Đợt ${instNo}`).trim();

  targetItem.status = 'PENDING_CONFIRM';
  targetItem.transferReportedByPartner = true;
  targetItem.reportedAmount = cleanReportedAmt;
  targetItem.reportedAt = now;
  targetItem.reportedByName = actorName;
  targetItem.bankReference = cleanBankRef;
  targetItem.transferContent = cleanTransferContent;
  targetItem.transferNote = cleanNote;
  await contract.save();

  await AuditLog.create({
    actorId,
    userName: actorName,
    userRole: String(actor.role || 'PARTNER').toUpperCase(),
    action: 'PARTNER_REPORT_CONTRACT_TRANSFER',
    entity: 'Contract',
    entityId: String(contract._id),
    newValue: {
      contractId: String(contract._id),
      contractCode: cleanCode,
      installment: instNo,
      reportedAmount: cleanReportedAmt,
      bankReference: cleanBankRef,
      transferContent: cleanTransferContent,
      reportedAt: now.toISOString(),
      status: 'PENDING_CONFIRM'
    },
    reason: `${actorName} báo đã chuyển khoản Đợt ${instNo} số tiền ${cleanReportedAmt.toLocaleString('vi-VN')} đ (Mã GD: ${cleanBankRef})`
  });

  // Gửi thông báo đến tất cả tài khoản Kế toán để đối chiếu sao kê và xác nhận nhận tiền
  try {
    const accountants = await User.find({ role: { $in: ['accountant', 'ACCOUNTANT', 'Accountant'] } }).select('_id');
    for (const acc of accountants) {
      await Notification.create({
        userId: acc._id,
        title: `[CHUYỂN KHOẢN HỢP ĐỒNG ĐỢT ${instNo}] #${cleanCode}`,
        message: `${actorName} đã xác nhận chuyển ${cleanReportedAmt.toLocaleString('vi-VN')} ₫ (Nội dung: ${cleanTransferContent}, Mã GD: ${cleanBankRef}). Vui lòng kiểm tra sao kê và xác nhận đã nhận tiền.`,
        type: 'INFO'
      });
    }
  } catch (_) {}

  return {
    success: true,
    message: `Đã gửi xác nhận chuyển khoản Đợt ${instNo} (${cleanReportedAmt.toLocaleString('vi-VN')} ₫) sang bộ phận Kế toán đối chiếu sao kê!`,
    contractId: String(contract._id),
    eventId: contract.eventId ? String(contract.eventId) : null,
    installment: instNo,
    status: 'PENDING_CONFIRM',
    statusLabel: 'Đối tác đã chuyển khoản — Chờ Kế toán xác nhận',
    reportedAmount: cleanReportedAmt,
    reportedAt: now.toISOString(),
    bankReference: cleanBankRef,
    transferContent: cleanTransferContent,
    contract
  };
}

module.exports = {
  assertStrictlyAccountant,
  ensurePaymentScheduleOnContract,
  confirmContractInstallmentPayment,
  reportContractInstallmentTransfer
};
