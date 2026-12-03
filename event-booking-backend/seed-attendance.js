require('dotenv').config();
const mongoose = require('mongoose');
const { assertSeedAllowed } = require('./src/seeds/seedGuard');

const User = require('./src/models/User');
const Event = require('./src/models/Event');
const StaffAssignment = require('./src/models/StaffAssignment');
const AttendanceLog = require('./src/models/AttendanceLog');
const Employee = require('./src/models/Employee');

async function seedAttendance() {
  const uri = assertSeedAllowed('seed-attendance.js');
  await mongoose.connect(uri);
  console.log('✅ Đã kết nối MongoDB để nạp dữ liệu phân ca & điểm danh mẫu.');

  // 1. Lấy sự kiện chính
  let ev = await Event.findOne({ title: /KOSMIK/i });
  if (!ev) ev = await Event.findOne();
  if (!ev) {
    ev = await Event.create({
      title: 'Đại Nhạc Hội KOSMIK & Countdown 2026',
      date: '2026-12-31',
      location: 'Sân Vận Động Quân Khu 7, TP.HCM',
      venueCoordinates: { latitude: 10.7997, longitude: 106.6667 },
      status: 'OPERATING'
    });
  } else {
    ev.venueCoordinates = { latitude: 10.7997, longitude: 106.6667 };
    await ev.save();
  }

  const VENUE_LAT = 10.7997;
  const VENUE_LNG = 106.6667;

  // 2. Lấy danh sách nhân sự nội bộ
  const staffUsers = await User.find({
    role: { $in: ['EMPLOYEE', 'COLLABORATOR', 'ORGANIZER', 'HR', 'SALES', 'EVENT_COORDINATOR'] }
  });
  console.log(`✅ Tìm thấy ${staffUsers.length} nhân sự nội bộ.`);

  // Clear existing attendance logs & assignments to seed realistic history
  await AttendanceLog.deleteMany({});
  await StaffAssignment.deleteMany({});
  console.log('🧹 Đã dọn dẹp dữ liệu điểm danh cũ.');

  // Tạo lịch sử 7 ngày gần đây
  const today = new Date();
  
  for (let i = 0; i < staffUsers.length; i++) {
    const user = staffUsers[i];

    // Tạo các ca làm việc trong 7 ngày qua
    for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
      const shiftDate = new Date(today);
      shiftDate.setDate(shiftDate.getDate() - dayOffset);
      const dateStr = shiftDate.toISOString().split('T')[0];

      // Ca làm việc: 08:00 - 17:00
      const shiftStart = new Date(`${dateStr}T08:00:00.000Z`);
      const shiftEnd = new Date(`${dateStr}T17:00:00.000Z`);

      const asg = await StaffAssignment.create({
        eventId: ev._id,
        employeeId: user._id,
        employeeName: user.fullname || user.username,
        role: i % 2 === 0 ? 'CHECK_IN' : 'SECURITY',
        shiftName: 'Ca trực hiện trường (08:00 - 17:00)',
        shiftStart,
        shiftEnd,
        hourlyRate: 60000,
        status: 'ACCEPTED'
      });

      // Tạo các trường hợp điểm danh khác nhau để demo trọn vẹn:
      if (dayOffset === 0) {
        // HÔM NAY:
        if (i === 0) {
          // Trường hợp 1: Check-in ĐÚNG GIỜ, CÓ GPS CHUẨN (tại sân vận động, cách 50m)
          const inTime = new Date(`${dateStr}T07:55:00.000Z`);
          await AttendanceLog.create({
            staffId: user._id,
            staffName: user.fullname,
            eventId: ev._id,
            eventTitle: ev.title,
            assignmentId: asg._id,
            type: 'CHECK_IN',
            timestamp: inTime,
            latitude: 10.7995,
            longitude: 106.6669,
            address: 'Cổng 2 Sân Vận Động Quân Khu 7, Hoàng Văn Thụ, Tân Bình, TP.HCM',
            hasLocation: true,
            isAbnormalLocation: false,
            distanceFromVenue: 45,
            matched: true,
            confidence: 99.2
          });
          // Chưa check-out -> Sẽ rơi vào trạng thái THIẾU CHECK-OUT
        } else if (i === 1) {
          // Trường hợp 2: Check-in TRỄ GIỜ (08:35 - trễ 35 phút)
          const inTime = new Date(`${dateStr}T08:35:00.000Z`);
          await AttendanceLog.create({
            staffId: user._id,
            staffName: user.fullname,
            eventId: ev._id,
            eventTitle: ev.title,
            assignmentId: asg._id,
            type: 'CHECK_IN',
            timestamp: inTime,
            latitude: 10.7998,
            longitude: 106.6665,
            address: 'Khán đài A, SVĐ Quân Khu 7, TP.HCM',
            hasLocation: true,
            isAbnormalLocation: false,
            distanceFromVenue: 30,
            matched: true,
            confidence: 97.8
          });
        } else if (i === 2) {
          // Trường hợp 3: VỊ TRÍ BẤT THƯỜNG (Check-in từ Quận 1, cách 4.200m > 500m)
          const inTime = new Date(`${dateStr}T07:58:00.000Z`);
          await AttendanceLog.create({
            staffId: user._id,
            staffName: user.fullname,
            eventId: ev._id,
            eventTitle: ev.title,
            assignmentId: asg._id,
            type: 'CHECK_IN',
            timestamp: inTime,
            latitude: 10.7769,
            longitude: 106.7009,
            address: 'Quán Cafe Highland, Lê Duẩn, P. Bến Nghé, Quận 1 (CÁCH SVĐ 4.2km)',
            hasLocation: true,
            isAbnormalLocation: true,
            distanceFromVenue: 4250,
            matched: true,
            confidence: 98.4,
            notes: 'CẢNH BÁO: Điểm danh từ xa, vị trí lệch quá 500m so với SVĐ!'
          });
        }
      } else if (dayOffset === 1) {
        // HÔM QUA: ĐẦY ĐỦ (Có cả check-in và check-out chuẩn)
        const inTime = new Date(`${dateStr}T07:50:00.000Z`);
        const outTime = new Date(`${dateStr}T17:15:00.000Z`);

        await AttendanceLog.create({
          staffId: user._id,
          staffName: user.fullname,
          eventId: ev._id,
          eventTitle: ev.title,
          assignmentId: asg._id,
          type: 'CHECK_IN',
          timestamp: inTime,
          latitude: 10.7997,
          longitude: 106.6667,
          address: 'SVĐ Quân Khu 7, Hoàng Văn Thụ, Tân Bình',
          hasLocation: true,
          isAbnormalLocation: false,
          distanceFromVenue: 20,
          matched: true,
          confidence: 99.4
        });

        await AttendanceLog.create({
          staffId: user._id,
          staffName: user.fullname,
          eventId: ev._id,
          eventTitle: ev.title,
          assignmentId: asg._id,
          type: 'CHECK_OUT',
          timestamp: outTime,
          latitude: 10.7996,
          longitude: 106.6668,
          address: 'Cổng Ra, SVĐ Quân Khu 7, Tân Bình',
          hasLocation: true,
          isAbnormalLocation: false,
          distanceFromVenue: 35,
          matched: true,
          confidence: 98.9
        });

        asg.checkInTime = inTime;
        asg.checkOutTime = outTime;
        asg.actualHours = 9.4;
        asg.status = 'CHECKED_OUT';
        await asg.save();
      } else if (dayOffset === 2) {
        if (i % 3 === 0) {
          // VẮNG (Có ca nhưng không điểm danh)
          asg.status = 'NO_SHOW';
          await asg.save();
        } else {
          // KHÔNG CÓ DỮ LIỆU GPS (Người dùng tắt GPS nhưng vẫn khớp mặt)
          const inTime = new Date(`${dateStr}T07:55:00.000Z`);
          const outTime = new Date(`${dateStr}T17:05:00.000Z`);

          await AttendanceLog.create({
            staffId: user._id,
            staffName: user.fullname,
            eventId: ev._id,
            eventTitle: ev.title,
            assignmentId: asg._id,
            type: 'CHECK_IN',
            timestamp: inTime,
            latitude: null,
            longitude: null,
            address: 'Không có dữ liệu vị trí (Quyền GPS bị tắt)',
            hasLocation: false,
            isAbnormalLocation: false,
            distanceFromVenue: 0,
            matched: true,
            confidence: 99.0
          });

          await AttendanceLog.create({
            staffId: user._id,
            staffName: user.fullname,
            eventId: ev._id,
            eventTitle: ev.title,
            assignmentId: asg._id,
            type: 'CHECK_OUT',
            timestamp: outTime,
            latitude: null,
            longitude: null,
            address: 'Không có dữ liệu vị trí (Quyền GPS bị tắt)',
            hasLocation: false,
            isAbnormalLocation: false,
            distanceFromVenue: 0,
            matched: true,
            confidence: 98.6
          });
        }
      } else {
        // CÁC NGÀY KHÁC: Đa số ĐẦY ĐỦ
        const inTime = new Date(`${dateStr}T07:52:00.000Z`);
        const outTime = new Date(`${dateStr}T17:08:00.000Z`);

        await AttendanceLog.create({
          staffId: user._id,
          staffName: user.fullname,
          eventId: ev._id,
          eventTitle: ev.title,
          assignmentId: asg._id,
          type: 'CHECK_IN',
          timestamp: inTime,
          latitude: 10.7997,
          longitude: 106.6667,
          address: 'SVĐ Quân Khu 7, Hoàng Văn Thụ, Tân Bình',
          hasLocation: true,
          isAbnormalLocation: false,
          distanceFromVenue: 15,
          matched: true,
          confidence: 99.1
        });

        await AttendanceLog.create({
          staffId: user._id,
          staffName: user.fullname,
          eventId: ev._id,
          eventTitle: ev.title,
          assignmentId: asg._id,
          type: 'CHECK_OUT',
          timestamp: outTime,
          latitude: 10.7997,
          longitude: 106.6667,
          address: 'SVĐ Quân Khu 7, Hoàng Văn Thụ, Tân Bình',
          hasLocation: true,
          isAbnormalLocation: false,
          distanceFromVenue: 15,
          matched: true,
          confidence: 98.8
        });
      }
    }
  }

  console.log('🎉 Seed attendance logs & shifts completed successfully!');
  await mongoose.disconnect();
}

seedAttendance().catch(err => {
  console.error('❌ Error seeding attendance:', err);
  process.exit(1);
});
