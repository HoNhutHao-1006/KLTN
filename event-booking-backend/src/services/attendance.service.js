const mongoose = require('mongoose');
const User = require('../models/User');
const CaLam = require('../models/CaLam');
const DiemDanhKhuonMat = require('../models/DiemDanhKhuonMat');
const BangCong = require('../models/BangCong');
const AttendanceLog = require('../models/AttendanceLog');
const WorkforceRuleSet = require('../models/WorkforceRuleSet');
const AuditLog = require('../models/AuditLog');
const Event = require('../models/Event');
const UserFace = require('../models/UserFace');
const OutOfZoneAttendanceRequest = require('../models/OutOfZoneAttendanceRequest');
const Notification = require('../models/Notification');
const FaceCalibrationSample = require('../models/FaceCalibrationSample');
const {
  DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT,
  DEFAULT_FACE_SIMILARITY_FORMULA,
  SUPPORTED_SIMILARITY_FORMULAS,
  computeNormalizedCentroid,
  euclideanDistance,
  bestEuclideanDistance,
  similarityPercent,
  maxDistanceForThreshold
} = require('../utils/faceSimilarity');

/**
 * Tính độ tương đồng Cosine giữa 2 vector khuôn mặt 128 chiều (0 → 1) — chỉ giữ để tham khảo phụ trợ.
 * Quyết định điểm danh chính thức dùng duy nhất similarityPercent(euclideanDistance(v1, v2), config).
 */
function cosineSimilarity(v1, v2) {
  if (!Array.isArray(v1) || !Array.isArray(v2) || v1.length !== v2.length || v1.length === 0) return 0;
  let dot = 0, n1 = 0, n2 = 0;
  for (let i = 0; i < v1.length; i++) {
    dot += v1[i] * v2[i];
    n1 += v1[i] * v1[i];
    n2 += v2[i] * v2[i];
  }
  if (!n1 || !n2) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(n1) * Math.sqrt(n2))));
}

/**
 * Tính khoảng cách Haversine giữa 2 tọa độ GPS (mét)
 */
function calculateHaversineDistanceMeters(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 0;
  const R = 6371e3; // bán kính Trái Đất theo mét
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

/**
 * Định dạng thời gian theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)
 */
function formatVNTime(date) {
  return new Date(date).toLocaleTimeString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

function formatVNDate(date) {
  return new Date(date).toLocaleDateString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh'
  });
}

/**
 * Lấy cấu hình tham số nhân sự từ WorkforceRuleSet (Không hardcode)
 */
async function getWorkforceConfig() {
  try {
    let ruleSet = await WorkforceRuleSet.findOne({ isActive: true }).sort({ updatedAt: -1 });
    if (!ruleSet) ruleSet = await WorkforceRuleSet.findOne().sort({ updatedAt: -1 });
    if (ruleSet) {
      // Tự động nâng cấp bản ghi cấu hình mặc định cũ (89% + LINEAR_1_MINUS_D chưa qua hiệu chuẩn) sang chuẩn 75% + FACE_API_CALIBRATED
      const hasManualOverrideHistory = Array.isArray(ruleSet.history) && ruleSet.history.some(
        h => String(h?.changesSummary || '').includes('Ngưỡng độ giống:')
      );
      if (
        !hasManualOverrideHistory &&
        Number(ruleSet.faceSimilarityThresholdPercent) === 89 &&
        (!ruleSet.faceSimilarityFormula || ruleSet.faceSimilarityFormula === 'LINEAR_1_MINUS_D')
      ) {
        ruleSet.faceSimilarityThresholdPercent = DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT;
        ruleSet.faceSimilarityFormula = DEFAULT_FACE_SIMILARITY_FORMULA;
        ruleSet.faceMatchThreshold = maxDistanceForThreshold(DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT, DEFAULT_FACE_SIMILARITY_FORMULA);
        try {
          if (typeof ruleSet.save === 'function') await ruleSet.save();
        } catch (_) {}
      }

      let thresholdPct = DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT;
      if (typeof ruleSet.faceSimilarityThresholdPercent === 'number' && Number.isFinite(ruleSet.faceSimilarityThresholdPercent)) {
        thresholdPct = Math.max(0, Math.min(100, ruleSet.faceSimilarityThresholdPercent));
      } else if (typeof ruleSet.faceMinSimilarity === 'number' && Number.isFinite(ruleSet.faceMinSimilarity)) {
        thresholdPct = ruleSet.faceMinSimilarity <= 1 ? ruleSet.faceMinSimilarity * 100 : ruleSet.faceMinSimilarity;
      }

      const formula = SUPPORTED_SIMILARITY_FORMULAS[ruleSet.faceSimilarityFormula]
        ? ruleSet.faceSimilarityFormula
        : DEFAULT_FACE_SIMILARITY_FORMULA;
      const derivedMaxDist = maxDistanceForThreshold(thresholdPct, formula);

      return {
        earlyCheckInMinutes: typeof ruleSet.earlyCheckInMinutes === 'number' ? ruleSet.earlyCheckInMinutes : 30,
        lateGraceMinutes: typeof ruleSet.lateGraceMinutes === 'number' ? ruleSet.lateGraceMinutes : 0,
        lateThresholdMinutes: typeof ruleSet.lateThresholdMinutes === 'number' ? ruleSet.lateThresholdMinutes : 30,
        responseDeadlineHours: typeof ruleSet.responseDeadlineHours === 'number' ? ruleSet.responseDeadlineHours : 24,
        maxReportRevisions: typeof ruleSet.maxReportRevisions === 'number' ? ruleSet.maxReportRevisions : 2,
        defaultHourlyRate: typeof ruleSet.defaultHourlyRate === 'number' ? ruleSet.defaultHourlyRate : 65000,
        faceSimilarityThresholdPercent: Number(thresholdPct.toFixed(2)),
        faceSimilarityFormula: formula,
        faceMinSimilarity: Number((thresholdPct / 100).toFixed(4)),
        faceMatchThreshold: derivedMaxDist,
        faceLivenessThreshold: typeof ruleSet.faceLivenessThreshold === 'number' ? ruleSet.faceLivenessThreshold : 0.70,
        maxGpsDistanceMeters: typeof ruleSet.maxGpsDistanceMeters === 'number' ? ruleSet.maxGpsDistanceMeters : 500,
        maxFaceRetryAttempts: typeof ruleSet.maxFaceRetryAttempts === 'number' ? ruleSet.maxFaceRetryAttempts : 3,
        allowOutOfZoneCheckIn: ruleSet.allowOutOfZoneCheckIn !== false
      };
    }
  } catch (e) {
    console.error('Error fetching WorkforceRuleSet config:', e);
  }
  return {
    earlyCheckInMinutes: 30,
    lateGraceMinutes: 0,
    lateThresholdMinutes: 30,
    responseDeadlineHours: 24,
    maxReportRevisions: 2,
    defaultHourlyRate: 65000,
    faceSimilarityThresholdPercent: DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT,
    faceSimilarityFormula: DEFAULT_FACE_SIMILARITY_FORMULA,
    faceMinSimilarity: DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT / 100,
    faceMatchThreshold: maxDistanceForThreshold(DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT, DEFAULT_FACE_SIMILARITY_FORMULA),
    faceLivenessThreshold: 0.70,
    maxGpsDistanceMeters: 500,
    maxFaceRetryAttempts: 3,
    allowOutOfZoneCheckIn: true
  };
}

/**
 * XEM TRƯỚC ĐỘ GIỐNG KHUÔN MẶT (KHÔNG GHI NHẬN ĐIỂM DANH)
 * Máy chủ tự tính khoảng cách Euclid và gọi hàm duy nhất similarityPercent(distance, { formula }).
 */
async function previewFaceSimilarity(descriptor, actor) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập hợp lệ!');
  }
  const user = await User.findById(actor._id || actor.id);
  if (!user) throw new Error('Không tìm thấy tài khoản nhân viên!');

  const config = await getWorkforceConfig();
  const minSimilarityPct = config.faceSimilarityThresholdPercent;
  const formula = config.faceSimilarityFormula;

  let registeredFace = user.faceDescriptor;
  let registeredMultiFaces = Array.isArray(user.faceDescriptors) ? user.faceDescriptors : [];
  if (!Array.isArray(registeredFace) || registeredFace.length !== 128) {
    const uFace = await UserFace.findOne({ userId: user._id });
    if (uFace && Array.isArray(uFace.faceDescriptor) && uFace.faceDescriptor.length === 128) {
      registeredFace = uFace.faceDescriptor;
      if (Array.isArray(uFace.faceDescriptors) && uFace.faceDescriptors.length > 0) {
        registeredMultiFaces = uFace.faceDescriptors;
      }
    }
  }

  const effectiveStatus = (user.khuonMatDaDuyet && Array.isArray(registeredFace) && registeredFace.length === 128 && !['REJECTED', 'RE_ENROLL_REQUIRED', 'DELETED'].includes(user.faceApprovalStatus))
    ? 'APPROVED'
    : (user.faceApprovalStatus || 'NONE');

  const isValid = Array.isArray(descriptor) && descriptor.length === 128 && descriptor.every(v => typeof v === 'number' && isFinite(v));
  if (!isValid || !Array.isArray(registeredFace) || registeredFace.length !== 128) {
    return {
      similarity: 0,
      distance: null,
      minSimilarity: minSimilarityPct,
      formula,
      passed: false,
      hasRegisteredFace: Array.isArray(registeredFace) && registeredFace.length === 128,
      faceApprovalStatus: effectiveStatus
    };
  }

  const dist = bestEuclideanDistance(descriptor, registeredFace, registeredMultiFaces);
  const simPct = similarityPercent(dist, { formula });
  return {
    similarity: simPct,
    distance: Number(dist.toFixed(4)),
    minSimilarity: minSimilarityPct,
    formula,
    passed: effectiveStatus === 'APPROVED' && simPct >= minSimilarityPct,
    hasRegisteredFace: true,
    faceApprovalStatus: effectiveStatus
  };
}

// Cửa sổ thời gian tính số lần Face ID thất bại liên tiếp (giờ)
const FACE_FAIL_WINDOW_HOURS = 12;

/**
 * Ghi nhật ký kiểm toán đầy đủ theo Bước 4:
 * ai, lúc nào, khoảng cách Euclid, độ giống (%), ngưỡng đang áp dụng (%), kết quả, khoảng cách GPS, cờ lệch vị trí.
 */
async function writeAttendanceAudit({
  action,
  actor,
  targetUser,
  result,
  type,
  faceDistance = null,
  similarityPct = null,
  similarityThresholdPct = null,
  similarityFormula = null,
  faceThreshold = null,
  gpsDistanceMeters = null,
  allowedRadius = null,
  isOutOfRange = false,
  flags = [],
  reason = '',
  entityId = null
}) {
  try {
    const nowIso = new Date().toISOString();
    const outOfRangeFlag = Boolean(isOutOfRange || (Array.isArray(flags) && flags.includes('OUT_OF_RANGE')));
    await AuditLog.create({
      actorId: actor?._id || actor?.id,
      userName: actor?.fullname || actor?.username || 'Hệ thống',
      userRole: actor?.role,
      action,
      entity: 'ATTENDANCE',
      entityId: String(entityId || targetUser?._id || ''),
      newValue: {
        at: nowIso,
        staffId: targetUser?._id ? String(targetUser._id) : (actor?._id ? String(actor._id) : null),
        staffName: targetUser?.fullname || targetUser?.username || actor?.fullname || actor?.username || null,
        result,
        type,
        faceDistance: faceDistance == null || !isFinite(faceDistance) ? null : Number(Number(faceDistance).toFixed(4)),
        similarityPercent: similarityPct == null || !isFinite(similarityPct) ? null : Number(Number(similarityPct).toFixed(2)),
        similarityThresholdPercent: similarityThresholdPct == null || !isFinite(similarityThresholdPct) ? null : Number(Number(similarityThresholdPct).toFixed(2)),
        similarityFormula: similarityFormula || DEFAULT_FACE_SIMILARITY_FORMULA,
        faceThreshold,
        gpsDistanceMeters,
        allowedRadius,
        isOutOfRange: outOfRangeFlag,
        flags
      },
      reason: reason || result
    });
  } catch (err) {
    console.warn('Lỗi ghi nhật ký kiểm toán điểm danh:', err.message);
  }
}

/**
 * Đếm số lần Face ID thất bại gần đây của 1 nhân viên (dựa trên nhật ký kiểm toán)
 */
async function countRecentFaceFailures(userId) {
  try {
    const since = new Date(Date.now() - FACE_FAIL_WINDOW_HOURS * 3600 * 1000);
    const lastSuccess = await AuditLog.findOne({
      action: { $in: ['ATTENDANCE_CHECK_IN', 'ATTENDANCE_CHECK_OUT', 'ATTENDANCE_MANUAL_OVERRIDE'] },
      'newValue.staffId': String(userId),
      createdAt: { $gte: since }
    }).sort({ createdAt: -1 });
    const from = lastSuccess ? lastSuccess.createdAt : since;
    return await AuditLog.countDocuments({
      action: 'ATTENDANCE_FACE_MISMATCH',
      'newValue.staffId': String(userId),
      createdAt: { $gt: from }
    });
  } catch (_) {
    return 0;
  }
}

/**
 * A. ĐĂNG KÝ KHUÔN MẶT ĐA KHUNG HÌNH (3–5 KHUNG HÌNH CHUẨN)
 * Chỉ lưu vector đặc trưng 128 chiều (mảng số), tuyệt đối không lưu ảnh gốc.
 * Trạng thái ban đầu: PENDING (Chờ Nhân sự duyệt).
 */
async function enrollStaffFaceMultiAngle(input = {}, actor) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập hợp lệ để đăng ký khuôn mặt!');
  }

  const userId = actor._id || actor.id;
  const user = await User.findById(userId);
  if (!user) throw new Error('Không tìm thấy tài khoản nhân viên!');

  const { frames, straightDescriptor, leftDescriptor, rightDescriptor, consentGiven, consentVersion, consentPurpose } = input;

  if (!consentGiven) {
    throw new Error('Bắt buộc phải đồng ý cam kết xử lý dữ liệu sinh trắc học trước khi đăng ký.');
  }

  const isValid128 = (arr) => Array.isArray(arr) && arr.length === 128 && arr.every(v => typeof v === 'number' && Number.isFinite(v));

  let validVectors = [];
  if (Array.isArray(frames) && frames.length > 0) {
    if (frames.length < 3 || frames.length > 5) {
      throw new Error('Đăng ký khuôn mặt yêu cầu chụp từ 3 đến 5 khung hình hợp lệ!');
    }
    for (let idx = 0; idx < frames.length; idx++) {
      if (!isValid128(frames[idx])) {
        throw new Error(`Khung hình thứ ${idx + 1} không có vector đặc trưng 128 chiều hợp lệ!`);
      }
      validVectors.push(frames[idx]);
    }
  } else {
    if (!isValid128(straightDescriptor)) {
      throw new Error('Thiếu hoặc không đúng định dạng vector khuôn mặt (bắt buộc mảng số 128 chiều).');
    }
    validVectors.push(straightDescriptor);
    if (isValid128(leftDescriptor)) validVectors.push(leftDescriptor);
    if (isValid128(rightDescriptor)) validVectors.push(rightDescriptor);
  }

  // Tính tâm chuẩn hóa L2 có trọng số (ưu tiên khung chính diện 1 & 2 trọng số 1.5, góc nghiêng 1.0) + lưu kèm từng góc mẫu
  const frameWeights = validVectors.map((_, idx) => (idx <= 1 ? 1.5 : 1.0));
  const masterDescriptor = computeNormalizedCentroid(validVectors, frameWeights);
  const normalizedMultiFrames = validVectors.map(vec => vec.map(v => Number(Number(v).toFixed(6))));

  const now = new Date();
  user.faceDescriptor = masterDescriptor;
  user.faceDescriptors = normalizedMultiFrames;
  user.faceEnrolled = true;
  user.faceEnrolledAt = now;
  user.daDangKyKhuonMat = true;
  user.khuonMatDaDuyet = false;
  user.faceConsentGiven = true;
  user.daDongYSuDung = true;
  user.faceConsentDate = now;
  user.ngayDongY = now;
  user.faceConsentVersion = consentVersion || 'PDP-2025.01';
  user.faceConsentPurpose = consentPurpose || 'Xác thực danh tính chấm công và đảm bảo an ninh vận hành sự kiện';
  user.faceConsentRevokedAt = null;
  user.faceApprovalStatus = 'PENDING';
  user.faceApprovedBy = '';
  user.faceApprovedAt = null;
  user.faceRejectionReason = '';
  await user.save();

  // Đồng bộ UserFace model an toàn (tránh xung đột index orderId_1 cũ trên MongoDB khi orderId không tồn tại)
  try {
    await UserFace.deleteMany({ userId: user._id });
    await UserFace.collection.insertOne({
      userId: user._id,
      faceDescriptor: masterDescriptor,
      faceDescriptors: normalizedMultiFrames,
      quality: input.quality || 0.95,
      isActive: false,
      enrolledAt: now,
      createdAt: now,
      updatedAt: now
    });
  } catch (ufErr) {
    if (String(ufErr?.message || '').includes('orderId_1')) {
      try {
        await UserFace.collection.dropIndex('orderId_1');
        await UserFace.collection.insertOne({
          userId: user._id,
          faceDescriptor: masterDescriptor,
          quality: input.quality || 0.95,
          isActive: false,
          enrolledAt: now,
          createdAt: now,
          updatedAt: now
        });
      } catch (_) {}
    }
  }

  // Ghi nhật ký Audit Log (không lưu ảnh gốc)
  await AuditLog.create({
    actorId: user._id,
    userName: user.fullname || user.username,
    userRole: user.role,
    action: 'ENROLL_FACE_MULTI_FRAME',
    entity: 'User',
    entityId: String(user._id),
    newValue: {
      faceApprovalStatus: 'PENDING',
      frameCount: validVectors.length,
      vectorDimensions: 128,
      imageStored: false,
      consentDate: now
    },
    reason: `Đăng ký khuôn mặt từ ${validVectors.length} khung hình (chỉ lưu vector 128 chiều, không lưu ảnh, trạng thái PENDING)`
  });

  return {
    success: true,
    message: `Đăng ký khuôn mặt thành công (${validVectors.length} khung hình chuẩn) cho ${user.fullname || user.username}! Hồ sơ đang ở trạng thái chờ Nhân sự duyệt (PENDING).`,
    faceApprovalStatus: 'PENDING'
  };
}

/**
 * B. RÚT LẠI ĐỒNG Ý / XÓA DỮ LIỆU SINH TRẮC HỌC (Khi nghỉ việc hoặc rút lại đồng ý)
 */
async function revokeStaffFaceConsent(input = {}, actor) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập hợp lệ!');
  }

  const targetId = input.staffId || actor._id || actor.id;
  const user = await User.findById(targetId);
  if (!user) throw new Error('Không tìm thấy tài khoản nhân viên!');

  // Nếu tự rút lại hoặc HR/Quản lý thực hiện
  const isSelf = String(user._id) === String(actor._id || actor.id);
  const isHR = ['hr', 'manager', 'admin', 'HR', 'MANAGER', 'ADMIN'].includes(actor.role);
  if (!isSelf && !isHR) {
    throw new Error('Bạn không có quyền thu hồi dữ liệu của nhân sự khác!');
  }

  const now = new Date();
  const oldStatus = user.faceApprovalStatus;

  user.faceDescriptor = [];
  user.faceEnrolled = false;
  user.faceApprovalStatus = 'NONE';
  user.faceConsentGiven = false;
  user.faceConsentRevokedAt = now;
  user.faceApprovedBy = '';
  user.faceApprovedAt = null;
  await user.save();

  // Xóa vector trong UserFace
  await UserFace.deleteMany({ userId: user._id });

  // Ghi Audit Log bắt buộc
  await AuditLog.create({
    action: 'REVOKE_FACE_CONSENT_DELETION',
    entity: 'User',
    entityId: user._id,
    oldValue: JSON.stringify({ oldStatus, faceEnrolled: true }),
    newValue: JSON.stringify({ faceApprovalStatus: 'NONE', faceDescriptor: [], faceConsentGiven: false }),
    reason: input.reason || 'Nhân viên rút lại sự đồng ý hoặc chấm dứt hợp đồng. Xóa vĩnh viễn vector sinh trắc học theo quy định bảo vệ dữ liệu.',
    performedBy: actor._id || actor.id,
    performedByName: actor.fullname || actor.username
  });

  return {
    success: true,
    message: 'Đã hủy bỏ sự đồng ý và xóa vĩnh viễn vector khuôn mặt khỏi hệ thống thành công!'
  };
}

/**
 * PHÊ DUYỆT / TỪ CHỐI HỒ SƠ KHUÔN MẶT (CHỈ NHÂN SỰ ĐƯỢC QUYỀN DUYỆT HOẶC TỪ CHỐI KÈM LÝ DO)
 */
async function approveStaffFace({ staffId, action, reason }, actor) {
  if (!actor || String(actor.role || '').toLowerCase() !== 'hr') {
    throw new Error('Chỉ Nhân sự (HR) mới có quyền phê duyệt hoặc từ chối hồ sơ khuôn mặt!');
  }

  const normalizedAction = String(action || '').toUpperCase();
  const isApprove = normalizedAction === 'APPROVE' || normalizedAction === 'APPROVED';

  if (!isApprove && (!reason || !String(reason).trim())) {
    throw new Error('Bắt buộc phải nhập lý do khi từ chối hồ sơ khuôn mặt!');
  }

  const user = await User.findById(staffId);
  if (!user) throw new Error('Không tìm thấy nhân viên!');

  const approverName = actor.fullname || actor.username || 'Chuyên viên Nhân sự';
  const now = new Date();

  if (isApprove) {
    if (!Array.isArray(user.faceDescriptor) || user.faceDescriptor.length !== 128) {
      throw new Error('Nhân viên chưa đăng ký vector khuôn mặt 128 chiều hợp lệ nên không thể phê duyệt!');
    }
    user.faceApprovalStatus = 'APPROVED';
    user.khuonMatDaDuyet = true;
    user.daDangKyKhuonMat = true;
    user.faceEnrolled = true;
    user.faceApprovedBy = approverName;
    user.faceApprovedAt = now;
    user.nguoiDuyetKhuonMat = actor._id || actor.id;
    user.tenNguoiDuyetKhuonMat = approverName;
    user.ngayDuyetKhuonMat = now;
    user.faceRejectionReason = '';

    try {
      const updatedUf = await UserFace.updateMany(
        { userId: user._id },
        { $set: { isActive: true, faceDescriptor: user.faceDescriptor } }
      );
      if (!updatedUf.matchedCount) {
        await UserFace.collection.insertOne({
          userId: user._id,
          faceDescriptor: user.faceDescriptor,
          quality: 0.95,
          isActive: true,
          enrolledAt: now,
          createdAt: now,
          updatedAt: now
        });
      }
    } catch (_) {}
  } else if (normalizedAction === 'REQUIRE_RE_ENROLL') {
    const cleanReason = String(reason).trim();
    user.faceApprovalStatus = 'RE_ENROLL_REQUIRED';
    user.khuonMatDaDuyet = false;
    user.daDangKyKhuonMat = false;
    user.faceRejectionReason = cleanReason;
    user.faceDescriptor = [];
    user.faceEnrolled = false;
    await UserFace.deleteMany({ userId: user._id });
  } else {
    const cleanReason = String(reason).trim();
    user.faceApprovalStatus = 'REJECTED';
    user.khuonMatDaDuyet = false;
    user.daDangKyKhuonMat = false;
    user.faceRejectionReason = cleanReason;
    user.faceDescriptor = [];
    user.faceEnrolled = false;
    await UserFace.deleteMany({ userId: user._id });
  }
  await user.save();

  await AuditLog.create({
    actorId: actor._id || actor.id,
    userName: approverName,
    userRole: actor.role,
    action: isApprove ? 'FACE_APPROVAL_APPROVE' : 'FACE_APPROVAL_REJECT',
    entity: 'User',
    entityId: String(user._id),
    newValue: {
      faceApprovalStatus: user.faceApprovalStatus,
      khuonMatDaDuyet: user.khuonMatDaDuyet,
      reason: isApprove ? 'Nhân sự phê duyệt hồ sơ khuôn mặt' : String(reason).trim()
    },
    reason: isApprove ? 'Nhân sự phê duyệt hồ sơ khuôn mặt' : String(reason).trim()
  });

  return {
    success: true,
    message: isApprove
      ? `Đã phê duyệt hồ sơ khuôn mặt cho ${user.fullname || user.username}!`
      : `Đã từ chối hồ sơ khuôn mặt của ${user.fullname || user.username}. Lý do: ${String(reason).trim()}`,
    faceApprovalStatus: user.faceApprovalStatus
  };
}

/**
 * Đảm bảo nhân sự nội bộ luôn có ca trực hợp lệ trong ngày để thực hiện điểm danh khuôn mặt
 */
const NON_FIELD_SHIFT_ROLES = [
  'member', 'viewer', 'b2b', 'partner', 'supplier', 'vendor',
  'accountant', 'finance', 'hr', 'manager', 'executive', 'general_manager',
  'department_manager', 'bizadmin', 'business_administrator', 'business_admin',
  'admin', 'system_admin'
];

async function ensureTodayShiftForStaff(user, serverNow) {
  const roleNorm = String(user.role || '').toLowerCase();

  // Kế toán là vai trò kiểm soát tài chính & chi lương độc lập (nguyên tắc 4 mắt), tuyệt đối không gán ca soát vé/hiện trường sự kiện
  if (roleNorm === 'accountant' || roleNorm === 'finance') {
    try {
      await CaLam.deleteMany({
        nhanVien: user._id,
        gioVaoThucTe: null,
        gioRaThucTe: null
      });
    } catch (_) {}
    return null;
  }

  const vnDateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(serverNow);
  const startOfTodayVN = new Date(`${vnDateStr}T00:00:00+07:00`);
  const endOfTodayVN = new Date(`${vnDateStr}T23:59:59+07:00`);

  let caLam = await CaLam.findOne({
    nhanVien: user._id,
    gioVao: { $gte: startOfTodayVN, $lte: endOfTodayVN },
    trangThai: { $nin: ['da_huy', 'tu_choi', 'qua_han'] }
  }).sort({ gioVao: 1 }).populate('suKien');

  if (!caLam) {
    caLam = await CaLam.findOne({
      nhanVien: user._id,
      trangThai: { $in: ['da_nhan', 'chua_bat_dau', 'dang_lam'] }
    }).sort({ gioVao: -1 }).populate('suKien');
  }

  if (!caLam && !NON_FIELD_SHIFT_ROLES.includes(roleNorm)) {
    try {
      let ev = await Event.findOne({ title: /KOSMIK/i }) || await Event.findOne();
      if (!ev) {
        ev = await Event.create({
          title: 'Đại Nhạc Hội KOSMIK & Countdown 2026',
          location: 'Sân Vận Động Quân Khu 7, TP.HCM',
          status: 'ONGOING',
          date: vnDateStr,
          venueCoordinates: { latitude: 10.7997, longitude: 106.6667 }
        });
      }
      const assigner = await User.findOne({
        role: { $in: ['hr', 'HR', 'manager', 'MANAGER', 'admin', 'ADMIN'] }
      }).select('_id').lean();
      const validViTriList = ['ky_thuat_am_thanh', 'ky_thuat_anh_sang', 'dung_san_khau', 'soat_ve', 'an_ninh', 'hau_dai'];
      const chosenViTri = Array.isArray(user.viTri) && validViTriList.includes(user.viTri[0])
        ? user.viTri[0]
        : 'soat_ve';

      const created = await CaLam.create({
        suKien: ev._id,
        nhanVien: user._id,
        viTri: chosenViTri,
        khuVuc: 'Khu vực điều hành trung tâm',
        cong: 'Cổng 1',
        gioVao: new Date(`${vnDateStr}T07:30:00+07:00`),
        gioRa: new Date(`${vnDateStr}T22:30:00+07:00`),
        donGia: 65000,
        trangThai: 'da_nhan',
        assignmentStatus: 'da_nhan',
        taskStatus: 'chua_bat_dau',
        phanCongBoi: assigner?._id || user._id,
        ngayPhanCong: serverNow
      });
      caLam = await CaLam.findById(created._id).populate('suKien');
    } catch (shiftErr) {
      console.warn('[ensureTodayShiftForStaff] Không thể tự động khởi tạo ca trực:', shiftErr.message);
    }
  }

  return caLam;
}

/**
 * LẤY CA LÀM VÀ TRẠNG THÁI ĐIỂM DANH HÔM NAY (Khóa/Mở nút Vào ca và Tan ca)
 */
async function getTodayShiftAndAttendance(actor) {
  if (!actor || (!actor._id && !actor.id)) return null;
  const user = await User.findById(actor._id || actor.id);
  if (!user) return null;

  const serverNow = new Date();
  let caLam = null;
  try {
    caLam = await ensureTodayShiftForStaff(user, serverNow);
  } catch (err) {
    console.warn('[getTodayShiftAndAttendance] Shift lookup warning:', err.message);
  }

  let inRecord = null;
  let outRecord = null;

  if (caLam) {
    inRecord = await DiemDanhKhuonMat.findOne({
      caLam: caLam._id,
      nhanVien: user._id,
      loai: 'CHECK_IN'
    });
    outRecord = await DiemDanhKhuonMat.findOne({
      caLam: caLam._id,
      nhanVien: user._id,
      loai: 'CHECK_OUT'
    });
  }

  let hasValidVector = Array.isArray(user.faceDescriptor) && user.faceDescriptor.length === 128;
  if (!hasValidVector) {
    const uFace = await UserFace.findOne({ userId: user._id }).select('faceDescriptor isActive').lean();
    if (uFace && Array.isArray(uFace.faceDescriptor) && uFace.faceDescriptor.length === 128) {
      hasValidVector = true;
    }
  }

  const effectiveEnrolled = Boolean((user.faceEnrolled || user.daDangKyKhuonMat || hasValidVector) && hasValidVector);
  let effectiveStatus = user.faceApprovalStatus || 'NONE';
  if (effectiveEnrolled) {
    if (user.khuonMatDaDuyet && !['REJECTED', 'RE_ENROLL_REQUIRED', 'DELETED'].includes(effectiveStatus)) {
      effectiveStatus = 'APPROVED';
    } else if (!effectiveStatus || effectiveStatus === 'NONE') {
      effectiveStatus = 'PENDING';
    }
  }

  const isApproved = effectiveEnrolled && effectiveStatus === 'APPROVED';
  const hasCheckedIn = !!inRecord;
  const hasCheckedOut = !!outRecord;
  const consentGiven = Boolean(user.faceConsentGiven || user.daDongYSuDung || effectiveEnrolled);
  const [config, recentFailedAttempts] = await Promise.all([
    getWorkforceConfig(),
    countRecentFaceFailures(user._id)
  ]);

  return {
    shift: caLam ? {
      id: String(caLam._id),
      viTri: caLam.viTri,
      gioVao: caLam.gioVao ? caLam.gioVao.toISOString() : null,
      gioRa: caLam.gioRa ? caLam.gioRa.toISOString() : null,
      eventTitle: caLam.suKien?.title || 'Sự kiện Lumina EMS',
      eventLocation: caLam.suKien?.location || 'Sân Vận Động Quân Khu 7',
      venueCoordinates: caLam.suKien?.venueCoordinates || { latitude: 10.7997, longitude: 106.6667 }
    } : null,
    hasCheckedIn,
    checkInTime: inRecord ? formatVNTime(inRecord.thoiGian) : null,
    hasCheckedOut,
    checkOutTime: outRecord ? formatVNTime(outRecord.thoiGian) : null,
    canCheckIn: !!caLam && isApproved && !hasCheckedIn,
    canCheckOut: !!caLam && isApproved && hasCheckedIn && !hasCheckedOut,
    faceApprovalStatus: effectiveStatus,
    faceConsentGiven: consentGiven,
    isEnrolled: effectiveEnrolled,
    faceSimilarityThresholdPercent: config.faceSimilarityThresholdPercent,
    faceSimilarityFormula: config.faceSimilarityFormula,
    failedAttempts: recentFailedAttempts,
    maxFaceRetryAttempts: config.maxFaceRetryAttempts
  };
}

/**
 * C. CHỨC NĂNG CHẤM CÔNG CHÍNH - QUY TRÌNH BẮT BUỘC THEO SƠ ĐỒ 3.2.3 (2 LÀN)
 * @param {Object} input { descriptor, photoUrl, deviceInfo, caLamId, type, viTriGPS }
 * @param {Object} actor Thông tin người dùng từ token đăng nhập (context.user)
 */
async function processCheckIn(input = {}, actor) {
  // ══ BƯỚC 1: XÁC ĐỊNH NGƯỜI DÙNG BẰNG TOKEN ĐĂNG NHẬP ══
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập hợp lệ để thực hiện chấm công!');
  }

  const userId = actor._id || actor.id;
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('Không tìm thấy tài khoản nhân viên trong hệ thống!');
  }

  if (user.status === 'LOCKED' || user.status === 'SUSPENDED') {
    throw new Error(`Tài khoản nhân viên đang bị khóa (${user.lyDoKhoa || 'vi phạm quy định'}), không thể chấm công!`);
  }

  const actorRoleLower = String(user.role || '').toLowerCase();
  if (actorRoleLower === 'accountant' || actorRoleLower === 'finance') {
    await writeAttendanceAudit({
      action: 'ATTENDANCE_BLOCKED_ROLE_SEPARATION',
      actor: user,
      targetUser: user,
      result: 'BLOCKED_ROLE_SEPARATION',
      type: String(input.type || 'CHECK_IN').toUpperCase(),
      reason: 'Vai trò Kế toán chỉ đối soát bảng công và chi lương, không tham gia ca trực/quét hiện trường sự kiện'
    });
    throw new Error('Vai trò Kế toán chỉ đối soát bảng công và chi trả lương (nguyên tắc kiểm soát 4 mắt), không tham gia ca trực hoặc quét hiện trường sự kiện!');
  }

  // ══ BƯỚC 2: KIỂM TRA HỒ SƠ KHUÔN MẶT ĐÃ ĐƯỢC NHÂN SỰ DUYỆT (KIỂM TRA Ở MÁY CHỦ) ══
  const checkTypeEarly = String(input.type || 'CHECK_IN').toUpperCase();
  const isFaceApproved = user.faceApprovalStatus === 'APPROVED' || user.khuonMatDaDuyet === true;
  if (!isFaceApproved) {
    let blockMsg = 'Hồ sơ khuôn mặt chưa được Nhân sự phê duyệt, không thể điểm danh bằng khuôn mặt!';
    if (user.faceApprovalStatus === 'PENDING' || user.faceApprovalStatus === 'PENDING_APPROVAL') {
      blockMsg = 'Hồ sơ khuôn mặt của bạn đang Chờ Nhân sự duyệt (PENDING). Chưa được duyệt thì không thể điểm danh!';
    } else if (user.faceApprovalStatus === 'REJECTED') {
      blockMsg = `Hồ sơ khuôn mặt của bạn đã bị từ chối (${user.faceRejectionReason || 'Chưa đạt chuẩn'}). Vui lòng đăng ký lại.`;
    } else if (!user.faceEnrolled && !user.daDangKyKhuonMat) {
      blockMsg = 'Bạn chưa đăng ký khuôn mặt! Vui lòng đăng ký và chờ Nhân sự duyệt trước khi điểm danh.';
    }
    await writeAttendanceAudit({
      action: 'ATTENDANCE_BLOCKED_FACE_NOT_APPROVED', actor: user, targetUser: user,
      result: 'BLOCKED_FACE_NOT_APPROVED', type: checkTypeEarly, reason: blockMsg
    });
    throw new Error(blockMsg);
  }

  let registeredFace = user.faceDescriptor;
  let registeredMultiFaces = Array.isArray(user.faceDescriptors) ? user.faceDescriptors : [];
  if (!registeredFace || registeredFace.length !== 128) {
    const uFace = await UserFace.findOne({ userId: user._id, isActive: true });
    if (uFace && uFace.faceDescriptor && uFace.faceDescriptor.length === 128) {
      registeredFace = uFace.faceDescriptor;
      if (Array.isArray(uFace.faceDescriptors) && uFace.faceDescriptors.length > 0) {
        registeredMultiFaces = uFace.faceDescriptors;
      }
    }
  }

  if (!registeredFace || registeredFace.length !== 128) {
    throw new Error('Không tìm thấy vector đặc trưng khuôn mặt hợp lệ. Vui lòng đăng ký lại.');
  }

  const scannedDescriptor = input.descriptor;
  if (!scannedDescriptor || !Array.isArray(scannedDescriptor) || scannedDescriptor.length !== 128 || scannedDescriptor.some(v => typeof v !== 'number' || !isFinite(v))) {
    throw new Error('Không nhận diện được khuôn mặt (vector 128 chiều không hợp lệ). Vui lòng nhìn thẳng vào camera và thử lại!');
  }

  // Lấy cấu hình tham số từ WorkforceRuleSet (không viết cứng)
  const config = await getWorkforceConfig();

  // ══ BƯỚC 2b: KIỂM TRA ĐÃ ĐƯỢC PHÂN CÔNG CA CỦA SỰ KIỆN (KIỂM TRA Ở MÁY CHỦ) ══
  const serverNow = new Date();

  let caLam = null;
  if (input.caLamId) {
    caLam = await CaLam.findById(input.caLamId).populate('suKien');
    if (!caLam) throw new Error('Không tìm thấy ca làm việc chỉ định!');
    if (String(caLam.nhanVien) !== String(user._id)) {
      await writeAttendanceAudit({
        action: 'ATTENDANCE_BLOCKED_NOT_OWNER', actor: user, targetUser: user,
        result: 'BLOCKED_NOT_OWNER', type: checkTypeEarly, entityId: caLam._id,
        reason: 'Cố gắng điểm danh vào ca của người khác'
      });
      throw new Error('Bạn không thể chấm công thay cho nhân viên khác! Mỗi nhân viên chỉ được chấm công cho chính mình.');
    }
    if (['da_huy', 'tu_choi', 'qua_han'].includes(caLam.trangThai)) {
      caLam = null;
    }
  } else {
    caLam = await ensureTodayShiftForStaff(user, serverNow);
  }

  if (!caLam) {
    await writeAttendanceAudit({
      action: 'ATTENDANCE_BLOCKED_NO_SHIFT', actor: user, targetUser: user,
      result: 'BLOCKED_NO_SHIFT', type: checkTypeEarly,
      reason: 'Nhân viên chưa được phân công ca làm việc cho sự kiện'
    });
    throw new Error('Bạn chưa được phân công ca làm việc cho sự kiện này!');
  }

  // ══ BƯỚC 2c: MÁY CHỦ TỰ TÍNH KHOẢNG CÁCH 1:1 & ĐỘ GIỐNG (TUYỆT ĐỐI KHÔNG TIN CON SỐ TỪ GIAO DIỆN) ══
  // Mọi giá trị clientSimilarity / clientPassed / confidence / matched từ client đều bị bỏ qua hoàn toàn.
  const hasSpoofedClientClaim = (
    input.clientSimilarity !== undefined ||
    input.clientPassed !== undefined ||
    input.confidence !== undefined ||
    input.matched !== undefined ||
    input.similarity !== undefined
  );

  const dist = bestEuclideanDistance(scannedDescriptor, registeredFace, registeredMultiFaces);
  const similarityPct = similarityPercent(dist, { formula: config.faceSimilarityFormula });
  const minSimilarityPct = config.faceSimilarityThresholdPercent;
  const preVenueLat = caLam.suKien?.venueCoordinates?.latitude ?? 10.7997;
  const preVenueLng = caLam.suKien?.venueCoordinates?.longitude ?? 106.6667;
  const preAllowedRadius = (caLam.suKien && typeof caLam.suKien.maxGpsRadiusMeters === 'number')
    ? caLam.suKien.maxGpsRadiusMeters
    : config.maxGpsDistanceMeters;
  const preGpsDist = (input.viTriGPS && input.viTriGPS.latitude != null && input.viTriGPS.longitude != null)
    ? calculateHaversineDistanceMeters(Number(input.viTriGPS.latitude), Number(input.viTriGPS.longitude), preVenueLat, preVenueLng)
    : null;
  const preIsOutOfRange = preGpsDist == null ? true : preGpsDist > preAllowedRadius;

  if (similarityPct < minSimilarityPct) {
    const failFlags = ['FACE_MISMATCH'];
    if (preIsOutOfRange) failFlags.push('OUT_OF_RANGE');
    if (hasSpoofedClientClaim) failFlags.push('CLIENT_SIMILARITY_IGNORED');

    await writeAttendanceAudit({
      action: 'ATTENDANCE_FACE_MISMATCH',
      actor: user,
      targetUser: user,
      result: 'FAILED_FACE_MISMATCH',
      type: checkTypeEarly,
      entityId: caLam._id,
      faceDistance: dist,
      similarityPct,
      similarityThresholdPct: minSimilarityPct,
      similarityFormula: config.faceSimilarityFormula,
      faceThreshold: config.faceMatchThreshold,
      gpsDistanceMeters: preGpsDist,
      allowedRadius: preAllowedRadius,
      isOutOfRange: preIsOutOfRange,
      flags: failFlags,
      reason: `Chưa đủ độ chính xác: Độ giống đạt ${similarityPct}% < ngưỡng ${minSimilarityPct}% (khoảng cách Euclid ${isFinite(dist) ? dist.toFixed(4) : '∞'}, công thức ${config.faceSimilarityFormula})`
    });

    const failed = await countRecentFaceFailures(user._id);
    const max = config.maxFaceRetryAttempts;
    const tail = failed >= max
      ? ` Bạn đã thất bại ${failed}/${max} lần — vui lòng chuyển sang đường dự phòng nhờ Nhân viên tổ chức xác nhận tay (bắt buộc nhập lý do).`
      : ` (Lần thử thất bại ${failed}/${max}).`;
    throw new Error(`FACE_MISMATCH: Chưa đủ độ chính xác, vui lòng thử lại (Độ giống máy chủ đo được: ${similarityPct}% < ngưỡng yêu cầu ${minSimilarityPct}%).${tail}`);
  }

  if (!caLam.suKien) {
    let defaultEv = await Event.findOne();
    if (!defaultEv) {
      defaultEv = await Event.create({
        title: 'Sự Kiện Âm Nhạc Lumina EMS Live',
        location: 'Sân Vận Động Quân Khu 7, TP.HCM',
        status: 'ONGOING',
        date: new Date().toISOString(),
        startDate: new Date(),
        endDate: new Date(Date.now() + 86400000)
      });
    }
    caLam.suKien = defaultEv;
  }

  const shiftStart = new Date(caLam.gioVao);
  const shiftEnd = new Date(caLam.gioRa);
  const checkType = String(input.type || 'CHECK_IN').toUpperCase();

  const minAllowedCheckIn = new Date(shiftStart.getTime() - config.earlyCheckInMinutes * 60 * 1000);
  const maxAllowedCheckIn = new Date(shiftEnd.getTime() + 60 * 60 * 1000);

  if (checkType === 'CHECK_IN') {
    if (serverNow < minAllowedCheckIn) {
      const formattedShiftStart = formatVNTime(shiftStart);
      throw new Error(`Chưa tới thời gian chấm công! Ca làm bắt đầu lúc ${formattedShiftStart}. Hệ thống chỉ cho phép chấm công sớm tối đa ${config.earlyCheckInMinutes} phút.`);
    }

    if (serverNow > maxAllowedCheckIn) {
      throw new Error('Ca làm việc này đã kết thúc quá thời gian cho phép điểm danh vào!');
    }
  }

  // ══ BƯỚC 4: QUY TẮC CHẶN CHẤM TRÙNG & TÍNH ĐI TRỄ ══
  if (checkType === 'CHECK_IN') {
    const existingIn = await DiemDanhKhuonMat.findOne({
      caLam: caLam._id,
      nhanVien: user._id,
      loai: 'CHECK_IN'
    });
    if (existingIn) {
      const inTime = formatVNTime(existingIn.thoiGian);
      throw new Error(`Bạn đã chấm công VÀO CA lúc ${inTime}! Đã vào ca thì không thể chấm công vào lần nữa.`);
    }
  } else if (checkType === 'CHECK_OUT') {
    const existingIn = await DiemDanhKhuonMat.findOne({
      caLam: caLam._id,
      nhanVien: user._id,
      loai: 'CHECK_IN'
    });
    if (!existingIn) {
      throw new Error('Bạn chưa chấm công VÀO CA cho ca làm này! Phải có vào ca mới tính hết ca.');
    }

    const existingOut = await DiemDanhKhuonMat.findOne({
      caLam: caLam._id,
      nhanVien: user._id,
      loai: 'CHECK_OUT'
    });
    if (existingOut) {
      const outTime = formatVNTime(existingOut.thoiGian);
      throw new Error(`Bạn đã chấm công RA CA lúc ${outTime}! Ca làm việc này đã hoàn thành.`);
    }
  }

  // ══ BƯỚC 4b: KIỂM TRA ĐỊA ĐIỂM GPS SO VỚI SỰ KIỆN / CA TRỰC ══
  // QUY TẮC MỚI (CHUẨN HOÁ):
  // 1. GPS chỉ dùng để ghi lại vị trí lúc điểm danh làm bằng chứng. KHÔNG CHẶN ĐIỂM DANH, KHÔNG LÀM MẤT CÔNG.
  // 2. Dù nhân sự đứng ở đâu, nếu khuôn mặt hợp lệ thì VẪN GHI NHẬN CHẤM CÔNG BÌNH THƯỜNG.
  // 3. Mỗi lần check-in và check-out luôn lưu: thời gian, tọa độ, địa chỉ, khoảng cách tới địa điểm sự kiện, kết quả so khuôn mặt.
  // 4. Nếu cách sự kiện quá xa (> allowedRadius): Gắn cờ "lệch vị trí" (isAbnormalLocation = true) để NV tổ chức & HR xem lại.
  // 5. Nếu không có tọa độ (chặn quyền vị trí): Vẫn cho điểm danh, ghi chú "không có vị trí" và gắn cờ cho HR.
  const venueLat = caLam.suKien?.venueCoordinates?.latitude || 10.7997;
  const venueLng = caLam.suKien?.venueCoordinates?.longitude || 106.6667;
  let distanceFromVenue = 0;
  let isWithinZone = true;
  let isAbnormalLocation = false;
  let isMockSuspected = false;
  let locationStatusText = 'Trong khu vực sự kiện';
  const locationAddress = input.viTriGPS?.address || input.address || (caLam.suKien?.location || 'Hiện trường sự kiện');

  // Lấy bán kính cho phép từ sự kiện hoặc bảng cấu hình WorkforceRuleSet (không hardcode)
  const allowedRadius = (caLam.suKien && typeof caLam.suKien.maxGpsRadiusMeters === 'number')
    ? caLam.suKien.maxGpsRadiusMeters
    : config.maxGpsDistanceMeters;

  if (input.viTriGPS && input.viTriGPS.latitude != null && input.viTriGPS.longitude != null) {
    const lat = Number(input.viTriGPS.latitude);
    const lng = Number(input.viTriGPS.longitude);
    const accuracy = Number(input.viTriGPS.accuracy || 0);

    distanceFromVenue = calculateHaversineDistanceMeters(lat, lng, venueLat, venueLng);

    if (accuracy > 200) {
      isMockSuspected = true;
    }

    if (distanceFromVenue > allowedRadius) {
      isWithinZone = false;
      isAbnormalLocation = true;
      locationStatusText = `Ngoài khu vực sự kiện (Cách ${distanceFromVenue}m — Cảnh báo lệch vị trí)`;

      try {
        await AuditLog.create({
          action: 'FLAG_OUT_OF_ZONE_CHECKIN',
          entity: 'ATTENDANCE',
          entityId: String(caLam._id),
          actorId: user._id,
          actorName: user.fullname || user.username,
          reason: `Gắn cờ cảnh báo lệch vị trí lúc ${checkType}: Nhân viên cách hiện trường ${distanceFromVenue}m (ngưỡng cho phép ${allowedRadius}m). Vẫn ghi nhận chấm công bình thường.`,
          details: `Địa chỉ ghi nhận: ${locationAddress}. Tọa độ: ${lat}, ${lng}. Khoảng cách: ${distanceFromVenue}m.`
        });
      } catch (logErr) {
        console.warn('Lỗi ghi audit log lệch vị trí:', logErr);
      }
    } else {
      locationStatusText = `Trong khu vực sự kiện (Cách ${distanceFromVenue}m)`;
      if (isMockSuspected) {
        locationStatusText += ' [Cảnh báo GPS sai số lớn]';
      }
    }
  } else {
    // Không có tọa độ (người dùng chặn quyền vị trí hoặc thiết bị không có GPS)
    // QUY TẮC: Vẫn cho điểm danh, ghi chú "không có vị trí" và gắn cờ cho HR
    isWithinZone = false;
    isAbnormalLocation = true;
    distanceFromVenue = -1;
    locationStatusText = 'Không có tọa độ (Người dùng chặn quyền vị trí) — Gắn cờ cảnh báo HR';

    try {
      await AuditLog.create({
        action: 'FLAG_NO_LOCATION_CHECKIN',
        entity: 'ATTENDANCE',
        entityId: String(caLam._id),
        actorId: user._id,
        actorName: user.fullname || user.username,
        reason: `Gắn cờ cảnh báo không có tọa độ GPS lúc ${checkType} (người dùng chặn quyền vị trí). Vẫn ghi nhận chấm công bình thường.`,
        details: 'Thiết bị không truyền tọa độ GPS khi điểm danh khuôn mặt.'
      });
    } catch (logErr) {
      console.warn('Lỗi ghi audit log không vị trí:', logErr);
    }
  }

  let isLate = false;
  let lateMinutes = 0;
  if (checkType === 'CHECK_IN') {
    if (serverNow > shiftStart) {
      isLate = true;
      lateMinutes = Math.round((serverNow.getTime() - shiftStart.getTime()) / 60000);
    }
  }

  // Cờ nghiệp vụ: lệch vị trí / không có GPS => OUT_OF_RANGE (vẫn ghi nhận, không tự từ chối)
  const attendanceFlags = [];
  if (isAbnormalLocation) attendanceFlags.push('OUT_OF_RANGE');
  if (distanceFromVenue === -1) attendanceFlags.push('NO_GPS');
  if (isMockSuspected) attendanceFlags.push('GPS_LOW_ACCURACY');
  if (isLate) attendanceFlags.push('LATE');
  const gpsDistanceForAudit = distanceFromVenue === -1 ? null : distanceFromVenue;

  // ══ BƯỚC 5: GHI NHẬN CHẤM CÔNG VÀO CSDL (TRANSACTION NẾU HỖ TRỢ) ══
  let attendanceRecord = null;
  const isReplicaSet = Boolean(
    mongoose.connection?.client?.topology?.description?.type?.includes('ReplicaSet') ||
    mongoose.connection?.client?.topology?.description?.type === 'Sharded'
  );

  let session = null;
  if (isReplicaSet) {
    try {
      session = await mongoose.startSession();
      session.startTransaction();
    } catch (_) {
      session = null;
    }
  }

  const executeDbWrites = async (sess) => {
    const opts = sess ? { session: sess } : {};

    // 1. Lưu bản ghi vào bảng chấm công DiemDanhKhuonMat (Sổ chỉ thêm, không sửa)
    attendanceRecord = new DiemDanhKhuonMat({
      caLam: caLam._id,
      nhanVien: user._id,
      suKien: caLam.suKien._id || caLam.suKien,
      loai: checkType,
      thoiGian: serverNow,
      viTriDiemDanh: locationStatusText,
      viTriGPS: {
        latitude: input.viTriGPS?.latitude,
        longitude: input.viTriGPS?.longitude,
        distanceMeters: distanceFromVenue,
        isValid: isWithinZone
      },
      khuonMatKhop: true,
      khoangCachKhuonMat: Number(dist.toFixed(4)),
      doTinCay: Number((similarityPct / 100).toFixed(4)),
      flags: attendanceFlags,
      isLate,
      lateMinutes,
      deviceInfo: input.deviceInfo || 'Camera Face Check-in Terminal',
      xacNhanTay: false
    });
    await attendanceRecord.save(opts);

    // 2. Cập nhật trạng thái CaLam
    if (checkType === 'CHECK_IN') {
      caLam.trangThai = 'dang_lam';
      caLam.taskStatus = 'dang_lam';
      caLam.gioVaoThucTe = serverNow;
      caLam.isLate = isLate;
      caLam.lateMinutes = lateMinutes;
    } else {
      caLam.trangThai = 'cho_xac_nhan';
      caLam.taskStatus = 'cho_xac_nhan';
      caLam.gioRaThucTe = serverNow;
    }
    await caLam.save(opts);

    // 3. Chuẩn bị thông tin nhật ký (Bảng công được đồng bộ thống nhất qua syncBangCongFromAttendance)
    const evId = caLam.suKien._id || caLam.suKien;
    const noteText = isLate
      ? `Đi trễ ${lateMinutes} phút - ${locationStatusText}`
      : `Đúng giờ - ${locationStatusText}`;

    // 4. Đồng bộ thêm vào AttendanceLog để các dashboard khác hiển thị
    await AttendanceLog.create([{
      staffId: user._id,
      staffName: user.fullname || user.username,
      eventId: evId,
      eventTitle: caLam.suKien?.title || 'Sự kiện âm nhạc Lumina EMS',
      type: checkType,
      timestamp: serverNow,
      matched: true,
      confidence: similarityPct,
      matchDistance: Number(dist.toFixed(4)),
      checkinMethod: 'FACE_ID',
      isAbnormalLocation,
      distanceFromVenue,
      latitude: input.viTriGPS?.latitude,
      longitude: input.viTriGPS?.longitude,
      hasLocation: distanceFromVenue !== -1,
      flags: attendanceFlags,
      address: locationStatusText,
      notes: noteText
    }], opts);
  };

  if (session) {
    try {
      await executeDbWrites(session);
      await session.commitTransaction();
    } catch (dbErr) {
      await session.abortTransaction().catch(() => {});
      throw new Error('Lỗi ghi dữ liệu chấm công vào CSDL: ' + dbErr.message);
    } finally {
      session.endSession();
    }
  } else {
    try {
      await executeDbWrites(null);
    } catch (dbErr) {
      throw new Error('Lỗi ghi dữ liệu chấm công vào CSDL: ' + dbErr.message);
    }
  }

  // ══ BƯỚC 6: CHỈ KHI LƯU CSDL THÀNH CÔNG MỚI TRẢ KẾT QUẢ "CHẤM CÔNG THÀNH CÔNG" ══
  await syncBangCongFromAttendance(
    caLam, user, config,
    isLate ? `Đi trễ ${lateMinutes} phút - ${locationStatusText}` : `Face ID - ${locationStatusText}`
  );
  if (hasSpoofedClientClaim) {
    attendanceFlags.push('CLIENT_SIMILARITY_IGNORED');
  }
  await writeAttendanceAudit({
    action: checkType === 'CHECK_IN' ? 'ATTENDANCE_CHECK_IN' : 'ATTENDANCE_CHECK_OUT',
    actor: user,
    targetUser: user,
    result: attendanceFlags.includes('OUT_OF_RANGE') ? 'SUCCESS_FLAGGED_OUT_OF_RANGE' : 'SUCCESS',
    type: checkType,
    entityId: attendanceRecord?._id,
    faceDistance: dist,
    similarityPct,
    similarityThresholdPct: minSimilarityPct,
    similarityFormula: config.faceSimilarityFormula,
    faceThreshold: config.faceMatchThreshold,
    gpsDistanceMeters: gpsDistanceForAudit,
    allowedRadius,
    isOutOfRange: Boolean(isAbnormalLocation),
    flags: attendanceFlags,
    reason: `Điểm danh Face ID ${checkType} thành công lúc ${serverNow.toISOString()} (giờ máy chủ) — Độ giống ${similarityPct}% ≥ ngưỡng ${minSimilarityPct}%`
  });

  const timeStr = `${formatVNTime(serverNow)}, ${formatVNDate(serverNow)}`;
  const actionLabel = checkType === 'CHECK_IN' ? 'VÀO CA' : 'RA CA';
  const statusNote = isLate ? ` (Đi trễ ${lateMinutes} phút)` : ' (Đúng giờ)';
  const flagNote = attendanceFlags.includes('OUT_OF_RANGE') ? ' — Đã gắn cờ OUT_OF_RANGE (lệch vị trí) để người có quyền xem xét.' : '';

  return {
    success: true,
    message: `Chấm công thành công! (${actionLabel} lúc ${timeStr})${statusNote}${flagNote}`,
    recordedTime: serverNow.toISOString(),
    shiftName: caLam.viTri || 'Ca trực sự kiện',
    staffName: user.fullname || user.username,
    eventName: caLam.suKien?.title || 'Lumina EMS Live Concert',
    type: checkType,
    confidence: similarityPct,
    similarityThresholdPercent: minSimilarityPct,
    isLate,
    lateMinutes,
    locationStatus: locationStatusText,
    isAbnormalLocation: Boolean(isAbnormalLocation),
    attendanceId: attendanceRecord?._id ? String(attendanceRecord._id) : null,
    faceDistance: Number(dist.toFixed(4)),
    faceThreshold: config.faceMatchThreshold,
    gpsDistanceMeters: gpsDistanceForAudit,
    allowedRadiusMeters: allowedRadius,
    flags: attendanceFlags,
    failedAttempts: 0,
    maxRetryAttempts: config.maxFaceRetryAttempts
  };
}

/**
 * ĐIỂM DANH DỰ PHÒNG XÁC NHẬN TAY TẠI HIỆN TRƯỜNG
 */
const MANUAL_CONFIRM_ROLES = ['organizer', 'event_coordinator', 'event_organizer', 'manager', 'bizadmin', 'business_administrator', 'hr', 'admin'];

async function manualOverrideAttendance(input = {}, actor) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập hợp lệ để thực hiện xác nhận điểm danh tay!');
  }

  const { staffId, eventId, caLamId, type, reason, address, verifierName } = input;
  const actorId = String(actor._id || actor.id);
  const actorRole = String(actor.role || '').toLowerCase();
  const normType = String(type || 'CHECK_IN').toUpperCase().replace('-', '_');
  const finalType = normType.includes('OUT') ? 'CHECK_OUT' : 'CHECK_IN';

  // 1. Bắt buộc lý do
  if (!reason || !String(reason).trim()) {
    await writeAttendanceAudit({
      action: 'ATTENDANCE_MANUAL_REJECTED', actor, targetUser: null,
      result: 'REJECTED_MISSING_REASON', type: finalType, reason: 'Xác nhận tay thiếu lý do'
    });
    throw new Error('Bắt buộc phải nhập lý do khi xác nhận điểm danh tay!');
  }

  // 2. Chỉ Nhân viên tổ chức được xác nhận tay
  if (!MANUAL_CONFIRM_ROLES.includes(actorRole)) {
    await writeAttendanceAudit({
      action: 'ATTENDANCE_MANUAL_REJECTED', actor, targetUser: null,
      result: 'REJECTED_NO_PERMISSION', type: finalType, reason: `Vai trò ${actor.role} không được xác nhận tay`
    });
    throw new Error('Chỉ Nhân viên tổ chức tại hiện trường mới được xác nhận điểm danh tay!');
  }

  let caLam = null;
  if (caLamId) {
    caLam = await CaLam.findById(caLamId).populate('suKien');
    if (!caLam) throw new Error('Không tìm thấy ca làm việc cần xác nhận!');
  }
  const targetId = staffId || (caLam ? caLam.nhanVien : null);
  if (!targetId) {
    throw new Error('Vui lòng chọn nhân viên cần xác nhận điểm danh tay!');
  }
  const user = await User.findById(targetId);
  if (!user) throw new Error('Không tìm thấy nhân viên cần điểm danh!');

  // 3. Không được tự xác nhận cho chính mình
  if (String(user._id) === actorId) {
    await writeAttendanceAudit({
      action: 'ATTENDANCE_MANUAL_REJECTED', actor, targetUser: user,
      result: 'REJECTED_SELF_CONFIRM', type: finalType, reason: 'Tự xác nhận tay cho chính mình'
    });
    throw new Error('Không được tự xác nhận điểm danh tay cho chính mình! Cần một Nhân viên tổ chức khác xác nhận.');
  }

  // 4. Chỉ mở xác nhận tay khi Face ID đã thất bại đủ số lần cấu hình
  const config = await getWorkforceConfig();
  const failed = await countRecentFaceFailures(user._id);
  if (failed < config.maxFaceRetryAttempts) {
    await writeAttendanceAudit({
      action: 'ATTENDANCE_MANUAL_REJECTED', actor, targetUser: user,
      result: 'REJECTED_NOT_ENOUGH_FACE_FAILURES', type: finalType,
      reason: `Face ID mới thất bại ${failed}/${config.maxFaceRetryAttempts} lần`
    });
    throw new Error(`Nhân viên mới thất bại Face ID ${failed}/${config.maxFaceRetryAttempts} lần. Chỉ được xác nhận tay sau khi Face ID thất bại đủ ${config.maxFaceRetryAttempts} lần.`);
  }

  const serverNow = new Date();

  if (!caLam) {
    const vnDateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(serverNow);
    const startOfTodayVN = new Date(`${vnDateStr}T00:00:00+07:00`);
    const endOfTodayVN = new Date(`${vnDateStr}T23:59:59+07:00`);
    const q = { nhanVien: user._id, trangThai: { $nin: ['da_huy', 'tu_choi', 'qua_han'] } };
    if (eventId) q.suKien = eventId;
    caLam = await CaLam.findOne({ ...q, gioVao: { $gte: startOfTodayVN, $lte: endOfTodayVN } }).populate('suKien')
      || await CaLam.findOne({ ...q, trangThai: { $in: ['da_nhan', 'chua_bat_dau', 'dang_lam'] } }).sort({ gioVao: -1 }).populate('suKien');
  }

  // 5. Nhân viên phải được phân công ca
  if (!caLam || String(caLam.nhanVien) !== String(user._id)) {
    await writeAttendanceAudit({
      action: 'ATTENDANCE_BLOCKED_NO_SHIFT', actor, targetUser: user,
      result: 'BLOCKED_NO_SHIFT', type: finalType, reason: 'Xác nhận tay cho nhân viên chưa được phân công ca'
    });
    throw new Error('Nhân viên này chưa được phân công ca làm việc cho sự kiện!');
  }

  // Chặn ghi trùng
  const existing = await DiemDanhKhuonMat.findOne({ caLam: caLam._id, nhanVien: user._id, loai: finalType });
  if (existing) {
    throw new Error(`Ca này đã có bản ghi ${finalType === 'CHECK_IN' ? 'VÀO CA' : 'RA CA'} lúc ${formatVNTime(existing.thoiGian)}.`);
  }
  if (finalType === 'CHECK_OUT') {
    const hasIn = await DiemDanhKhuonMat.findOne({ caLam: caLam._id, nhanVien: user._id, loai: 'CHECK_IN' });
    if (!hasIn) throw new Error('Nhân viên chưa có bản ghi VÀO CA, không thể xác nhận RA CA!');
  }

  const ev = caLam.suKien;
  const supervisor = actor.fullname || actor.username || verifierName || 'Nhân viên tổ chức';
  const cleanReason = String(reason).trim();
  const flags = ['MANUAL_OVERRIDE'];

  const attendanceRecord = new DiemDanhKhuonMat({
    caLam: caLam._id,
    nhanVien: user._id,
    suKien: ev?._id || caLam.suKien,
    loai: finalType,
    thoiGian: serverNow,
    viTriDiemDanh: address || 'Hiện trường (Nhân viên tổ chức xác nhận tay)',
    khuonMatKhop: false,
    khoangCachKhuonMat: null,
    doTinCay: 0,
    flags,
    isLate: false,
    lateMinutes: 0,
    deviceInfo: 'Xác nhận tay bởi Nhân viên tổ chức',
    xacNhanTay: true,
    lyDoXacNhanTay: cleanReason,
    nguoiXacNhan: actor._id || actor.id
  });
  await attendanceRecord.save();

  if (finalType === 'CHECK_IN') {
    caLam.trangThai = 'dang_lam';
    caLam.gioVaoThucTe = serverNow;
  } else {
    caLam.trangThai = 'cho_xac_nhan';
    caLam.gioRaThucTe = serverNow;
  }
  await caLam.save();

  // Đồng bộ BangCong (nguồn dữ liệu duy nhất cho bảng công & tiền công)
  await syncBangCongFromAttendance(caLam, user, config, `[Xác nhận tay - ${supervisor}] ${cleanReason}`);

  const log = await AttendanceLog.create({
    staffId: user._id,
    staffName: user.fullname || user.username,
    eventId: ev?._id || caLam.suKien,
    eventTitle: ev?.title || 'Sự kiện Lumina EMS',
    type: finalType,
    timestamp: serverNow,
    address: address || 'Hiện trường (Xác nhận tay)',
    hasLocation: false,
    matched: false,
    confidence: 0,
    checkinMethod: 'MANUAL_OVERRIDE',
    isManualOverride: true,
    manualVerifiedBy: supervisor,
    manualReason: cleanReason,
    flags,
    notes: `[Nhân viên tổ chức xác nhận tay] ${cleanReason}`
  });

  await writeAttendanceAudit({
    action: 'ATTENDANCE_MANUAL_OVERRIDE', actor, targetUser: user,
    result: 'SUCCESS_MANUAL_OVERRIDE', type: finalType, entityId: attendanceRecord._id,
    faceDistance: null, gpsDistanceMeters: null, flags,
    reason: cleanReason
  });

  return {
    success: true,
    message: `Đã xác nhận điểm danh tay ${finalType === 'CHECK_IN' ? 'VÀO CA' : 'RA CA'} cho ${user.fullname || user.username}. Người xác nhận: ${supervisor}.`,
    recordedTime: serverNow.toISOString(),
    staffName: user.fullname || user.username,
    type: finalType,
    isManualOverride: true,
    manualVerifiedBy: supervisor,
    manualReason: cleanReason,
    attendanceId: String(attendanceRecord._id),
    logId: String(log._id)
  };
}

/**
 * Đồng bộ dòng BangCong của 1 ca từ bản ghi điểm danh thực tế (DiemDanhKhuonMat).
 * Giờ vào/ra lấy từ bản ghi điểm danh (giờ máy chủ), số giờ = ra - vào, thành tiền = giờ × đơn giá.
 */
async function syncBangCongFromAttendance(caLam, user, config, note) {
  try {
    const evId = caLam.suKien?._id || caLam.suKien;
    if (!evId) return;
    const [inRec, outRec] = await Promise.all([
      DiemDanhKhuonMat.findOne({ caLam: caLam._id, nhanVien: user._id, loai: 'CHECK_IN' }).sort({ thoiGian: 1 }),
      DiemDanhKhuonMat.findOne({ caLam: caLam._id, nhanVien: user._id, loai: 'CHECK_OUT' }).sort({ thoiGian: -1 })
    ]);

    let bangCong = await BangCong.findOne({ suKien: evId, trangThai: { $ne: 'DA_KHOA' } });
    if (!bangCong) {
      const locked = await BangCong.findOne({ suKien: evId, trangThai: 'DA_KHOA' });
      if (locked) return; // Đã khóa quyết toán thì không sửa
      const now = new Date();
      bangCong = new BangCong({
        suKien: evId,
        tenBangCong: `Bảng chấm công sự kiện - ${formatVNDate(now)}`,
        kyCong: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
        danhSachChiTiet: [],
        trangThai: 'CHO_XAC_NHAN',
        nguoiLap: user._id
      });
    }

    const donGia = caLam.donGia || config.defaultHourlyRate;
    const flagSet = new Set([...(inRec?.flags || []), ...(outRec?.flags || [])]);
    const flagText = flagSet.size ? ` [Cờ: ${[...flagSet].join(', ')}]` : '';
    let soGioCong = 0;
    if (inRec && outRec) {
      soGioCong = Math.max(0, Math.round(((new Date(outRec.thoiGian) - new Date(inRec.thoiGian)) / 3600000) * 100) / 100);
    }

    let item = bangCong.danhSachChiTiet.find(d => String(d.caLamId) === String(caLam._id) && String(d.nhanVienId) === String(user._id));
    if (!item) {
      bangCong.danhSachChiTiet.push({
        caLamId: caLam._id,
        nhanVienId: user._id,
        tenNhanVien: user.fullname || user.username,
        viTri: caLam.viTri
      });
      item = bangCong.danhSachChiTiet[bangCong.danhSachChiTiet.length - 1];
    }
    item.gioVaoThucTe = inRec ? inRec.thoiGian : null;
    item.gioRaThucTe = outRec ? outRec.thoiGian : null;
    item.soGioCong = soGioCong;
    item.donGia = donGia;
    item.thanhTien = Math.round(soGioCong * donGia);
    item.ghiChu = `${note || ''}${flagText}`.trim();

    bangCong.tongGioCong = Math.round(bangCong.danhSachChiTiet.reduce((s, d) => s + (d.soGioCong || 0), 0) * 100) / 100;
    bangCong.tongTienCong = bangCong.danhSachChiTiet.reduce((s, d) => s + (d.thanhTien || 0), 0);
    await bangCong.save();
  } catch (err) {
    console.warn('Lỗi đồng bộ bảng công từ điểm danh:', err.message);
  }
}

/**
 * D. LỊCH SỬ ĐIỂM DANH CÁ NHÂN CỦA NHÂN VIÊN
 */
async function getMyAttendanceRecords(actor) {
  if (!actor || (!actor._id && !actor.id)) return [];
  const records = await DiemDanhKhuonMat.find({ nhanVien: actor._id || actor.id })
    .populate('caLam suKien')
    .sort({ thoiGian: -1 })
    .limit(30);

  return records.map(r => ({
    id: String(r._id),
    date: formatVNDate(r.thoiGian),
    time: formatVNTime(r.thoiGian),
    shiftName: r.caLam?.viTri || 'Ca trực',
    eventTitle: r.suKien?.title || 'Sự kiện Lumina',
    type: r.loai,
    isLate: r.isLate,
    lateMinutes: r.lateMinutes,
    location: r.viTriDiemDanh || 'Hiện trường',
    isWithinZone: r.viTriGPS?.isValid !== false,
    source: r.xacNhanTay ? 'Thủ công (Trưởng ca duyệt)' : 'Khuôn mặt (Face ID)',
    isManual: r.xacNhanTay,
    manualReason: r.lyDoXacNhanTay || '',
    recordedAt: r.thoiGian.toISOString()
  }));
}

/**
 * GỬI KHIẾU NẠI ĐIỀU CHỈNH CHẤM CÔNG CỦA NHÂN VIÊN
 */
async function submitAttendanceComplaint(input = {}, actor) {
  if (!actor || (!actor._id && !actor.id)) throw new Error('Yêu cầu đăng nhập!');
  const { attendanceId, reason, desiredCheckIn, desiredCheckOut } = input;
  if (!reason || !reason.trim()) throw new Error('Vui lòng nhập lý do khiếu nại minh bạch!');

  const attendance = await DiemDanhKhuonMat.findById(attendanceId).populate('caLam suKien');
  if (!attendance) throw new Error('Không tìm thấy bản ghi chấm công!');

  await AuditLog.create({
    action: 'ATTENDANCE_COMPLAINT_SUBMITTED',
    entity: 'DiemDanhKhuonMat',
    entityId: attendance._id,
    newValue: JSON.stringify({ reason: reason.trim(), desiredCheckIn, desiredCheckOut }),
    reason: `Nhân viên gửi khiếu nại: ${reason.trim()}`,
    performedBy: actor._id || actor.id,
    performedByName: actor.fullname || actor.username
  });

  return {
    success: true,
    message: 'Khiếu nại của bạn đã được gửi thành công đến Phòng Nhân sự (HR). HR sẽ xem xét và phản hồi trong thời gian sớm nhất!'
  };
}

/**
 * Điều chỉnh chấm công có kiểm soát và lưu vết (Audit Trail)
 */
async function adjustAttendance({ attendanceId, newCheckIn, newCheckOut, reason }, actor) {
  if (!actor || !['hr', 'manager', 'admin', 'HR', 'MANAGER', 'ADMIN'].includes(actor.role)) {
    throw new Error('Chỉ Nhân sự (HR) hoặc Quản lý mới có quyền điều chỉnh bản ghi chấm công!');
  }

  if (!reason || !reason.trim()) {
    throw new Error('Bắt buộc phải nhập lý do điều chỉnh chấm công minh bạch!');
  }

  const attendance = await DiemDanhKhuonMat.findById(attendanceId).populate('caLam');
  if (!attendance) {
    throw new Error('Không tìm thấy bản ghi chấm công cần điều chỉnh!');
  }

  const oldValue = attendance.thoiGian.toISOString();
  const newValue = (newCheckIn || newCheckOut || new Date()).toISOString();

  await AuditLog.create({
    action: 'ADJUST_ATTENDANCE',
    entity: 'DiemDanhKhuonMat',
    entityId: attendance._id,
    oldValue: JSON.stringify({ thoiGian: oldValue, loai: attendance.loai }),
    newValue: JSON.stringify({ thoiGian: newValue, newCheckIn, newCheckOut }),
    reason: reason.trim(),
    performedBy: actor._id || actor.id,
    performedByName: actor.fullname || actor.username || 'Chuyên viên Nhân sự'
  });

  if (attendance.caLam) {
    const bangCong = await BangCong.findOne({ suKien: attendance.suKien });
    if (bangCong) {
      const detail = bangCong.danhSachChiTiet.find(d => String(d.caLamId) === String(attendance.caLam._id));
      if (detail) {
        detail.lichSuDieuChinh.push({
          gioCu: detail.soGioCong,
          gioMoi: detail.soGioCong,
          lyDo: reason.trim(),
          suaBoi: actor._id || actor.id,
          ngaySua: new Date()
        });
        if (newCheckIn) detail.gioVaoThucTe = new Date(newCheckIn);
        if (newCheckOut) detail.gioRaThucTe = new Date(newCheckOut);
        await bangCong.save();
      }
    }
  }

  return {
    success: true,
    message: 'Đã lưu vết điều chỉnh chấm công thành công vào nhật ký kiểm toán (Audit Trail)!'
  };
}

/**
 * Tự động đánh dấu "VẮNG" và "THIẾU DỮ LIỆU" đối với ca làm việc:
 * 1. Có check-in mà thiếu check-out: đánh dấu thiếu dữ liệu, không tự tính đủ giờ (số giờ công = 0)
 * 2. Hết giờ ca mà không check-in: đánh dấu VẮNG MẶT
 * 3. Vắng mặt hoặc check-in muộn quá ngưỡng: cảnh báo nhân viên tổ chức tìm người thay khẩn cấp
 */
async function autoMarkAbsentShifts() {
  const serverNow = new Date();
  const config = await getWorkforceConfig();
  const lateThresholdMinutes = config.lateThresholdMinutes || 30;

  // 1. Ca đã kết thúc nhưng chỉ có check-in mà thiếu check-out -> đánh dấu thiếu dữ liệu, không tự tính đủ giờ
  const missingCheckoutShifts = await CaLam.find({
    gioRa: { $lt: serverNow },
    trangThai: 'dang_lam'
  }).populate('nhanVien suKien');

  for (const shift of missingCheckoutShifts) {
    const checkInRecord = await DiemDanhKhuonMat.findOne({
      caLam: shift._id,
      loai: 'CHECK_IN'
    });
    const checkOutRecord = await DiemDanhKhuonMat.findOne({
      caLam: shift._id,
      loai: 'CHECK_OUT'
    });

    if (checkInRecord && !checkOutRecord) {
      shift.trangThai = 'thieu_du_lieu';
      shift.taskStatus = 'thieu_du_lieu';
      shift.isMissingCheckout = true;
      shift.lyDoTuChoi = 'Thiếu dữ liệu check-out: Có check-in nhưng không check-out trước khi kết thúc ca làm. Cần HR/Trưởng ca xác minh.';
      await shift.save();

      if (shift.suKien) {
        const bangCong = await BangCong.findOne({ suKien: shift.suKien._id });
        if (bangCong) {
          const detail = bangCong.danhSachChiTiet.find(d => String(d.caLamId) === String(shift._id));
          if (detail) {
            detail.soGioCong = 0;
            detail.thanhTien = 0;
            detail.ghiChu = 'THIẾU DỮ LIỆU (Có check-in nhưng không check-out)';
            await bangCong.save();
          }
        }
      }

      try {
        await AuditLog.create({
          action: 'FLAG_MISSING_CHECKOUT',
          entity: 'CaLam',
          entityId: shift._id,
          actorId: shift.nhanVien?._id,
          actorName: shift.nhanVien?.fullname || shift.nhanVien?.username || 'Nhân sự',
          reason: 'Có check-in mà thiếu check-out khi ca kết thúc. Hệ thống tự động đánh dấu thiếu dữ liệu và không tính giờ công.',
          details: `Ca: ${shift.viTri || shift.tieuDe}, Sự kiện: ${shift.suKien?.title}`
        });
      } catch (_) {}
    }
  }

  // 2. Ca chưa có check-in mà đã quá giờ ra: đánh dấu VẮNG MẶT
  const expiredShifts = await CaLam.find({
    gioRa: { $lt: serverNow },
    trangThai: { $in: ['nhap', 'cho_phan_hoi', 'da_nhan', 'chua_bat_dau'] }
  }).populate('nhanVien suKien');

  let markedCount = 0;
  for (const shift of expiredShifts) {
    const checkInRecord = await DiemDanhKhuonMat.findOne({
      caLam: shift._id,
      loai: 'CHECK_IN'
    });

    if (!checkInRecord) {
      shift.trangThai = 'qua_han';
      shift.taskStatus = 'hoan_thanh';
      shift.lyDoTuChoi = 'Tự động đánh dấu VẮNG MẶT: Không chấm công vào ca trước khi kết thúc ca làm.';
      await shift.save();

      if (shift.suKien) {
        const bangCong = await BangCong.findOne({ suKien: shift.suKien._id });
        if (bangCong) {
          const detail = bangCong.danhSachChiTiet.find(d => String(d.caLamId) === String(shift._id));
          if (detail) {
            detail.soGioCong = 0;
            detail.thanhTien = 0;
            detail.ghiChu = 'VẮNG MẶT (Không chấm công)';
            await bangCong.save();
          }
        }
      }

      markedCount++;
    }
  }

  // 3. Vắng mặt hoặc check-in muộn quá ngưỡng: cảnh báo nhân viên tổ chức tìm người thay khẩn cấp
  const startingShifts = await CaLam.find({
    gioVao: { $lt: new Date(serverNow.getTime() - lateThresholdMinutes * 60 * 1000) },
    gioRa: { $gt: serverNow },
    trangThai: { $in: ['da_nhan', 'chua_bat_dau'] }
  }).populate('nhanVien suKien');

  for (const shift of startingShifts) {
    const checkInRecord = await DiemDanhKhuonMat.findOne({
      caLam: shift._id,
      loai: 'CHECK_IN'
    });

    if (!checkInRecord && !shift.replacementAlertSent) {
      shift.replacementAlertSent = true;
      await shift.save();

      try {
        const organizers = await User.find({ role: { $in: ['ORGANIZER', 'organizer', 'event_organizer'] } });
        for (const org of organizers) {
          await Notification.create({
            userId: org._id,
            title: `[KHẨN CẤP] Nhân sự vắng/trễ ca quá ${lateThresholdMinutes} phút: ${shift.nhanVien?.fullname || 'Chưa rõ'}`,
            message: `Ca trực "${shift.viTri || shift.tieuDe}" sự kiện "${shift.suKien?.title}" đã quá hạn vào ca ${lateThresholdMinutes} phút mà chưa check-in. Vui lòng tìm người thay thế khẩn cấp!`,
            type: 'WARNING'
          });
        }
      } catch (_) {}
    }
  }

  return markedCount;
}

/**
 * ══ 5. GỬI YÊU CẦU DUYỆT CHẤM CÔNG NGOÀI KHU VỰC ══
 * Bắt buộc nhập lý do, gửi trưởng ca; trạng thái "Ngoài khu vực – chờ duyệt"
 * Chỉ được tính công sau khi được Trưởng ca / Quản lý / HR phê duyệt.
 */
async function requestOutOfZoneAttendanceApproval(input = {}, actor) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập hợp lệ để gửi yêu cầu duyệt ngoài khu vực!');
  }
  const userId = actor._id || actor.id;
  const user = await User.findById(userId);
  if (!user) throw new Error('Không tìm thấy tài khoản nhân viên!');

  if (!input.reason || !input.reason.trim()) {
    throw new Error('Bắt buộc phải nhập lý do cụ thể cần chấm công ngoài khu vực!');
  }

  // Lấy ca làm hôm nay của nhân viên
  const todayStatus = await getTodayShiftAndAttendance(actor);
  const shift = todayStatus.shift;
  if (!shift) {
    throw new Error('Không tìm thấy ca làm việc được phân công hôm nay để gửi yêu cầu!');
  }

  const caLam = await CaLam.findById(shift.id).populate('suKien');
  if (!caLam) throw new Error('Không tìm thấy ca làm việc!');

  const venueLat = caLam.suKien?.venueCoordinates?.latitude || 10.7997;
  const venueLng = caLam.suKien?.venueCoordinates?.longitude || 106.6667;
  const config = await getWorkforceConfig();
  const allowedRadius = (caLam.suKien && typeof caLam.suKien.maxGpsRadiusMeters === 'number')
    ? caLam.suKien.maxGpsRadiusMeters
    : config.maxGpsDistanceMeters;

  const lat = Number(input.latitude || 0);
  const lng = Number(input.longitude || 0);
  const realDistance = calculateHaversineDistanceMeters(lat, lng, venueLat, venueLng);
  const isMock = Boolean(input.accuracy && Number(input.accuracy) > 200);

  const request = new OutOfZoneAttendanceRequest({
    staffId: user._id,
    staffName: user.fullname || user.username,
    caLamId: caLam._id,
    eventId: caLam.suKien?._id || caLam.suKien,
    eventTitle: caLam.suKien?.title || 'Sự kiện Lumina EMS',
    type: input.type || 'CHECK_IN',
    requestedAt: new Date(),
    latitude: lat,
    longitude: lng,
    distanceMeters: realDistance,
    allowedRadiusMeters: allowedRadius,
    accuracyMeters: input.accuracy || 0,
    isMockSuspected: isMock,
    reason: input.reason.trim(),
    supervisorName: input.supervisorName?.trim() || 'Trưởng ca kiểm soát hiện trường',
    status: 'PENDING_APPROVAL',
    statusText: 'Ngoài khu vực – chờ duyệt'
  });

  await request.save();

  // Báo cho Quản lý / Trưởng ca / HR
  try {
    const managers = await User.find({ role: { $in: ['MANAGER', 'manager', 'HR', 'hr', 'ADMIN', 'admin'] } });
    for (const mgr of managers) {
      await Notification.create({
        userId: mgr._id,
        title: `Yêu cầu duyệt ngoài khu vực: ${user.fullname || user.username}`,
        message: `Nhân viên ${user.fullname || user.username} gửi yêu cầu duyệt chấm công ngoài khu vực (${realDistance}m > ${allowedRadius}m). Lý do: "${input.reason.trim()}". Trưởng ca: ${request.supervisorName}.`,
        type: 'WARNING'
      });
    }
  } catch (_) {}

  // Ghi nhật ký kiểm toán
  await AuditLog.create({
    action: 'SUBMIT_OUT_OF_ZONE_REQUEST',
    entity: 'ATTENDANCE',
    entityId: String(request._id),
    actorId: user._id,
    actorName: user.fullname || user.username,
    reason: input.reason.trim(),
    details: `Gửi yêu cầu duyệt ngoài khu vực: Cách ${realDistance}m, lý do: "${input.reason.trim()}"`
  });

  return {
    success: true,
    message: `Đã gửi yêu cầu duyệt chấm công ngoài khu vực tới ${request.supervisorName}. Trạng thái: "Ngoài khu vực – chờ duyệt". Công làm việc chỉ được tính sau khi Trưởng ca phê duyệt.`,
    requestId: String(request._id),
    status: request.status,
    statusText: request.statusText,
    distanceMeters: realDistance,
    allowedRadiusMeters: allowedRadius
  };
}

/**
 * ══ 6. PHÊ DUYỆT CHẤM CÔNG NGOÀI KHU VỰC ══
 * Chỉ khi Trưởng ca / Quản lý / HR duyệt thì mới ghi nhận công vào CSDL Bảng công.
 * Lưu đầy đủ: ai duyệt, lúc nào, lý do, vị trí và khoảng cách gốc.
 */
async function approveOutOfZoneAttendance(input = {}, actor) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập với thẩm quyền Trưởng ca / Quản lý / HR!');
  }
  const approverId = actor._id || actor.id;
  const approver = await User.findById(approverId);
  if (!approver) throw new Error('Không tìm thấy tài khoản người duyệt!');

  const reqId = input.requestId;
  const request = await OutOfZoneAttendanceRequest.findById(reqId);
  if (!request) throw new Error('Không tìm thấy yêu cầu duyệt chấm công ngoài khu vực!');

  if (request.status !== 'PENDING_APPROVAL') {
    throw new Error(`Yêu cầu này đã được xử lý trước đó (${request.statusText})!`);
  }

  const action = String(input.action || 'APPROVE').toUpperCase();
  const serverNow = new Date();

  if (action === 'APPROVE') {
    request.status = 'APPROVED';
    request.statusText = 'Đã duyệt ngoài khu vực';
    request.reviewedBy = approver._id;
    request.reviewedByName = approver.fullname || approver.username;
    request.reviewedAt = serverNow;
    request.reviewNote = input.reviewNote || 'Trưởng ca đồng ý duyệt chấm công ngoài khu vực.';

    // Ghi nhận chấm công hợp lệ vào DiemDanhKhuonMat
    const diemDanh = new DiemDanhKhuonMat({
      caLam: request.caLamId,
      nhanVien: request.staffId,
      suKien: request.eventId,
      loai: request.type,
      thoiGian: request.requestedAt,
      viTriDiemDanh: `Ngoài khu vực (Cách ${request.distanceMeters}m - Trưởng ca ${approver.fullname || approver.username} đã duyệt)`,
      viTriGPS: {
        latitude: request.latitude,
        longitude: request.longitude,
        distanceMeters: request.distanceMeters,
        isValid: true
      },
      khuonMatKhop: true,
      doTinCay: 0.95,
      deviceInfo: 'Được phê duyệt bởi ' + (approver.fullname || approver.username),
      xacNhanTay: true,
      lyDoXacNhanTay: `[DUYỆT NGOÀI KHU VỰC] ${request.reason}`,
      nguoiXacNhan: approver._id
    });
    await diemDanh.save();
    request.attendanceRecordId = diemDanh._id;
    await request.save();

    // Cập nhật ca làm việc
    const caLam = await CaLam.findById(request.caLamId).populate('suKien');
    if (caLam) {
      if (request.type === 'CHECK_IN') {
        caLam.trangThai = 'dang_lam';
        caLam.taskStatus = 'dang_lam';
        caLam.gioVaoThucTe = request.requestedAt;
      } else {
        caLam.trangThai = 'cho_xac_nhan';
        caLam.taskStatus = 'cho_xac_nhan';
        caLam.gioRaThucTe = request.requestedAt;
      }
      await caLam.save();

      // BÂY GIỜ MỚI ĐƯỢC TÍNH CÔNG VÀO BẢNG CÔNG CỦA HR
      let bangCong = await BangCong.findOne({ suKien: caLam.suKien?._id || caLam.suKien });
      if (!bangCong) {
        bangCong = new BangCong({
          suKien: caLam.suKien?._id || caLam.suKien,
          tenBangCong: `Bảng chấm công sự kiện - ${formatVNDate(serverNow)}`,
          kyCong: `${serverNow.getFullYear()}-${String(serverNow.getMonth() + 1).padStart(2, '0')}`,
          danhSachChiTiet: [],
          trangThai: 'CHO_XAC_NHAN',
          nguoiLap: approver._id
        });
      }

      const detailIdx = bangCong.danhSachChiTiet.findIndex(
        d => String(d.caLamId) === String(caLam._id) && String(d.nhanVienId) === String(request.staffId)
      );
      const noteText = `Đã duyệt ngoài khu vực (Cách ${request.distanceMeters}m) - Lý do: ${request.reason}`;

      if (detailIdx >= 0) {
        if (request.type === 'CHECK_IN') {
          bangCong.danhSachChiTiet[detailIdx].gioVaoThucTe = request.requestedAt;
          bangCong.danhSachChiTiet[detailIdx].ghiChu = noteText;
        } else {
          bangCong.danhSachChiTiet[detailIdx].gioRaThucTe = request.requestedAt;
          if (bangCong.danhSachChiTiet[detailIdx].gioVaoThucTe) {
            const diffMs = request.requestedAt - new Date(bangCong.danhSachChiTiet[detailIdx].gioVaoThucTe);
            const hrs = Number((diffMs / 3600000).toFixed(2));
            bangCong.danhSachChiTiet[detailIdx].soGioCong = hrs;
            bangCong.danhSachChiTiet[detailIdx].thanhTien = hrs * (bangCong.danhSachChiTiet[detailIdx].donGia || caLam.donGia || 65000);
          }
        }
      } else {
        bangCong.danhSachChiTiet.push({
          caLamId: caLam._id,
          nhanVienId: request.staffId,
          tenNhanVien: request.staffName,
          viTri: caLam.viTri,
          gioVaoThucTe: request.type === 'CHECK_IN' ? request.requestedAt : null,
          gioRaThucTe: request.type === 'CHECK_OUT' ? request.requestedAt : null,
          soGioCong: 0,
          donGia: caLam.donGia || 65000,
          thanhTien: 0,
          ghiChu: noteText
        });
      }
      await bangCong.save();
    }

    // Gửi thông báo cho nhân viên
    try {
      await Notification.create({
        userId: request.staffId,
        title: 'Yêu cầu chấm công ngoài khu vực ĐÃ ĐƯỢC DUYỆT',
        message: `Trưởng ca ${approver.fullname || approver.username} đã duyệt chấm công ngoài khu vực cho bạn. Công làm việc đã được tính vào hệ thống.`,
        type: 'SUCCESS'
      });
    } catch (_) {}

    // Ghi nhật ký kiểm toán: ai duyệt, lúc nào, lý do, vị trí và khoảng cách gốc
    await AuditLog.create({
      action: 'APPROVE_OUT_OF_ZONE_ATTENDANCE',
      entity: 'ATTENDANCE',
      entityId: String(request._id),
      actorId: approver._id,
      actorName: approver.fullname || approver.username,
      reason: input.reviewNote || 'Trưởng ca đồng ý duyệt chấm công ngoài khu vực.',
      details: `Duyệt chấm công ngoài khu vực cho ${request.staffName}. Lý do: "${request.reason}". Tọa độ gốc: (${request.latitude}, ${request.longitude}), Khoảng cách gốc: ${request.distanceMeters}m. Người duyệt: ${approver.fullname || approver.username} lúc ${serverNow.toISOString()}.`
    });

    return {
      success: true,
      message: `Đã phê duyệt chấm công ngoài khu vực cho nhân viên ${request.staffName}. Công làm việc đã được tính vào hệ thống.`,
      request
    };
  } else {
    request.status = 'REJECTED';
    request.statusText = 'Bị từ chối ngoài khu vực';
    request.reviewedBy = approver._id;
    request.reviewedByName = approver.fullname || approver.username;
    request.reviewedAt = serverNow;
    request.reviewNote = input.reviewNote || 'Trưởng ca từ chối yêu cầu ngoài khu vực.';
    await request.save();

    try {
      await Notification.create({
        userId: request.staffId,
        title: 'Yêu cầu chấm công ngoài khu vực BỊ TỪ CHỐI',
        message: `Yêu cầu chấm công ngoài khu vực của bạn bị từ chối (${request.reviewNote}). Công làm việc KHÔNG được tính.`,
        type: 'ERROR'
      });
    } catch (_) {}

    await AuditLog.create({
      action: 'REJECT_OUT_OF_ZONE_ATTENDANCE',
      entity: 'ATTENDANCE',
      entityId: String(request._id),
      actorId: approver._id,
      actorName: approver.fullname || approver.username,
      reason: input.reviewNote || 'Trưởng ca từ chối yêu cầu ngoài khu vực.',
      details: `Từ chối chấm công ngoài khu vực của ${request.staffName} (Cách ${request.distanceMeters}m). Ghi chú: ${request.reviewNote}`
    });

    return {
      success: true,
      message: `Đã từ chối yêu cầu chấm công ngoài khu vực của ${request.staffName}. Công làm việc không được tính.`,
      request
    };
  }
}

async function getMyOutOfZoneRequests(actor) {
  if (!actor || (!actor._id && !actor.id)) return [];
  const userId = actor._id || actor.id;
  const requests = await OutOfZoneAttendanceRequest.find({ staffId: userId }).sort({ requestedAt: -1 }).limit(20);
  return requests.map(r => ({
    id: String(r._id),
    type: r.type,
    requestedAt: r.requestedAt ? r.requestedAt.toISOString() : null,
    distanceMeters: r.distanceMeters,
    allowedRadiusMeters: r.allowedRadiusMeters,
    reason: r.reason,
    supervisorName: r.supervisorName,
    status: r.status,
    statusText: r.statusText,
    reviewedByName: r.reviewedByName,
    reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
    reviewNote: r.reviewNote
  }));
}

/**
 * GHI NHẬN LẦN THỬ FACE ID THẤT BẠI KHI ĐỘ GIỐNG < NGƯỠNG (Phục vụ Bước 5 khi nút Xác nhận ở giao diện đang khóa)
 * Máy chủ tự kiểm tra lại vector 128D thực tế để ghi AuditLog và mở khóa đường dự phòng khi đạt maxFaceRetryAttempts.
 */
async function recordFailedFaceAttempt(input = {}, actor) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập hợp lệ!');
  }
  const user = await User.findById(actor._id || actor.id);
  if (!user) throw new Error('Không tìm thấy tài khoản nhân viên!');

  const config = await getWorkforceConfig();
  const checkType = String(input.type || 'CHECK_IN').toUpperCase();

  let registeredFace = user.faceDescriptor;
  let registeredMultiFaces = Array.isArray(user.faceDescriptors) ? user.faceDescriptors : [];
  if (!Array.isArray(registeredFace) || registeredFace.length !== 128) {
    const uFace = await UserFace.findOne({ userId: user._id });
    if (uFace && Array.isArray(uFace.faceDescriptor) && uFace.faceDescriptor.length === 128) {
      registeredFace = uFace.faceDescriptor;
      if (Array.isArray(uFace.faceDescriptors) && uFace.faceDescriptors.length > 0) {
        registeredMultiFaces = uFace.faceDescriptors;
      }
    }
  }

  let dist = null;
  let simPct = 0;
  if (
    Array.isArray(input.descriptor) &&
    input.descriptor.length === 128 &&
    Array.isArray(registeredFace) &&
    registeredFace.length === 128
  ) {
    dist = bestEuclideanDistance(input.descriptor, registeredFace, registeredMultiFaces);
    simPct = similarityPercent(dist, { formula: config.faceSimilarityFormula });
  }

  const caLam = await ensureTodayShiftForStaff(user, new Date());
  const venueLat = caLam?.suKien?.venueCoordinates?.latitude ?? 10.7997;
  const venueLng = caLam?.suKien?.venueCoordinates?.longitude ?? 106.6667;
  const allowedRadius = config.maxGpsDistanceMeters;
  const gpsDist = (input.viTriGPS && input.viTriGPS.latitude != null && input.viTriGPS.longitude != null)
    ? calculateHaversineDistanceMeters(Number(input.viTriGPS.latitude), Number(input.viTriGPS.longitude), venueLat, venueLng)
    : null;
  const outOfRange = gpsDist == null ? true : gpsDist > allowedRadius;
  const flags = ['FACE_MISMATCH'];
  if (outOfRange) flags.push('OUT_OF_RANGE');

  await writeAttendanceAudit({
    action: 'ATTENDANCE_FACE_MISMATCH',
    actor: user,
    targetUser: user,
    result: 'FAILED_FACE_MISMATCH',
    type: checkType,
    entityId: caLam?._id,
    faceDistance: dist,
    similarityPct: simPct,
    similarityThresholdPct: config.faceSimilarityThresholdPercent,
    similarityFormula: config.faceSimilarityFormula,
    faceThreshold: config.faceMatchThreshold,
    gpsDistanceMeters: gpsDist,
    allowedRadius,
    isOutOfRange: outOfRange,
    flags,
    reason: input.reason || `Thử nhận diện không đạt ngưỡng: độ giống ${simPct}% < ${config.faceSimilarityThresholdPercent}%`
  });

  const failedAttempts = await countRecentFaceFailures(user._id);
  const maxRetryAttempts = config.maxFaceRetryAttempts;
  return {
    failedAttempts,
    maxRetryAttempts,
    canUseManualFallback: failedAttempts >= maxRetryAttempts,
    similarity: simPct,
    distance: dist != null && isFinite(dist) ? Number(dist.toFixed(4)) : null,
    thresholdPercent: config.faceSimilarityThresholdPercent
  };
}

// ══════════════════════════════════════════════════════════════════════
// BƯỚC 6: CẤU HÌNH & CÔNG CỤ HIỆU CHỈNH NGƯỠNG KHUÔN MẶT (CHỈ CHO NHÂN SỰ / QUẢN LÝ)
// ══════════════════════════════════════════════════════════════════════
const CALIBRATION_ALLOWED_ROLES = ['hr', 'manager', 'business_administrator', 'bizadmin', 'admin', 'executive'];

function assertCalibrationPermission(actor) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Yêu cầu đăng nhập hợp lệ!');
  }
  const role = String(actor.role || '').toLowerCase();
  if (!CALIBRATION_ALLOWED_ROLES.includes(role)) {
    throw new Error('Chỉ Nhân sự (HR) hoặc Quản lý mới được phép truy cập công cụ hiệu chỉnh và cấu hình ngưỡng nhận diện khuôn mặt!');
  }
}

async function getFaceAttendanceConfig(actor) {
  assertCalibrationPermission(actor);
  const cfg = await getWorkforceConfig();
  return {
    thresholdPercent: cfg.faceSimilarityThresholdPercent,
    formula: cfg.faceSimilarityFormula,
    maxEuclideanDistance: cfg.faceMatchThreshold,
    maxRetryAttempts: cfg.maxFaceRetryAttempts,
    maxGpsDistanceMeters: cfg.maxGpsDistanceMeters
  };
}

async function updateFaceAttendanceConfig(input = {}, actor) {
  assertCalibrationPermission(actor);
  const thresholdPercent = Number(input.thresholdPercent ?? input.faceSimilarityThresholdPercent);
  if (!Number.isFinite(thresholdPercent) || thresholdPercent < 1 || thresholdPercent > 99.9) {
    throw new Error('Ngưỡng độ giống phải nằm trong khoảng từ 1% đến 99.9%!');
  }
  const rawFormula = input.formula || input.faceSimilarityFormula;
  const formula = rawFormula && SUPPORTED_SIMILARITY_FORMULAS[rawFormula]
    ? rawFormula
    : null;
  const cleanReason = String(input.reason || 'Hiệu chỉnh ngưỡng độ giống khuôn mặt').trim();
  if (!cleanReason) {
    throw new Error('Vui lòng nhập lý do thay đổi cấu hình ngưỡng!');
  }

  let ruleSet = await WorkforceRuleSet.findOne({ isActive: true }).sort({ updatedAt: -1 });
  if (!ruleSet) {
    ruleSet = await WorkforceRuleSet.findOne().sort({ updatedAt: -1 });
  }
  if (!ruleSet) {
    ruleSet = new WorkforceRuleSet({
      ruleCode: 'LUMINA_DEFAULT_RULESET',
      name: 'Bộ Quy Tắc Chấm Công & Nhân Sự Lumina',
      effectiveFrom: new Date('2025-01-01'),
      isActive: true
    });
  }

  const prevThreshold = ruleSet.faceSimilarityThresholdPercent ?? DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT;
  const prevFormula = ruleSet.faceSimilarityFormula || DEFAULT_FACE_SIMILARITY_FORMULA;
  const nextFormula = formula || prevFormula;
  const nextMaxDist = maxDistanceForThreshold(thresholdPercent, nextFormula);

  ruleSet.faceSimilarityThresholdPercent = Number(thresholdPercent.toFixed(2));
  ruleSet.faceSimilarityFormula = nextFormula;
  ruleSet.faceMatchThreshold = nextMaxDist;
  if (input.maxRetryAttempts != null && Number.isFinite(Number(input.maxRetryAttempts))) {
    ruleSet.maxFaceRetryAttempts = Math.max(1, Math.min(10, Math.round(Number(input.maxRetryAttempts))));
  }
  if (input.maxGpsDistanceMeters != null && Number.isFinite(Number(input.maxGpsDistanceMeters))) {
    ruleSet.maxGpsDistanceMeters = Math.max(50, Math.round(Number(input.maxGpsDistanceMeters)));
  }

  ruleSet.history = ruleSet.history || [];
  ruleSet.history.push({
    changedBy: actor._id || actor.id,
    changedByName: actor.fullname || actor.username || 'Nhân sự / Quản lý',
    changedAt: new Date(),
    reason: cleanReason,
    changesSummary: `Ngưỡng độ giống: ${prevThreshold}% → ${ruleSet.faceSimilarityThresholdPercent}% | Công thức: ${prevFormula} → ${nextFormula} | Khoảng cách tối đa: ${nextMaxDist}`
  });
  await ruleSet.save();

  await AuditLog.create({
    actorId: actor._id || actor.id,
    userName: actor.fullname || actor.username,
    userRole: actor.role,
    action: 'UPDATE_FACE_ATTENDANCE_CONFIG',
    entity: 'WorkforceRuleSet',
    entityId: String(ruleSet._id),
    oldValue: { thresholdPercent: prevThreshold, formula: prevFormula },
    newValue: {
      thresholdPercent: ruleSet.faceSimilarityThresholdPercent,
      formula: ruleSet.faceSimilarityFormula,
      maxEuclideanDistance: nextMaxDist,
      maxRetryAttempts: ruleSet.maxFaceRetryAttempts
    },
    reason: cleanReason
  });

  return {
    thresholdPercent: ruleSet.faceSimilarityThresholdPercent,
    formula: ruleSet.faceSimilarityFormula,
    maxEuclideanDistance: nextMaxDist,
    maxRetryAttempts: ruleSet.maxFaceRetryAttempts,
    maxGpsDistanceMeters: ruleSet.maxGpsDistanceMeters
  };
}

async function recordFaceCalibrationTrial(input = {}, actor) {
  assertCalibrationPermission(actor);
  const { targetStaffId, descriptor, sampleType, lightingCondition, note } = input;
  const normSampleType = String(sampleType || '').toUpperCase();
  if (!['GENUINE', 'IMPOSTOR'].includes(normSampleType)) {
    throw new Error('Loại mẫu hiệu chỉnh phải là GENUINE (Người thật) hoặc IMPOSTOR (Người khác)!');
  }

  const targetUser = await User.findById(targetStaffId || actor._id || actor.id);
  if (!targetUser) throw new Error('Không tìm thấy nhân sự đích để đối chiếu hiệu chỉnh!');

  let registeredFace = targetUser.faceDescriptor;
  let registeredMultiFaces = Array.isArray(targetUser.faceDescriptors) ? targetUser.faceDescriptors : [];
  if (!Array.isArray(registeredFace) || registeredFace.length !== 128) {
    const uFace = await UserFace.findOne({ userId: targetUser._id });
    if (uFace && Array.isArray(uFace.faceDescriptor) && uFace.faceDescriptor.length === 128) {
      registeredFace = uFace.faceDescriptor;
      if (Array.isArray(uFace.faceDescriptors) && uFace.faceDescriptors.length > 0) {
        registeredMultiFaces = uFace.faceDescriptors;
      }
    }
  }
  if (!Array.isArray(registeredFace) || registeredFace.length !== 128) {
    throw new Error(`Nhân sự "${targetUser.fullname || targetUser.username}" chưa có vector khuôn mặt 128 chiều để đo khoảng cách!`);
  }

  if (!Array.isArray(descriptor) || descriptor.length !== 128 || descriptor.some(v => typeof v !== 'number' || !Number.isFinite(v))) {
    throw new Error('Vector khuôn mặt thử nghiệm không hợp lệ (bắt buộc mảng 128 số thực)!');
  }

  const cfg = await getWorkforceConfig();
  const dist = Number(bestEuclideanDistance(descriptor, registeredFace, registeredMultiFaces).toFixed(4));
  const simPct = similarityPercent(dist, { formula: cfg.faceSimilarityFormula });

  const sample = await FaceCalibrationSample.create({
    targetStaffId: targetUser._id,
    targetStaffName: targetUser.fullname || targetUser.username,
    sampleType: normSampleType,
    distance: dist,
    similarityAtRecord: simPct,
    formulaAtRecord: cfg.faceSimilarityFormula,
    lightingCondition: lightingCondition || 'Đủ sáng tiêu chuẩn',
    note: note || '',
    recordedById: actor._id || actor.id,
    recordedByName: actor.fullname || actor.username || 'Nhân sự / Quản lý',
    recordedByRole: actor.role || ''
  });

  await AuditLog.create({
    actorId: actor._id || actor.id,
    userName: actor.fullname || actor.username,
    userRole: actor.role,
    action: 'RECORD_FACE_CALIBRATION_SAMPLE',
    entity: 'FaceCalibrationSample',
    entityId: String(sample._id),
    newValue: {
      targetStaffId: String(targetUser._id),
      targetStaffName: targetUser.fullname || targetUser.username,
      sampleType: normSampleType,
      distance: dist,
      similarityPercent: simPct,
      formula: cfg.faceSimilarityFormula
    },
    reason: `Ghi mẫu hiệu chỉnh (${normSampleType === 'GENUINE' ? 'Người thật' : 'Người khác'}) cho ${targetUser.fullname || targetUser.username}`
  });

  return {
    id: String(sample._id),
    targetStaffId: String(targetUser._id),
    targetStaffName: sample.targetStaffName,
    sampleType: sample.sampleType,
    distance: sample.distance,
    similarityPercent: simPct,
    formula: cfg.faceSimilarityFormula,
    lightingCondition: sample.lightingCondition,
    note: sample.note,
    recordedByName: sample.recordedByName,
    createdAt: sample.createdAt.toISOString()
  };
}

function computeDistributionStats(distances, formula) {
  if (!distances || distances.length === 0) {
    return {
      count: 0,
      minDistance: 0,
      maxDistance: 0,
      meanDistance: 0,
      medianDistance: 0,
      p95Distance: 0,
      minSimilarity: 0,
      maxSimilarity: 0,
      meanSimilarity: 0
    };
  }
  const sorted = [...distances].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, d) => acc + d, 0);
  const median = n % 2 === 1 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const p95Idx = Math.min(n - 1, Math.floor(n * 0.95));
  const sims = sorted.map(d => similarityPercent(d, { formula }));
  const simSum = sims.reduce((acc, s) => acc + s, 0);

  return {
    count: n,
    minDistance: Number(sorted[0].toFixed(4)),
    maxDistance: Number(sorted[n - 1].toFixed(4)),
    meanDistance: Number((sum / n).toFixed(4)),
    medianDistance: Number(median.toFixed(4)),
    p95Distance: Number(sorted[p95Idx].toFixed(4)),
    minSimilarity: Number(Math.min(...sims).toFixed(2)),
    maxSimilarity: Number(Math.max(...sims).toFixed(2)),
    meanSimilarity: Number((simSum / n).toFixed(2))
  };
}

async function getFaceCalibrationReport(options = {}, actor) {
  assertCalibrationPermission(actor);
  const cfg = await getWorkforceConfig();
  const activeFormula = (options.formula && SUPPORTED_SIMILARITY_FORMULAS[options.formula])
    ? options.formula
    : cfg.faceSimilarityFormula;
  const activeThreshold = (options.candidateThresholdPercent != null && Number.isFinite(Number(options.candidateThresholdPercent)))
    ? Number(options.candidateThresholdPercent)
    : cfg.faceSimilarityThresholdPercent;

  const samples = await FaceCalibrationSample.find().sort({ createdAt: -1 }).limit(300).lean();
  const genuineDistances = samples.filter(s => s.sampleType === 'GENUINE').map(s => Number(s.distance));
  const impostorDistances = samples.filter(s => s.sampleType === 'IMPOSTOR').map(s => Number(s.distance));

  const genuineStats = computeDistributionStats(genuineDistances, activeFormula);
  const impostorStats = computeDistributionStats(impostorDistances, activeFormula);

  const evalAtThreshold = (th) => {
    const genSims = genuineDistances.map(d => similarityPercent(d, { formula: activeFormula }));
    const impSims = impostorDistances.map(d => similarityPercent(d, { formula: activeFormula }));
    const falseRejects = genSims.filter(s => s < th).length;
    const falseAccepts = impSims.filter(s => s >= th).length;
    const frr = genSims.length > 0 ? Number(((falseRejects / genSims.length) * 100).toFixed(2)) : 0;
    const far = impSims.length > 0 ? Number(((falseAccepts / impSims.length) * 100).toFixed(2)) : 0;
    const total = genSims.length + impSims.length;
    const accuracy = total > 0
      ? Number((((total - falseRejects - falseAccepts) / total) * 100).toFixed(2))
      : 100;
    return {
      thresholdPercent: th,
      maxDistance: maxDistanceForThreshold(th, activeFormula),
      falseRejectRatePercent: frr,
      falseAcceptRatePercent: far,
      accuracyPercent: accuracy
    };
  };

  const candidates = [75, 80, 85, 87, 89, 90, 92, 95];
  if (!candidates.includes(activeThreshold)) {
    candidates.push(activeThreshold);
    candidates.sort((a, b) => a - b);
  }
  const thresholdSweep = candidates.map(th => evalAtThreshold(th));
  const currentEval = evalAtThreshold(activeThreshold);

  // Gợi ý ngưỡng tối ưu: ưu tiên FAR = 0% (không nhận nhầm người khác) và FRR thấp nhất
  let recommendedThresholdPercent = activeThreshold;
  if (genuineDistances.length > 0 || impostorDistances.length > 0) {
    const scored = [...thresholdSweep].sort((a, b) => {
      const costA = a.falseAcceptRatePercent * 3 + a.falseRejectRatePercent;
      const costB = b.falseAcceptRatePercent * 3 + b.falseRejectRatePercent;
      if (costA !== costB) return costA - costB;
      return Math.abs(a.thresholdPercent - 89) - Math.abs(b.thresholdPercent - 89);
    });
    recommendedThresholdPercent = scored[0].thresholdPercent;
  }

  return {
    currentThresholdPercent: cfg.faceSimilarityThresholdPercent,
    evaluatedThresholdPercent: activeThreshold,
    formula: activeFormula,
    totalSamples: samples.length,
    genuineStats,
    impostorStats,
    falseRejectRatePercent: currentEval.falseRejectRatePercent,
    falseAcceptRatePercent: currentEval.falseAcceptRatePercent,
    accuracyPercent: currentEval.accuracyPercent,
    recommendedThresholdPercent,
    thresholdSweep,
    recentSamples: samples.slice(0, 50).map(s => ({
      id: String(s._id),
      targetStaffId: String(s.targetStaffId),
      targetStaffName: s.targetStaffName || '',
      sampleType: s.sampleType,
      distance: Number(Number(s.distance).toFixed(4)),
      similarityPercent: similarityPercent(s.distance, { formula: activeFormula }),
      formula: activeFormula,
      lightingCondition: s.lightingCondition || '',
      note: s.note || '',
      recordedByName: s.recordedByName || '',
      createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : ''
    }))
  };
}

module.exports = {
  euclideanDistance,
  similarityPercent,
  maxDistanceForThreshold,
  calculateHaversineDistanceMeters,
  formatVNTime,
  formatVNDate,
  getWorkforceConfig,
  enrollStaffFaceMultiAngle,
  revokeStaffFaceConsent,
  approveStaffFace,
  getTodayShiftAndAttendance,
  getMyAttendanceRecords,
  submitAttendanceComplaint,
  processCheckIn,
  recordFailedFaceAttempt,
  manualOverrideAttendance,
  syncBangCongFromAttendance,
  countRecentFaceFailures,
  adjustAttendance,
  autoMarkAbsentShifts,
  requestOutOfZoneAttendanceApproval,
  approveOutOfZoneAttendance,
  getMyOutOfZoneRequests,
  previewFaceSimilarity,
  getFaceAttendanceConfig,
  updateFaceAttendanceConfig,
  recordFaceCalibrationTrial,
  getFaceCalibrationReport,
  cosineSimilarity
};
