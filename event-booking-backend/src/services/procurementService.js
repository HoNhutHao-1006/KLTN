/**
 * DỊCH VỤ QUẢN LÝ MUA SẮM VÀ NHÀ CUNG CẤP (MỤC 7 & MỤC 11 BƯỚC 7)
 */

const { 
  PurchaseRequest, 
  RFQ, 
  Quotation, 
  PurchaseOrder, 
  GoodsReceipt, 
  VendorInvoice, 
  PaymentRequest 
} = require('../models/ProcurementChain');
const SupplierProfile = require('../models/SupplierProfile');
const Plan = require('../models/Plan');
const Event = require('../models/Event');
const { enforceRole, enforceNotCreator, recordAuditLog, ROLES } = require('../middleware/authGuard');

/**
 * 1. Nhà cung cấp đăng nhập xem RFQ gửi cho chính mình
 * Chỉ thấy yêu cầu gửi cho mình, không thấy báo giá đối thủ, không thấy kế hoạch nội bộ (Mục 7)
 */
async function getSupplierRFQs(supplierUser) {
  const profile = await SupplierProfile.findOne({ userId: supplierUser?._id || supplierUser?.id });
  if (!profile) {
    throw new Error('Không tìm thấy hồ sơ nhà cung cấp của tài khoản này.');
  }

  const rfqs = await RFQ.find({ supplierIds: profile._id }).sort({ createdAt: -1 });

  // Kiểm tra xem nhà cung cấp đã nộp báo giá cho từng RFQ chưa
  const results = await Promise.all(rfqs.map(async (r) => {
    const myQuotation = await Quotation.findOne({ rfqId: r._id, supplierProfileId: profile._id });
    return {
      id: r._id.toString(),
      rfqNumber: r.rfqNumber,
      title: r.title,
      items: r.items,
      deadline: r.deadline,
      terms: r.terms,
      status: r.status,
      myQuotationSubmitted: !!myQuotation,
      myQuotationAmount: myQuotation ? myQuotation.totalAmount : null
    };
  }));

  return results;
}

/**
 * 2. Tạo đơn mua hàng (PO) từ báo giá được chọn
 * Chép toàn bộ từ Quotation. Kiểm tra ngân sách: Giá vượt dự toán kế hoạch thì bị chặn (Mục 7)
 */
async function createPurchaseOrderFromQuotation({ quotationId, actor }) {
  const quotation = await Quotation.findById(quotationId);
  if (!quotation) throw new Error('Không tìm thấy báo giá.');

  const rfq = await RFQ.findById(quotation.rfqId);
  if (!rfq) throw new Error('Không tìm thấy thư hỏi giá (RFQ).');

  const pr = await PurchaseRequest.findById(rfq.prId);
  if (!pr) throw new Error('Không tìm thấy yêu cầu mua hàng (PR).');

  // ── CỔNG CHẶN KẾ TOÁN (BƯỚC 6): CHƯA CỌC THÌ TUYỆT ĐỐI CHẶN ĐẶT NCC ──
  const event = await Event.findById(pr.eventId);
  if (event && !event.isOwnProduction && !event.depositConfirmed) {
    throw new Error(
      'CỔNG CHẶN KẾ TOÁN (BƯỚC 6): Tiền cọc chưa được Kế toán xác nhận (depositConfirmed = false). ' +
      'Theo quy chế cứng: Tuyệt đối không được đặt thuê nhà cung cấp khi chưa có xác nhận cọc!'
    );
  }

  const plan = await Plan.findById(pr.planId);
  if (!plan) throw new Error('Không tìm thấy kế hoạch chi tiết.');

  // Tìm hạng mục trong Plan
  const planItem = (plan.items || []).find(i => i.key === pr.planItemId);
  if (!planItem) throw new Error('Không tìm thấy hạng mục ngân sách trong kế hoạch.');

  const allocatedBudget = (Number(planItem.cost) || 0) + (Number(planItem.contingency) || 0);

  // ── CỔNG KIỂM SOÁT BƯỚC 7: VƯỢT NGÂN SÁCH MÀ KHÔNG CÓ QUẢN LÝ DUYỆT THÌ BỊ CHẶN ──
  if (quotation.totalAmount > allocatedBudget) {
    const userRole = actor?.role ? String(actor.role).toLowerCase() : '';
    const isManager = [ROLES.MANAGER, ROLES.BIZADMIN, ROLES.ADMIN].some(r => r.toLowerCase() === userRole);
    if (!isManager) {
      throw new Error(
        `CỔNG KIỂM SOÁT BƯỚC 7: Giá báo của nhà cung cấp (${quotation.totalAmount.toLocaleString('vi-VN')} đ) vượt quá dự toán cho phép của hạng mục "${planItem.name}" (${allocatedBudget.toLocaleString('vi-VN')} đ) và chưa có Quản lý phê duyệt vượt ngân sách. Bị chặn!`
      );
    }
  }

  const poCount = await PurchaseOrder.countDocuments();
  const poNumber = `PO-${new Date().getFullYear()}-${String(poCount + 1).padStart(4, '0')}`;

  // S2: Ở bước 11, đơn đặt hàng chỉ là giữ chỗ tạm (HOLD 48 giờ) nếu kế hoạch chi tiết chưa được Quản lý duyệt
  const isPlanApproved = event && (event.status === 'PLAN_APPROVED' || event.lifecycleStatus === 'PLAN_APPROVED');
  const holdHours = Number(process.env.PO_HOLD_HOURS || 48);
  const holdExpiresAt = new Date(Date.now() + holdHours * 3600 * 1000);
  const initialStatus = isPlanApproved ? 'CONFIRMED' : 'HOLD';

  const po = new PurchaseOrder({
    eventId: pr.eventId,
    planItemId: pr.planItemId,
    rfqId: rfq._id,
    quotationId: quotation._id,
    supplierProfileId: quotation.supplierProfileId,
    poNumber,
    items: quotation.items.map(i => ({
      name: i.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      totalPrice: i.totalPrice
    })),
    totalAmount: quotation.totalAmount,
    budgetLimit: allocatedBudget,
    accountingCheck: false,
    status: initialStatus,
    holdHours,
    holdExpiresAt: isPlanApproved ? null : holdExpiresAt,
    isHoldExpired: false,
    createdBy: actor?._id || actor?.id
  });

  await po.save();

  // Đánh dấu quotation được chọn
  quotation.status = 'SELECTED';
  await quotation.save();

  // Cập nhật trạng thái sự kiện sang BƯỚC 7 (PROCUREMENT_PLACED)
  if (event) {
    if (event.status === 'DEPOSITED_CONFIRMED' || event.status === 'AWAITING_DEPOSIT') {
      event.status = 'PROCUREMENT_PLACED';
      event.lifecycleStatus = 'PROCUREMENT_PLACED';
    }

    // Điểm 9: Nếu đổi nhà cung cấp làm thay đổi giá so với báo giá/ngân sách ban đầu -> Đối tác phải đồng ý lại
    if (quotation.totalAmount > allocatedBudget) {
      event.requiresPartnerReapproval = true;
      event.partnerReapprovalReason = `Giá thuê nhà cung cấp mới (${quotation.totalAmount.toLocaleString('vi-VN')} đ) thay đổi so với phương án ban đầu (${allocatedBudget.toLocaleString('vi-VN')} đ). Cần Đối tác phê duyệt lại.`;
      try {
        const Notification = require('../models/Notification');
        if (event.partnerId || event.b2bClient) {
          await Notification.create({
            userId: event.partnerId || event.b2bClient,
            title: 'Yêu cầu xác nhận lại phương án & chi phí nhà cung cấp mới',
            message: event.partnerReapprovalReason,
            type: 'WARNING'
          });
        }
      } catch (_) {}
    }

    await event.save();
  }

  await recordAuditLog({
    actor,
    action: initialStatus === 'HOLD' ? 'CREATE_PURCHASE_ORDER_HOLD' : 'CREATE_PURCHASE_ORDER',
    entity: 'PURCHASE_ORDER',
    entityId: po._id.toString(),
    newValue: { poNumber, totalAmount: po.totalAmount, status: initialStatus, holdExpiresAt },
    reason: initialStatus === 'HOLD' 
      ? `Tạo đơn đặt giữ chỗ tạm thời NCC (${holdHours} giờ) chờ Quản lý duyệt kế hoạch chi tiết (Trị giá: ${quotation.totalAmount.toLocaleString('vi-VN')} đ)`
      : `Đặt thuê NCC thành công theo báo giá được chọn (${quotation.totalAmount.toLocaleString('vi-VN')} đ)`
  });

  return po;
}

/**
 * Tự động kiểm tra và giải phóng các đơn giữ chỗ tạm thời quá hạn (S2)
 */
async function releaseExpiredPOHolds(eventId) {
  const query = { status: 'HOLD', holdExpiresAt: { $lt: new Date() } };
  if (eventId) query.eventId = eventId;

  const expiredPOs = await PurchaseOrder.find(query);
  for (const po of expiredPOs) {
    po.status = 'EXPIRED';
    po.isHoldExpired = true;
    await po.save();

    await recordAuditLog({
      actor: null,
      action: 'RELEASE_EXPIRED_PO_HOLD',
      entity: 'PURCHASE_ORDER',
      entityId: po._id.toString(),
      newValue: { status: 'EXPIRED' },
      reason: `Đơn giữ chỗ tạm ${po.poNumber} đã quá hạn ${po.holdHours || 48}h chưa được Quản lý duyệt kế hoạch. Hệ thống tự động nhả giữ chỗ.`
    });
  }
  return expiredPOs.length;
}

/**
 * Phát hành đơn đặt hàng chính thức gửi cho Nhà cung cấp (Chỉ khi Kế hoạch đã được Quản lý duyệt - S2)
 */
async function sendPOToSupplier({ poId, actor }) {
  const po = await PurchaseOrder.findById(poId);
  if (!po) throw new Error('Không tìm thấy đơn đặt hàng.');

  // Kiểm tra thời hạn giữ chỗ
  if (po.status === 'HOLD' && po.holdExpiresAt && new Date() > po.holdExpiresAt) {
    po.status = 'EXPIRED';
    po.isHoldExpired = true;
    await po.save();
    throw new Error(`Đơn giữ chỗ ${po.poNumber} đã quá hạn (${po.holdHours || 48}h) và đã bị tự động nhả. Vui lòng tạo giữ chỗ mới!`);
  }

  // Cổng chặn: Phải kiểm tra Kế hoạch chi tiết của sự kiện đã được Quản lý duyệt chưa
  const event = await Event.findById(po.eventId);
  const isPlanApproved = event && (event.status === 'PLAN_APPROVED' || event.lifecycleStatus === 'PLAN_APPROVED');
  if (!isPlanApproved) {
    throw new Error(
      `CỔNG KIỂM SOÁT BƯỚC 11: Kế hoạch chi tiết của sự kiện "${event?.title || ''}" chưa được Quản lý phê duyệt (Hiện tại: ${event?.status || 'Chưa duyệt'}). ` +
      `Đơn hàng chỉ được ở trạng thái Giữ chỗ tạm thời (HOLD). Bắt buộc Quản lý phải duyệt kế hoạch chi tiết mới được phép gửi đơn chính thức!`
    );
  }

  po.status = 'CONFIRMED';
  await po.save();

  await recordAuditLog({
    actor,
    action: 'CONFIRM_AND_SEND_PO',
    entity: 'PURCHASE_ORDER',
    entityId: po._id.toString(),
    newValue: { status: 'CONFIRMED' },
    reason: `Phát hành đơn đặt hàng chính thức ${po.poNumber} cho NCC sau khi Kế hoạch chi tiết đã được Quản lý duyệt`
  });

  return po;
}

/**
 * 3. Lập đề nghị thanh toán (PaymentRequest)
 * Tài khoản nhận tiền tự điền từ hồ sơ nhà cung cấp, KHÔNG CHO GÕ TAY (Mục 7)
 * Tên chủ tài khoản phải khớp tên pháp lý trên hóa đơn
 */
async function createPaymentRequest({ invoiceId, actor }) {
  const invoice = await VendorInvoice.findById(invoiceId);
  if (!invoice) throw new Error('Không tìm thấy hóa đơn nhà cung cấp.');

  const profile = await SupplierProfile.findById(invoice.supplierProfileId);
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhà cung cấp.');

  const bank = profile.bankAccount;
  if (!bank || !bank.accountNumber || !bank.accountHolderName) {
    throw new Error('Hồ sơ nhà cung cấp chưa có thông tin tài khoản ngân hàng nhận tiền.');
  }

  // Kiểm tra bảo mật: Tên chủ tài khoản phải khớp tên pháp lý trên hóa đơn
  const cleanHolder = bank.accountHolderName.trim().toLowerCase();
  const cleanLegal = invoice.legalName.trim().toLowerCase();
  if (cleanHolder !== cleanLegal) {
    throw new Error(
      `Bảo mật thanh toán: Tên chủ tài khoản ngân hàng ("${bank.accountHolderName}") không khớp với tên pháp nhân trên hóa đơn ("${invoice.legalName}"). Thao tác bị chặn để chống gian lận!`
    );
  }

  const reqCount = await PaymentRequest.countDocuments();
  const requestNumber = `PAY-${new Date().getFullYear()}-${String(reqCount + 1).padStart(4, '0')}`;

  const payReq = new PaymentRequest({
    invoiceId: invoice._id,
    poId: invoice.poId,
    supplierProfileId: profile._id,
    requestNumber,
    amount: invoice.totalAmount,
    bankAccountSnapshot: {
      bankName: bank.bankName,
      accountNumber: bank.accountNumber,
      accountHolderName: bank.accountHolderName
    },
    status: 'PENDING_MANAGER',
    createdByAccountant: actor?._id || actor?.id
  });

  await payReq.save();

  return payReq;
}

/**
 * 4. Quy trình đổi số tài khoản ngân hàng nhà cung cấp (Mục 7):
 * Bước A: Quản trị kinh doanh (bizadmin) đề xuất sửa kèm lý do
 */
async function requestChangeSupplierBankAccount({ supplierProfileId, newBankData, reason, actor }) {
  enforceRole(actor, [ROLES.BIZADMIN, ROLES.ADMIN], 'đề xuất đổi tài khoản ngân hàng nhà cung cấp');

  if (!reason || !String(reason).trim()) {
    throw new Error('Bắt buộc phải ghi rõ lý do thay đổi số tài khoản ngân hàng của nhà cung cấp.');
  }

  const profile = await SupplierProfile.findById(supplierProfileId);
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhà cung cấp.');

  profile.pendingBankChange = {
    bankName: newBankData.bankName,
    accountNumber: newBankData.accountNumber,
    accountHolderName: newBankData.accountHolderName,
    branch: newBankData.branch || '',
    reason: String(reason).trim(),
    requestedBy: actor?._id || actor?.id,
    requestedAt: new Date(),
    status: 'PENDING_CONFIRMATION'
  };

  await profile.save();
  return profile;
}

/**
 * 4. Quy trình đổi số tài khoản ngân hàng nhà cung cấp (Mục 7):
 * Bước B: Kế toán (accountant) xác nhận lại (BẮT BUỘC HAI NGƯỜI KHÁC NHAU)
 */
async function confirmSupplierBankAccountChange({ supplierProfileId, actor, reason = 'Kế toán xác thực số tài khoản hợp pháp' }) {
  enforceRole(actor, [ROLES.ACCOUNTANT, ROLES.ADMIN], 'xác nhận thay đổi tài khoản ngân hàng');

  const profile = await SupplierProfile.findById(supplierProfileId);
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhà cung cấp.');

  const pending = profile.pendingBankChange;
  if (!pending || pending.status !== 'PENDING_CONFIRMATION') {
    throw new Error('Không có yêu cầu đổi số tài khoản ngân hàng nào đang chờ xác nhận.');
  }

  // Quy tắc 2 người khác nhau (Separation of duties)
  if (pending.requestedBy && pending.requestedBy.toString() === (actor?._id || actor?.id)?.toString()) {
    throw new Error('Quy tắc phân lập trách nhiệm: Người đề xuất thay đổi không được tự xác nhận chính yêu cầu của mình. Phải do Kế toán độc lập xác nhận.');
  }

  const oldBank = { ...profile.bankAccount };

  // Cập nhật tài khoản chính thức
  profile.bankAccount = {
    bankName: pending.bankName,
    accountNumber: pending.accountNumber,
    accountHolderName: pending.accountHolderName,
    branch: pending.branch
  };
  profile.pendingBankChange.status = 'NONE';
  await profile.save();

  // Ghi nhật ký AuditLog bắt buộc (Mục 7)
  await recordAuditLog({
    actor,
    action: 'CHANGE_SUPPLIER_BANK_ACCOUNT',
    entity: 'SupplierProfile',
    entityId: profile._id.toString(),
    oldValue: oldBank,
    newValue: profile.bankAccount,
    reason: `Xác nhận đổi tài khoản ngân hàng: ${reason} (Lý do gốc: ${pending.reason})`,
    eventId: null
  });

  return profile;
}

module.exports = {
  getSupplierRFQs,
  createPurchaseOrderFromQuotation,
  createPaymentRequest,
  requestChangeSupplierBankAccount,
  confirmSupplierBankAccountChange,
  releaseExpiredPOHolds,
  sendPOToSupplier
};

