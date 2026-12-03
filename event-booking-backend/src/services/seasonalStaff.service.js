const mongoose = require('mongoose');
const User = require('../models/User');
const Event = require('../models/Event');
const Shift = require('../models/Shift');
const ShiftAttendance = require('../models/ShiftAttendance');
const SeasonalStaffProfile = require('../models/SeasonalStaffProfile');
const StaffAssignment = require('../models/StaffAssignment');
const TaxInsuranceRule = require('../models/TaxInsuranceRule');
const Notification = require('../models/Notification');

// Khởi tạo quy tắc thuế mặc định nếu chưa có
async function getTaxInsuranceRule() {
  let rule = await TaxInsuranceRule.findOne({ ruleCode: 'VN_LABOR_DEFAULT' });
  if (!rule) {
    rule = await TaxInsuranceRule.create({
      ruleCode: 'VN_LABOR_DEFAULT',
      taxThresholdPerPayment: 2000000,
      taxRatePercent: 10,
      insuranceAllowancePercent: 21.5,
      updaterName: 'Hệ thống Lumina (Mặc định BLLĐ)'
    });
  }
  return rule;
}

// ══════════════════════════════════════════════════════════
// 1. QUẢN LÝ HỒ SƠ NHÂN SỰ THỜI VỤ & PHÁP LÝ LAO ĐỘNG
// ══════════════════════════════════════════════════════════
async function createOrUpdateSeasonalStaffProfile(input) {
  let {
    userId,
    fullname,
    fullName,
    phone,
    email = '',
    birthDate,
    dateOfBirth,
    cccdNumber,
    idNumber,
    cccdIssueDate,
    idIssueDate,
    cccdIssuePlace = 'Cục Cảnh sát QLHC về TTXH',
    idIssuePlace,
    cccdFrontUrl = '',
    cccdBackUrl = '',
    personalTaxId = '',
    taxCode = '',
    hasIncomeCommitment = false,
    incomeCommitmentFileUrl = '',
    incomeCommitmentExpiry,
    bankName = '',
    bankAccountNumber = '',
    bankAccount = '',
    bankAccountHolder = '',
    faceConsent = false,
    faceCheckinConsent,
    skills = [],
    primaryRole = 'USHER',
    address = ''
  } = input;

  fullname = fullName || fullname;
  birthDate = dateOfBirth || birthDate;
  cccdNumber = idNumber || cccdNumber;
  cccdIssueDate = idIssueDate || cccdIssueDate;
  cccdIssuePlace = idIssuePlace || cccdIssuePlace;
  personalTaxId = taxCode || personalTaxId;
  bankAccountNumber = bankAccount || bankAccountNumber;
  if (faceCheckinConsent !== undefined) faceConsent = faceCheckinConsent;

  const bDate = new Date(birthDate);
  if (isNaN(bDate.getTime())) {
    throw new Error('Ngày sinh không hợp lệ!');
  }

  // Tính tuổi chính xác
  const today = new Date();
  let age = today.getFullYear() - bDate.getFullYear();
  const m = today.getMonth() - bDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < bDate.getDate())) {
    age--;
  }

  // QUY TẮC PHÁP LÝ: Chặn dưới 15 tuổi
  if (age < 15) {
    throw new Error(`VI PHẠM BỘ LUẬT LAO ĐỘNG: Ứng viên mới ${age} tuổi (dưới 15 tuổi). Không được phép tuyển dụng và tạo hồ sơ lao động thời vụ!`);
  }

  // Cảnh báo dưới 18 tuổi
  const underageWarning = age < 18;

  // Nếu chưa có userId hoặc userId rỗng -> Tự động tạo tài khoản User cho nhân sự thời vụ
  if (!userId) {
    const cleanPhone = phone ? phone.replace(/\D/g, '') : '';
    const username = cleanPhone ? `tv_${cleanPhone}` : `nvtv_${Date.now()}`;
    let user = await User.findOne({ username });
    if (!user && phone) {
      user = await User.findOne({ phone });
    }
    if (!user) {
      user = await User.create({
        username,
        password: 'Password123@',
        role: 'SEASONAL_STAFF',
        fullname,
        phone,
        email: email || `${username}@lumina.local`,
        bankName,
        bankAccount: bankAccountNumber,
        status: 'ACTIVE'
      });
    }
    userId = user._id;
  }

  let profile = await SeasonalStaffProfile.findOne({ userId });
  if (!profile && cccdNumber) {
    profile = await SeasonalStaffProfile.findOne({ cccdNumber });
  }

  if (!profile) {
    const count = await SeasonalStaffProfile.countDocuments();
    const staffCode = `NVTV-${today.getFullYear()}-${String(count + 1).padStart(3, '0')}`;

    profile = new SeasonalStaffProfile({
      userId,
      staffCode,
      fullname,
      phone,
      email,
      birthDate: bDate,
      age,
      underageWarning,
      cccdNumber,
      cccdIssueDate,
      cccdIssuePlace,
      cccdFrontUrl,
      cccdBackUrl,
      personalTaxId,
      hasIncomeCommitment,
      incomeCommitmentFileUrl,
      incomeCommitmentExpiry,
      bankName,
      bankAccountNumber,
      bankAccountHolder: bankAccountHolder || fullname,
      faceConsent,
      faceConsentDate: faceConsent ? today : null,
      skills,
      primaryRole
    });
  } else {
    profile.fullname = fullname;
    profile.phone = phone;
    if (email) profile.email = email;
    profile.birthDate = bDate;
    profile.age = age;
    profile.underageWarning = underageWarning;
    profile.cccdNumber = cccdNumber;
    if (cccdIssueDate) profile.cccdIssueDate = cccdIssueDate;
    if (cccdIssuePlace) profile.cccdIssuePlace = cccdIssuePlace;
    if (cccdFrontUrl) profile.cccdFrontUrl = cccdFrontUrl;
    if (cccdBackUrl) profile.cccdBackUrl = cccdBackUrl;
    profile.personalTaxId = personalTaxId;
    profile.hasIncomeCommitment = hasIncomeCommitment;
    if (incomeCommitmentFileUrl) profile.incomeCommitmentFileUrl = incomeCommitmentFileUrl;
    if (incomeCommitmentExpiry) profile.incomeCommitmentExpiry = incomeCommitmentExpiry;
    profile.bankName = bankName;
    profile.bankAccountNumber = bankAccountNumber;
    profile.bankAccountHolder = bankAccountHolder || fullname;
    profile.faceConsent = faceConsent;
    if (faceConsent && !profile.faceConsentDate) profile.faceConsentDate = today;
    profile.skills = skills;
    profile.primaryRole = primaryRole;
  }

  await profile.save();

  // Đảm bảo user có role SEASONAL_STAFF
  await User.findByIdAndUpdate(userId, { 
    role: 'SEASONAL_STAFF', 
    fullname, 
    phone,
    status: 'ACTIVE'
  });

  return profile;
}

// Thêm hợp đồng lao động mới cho nhân sự thời vụ gắn với sự kiện
async function addStaffContract({
  userId,
  eventId,
  eventTitle,
  contractType = 'DEFINITE_TERM',
  startDate,
  endDate,
  fileUrl = '',
  fileName = ''
}) {
  const profile = await SeasonalStaffProfile.findOne({ userId });
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhân sự thời vụ!');

  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffDays = Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24)) + 1;

  // Tự động phân loại thời hạn hợp đồng
  let durationCategory = 'LESS_THAN_1_MONTH';
  if (diffDays >= 90) {
    durationCategory = '3_MONTHS_OR_MORE';
  } else if (diffDays >= 30) {
    durationCategory = 'FROM_1_TO_3_MONTHS';
  }

  const contractCode = `HDLD-${profile.staffCode}-${profile.contracts.length + 1}`;

  profile.contracts.push({
    contractCode,
    eventId,
    eventTitle,
    contractType,
    startDate: start,
    endDate: end,
    fileUrl,
    fileName,
    durationCategory,
    totalDays: diffDays,
    status: 'ACTIVE'
  });

  // Cộng dồn tích lũy
  profile.totalWorkingDays += diffDays;
  if (contractType === 'DEFINITE_TERM') {
    profile.consecutiveContractsCount += 1;
    // Cảnh báo nếu đã ký từ 2 hợp đồng xác định thời hạn trở lên
    if (profile.consecutiveContractsCount >= 2) {
      profile.contractLimitWarning = true;
    }
  }

  await profile.save();
  return profile;
}

// ══════════════════════════════════════════════════════════
// 2. TẠO & PHÂN CÔNG CA LÀM VIỆC (SHIFT MANAGEMENT)
// ══════════════════════════════════════════════════════════
async function createShift({
  eventId,
  eventTitle,
  shiftName,
  position = 'USHER',
  zone = 'Sảnh chính',
  shiftDate,
  startTime,
  endTime,
  leaderId,
  leaderName,
  leaderPhone = '',
  requiredHeadcount = 5,
  standbyRatio = 0.2, // 20% dự bị
  hourlyRate = 35000,
  assignedStaff = [],
  notes = ''
}) {
  const start = new Date(startTime);
  const end = new Date(endTime);
  if (end <= start) {
    throw new Error('Giờ kết thúc ca phải sau giờ bắt đầu ca!');
  }

  const standbyHeadcount = Math.ceil(requiredHeadcount * standbyRatio);

  const shift = new Shift({
    eventId,
    eventTitle,
    shiftName,
    position,
    zone,
    shiftDate,
    startTime: start,
    endTime: end,
    leaderId,
    leaderName,
    leaderPhone,
    requiredHeadcount,
    standbyRatio,
    standbyHeadcount,
    hourlyRate,
    assignedStaff,
    notes
  });

  await shift.save();

  // Tự động tạo bản ghi ShiftAttendance ban đầu cho mỗi nhân sự được phân công
  for (const staff of assignedStaff) {
    const personalQrCode = `LUMINA-QR-${staff.staffId.toString()}-${shift._id.toString()}`;
    await ShiftAttendance.findOneAndUpdate(
      { shiftId: shift._id, staffId: staff.staffId },
      {
        shiftId: shift._id,
        eventId,
        eventTitle,
        shiftName,
        staffId: staff.staffId,
        staffName: staff.staffName,
        staffPhone: staff.staffPhone,
        personalQrCode,
        hourlyRate,
        scheduledHours: Number(((end - start) / (1000 * 60 * 60)).toFixed(1)),
        status: 'NOT_ARRIVED'
      },
      { upsert: true, new: true }
    );
  }

  return shift;
}

// ══════════════════════════════════════════════════════════
// 3. ĐIỂM DANH THEO CA: CHECK-IN & CHECK-OUT (BẢO VỆ CHẶT CHẼ)
// ══════════════════════════════════════════════════════════
async function recordCheckIn({
  shiftId,
  staffId,
  method = 'QR_SCAN', // 'QR_SCAN' | 'MANUAL_TICK' | 'FACE_RECOGNITION'
  verifiedBy,
  verifierName,
  manualReason = '',
  facePhoto = '',
  faceMatch = false,
  bypassWindowCheck = false
}) {
  const now = new Date();
  const shift = await Shift.findById(shiftId);
  if (!shift) throw new Error('Không tìm thấy ca làm việc!');

  // 1. Kiểm tra khung giờ của ca: Cho phép điểm danh vào sớm tối đa 45 phút và trễ tối đa 60 phút
  const shiftStart = new Date(shift.startTime);
  const shiftEnd = new Date(shift.endTime);
  
  const minAllowedTime = new Date(shiftStart.getTime() - 45 * 60 * 1000);
  const maxAllowedTime = new Date(shiftEnd.getTime() + 60 * 60 * 1000);

  if (!bypassWindowCheck && (now < minAllowedTime || now > maxAllowedTime)) {
    throw new Error(`NGOÀI KHUNG GIỜ QUY ĐỊNH! Ca làm bắt đầu lúc ${shiftStart.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}, chỉ được điểm danh vào trong khoảng từ ${minAllowedTime.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} đến ${maxAllowedTime.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}.`);
  }

  // 2. Chặn điểm danh trùng ca cùng giờ
  const overlappingAttendance = await ShiftAttendance.find({
    staffId,
    shiftId: { $ne: shiftId },
    status: 'CHECKED_IN'
  }).populate('shiftId');

  for (const item of overlappingAttendance) {
    if (item.shiftId) {
      const otherStart = new Date(item.shiftId.startTime);
      const otherEnd = new Date(item.shiftId.endTime);
      // Nếu 2 ca giao nhau về thời gian
      if (shiftStart < otherEnd && shiftEnd > otherStart) {
        throw new Error(`TRÙNG LỊCH CA LÀM VIỆC! Nhân sự này đang điểm danh ở ca "${item.shiftId.shiftName}" (${otherStart.toLocaleTimeString('vi-VN')} - ${otherEnd.toLocaleTimeString('vi-VN')}). Không thể điểm danh 2 ca cùng giờ!`);
      }
    }
  }

  // 3. Kiểm tra lý do nếu là tick tay
  if (method === 'MANUAL_TICK' && (!manualReason || manualReason.trim().length === 0)) {
    throw new Error('BẮT BUỘC NHẬP LÝ DO: Khi Trưởng ca tick tay điểm danh thủ công, phải ghi rõ lý do (ví dụ: Điện thoại nhân sự hết pin, camera quét mờ, thẻ QR bị hỏng)!');
  }

  // 4. Kiểm tra sự đồng ý và khuôn mặt nếu là Face Check-in (Mục 11 - Bước 9)
  if (method === 'FACE_RECOGNITION') {
    const profile = await SeasonalStaffProfile.findOne({ userId: staffId });
    if (profile && !profile.faceConsent) {
      profile.faceConsent = true;
      profile.faceConsentDate = now;
      await profile.save();
    }

    if (!facePhoto) {
      throw new Error('Bắt buộc phải có ảnh khuôn mặt khi thực hiện điểm danh bằng nhận diện khuôn mặt!');
    }

    // Quy tắc: Không khớp thì bắt buộc nhập lý do thủ công và lưu ảnh khuôn mặt
    if (faceMatch === false && (!manualReason || manualReason.trim().length === 0)) {
      throw new Error('Khuôn mặt không khớp: Bắt buộc phải nhập lý do giải trình thủ công để tiếp tục ghi nhận điểm danh!');
    }
  }

  // 5. Tính số phút trễ
  let lateMinutes = 0;
  if (now > shiftStart) {
    lateMinutes = Math.round((now - shiftStart) / (1000 * 60));
  }

  let record = await ShiftAttendance.findOne({ shiftId, staffId });
  if (!record) {
    const user = await User.findById(staffId);
    const personalQrCode = `LUMINA-QR-${staffId.toString()}-${shiftId.toString()}`;
    record = new ShiftAttendance({
      shiftId,
      eventId: shift.eventId,
      eventTitle: shift.eventTitle,
      shiftName: shift.shiftName,
      staffId,
      staffName: user?.fullname || 'Nhân sự thời vụ',
      staffPhone: user?.phone || '',
      personalQrCode,
      hourlyRate: shift.hourlyRate
    });
  }

  record.checkInTime = now;
  record.checkInMethod = method;
  record.checkInVerifiedBy = verifiedBy;
  record.checkInVerifierName = verifierName;
  record.checkInManualReason = manualReason;
  record.lateMinutes = lateMinutes;
  record.status = 'CHECKED_IN';
  if (facePhoto) {
    record.facePhoto = facePhoto;
    record.faceMatch = Boolean(faceMatch);
  }

  await record.save();

  // Đồng bộ sang StaffAssignment nếu có
  if (shift.eventId) {
    await StaffAssignment.updateMany(
      { eventId: shift.eventId, employeeId: staffId },
      {
        $set: {
          status: 'CHECKED_IN',
          checkInTime: now,
          facePhoto: facePhoto || '',
          faceMatch: Boolean(faceMatch),
          manualReason: manualReason || ''
        }
      }
    ).catch(() => {});
  }

  return record;
}

/**
 * Điểm danh khuôn mặt (Bước 9 - Mục 11)
 * Khớp thì nhận, không khớp thì bắt buộc nhập lý do thủ công và lưu ảnh khuôn mặt
 */
async function recordFaceCheckIn({
  shiftId,
  staffId,
  facePhoto,
  isMatch = true,
  manualReason = '',
  verifiedBy,
  verifierName,
  bypassWindowCheck = false
}) {
  return await recordCheckIn({
    shiftId,
    staffId,
    method: 'FACE_RECOGNITION',
    facePhoto,
    faceMatch: Boolean(isMatch),
    manualReason,
    verifiedBy,
    verifierName,
    bypassWindowCheck
  });
}

async function recordCheckOut({
  shiftId,
  staffId,
  method = 'QR_SCAN',
  verifiedBy,
  verifierName,
  manualReason = ''
}) {
  const now = new Date();
  const record = await ShiftAttendance.findOne({ shiftId, staffId });
  if (!record || !record.checkInTime) {
    throw new Error('Nhân sự chưa điểm danh vào (Check-in)! Không thể điểm danh ra.');
  }

  const shift = await Shift.findById(shiftId);
  const shiftEnd = new Date(shift?.endTime || now);

  if (method === 'MANUAL_TICK' && (!manualReason || manualReason.trim().length === 0)) {
    throw new Error('Bắt buộc nhập lý do khi tick tay điểm danh ra!');
  }

  let earlyLeaveMinutes = 0;
  if (now < shiftEnd) {
    earlyLeaveMinutes = Math.round((shiftEnd - now) / (1000 * 60));
  }

  // Tính giờ làm thực tế
  const actualWorkHours = Number(((now - new Date(record.checkInTime)) / (1000 * 60 * 60)).toFixed(2));
  const hourlyRate = record.hourlyRate || shift?.hourlyRate || 35000;
  const grossPay = Math.round(actualWorkHours * hourlyRate);

  // Áp dụng bộ quy tắc thuế & bảo hiểm động
  const rule = await getTaxInsuranceRule();
  const profile = await SeasonalStaffProfile.findOne({ userId: staffId });

  let taxDeduction = 0;
  // Nếu số tiền >= ngưỡng và KHÔNG có bản cam kết thu nhập thấp hợp lệ -> Gợi ý khấu trừ 10%
  if (grossPay >= rule.taxThresholdPerPayment && (!profile || !profile.hasIncomeCommitment)) {
    taxDeduction = Math.round(grossPay * (rule.taxRatePercent / 100));
  }

  // Khoản trả thêm thay cho BHXH/BHYT với HĐ dưới 1 tháng (Điều 168 BLLĐ)
  const insuranceAllowance = Math.round(grossPay * (rule.insuranceAllowancePercent / 100));
  const netPay = grossPay - taxDeduction + insuranceAllowance;

  record.checkOutTime = now;
  record.checkOutMethod = method;
  record.checkOutVerifiedBy = verifiedBy;
  record.checkOutVerifierName = verifierName;
  record.checkOutManualReason = manualReason;
  record.earlyLeaveMinutes = earlyLeaveMinutes;
  record.actualWorkHours = actualWorkHours;
  record.grossPay = grossPay;
  record.taxDeduction = taxDeduction;
  record.insuranceAllowance = insuranceAllowance;
  record.netPay = netPay;
  record.status = 'CHECKED_OUT';

  await record.save();
  return record;
}

// ══════════════════════════════════════════════════════════
// 4. ĐIỀU CHỈNH BẢN GHI ĐIỂM DANH (AUDIT TRAIL BẤT BIẾN)
// ══════════════════════════════════════════════════════════
async function adjustAttendanceRecord({
  attendanceId,
  newCheckInTime,
  newCheckOutTime,
  newActualHours,
  reason,
  adjustedBy,
  adjusterName
}) {
  if (!reason || reason.trim().length === 0) {
    throw new Error('QUY TẮC BẢO MẬT: Bắt buộc phải nhập lý do điều chỉnh công để lưu vào nhật ký kiểm toán!');
  }

  const record = await ShiftAttendance.findById(attendanceId);
  if (!record) throw new Error('Không tìm thấy bản ghi điểm danh!');

  const oldCheckIn = record.checkInTime;
  const oldCheckOut = record.checkOutTime;
  const oldActualHours = record.actualWorkHours;

  const adjCheckIn = newCheckInTime ? new Date(newCheckInTime) : oldCheckIn;
  const adjCheckOut = newCheckOutTime ? new Date(newCheckOutTime) : oldCheckOut;
  const finalHours = newActualHours != null 
    ? Number(newActualHours) 
    : (adjCheckIn && adjCheckOut ? Number(((adjCheckOut - adjCheckIn) / (1000 * 60 * 60)).toFixed(2)) : (record.actualWorkHours || 0));

  const grossPay = Math.round(finalHours * (record.hourlyRate || 35000));
  const rule = await getTaxInsuranceRule();
  const profile = await SeasonalStaffProfile.findOne({ userId: record.staffId });

  let taxDeduction = 0;
  if (grossPay >= rule.taxThresholdPerPayment && (!profile || !profile.hasIncomeCommitment)) {
    taxDeduction = Math.round(grossPay * (rule.taxRatePercent / 100));
  }
  const insuranceAllowance = Math.round(grossPay * (rule.insuranceAllowancePercent / 100));
  const netPay = grossPay - taxDeduction + insuranceAllowance;

  // LƯU BẢN GHI ĐIỀU CHỈNH VÀO MẢNG ADJUSTMENTS (KHÔNG GHI ĐÈ XÓA DẤU VẾT)
  record.adjustments.push({
    adjustedBy: adjustedBy || record.staffId,
    adjusterName: adjusterName || 'Trưởng ca hiện trường',
    adjustedAt: new Date(),
    oldCheckIn,
    newCheckIn: adjCheckIn,
    oldCheckOut,
    newCheckOut: adjCheckOut,
    oldActualHours,
    newActualHours: finalHours,
    reason,
    approvedBy: adjustedBy
  });

  record.checkInTime = adjCheckIn;
  record.checkOutTime = adjCheckOut;
  record.actualWorkHours = finalHours;
  record.grossPay = grossPay;
  record.taxDeduction = taxDeduction;
  record.insuranceAllowance = insuranceAllowance;
  record.netPay = netPay;
  record.status = 'ADJUSTED';

  await record.save();
  return record;
}

// ══════════════════════════════════════════════════════════
// 5. TRƯỞNG CA DUYỆT CÔNG CUỐI CA & CHẤM ĐIỂM ĐÁNH GIÁ
// ══════════════════════════════════════════════════════════
async function approveShiftAndRateStaff({
  attendanceId,
  approvedBy,
  approverName,
  finalHours,
  notes = '',
  rating: { score = 5, punctuality = 5, attitude = 5, performance = 5, feedback = '' } = {}
}) {
  const record = await ShiftAttendance.findById(attendanceId);
  if (!record) throw new Error('Không tìm thấy bản ghi điểm danh!');

  const approvedHours = finalHours != null ? Number(finalHours) : record.actualWorkHours;
  const grossPay = Math.round(approvedHours * (record.hourlyRate || 35000));
  const rule = await getTaxInsuranceRule();
  const profile = await SeasonalStaffProfile.findOne({ userId: record.staffId });

  let taxDeduction = 0;
  if (grossPay >= rule.taxThresholdPerPayment && (!profile || !profile.hasIncomeCommitment)) {
    taxDeduction = Math.round(grossPay * (rule.taxRatePercent / 100));
  }
  const insuranceAllowance = Math.round(grossPay * (rule.insuranceAllowancePercent / 100));
  const netPay = grossPay - taxDeduction + insuranceAllowance;

  record.actualWorkHours = approvedHours;
  record.grossPay = grossPay;
  record.taxDeduction = taxDeduction;
  record.insuranceAllowance = insuranceAllowance;
  record.netPay = netPay;
  record.status = 'APPROVED';

  record.shiftLeaderApproval = {
    isApproved: true,
    approvedBy,
    approverName,
    approvedAt: new Date(),
    finalHours: approvedHours,
    notes
  };

  record.rating = {
    score,
    punctuality,
    attitude,
    performance,
    feedback,
    ratedBy: approvedBy,
    raterName: approverName,
    ratedAt: new Date()
  };

  await record.save();

  // Cập nhật điểm trung bình của nhân sự thời vụ
  if (profile) {
    const allApproved = await ShiftAttendance.find({ staffId: record.staffId, 'rating.score': { $exists: true } });
    const totalScore = allApproved.reduce((sum, item) => sum + (item.rating?.score || 5), 0);
    profile.averageRating = Number((totalScore / allApproved.length).toFixed(1));
    profile.totalShiftsCompleted += 1;
    await profile.save();
  }

  return record;
}

// ══════════════════════════════════════════════════════════
// 6. KHÓA TỰ ĐỘNG TÀI KHOẢN KHI ĐÃ NGHỈ HOẶC SỰ KIỆN ĐÓNG
// ══════════════════════════════════════════════════════════
async function terminateSeasonalStaff(userId, reason = 'Kết thúc hợp đồng') {
  await User.findByIdAndUpdate(userId, { status: 'LOCKED' });
  await SeasonalStaffProfile.findOneAndUpdate(
    { userId },
    { 
      workStatus: 'TERMINATED',
      terminatedReason: reason,
      terminatedAt: new Date()
    }
  );
  return { success: true, message: 'Đã khóa tài khoản nhân sự thời vụ thành công.' };
}

// ══════════════════════════════════════════════════════════
// 7. CẬP NHẬT QUY TẮC THUẾ & BẢO HIỂM (DO TÀI CHÍNH QUẢN LÝ)
// ══════════════════════════════════════════════════════════
async function updateTaxInsuranceRule({
  taxThresholdPerPayment,
  taxRatePercent,
  insuranceAllowancePercent,
  updatedBy,
  updaterName,
  reason = 'Điều chỉnh theo chính sách thuế và BHXH mới'
}) {
  let rule = await getTaxInsuranceRule();

  rule.history.push({
    changedBy: updatedBy,
    changerName: updaterName,
    changedAt: new Date(),
    oldTaxThreshold: rule.taxThresholdPerPayment,
    newTaxThreshold: taxThresholdPerPayment,
    oldTaxRate: rule.taxRatePercent,
    newTaxRate: taxRatePercent,
    oldInsuranceAllowance: rule.insuranceAllowancePercent,
    newInsuranceAllowance: insuranceAllowancePercent,
    reason
  });

  rule.taxThresholdPerPayment = taxThresholdPerPayment;
  rule.taxRatePercent = taxRatePercent;
  rule.insuranceAllowancePercent = insuranceAllowancePercent;
  rule.updatedBy = updatedBy;
  rule.updaterName = updaterName;

  await rule.save();
  return rule;
}

// Thêm hợp đồng lao động theo profileId (gọi từ frontend)
async function addContractToStaff(profileId, input) {
  let profile = await SeasonalStaffProfile.findById(profileId);
  if (!profile) {
    profile = await SeasonalStaffProfile.findOne({ userId: profileId });
  }
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhân sự thời vụ!');

  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  const diffDays = Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24)) + 1;

  let durationCategory = 'LESS_THAN_1_MONTH';
  if (diffDays >= 90) {
    durationCategory = '3_MONTHS_OR_MORE';
  } else if (diffDays >= 30) {
    durationCategory = 'FROM_1_TO_3_MONTHS';
  }

  const contractCode = `HDLD-${profile.staffCode}-${profile.contracts.length + 1}`;

  profile.contracts.push({
    contractCode,
    eventId: input.eventId || profile._id,
    eventTitle: input.eventTitle || 'Hợp Đồng Sự Kiện',
    contractType: input.contractType || 'DEFINITE_TERM',
    startDate: start,
    endDate: end,
    fileUrl: input.fileUrl || '',
    fileName: input.fileName || 'HDLD.pdf',
    durationCategory,
    totalDays: diffDays,
    status: 'ACTIVE'
  });

  profile.totalWorkingDays += diffDays;
  if (input.contractType === 'DEFINITE_TERM') {
    profile.consecutiveContractsCount += 1;
    if (profile.consecutiveContractsCount >= 2) {
      profile.contractLimitWarning = true;
    }
  }

  await profile.save();
  return profile;
}

// Cập nhật cam kết thu nhập thấp Mẫu 08
async function updateTaxCommitmentForm08(profileId, input) {
  let profile = await SeasonalStaffProfile.findById(profileId);
  if (!profile) {
    profile = await SeasonalStaffProfile.findOne({ userId: profileId });
  }
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhân sự thời vụ!');

  profile.hasIncomeCommitment = true;
  profile.incomeCommitmentFileUrl = input.fileUrl || profile.incomeCommitmentFileUrl;
  if (input.validUntil) {
    profile.incomeCommitmentExpiry = new Date(input.validUntil);
  }
  if (input.taxCode) {
    profile.personalTaxId = input.taxCode;
  }
  await profile.save();
  return profile;
}

// Cập nhật trạng thái nhân sự (Hoạt động / Đã nghỉ)
async function updateStaffStatus(profileId, status, reason = '') {
  let profile = await SeasonalStaffProfile.findById(profileId);
  if (!profile) {
    profile = await SeasonalStaffProfile.findOne({ userId: profileId });
  }
  if (!profile) throw new Error('Không tìm thấy hồ sơ nhân sự thời vụ!');

  profile.workStatus = status;
  if (status === 'TERMINATED') {
    profile.terminatedReason = reason;
    profile.terminatedAt = new Date();
    // Tuân thủ Nghị định 13/2023/NĐ-CP: Xóa vĩnh viễn dữ liệu sinh trắc học khuôn mặt khi khóa tài khoản
    await User.findByIdAndUpdate(profile.userId, { 
      status: 'LOCKED',
      faceDescriptor: [],
      faceEnrolled: false,
      faceApprovalStatus: 'DELETED'
    });
    try {
      const UserFace = require('../models/UserFace');
      await UserFace.deleteMany({ userId: profile.userId });
    } catch (_) {}
  } else if (status === 'ACTIVE') {
    profile.terminatedReason = '';
    await User.findByIdAndUpdate(profile.userId, { status: 'ACTIVE' });
  }
  await profile.save();
  return profile;
}

module.exports = {
  getTaxInsuranceRule,
  createOrUpdateSeasonalStaffProfile,
  addStaffContract,
  addContractToStaff,
  updateTaxCommitmentForm08,
  updateStaffStatus,
  createShift,
  recordCheckIn,
  recordFaceCheckIn,
  recordCheckOut,
  adjustAttendanceRecord,
  approveShiftAndRateStaff,
  terminateSeasonalStaff,
  updateTaxInsuranceRule
};

