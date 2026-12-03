require('dotenv').config();
const mongoose = require('mongoose');
const Event = require('./src/models/Event');
const User = require('./src/models/User');
const TicketTier = require('./src/models/TicketTier');
const Order = require('./src/models/Order');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/eventbooking';

async function syncEventRealData() {
  console.log('═════════════════════════════════════════════════════════════════════');
  console.log('CHẨN HÓA VÀ ĐỒNG BỘ DỮ LIỆU SỰ KIỆN THỰC TẾ (LUMINA EMS)');
  console.log('═════════════════════════════════════════════════════════════════════\n');

  await mongoose.connect(MONGO_URI);

  // Tìm tài khoản Organizer để phân công chuẩn cho các sự kiện chính
  const organizerUser = await User.findOne({ role: { $in: ['ORGANIZER', 'organizer'] } }) ||
                        await User.findOne({ username: 'org' }) ||
                        await User.findOne({ role: { $in: ['MANAGER', 'manager'] } });

  console.log(`👤 Người phụ trách chuẩn: ${organizerUser?.fullname || organizerUser?.username} (${organizerUser?._id})\n`);

  const events = await Event.find();
  console.log(`Tìm thấy ${events.length} sự kiện trong CSDL. Bắt đầu đồng bộ:\n`);

  for (const ev of events) {
    const eid = ev._id;

    // 1. Tính dữ liệu vé THẬT từ bảng Order
    const orders = await Order.find({
      eventId: eid,
      status: { $in: ['Paid', 'CheckedIn', 'CONFIRMED'] }
    });
    const realTicketsSold = orders.reduce((sum, o) => sum + (o.quantity || 1), 0);

    // 2. Tính dữ liệu sức chứa THẬT từ bảng TicketTier
    const tiers = await TicketTier.find({ eventId: eid });
    const realTotalCapacity = tiers.reduce((sum, t) => sum + (t.totalQuantity || 0), 0);

    // 3. Phân định logic vòng đời sự kiện:
    const hasTicketsAndOrders = realTotalCapacity > 0 || realTicketsSold > 0;

    let updatedLifecycle = ev.lifecycleStatus;
    let updatedTicketingEnabled = ev.ticketingEnabled;
    let updatedProjectLeadId = ev.projectLeadId;

    if (ev.title.includes('KOSMIK')) {
      updatedLifecycle = 'COMPLETED';
      updatedTicketingEnabled = true;
      updatedProjectLeadId = ev.projectLeadId || organizerUser?._id;
    } else if (hasTicketsAndOrders) {
      // Sự kiện đã cấu hình vé và có đơn hàng: Đang mở bán vé hợp lệ
      if (['DRAFT', 'REQUESTED', 'PLAN_DRAFT'].includes(ev.lifecycleStatus)) {
        updatedLifecycle = 'TICKETING';
      }
      updatedTicketingEnabled = true;
      updatedProjectLeadId = ev.projectLeadId || organizerUser?._id;
    } else {
      // Sự kiện chưa xong kế hoạch / chưa cấu hình vé: Đang ở giai đoạn lập kế hoạch, CHƯA mở bán vé!
      if (!['APPROVED', 'COMPLETED', 'CLOSED'].includes(ev.lifecycleStatus)) {
        updatedLifecycle = 'DRAFT';
      }
      updatedTicketingEnabled = false;
      // Nếu là sự kiện mẫu và chưa có người phụ trách, gán organizerUser
      if (ev.title.includes('Tinh hà say hi') || ev.title.includes('Hòa nhạc mừng xuân')) {
        updatedProjectLeadId = ev.projectLeadId || organizerUser?._id;
      }
    }

    // 4. Cập nhật document Event
    ev.ticketsSold = realTicketsSold;
    ev.totalTicketCapacity = realTotalCapacity;
    ev.lifecycleStatus = updatedLifecycle;
    ev.ticketingEnabled = updatedTicketingEnabled;
    if (updatedProjectLeadId) {
      ev.projectLeadId = updatedProjectLeadId;
    }

    await ev.save();

    console.log(`• [${updatedLifecycle}] "${ev.title}":`);
    console.log(`   Phụ trách: ${ev.projectLeadId ? 'Đã phân công' : 'Chưa phân công'} | Vé đã bán: ${realTicketsSold} | Sức chứa: ${realTotalCapacity} | Mở bán: ${updatedTicketingEnabled ? 'CÓ' : 'KHÔNG (Chưa mở bán)'}`);
  }

  console.log('\n═════════════════════════════════════════════════════════════════════');
  console.log('✅ ĐỒNG BỘ DỮ LIỆU THẬT HOÀN TẤT!');
  console.log('═════════════════════════════════════════════════════════════════════');
  process.exit(0);
}

syncEventRealData().catch(err => {
  console.error('Lỗi đồng bộ:', err);
  process.exit(1);
});
