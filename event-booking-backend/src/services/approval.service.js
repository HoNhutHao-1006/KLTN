const mongoose = require('mongoose');
const ApprovalRequest = require('../models/ApprovalRequest');
const User = require('../models/User');
const Event = require('../models/Event');
const Contract = require('../models/Contract');
const EventProposal = require('../models/EventProposal');
const Notification = require('../models/Notification');

// ══════════════════════════════════════════════════════════
// 1. CẤU HÌNH REGISTRY TOÀN BỘ CÁC LOẠI HỒ SƠ PHÊ DUYỆT
// Dễ dàng mở rộng thêm loại duyệt mới chỉ cần khai báo tại đây
// ══════════════════════════════════════════════════════════
const APPROVAL_REGISTRY = {
  EVENT_PLAN: {
    code: 'EVENT_PLAN',
    label: 'Kế Hoạch Sự Kiện Chi Tiết',
    targetModel: 'Event',
    quickNotes: [
      'Đã hoàn thiện layout sảnh và dự toán ngân sách, kính gửi Quản lý thẩm định và phê duyệt.',
      'Kế hoạch đã điều chỉnh theo nhận xét trước đó, kính chuyển Quản lý duyệt lại để triển khai.',
      'Sự kiện quy mô lớn cần chốt địa điểm sớm trong 24h để giữ chỗ, xin Quản lý ưu tiên duyệt.',
      'Đã liên hệ đối tác xác nhận KPI mục tiêu, kính gửi hồ sơ hoàn chỉnh để ký duyệt.'
    ]
  },
  QUOTATION: {
    code: 'QUOTATION',
    label: 'Báo Giá Khách Hàng B2B',
    targetModel: 'Contract',
    quickNotes: [
      'Báo giá trọn gói cho đối tác doanh nghiệp, biên lợi nhuận kỳ vọng đạt trên 28%.',
      'Khách hàng yêu cầu chốt báo giá trong ngày để làm thủ tục trình Hội đồng quản trị.',
      'Báo giá điều chỉnh theo yêu cầu bổ sung thiết bị LED và âm thanh biểu diễn.',
      'Gói báo giá đợt 2 đã tối ưu chi phí vận chuyển và nhân sự hiện trường.'
    ]
  },
  B2B_DISCOUNT: {
    code: 'B2B_DISCOUNT',
    label: 'Chiết Khấu Đơn Đoàn B2B',
    targetModel: 'Contract',
    quickNotes: [
      'Đoàn khách B2B đặt mua số lượng trên 300 vé, xin duyệt chiết khấu 12% theo chính sách.',
      'Chiết khấu khách hàng thân thiết thường niên, đảm bảo doanh thu gộp vẫn vượt KPI.',
      'Khách đồng ý thanh toán trả trước 100%, xin áp dụng mức ưu đãi chiết khấu thanh toán sớm.'
    ]
  },
  EVENT_BUDGET: {
    code: 'EVENT_BUDGET',
    label: 'Ngân Sách & Dự Toán Sự Kiện',
    targetModel: 'Event',
    quickNotes: [
      'Bảng tổng hợp dự toán ngân sách chi tiết từng hạng mục Sân khấu, F&B, Kỹ thuật và Lễ tân.',
      'Điều chỉnh phân bổ ngân sách dự phòng phát sinh cho công tác an ninh và PCCC.',
      'Ngân sách đã được phòng Kế toán rà soát định mức đơn giá, kính gửi Quản lý duyệt chi.'
    ]
  },
  SCHEDULE_CHANGE: {
    code: 'SCHEDULE_CHANGE',
    label: 'Thay Đổi Ngày / Lịch Mở Bán Vé',
    targetModel: 'Event',
    quickNotes: [
      'Đối tác đề xuất dời ngày tổ chức thêm 3 ngày để trùng dịp lễ ra mắt sản phẩm mới.',
      'Điều chỉnh thời gian mở bán sớm hơn 48h để tận dụng làn sóng truyền thông họp báo.',
      'Thay đổi khung giờ khai mạc sớm hơn 30 phút nhằm tránh giờ cao điểm kẹt xe.'
    ]
  },
  PAYROLL_TABLE: {
    code: 'PAYROLL_TABLE',
    label: 'Bảng Thù Lao & Chấm Công Sự Kiện',
    targetModel: 'User',
    quickNotes: [
      'Bảng nghiệm thu chấm công và tính thù lao đội ngũ vận hành sự kiện cuối tuần.',
      'Danh sách quyết toán lương ca trực của Nhân sự hỗ trợ hiện trường và MC/Kỹ thuật.',
      'Chi thù lao bổ sung ngoài giờ (OT) do sự kiện kéo dài thêm 2 tiếng.'
    ]
  },
  SEASONAL_STAFF: {
    code: 'SEASONAL_STAFF',
    label: 'Hồ Sơ Nhân Sự Thời Vụ (PG/PB/Security)',
    targetModel: 'User',
    quickNotes: [
      'Hồ sơ 25 cộng tác viên lễ tân & điều phối đã qua đào tạo sơ bộ và kiểm tra CCCD.',
      'Bổ sung đội ngũ an ninh thời vụ cho khu vực cổng soát vé FaceID giờ cao điểm.',
      'Danh sách đổi nhân sự thay thế cho ca trực sáng ngày D-Day.'
    ]
  },
  COST_OVERRUN: {
    code: 'COST_OVERRUN',
    label: 'Chi Phí Phát Sinh Vượt Dự Toán',
    targetModel: 'Event',
    quickNotes: [
      'Phát sinh máy phát điện dự phòng khẩn cấp theo yêu cầu PCCC của cơ quan chức năng.',
      'Bổ sung màn hình LED P3 cánh gà theo yêu cầu đột xuất của khách hàng (khách trả phụ phí).',
      'Chi phí phát sinh gia cố sân khấu chịu lực do điều kiện thời tiết gió mạnh ngoài trời.'
    ]
  },
  OTHER: {
    code: 'OTHER',
    label: 'Hồ Sơ Nghiệp Vụ Khác',
    targetModel: 'Other',
    quickNotes: [
      'Kính gửi Quản lý xem xét và phê duyệt hồ sơ nghiệp vụ phát sinh.',
      'Hồ sơ cần ý kiến chỉ đạo khẩn cấp từ Quản lý vận hành.'
    ]
  }
};

// ══════════════════════════════════════════════════════════
// 2. KIỂM TRA ĐIỀU KIỆN TIÊN QUYẾT TRƯỚC KHI GỬI DUYỆT
// ══════════════════════════════════════════════════════════
async function checkApprovalPrerequisites(targetType, targetId) {
  const config = APPROVAL_REGISTRY[targetType] || APPROVAL_REGISTRY.OTHER;
  const missingFields = [];
  let eligible = true;
  let warningNote = '';
  let suggestedUrgency = 'NORMAL';
  let eventDate = null;

  try {
    if (targetType === 'EVENT_PLAN' || targetType === 'EVENT_BUDGET' || targetType === 'SCHEDULE_CHANGE' || targetType === 'COST_OVERRUN') {
      const event = await Event.findById(targetId);
      if (!event) {
        return { eligible: false, missingFields: ['Hồ sơ sự kiện không tồn tại trong hệ thống'], warningNote: '', suggestedUrgency: 'NORMAL' };
      }

      if (!event.title || event.title.trim().length === 0) missingFields.push('Tiêu đề sự kiện');
      if (!event.date) missingFields.push('Ngày diễn ra sự kiện');
      if (!event.location || event.location.trim().length === 0) missingFields.push('Địa điểm tổ chức');

      // Tự động kiểm tra & đồng bộ Mục tiêu gốc (KPI) từ kế hoạch nếu chưa có
      if ((!event.targetGoals || event.targetGoals.trim().length === 0) && targetType === 'EVENT_PLAN') {
        const autoGoal = (event.description && event.description.trim().length > 0)
          ? event.description
          : (event.guestCount || event.expectedScale || event.venueCapacity)
            ? `Tổ chức sự kiện quy mô ${(event.guestCount || event.expectedScale || event.venueCapacity || 1000).toLocaleString('vi-VN')} người tham dự, đảm bảo an toàn và đạt dự toán ngân sách.`
            : `Hoàn tất phương án vận hành sự kiện "${event.title}" đúng tiến độ và chất lượng cam kết.`;
        
        event.targetGoals = autoGoal;
        try {
          await event.save();
        } catch (saveErr) {
          console.warn('Auto-save targetGoals warning:', saveErr);
        }
      }

      eventDate = event.date;

      // Kiểm tra tính khẩn cấp dựa trên thời điểm diễn ra sự kiện
      if (eventDate) {
        const evDateObj = new Date(eventDate);
        if (!isNaN(evDateObj.getTime())) {
          const now = new Date();
          const diffHours = (evDateObj.getTime() - now.getTime()) / (1000 * 60 * 60);
          if (diffHours < 24 && diffHours > 0) {
            suggestedUrgency = 'CRITICAL';
            warningNote = '⚠️ CẢNH BÁO: Sự kiện diễn ra trong vòng 24 GIỜ TỚI! Khuyến nghị chọn mức độ RẤT GẤP để Quản lý ưu tiên duyệt ngay lập tức.';
          } else if (diffHours < 72 && diffHours > 0) {
            suggestedUrgency = 'URGENT';
            warningNote = '⚡ LƯU Ý: Sự kiện diễn ra trong vòng 3 ngày tới. Khuyến nghị nâng mức độ ưu tiên lên GẤP.';
          }
        }
      }
    } else if (targetType === 'QUOTATION' || targetType === 'B2B_DISCOUNT') {
      const contract = await Contract.findById(targetId);
      if (!contract) {
        return { eligible: false, missingFields: ['Hồ sơ hợp đồng/báo giá không tồn tại'], warningNote: '', suggestedUrgency: 'NORMAL' };
      }
      if (!contract.totalAmount || contract.totalAmount <= 0) missingFields.push('Tổng giá trị báo giá hợp lệ');
      if (!contract.details && !contract.proposalTitle) missingFields.push('Mô tả chi tiết nội dung dịch vụ cung ứng');
    }

    if (missingFields.length > 0) {
      eligible = false;
      warningNote = `Hồ sơ chưa đủ điều kiện gửi duyệt! Vui lòng bổ sung: ${missingFields.join(', ')}.`;
    }

    return {
      eligible,
      missingFields,
      warningNote,
      suggestedUrgency,
      eventDate: eventDate ? String(eventDate) : null
    };
  } catch (err) {
    console.error('checkApprovalPrerequisites error:', err);
    return {
      eligible: false,
      missingFields: ['Lỗi kết nối cơ sở dữ liệu khi kiểm tra điều kiện hồ sơ: ' + err.message],
      warningNote: '',
      suggestedUrgency: 'NORMAL'
    };
  }
}

// ══════════════════════════════════════════════════════════
// 3. GỬI HỒ SƠ PHÊ DUYỆT (SUBMIT APPROVAL REQUEST)
// ══════════════════════════════════════════════════════════
async function submitApprovalRequest({
  targetType,
  targetId,
  targetTitle,
  targetSummary,
  targetData = {},
  requesterId,
  requesterName,
  requesterRole = 'ORGANIZER',
  urgency = 'NORMAL',
  deadline,
  message = ''
}) {
  // 1. Kiểm tra tính hợp lệ của mức độ gấp & deadline
  const now = new Date();
  let deadlineDate = null;

  if (deadline) {
    deadlineDate = new Date(deadline);
    if (isNaN(deadlineDate.getTime())) {
      throw new Error('Định dạng thời hạn cần duyệt không hợp lệ!');
    }
    // Chặn thời hạn ở quá khứ (theo múi giờ Asia/Ho_Chi_Minh)
    if (deadlineDate.getTime() <= now.getTime()) {
      throw new Error('Thời hạn cần duyệt (Deadline) KHÔNG ĐƯỢC ở trong quá khứ! Vui lòng chọn thời gian sau thời điểm hiện tại.');
    }
  }

  if (urgency === 'URGENT' || urgency === 'CRITICAL') {
    if (!deadlineDate) {
      throw new Error(`Hồ sơ chọn mức độ "${urgency === 'CRITICAL' ? 'RẤT GẤP' : 'GẤP'}" bắt buộc phải chọn "Cần duyệt trước" (Ngày & Giờ cụ thể)!`);
    }
    if (!message || message.trim().length < 5) {
      throw new Error(`Hồ sơ chọn mức độ "${urgency === 'CRITICAL' ? 'RẤT GẤP' : 'GẤP'}" bắt buộc phải nhập lời nhắn giải trình cụ thể cho Quản lý!`);
    }
  }

  // 2. Tìm hoặc tạo mới ApprovalRequest (hỗ trợ gửi lại Resubmit)
  let existingRequest = await ApprovalRequest.findOne({ targetType, targetId });

  const historyAction = existingRequest ? (existingRequest.status === 'CLARIFICATION_REQUESTED' ? 'CLARIFICATION_ANSWERED' : 'RESUBMIT') : 'SUBMIT';

  const historyEntry = {
    action: historyAction,
    actorId: requesterId,
    actorName: requesterName,
    actorRole: requesterRole,
    urgency,
    message: message || 'Gửi duyệt hồ sơ',
    deadline: deadlineDate,
    timestamp: now
  };

  if (existingRequest) {
    existingRequest.urgency = urgency;
    existingRequest.deadline = deadlineDate;
    existingRequest.message = message;
    existingRequest.status = 'PENDING';
    existingRequest.requesterId = requesterId;
    existingRequest.requesterName = requesterName;
    existingRequest.requesterRole = requesterRole;
    existingRequest.targetTitle = targetTitle || existingRequest.targetTitle;
    existingRequest.targetSummary = targetSummary || existingRequest.targetSummary;
    if (targetData) existingRequest.targetData = targetData;
    existingRequest.history.push(historyEntry);

    // Nếu trước đó đang hỏi lại, thêm tin nhắn giải trình vào conversation
    if (message) {
      existingRequest.conversation.push({
        senderId: requesterId,
        senderName: requesterName,
        senderRole: requesterRole,
        content: message,
        type: 'ANSWER',
        createdAt: now
      });
    }

    await existingRequest.save();
  } else {
    existingRequest = new ApprovalRequest({
      targetType,
      targetId,
      targetTitle,
      targetSummary,
      targetData,
      requesterId,
      requesterName,
      requesterRole,
      urgency,
      deadline: deadlineDate,
      message,
      status: 'PENDING',
      history: [historyEntry],
      conversation: message ? [{
        senderId: requesterId,
        senderName: requesterName,
        senderRole: requesterRole,
        content: message,
        type: 'ANSWER',
        createdAt: now
      }] : []
    });

    await existingRequest.save();
  }

  // 3. Cập nhật trạng thái đối tượng gốc (đồng bộ state)
  try {
    if (targetType === 'EVENT_PLAN') {
      await Event.findByIdAndUpdate(targetId, {
        status: 'Pending',
        lifecycleStatus: 'PLANNING',
        reviewNote: message ? `[${urgency === 'CRITICAL' ? 'RẤT GẤP' : urgency === 'URGENT' ? 'GẤP' : 'BÌNH THƯỜNG'}]: ${message}` : undefined
      });
    } else if (targetType === 'QUOTATION' || targetType === 'B2B_DISCOUNT') {
      await Contract.findByIdAndUpdate(targetId, { status: 'Pending' });
    }
  } catch (syncErr) {
    console.warn('Sync original target error:', syncErr.message);
  }

  // 4. Bắn Notification cho toàn bộ Quản lý (Business Admin)
  try {
    const managers = await User.find({ role: { $in: ['BUSINESS_ADMINISTRATOR', 'ADMIN', 'MANAGER'] } });
    const urgencyBadge = urgency === 'CRITICAL' ? '🚨 [RẤT GẤP]' : urgency === 'URGENT' ? '⚡ [GẤP]' : '📋 [BÌNH THƯỜNG]';
    const deadlineTxt = deadlineDate ? ` • Hạn duyệt: ${deadlineDate.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}` : '';
    
    for (const mgr of managers) {
      await Notification.create({
        userId: mgr._id,
        title: `${urgencyBadge} Yêu cầu duyệt: ${targetTitle}`,
        message: `${requesterName} vừa gửi duyệt hồ sơ "${targetTitle}" (${APPROVAL_REGISTRY[targetType]?.label || targetType}).${deadlineTxt}\nLời nhắn: "${message || 'Không có lời nhắn'}"`,
        type: urgency === 'CRITICAL' ? 'ERROR' : urgency === 'URGENT' ? 'WARNING' : 'INFO',
        channel: 'IN_APP'
      });
    }
  } catch (notifyErr) {
    console.warn('Send manager notification error:', notifyErr.message);
  }

  return existingRequest;
}

// ══════════════════════════════════════════════════════════
// 4. XỬ LÝ PHÊ DUYỆT / TỪ CHỐI / HỎI LẠI (REVIEW APPROVAL)
// ══════════════════════════════════════════════════════════
async function reviewApprovalRequest({
  requestId,
  action, // 'APPROVED' | 'REJECTED' | 'CLARIFICATION_REQUESTED'
  note = '',
  approverId,
  approverName,
  approverRole = 'BUSINESS_ADMINISTRATOR'
}) {
  const request = await ApprovalRequest.findById(requestId);
  if (!request) throw new Error('Không tìm thấy yêu cầu phê duyệt với ID này!');

  // QUY TẮC BẢO MẬT: Người gửi KHÔNG ĐƯỢC tự duyệt hồ sơ của chính mình
  if (request.requesterId && approverId && request.requesterId.toString() === approverId.toString()) {
    throw new Error('VI PHẠM BẢO MẬT: Bạn không thể tự phê duyệt hồ sơ do chính bạn gửi lên! Hồ sơ phải do Quản lý khác hoặc Ban điều hành độc lập xem xét.');
  }

  const now = new Date();

  // Bắt buộc lý do nếu Từ chối hoặc Hỏi lại
  if (action === 'REJECTED' && (!note || note.trim().length === 0)) {
    throw new Error('Bắt buộc phải nhập lý do từ chối hồ sơ để người gửi nắm rõ nguyên nhân!');
  }
  if (action === 'CLARIFICATION_REQUESTED' && (!note || note.trim().length === 0)) {
    throw new Error('Bắt buộc phải nhập câu hỏi hoặc nội dung cần làm rõ cho người gửi!');
  }

  let newStatus = request.status;
  let historyAction = 'APPROVED';

  if (action === 'APPROVED') {
    newStatus = 'APPROVED';
    historyAction = 'APPROVED';
    request.status = 'APPROVED';
    request.approverId = approverId;
    request.approverName = approverName;
    request.approvedAt = now;
    request.decisionNote = note || 'Đã phê duyệt đạt yêu cầu.';

    // Đồng bộ sang model mục tiêu
    if (request.targetType === 'EVENT_PLAN') {
      await Event.findByIdAndUpdate(request.targetId, {
        status: 'Approved',
        lifecycleStatus: 'APPROVED',
        reviewNote: `✅ [Đã Duyệt]: ${request.decisionNote}`
      });
    } else if (request.targetType === 'QUOTATION' || request.targetType === 'B2B_DISCOUNT') {
      await Contract.findByIdAndUpdate(request.targetId, { status: 'Approved' });
    }
  } else if (action === 'REJECTED') {
    newStatus = 'REJECTED';
    historyAction = 'REJECTED';
    request.status = 'REJECTED';
    request.approverId = approverId;
    request.approverName = approverName;
    request.approvedAt = now;
    request.decisionNote = note;

    if (request.targetType === 'EVENT_PLAN') {
      await Event.findByIdAndUpdate(request.targetId, {
        status: 'Rejected',
        lifecycleStatus: 'PLANNING',
        reviewNote: `❌ [Từ Chối]: ${note}`
      });
    } else if (request.targetType === 'QUOTATION' || request.targetType === 'B2B_DISCOUNT') {
      await Contract.findByIdAndUpdate(request.targetId, { status: 'Rejected' });
    }
  } else if (action === 'CLARIFICATION_REQUESTED') {
    newStatus = 'CLARIFICATION_REQUESTED';
    historyAction = 'CLARIFICATION_REQUESTED';
    request.status = 'CLARIFICATION_REQUESTED';
    request.decisionNote = note;

    // Thêm câu hỏi vào hội thoại chat
    request.conversation.push({
      senderId: approverId,
      senderName: approverName,
      senderRole: approverRole,
      content: note,
      type: 'QUESTION',
      createdAt: now
    });

    if (request.targetType === 'EVENT_PLAN') {
      await Event.findByIdAndUpdate(request.targetId, {
        status: 'RevisionRequested',
        reviewNote: `💬 [Hỏi Lại / Yêu Cầu Làm Rõ]: ${note}`
      });
    }
  }

  // Ghi nhật ký bất biến Audit Trail
  request.history.push({
    action: historyAction,
    actorId: approverId,
    actorName: approverName,
    actorRole: approverRole,
    urgency: request.urgency,
    message: note,
    deadline: request.deadline,
    timestamp: now
  });

  await request.save();

  // Bắn thông báo cho người gửi hồ sơ
  try {
    const actionLabel = action === 'APPROVED' ? '✅ ĐÃ PHÊ DUYỆT' : action === 'REJECTED' ? '❌ ĐÃ BỊ TỪ CHỐI' : '💬 YÊU CẦU LÀM RÕ';
    await Notification.create({
      userId: request.requesterId,
      title: `${actionLabel}: ${request.targetTitle}`,
      message: `Quản lý ${approverName} đã ${action === 'APPROVED' ? 'phê duyệt' : action === 'REJECTED' ? 'từ chối' : 'yêu cầu giải trình thêm'} hồ sơ của bạn.\nNội dung: "${note}"`,
      type: action === 'APPROVED' ? 'SUCCESS' : action === 'REJECTED' ? 'ERROR' : 'WARNING',
      channel: 'IN_APP'
    });
  } catch (notifyErr) {
    console.warn('Notify requester error:', notifyErr.message);
  }

  return request;
}

// ══════════════════════════════════════════════════════════
// 5. NGƯỜI GỬI TRẢ LỜI CÂU HỎI TRỰC TIẾP TRONG CHAT
// Hồ sơ tự động quay về hàng đợi Chờ Duyệt (PENDING)
// ══════════════════════════════════════════════════════════
async function respondApprovalClarification({
  requestId,
  reply,
  senderId,
  senderName,
  senderRole = 'STAFF'
}) {
  const request = await ApprovalRequest.findById(requestId);
  if (!request) throw new Error('Không tìm thấy yêu cầu phê duyệt!');

  if (!reply || reply.trim().length === 0) {
    throw new Error('Vui lòng nhập nội dung phản hồi giải trình cho Quản lý!');
  }

  const now = new Date();

  // Thêm tin nhắn trả lời vào hội thoại
  request.conversation.push({
    senderId,
    senderName,
    senderRole,
    content: reply,
    type: 'ANSWER',
    createdAt: now
  });

  // Chuyển trạng thái quay trở lại PENDING để xuất hiện trên hàng đợi của Quản lý
  request.status = 'PENDING';

  // Ghi lịch sử bất biến
  request.history.push({
    action: 'CLARIFICATION_ANSWERED',
    actorId: senderId,
    actorName: senderName,
    actorRole: senderRole,
    urgency: request.urgency,
    message: reply,
    deadline: request.deadline,
    timestamp: now
  });

  await request.save();

  // Cập nhật lại đối tượng gốc
  if (request.targetType === 'EVENT_PLAN') {
    await Event.findByIdAndUpdate(request.targetId, {
      status: 'Pending',
      reviewNote: `💬 [Nhân viên đã phản hồi]: ${reply}`
    });
  }

  // Bắn thông báo cho Quản lý
  try {
    const managers = await User.find({ role: { $in: ['BUSINESS_ADMINISTRATOR', 'ADMIN', 'MANAGER'] } });
    for (const mgr of managers) {
      await Notification.create({
        userId: mgr._id,
        title: `💬 Phản hồi từ ${senderName}: ${request.targetTitle}`,
        message: `${senderName} đã gửi phản hồi giải trình cho hồ sơ "${request.targetTitle}". Hồ sơ đã quay lại hàng đợi chờ bạn phê duyệt.\nNội dung: "${reply}"`,
        type: 'INFO',
        channel: 'IN_APP'
      });
    }
  } catch (err) {
    console.warn('Notify manager of reply error:', err.message);
  }

  return request;
}

// ══════════════════════════════════════════════════════════
// 6. THỐNG KÊ TỶ LỆ HỒ SƠ GẤP / RẤT GẤP CỦA TỪNG NHÂN VIÊN
// Ngăn chặn hành vi lạm dụng gắn mác Gấp để chen hàng
// ══════════════════════════════════════════════════════════
async function getApprovalUrgencyStats(employeeId) {
  const filter = employeeId ? { requesterId: employeeId } : {};
  const allRequests = await ApprovalRequest.find(filter);

  const totalRequests = allRequests.length;
  let normalCount = 0;
  let urgentCount = 0;
  let criticalCount = 0;

  allRequests.forEach(r => {
    if (r.urgency === 'CRITICAL') criticalCount++;
    else if (r.urgency === 'URGENT') urgentCount++;
    else normalCount++;
  });

  const highUrgencyRate = totalRequests > 0 ? Number((((urgentCount + criticalCount) / totalRequests) * 100).toFixed(1)) : 0;

  return {
    totalRequests,
    normalCount,
    urgentCount,
    criticalCount,
    highUrgencyRate
  };
}

module.exports = {
  APPROVAL_REGISTRY,
  checkApprovalPrerequisites,
  submitApprovalRequest,
  reviewApprovalRequest,
  respondApprovalClarification,
  getApprovalUrgencyStats
};
