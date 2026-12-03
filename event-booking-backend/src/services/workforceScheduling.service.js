const mongoose = require('mongoose');
const User = require('../models/User');
const Shift = require('../models/Shift');
const ShiftAttendance = require('../models/ShiftAttendance');
const SeasonalStaffProfile = require('../models/SeasonalStaffProfile');
const WorkforceRuleSet = require('../models/WorkforceRuleSet');
const ShiftDemand = require('../models/ShiftDemand');
const StaffAvailability = require('../models/StaffAvailability');
const ExceptionApproval = require('../models/ExceptionApproval');
const LeaveRequest = require('../models/LeaveRequest');
const KpiEvaluation = require('../models/KpiEvaluation');
const Notification = require('../models/Notification');

// Khởi tạo RuleSet mặc định nếu hệ thống chưa có
async function getActiveRuleSet(forDate = new Date()) {
  const targetDate = new Date(forDate);
  let rule = await WorkforceRuleSet.findOne({
    effectiveFrom: { $lte: targetDate },
    isActive: true
  }).sort({ effectiveFrom: -1 });

  if (!rule) {
    rule = await WorkforceRuleSet.create({
      ruleCode: 'VN_LABOR_LAW_2019',
      name: 'Bộ Quy Tắc Chuẩn Bộ Luật Lao Động 2019',
      effectiveFrom: new Date('2024-01-01'),
      isActive: true,
      standardDailyHours: 8,
      standardWeeklyHours: 48,
      dailyOvertimeCapRatio: 0.5,
      monthlyOvertimeCapHours: 40,
      yearlyOvertimeCapHours: 200,
      minRestBetweenShiftsHours: 12,
      minWeeklyRestHours: 24,
      minShiftBreakMinutes: 30,
      minNightShiftBreakMinutes: 45,
      nightStartHour: '22:00',
      nightEndHour: '06:00',
      publicHolidays: [
        { date: '2026-01-01', name: 'Tết Dương Lịch', rateMultiplier: 3.0 },
        { date: '2026-02-17', name: 'Tết Nguyên Đán (Mùng 1)', rateMultiplier: 3.0 },
        { date: '2026-04-26', name: 'Giỗ Tổ Hùng Vương', rateMultiplier: 3.0 },
        { date: '2026-04-30', name: 'Giải Phóng Miền Nam', rateMultiplier: 3.0 },
        { date: '2026-05-01', name: 'Quốc Tế Lao Động', rateMultiplier: 3.0 },
        { date: '2026-09-02', name: 'Quốc Khánh', rateMultiplier: 3.0 }
      ],
      ageRules: {
        minAgeAllowed: 15,
        age15to17MaxDailyHours: 7,
        age15to17MaxWeeklyHours: 35,
        age15to17NightBlocked: true,
        age15to17OvertimeBlocked: true
      },
      restrictedGroups: {
        consentRequiredForNightOrOT: true,
        maskReasonFromOperations: true
      },
      rateMultipliers: {
        weekday: 1.0,
        weekend: 1.5,
        holiday: 3.0,
        nightBonusRate: 0.3,
        nightOvertimeRate: 2.0
      }
    });
  }
  return rule;
}

// ══════════════════════════════════════════════════════════
// KIỂM TRA ĐIỀU KIỆN KHI XẾP CA (BACKEND SCHEDULING VALIDATION)
// ══════════════════════════════════════════════════════════
async function validateAndScheduleShift({
  shiftId,
  staffId,
  assignedRole = 'USHER',
  isStandby = false,
  operatorUser,
  skipException = false
}) {
  const shift = await Shift.findById(shiftId);
  if (!shift) throw new Error('Không tìm thấy ca làm việc!');

  const user = await User.findById(staffId);
  if (!user) throw new Error('Không tìm thấy nhân sự!');

  // 1. Kiểm tra tài khoản bị chặn / tạm ngưng
  if (user.status === 'LOCKED' || user.status === 'SUSPENDED' || user.status === 'DEACTIVATED') {
    throw new Error(`CHẶN CỨNG: Tài khoản nhân sự ${user.fullname || user.username} đang bị khóa hoặc tạm ngưng hoạt động!`);
  }

  // 2. Lấy hồ sơ nhân sự thời vụ và tính tuổi
  const profile = await SeasonalStaffProfile.findOne({ userId: staffId });
  let age = 22; // Mặc định nếu chưa có profile
  let isUnder18 = false;
  let isUnder15 = false;
  let hasSensitiveRestriction = false;

  if (profile) {
    if (profile.workStatus === 'TERMINATED') {
      throw new Error(`CHẶN CỨNG: Nhân sự ${profile.fullname} đã nghỉ việc!`);
    }
    if (profile.birthDate) {
      const bDate = new Date(profile.birthDate);
      const sDate = new Date(shift.startTime);
      age = sDate.getFullYear() - bDate.getFullYear();
      const m = sDate.getMonth() - bDate.getMonth();
      if (m < 0 || (m === 0 && sDate.getDate() < bDate.getDate())) age--;
    }
    isUnder15 = age < 15;
    isUnder18 = age < 18;
  }

  // Lấy bộ quy tắc hiệu lực tại ngày của ca
  const ruleSet = await getActiveRuleSet(shift.startTime);

  // 3. CHẶN CỨNG: Dưới tuổi tối thiểu (dưới 15 tuổi)
  if (isUnder15) {
    throw new Error(`VI PHẠM PHÁP LUẬT LAO ĐỘNG: Nhân sự mới ${age} tuổi (Dưới 15 tuổi). Nghiêm cấm bố trí làm việc tại sự kiện!`);
  }

  // Tính giờ bắt đầu và kết thúc của ca đang xếp
  const currentStart = new Date(shift.startTime);
  const currentEnd = new Date(shift.endTime);
  const currentDurationHours = (currentEnd.getTime() - currentStart.getTime()) / (1000 * 3600);

  // Kiểm tra xem ca có rơi vào khung giờ ban đêm (22:00 - 06:00) hay không
  const isNightShift = isShiftInNightWindow(currentStart, currentEnd, ruleSet.nightStartHour, ruleSet.nightEndHour);

  // 4. KIỂM TRA LAO ĐỘNG 15 ĐẾN DƯỚI 18 TUỔI HOẶC NHÓM CẦN ĐỒNG Ý RIÊNG
  if (isUnder18 && (isNightShift || currentDurationHours > ruleSet.ageRules.age15to17MaxDailyHours)) {
    // Không tự cho qua -> Chuyển sang hàng đợi HR duyệt ngoại lệ
    if (!skipException) {
      const existingReq = await ExceptionApproval.findOne({
        shiftId: shift._id,
        staffId: user._id,
        status: 'PENDING_HR'
      });

      if (!existingReq) {
        await ExceptionApproval.create({
          shiftId: shift._id,
          shiftName: shift.shiftName,
          eventId: shift.eventId,
          eventTitle: shift.eventTitle,
          shiftDate: shift.shiftDate,
          staffId: user._id,
          staffName: user.fullname || user.username,
          staffAge: age,
          exceptionType: isNightShift ? 'AGE_15_17_NIGHT_SHIFT' : 'AGE_15_17_OVERTIME',
          urgency: 'HIGH',
          reason: `Nhân sự ${age} tuổi được xếp vào ${isNightShift ? 'ca đêm (22:00 - 06:00)' : `ca kéo dài ${currentDurationHours}h (>7h/ngày)`}. Cần HR thẩm định ngoại lệ và bảo lãnh.`,
          requestedBy: operatorUser?._id,
          requestedByName: operatorUser?.fullname || operatorUser?.username || 'Điều phối viên vận hành',
          status: 'PENDING_HR',
          auditTrail: [{
            action: 'REQUESTED',
            actorId: operatorUser?._id,
            actorName: operatorUser?.fullname || operatorUser?.username || 'Operation',
            note: 'Tự động định tuyến sang HR Exception Queue do quy tắc vị thành niên.'
          }]
        });
      }

      return {
        success: false,
        requiresHrException: true,
        message: `CHỜ HR DUYỆT NGOẠI LỆ: Nhân sự ${user.fullname || user.username} (${age} tuổi) không thể tự động xếp vào ${isNightShift ? 'ca đêm' : 'ca vượt 7h'}. Hệ thống đã gửi yêu cầu sang Hàng đợi HR!`,
        exceptionStatus: 'PENDING_HR'
      };
    }
  }

  // 5. CHẶN CỨNG: Trùng ca làm việc & Kiểm tra nghỉ tối thiểu giữa 2 ca (< 12 giờ)
  const windowStart = new Date(currentStart.getTime() - 24 * 3600 * 1000);
  const windowEnd = new Date(currentEnd.getTime() + 24 * 3600 * 1000);

  const nearbyShifts = await Shift.find({
    _id: { $ne: shift._id },
    'assignedStaff.staffId': user._id,
    'assignedStaff.status': { $in: ['ASSIGNED', 'CONFIRMED'] },
    startTime: { $gte: windowStart },
    endTime: { $lte: windowEnd }
  }).lean();

  const minRestRequired = ruleSet.minRestBetweenShiftsHours || 12;

  for (const prevShift of nearbyShifts) {
    const pStart = new Date(prevShift.startTime);
    const pEnd = new Date(prevShift.endTime);

    // Kiểm tra trùng giờ trực tiếp
    if (currentStart < pEnd && currentEnd > pStart) {
      throw new Error(`CHẶN CỨNG TRÙNG CA: Nhân sự ${user.fullname || user.username} đang có ca làm việc khác (${prevShift.shiftName}: ${formatTime(pStart)} - ${formatTime(pEnd)}) trùng thời gian này!`);
    }

    // Kiểm tra khoảng cách nghỉ giữa 2 ca
    // Trường hợp 1: Ca khác kết thúc trước ca này bắt đầu
    if (pEnd <= currentStart) {
      const restHours = (currentStart.getTime() - pEnd.getTime()) / (1000 * 3600);
      if (restHours < minRestRequired) {
        throw new Error(`CHẶN CỨNG THIẾU GIỜ NGHỈ: Ca trước (${prevShift.shiftName}) kết thúc lúc ${formatTime(pEnd)}, ca này bắt đầu lúc ${formatTime(currentStart)} (Thời gian nghỉ chỉ đạt ${restHours.toFixed(1)}h < quy định tối thiểu ${minRestRequired}h theo Điều 110 BLLĐ 2019)!`);
      }
    }

    // Trường hợp 2: Ca này kết thúc trước ca khác bắt đầu
    if (currentEnd <= pStart) {
      const restHours = (pStart.getTime() - currentEnd.getTime()) / (1000 * 3600);
      if (restHours < minRestRequired) {
        throw new Error(`CHẶN CỨNG THIẾU GIỜ NGHỈ: Ca này kết thúc lúc ${formatTime(currentEnd)}, ca tiếp theo (${prevShift.shiftName}) bắt đầu lúc ${formatTime(pStart)} (Thời gian nghỉ chỉ đạt ${restHours.toFixed(1)}h < quy định tối thiểu ${minRestRequired}h)!`);
      }
    }
  }

  // 6. CỘNG DỒN GIỜ LÀM THÊM TRONG THÁNG & CHẶN NẾU VƯỢT TRẦN THÁNG
  const shiftMonth = currentStart.toISOString().substring(0, 7); // YYYY-MM
  const monthStart = new Date(`${shiftMonth}-01T00:00:00.000Z`);
  const nextMonth = new Date(monthStart);
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  const monthlyShifts = await Shift.find({
    'assignedStaff.staffId': user._id,
    'assignedStaff.status': { $in: ['ASSIGNED', 'CONFIRMED'] },
    startTime: { $gte: monthStart, $lt: nextMonth }
  }).lean();

  let totalMonthlyHours = 0;
  for (const ms of monthlyShifts) {
    const s = new Date(ms.startTime);
    const e = new Date(ms.endTime);
    totalMonthlyHours += (e.getTime() - s.getTime()) / (1000 * 3600);
  }

  // Giờ chuẩn tháng ước tính = 4 tuần * 48h = 192h. Vượt quá tính là làm thêm
  const standardMonthlyHours = 192;
  const estimatedOtBefore = Math.max(0, totalMonthlyHours - standardMonthlyHours);
  const estimatedOtAfter = Math.max(0, (totalMonthlyHours + currentDurationHours) - standardMonthlyHours);

  const monthlyOtCap = ruleSet.monthlyOvertimeCapHours || 40;
  let warningMessage = null;

  if (estimatedOtAfter > monthlyOtCap) {
    throw new Error(`CHẶN CỨNG VƯỢT TRẦN LÀM THÊM: Tổng giờ làm thêm trong tháng ${shiftMonth} của ${user.fullname || user.username} sẽ đạt ${estimatedOtAfter.toFixed(1)}h, vượt trần tối đa ${monthlyOtCap}h/tháng theo luật lao động!`);
  } else if (estimatedOtAfter >= monthlyOtCap - 5) {
    warningMessage = `⚠️ CẢNH BÁO: Nhân sự sắp chạm trần làm thêm tháng (${estimatedOtAfter.toFixed(1)}h / ${monthlyOtCap}h)!`;
  }

  // 7. GÁN NHÂN SỰ VÀO CA
  const existingIndex = shift.assignedStaff.findIndex(s => s.staffId.toString() === user._id.toString());
  if (existingIndex >= 0) {
    shift.assignedStaff[existingIndex].status = 'ASSIGNED';
    shift.assignedStaff[existingIndex].assignedRole = assignedRole;
    shift.assignedStaff[existingIndex].isStandby = isStandby;
  } else {
    shift.assignedStaff.push({
      staffId: user._id,
      staffName: user.fullname || user.username,
      staffPhone: user.phone || '',
      assignedRole,
      isStandby,
      status: 'ASSIGNED'
    });
  }

  await shift.save();

  // Cập nhật tiến độ ShiftDemand nếu có
  await updateShiftDemandProgress(shift.eventId, shift.position, shift.shiftDate);

  return {
    success: true,
    requiresHrException: false,
    warning: warningMessage,
    message: `Đã xếp nhân sự ${user.fullname || user.username} vào ca thành công! ${warningMessage || ''}`
  };
}

// Hàm kiểm tra ca có giao thoa với khung giờ ban đêm 22:00 - 06:00
function isShiftInNightWindow(start, end, nightStart = '22:00', nightEnd = '06:00') {
  const startHour = start.getHours() + start.getMinutes() / 60;
  const endHour = end.getHours() + end.getMinutes() / 60;

  // Nếu ca kéo dài qua đêm (start > end)
  if (startHour >= 22 || startHour < 6) return true;
  if (endHour > 22 || (endHour <= 6 && endHour > 0)) return true;
  if (start.toDateString() !== end.toDateString()) return true;

  return false;
}

function formatTime(d) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Cập nhật tiến độ ShiftDemand
async function updateShiftDemandProgress(eventId, position, date) {
  try {
    const demand = await ShiftDemand.findOne({ eventId, position, date });
    if (!demand) return;

    const shifts = await Shift.find({ eventId, position, shiftDate: date });
    let totalScheduled = 0;
    shifts.forEach(s => {
      totalScheduled += (s.assignedStaff || []).filter(st => st.status !== 'DECLINED' && !st.isStandby).length;
    });

    demand.headcountScheduled = totalScheduled;
    demand.status = totalScheduled >= demand.headcountRequired ? 'FULFILLED' : (totalScheduled > 0 ? 'PARTIALLY_FILLED' : 'OPEN');
    await demand.save();
  } catch (e) {
    console.error('Lỗi updateShiftDemandProgress:', e);
  }
}

// ══════════════════════════════════════════════════════════
// NGƯỜI LÀM TỪ CHỐI CA -> TỰ ĐỘNG MỜI NGƯỜI DỰ BỊ PHÙ HỢP
// ══════════════════════════════════════════════════════════
async function handleWorkerDeclineShift({ shiftId, staffId, reason = 'Bận việc cá nhân' }) {
  const shift = await Shift.findById(shiftId);
  if (!shift) throw new Error('Không tìm thấy ca làm việc!');

  const staffIndex = shift.assignedStaff.findIndex(s => s.staffId.toString() === staffId.toString());
  if (staffIndex < 0) throw new Error('Nhân sự không có trong danh sách ca này!');

  const declinedStaffName = shift.assignedStaff[staffIndex].staffName;
  shift.assignedStaff[staffIndex].status = 'DECLINED';

  // TÌM NGƯỜI DỰ BỊ TỰ ĐỘNG
  // 1. Kiểm tra xem trong ca đã có người đánh dấu isStandby: true chưa
  let standbyCandidate = shift.assignedStaff.find(s => s.isStandby && s.status === 'ASSIGNED');
  let backupPromoted = null;

  if (standbyCandidate) {
    standbyCandidate.isStandby = false;
    backupPromoted = standbyCandidate.staffName;
  } else {
    // 2. Tìm người từ kho nhân sự rảnh và có điểm tin cậy cao nhất
    const busyRecords = await StaffAvailability.find({
      date: shift.shiftDate,
      isBusy: true
    }).distinct('userId');

    const assignedToday = await Shift.find({
      shiftDate: shift.shiftDate,
      'assignedStaff.status': { $in: ['ASSIGNED', 'CONFIRMED'] }
    }).distinct('assignedStaff.staffId');

    const excludedIds = [...busyRecords, ...assignedToday, staffId];

    const eligibleProfiles = await SeasonalStaffProfile.find({
      userId: { $nin: excludedIds },
      workStatus: 'ACTIVE'
    }).sort({ averageRating: -1 }).limit(1);

    if (eligibleProfiles.length > 0) {
      const bestBackup = eligibleProfiles[0];
      const backupUser = await User.findById(bestBackup.userId);
      if (backupUser) {
        shift.assignedStaff.push({
          staffId: backupUser._id,
          staffName: backupUser.fullname || backupUser.username,
          staffPhone: backupUser.phone || '',
          assignedRole: shift.position || 'USHER',
          isStandby: false,
          status: 'ASSIGNED'
        });
        backupPromoted = backupUser.fullname || backupUser.username;
      }
    }
  }

  await shift.save();

  // Tạo thông báo nhật ký
  await Notification.create({
    userId: shift.leaderId || staffId,
    title: '⚠️ Nhân sự từ chối ca & Đã tự mời người dự bị',
    message: `${declinedStaffName} đã từ chối ca "${shift.shiftName}". Lý do: ${reason}. Hệ thống đã tự động mời dự bị: ${backupPromoted || 'Đang mở ca trống chờ gán'}.`,
    type: 'SHIFT'
  });

  return {
    success: true,
    declinedStaffName,
    backupPromoted,
    message: `Đã ghi nhận từ chối ca. Hệ thống tự động kích hoạt nhân sự dự bị: ${backupPromoted || 'Chưa có dự bị, đã mở ca trống'}.`
  };
}

// ══════════════════════════════════════════════════════════
// QUẢN LÝ NGHỈ PHÉP: TÍNH TỶ LỆ, NỐI LỊCH CA, MỞ CA TRỐNG
// ══════════════════════════════════════════════════════════
function calculateAnnualLeaveBalance({ monthsWorked, baseAnnualLeave = 12 }) {
  // Công thức tỷ lệ: (monthsWorked / 12) * baseAnnualLeave, làm tròn theo quy tắc
  if (monthsWorked <= 0) return 0;
  if (monthsWorked >= 12) return baseAnnualLeave;
  const raw = (monthsWorked / 12) * baseAnnualLeave;
  return Math.round(raw); // Làm tròn số nguyên ngày phép
}

async function submitLeaveRequest({
  employeeId,
  leaveType,
  startDate,
  endDate,
  totalDays,
  reason,
  documents = []
}) {
  const user = await User.findById(employeeId);
  if (!user) throw new Error('Không tìm thấy nhân viên!');

  // Nối lịch ca: Tìm các ca làm việc bị trùng ngày xin nghỉ
  const colliding = await Shift.find({
    shiftDate: { $gte: startDate, $lte: endDate },
    'assignedStaff.staffId': user._id,
    'assignedStaff.status': { $in: ['ASSIGNED', 'CONFIRMED'] }
  }).lean();

  const collidingShifts = colliding.map(s => ({
    shiftId: s._id,
    shiftName: s.shiftName,
    shiftDate: s.shiftDate,
    eventId: s.eventId,
    eventTitle: s.eventTitle
  }));

  // Gợi ý người thay thế từ kho nhân sự
  const replacements = await SeasonalStaffProfile.find({
    workStatus: 'ACTIVE'
  }).sort({ averageRating: -1 }).limit(3);

  const suggestedReplacements = replacements.map(r => ({
    staffId: r.userId,
    staffName: r.fullname,
    phone: r.phone,
    trustScore: r.averageRating || 5.0
  }));

  const leave = await LeaveRequest.create({
    employeeId: user._id,
    employeeName: user.fullname || user.username,
    department: 'Vận Hành Sự Kiện',
    leaveType,
    startDate,
    endDate,
    totalDays,
    reason,
    documents,
    collidingShifts,
    isMajorEventCollisionWarning: collidingShifts.length > 0,
    suggestedReplacements,
    status: 'PENDING_LEAD',
    auditTrail: [{
      action: 'SUBMITTED',
      actorId: user._id,
      actorName: user.fullname || user.username,
      note: `Gửi đơn xin nghỉ phép ${totalDays} ngày (${startDate} đến ${endDate}).`
    }]
  });

  return {
    leave,
    warning: collidingShifts.length > 0 ? `⚠️ CẢNH BÁO: Nhân viên đang có ${collidingShifts.length} ca làm việc trùng trong thời gian xin nghỉ!` : null
  };
}

async function approveLeaveRequest({ leaveId, approverUser, isHr = false }) {
  const leave = await LeaveRequest.findById(leaveId);
  if (!leave) throw new Error('Không tìm thấy đơn nghỉ phép!');

  // Quy tắc cấm tự duyệt đơn của chính mình
  if (leave.employeeId.toString() === approverUser._id.toString()) {
    throw new Error('QUY TẮC PHÊ DUYỆT: Không được tự duyệt đơn nghỉ phép của chính bản thân!');
  }

  // Tự động giải phóng các ca làm việc trùng ngày nghỉ & mở ca trống
  const vacatedShiftIds = [];
  if (leave.collidingShifts && leave.collidingShifts.length > 0) {
    for (const c of leave.collidingShifts) {
      await Shift.findByIdAndUpdate(c.shiftId, {
        $pull: { assignedStaff: { staffId: leave.employeeId } }
      });
      vacatedShiftIds.push(c.shiftId);
    }
  }

  leave.status = 'APPROVED';
  if (isHr) {
    leave.hrApprovedBy = approverUser._id;
    leave.hrApprovedByName = approverUser.fullname || approverUser.username;
    leave.hrApprovedAt = new Date();
  } else {
    leave.leadApprovedBy = approverUser._id;
    leave.leadApprovedByName = approverUser.fullname || approverUser.username;
    leave.leadApprovedAt = new Date();
  }
  leave.vacatedShiftIds = vacatedShiftIds;

  leave.auditTrail.push({
    action: 'APPROVED',
    actorId: approverUser._id,
    actorName: approverUser.fullname || approverUser.username,
    note: `Đã duyệt đơn nghỉ phép. Tự động mở lại ${vacatedShiftIds.length} ca làm việc trống.`
  });

  await leave.save();
  return leave;
}

module.exports = {
  getActiveRuleSet,
  validateAndScheduleShift,
  handleWorkerDeclineShift,
  calculateAnnualLeaveBalance,
  submitLeaveRequest,
  approveLeaveRequest
};
