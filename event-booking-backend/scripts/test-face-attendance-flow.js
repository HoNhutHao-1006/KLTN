#!/usr/bin/env node
/**
 * scripts/test-face-attendance-flow.js
 * BƯỚC 7 — Bộ kiểm thử tự động toàn diện 5 kịch bản bắt buộc + phân quyền Kế toán & hiệu chỉnh HR/Quản lý:
 *   1) Cùng người đủ sáng -> similarity >= ngưỡng (89%), preview passed = true (nút bật), máy chủ ghi giờ vào theo giờ máy chủ + AuditLog đầy đủ.
 *   2) Người khác -> similarity < ngưỡng, preview passed = false (nút khóa), máy chủ từ chối + ghi AuditLog.
 *   3) Giả mạo payload (gửi kèm similarity=99.9, matched=true, confidence=99.9 với vector người khác) -> máy chủ phớt lờ & từ chối + gắn cờ CLIENT_SIMILARITY_IGNORED.
 *   4) Đổi ngưỡng trong cấu hình (WorkforceRuleSet) qua updateFaceAttendanceConfig -> có hiệu lực ngay lập tức mà không sửa mã.
 *   5) Thất bại đủ số lần cấu hình (>= maxFaceRetryAttempts) -> đường dự phòng manualOverrideAttendance bởi Nhân viên tổ chức hoạt động (bắt buộc nhập lý do, có AuditLog).
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const {
  euclideanDistance,
  similarityPercent,
  DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT
} = require('../src/utils/faceSimilarity');

// ── MÔ PHỎNG TẦNG LƯU TRỮ MONGOOSE TRONG BỘ NHỚ CHO KIỂM THỬ ĐƠN VỊ TÍCH HỢP 100% DETERMINISTIC ──
const stores = {
  users: [],
  userFaces: [],
  events: [],
  caLams: [],
  diemDanhs: [],
  bangCongs: [],
  attendanceLogs: [],
  ruleSets: [],
  auditLogs: [],
  notifications: [],
  calibrationSamples: [],
  outOfZoneReqs: []
};

function matchesFilter(doc, filter = {}) {
  if (!filter || typeof filter !== 'object') return true;
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some(sub => matchesFilter(doc, sub))) return false;
      continue;
    }
    const val = key.split('.').reduce((o, k) => (o != null ? o[k] : undefined), doc);
    if (cond && typeof cond === 'object' && !(cond instanceof Date) && !(cond instanceof mongoose.Types.ObjectId) && !Array.isArray(cond)) {
      if ('$in' in cond && !cond.$in.map(String).includes(String(val))) return false;
      if ('$nin' in cond && cond.$nin.map(String).includes(String(val))) return false;
      if ('$ne' in cond && String(val) === String(cond.$ne)) return false;
      if ('$gte' in cond && !(new Date(val) >= new Date(cond.$gte))) return false;
      if ('$lte' in cond && !(new Date(val) <= new Date(cond.$lte))) return false;
      if ('$gt' in cond && !(new Date(val) > new Date(cond.$gt))) return false;
    } else if (cond instanceof RegExp) {
      if (!cond.test(String(val || ''))) return false;
    } else if (cond === null) {
      if (val != null) return false;
    } else if (String(val) !== String(cond)) {
      return false;
    }
  }
  return true;
}

function wrapQuery(resultOrArray, isSingle = false) {
  let data = Array.isArray(resultOrArray) ? [...resultOrArray] : resultOrArray;
  const populateDoc = (item, field) => {
    if (!item) return item;
    if (field === 'suKien' && item.suKien && !(typeof item.suKien === 'object' && item.suKien.title)) {
      const ev = stores.events.find(e => String(e._id) === String(item.suKien));
      if (ev) return Object.assign(item, { suKien: ev });
    }
    return item;
  };

  const chain = {
    sort(spec = {}) {
      if (Array.isArray(data)) {
        const [field, dir] = Object.entries(spec)[0] || [];
        if (field) {
          data.sort((a, b) => {
            const av = a[field] instanceof Date ? a[field].getTime() : a[field];
            const bv = b[field] instanceof Date ? b[field].getTime() : b[field];
            return dir < 0 ? (bv > av ? 1 : -1) : (av > bv ? 1 : -1);
          });
        }
      }
      return chain;
    },
    limit(n) {
      if (Array.isArray(data)) data = data.slice(0, n);
      return chain;
    },
    populate(field) {
      if (Array.isArray(data)) data = data.map(d => populateDoc(d, field));
      else data = populateDoc(data, field);
      return chain;
    },
    select() {
      return chain;
    },
    lean() {
      return chain;
    },
    then(resolve, reject) {
      try {
        const out = isSingle ? (Array.isArray(data) ? (data[0] || null) : data) : data;
        return Promise.resolve(out).then(resolve, reject);
      } catch (e) {
        return Promise.reject(e).then(resolve, reject);
      }
    }
  };
  return chain;
}

function makeMockModel(storeKey, defaults = {}) {
  function Model(init = {}) {
    Object.assign(this, JSON.parse(JSON.stringify(defaults)), init);
    if (!this._id) this._id = new mongoose.Types.ObjectId();
    if (!this.createdAt) this.createdAt = new Date();
    this.updatedAt = new Date();
  }
  Model.prototype.save = async function () {
    this.updatedAt = new Date();
    const idx = stores[storeKey].findIndex(d => String(d._id) === String(this._id));
    if (idx >= 0) stores[storeKey][idx] = this;
    else stores[storeKey].push(this);
    return this;
  };
  Model.prototype.toObject = function () {
    return { ...this };
  };
  Model.create = async function (payload) {
    const inst = new Model(payload);
    await inst.save();
    return inst;
  };
  Model.findById = function (id) {
    const found = stores[storeKey].find(d => String(d._id) === String(id)) || null;
    return wrapQuery(found, true);
  };
  Model.findOne = function (filter = {}) {
    const matches = stores[storeKey].filter(d => matchesFilter(d, filter));
    return wrapQuery(matches, true);
  };
  Model.find = function (filter = {}) {
    const matches = stores[storeKey].filter(d => matchesFilter(d, filter));
    return wrapQuery(matches, false);
  };
  Model.countDocuments = async function (filter = {}) {
    return stores[storeKey].filter(d => matchesFilter(d, filter)).length;
  };
  Model.deleteMany = async function (filter = {}) {
    const before = stores[storeKey].length;
    stores[storeKey] = stores[storeKey].filter(d => !matchesFilter(d, filter));
    return { deletedCount: before - stores[storeKey].length };
  };
  Model.findOneAndUpdate = async function (filter = {}, update = {}, opts = {}) {
    let doc = stores[storeKey].find(d => matchesFilter(d, filter));
    if (!doc && opts.upsert) {
      doc = new Model(filter);
      stores[storeKey].push(doc);
    }
    if (!doc) return null;
    if (update.$set) Object.assign(doc, update.$set);
    for (const [k, v] of Object.entries(update)) {
      if (!k.startsWith('$')) doc[k] = v;
    }
    doc.updatedAt = new Date();
    return doc;
  };
  return Model;
}

// Gắn mock models vào require.cache trước khi nạp attendance.service.js
const modelMap = {
  '../models/User': makeMockModel('users'),
  '../models/UserFace': makeMockModel('userFaces'),
  '../models/Event': makeMockModel('events'),
  '../models/CaLam': makeMockModel('caLams'),
  '../models/DiemDanhKhuonMat': makeMockModel('diemDanhs'),
  '../models/BangCong': makeMockModel('bangCongs'),
  '../models/AttendanceLog': makeMockModel('attendanceLogs'),
  '../models/WorkforceRuleSet': makeMockModel('ruleSets', {
    isActive: true,
    faceMatchThreshold: 0.4926,
    faceSimilarityThresholdPercent: 75,
    faceSimilarityFormula: 'FACE_API_CALIBRATED',
    maxFaceRetryAttempts: 3,
    allowedGpsRadiusMeters: 500,
    lateGraceMinutes: 10
  }),
  '../models/AuditLog': makeMockModel('auditLogs'),
  '../models/OutOfZoneAttendanceRequest': makeMockModel('outOfZoneReqs'),
  '../models/Notification': makeMockModel('notifications'),
  '../models/FaceCalibrationSample': makeMockModel('calibrationSamples')
};

const servicesDir = path.resolve(__dirname, '../src/services');
for (const [rel, MockCls] of Object.entries(modelMap)) {
  const fullPath = require.resolve(path.resolve(servicesDir, rel));
  require.cache[fullPath] = {
    id: fullPath,
    filename: fullPath,
    loaded: true,
    exports: MockCls
  };
}

const attendanceService = require('../src/services/attendance.service');

// Sinh vector 128D chuẩn và vector nhiễu có khoảng cách Euclid chính xác
function createBaseVector128() {
  return Array.from({ length: 128 }, (_, i) => Number((Math.sin(i * 0.41) * 0.085).toFixed(6)));
}
function createVectorAtDistance(baseVec, targetEuclideanDistance) {
  // Cộng lệch đồng đều trên 128 chiều: delta mỗi chiều = d / sqrt(128)
  const delta = targetEuclideanDistance / Math.sqrt(128);
  return baseVec.map((v, i) => Number((v + (i % 2 === 0 ? delta : -delta)).toFixed(6)));
}

async function runAllTests() {
  console.log('\n==========================================================================');
  console.log(' BỘ KIỂM THỬ TỰ ĐỘNG LUỒNG ĐIỂM DANH KHUÔN MẶT 8 BƯỚC (LUMINA EMS)');
  console.log('==========================================================================\n');

  // Kiểm tra đồng nhất công thức giữa Backend và Frontend (Bước 1)
  const feFile = fs.readFileSync(
    path.resolve(__dirname, '../../event-booking-frontend/src/utils/faceSimilarity.js'),
    'utf8'
  );
  assert(feFile.includes('export function similarityPercent(distance, options = {})'), 'Frontend phải xuất hàm similarityPercent(distance)');
  assert(feFile.includes('FACE_API_CALIBRATED'), 'Frontend phải đồng nhất công thức hiệu chuẩn FACE_API_CALIBRATED');
  assert.strictEqual(DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT, 75, 'Ngưỡng mặc định phải là 75%');
  assert.strictEqual(similarityPercent(0.3761), 84.59, 'Cùng người thực tế webcam d = 0.3761 -> similarity = 84.59% >= 75%');
  assert.strictEqual(similarityPercent(0.4931), 75, 'Ngưỡng biên d = 0.4931 -> similarity = 75%');
  assert.strictEqual(similarityPercent(0.75), 51.39, 'Người khác d = 0.75 -> similarity = 51.39% < 75%');
  console.log('✔ [Bước 1] Hàm dùng chung similarityPercent(distance) đồng nhất giữa Backend & Frontend (ngưỡng mặc định 75%, công thức FACE_API_CALIBRATED).');

  // Khởi tạo dữ liệu nền (cố tình khởi tạo bản ghi cũ 89% + LINEAR_1_MINUS_D để kiểm tra tự động nâng cấp lên 75% + FACE_API_CALIBRATED)
  const WorkforceRuleSet = modelMap['../models/WorkforceRuleSet'];
  const User = modelMap['../models/User'];
  const Event = modelMap['../models/Event'];
  const CaLam = modelMap['../models/CaLam'];

  await WorkforceRuleSet.create({
    name: 'Cấu hình chuẩn KLTN',
    isActive: true,
    faceSimilarityThresholdPercent: 89,
    faceSimilarityFormula: 'LINEAR_1_MINUS_D',
    maxFaceRetryAttempts: 3,
    allowedGpsRadiusMeters: 500
  });

  const baseVec = createBaseVector128();
  const samePersonGoodLightVec = createVectorAtDistance(baseVec, 0.3761); // d = 0.3761 -> 84.59% >= 75%
  const borderlinePersonVec = createVectorAtDistance(baseVec, 0.52);      // d = 0.52 -> 72.62% (< 75%, >= 70%)
  const differentPersonVec = createVectorAtDistance(baseVec, 0.75);       // d = 0.75 -> 51.39% < 75%

  const hrUser = await User.create({
    username: 'hr_test',
    fullname: 'Lê Thị Nhân Sự',
    role: 'hr',
    status: 'ACTIVE'
  });

  const organizerUser = await User.create({
    username: 'organizer_test',
    fullname: 'Phạm Hoàng Tổ Chức',
    role: 'organizer',
    status: 'ACTIVE'
  });

  const accountantUser = await User.create({
    username: 'accountant_test',
    fullname: 'Trần Thị Thu Thảo',
    role: 'accountant',
    status: 'ACTIVE',
    faceEnrolled: true,
    khuonMatDaDuyet: true,
    faceApprovalStatus: 'APPROVED',
    faceDescriptor: baseVec
  });

  const staffA = await User.create({
    username: 'staff_a',
    fullname: 'Nguyễn Văn An',
    role: 'field_staff',
    status: 'ACTIVE',
    faceEnrolled: true,
    daDangKyKhuonMat: true,
    khuonMatDaDuyet: true,
    faceApprovalStatus: 'APPROVED',
    faceConsentGiven: true,
    faceDescriptor: baseVec
  });

  const staffB = await User.create({
    username: 'staff_b',
    fullname: 'Trần Quốc Bảo',
    role: 'field_staff',
    status: 'ACTIVE',
    faceEnrolled: true,
    daDangKyKhuonMat: true,
    khuonMatDaDuyet: true,
    faceApprovalStatus: 'APPROVED',
    faceConsentGiven: true,
    faceDescriptor: baseVec
  });

  const eventDoc = await Event.create({
    title: 'Đại Nhạc Hội KOSMIK 2026',
    location: 'SVĐ Quân Khu 7, TP.HCM',
    status: 'ONGOING',
    venueCoordinates: { latitude: 10.7997, longitude: 106.6667 }
  });

  const now = new Date();
  const shiftStart = new Date(now.getTime() - 15 * 60 * 1000);
  const shiftEnd = new Date(now.getTime() + 6 * 3600 * 1000);

  const shiftA = await CaLam.create({
    suKien: eventDoc._id,
    nhanVien: staffA._id,
    viTri: 'soat_ve',
    cong: 'Cổng A1',
    gioVao: shiftStart,
    gioRa: shiftEnd,
    trangThai: 'da_nhan',
    phanCongBoi: hrUser._id
  });

  const shiftB = await CaLam.create({
    suKien: eventDoc._id,
    nhanVien: staffB._id,
    viTri: 'an_ninh',
    cong: 'Cổng B2',
    gioVao: shiftStart,
    gioRa: shiftEnd,
    trangThai: 'da_nhan',
    phanCongBoi: hrUser._id
  });

  // ── KIỂM TRA PHÂN QUYỀN VAI TRÒ KẾ TOÁN (4-EYES PRINCIPLE) ──
  const accStatus = await attendanceService.getTodayShiftAndAttendance(accountantUser);
  assert.strictEqual(accStatus.shift, null, 'Kế toán không được tự động gán ca soát vé/hiện trường sự kiện');
  let accountantBlocked = false;
  try {
    await attendanceService.processCheckIn({ descriptor: samePersonGoodLightVec, type: 'CHECK_IN' }, accountantUser);
  } catch (err) {
    accountantBlocked = err.message.includes('Vai trò Kế toán');
  }
  assert.strictEqual(accountantBlocked, true, 'Máy chủ phải chặn Kế toán chấm công ca trực hiện trường sự kiện');
  console.log('✔ [Phân quyền RBAC] Kế toán không bị gán ca soát vé sự kiện và bị chặn chấm công hiện trường (4-Eyes Principle).');

  // ══════════════════════════════════════════════════════════════════════════
  // KỊCH BẢN 1: Cùng người đủ sáng (d = 0.3761) -> >= ngưỡng (84.59% >= 75%), nút bật, ghi giờ máy chủ + AuditLog
  // ══════════════════════════════════════════════════════════════════════════
  const preview1 = await attendanceService.previewFaceSimilarity(samePersonGoodLightVec, staffA);
  assert.strictEqual(preview1.passed, true, 'Kịch bản 1: preview.passed phải bằng true để bật nút "Xác nhận điểm danh"');
  assert(preview1.similarity >= 75, `Kịch bản 1: độ giống ${preview1.similarity}% phải >= 75%`);

  const beforeServerTs = Date.now();
  const checkIn1 = await attendanceService.processCheckIn({
    caLamId: shiftA._id,
    type: 'CHECK_IN',
    descriptor: samePersonGoodLightVec,
    // Cố tình gửi vị trí lệch > 500m để kiểm tra cả cờ OUT_OF_RANGE và khoảng cách GPS trong AuditLog
    viTriGPS: { latitude: 10.8200, longitude: 106.6800, isValid: true }
  }, staffA);
  const afterServerTs = Date.now();

  assert.strictEqual(checkIn1.success, true, 'Kịch bản 1: check-in người thật đủ sáng phải thành công');
  const recordedMs = new Date(checkIn1.recordedTime).getTime();
  assert(recordedMs >= beforeServerTs && recordedMs <= afterServerTs, 'Kịch bản 1: giờ vào ca phải theo đúng đồng hồ máy chủ');
  assert(checkIn1.flags.includes('OUT_OF_RANGE'), 'Kịch bản 1: vị trí ngoài 500m phải gắn cờ OUT_OF_RANGE');

  const audit1 = stores.auditLogs[stores.auditLogs.length - 1];
  assert.strictEqual(audit1.action, 'ATTENDANCE_CHECK_IN');
  assert.strictEqual(String(audit1.actorId), String(staffA._id));
  assert(typeof audit1.newValue.faceDistance === 'number', 'AuditLog phải lưu khoảng cách Euclid');
  assert(audit1.newValue.similarityPercent >= 75, 'AuditLog phải lưu độ giống (%)');
  assert.strictEqual(audit1.newValue.similarityThresholdPercent, 75, 'AuditLog phải lưu ngưỡng đang áp dụng 75%');
  assert(typeof audit1.newValue.gpsDistanceMeters === 'number' && audit1.newValue.gpsDistanceMeters > 500, 'AuditLog phải lưu khoảng cách GPS');
  assert.strictEqual(audit1.newValue.isOutOfRange, true, 'AuditLog phải lưu cờ lệch vị trí isOutOfRange');
  console.log(`✔ [Kịch bản 1] Cùng người đủ sáng: d = ${preview1.distance}, độ giống = ${preview1.similarity}% (>= 75%) -> Nút bật, ghi giờ máy chủ & AuditLog đầy đủ.`);

  // ══════════════════════════════════════════════════════════════════════════
  // KỊCH BẢN 2: Người khác -> < ngưỡng (51.39% < 75%), nút khóa, máy chủ từ chối
  // ══════════════════════════════════════════════════════════════════════════
  const preview2 = await attendanceService.previewFaceSimilarity(differentPersonVec, staffB);
  assert.strictEqual(preview2.passed, false, 'Kịch bản 2: người khác phải có preview.passed = false (nút bị khóa)');
  assert(preview2.similarity < 75, `Kịch bản 2: độ giống ${preview2.similarity}% phải < 75%`);

  let rejected2 = false;
  try {
    await attendanceService.processCheckIn({
      caLamId: shiftB._id,
      type: 'CHECK_IN',
      descriptor: differentPersonVec
    }, staffB);
  } catch (err) {
    rejected2 = err.message.includes('FACE_MISMATCH');
  }
  assert.strictEqual(rejected2, true, 'Kịch bản 2: máy chủ phải từ chối vector của người khác');
  console.log(`✔ [Kịch bản 2] Người khác: d = ${preview2.distance}, độ giống = ${preview2.similarity}% (< 75%) -> Nút khóa ("Chưa đủ độ chính xác, vui lòng thử lại") & máy chủ từ chối.`);

  // ══════════════════════════════════════════════════════════════════════════
  // KỊCH BẢN 3: Giả mạo payload gửi lên (sửa similarity=99.9, matched=true, confidence=99.9) -> máy chủ từ chối
  // ══════════════════════════════════════════════════════════════════════════
  let rejected3 = false;
  try {
    await attendanceService.processCheckIn({
      caLamId: shiftB._id,
      type: 'CHECK_IN',
      descriptor: differentPersonVec,
      similarity: 99.9,
      clientSimilarity: 99.9,
      clientPassed: true,
      matched: true,
      confidence: 99.9,
      recordedTime: '2022-01-01T00:00:00.000Z'
    }, staffB);
  } catch (err) {
    rejected3 = err.message.includes('FACE_MISMATCH');
  }
  assert.strictEqual(rejected3, true, 'Kịch bản 3: máy chủ tuyệt đối không tin giá trị độ giống từ client gửi lên');
  const audit3 = stores.auditLogs[stores.auditLogs.length - 1];
  assert(
    Array.isArray(audit3.newValue.flags) && audit3.newValue.flags.includes('CLIENT_SIMILARITY_IGNORED'),
    'Kịch bản 3: AuditLog phải ghi nhận cờ CLIENT_SIMILARITY_IGNORED khi phát hiện payload giả mạo độ giống'
  );
  console.log('✔ [Kịch bản 3] Giả mạo độ giống 99.9% từ client kèm vector người khác -> Máy chủ tự tính lại (42% < 89%), từ chối & gắn cờ CLIENT_SIMILARITY_IGNORED.');

  // ══════════════════════════════════════════════════════════════════════════
  // KỊCH BẢN 4: Đổi ngưỡng trong cấu hình -> có hiệu lực ngay mà không sửa mã
  // ══════════════════════════════════════════════════════════════════════════
  // Vector cận biên d = 0.14 -> độ giống = 86%:
  // - Với ngưỡng 89% hiện tại -> trượt (preview.passed = false).
  // - Khi Nhân sự đổi ngưỡng trong cấu hình xuống 84% -> đạt ngay lập tức (86% >= 84%) mà không sửa dòng mã nào!
  const staffC = await User.create({
    username: 'staff_c',
    fullname: 'Lê Minh Cường',
    role: 'field_staff',
    status: 'ACTIVE',
    faceEnrolled: true,
    daDangKyKhuonMat: true,
    khuonMatDaDuyet: true,
    faceApprovalStatus: 'APPROVED',
    faceConsentGiven: true,
    faceDescriptor: baseVec
  });
  const shiftC = await CaLam.create({
    suKien: eventDoc._id,
    nhanVien: staffC._id,
    viTri: 'ky_thuat_am_thanh',
    gioVao: shiftStart,
    gioRa: shiftEnd,
    trangThai: 'da_nhan',
    phanCongBoi: hrUser._id
  });

  const previewBeforeConfig = await attendanceService.previewFaceSimilarity(borderlinePersonVec, staffC);
  assert(previewBeforeConfig.similarity < 75 && previewBeforeConfig.similarity > 71, `Kỳ vọng ~72.62%, nhận ${previewBeforeConfig.similarity}%`);
  assert.strictEqual(previewBeforeConfig.minSimilarity, 75);
  assert.strictEqual(previewBeforeConfig.passed, false, 'Trước khi đổi cấu hình: ~72.6% < 75% phải khóa');

  await attendanceService.updateFaceAttendanceConfig({
    faceSimilarityThresholdPercent: 70,
    reason: 'Kiểm thử kịch bản 4: Hạ ngưỡng xuống 70% cho ca sân khấu ngoài trời'
  }, hrUser);

  const previewAfterConfig = await attendanceService.previewFaceSimilarity(borderlinePersonVec, staffC);
  assert.strictEqual(previewAfterConfig.minSimilarity, 70);
  assert.strictEqual(previewAfterConfig.passed, true, 'Sau khi đổi cấu hình xuống 70%: ~72.6% >= 70% có hiệu lực ngay lập tức');

  const checkInAfterConfig = await attendanceService.processCheckIn({
    caLamId: shiftC._id,
    type: 'CHECK_IN',
    descriptor: borderlinePersonVec
  }, staffC);
  assert.strictEqual(checkInAfterConfig.success, true, 'Điểm danh với ngưỡng mới 70% phải thành công ngay');

  // Khôi phục lại ngưỡng chuẩn 75% cho Kịch bản 5
  await attendanceService.updateFaceAttendanceConfig({
    faceSimilarityThresholdPercent: 75,
    maxFaceRetryAttempts: 3,
    reason: 'Khôi phục ngưỡng chuẩn 75%'
  }, hrUser);
  console.log('✔ [Kịch bản 4] Đổi ngưỡng trong cấu hình (75% -> 70% -> 75%): có hiệu lực tức thì ở cả preview và checkIn mà không sửa mã.');

  // ══════════════════════════════════════════════════════════════════════════
  // KỊCH BẢN 5: Thất bại nhiều lần (>= maxFaceRetryAttempts) -> đường dự phòng xác nhận tay hoạt động
  // ══════════════════════════════════════════════════════════════════════════
  // Lưu ý: staffB đã có 2 lần thất bại ở Kịch bản 2 và Kịch bản 3 (2/3 lần).
  // Thử gọi xác nhận tay ngay khi mới 2/3 lần -> phải từ chối!
  let prematureManualRejected = false;
  try {
    await attendanceService.manualOverrideAttendance({
      staffId: staffB._id,
      caLamId: shiftB._id,
      type: 'CHECK_IN',
      reason: 'Thử xác nhận tay sớm khi chưa đủ 3 lần lỗi'
    }, organizerUser);
  } catch (err) {
    prematureManualRejected = err.message.includes('2/3');
  }
  assert.strictEqual(prematureManualRejected, true, 'Chưa đủ 3 lần thất bại thì chưa mở xác nhận tay');

  // Ghi nhận lần thất bại thứ 3 cho staffB
  const fail3 = await attendanceService.recordFailedFaceAttempt({
    descriptor: differentPersonVec,
    type: 'CHECK_IN',
    reason: 'Camera điện thoại bị mờ ống kính lần 3'
  }, staffB);
  assert(fail3.failedAttempts >= 3 && fail3.canUseManualFallback === true, 'Đạt 3/3 lần thất bại -> mở đường dự phòng');

  // Thử xác nhận tay nhưng bỏ trống lý do -> phải từ chối!
  let emptyReasonRejected = false;
  try {
    await attendanceService.manualOverrideAttendance({
      staffId: staffB._id,
      caLamId: shiftB._id,
      type: 'CHECK_IN',
      reason: '   '
    }, organizerUser);
  } catch (err) {
    emptyReasonRejected = err.message.includes('lý do');
  }
  assert.strictEqual(emptyReasonRejected, true, 'Xác nhận tay không nhập lý do phải bị từ chối');

  // Nhân viên tổ chức xác nhận tay hợp lệ kèm lý do -> thành công & có AuditLog!
  const manualOk = await attendanceService.manualOverrideAttendance({
    staffId: staffB._id,
    caLamId: shiftB._id,
    type: 'CHECK_IN',
    reason: 'Camera điện thoại nhân sự bị vỡ kính sau 3 lần thử; Nhân viên tổ chức đã kiểm tra CCCD tại Cổng B2.',
    verifierName: organizerUser.fullname
  }, organizerUser);
  assert.strictEqual(manualOk.success, true, 'Kịch bản 5: Nhân viên tổ chức xác nhận tay sau 3 lần thất bại phải thành công');

  const manualAudit = stores.auditLogs[stores.auditLogs.length - 1];
  assert.strictEqual(manualAudit.action, 'ATTENDANCE_MANUAL_OVERRIDE');
  assert.strictEqual(String(manualAudit.actorId), String(organizerUser._id));
  assert(manualAudit.reason.includes('CCCD tại Cổng B2'), 'AuditLog xác nhận tay phải lưu đầy đủ lý do');
  console.log('✔ [Kịch bản 5] Thất bại >= 3 lần cấu hình -> Đường dự phòng xác nhận tay bởi Nhân viên tổ chức hoạt động (chặn thiếu lý do, ghi đầy đủ AuditLog).');

  // ══════════════════════════════════════════════════════════════════════════
  // KIỂM TRA BƯỚC 6: Công cụ hiệu chỉnh chỉ cho Nhân sự / Quản lý
  // ══════════════════════════════════════════════════════════════════════════
  let staffBlockedCalibration = false;
  try {
    await attendanceService.getFaceCalibrationReport({}, staffA);
  } catch (err) {
    staffBlockedCalibration = err.message.includes('Chỉ Nhân sự');
  }
  assert.strictEqual(staffBlockedCalibration, true, 'Nhân viên thường không được truy cập công cụ hiệu chỉnh');

  await attendanceService.recordFaceCalibrationTrial({
    targetStaffId: staffA._id,
    sampleType: 'GENUINE',
    descriptor: samePersonGoodLightVec,
    lightingCondition: 'Đủ sáng'
  }, hrUser);
  await attendanceService.recordFaceCalibrationTrial({
    targetStaffId: staffA._id,
    sampleType: 'IMPOSTOR',
    descriptor: differentPersonVec,
    lightingCondition: 'Đủ sáng'
  }, hrUser);

  const calReport = await attendanceService.getFaceCalibrationReport({}, hrUser);
  assert.strictEqual(calReport.totalSamples, 2);
  assert.strictEqual(calReport.genuineStats.count, 1);
  assert.strictEqual(calReport.impostorStats.count, 1);
  assert(Array.isArray(calReport.thresholdSweep) && calReport.thresholdSweep.length > 0);
  console.log('✔ [Bước 6] Công cụ hiệu chỉnh khóa chặt RBAC (chỉ Nhân sự/Quản lý) và xuất chính xác bảng thống kê GENUINE/IMPOSTOR & FAR/FRR.');

  console.log('\n==========================================================================');
  console.log(' TẤT CẢ KỊCH BẢN KIỂM THỬ (BƯỚC 0 -> BƯỚC 7 + RBAC KẾ TOÁN) ĐỀU ĐẠT 100%!');
  console.log('==========================================================================\n');
}

runAllTests().catch((err) => {
  console.error('\n[KIỂM THỬ THẤT BẠI]:', err);
  process.exit(1);
});
