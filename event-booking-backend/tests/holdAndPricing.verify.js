/**
 * KỊCH BẢN KIỂM THỬ TỰ ĐỘNG: CẤU HÌNH THỜI GIAN GIỮ GHẾ ADMIN & ĐỒNG BỘ GIÁ VÉ TOÀN LUỒNG
 * Chạy bằng lệnh: node tests/holdAndPricing.verify.js (từ thư mục event-booking-backend)
 */
const assert = require('assert');
const fs = require('fs');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { resolvers } = require('../src/schema');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const { SeatZone } = require('../src/models/Floorplan');
const AuditLog = require('../src/models/AuditLog');
const { savePlanDraft } = require('../src/services/planService');

async function connectTestDb() {
  const systemMongod = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
  const createOpts = fs.existsSync(systemMongod)
    ? { binary: { systemBinary: systemMongod } }
    : {};
  const mongod = await MongoMemoryServer.create(createOpts);
  await mongoose.connect(mongod.getUri(), { dbName: 'hold_pricing_verify' });
  return mongod;
}

async function main() {
  console.log('=== BẮT ĐẦU KIỂM THỬ THỜI GIAN GIỮ GHẾ ADMIN & ĐỒNG BỘ GIÁ VÉ (7 CA KIỂM THỬ) ===\n');
  const mongod = await connectTestDb();

  try {
    const [adminUser, salesUser, memberUser, organizerUser] = await User.create([
      { username: 'admin_test', password: '123', fullname: 'Admin Hệ Thống', role: 'ADMIN', status: 'ACTIVE' },
      { username: 'sales_test', password: '123', fullname: 'NV Bán Vé', role: 'SALES', status: 'ACTIVE' },
      { username: 'member_test', password: '123', fullname: 'Khán Giả A', role: 'MEMBER', status: 'ACTIVE' },
      { username: 'org_test', password: '123', fullname: 'NV Tổ Chức', role: 'ORGANIZER', status: 'ACTIVE' }
    ]);

    // ═══ CA 1: Mặc định thời gian giữ ghế = 10 phút & SePay khớp đúng 10 phút (không bị nhảy 15:01) ═══
    const defaultCfg = await resolvers.Query.getSeatHoldConfig();
    assert.strictEqual(defaultCfg.seatHoldMinutes, 10, 'Mặc định phải là 10 phút');
    assert.strictEqual(defaultCfg.seatHoldSeconds, 600, 'Mặc định phải là 600 giây');
    console.log('✅ [CA 1] Cấu hình giữ ghế mặc định = 10 phút (600 giây).');

    const ev = await Event.create({
      title: 'Đêm Nhạc Lumina Test Giá & Giữ Ghế',
      date: '2027-02-20',
      location: 'Nhà Thi Đấu Phú Thọ, TP.HCM',
      status: 'Approved',
      lifecycleStatus: 'TICKETING',
      ticketingEnabled: true
    });

    // ═══ CA 2: Khách hàng / Kế hoạch đặt giá vé -> tự động đồng bộ TicketTier (ngoài) & SeatZone (trong) ═══
    await savePlanDraft({
      eventId: ev._id,
      planData: {
        title: 'Kế hoạch Concert Lumina',
        ticketTiers: [
          { name: 'Vé Thường', price: 250000, quantity: 100 },
          { name: 'Vé VIP', price: 600000, quantity: 50 }
        ],
        items: [{ key: 'STAGE', name: 'Sân khấu', category: 'STAGE', cost: 20000000, contingency: 0 }]
      },
      actor: organizerUser
    });

    let outerEvents = await resolvers.Query.searchEvents(null, { searchTerm: 'Lumina Test', categoryId: '' });
    assert.strictEqual(outerEvents.length, 1, 'Sự kiện phải xuất hiện ở ngoài trang khám phá');
    let outerTiers = await resolvers.Event.ticketTiers(outerEvents[0]);
    const outerMin1 = Math.min(...outerTiers.map(t => t.price));
    assert.strictEqual(outerMin1, 250000, 'Giá vé từ ở ngoài thẻ sự kiện phải là 250.000đ (không được là 10.000đ)');

    let seatMap1 = await resolvers.Query.getEventSeatMap(null, { eventId: ev._id.toString() });
    const thuongZone1 = seatMap1.find(z => z.name === 'Vé Thường');
    const vipZone1 = seatMap1.find(z => z.name === 'Vé VIP');
    assert.strictEqual(thuongZone1.price, 250000, 'Giá SeatZone Vé Thường ở trong sơ đồ phải đúng 250.000đ');
    assert.strictEqual(vipZone1.price, 600000, 'Giá SeatZone Vé VIP ở trong sơ đồ phải đúng 600.000đ');

    const seatA1 = thuongZone1.seats[0];
    const order10m = await resolvers.Mutation.holdMultipleSeats(null, {
      memberId: memberUser._id.toString(),
      seatIds: [seatA1.id]
    });
    assert.strictEqual(order10m.totalAmount, 250000, 'Tổng tiền đơn giữ ghế phải đúng 250.000đ');
    const pay10m = await resolvers.Mutation.taoThanhToanVe(
      null,
      { orderId: order10m._id.toString() },
      { user: memberUser }
    );
    assert.strictEqual(pay10m.soTien, 250000, 'Số tiền VietQR SePay phải đúng 250.000đ');
    assert.strictEqual(pay10m.thoiGianGiuPhut, 10, 'SePay thoiGianGiuPhut phải là 10 phút');
    assert.ok(pay10m.conLaiGiay >= 595 && pay10m.conLaiGiay <= 600, `conLaiGiay phải ~600s, nhận được: ${pay10m.conLaiGiay}`);
    await resolvers.Mutation.checkoutOrder(null, { orderId: order10m._id.toString() });
    console.log('✅ [CA 2] Giá từ kế hoạch (250.000đ / 600.000đ) đồng bộ 100% từ thẻ ngoài -> sơ đồ ghế -> VietQR SePay, thời hạn đúng 10:00.');

    // ═══ CA 3: Chặn vai trò không phải Admin chỉnh thời gian giữ ghế ═══
    let blockedNonAdmin = false;
    try {
      await resolvers.Mutation.updateSeatHoldConfig(
        null,
        { minutes: 5, reason: 'Thử giả mạo quyền' },
        { user: salesUser }
      );
    } catch (err) {
      blockedNonAdmin = err.message.includes('Quản trị viên');
    }
    assert.strictEqual(blockedNonAdmin, true, 'Vai trò không phải Admin phải bị từ chối');
    console.log('✅ [CA 3] Chặn thành công vai trò không phải Admin khi gọi updateSeatHoldConfig.');

    // ═══ CA 4: Admin điều chỉnh thời gian giữ ghế XUỐNG dưới 10 phút (4 phút) ═══
    const cfg4 = await resolvers.Mutation.updateSeatHoldConfig(
      null,
      { minutes: 4, reason: 'Giảm xuống 4 phút giờ cao điểm' },
      { user: adminUser }
    );
    assert.strictEqual(cfg4.seatHoldMinutes, 4);
    assert.strictEqual(cfg4.seatHoldSeconds, 240);

    const seatA2 = thuongZone1.seats[1];
    const order4m = await resolvers.Mutation.holdMultipleSeats(null, {
      memberId: memberUser._id.toString(),
      seatIds: [seatA2.id]
    });
    const pay4m = await resolvers.Mutation.taoThanhToanVe(
      null,
      { orderId: order4m._id.toString() },
      { user: memberUser }
    );
    assert.strictEqual(pay4m.thoiGianGiuPhut, 4);
    assert.ok(pay4m.conLaiGiay >= 235 && pay4m.conLaiGiay <= 240, `conLaiGiay phải ~240s (4:00), nhận được: ${pay4m.conLaiGiay}`);
    await resolvers.Mutation.cancelOrder(null, { orderId: order4m._id.toString() });
    console.log('✅ [CA 4] Admin giảm thời gian đợi xuống 4 phút -> Phiên giữ ghế & SePay áp dụng ngay 04:00 (240s).');

    // ═══ CA 5: Admin điều chỉnh thời gian giữ ghế LÊN trên 10 phút (18 phút) ═══
    const cfg18 = await resolvers.Mutation.updateSeatHoldConfig(
      null,
      { minutes: 18, reason: 'Tăng lên 18 phút cho sự kiện B2C' },
      { user: adminUser }
    );
    assert.strictEqual(cfg18.seatHoldMinutes, 18);

    const order18m = await resolvers.Mutation.holdMultipleSeats(null, {
      memberId: memberUser._id.toString(),
      seatIds: [seatA2.id]
    });
    const pay18m = await resolvers.Mutation.taoThanhToanVe(
      null,
      { orderId: order18m._id.toString() },
      { user: memberUser }
    );
    assert.strictEqual(pay18m.thoiGianGiuPhut, 18);
    assert.ok(pay18m.conLaiGiay >= 1075 && pay18m.conLaiGiay <= 1080, `conLaiGiay phải ~1080s (18:00), nhận được: ${pay18m.conLaiGiay}`);
    await resolvers.Mutation.cancelOrder(null, { orderId: order18m._id.toString() });

    const auditCount = await AuditLog.countDocuments({ action: 'UPDATE_SEAT_HOLD_DURATION' });
    assert.strictEqual(auditCount, 2, 'Phải ghi đủ 2 bản ghi AuditLog khi Admin đổi cấu hình');
    console.log('✅ [CA 5] Admin tăng thời gian đợi lên 18 phút -> Phiên giữ ghế & SePay áp dụng ngay 18:00 (1080s) + ghi AuditLog đầy đủ.');

    // ═══ CA 6: NV Bán vé đăng/cập nhật bài bán vé với giá mới -> Ngoài, Trong, Sơ đồ ghế & Đơn thanh toán khớp 100%, giữ nguyên ghế đã bán ═══
    await resolvers.Mutation.updateEventSalesPost(null, {
      eventId: ev._id.toString(),
      salesPostContent: JSON.stringify({ summary: 'Bài đăng mới', fullDescription: 'Chi tiết' }),
      description: 'Mô tả mới',
      coverImg: '',
      tiersJson: JSON.stringify([
        { tierName: 'Vé Thường', price: 320000, quantity: 100 },
        { tierName: 'Vé VIP', price: 750000, quantity: 50 }
      ])
    });

    outerEvents = await resolvers.Query.searchEvents(null, { searchTerm: 'Lumina Test', categoryId: '' });
    outerTiers = await resolvers.Event.ticketTiers(outerEvents[0]);
    assert.strictEqual(Math.min(...outerTiers.map(t => t.price)), 320000, 'Giá ngoài thẻ sự kiện phải cập nhật ngay lên 320.000đ');

    const seatMap2 = await resolvers.Query.getEventSeatMap(null, { eventId: ev._id.toString() });
    const thuongZone2 = seatMap2.find(z => z.name === 'Vé Thường');
    assert.strictEqual(thuongZone2.price, 320000, 'Giá ghế trong sơ đồ phải cập nhật ngay lên 320.000đ');
    const bookedStillThere = thuongZone2.seats.find(s => s.id === seatA1.id);
    assert.strictEqual(bookedStillThere.status, 'booked', 'Ghế đã bán trước đó phải được bảo toàn trạng thái booked');

    const availSeats = thuongZone2.seats.filter(s => s.status === 'available').slice(0, 2);
    const orderNewPrice = await resolvers.Mutation.holdMultipleSeats(null, {
      memberId: memberUser._id.toString(),
      seatIds: availSeats.map(s => s.id)
    });
    assert.strictEqual(orderNewPrice.totalAmount, 640000, 'Giữ 2 ghế Vé Thường mới phải tính đúng 640.000đ');
    const payNewPrice = await resolvers.Mutation.taoThanhToanVe(
      null,
      { orderId: orderNewPrice._id.toString() },
      { user: memberUser }
    );
    assert.strictEqual(payNewPrice.soTien, 640000, 'Mã VietQR SePay phải thu đúng 640.000đ');
    console.log('✅ [CA 6] Sales đăng/sửa bài bán vé (320.000đ / 750.000đ) -> Thẻ ngoài, chi tiết, sơ đồ ghế & VietQR khớp 100%, bảo toàn ghế đã bán.');

    // ═══ CA 7: Tự động chữa dữ liệu cũ bị lệch (SeatZone 10.000đ nhưng TicketTier 320.000đ) ═══
    await SeatZone.updateOne({ _id: thuongZone2.id }, { $set: { price: 10000 } });
    const healedMap = await resolvers.Query.getEventSeatMap(null, { eventId: ev._id.toString() });
    const healedZone = healedMap.find(z => z.name === 'Vé Thường');
    assert.strictEqual(healedZone.price, 320000, 'getEventSeatMap phải tự động đồng bộ lại giá SeatZone bị lệch về đúng giá TicketTier đăng bán');
    console.log('✅ [CA 7] Tự động chữa lành dữ liệu SeatZone cũ bị lệch (10.000đ -> 320.000đ) ngay khi tải sơ đồ ghế.');

    // ═══ CA 8: Sales TĂNG GIÁ vé đã đăng bán (320.000đ -> 400.000đ) ═══
    let blockedMemberAdjust = false;
    try {
      await resolvers.Mutation.adjustEventTicketPricing(
        null,
        {
          eventId: ev._id.toString(),
          tiersJson: JSON.stringify([{ tierName: 'Vé Thường', basePrice: 50000, price: 50000, quantity: 100 }]),
          reason: 'Khách tự ý sửa giá'
        },
        { user: memberUser }
      );
    } catch (err) {
      blockedMemberAdjust = err.message.includes('Nhân viên bán vé');
    }
    assert.strictEqual(blockedMemberAdjust, true, 'Khách hàng MEMBER không được phép gọi adjustEventTicketPricing');

    await resolvers.Mutation.adjustEventTicketPricing(
      null,
      {
        eventId: ev._id.toString(),
        tiersJson: JSON.stringify([
          { tierName: 'Vé Thường', basePrice: 400000, price: 400000, discountPercent: 0, quantity: 100 },
          { tierName: 'Vé VIP', basePrice: 900000, price: 900000, discountPercent: 0, quantity: 50 }
        ]),
        reason: 'Tăng giá sang giai đoạn mở bán tiêu chuẩn'
      },
      { user: salesUser }
    );
    let mapIncreased = await resolvers.Query.getEventSeatMap(null, { eventId: ev._id.toString() });
    assert.strictEqual(mapIncreased.find(z => z.name === 'Vé Thường').price, 400000, 'Tăng giá: SeatZone phải lên 400.000đ');
    console.log('✅ [CA 8] Sales TĂNG GIÁ vé đã đăng bán (320.000đ -> 400.000đ) thành công & chặn quyền MEMBER.');

    // ═══ CA 9: Sales HẠ GIÁ niêm yết (400.000đ -> 300.000đ) ═══
    await resolvers.Mutation.adjustEventTicketPricing(
      null,
      {
        eventId: ev._id.toString(),
        tiersJson: JSON.stringify([
          { tierName: 'Vé Thường', basePrice: 300000, price: 300000, discountPercent: 0, quantity: 100 },
          { tierName: 'Vé VIP', basePrice: 800000, price: 800000, discountPercent: 0, quantity: 50 }
        ]),
        reason: 'Hạ giá niêm yết kích cầu sinh viên'
      },
      { user: salesUser }
    );
    let mapLowered = await resolvers.Query.getEventSeatMap(null, { eventId: ev._id.toString() });
    assert.strictEqual(mapLowered.find(z => z.name === 'Vé Thường').price, 300000, 'Hạ giá: SeatZone phải về 300.000đ');
    console.log('✅ [CA 9] Sales HẠ GIÁ niêm yết (400.000đ -> 300.000đ) thành công.');

    // ═══ CA 10: Sales ÁP GIẢM GIÁ KHUYẾN MÃI -20% (Gốc 300.000đ -> Bán 240.000đ) ═══
    await resolvers.Mutation.adjustEventTicketPricing(
      null,
      {
        eventId: ev._id.toString(),
        tiersJson: JSON.stringify([
          { tierName: 'Vé Thường', basePrice: 300000, discountPercent: 20, discountRule: 'Flash Sale -20%', quantity: 100 },
          { tierName: 'Vé VIP', basePrice: 800000, discountPercent: 25, discountRule: 'VIP Ưu đãi -25%', quantity: 50 }
        ]),
        reason: 'Chạy Flash Sale cuối tuần giảm 20%-25%'
      },
      { user: salesUser }
    );

    const discEvents = await resolvers.Query.searchEvents(null, { searchTerm: 'Lumina Test', categoryId: '' });
    const discTiers = await resolvers.Event.ticketTiers(discEvents[0]);
    const discThuong = discTiers.find(t => t.tierName === 'Vé Thường');
    assert.strictEqual(discThuong.originalPrice, 300000, 'Giá gốc niêm yết phải giữ 300.000đ để gạch ngang');
    assert.strictEqual(discThuong.discountPercent, 20, 'Phần trăm giảm phải là 20%');
    assert.strictEqual(discThuong.price, 240000, 'Giá bán thực tế sau giảm 20% phải là 240.000đ');

    const mapDiscounted = await resolvers.Query.getEventSeatMap(null, { eventId: ev._id.toString() });
    const zoneDiscThuong = mapDiscounted.find(z => z.name === 'Vé Thường');
    assert.strictEqual(zoneDiscThuong.price, 240000, 'Giá ghế trong sơ đồ sau giảm 20% phải là 240.000đ');
    assert.strictEqual(zoneDiscThuong.originalPrice, 300000);
    assert.strictEqual(zoneDiscThuong.discountPercent, 20);

    const seatsForDisc = zoneDiscThuong.seats.filter(s => s.status === 'available').slice(0, 2);
    const orderDisc = await resolvers.Mutation.holdMultipleSeats(null, {
      memberId: memberUser._id.toString(),
      seatIds: seatsForDisc.map(s => s.id)
    });
    assert.strictEqual(orderDisc.totalAmount, 480000, 'Đặt 2 ghế đang giảm giá 20% phải tính đúng 480.000đ');
    const payDisc = await resolvers.Mutation.taoThanhToanVe(
      null,
      { orderId: orderDisc._id.toString() },
      { user: memberUser }
    );
    assert.strictEqual(payDisc.soTien, 480000, 'Mã VietQR SePay phải thu đúng giá đã giảm 480.000đ');
    console.log('✅ [CA 10] Sales GIẢM GIÁ -20% (300.000đ -> 240.000đ) -> Thẻ ngoài, sơ đồ ghế, đơn giữ chỗ & VietQR khớp 100%!');

    console.log('\n🎉 TẤT CẢ 10/10 CA KIỂM THỬ ĐẠT 100%!');
  } finally {
    await mongoose.disconnect();
    await mongod.stop();
  }
}

main().catch(err => {
  console.error('KIỂM THỬ THẤT BẠI:', err);
  process.exit(1);
});
