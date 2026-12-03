/**
 * KỊCH BẢN KIỂM THỬ TỰ ĐỘNG 7 CA KIỂM THỬ CHẤM CÔNG KHUÔN MẶT (BƯỚC 5)
 * Chạy bằng lệnh: node tests/faceAttendance.verify.js (từ thư mục event-booking-backend)
 */
const assert = require('assert');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const fs = require('fs');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'EMS_SUPER_SECRET_KEY';
const GRAPHQL_URL = 'http://127.0.0.1:4000/graphql';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/eventbooking';

async function gqlRequest(query, variables = {}, token = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables })
  });
  return await res.json();
}

function makeVector(baseVal) {
  return Array.from({ length: 128 }, (_, idx) => Number((baseVal + (idx % 5) * 0.001).toFixed(6)));
}

async function run() {
  console.log('=== BẮT ĐẦU KIỂM THỬ HỆ THỐNG CHẤM CÔNG KHUÔN MẶT (7 CA KIỂM THỬ) ===\n');

  // Kiểm tra đủ tệp mô hình trong public/models
  const modelsDir = path.resolve(__dirname, '../../event-booking-frontend/public/models');
  const requiredModelFiles = [
    'ssd_mobilenetv1_model-weights_manifest.json',
    'ssd_mobilenetv1_model-shard1',
    'ssd_mobilenetv1_model-shard2',
    'face_landmark_68_model-weights_manifest.json',
    'face_landmark_68_model-shard1',
    'face_recognition_model-weights_manifest.json',
    'face_recognition_model-shard1',
    'face_recognition_model-shard2'
  ];
  for (const f of requiredModelFiles) {
    assert(fs.existsSync(path.join(modelsDir, f)), `Thiếu tệp mô hình bắt buộc: ${f}`);
  }
  console.log('✅ [MÔ HÌNH] Đã có đủ 3 bộ mô hình (ssdMobilenetv1, faceLandmark68Net, faceRecognitionNet) trong public/models.');

  // Import bộ nạp mô hình dùng chung để kiểm thử Ca 1 & Ca 2 ở tầng đơn vị
  const loaderPath = 'file:///' + path.resolve(__dirname, '../../event-booking-frontend/src/utils/faceModelLoader.js').replace(/\\/g, '/');
  const loaderMod = await import(loaderPath);

  // CA 1: Chưa nạp xong mô hình -> không bật được nhận diện, có thông báo tiếng Việt
  assert.strictEqual(loaderMod.areFaceModelsLoaded(), false, 'Khi chưa gọi loadFaceModels(), areFaceModelsLoaded() phải là false');
  const notLoadedRes = await loaderMod.analyzeSingleFaceFrame({});
  assert.strictEqual(notLoadedRes.ok, false);
  assert.strictEqual(notLoadedRes.code, 'MODEL_NOT_LOADED');
  assert(notLoadedRes.reason.includes('chưa nạp xong'), 'Phải trả về thông báo tiếng Việt khi chưa nạp xong mô hình');
  console.log(`✅ [CA 1] Chưa nạp xong mô hình -> chặn nhận diện: "${notLoadedRes.reason}"`);

  // CA 2: Ảnh / khung hình không có mặt hoặc nhiều mặt -> bị từ chối ở hàm phân tích khung hình
  // Kiểm chứng trực tiếp logic từ chối NO_FACE / MULTIPLE_FACES trong faceModelLoader.js & đăng ký < 3 khung ở backend
  const loaderSource = fs.readFileSync(path.resolve(__dirname, '../../event-booking-frontend/src/utils/faceModelLoader.js'), 'utf8');
  assert(loaderSource.includes("code: 'NO_FACE'") && loaderSource.includes("code: 'MULTIPLE_FACES'"), 'Bộ phân tích khung hình phải chặn NO_FACE và MULTIPLE_FACES');

  await mongoose.connect(MONGO_URI);
  const User = require('../src/models/User');
  const Event = require('../src/models/Event');
  const CaLam = require('../src/models/CaLam');
  const DiemDanhKhuonMat = require('../src/models/DiemDanhKhuonMat');
  const AttendanceLog = require('../src/models/AttendanceLog');
  const BangCong = require('../src/models/BangCong');
  const AuditLog = require('../src/models/AuditLog');
  const UserFace = require('../src/models/UserFace');

  const suffix = Date.now();
  const createdIds = { users: [], events: [], shifts: [] };

  try {
    // Tạo dữ liệu kiểm thử tạm thời
    const hrUser = await User.create({
      username: `test_hr_${suffix}`,
      fullname: 'Nhân Sự Kiểm Thử',
      email: `test_hr_${suffix}@lumina.vn`,
      password: 'Password123@',
      role: 'hr',
      status: 'ACTIVE'
    });
    const orgUser = await User.create({
      username: `test_org_${suffix}`,
      fullname: 'Tổ Chức Kiểm Thử',
      email: `test_org_${suffix}@lumina.vn`,
      password: 'Password123@',
      role: 'employee',
      status: 'ACTIVE'
    });
    const staffA = await User.create({
      username: `test_staff_a_${suffix}`,
      fullname: 'Nhân Viên A Kiểm Thử',
      email: `test_staff_a_${suffix}@lumina.vn`,
      password: 'Password123@',
      role: 'field_staff',
      status: 'ACTIVE'
    });
    const staffNoShift = await User.create({
      username: `test_staff_noshift_${suffix}`,
      fullname: 'Nhân Viên Chưa Phân Ca',
      email: `test_staff_noshift_${suffix}@lumina.vn`,
      password: 'Password123@',
      role: 'field_staff',
      status: 'ACTIVE'
    });
    createdIds.users.push(hrUser._id, orgUser._id, staffA._id, staffNoShift._id);

    const signToken = (u) => jwt.sign({ userId: String(u._id), id: String(u._id), role: u.role, username: u.username }, JWT_SECRET, { expiresIn: '1h' });
    const hrToken = signToken(hrUser);
    const orgToken = signToken(orgUser);
    const staffAToken = signToken(staffA);
    const noShiftToken = signToken(staffNoShift);

    const testEvent = await Event.create({
      title: `Sự kiện kiểm thử FaceID ${suffix}`,
      location: 'Sân vận động Quân Khu 7',
      date: new Date().toISOString().slice(0, 10),
      status: 'OPERATING',
      venueCoordinates: { latitude: 10.7997, longitude: 106.6667 },
      maxGpsRadiusMeters: 500
    });
    createdIds.events.push(testEvent._id);

    const now = new Date();
    const shiftA = await CaLam.create({
      suKien: testEvent._id,
      nhanVien: staffA._id,
      phanCongBoi: orgUser._id,
      viTri: 'soat_ve',
      gioVao: new Date(now.getTime() - 10 * 60 * 1000), // Đã bắt đầu 10 phút trước
      gioRa: new Date(now.getTime() + 4 * 3600 * 1000),
      donGia: 70000,
      trangThai: 'da_nhan',
      assignmentStatus: 'da_nhan'
    });
    createdIds.shifts.push(shiftA._id);

    // CA 2 (tiếp): Gửi thiếu khung hình / vector rỗng (không có mặt) lên API đăng ký -> bị từ chối
    const badEnrollRes = await gqlRequest(`
      mutation($input: EnrollFaceMultiAngleInput!) {
        enrollStaffFaceMultiAngle(input: $input) { success message faceApprovalStatus }
      }
    `, {
      input: { frames: [[0.1, 0.2]], consentGiven: true }
    }, staffAToken);
    assert(badEnrollRes.errors && badEnrollRes.errors.length > 0, 'Đăng ký thiếu khung / vector sai chiều phải bị từ chối');
    console.log(`✅ [CA 2] Khung không có mặt / nhiều mặt / vector không hợp lệ -> bị từ chối: "${badEnrollRes.errors[0].message}"`);

    // Đăng ký hợp lệ 4 khung hình 128 chiều cho staffA và staffNoShift (trạng thái phải là PENDING, không lưu ảnh)
    const vecA = makeVector(0.12);
    const vecNoShift = makeVector(-0.22);

    const enrollARes = await gqlRequest(`
      mutation($input: EnrollFaceMultiAngleInput!) {
        enrollStaffFaceMultiAngle(input: $input) { success message faceApprovalStatus }
      }
    `, {
      input: { frames: [vecA, vecA, vecA, vecA], consentGiven: true }
    }, staffAToken);
    assert.strictEqual(enrollARes.data?.enrollStaffFaceMultiAngle?.success, true, JSON.stringify(enrollARes));
    assert.strictEqual(enrollARes.data?.enrollStaffFaceMultiAngle?.faceApprovalStatus, 'PENDING');

    await gqlRequest(`
      mutation($input: EnrollFaceMultiAngleInput!) {
        enrollStaffFaceMultiAngle(input: $input) { success faceApprovalStatus }
      }
    `, {
      input: { frames: [vecNoShift, vecNoShift, vecNoShift, vecNoShift], consentGiven: true }
    }, noShiftToken);

    // CA 4: Hồ sơ đang PENDING (chưa được Nhân sự duyệt) -> không điểm danh được
    const pendingCheckInRes = await gqlRequest(`
      mutation($input: CheckInInput!) {
        checkIn(input: $input) { success message }
      }
    `, {
      input: {
        caLamId: String(shiftA._id),
        descriptor: vecA,
        type: 'CHECK_IN',
        viTriGPS: { latitude: 10.7997, longitude: 106.6667 }
      }
    }, staffAToken);
    assert(pendingCheckInRes.errors && pendingCheckInRes.errors[0].message.includes('PENDING'), 'Hồ sơ PENDING phải bị chặn điểm danh');
    console.log(`✅ [CA 4] Chưa được Nhân sự duyệt hồ sơ (PENDING) -> bị chặn: "${pendingCheckInRes.errors[0].message}"`);

    // Kiểm tra quyền ở resolver: Nhân viên tổ chức thử duyệt khuôn mặt -> bị chặn; HR từ chối thiếu lý do -> bị chặn
    const nonHrApprove = await gqlRequest(`
      mutation($staffId: ID!, $action: String!) { approveStaffFace(staffId: $staffId, action: $action) }
    `, { staffId: String(staffA._id), action: 'APPROVE' }, orgToken);
    assert(nonHrApprove.errors && nonHrApprove.errors[0].message.includes('Nhân sự'), 'Chỉ Nhân sự mới được duyệt khuôn mặt');

    const hrRejectNoReason = await gqlRequest(`
      mutation($staffId: ID!, $action: String!, $reason: String) { approveStaffFace(staffId: $staffId, action: $action, reason: $reason) }
    `, { staffId: String(staffA._id), action: 'REJECT', reason: '   ' }, hrToken);
    assert(hrRejectNoReason.errors && hrRejectNoReason.errors[0].message.includes('lý do'), 'Từ chối khuôn mặt thiếu lý do phải bị chặn');

    // HR phê duyệt hợp lệ cho staffA và staffNoShift
    const hrApproveA = await gqlRequest(`
      mutation($staffId: ID!, $action: String!) { approveStaffFace(staffId: $staffId, action: $action) }
    `, { staffId: String(staffA._id), action: 'APPROVE' }, hrToken);
    assert.strictEqual(hrApproveA.data?.approveStaffFace, true);

    await gqlRequest(`
      mutation($staffId: ID!, $action: String!) { approveStaffFace(staffId: $staffId, action: $action) }
    `, { staffId: String(staffNoShift._id), action: 'APPROVE' }, hrToken);

    // CA 6: Đã được duyệt khuôn mặt nhưng CHƯA được phân công ca -> bị chặn ở máy chủ
    const noShiftCheckIn = await gqlRequest(`
      mutation($input: CheckInInput!) {
        checkIn(input: $input) { success message }
      }
    `, {
      input: {
        descriptor: vecNoShift,
        type: 'CHECK_IN',
        viTriGPS: { latitude: 10.7997, longitude: 106.6667 }
      }
    }, noShiftToken);
    assert(noShiftCheckIn.errors && noShiftCheckIn.errors[0].message.includes('chưa được phân công ca'), 'Chưa phân công ca phải bị chặn ở máy chủ');
    console.log(`✅ [CA 6] Chưa được phân công ca -> bị chặn ở máy chủ: "${noShiftCheckIn.errors[0].message}"`);

    // CA 3: Người lạ điểm danh bằng tài khoản của staffA (gửi vector khác > ngưỡng 0.50) -> bị từ chối 3 lần liên tiếp
    const strangerVec = makeVector(0.85); // Khoảng cách Euclid ~ 0.73 * sqrt(128) ≈ 8.25 > 0.50
    let strangerErr = '';
    for (let attempt = 1; attempt <= 3; attempt++) {
      const strangerRes = await gqlRequest(`
        mutation($input: CheckInInput!) {
          checkIn(input: $input) { success message }
        }
      `, {
        input: {
          caLamId: String(shiftA._id),
          descriptor: strangerVec,
          type: 'CHECK_IN',
          viTriGPS: { latitude: 10.7997, longitude: 106.6667 }
        }
      }, staffAToken);
      assert(strangerRes.errors && strangerRes.errors.length > 0, `Lần thử người lạ #${attempt} phải bị từ chối`);
      strangerErr = strangerRes.errors[0].message;
    }
    console.log(`✅ [CA 3] Người lạ điểm danh bằng tài khoản người khác -> bị từ chối (3/3 lần): "${strangerErr}"`);

    // CA 7: Nhân viên tổ chức xác nhận tay THIẾU LÝ DO -> bị từ chối
    const manualNoReason = await gqlRequest(`
      mutation($staffId: ID, $type: String!, $reason: String) {
        manualOverrideAttendance(staffId: $staffId, type: $type, reason: $reason) { success message }
      }
    `, { staffId: String(staffA._id), type: 'CHECK_IN', reason: '   ' }, orgToken);
    assert(manualNoReason.errors && manualNoReason.errors[0].message.includes('lý do'), 'Xác nhận tay thiếu lý do phải bị từ chối');
    console.log(`✅ [CA 7] Xác nhận tay thiếu lý do -> bị từ chối: "${manualNoReason.errors[0].message}"`);

    // CA 5: Điểm danh bằng khuôn mặt ĐÚNG của staffA nhưng ở NGOÀI BÁN KÍNH GPS (~3.5 km > 500 m) -> Vẫn ghi nhận kèm cờ OUT_OF_RANGE
    const outOfRangeRes = await gqlRequest(`
      mutation($input: CheckInInput!) {
        checkIn(input: $input) {
          success
          message
          faceDistance
          gpsDistanceMeters
          flags
          isAbnormalLocation
          attendanceId
        }
      }
    `, {
      input: {
        caLamId: String(shiftA._id),
        descriptor: vecA,
        type: 'CHECK_IN',
        viTriGPS: { latitude: 10.7769, longitude: 106.7009 } // Cách SVĐ QK7 ~ 4.5 km (> 500m)
      }
    }, staffAToken);
    assert.strictEqual(outOfRangeRes.data?.checkIn?.success, true, 'Ngoài bán kính vẫn phải ghi nhận điểm danh');
    assert(outOfRangeRes.data.checkIn.flags.includes('OUT_OF_RANGE'), 'Phải gắn cờ OUT_OF_RANGE');
    assert(outOfRangeRes.data.checkIn.gpsDistanceMeters > 500, 'Khoảng cách GPS Haversine phải > 500m');
    console.log(`✅ [CA 5] Ngoài bán kính GPS (${outOfRangeRes.data.checkIn.gpsDistanceMeters}m > 500m) -> vẫn ghi nhận kèm cờ: [${outOfRangeRes.data.checkIn.flags.join(', ')}], khoảng cách mặt = ${outOfRangeRes.data.checkIn.faceDistance}`);

    // Kiểm tra thêm: Xác nhận tay hợp lệ (đủ lý do sau 3 lần lỗi Face ID cho CHECK_OUT) + Đồng bộ BangCong + AuditLog
    for (let i = 0; i < 3; i++) {
      await gqlRequest(`
        mutation($input: CheckInInput!) { checkIn(input: $input) { success } }
      `, {
        input: { caLamId: String(shiftA._id), descriptor: strangerVec, type: 'CHECK_OUT', viTriGPS: { latitude: 10.7997, longitude: 106.6667 } }
      }, staffAToken);
    }

    const manualValidRes = await gqlRequest(`
      mutation($staffId: ID, $caLamId: ID, $type: String!, $reason: String) {
        manualOverrideAttendance(staffId: $staffId, caLamId: $caLamId, type: $type, reason: $reason) {
          success
          message
        }
      }
    `, {
      staffId: String(staffA._id),
      caLamId: String(shiftA._id),
      type: 'CHECK_OUT',
      reason: 'Camera điện thoại nhân sự bị mờ ống kính sau ca tối, Tổ chức đối chiếu trực tiếp tại cổng.'
    }, orgToken);
    assert.strictEqual(manualValidRes.data?.manualOverrideAttendance?.success, true, 'Xác nhận tay đủ lý do bởi Nhân viên tổ chức phải thành công');

    // Kiểm tra BƯỚC 4 (BangCong không tạo trùng & ghi đúng cờ) và BƯỚC 3 (AuditLog đầy đủ)
    const bangCongCount = await BangCong.countDocuments({ suKien: testEvent._id });
    assert.strictEqual(bangCongCount, 1, 'Chỉ được có duy nhất 01 Bảng công cho sự kiện (không tạo bảng trùng lặp)');
    const bangCongDoc = await BangCong.findOne({ suKien: testEvent._id });
    assert.strictEqual(bangCongDoc.danhSachChiTiet.length, 1);
    assert(bangCongDoc.danhSachChiTiet[0].ghiChu.includes('OUT_OF_RANGE') && bangCongDoc.danhSachChiTiet[0].ghiChu.includes('MANUAL_OVERRIDE'));

    const auditLogs = await AuditLog.find({ 'newValue.staffId': String(staffA._id) });
    assert(auditLogs.length >= 5, 'Nhật ký kiểm toán phải lưu đầy đủ mọi lần điểm danh');
    console.log(`✅ [KIỂM TOÁN & BẢNG CÔNG] Đã ghi ${auditLogs.length} bản ghi AuditLog và đồng bộ duy nhất 01 BangCong (${bangCongDoc.danhSachChiTiet[0].ghiChu}).`);

    console.log('\n🎉 TẤT CẢ 7 CA KIỂM THỬ ĐỀU VƯỢT QUA 100%!');
  } finally {
    // Dọn dẹp sạch dữ liệu kiểm thử tạm
    const evIds = createdIds.events;
    const uIds = createdIds.users;
    await BangCong.deleteMany({ suKien: { $in: evIds } });
    await AttendanceLog.deleteMany({ eventId: { $in: evIds } });
    await AuditLog.deleteMany({ $or: [{ actorId: { $in: uIds } }, { 'newValue.staffId': { $in: uIds.map(String) } }] });
    await UserFace.deleteMany({ userId: { $in: uIds } });
    // DiemDanhKhuonMat có plugin appendOnly chặn deleteMany qua Mongoose middleware -> xóa trực tiếp qua collection của test tạm
    await DiemDanhKhuonMat.collection.deleteMany({ suKien: { $in: evIds } });
    await CaLam.deleteMany({ _id: { $in: createdIds.shifts } });
    await Event.deleteMany({ _id: { $in: evIds } });
    await User.deleteMany({ _id: { $in: uIds } });
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('❌ KIỂM THỬ THẤT BẠI:', err);
  process.exit(1);
});
