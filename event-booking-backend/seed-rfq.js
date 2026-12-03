require('dotenv').config();
const mongoose = require('mongoose');
const { assertSeedAllowed } = require('./src/seeds/seedGuard');

const User = require('./src/models/User');
const Event = require('./src/models/Event');
const EventBudget = require('./src/models/EventBudget');
const SupplierProfile = require('./src/models/SupplierProfile');
const RFQ = require('./src/models/RFQ');
const RFQQuotation = require('./src/models/RFQQuotation');

async function seedRFQData() {
  const uri = assertSeedAllowed('seed-rfq.js');
  await mongoose.connect(uri);
  console.log('✅ Đã kết nối MongoDB để nạp dữ liệu nhà cung cấp & RFQ.');

  // 1. Tạo/cập nhật user EVENT_COORDINATOR
  let coordinator = await User.findOne({ username: 'coordinator' });
  if (!coordinator) {
    coordinator = await User.create({
      username: 'coordinator',
      password: '123',
      role: 'EVENT_COORDINATOR',
      fullname: 'Lê Thanh Hải (Event Coordinator)',
      email: 'coordinator@ems.vn',
      phone: '0933888999'
    });
    console.log('✅ Created user coordinator (EVENT_COORDINATOR)');
  } else {
    coordinator.role = 'EVENT_COORDINATOR';
    await coordinator.save();
    console.log('✅ Updated coordinator role to EVENT_COORDINATOR');
  }

  // 2. Tạo/cập nhật danh sách SUPPLIERS
  const suppliersData = [
    {
      username: 'supplier',
      fullname: 'Công Ty Âm Thanh SoundPro',
      email: 'supplier@soundpro.vn',
      phone: '0903111222',
      companyName: 'SoundPro Audio & Lighting Solutions',
      serviceCategories: ['AV', 'STAGE'],
      taxCode: '0314889901',
      address: '128 Điện Biên Phủ, P. Đa Kao, Quận 1, TP.HCM',
      avgRating: 4.8,
      totalRatings: 15,
      reliabilityScore: 98,
      totalRFQsReceived: 20,
      totalRFQsResponded: 19,
      totalRFQsExpired: 1
    },
    {
      username: 'supplier_led',
      fullname: 'Công Ty Ánh Sáng & LED Sài Gòn',
      email: 'led@saigonstage.vn',
      phone: '0909333444',
      companyName: 'Saigon Stage & Digital LED Corp',
      serviceCategories: ['AV', 'STAGE'],
      taxCode: '0315998877',
      address: '45 Nguyễn Thị Minh Khai, P. Bến Nghé, Quận 1, TP.HCM',
      avgRating: 4.4,
      totalRatings: 12,
      reliabilityScore: 92,
      totalRFQsReceived: 18,
      totalRFQsResponded: 16,
      totalRFQsExpired: 2
    },
    {
      username: 'supplier_catering',
      fullname: 'Công Ty Ẩm Thực Tiệc Cưới Saigon Gourmet',
      email: 'catering@saigongourmet.vn',
      phone: '0918777888',
      companyName: 'Saigon Gourmet Catering Co.',
      serviceCategories: ['CATERING'],
      taxCode: '0316112233',
      address: '72 Lê Thánh Tôn, Bến Nghé, Quận 1, TP.HCM',
      avgRating: 4.9,
      totalRatings: 28,
      reliabilityScore: 100,
      totalRFQsReceived: 30,
      totalRFQsResponded: 30,
      totalRFQsExpired: 0
    },
    {
      username: 'supplier_decor',
      fullname: 'Công Ty Trang Trí Dạ Tiệc Én Bạc',
      email: 'decor@enbac.vn',
      phone: '0922444555',
      companyName: 'Én Bạc Luxury Decoration',
      serviceCategories: ['DECORATION'],
      taxCode: '0317334455',
      address: '15 Nam Kỳ Khởi Nghĩa, Quận 3, TP.HCM',
      avgRating: 4.6,
      totalRatings: 10,
      reliabilityScore: 90,
      totalRFQsReceived: 15,
      totalRFQsResponded: 13,
      totalRFQsExpired: 2
    }
  ];

  const supplierUsers = [];

  for (const s of suppliersData) {
    let u = await User.findOne({ username: s.username });
    if (!u) {
      u = await User.create({
        username: s.username,
        password: '123',
        role: 'SUPPLIER',
        fullname: s.fullname,
        email: s.email,
        phone: s.phone
      });
      console.log(`✅ Created supplier user: ${s.username}`);
    } else {
      u.role = 'SUPPLIER';
      await u.save();
    }
    supplierUsers.push(u);

    let profile = await SupplierProfile.findOne({ userId: u._id });
    if (!profile) {
      profile = await SupplierProfile.create({
        userId: u._id,
        companyName: s.companyName,
        serviceCategories: s.serviceCategories,
        taxCode: s.taxCode,
        phone: s.phone,
        email: s.email,
        address: s.address,
        avgRating: s.avgRating,
        totalRatings: s.totalRatings,
        reliabilityScore: s.reliabilityScore,
        totalRFQsReceived: s.totalRFQsReceived,
        totalRFQsResponded: s.totalRFQsResponded,
        totalRFQsExpired: s.totalRFQsExpired
      });
      console.log(`✅ Created SupplierProfile for ${s.companyName}`);
    } else {
      profile.companyName = s.companyName;
      profile.serviceCategories = s.serviceCategories;
      profile.taxCode = s.taxCode;
      profile.phone = s.phone;
      profile.email = s.email;
      profile.avgRating = s.avgRating;
      profile.reliabilityScore = s.reliabilityScore;
      await profile.save();
    }
  }

  // 3. Tìm sự kiện mẫu để gắn RFQ
  let sampleEvent = await Event.findOne();
  if (!sampleEvent) {
    sampleEvent = await Event.create({
      title: 'Đại Nhạc Hội KOSMIK & Countdown 2026',
      date: '2026-12-31',
      location: 'Sân Vận Động Quân Khu 7',
      status: 'Approved'
    });
    console.log('✅ Created sample event');
  }

  // 4. Tạo RFQ mẫu: "Hệ thống Âm thanh Ánh sáng & Màn hình LED P3"
  let rfq1 = await RFQ.findOne({ title: 'Hệ thống Âm thanh Ánh sáng & Màn hình LED P3' });
  const deadlineInFuture = new Date();
  deadlineInFuture.setDate(deadlineInFuture.getDate() + 7);

  if (!rfq1) {
    rfq1 = await RFQ.create({
      eventId: sampleEvent._id,
      createdBy: coordinator._id,
      title: 'Hệ thống Âm thanh Ánh sáng & Màn hình LED P3',
      description: 'Cung cấp và lắp đặt dàn loa Line Array JBL VTX A12 (16 chiếc), 24 đèn Moving Head Beam 230W, và màn hình LED P3 Indoor 60m2 cho sân khấu chính.',
      serviceCategory: 'AV',
      quantity: 1,
      requiredDate: new Date('2026-12-30'),
      deadline: deadlineInFuture,
      referenceBudget: 150000000, // 150 triệu
      autoApprovalThreshold: 50000000, // Ngưỡng duyệt tự động: 50 triệu
      status: 'OPEN'
    });
    console.log('✅ Created RFQ 1:', rfq1.title);
  }

  // Gửi RFQ cho 2 supplier AV: SoundPro và Saigon Stage & LED
  const avSuppliers = supplierUsers.filter(u => u.username === 'supplier' || u.username === 'supplier_led');
  for (let i = 0; i < avSuppliers.length; i++) {
    const sUser = avSuppliers[i];
    let quot = await RFQQuotation.findOne({ rfqId: rfq1._id, supplierId: sUser._id });
    if (!quot) {
      if (sUser.username === 'supplier') {
        // SoundPro đã submit báo giá cạnh tranh: 142.000.000 (RẺ NHẤT)
        quot = await RFQQuotation.create({
          rfqId: rfq1._id,
          supplierId: sUser._id,
          status: 'SUBMITTED',
          submittedAt: new Date(),
          lineItems: [
            { itemName: 'Dàn Line Array JBL VTX A12 (16 cái)', unitPrice: 5000000, quantity: 16, subtotal: 80000000 },
            { itemName: '24 Đèn Moving Head Beam 230W', unitPrice: 1000000, quantity: 24, subtotal: 24000000 },
            { itemName: 'Màn hình LED P3 Indoor 60m2', unitPrice: 600000, quantity: 60, subtotal: 36000000 },
            { itemName: 'Kỹ thuật viên vận hành âm thanh FOH', unitPrice: 2000000, quantity: 1, subtotal: 2000000 }
          ],
          totalAmount: 142000000,
          depositPercent: 30,
          paymentTerms: '30% tạm ứng sau khi ký HĐ, 70% tất toán trong 7 ngày sau sự kiện',
          deliveryDays: 2,
          deliveryNote: 'Lắp ráp xong trước giờ G 12 tiếng, có kỹ sư âm thanh test soundcheck',
          notes: 'Cam kết thiết bị chính hãng 100%, có máy phát điện dự phòng riêng.'
        });
        console.log('✅ Created Quotation for SoundPro (142M - Cheaper)');
      } else {
        // Saigon Stage & LED submit báo giá: 165.000.000 (ĐẮT HƠN)
        quot = await RFQQuotation.create({
          rfqId: rfq1._id,
          supplierId: sUser._id,
          status: 'SUBMITTED',
          submittedAt: new Date(),
          lineItems: [
            { itemName: 'Dàn Line Array L-Acoustics K2 (16 cái)', unitPrice: 6000000, quantity: 16, subtotal: 96000000 },
            { itemName: '24 Đèn Moving Head Beam cao cấp', unitPrice: 1200000, quantity: 24, subtotal: 28800000 },
            { itemName: 'Màn hình LED P3 Cabinet nhôm đúc 60m2', unitPrice: 650000, quantity: 60, subtotal: 39000000 },
            { itemName: 'Kỹ thuật viên vận hành FOH', unitPrice: 1200000, quantity: 1, subtotal: 1200000 }
          ],
          totalAmount: 165000000,
          depositPercent: 50,
          paymentTerms: '50% cọc, 50% thanh toán ngay sau khi hoàn thành',
          deliveryDays: 3,
          deliveryNote: 'Lắp đặt trước 1 ngày',
          notes: 'Bao gồm chi phí vận chuyển 2 chiều.'
        });
        console.log('✅ Created Quotation for Saigon LED (165M - Expensive)');
      }
    }
  }

  // 5. Tạo thêm RFQ 2: "Tiệc Teabreak & Buffet Gala 300 Khách" (đang ở trạng thái SENT cho nhà cung cấp Catering)
  let rfq2 = await RFQ.findOne({ title: 'Tiệc Teabreak & Buffet Gala 300 Khách' });
  if (!rfq2) {
    rfq2 = await RFQ.create({
      eventId: sampleEvent._id,
      createdBy: coordinator._id,
      title: 'Tiệc Teabreak & Buffet Gala 300 Khách',
      description: 'Phục vụ tiệc trà đón khách (bánh mặn, trà, cafe) + Tiệc buffet tối 12 món Á-Âu cho 300 khách VIP.',
      serviceCategory: 'CATERING',
      quantity: 300,
      requiredDate: new Date('2026-12-31'),
      deadline: deadlineInFuture,
      referenceBudget: 120000000,
      autoApprovalThreshold: 50000000,
      status: 'OPEN'
    });

    const cateringUser = supplierUsers.find(u => u.username === 'supplier_catering');
    if (cateringUser) {
      await RFQQuotation.create({
        rfqId: rfq2._id,
        supplierId: cateringUser._id,
        status: 'SENT', // Đang chờ nhà cung cấp nộp báo giá
        totalAmount: 0
      });
      console.log('✅ Created RFQ 2 (Catering - Status SENT)');
    }
  }

  console.log('🎉 Seed RFQ data completed successfully!');
  await mongoose.disconnect();
}

seedRFQData().catch(e => {
  console.error('❌ Error seeding RFQ:', e);
  process.exit(1);
});
