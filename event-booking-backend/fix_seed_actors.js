const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./src/models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/eventbooking';

async function fixSeedActors() {
  await mongoose.connect(MONGO_URI);
  console.log('--- KHỞI TẠO & ĐỒNG BỘ 10 VAI TRÒ CHUẨN LUMINA EMS ---');

  const hashedPassword = await bcrypt.hash('123', 10);

  const actors = [
    { username: 'admin', role: 'admin', fullname: 'Nguyễn Quốc Bảo (Quản trị hệ thống)', email: 'admin@lumina.vn', phone: '0901000001' },
    { username: 'bizadmin', role: 'bizadmin', fullname: 'Trần Minh Tuấn (Quản trị kinh doanh)', email: 'bizadmin@lumina.vn', phone: '0901000002' },
    { username: 'manager', role: 'manager', fullname: 'Đặng Hoàng Việt (Quản lý)', email: 'manager@lumina.vn', phone: '0901000003' },
    { username: 'executive', role: 'manager', fullname: 'Lê Hoàng Nam (Quản lý cấp cao)', email: 'executive@lumina.vn', phone: '0901000004' },
    { username: 'accountant', role: 'accountant', fullname: 'Trần Thị Thu Thảo (Kế toán)', email: 'accountant@lumina.vn', phone: '0901000005' },
    { username: 'employee', role: 'employee', fullname: 'Phạm Văn Đức (Nhân viên tổ chức)', email: 'employee@lumina.vn', phone: '0901000006' },
    { username: 'organizer', role: 'employee', fullname: 'Võ Minh Organizer (Nhân viên tổ chức)', email: 'organizer@lumina.vn', phone: '0901000007' },
    { username: 'org', role: 'employee', fullname: 'Lumina Event Organizer Team', email: 'org@lumina.vn', phone: '0901000008' },
    { username: 'coordinator', role: 'employee', fullname: 'Lê Thanh Hải (Điều phối viên)', email: 'coordinator@lumina.vn', phone: '0901000009' },
    { username: 'collaborator', role: 'employee', fullname: 'Vũ Minh Quân (Cộng tác viên / Thời vụ)', email: 'collaborator@lumina.vn', phone: '0901000010' },
    { username: 'sales', role: 'sales', fullname: 'Nguyễn Văn Thành (Nhân viên bán vé)', email: 'sales@lumina.vn', phone: '0901000011' },
    { username: 'ticketing', role: 'sales', fullname: 'Đỗ Thùy Trang (Phụ trách bán vé)', email: 'ticketing@lumina.vn', phone: '0901000012' },
    { username: 'hr', role: 'hr', fullname: 'Nguyễn Thị Tuyết (Nhân sự)', email: 'hr@lumina.vn', phone: '0901000013' },
    { username: 'supplier', role: 'supplier', fullname: 'Công Ty Âm Thanh SoundPro (NCC)', email: 'soundpro@suppliers.vn', phone: '0901000014' },
    { username: 'partner', role: 'b2b', fullname: 'SpaceSpeakers Entertainment (Đối tác B2B)', email: 'partner@spacespeakers.vn', phone: '0901000015' },
    { username: 'b2b', role: 'b2b', fullname: 'Công Ty Cổ Phần B2B Show (Khách hàng)', email: 'client@b2bshow.vn', phone: '0901000016' },
    { username: 'member', role: 'member', fullname: 'Trần Nhật Hào (Khán giả VIP)', email: 'member@gmail.com', phone: '0901000017' }
  ];

  for (const a of actors) {
    const existing = await User.findOne({ username: a.username });
    if (existing) {
      existing.role = a.role;
      existing.fullname = a.fullname;
      existing.password = hashedPassword;
      existing.status = 'ACTIVE';
      await existing.save();
      console.log(`✓ Cập nhật tài khoản: ${a.username} -> Role: ${a.role}`);
    } else {
      await User.create({
        username: a.username,
        password: hashedPassword,
        role: a.role,
        fullname: a.fullname,
        email: a.email,
        phone: a.phone,
        status: 'ACTIVE'
      });
      console.log(`+ Tạo mới tài khoản: ${a.username} -> Role: ${a.role}`);
    }
  }

  console.log('✅ Hoàn tất đồng bộ tài khoản cho 10 vai trò.');
  await mongoose.disconnect();
}

fixSeedActors();

