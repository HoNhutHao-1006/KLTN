/**
 * DỊCH VỤ QUẢN LÝ KẾ HOẠCH CHI TIẾT & DUYỆT NỘI BỘ (MỤC 6 & MỤC 11 BƯỚC 5)
 */

const Plan = require('../models/Plan');
const Event = require('../models/Event');
const User = require('../models/User');
const { runEventFeasibilityCheck } = require('./feasibilityEngine');
const { transitionEventStatus } = require('./eventLifecycleEngine');
const { enforceRole, enforceNotCreator, recordAuditLog, ROLES } = require('../middleware/authGuard');

/**
 * 1. Tạo mới hoặc cập nhật bản nháp kế hoạch
 */
async function savePlanDraft({ eventId, planData, actor }) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Sự kiện không tồn tại.');

  let plan = await Plan.findOne({ eventId }).sort({ version: -1 });

  if (plan && plan.isBudgetLocked) {
    // Quy tắc Mục 6 & Bước 5: Ngân sách đã khóa thì không được tự ý sửa
    if (planData.items || planData.totalBudget) {
      throw new Error('Quy tắc bảo vệ ngân sách: Kế hoạch đã được Quản lý duyệt nội bộ và khóa ngân sách. Không được phép chỉnh sửa dự toán.');
    }
  }

  // Tính tổng chi phí thuần túy từ các dòng con WBS (không ép khớp với ngân sách của khách)
  let calculatedTotalBudget = 0;
  const items = planData.items || plan?.items || [];
  if (Array.isArray(items)) {
    calculatedTotalBudget = items.reduce((sum, item) => {
      const c = Number(item.cost) || 0;
      const cont = Number(item.contingency) || 0;
      return sum + c + cont;
    }, 0);
  }

  // Tính toán doanh thu & hòa vốn do code tính (Mục 6)
  const ticketTiers = planData.ticketTiers || plan?.ticketTiers || [];
  let expectedRevenue = 0;
  let totalTicketCount = 0;
  if (Array.isArray(ticketTiers)) {
    ticketTiers.forEach(t => {
      const q = Number(t.quantity) || 0;
      const p = Number(t.price) || 0;
      expectedRevenue += q * p;
      totalTicketCount += q;
    });
  }

  let breakEvenTickets = 0;
  if (calculatedTotalBudget > 0 && totalTicketCount > 0 && expectedRevenue > 0) {
    const avgPrice = expectedRevenue / totalTicketCount;
    if (avgPrice > 0) {
      breakEvenTickets = Math.ceil(calculatedTotalBudget / avgPrice);
    }
  }

  if (!plan) {
    plan = new Plan({
      eventId,
      version: 1,
      title: planData.title || `Kế hoạch chi tiết: ${event.title}`,
      status: 'PLAN_DRAFT',
      timeline: planData.timeline || [],
      venueDetails: planData.venueDetails || { venueName: event.venueName, address: event.location },
      ticketTiers,
      items,
      totalBudget: calculatedTotalBudget,
      salesModel: planData.salesModel || event.ticketModel || 'A',
      financialPlan: {
        expectedRevenue,
        breakEvenTickets,
        ticketRevenueHolder: (planData.salesModel || event.ticketModel) === 'B' ? 'Tài khoản thu hộ Lumina' : 'Tài khoản của khách hàng',
        luminaFee: Math.round(expectedRevenue * 0.08),
        flowDescription: 'Dòng tiền minh bạch, đối soát theo từng đợt vé bán'
      },
      createdBy: actor?._id || actor?.id
    });
  } else {
    // Cập nhật bản nháp
    if (planData.title) plan.title = planData.title;
    if (planData.timeline) plan.timeline = planData.timeline;
    if (planData.venueDetails) plan.venueDetails = planData.venueDetails;
    if (planData.ticketTiers) plan.ticketTiers = planData.ticketTiers;
    if (planData.items) plan.items = planData.items;
    plan.totalBudget = calculatedTotalBudget;
    if (planData.salesModel) plan.salesModel = planData.salesModel;
    plan.financialPlan = {
      expectedRevenue,
      breakEvenTickets,
      ticketRevenueHolder: plan.salesModel === 'B' ? 'Tài khoản thu hộ Lumina' : 'Tài khoản của khách hàng',
      luminaFee: Math.round(expectedRevenue * 0.08),
      flowDescription: 'Dòng tiền minh bạch, đối soát theo từng đợt vé bán'
    };
  }

  await plan.save();

  // Đồng bộ sang Event
  event.budgetTotal = calculatedTotalBudget;
  event.breakEvenPoint = breakEvenTickets;
  event.estimatedRevenue = expectedRevenue;
  await event.save();

  return plan;
}

/**
 * 2. Nhân viên bấm Gửi duyệt (Mục 6 & Bước 5)
 * Tự động chạy AI Feasibility và đính bản chụp snapshot vào kế hoạch
 */
async function submitPlanForApproval({ planId, actor, reason = 'Hoàn tất kế hoạch, gửi Quản lý duyệt' }) {
  const plan = await Plan.findById(planId);
  if (!plan) throw new Error('Không tìm thấy kế hoạch.');

  const event = await Event.findById(plan.eventId);
  if (!event) throw new Error('Sự kiện không tồn tại.');

  // Kiểm tra 5 nội dung bắt buộc của kế hoạch (Mục 6):
  if (!plan.items || plan.items.length === 0) {
    throw new Error('Kế hoạch thiếu hạng mục công việc (PlanItem) và dự toán chi tiết.');
  }
  if (!plan.timeline || plan.timeline.length === 0) {
    throw new Error('Kế hoạch thiếu mốc thời gian triển khai (Timeline).');
  }
  if (!plan.ticketTiers || plan.ticketTiers.length === 0) {
    throw new Error('Kế hoạch thiếu danh sách hạng vé và giá vé.');
  }

  // Chạy AI Feasibility và chụp ảnh lưu vào bản kế hoạch
  const feasibilitySnapshot = await runEventFeasibilityCheck(event._id);
  plan.aiFeasibilitySnapshot = feasibilitySnapshot.toObject ? feasibilitySnapshot.toObject() : feasibilitySnapshot;
  plan.status = 'PLAN_PENDING_MANAGER';
  await plan.save();

  // Chuyển trạng thái sự kiện sang PLAN_PENDING_MANAGER
  await transitionEventStatus({
    eventId: event._id,
    nextStatus: 'PLAN_PENDING_MANAGER',
    reason,
    actor
  });

  return plan;
}

/**
 * 3. Quản lý duyệt kế hoạch nội bộ (Mục 6 & Bước 5)
 * Quy tắc 2: Người tạo không được tự duyệt
 * Quy tắc 3: Quản lý là cấp duyệt duy nhất
 * Ngân sách được khóa chặt (isBudgetLocked: true)
 */
async function approvePlanInternal({ planId, actor, reason }) {
  if (!reason || !String(reason).trim()) {
    throw new Error('Bắt buộc phải ghi rõ lý do phê duyệt kế hoạch.');
  }

  const plan = await Plan.findById(planId);
  if (!plan) throw new Error('Không tìm thấy kế hoạch.');

  const event = await Event.findById(plan.eventId);
  if (!event) throw new Error('Sự kiện không tồn tại.');

  // 1. Kiểm tra quyền Quản lý
  enforceRole(actor, [ROLES.MANAGER, ROLES.BIZADMIN], 'phê duyệt kế hoạch sự kiện');

  // 2. Chặn người tạo tự duyệt chính mình
  if (plan.createdBy) {
    enforceNotCreator(actor, plan.createdBy, 'kế hoạch sự kiện');
  }

  // 3. Khóa ngân sách theo Mục 6
  plan.status = 'PLAN_APPROVED_INTERNAL';
  plan.isBudgetLocked = true;
  plan.approvedBy = actor?._id || actor?.id;
  plan.approvedAt = new Date();
  plan.reviewNote = String(reason).trim();
  await plan.save();

  // 4. Chuyển trạng thái sự kiện sang PLAN_APPROVED_INTERNAL
  await transitionEventStatus({
    eventId: event._id,
    nextStatus: 'PLAN_APPROVED_INTERNAL',
    reason,
    actor
  });

  return plan;
}

/**
 * 4. Nhân viên tổ chức gửi kế hoạch cho khách (Mục 6 & Bước 6)
 */
async function sendPlanToClient({ planId, actor, reason = 'Gửi bảng kế hoạch chi tiết và dự toán cho khách hàng' }) {
  const plan = await Plan.findById(planId);
  if (!plan) throw new Error('Không tìm thấy kế hoạch.');

  const event = await Event.findById(plan.eventId);
  if (!event) throw new Error('Sự kiện không tồn tại.');

  if (plan.status !== 'PLAN_APPROVED_INTERNAL') {
    throw new Error('Chỉ kế hoạch đã được Quản lý duyệt nội bộ mới được phép gửi cho khách hàng.');
  }

  plan.status = 'PLAN_SENT_CLIENT';
  await plan.save();

  await transitionEventStatus({
    eventId: event._id,
    nextStatus: 'PLAN_SENT_CLIENT',
    reason,
    actor
  });

  return plan;
}

/**
 * 5. Tách góc nhìn khách: Khách chỉ thấy trường được xem (visibleToClient)
 * Không bao giờ để lộ: phân công chi tiết, nhà cung cấp, giá nhập, biên lợi nhuận
 */
async function getClientPlanView({ planId, actor }) {
  const plan = await Plan.findById(planId);
  if (!plan) throw new Error('Không tìm thấy kế hoạch.');

  const event = await Event.findById(plan.eventId);
  if (!event) throw new Error('Sự kiện không tồn tại.');

  // Khách chỉ được xem sự kiện của chính mình
  const actorRole = (actor?.role || '').toLowerCase();
  const actorId = actor?._id || actor?.id;

  if (actorRole === 'b2b') {
    const isOwner = (event.customerId && event.customerId.toString() === actorId?.toString()) ||
                    (event.organizerId && event.organizerId.toString() === actorId?.toString());
    if (!isOwner) {
      throw new Error('Quyền truy cập bị từ chối: Khách chỉ được xem kế hoạch sự kiện của chính mình.');
    }
  }

  // Lọc bỏ 100% dữ liệu nhạy cảm nội bộ
  const clientSafeItems = (plan.items || []).map(item => ({
    key: item.key,
    name: item.name,
    category: item.category,
    cost: item.cost + item.contingency // Giá báo cho khách
    // Tuyệt đối không trả về: subTasks, riskDescription, mitigationPlan, supplier...
  }));

  return {
    id: plan._id.toString(),
    eventId: plan.eventId.toString(),
    eventTitle: event.title,
    version: plan.version,
    title: plan.title,
    status: plan.status,
    timeline: (plan.timeline || []).map(t => ({ phase: t.phase, task: t.task })), // Chỉ mốc chung
    venueDetails: plan.venueDetails,
    ticketTiers: plan.ticketTiers,
    items: clientSafeItems,
    totalBudget: plan.totalBudget,
    salesModel: plan.salesModel,
    financialPlan: {
      expectedRevenue: plan.financialPlan?.expectedRevenue || 0,
      breakEvenTickets: plan.financialPlan?.breakEvenTickets || 0,
      ticketRevenueHolder: plan.financialPlan?.ticketRevenueHolder || '',
      flowDescription: plan.financialPlan?.flowDescription || ''
    },
    isInternalDataHidden: true,
    visibleToClientJson: JSON.stringify(plan.visibleToClient || {}),
    reviewNote: plan.reviewNote || ''
  };
}

/**
 * 6. Khách hàng phản hồi kế hoạch: Duyệt (ACCEPTED), Yêu cầu chỉnh (REVISION_REQUESTED), Từ chối (REJECTED)
 */
async function clientRespondPlan({ planId, decision, revisionNotes = '', actor }) {
  const plan = await Plan.findById(planId);
  if (!plan) throw new Error('Không tìm thấy kế hoạch.');

  const event = await Event.findById(plan.eventId);
  if (!event) throw new Error('Sự kiện không tồn tại.');

  if (decision === 'REVISION_REQUESTED') {
    if (!revisionNotes || !String(revisionNotes).trim()) {
      throw new Error('Khách hàng yêu cầu chỉnh sửa bắt buộc phải ghi rõ nội dung cần chỉnh sửa.');
    }

    plan.status = 'CLIENT_REVISION_REQUESTED';
    plan.reviewNote = String(revisionNotes).trim();
    plan.isBudgetLocked = false; // Mở để sửa
    await plan.save();

    // Sự kiện quay về PLAN_DRAFT để nhân viên sửa và qua Quản lý duyệt lại
    await transitionEventStatus({
      eventId: event._id,
      nextStatus: 'PLAN_DRAFT',
      reason: `Khách yêu cầu chỉnh sửa: ${revisionNotes}`,
      actor
    });

    return { success: true, message: 'Đã gửi yêu cầu chỉnh sửa đến Ban tổ chức.', plan };
  }

  if (decision === 'REJECTED') {
    plan.status = 'CLIENT_REVISION_REQUESTED';
    await plan.save();

    await transitionEventStatus({
      eventId: event._id,
      nextStatus: 'REJECTED',
      reason: `Khách từ chối kế hoạch: ${revisionNotes || 'Không phù hợp'}`,
      actor
    });

    return { success: true, message: 'Đã ghi nhận từ chối kế hoạch.', plan };
  }

  if (decision === 'ACCEPTED') {
    // Khách đồng ý kế hoạch và tiến hành ký hợp đồng điện tử
    event.contractSigned = true;
    event.contractSignedAt = new Date();
    event.lifecycleStatus = 'CLIENT_APPROVED';
    event.status = 'CLIENT_APPROVED';
    event.currentStageCode = 'STAGE_5_TICKET_LAUNCH';
    await event.save();

    plan.status = 'CLIENT_APPROVED';
    await plan.save();

    return {
      success: true,
      message: 'Khách hàng đã duyệt kế hoạch và ký hợp đồng điện tử thành công! Ban tổ chức sẽ tiến hành các bước tiếp theo.',
      contractSigned: true,
      plan
    };
  }

  throw new Error(`Lựa chọn "${decision}" không hợp lệ. Chỉ chấp nhận ACCEPTED, REVISION_REQUESTED, REJECTED.`);
}

/**
 * 6b. Gửi toàn bộ hồ sơ kế hoạch chi tiết từ Workspace sang Cổng Đối Tác (Client Portal)
 */
async function sendEventPlanToPartner({ eventId, planData = {}, actor, reason = 'Gửi bản kế hoạch tổ chức sự kiện chi tiết sang Cổng Đối Tác' }) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Sự kiện không tồn tại.');

  let plan = await Plan.findOne({ eventId }).sort({ version: -1 });
  if (!plan) {
    plan = new Plan({
      eventId: event._id,
      version: 1,
      title: planData.title || `Bản Kế Hoạch Tổ Chức Sự Kiện: ${event.title}`,
      createdBy: actor?._id || actor?.id
    });
  }

  // Cập nhật thông tin chi tiết từ Workspace
  if (planData.title) plan.title = planData.title;
  if (planData.totalBudget) plan.totalBudget = Number(planData.totalBudget);
  else if (event.budgetTotal) plan.totalBudget = event.budgetTotal;

  if (planData.budgetItems && Array.isArray(planData.budgetItems)) {
    plan.items = planData.budgetItems.map((b, idx) => ({
      key: b.id || `ITEM_${idx + 1}`,
      name: b.category || b.name || `Hạng mục ${idx + 1}`,
      category: 'OTHER',
      cost: Number(b.planCost || b.actualCost || b.cost || 0),
      contingency: 0
    }));
  }

  if (planData.timeline && Array.isArray(planData.timeline)) {
    plan.timeline = planData.timeline.map(t => ({
      phase: t.phase || 'D-Day',
      time: t.time || '',
      task: t.title || t.task || '',
      assignedRole: t.assignedRole || ''
    }));
  }

  plan.venueDetails = {
    venueName: event.location || 'Địa điểm tổ chức',
    address: event.location || '',
    capacity: event.venueCapacity || 1500
  };

  plan.visibleToClient = {
    clientCanView: true,
    bleacherTemplate: planData.bleacherTemplate || null,
    risks: planData.risks || [],
    ticketSaleDate: planData.ticketSaleDate || '',
    customStageFileName: planData.customStageFileName || '',
    sentAt: new Date()
  };

  plan.status = 'PLAN_SENT_CLIENT';
  await plan.save();

  // Đảm bảo sự kiện có customerId (nếu chưa có, tự động gán cho tài khoản Partner B2B của hệ thống)
  if (!event.customerId) {
    const partnerUser = await User.findOne({ role: { $in: ['b2b', 'PARTNER', 'partner'] } });
    if (partnerUser) {
      event.customerId = partnerUser._id;
      event.customerName = partnerUser.companyName || partnerUser.name || 'Công Ty Cổ Phần Giải Trí SpaceSpeakers';
    }
  }

  event.lifecycleStatus = 'PLAN_SENT_CLIENT';
  event.status = 'PLAN_SENT_CLIENT';
  event.currentStageCode = 'STAGE_3_DETAILED_PLAN';
  await event.save();

  return {
    id: plan._id.toString(),
    eventId: plan.eventId.toString(),
    eventTitle: event.title,
    version: plan.version || 1,
    title: plan.title,
    status: plan.status,
    timeline: (plan.timeline || []).map(t => ({ phase: t.phase, task: t.task })),
    venueDetails: plan.venueDetails,
    ticketTiers: plan.ticketTiers || [],
    items: (plan.items || []).map(i => ({ key: i.key, name: i.name, category: i.category, cost: i.cost })),
    totalBudget: plan.totalBudget,
    salesModel: plan.salesModel || 'B',
    financialPlan: {
      expectedRevenue: plan.financialPlan?.expectedRevenue || 0,
      breakEvenTickets: plan.financialPlan?.breakEvenTickets || 0,
      ticketRevenueHolder: plan.financialPlan?.ticketRevenueHolder || '',
      flowDescription: plan.financialPlan?.flowDescription || ''
    },
    isInternalDataHidden: true,
    visibleToClientJson: JSON.stringify(plan.visibleToClient || {}),
    reviewNote: plan.reviewNote || ''
  };
}

/**
 * 6c. Lấy danh sách kế hoạch đã gửi cho đối tác xem xét & phê duyệt
 */
async function getMyClientPlans({ actor }) {
  const actorId = actor?._id || actor?.id;
  const actorRole = (actor?.role || '').toLowerCase();

  let eventQuery = {};
  if (actorRole === 'b2b' || actorRole === 'partner' || actorRole === 'client') {
    if (actorId) {
      eventQuery = {
        $or: [
          { customerId: actorId },
          { lifecycleStatus: { $in: ['PLAN_SENT_CLIENT', 'CLIENT_APPROVED', 'CLIENT_REVISION_REQUESTED'] } },
          { status: { $in: ['PLAN_SENT_CLIENT', 'CLIENT_APPROVED', 'CLIENT_REVISION_REQUESTED'] } }
        ]
      };
    }
  } else {
    eventQuery = {
      $or: [
        { lifecycleStatus: { $in: ['PLAN_SENT_CLIENT', 'CLIENT_APPROVED', 'CLIENT_REVISION_REQUESTED'] } },
        { status: { $in: ['PLAN_SENT_CLIENT', 'CLIENT_APPROVED', 'CLIENT_REVISION_REQUESTED'] } }
      ]
    };
  }

  const events = await Event.find(eventQuery);
  const eventIds = events.map(e => e._id);

  const plans = await Plan.find({
    $or: [
      { eventId: { $in: eventIds } },
      { status: { $in: ['PLAN_SENT_CLIENT', 'CLIENT_APPROVED', 'CLIENT_REVISION_REQUESTED'] } }
    ]
  }).sort({ updatedAt: -1 });

  return plans.map(plan => {
    const ev = events.find(e => String(e._id) === String(plan.eventId)) || {};
    return {
      id: plan._id.toString(),
      eventId: plan.eventId.toString(),
      eventTitle: ev.title || plan.title,
      version: plan.version || 1,
      title: plan.title,
      status: plan.status,
      timeline: (plan.timeline || []).map(t => ({ phase: t.phase, task: t.task })),
      venueDetails: plan.venueDetails,
      ticketTiers: plan.ticketTiers || [],
      items: (plan.items || []).map(i => ({ key: i.key, name: i.name, category: i.category, cost: i.cost + (i.contingency || 0) })),
      totalBudget: plan.totalBudget || ev.budgetTotal || 0,
      salesModel: plan.salesModel || 'B',
      financialPlan: {
        expectedRevenue: plan.financialPlan?.expectedRevenue || 0,
        breakEvenTickets: plan.financialPlan?.breakEvenTickets || 0,
        ticketRevenueHolder: plan.financialPlan?.ticketRevenueHolder || '',
        flowDescription: plan.financialPlan?.flowDescription || ''
      },
      isInternalDataHidden: true,
      visibleToClientJson: JSON.stringify(plan.visibleToClient || {}),
      reviewNote: plan.reviewNote || ''
    };
  });
}

/**
 * 7. Kế toán xác nhận tiền cọc đợt 1 -> Chuyển sang CLIENT_APPROVED và KHÓA MÔ HÌNH VÉ (modelLockedAt)
 */
async function accountantConfirmDeposit({ eventId, depositAmount, actor, reason = 'Kế toán xác nhận nhận cọc thành công và xuất hóa đơn GTGT' }) {
  const Event = require('../models/Event');
  const EventProposal = require('../models/EventProposal');
  const Contract = require('../models/Contract');
  const { EVENT_STATUS } = require('./eventLifecycleEngine');

  const event = await Event.findById(eventId);
  if (!event) throw new Error('Sự kiện không tồn tại.');

  // Quy tắc phân quyền cứng: Chỉ Kế toán (hoặc Quản trị viên hệ thống) mới được xác nhận tiền
  enforceRole(actor, [ROLES.ACCOUNTANT, ROLES.BIZADMIN, ROLES.ADMIN], 'xác nhận tiền đặt cọc và xuất hóa đơn chứng từ');

  const amount = Number(depositAmount);
  if (!amount || amount <= 0) {
    throw new Error('Bước 6 quy định: Kế toán xác nhận cọc bắt buộc số tiền cọc thực nhận phải lớn hơn 0.');
  }

  // Cập nhật trạng thái cọc vào Event
  event.depositConfirmed = true;
  event.depositAmount = amount;
  event.depositConfirmedAt = new Date();
  event.depositConfirmedBy = actor?._id || actor?.id;
  await event.save();

  // Chuyển trạng thái sang DEPOSITED_CONFIRMED (CỔNG CHẶN KẾ TOÁN MỞ BƯỚC 7 & 8)
  const updatedEvent = await transitionEventStatus({
    eventId: event._id,
    nextStatus: EVENT_STATUS.DEPOSITED_CONFIRMED,
    reason,
    actor
  });

  // Đồng bộ sang EventProposal nếu có
  if (event.proposalId) {
    try {
      const prop = await EventProposal.findById(event.proposalId);
      if (prop) {
        prop.status = 'DEPOSITED_CONFIRMED';
        if (!prop.statusHistory) prop.statusHistory = [];
        prop.statusHistory.push({
          fromStatus: prop.status,
          toStatus: 'DEPOSITED_CONFIRMED',
          changedBy: actor?._id || actor?.id,
          changedByName: actor?.fullname || actor?.username || 'Kế toán viên',
          changedByRole: 'ACCOUNTANT',
          changedAt: new Date(),
          note: reason
        });
        await prop.save();
      }
    } catch (propErr) {
      console.warn('[accountantConfirmDeposit] Lỗi cập nhật proposal:', propErr);
    }
  }

  // Đồng bộ sang Contract nếu có
  try {
    const contract = await Contract.findOne({ 
      $or: [
        { proposalId: event.proposalId },
        { eventId: event._id }
      ]
    });
    if (contract) {
      contract.status = 'Deposited';
      if (Array.isArray(contract.paymentSchedule) && contract.paymentSchedule.length > 0) {
        contract.paymentSchedule[0].status = 'PAID';
        contract.paymentSchedule[0].depositStatus = 'CONFIRMED';
        contract.paymentSchedule[0].paidDate = new Date();
      }
      await contract.save();
    }
  } catch (contractErr) {
    console.warn('[accountantConfirmDeposit] Lỗi cập nhật hợp đồng:', contractErr);
  }

  return updatedEvent;
}

module.exports = {
  savePlanDraft,
  submitPlanForApproval,
  approvePlanInternal,
  sendPlanToClient,
  sendEventPlanToPartner,
  getMyClientPlans,
  getClientPlanView,
  clientRespondPlan,
  accountantConfirmDeposit
};

