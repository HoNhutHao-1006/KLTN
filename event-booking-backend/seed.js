require('dotenv').config();
const mongoose = require('mongoose');
const { assertSeedAllowed } = require('./src/seeds/seedGuard');
const { connectDB } = require('./src/config/db');
const User = require('./src/models/User');
const Category = require('./src/models/Category');
const Event = require('./src/models/Event');
const TicketTier = require('./src/models/TicketTier');
const Location = require('./src/models/Location');
const Service = require('./src/models/Service');
const Device = require('./src/models/Device');
const Contract = require('./src/models/Contract');
const Order = require('./src/models/Order');
const EventProposal = require('./src/models/EventProposal');
const Organization = require('./src/models/Organization');
const InternalRequest = require('./src/models/InternalRequest');
const Employee = require('./src/models/Employee');
const MemberProfile = require('./src/models/MemberProfile');
const PartnerProfile = require('./src/models/PartnerProfile');
const EventBenchmark = require('./src/models/EventBenchmark');
const SalaryPayment = require('./src/models/SalaryPayment');
const VendorContract = require('./src/models/VendorContract');
const EventBudget = require('./src/models/EventBudget');
const SupplierProfile = require('./src/models/SupplierProfile');
const RFQ = require('./src/models/RFQ');
const RFQQuotation = require('./src/models/RFQQuotation');

async function seed() {
    assertSeedAllowed('seed.js');
    await connectDB();
    console.log("🌱 Bắt đầu seed dữ liệu thực tế (sẽ xóa các bảng mẫu cũ)...");

    // Clear existing
    await User.deleteMany({});
    await Employee.deleteMany({});
    await MemberProfile.deleteMany({});
    await PartnerProfile.deleteMany({});
    await Category.deleteMany({});
    await Event.deleteMany({});
    await TicketTier.deleteMany({});
    await Location.deleteMany({});
    await Service.deleteMany({});
    await Device.deleteMany({});
    await Contract.deleteMany({});
    await Order.deleteMany({});
    await EventProposal.deleteMany({});
    await Organization.deleteMany({});
    await InternalRequest.deleteMany({});
    await EventBenchmark.deleteMany({});
    await SalaryPayment.deleteMany({});
    await VendorContract.deleteMany({});
    await EventBudget.deleteMany({});

    // Seed Organizations
    const orgBranch1 = await Organization.create({ name: 'Chi nhánh Quận 1', description: 'Trụ sở chính quản lý khu vực Quận 1 và trung tâm' });
    const orgBranch2 = await Organization.create({ name: 'Chi nhánh Quận 3', description: 'Văn phòng đại diện Quận 3 chuyên nghiệp' });
    console.log("✅ Organizations created.");

    // ═══════════════════════════════════════════════════
    // 1. USERS — ĐẦY ĐỦ 10 VAI TRÒ CHUẨN CÓ TÀI KHOẢN (Mục 2 Tài liệu)
    // ═══════════════════════════════════════════════════
    const admin = await User.create({ username: 'admin', password: '123', role: 'admin', fullname: 'Nguyễn Quốc Bảo', email: 'admin@ems.vn' });
    const bizadmin = await User.create({ username: 'bizadmin', password: '123', role: 'bizadmin', fullname: 'Trần Minh Tuấn (Quản trị kinh doanh)', email: 'bizadmin@ems.vn' });
    const executive = await User.create({ username: 'executive', password: '123', role: 'manager', fullname: 'Lê Hoàng Nam (Quản lý cấp cao)', email: 'executive@ems.vn' });
    const manager = await User.create({ username: 'manager', password: '123', role: 'manager', fullname: 'Đặng Hoàng Việt (Quản lý)', email: 'manager@ems.vn' });
    const b2bUser = await User.create({ username: 'b2b', password: '123', role: 'b2b', fullname: 'Công Ty Cổ Phần Tổ Chức Âm Nhạc B2B SpaceSpeakers', phone: '0988888888', email: 'b2b@spacespeakers.vn', organizationId: orgBranch1._id });
    const org = await User.create({ username: 'org', password: '123', role: 'ORGANIZER', fullname: 'Lê Minh Phát (Nhân viên tổ chức)', phone: '0909888777', email: 'org@ems.vn', organizationId: orgBranch1._id });
    const organizer = await User.create({ username: 'organizer', password: '123', role: 'ORGANIZER', fullname: 'Phạm Hoàng Khôi (Nhân viên tổ chức)', phone: '0909888778', email: 'organizer@ems.vn', organizationId: orgBranch1._id });
    const org2 = await User.create({ username: 'org2', password: '123', role: 'b2b', fullname: 'YeaH1 Operations Team', phone: '0977777777', email: 'contact@yeah1.vn', organizationId: orgBranch2._id });
    const partner = await User.create({ username: 'partner', password: '123', role: 'b2b', fullname: 'SpaceSpeakers Entertainment', phone: '0988888888', email: 'partner@spacespeakers.vn', organizationId: orgBranch1._id });
    const partner2 = await User.create({ username: 'partner2', password: '123', role: 'b2b', fullname: 'YeaH1 Entertainment', phone: '0977777777', email: 'partner@yeah1.vn', organizationId: orgBranch2._id });
    const sales = await User.create({ username: 'sales', password: '123', role: 'sales', fullname: 'Nguyễn Văn Thành (Nhân viên bán vé)', email: 'sales@ems.vn' });
    const accountant = await User.create({ username: 'accountant', password: '123', role: 'accountant', fullname: 'Trần Thị Thu Thảo (Kế toán)', email: 'accountant@ems.vn' });
    const hr = await User.create({ username: 'hr', password: '123', role: 'hr', fullname: 'Nguyễn Thị Tuyết (Nhân sự)', email: 'hr@ems.vn' });
    const coordinator = await User.create({ username: 'coordinator', password: '123', role: 'employee', fullname: 'Lê Thanh Hải (Điều phối viên)', email: 'coordinator@ems.vn', phone: '0933888999' });
    const collaborator = await User.create({ username: 'collaborator', password: '123', role: 'employee', fullname: 'Vũ Minh Quân (Cộng tác viên)', email: 'ctv@ems.vn' });
    const supplier = await User.create({ username: 'supplier', password: '123', role: 'supplier', fullname: 'Công Ty Âm Thanh SoundPro', email: 'supplier@soundpro.vn', phone: '0903111222' });
    const supplierLed = await User.create({ username: 'supplier_led', password: '123', role: 'supplier', fullname: 'Công Ty Ánh Sáng & LED Sài Gòn', email: 'led@saigonstage.vn', phone: '0909333444' });
    const supplierCatering = await User.create({ username: 'supplier_catering', password: '123', role: 'supplier', fullname: 'Công Ty Ẩm Thực Tiệc Cưới Saigon Gourmet', email: 'catering@saigongourmet.vn', phone: '0918777888' });
    const supplierVenue = await User.create({ username: 'supplier_venue', password: '123', role: 'supplier', fullname: 'Tổng Công Ty Khai Thác Sân Bãi & Quần Thể Sự Kiện Sài Gòn (Saigon Arena Venues)', email: 'venues@saigonarena.vn', phone: '0908666888' });
    const mem = await User.create({ username: 'member', password: '123', role: 'member', fullname: 'Trần Nhật Hào (Khán giả)', phone: '0901112222', email: 'haotran@gmail.com' });
    const mem2 = await User.create({ username: 'member2', password: '123', role: 'member', fullname: 'Lê Thị Minh Anh (Khán giả)', phone: '0912345678', email: 'minhanh@gmail.com' });
    const emp = await User.create({ username: 'employee', password: '123', role: 'employee', fullname: 'Phạm Văn Đức (Nhân viên tổ chức)', email: 'duc.pham@ems.vn', organizationId: orgBranch1._id });
    const emp2 = await User.create({ username: 'employee2', password: '123', role: 'employee', fullname: 'Hoàng Thị Mai (Nhân viên tổ chức)', email: 'mai.hoang@ems.vn', organizationId: orgBranch2._id });

    await Employee.create([
      { userId: emp._id, employeeCode: 'EMP-001', department: 'OPERATIONS', position: 'Event Manager', salary: 18000000, kpiScore: 9.5, skills: ['Event Planning', 'Seating Layout', 'QR Scanning'], organizationId: orgBranch1._id, certifications: ['first_aid', 'fire_safety', 'event_management'], maxHoursPerWeek: 50, skillProficiency: [{ skill: 'Event Planning', level: 'expert' }, { skill: 'Seating Layout', level: 'senior' }, { skill: 'QR Scanning', level: 'mid' }], currentWorkload: 65 },
      { userId: emp2._id, employeeCode: 'EMP-002', department: 'OPERATIONS', position: 'Event Operations Staff', salary: 15000000, kpiScore: 8.8, skills: ['QC Inspection', 'Supplier Coordination'], organizationId: orgBranch2._id, certifications: ['first_aid', 'logistics'], skillProficiency: [{ skill: 'QC Inspection', level: 'senior' }, { skill: 'Supplier Coordination', level: 'mid' }], currentWorkload: 55 },
      { userId: sales._id, employeeCode: 'EMP-003', department: 'SALES', position: 'B2B Sales Senior', salary: 20000000, kpiScore: 9.2, skills: ['Quotation', 'B2B CRM', 'Contract Negotiation'], certifications: ['sales_certification'], skillProficiency: [{ skill: 'Quotation', level: 'expert' }, { skill: 'B2B CRM', level: 'senior' }, { skill: 'Contract Negotiation', level: 'senior' }], currentWorkload: 70 },
      { userId: accountant._id, employeeCode: 'EMP-004', department: 'FINANCE', position: 'Chief Accountant', salary: 22000000, kpiScore: 8.8, skills: ['AP/AR Payments', 'Budget Control', 'P&L Settlement'], certifications: ['cpa', 'financial_audit'], skillProficiency: [{ skill: 'AP/AR Payments', level: 'expert' }, { skill: 'Budget Control', level: 'expert' }, { skill: 'P&L Settlement', level: 'senior' }], currentWorkload: 60 },
      { userId: hr._id, employeeCode: 'EMP-005', department: 'HR', position: 'HR Specialist', salary: 16000000, kpiScore: 9.0, skills: ['Shift Roster', 'AI Face Attendance', 'KPI Assessment'], certifications: ['hr_management'], skillProficiency: [{ skill: 'Shift Roster', level: 'senior' }, { skill: 'AI Face Attendance', level: 'mid' }, { skill: 'KPI Assessment', level: 'senior' }], currentWorkload: 50 }
    ]);

    await MemberProfile.create([
      { userId: mem._id, fullName: 'Trần Nhật Hào', phone: '0901112222', address: 'Quận 1, TP.HCM', favoriteCategories: ['Âm Nhạc', 'Công Nghệ'], loyaltyPoints: 120 },
      { userId: mem2._id, fullName: 'Lê Thị Minh Anh', phone: '0912345678', address: 'Quận 3, TP.HCM', favoriteCategories: ['Triển Lãm'], loyaltyPoints: 45 }
    ]);

    await PartnerProfile.create([
      { userId: org._id, companyName: 'SpaceSpeakers Entertainment Joint Stock Company', taxCode: '0315888999', businessType: 'Media & Entertainment', contactPerson: 'Nguyễn Hoàng Hoàng', phone: '0988888888', email: 'org@spacespeakers.vn', address: 'Quận 1, TP.HCM', verificationStatus: 'APPROVED' },
      { userId: org2._id, companyName: 'YeaH1 Entertainment Corporation', taxCode: '0309777111', businessType: 'Broadcast & Event Agency', contactPerson: 'Phạm Anh Khoa', phone: '0977777777', email: 'contact@yeah1.vn', address: 'Quận 3, TP.HCM', verificationStatus: 'APPROVED' }
    ]);

    const sp1 = await SupplierProfile.create(
      { userId: supplier._id, companyName: 'SoundPro Audio & Lighting Solutions', serviceCategories: ['AV', 'STAGE'], taxCode: '0314889901', phone: '0903111222', email: 'supplier@soundpro.vn', address: '128 Điện Biên Phủ, Quận 1, TP.HCM', avgRating: 4.8, totalRatings: 15, reliabilityScore: 98, totalRFQsReceived: 20, totalRFQsResponded: 19, totalRFQsExpired: 1 }
    );
    const sp2 = await SupplierProfile.create(
      { userId: supplierLed._id, companyName: 'Saigon Stage & Digital LED Corp', serviceCategories: ['AV', 'STAGE'], taxCode: '0315998877', phone: '0909333444', email: 'led@saigonstage.vn', address: '45 Nguyễn Thị Minh Khai, Quận 1, TP.HCM', avgRating: 4.4, totalRatings: 12, reliabilityScore: 92, totalRFQsReceived: 18, totalRFQsResponded: 16, totalRFQsExpired: 2 }
    );
    const sp3 = await SupplierProfile.create(
      { userId: supplierCatering._id, companyName: 'Saigon Gourmet Catering Co.', serviceCategories: ['CATERING'], taxCode: '0316112233', phone: '0918777888', email: 'catering@saigongourmet.vn', address: '72 Lê Thánh Tôn, Quận 1, TP.HCM', avgRating: 4.9, totalRatings: 28, reliabilityScore: 100, totalRFQsReceived: 30, totalRFQsResponded: 30, totalRFQsExpired: 0 }
    );
    const sp4 = await SupplierProfile.create(
      { userId: supplierVenue._id, companyName: 'Saigon Arena & Stadium Management Corp', serviceCategories: ['VENUE'], taxCode: '0318991122', phone: '0908666888', email: 'venues@saigonarena.vn', address: 'Số 2 Hoàng Văn Thụ, Phường 9, Quận Phú Nhuận, TP.HCM', avgRating: 4.9, totalRatings: 28, reliabilityScore: 99, totalRFQsReceived: 32, totalRFQsResponded: 32, totalRFQsExpired: 0 }
    );
    await User.findByIdAndUpdate(supplier._id, { supplierId: sp1._id });
    await User.findByIdAndUpdate(supplierLed._id, { supplierId: sp2._id });
    await User.findByIdAndUpdate(supplierCatering._id, { supplierId: sp3._id });
    await User.findByIdAndUpdate(supplierVenue._id, { supplierId: sp4._id });

    console.log("✅ Users, Employee, Member, Partner & Supplier profiles created successfully.");

    // ═══ SALARY PAYMENTS (Bảng Lương) ═══
    const allEmps = await Employee.find();
    const empMap = {};
    for (const e of allEmps) {
      empMap[e.employeeCode] = e._id;
    }
    await SalaryPayment.create([
      // Tháng 07/2026 — tất cả PAID
      { employeeId: empMap['EMP-001'], period: '2026-07', baseSalary: 18000000, bonus: 2000000, deductions: 1500000, netAmount: 18500000, transferMethod: 'bank_transfer', bankRef: 'VCB-20260715-001', receiptCode: 'PC-2026-07-001', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-07-13'), paidAt: new Date('2026-07-15'), status: 'PAID', notes: 'Lương tháng 7 + thưởng KPI quý 2' },
      { employeeId: empMap['EMP-002'], period: '2026-07', baseSalary: 15000000, bonus: 1000000, deductions: 1200000, netAmount: 14800000, transferMethod: 'bank_transfer', bankRef: 'VCB-20260715-002', receiptCode: 'PC-2026-07-002', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-07-13'), paidAt: new Date('2026-07-15'), status: 'PAID', notes: 'Lương tháng 7' },
      { employeeId: empMap['EMP-003'], period: '2026-07', baseSalary: 20000000, bonus: 3000000, deductions: 1800000, netAmount: 21200000, transferMethod: 'bank_transfer', bankRef: 'VCB-20260715-003', receiptCode: 'PC-2026-07-003', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-07-13'), paidAt: new Date('2026-07-15'), status: 'PAID', notes: 'Lương tháng 7 + hoa hồng bán hàng Q2' },
      { employeeId: empMap['EMP-004'], period: '2026-07', baseSalary: 22000000, bonus: 1500000, deductions: 1900000, netAmount: 21600000, transferMethod: 'momo', bankRef: 'MOMO-20260715-004', receiptCode: 'PC-2026-07-004', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-07-13'), paidAt: new Date('2026-07-16'), status: 'PAID', notes: 'Lương tháng 7 — chuyển MoMo' },
      { employeeId: empMap['EMP-005'], period: '2026-07', baseSalary: 16000000, bonus: 500000, deductions: 1300000, netAmount: 15200000, transferMethod: 'bank_transfer', bankRef: 'TCB-20260715-005', receiptCode: 'PC-2026-07-005', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-07-13'), paidAt: new Date('2026-07-15'), status: 'PAID', notes: 'Lương tháng 7 (Techcombank)' },
      // Tháng 08/2026 — tất cả PAID
      { employeeId: empMap['EMP-001'], period: '2026-08', baseSalary: 18000000, bonus: 1000000, deductions: 1500000, netAmount: 17500000, transferMethod: 'bank_transfer', bankRef: 'VCB-20260815-001', receiptCode: 'PC-2026-08-001', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-08-13'), paidAt: new Date('2026-08-15'), status: 'PAID', notes: 'Lương tháng 8' },
      { employeeId: empMap['EMP-002'], period: '2026-08', baseSalary: 15000000, bonus: 800000, deductions: 1200000, netAmount: 14600000, transferMethod: 'bank_transfer', bankRef: 'VCB-20260815-002', receiptCode: 'PC-2026-08-002', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-08-13'), paidAt: new Date('2026-08-15'), status: 'PAID', notes: 'Lương tháng 8' },
      { employeeId: empMap['EMP-003'], period: '2026-08', baseSalary: 20000000, bonus: 2500000, deductions: 1800000, netAmount: 20700000, transferMethod: 'bank_transfer', bankRef: 'VCB-20260815-003', receiptCode: 'PC-2026-08-003', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-08-14'), paidAt: new Date('2026-08-16'), status: 'PAID', notes: 'Lương tháng 8 + thưởng KPI' },
      { employeeId: empMap['EMP-004'], period: '2026-08', baseSalary: 22000000, bonus: 1000000, deductions: 1900000, netAmount: 21100000, transferMethod: 'bank_transfer', bankRef: 'VCB-20260815-004', receiptCode: 'PC-2026-08-004', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-08-13'), paidAt: new Date('2026-08-15'), status: 'PAID', notes: 'Lương tháng 8' },
      { employeeId: empMap['EMP-005'], period: '2026-08', baseSalary: 16000000, bonus: 1000000, deductions: 1300000, netAmount: 15700000, transferMethod: 'cash', bankRef: '', receiptCode: 'PC-2026-08-005', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-08-13'), paidAt: new Date('2026-08-15'), status: 'PAID', notes: 'Lương tháng 8 — chi tiền mặt' },
      // Tháng 09/2026 — mixed statuses
      { employeeId: empMap['EMP-001'], period: '2026-09', baseSalary: 18000000, bonus: 1500000, deductions: 1500000, netAmount: 18000000, transferMethod: 'bank_transfer', bankRef: '', receiptCode: 'PC-2026-09-001', approvedBy: executive._id, approvedAt: new Date('2026-09-13'), status: 'APPROVED', notes: 'Lương tháng 9 — chờ chuyển khoản' },
      { employeeId: empMap['EMP-002'], period: '2026-09', baseSalary: 15000000, bonus: 1200000, deductions: 1200000, netAmount: 15000000, transferMethod: 'bank_transfer', bankRef: '', receiptCode: 'PC-2026-09-002', approvedBy: executive._id, approvedAt: new Date('2026-09-13'), status: 'APPROVED', notes: 'Lương tháng 9 — chờ chuyển khoản' },
      { employeeId: empMap['EMP-003'], period: '2026-09', baseSalary: 20000000, bonus: 3500000, deductions: 1800000, netAmount: 21700000, transferMethod: 'bank_transfer', bankRef: 'VCB-20260915-003', receiptCode: 'PC-2026-09-003', paidBy: accountant._id, approvedBy: executive._id, approvedAt: new Date('2026-09-13'), paidAt: new Date('2026-09-15'), status: 'PAID', notes: 'Lương T9 + thưởng sales quý 3' },
      { employeeId: empMap['EMP-004'], period: '2026-09', baseSalary: 22000000, bonus: 1500000, deductions: 1900000, netAmount: 21600000, transferMethod: 'bank_transfer', bankRef: '', receiptCode: 'PC-2026-09-004', status: 'PENDING', notes: 'Lương tháng 9 — chờ duyệt' },
      { employeeId: empMap['EMP-005'], period: '2026-09', baseSalary: 16000000, bonus: 800000, deductions: 1300000, netAmount: 15500000, transferMethod: 'momo', bankRef: '', receiptCode: 'PC-2026-09-005', status: 'PENDING', notes: 'Lương tháng 9 — chờ duyệt' },
    ]);
    console.log("✅ SalaryPayment records created.");



    // ═══════════════════════════════════════════════════
    // 2. CATEGORIES — CHUẨN 5 LOẠI HÌNH BÁN VÉ DUY NHẤT
    // ═══════════════════════════════════════════════════
    const catMusicFestival = await Category.create({ name: 'Đại Nhạc Hội' });
    const catConcert = await Category.create({ name: 'Concert / Đêm Nhạc' });
    const catLiveshow = await Category.create({ name: 'Liveshow Ca Sĩ' });
    const catFanMeeting = await Category.create({ name: 'Fan Meeting' });
    const catTicketingOther = await Category.create({ name: 'Sự Kiện Bán Vé Khác' });
    console.log("✅ 5 Categories chuẩn hóa created.");

    // ═══════════════════════════════════════════════════
    // 3. LOCATIONS — Dữ liệu logistics chi tiết
    // ═══════════════════════════════════════════════════
    await Location.create([
      {
        name: 'GEM Center', address: '8 Nguyễn Bỉnh Khiêm, Q.1, TP.HCM', capacity: 5000,
        dailyRate: 120000000, description: 'Trung tâm hội nghị đẳng cấp 5 sao tại trung tâm Q.1',
        amenities: ['wifi', 'ac', 'projector', 'sound_basic', 'parking', 'vip_lounge'],
        logistics: { loadingEntrances: 2, parkingSpots: 150, ceilingHeight: 10, powerCapacity: '800kW', elevatorCount: 3, hasBackstage: true, maxLoadWeight: 5 },
        restrictions: ['noise_curfew_23h'], rating: 4.7, contactPhone: '028-3825-5555'
      },
      {
        name: 'SECC Phú Mỹ Hưng', address: '799 Nguyễn Văn Linh, Q.7, TP.HCM', capacity: 15000,
        dailyRate: 250000000, description: 'Trung tâm triển lãm lớn nhất TP.HCM, phù hợp sự kiện quy mô lớn',
        amenities: ['wifi', 'ac', 'parking_large', 'loading_dock', 'food_court'],
        logistics: { loadingEntrances: 6, parkingSpots: 800, ceilingHeight: 15, powerCapacity: '2000kW', elevatorCount: 4, hasBackstage: true, maxLoadWeight: 10 },
        restrictions: [], rating: 4.5, contactPhone: '028-5412-5555'
      },
      {
        name: 'White Palace Convention', address: '588 Phạm Văn Đồng, Thủ Đức, TP.HCM', capacity: 3000,
        dailyRate: 80000000, description: 'Trung tâm tiệc cưới & hội nghị sang trọng',
        amenities: ['wifi', 'ac', 'projector', 'sound_basic', 'catering_inhouse', 'bridal_room'],
        logistics: { loadingEntrances: 3, parkingSpots: 200, ceilingHeight: 8, powerCapacity: '500kW', elevatorCount: 2, hasBackstage: true, maxLoadWeight: 3 },
        restrictions: ['no_pyrotechnics_indoor'], rating: 4.6, contactPhone: '028-7300-9999'
      },
      {
        name: 'Nhà Hát Lớn Hà Nội', address: '1 Tràng Tiền, Hoàn Kiếm, Hà Nội', capacity: 600,
        dailyRate: 50000000, description: 'Công trình kiến trúc lịch sử, phù hợp biểu diễn nghệ thuật',
        amenities: ['ac', 'historic_stage', 'sound_builtin', 'vip_balcony'],
        logistics: { loadingEntrances: 1, parkingSpots: 30, ceilingHeight: 12, powerCapacity: '200kW', elevatorCount: 1, hasBackstage: true, maxLoadWeight: 2 },
        restrictions: ['no_pyrotechnics', 'noise_curfew_22h', 'no_food_inside', 'heritage_protection'], rating: 4.8, contactPhone: '024-3933-0113'
      },
      {
        name: 'SVĐ Mỹ Đình', address: 'Phường Mỹ Đình 1, Nam Từ Liêm, Hà Nội', capacity: 40000,
        dailyRate: 500000000, description: 'Sân vận động quốc gia, phù hợp concert và sự kiện thể thao lớn',
        amenities: ['parking_massive', 'food_court', 'medical_station', 'media_center'],
        logistics: { loadingEntrances: 8, parkingSpots: 3000, ceilingHeight: 0, powerCapacity: '5000kW', elevatorCount: 6, hasBackstage: true, maxLoadWeight: 20 },
        restrictions: ['outdoor_weather_dependent', 'noise_curfew_23h'], rating: 4.3, contactPhone: '024-3764-7775'
      },
      {
        name: 'Phú Thọ Indoor Stadium', address: '1 Lữ Gia, Q.11, TP.HCM', capacity: 8000,
        dailyRate: 150000000, description: 'Nhà thi đấu trong nhà lớn nhất TP.HCM',
        amenities: ['ac', 'parking', 'locker_rooms', 'scoreboard'],
        logistics: { loadingEntrances: 4, parkingSpots: 400, ceilingHeight: 18, powerCapacity: '1500kW', elevatorCount: 2, hasBackstage: true, maxLoadWeight: 8 },
        restrictions: ['noise_curfew_23h'], rating: 4.2, contactPhone: '028-3855-7777'
      },
      {
        name: 'Nhà Văn hóa Thanh Niên', address: '4 Phạm Ngọc Thạch, Q.1, TP.HCM', capacity: 2000,
        dailyRate: 40000000, description: 'Không gian sự kiện trung tâm Q.1, phù hợp hội thảo và triển lãm',
        amenities: ['wifi', 'ac', 'projector', 'garden_area'],
        logistics: { loadingEntrances: 1, parkingSpots: 50, ceilingHeight: 6, powerCapacity: '300kW', elevatorCount: 1, hasBackstage: false, maxLoadWeight: 2 },
        restrictions: ['limited_heavy_equipment', 'noise_curfew_22h'], rating: 4.0, contactPhone: '028-3829-7777'
      }
    ]);
    console.log("✅ Locations (với logistics) created.");

    // ═══════════════════════════════════════════════════
    // 4. SERVICES — Dữ liệu operational chi tiết
    // ═══════════════════════════════════════════════════
    await Service.create([
      { name: 'Catering Premium', description: 'Dịch vụ tiệc buffet 5 sao, đồ uống miễn phí, phục vụ tại bàn', price: 25000000, category: 'CATERING', setupTime: 120, teardownTime: 60, crewRequired: 15, transportVehicles: 2, pricingTiers: [{ tier: 'basic', price: 15000000, specs: 'Buffet cơ bản 20 món' }, { tier: 'standard', price: 25000000, specs: 'Buffet 5 sao 35 món + đồ uống' }, { tier: 'premium', price: 45000000, specs: 'Fine dining + rượu vang + phục vụ tại bàn VIP' }] },
      { name: 'Hệ Thống Âm Thanh JBL Pro', description: 'Dàn line array JBL VTX, sub bass kép, mixing board Yamaha CL5', price: 35000000, category: 'SOUND', setupTime: 180, teardownTime: 90, crewRequired: 6, transportVehicles: 2, pricingTiers: [{ tier: 'basic', price: 15000000, specs: 'Loa active 2 cặp, mixer 16ch' }, { tier: 'standard', price: 35000000, specs: 'Line array JBL VTX 8+4, sub bass kép' }, { tier: 'premium', price: 65000000, specs: 'Full PA system concert grade, delay towers' }] },
      { name: 'MC & Dẫn Chương Trình', description: 'MC song ngữ Anh-Việt chuyên nghiệp, có kinh nghiệm dẫn sự kiện lớn', price: 8000000, category: 'MC', setupTime: 0, teardownTime: 0, crewRequired: 1, transportVehicles: 0 },
      { name: 'Nhiếp Ảnh & Quay Phim', description: 'Ekip 3 nhiếp ảnh gia, 2 quay phim 4K, drone, livestream Facebook/YouTube', price: 15000000, category: 'PHOTOGRAPHY', setupTime: 30, teardownTime: 15, crewRequired: 5, transportVehicles: 1 },
      { name: 'Trang Trí & Backdrop', description: 'Thiết kế sân khấu 3D, in ấn backdrop khổ lớn, trang trí hoa tươi', price: 20000000, category: 'DECORATION', setupTime: 240, teardownTime: 120, crewRequired: 8, transportVehicles: 2, pricingTiers: [{ tier: 'basic', price: 10000000, specs: 'Backdrop in phẳng + bàn ghế cơ bản' }, { tier: 'standard', price: 20000000, specs: 'Sân khấu 3D + backdrop + hoa tươi' }, { tier: 'premium', price: 50000000, specs: 'Full concept design + LED backdrop + cây xanh' }] },
      { name: 'Bảo Vệ & An Ninh', description: 'Đội ngũ 20 bảo vệ chuyên nghiệp, hệ thống camera giám sát', price: 12000000, category: 'SECURITY', setupTime: 60, teardownTime: 30, crewRequired: 20, transportVehicles: 1 },
      { name: 'Sân Khấu & Truss', description: 'Sân khấu module, hệ thống truss nhôm, cầu thang lên sân khấu', price: 30000000, category: 'STAGE', setupTime: 360, teardownTime: 180, crewRequired: 12, transportVehicles: 3, pricingTiers: [{ tier: 'basic', price: 15000000, specs: 'Sân khấu 4x3m, truss đơn' }, { tier: 'standard', price: 30000000, specs: 'Sân khấu 8x6m, truss kép, cánh gà' }, { tier: 'premium', price: 80000000, specs: 'Sân khấu 15x10m, hydraulic, truss tower' }] },
      { name: 'Màn Hình LED & Visual', description: 'Màn hình LED P3/P4 indoor/outdoor, xử lý visual content', price: 25000000, category: 'LED', setupTime: 120, teardownTime: 60, crewRequired: 4, transportVehicles: 2, pricingTiers: [{ tier: 'basic', price: 12000000, specs: 'LED P4 3x2m' }, { tier: 'standard', price: 25000000, specs: 'LED P3 6x4m + content design' }, { tier: 'premium', price: 60000000, specs: 'LED P2.5 10x5m + mapping visual + operator' }] },
      { name: 'Ánh Sáng Sân Khấu', description: 'Moving head, beam, wash, follow spot, hệ thống DMX', price: 18000000, category: 'LIGHTING', setupTime: 150, teardownTime: 90, crewRequired: 4, transportVehicles: 1, pricingTiers: [{ tier: 'basic', price: 8000000, specs: '12 par LED + 4 moving head' }, { tier: 'standard', price: 18000000, specs: '24 par + 12 moving + 4 beam + follow spot' }, { tier: 'premium', price: 40000000, specs: 'Full concert rig 100+ fixtures + laser' }] },
      { name: 'Livestream & Truyền Hình', description: 'Hệ thống livestream multi-cam, encoder, switcher, streaming platforms', price: 20000000, category: 'LIVESTREAM', setupTime: 90, teardownTime: 45, crewRequired: 4, transportVehicles: 1, pricingTiers: [{ tier: 'basic', price: 8000000, specs: '2 camera + switcher + 1 platform' }, { tier: 'standard', price: 20000000, specs: '4 camera + graphics + 3 platforms' }, { tier: 'premium', price: 45000000, specs: '8 camera + jib + drone + broadcast quality' }] }
    ]);
    console.log("✅ Services (với operational data) created.");

    // ═══════════════════════════════════════════════════
    // 5. DEVICES — Dữ liệu logistics chi tiết
    // ═══════════════════════════════════════════════════
    await Device.create([
      { name: 'Màn Hình LED P3 Indoor', quantity: 8, price: 6000000, image: 'https://images.unsplash.com/photo-1563770660941-10a63607713a?w=400&h=300&fit=crop', category: 'LED_SCREEN', setupTime: 90, teardownTime: 45, powerRequirement: '3000W', weight: 45, dimensions: '1x0.5x0.08m', transportType: 'truck' },
      { name: 'Loa JBL VTX A12', quantity: 12, price: 4500000, image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=400&h=300&fit=crop', category: 'SPEAKER', setupTime: 60, teardownTime: 30, powerRequirement: '2000W', weight: 38, dimensions: '0.35x0.6x0.4m', transportType: 'truck' },
      { name: 'Moving Head Beam 230W', quantity: 20, price: 2000000, image: 'https://images.unsplash.com/photo-1504509546545-e000b4a62425?w=400&h=300&fit=crop', category: 'LIGHTING', setupTime: 30, teardownTime: 20, powerRequirement: '350W', weight: 12, dimensions: '0.4x0.3x0.5m', transportType: 'van' },
      { name: 'Mixing Console Yamaha CL5', quantity: 2, price: 8000000, image: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=400&h=300&fit=crop', category: 'MIXING', setupTime: 45, teardownTime: 30, powerRequirement: '500W', weight: 35, dimensions: '1.2x0.6x0.3m', transportType: 'van' },
      { name: 'Camera Sony A7S III', quantity: 5, price: 3000000, image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400&h=300&fit=crop', category: 'CAMERA', setupTime: 15, teardownTime: 10, powerRequirement: '50W', weight: 2, dimensions: '0.15x0.1x0.1m', transportType: 'manual' },
      { name: 'Máy Chiếu Laser 10000 Lumens', quantity: 3, price: 7000000, image: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400&h=300&fit=crop', category: 'PROJECTOR', setupTime: 30, teardownTime: 15, powerRequirement: '1500W', weight: 25, dimensions: '0.5x0.4x0.2m', transportType: 'van' },
      { name: 'Hệ Thống CO2 Jet', quantity: 6, price: 1500000, image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&h=300&fit=crop', category: 'EFFECTS', setupTime: 20, teardownTime: 15, powerRequirement: '200W', weight: 15, dimensions: '0.3x0.3x0.8m', transportType: 'van' }
    ]);
    console.log("✅ Devices (với logistics) created.");

    // ═══════════════════════════════════════════════════
    // 6. EVENTS — 100% SỰ KIỆN ÂM NHẠC & BÁN VÉ THEO 5 LOẠI HÌNH
    // ═══════════════════════════════════════════════════
    const e1 = await Event.create({
        organizerId: org._id, categoryId: catMusicFestival._id,
        title: 'Siêu Nhạc Hội KOSMIK Live Concert 2026',
        description: 'Đại nhạc hội EDM lớn nhất Đông Nam Á quy tụ hơn 30 DJ/Producer hàng đầu thế giới. Line-up bao gồm Martin Garrix, KSHMR, Binz, Sơn Tùng M-TP. Trải nghiệm ánh sáng 3D laser mapping và sân khấu 360 độ hoành tráng nhất từ trước đến nay.',
        date: '2026-06-15', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
        location: 'SVĐ Mỹ Đình, Hà Nội', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e2 = await Event.create({
        organizerId: org._id, categoryId: catConcert._id,
        title: 'The Masked Singer Vietnam All-Star Concert 2026',
        description: 'Live concert đặc biệt quy tụ tất cả các mascot xuất sắc nhất. Sân khấu đỉnh cao với hệ thống âm thanh vòm Dolby Atmos, dàn nhạc giao hưởng trực tiếp và màn trình diễn live không mặt nạ chấn động.',
        date: '2026-07-20', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1200&q=80',
        location: 'Phú Thọ Indoor Stadium, TP.HCM', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e3 = await Event.create({
        organizerId: org2._id, categoryId: catLiveshow._id,
        title: 'Liveshow Âm Nhạc "Chân Trời Rực Rỡ" - Hà Anh Tuấn',
        description: 'Đêm nhạc acoustic và giao hưởng đầy xúc cảm tôn vinh tinh hoa văn hóa Việt Nam. Sự kết hợp huyền thoại giữa nghệ sĩ Kitaro và giọng ca tự sự Hà Anh Tuấn trong không gian đẳng cấp.',
        date: '2026-05-25', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
        location: 'GEM Center, TP.HCM', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e4 = await Event.create({
        organizerId: org._id, categoryId: catFanMeeting._id,
        title: 'Fan Meeting & Showcase: Sơn Tùng M-TP & SKY Fandom 2026',
        description: 'Sự kiện họp mặt người hâm mộ đặc biệt nhất năm 2026 của Sơn Tùng M-TP. Trình diễn các bản hit độc quyền, giao lưu hỏi đáp trực tiếp, mini game và quà tặng merchandise bản giới hạn.',
        date: '2026-08-10', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1540039155732-6761b54cbaca?auto=format&fit=crop&w=1200&q=80',
        location: 'SECC Phú Mỹ Hưng, TP.HCM', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e5 = await Event.create({
        organizerId: org2._id, categoryId: catMusicFestival._id,
        title: 'Monsoon Music Festival 2026 - Lễ Hội Âm Nhạc Gió Mùa',
        description: 'Lễ hội âm nhạc quốc tế ngoài trời quy mô lớn nhất miền Bắc, quy tụ các ban nhạc Indie, Pop-Rock và World Music từ hơn 10 quốc gia. Không gian ẩm thực, nghệ thuật sắp đặt và cắm trại âm nhạc.',
        date: '2026-09-05', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=80',
        location: 'SVĐ Mỹ Đình, Hà Nội', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e6 = await Event.create({
        organizerId: org._id, categoryId: catTicketingOther._id,
        title: 'Đêm Nhạc Giao Hưởng & Rock: Saigon Symphonic Rock 2026',
        description: 'Đêm hòa nhạc bán vé đặc biệt: sự giao thoa mãnh liệt giữa dàn nhạc giao hưởng thính phòng 60 nghệ sĩ và ban nhạc Rock kinh điển, tái hiện những bản tình ca và trường ca bất hủ.',
        date: '2026-06-28', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
        location: 'GEM Center, TP.HCM', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e7 = await Event.create({
        organizerId: org2._id, categoryId: catConcert._id,
        title: 'SMTOWN LIVE Vietnam 2026 - K-Pop Idol Global Tour',
        description: 'Đại nhạc hội K-Pop thế giới dừng chân tại Việt Nam với line-up dàn sao đình đám, hiệu ứng visual mapping mãn nhãn chuẩn quốc tế và sân khấu chữ T dài nhất khu vực.',
        date: '2026-07-12', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80',
        location: 'SVĐ Mỹ Đình, Hà Nội', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e8 = await Event.create({
        organizerId: org._id, categoryId: catConcert._id,
        title: 'Rap Việt All-Star Live Concert 2026',
        description: 'Đêm nhạc hip-hop huyền thoại quy tụ tất cả quán quân và huấn luyện viên Rap Việt. Binz, Karik, JustaTee, Suboi, MCK, tlinh cùng 20+ rapper khác với sân khấu LED 3D mapping cực đỉnh.',
        date: '2026-05-30', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80',
        location: 'Phú Thọ Indoor Stadium, TP.HCM', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e9 = await Event.create({
        organizerId: org2._id, categoryId: catLiveshow._id,
        title: 'Liveshow "See Sing Share" Mùa 5 - Acoustic Sunset',
        description: 'Không gian âm nhạc mộc mạc và sâu lắng dưới ánh hoàng hôn. Những giai điệu acoustic tự tình làm say đắm lòng người, mang lại trải nghiệm bình yên và chữa lành tâm hồn.',
        date: '2026-08-22', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1485579149621-3123dd979885?auto=format&fit=crop&w=1200&q=80',
        location: 'Nhà Văn hóa Thanh Niên, TP.HCM', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e10 = await Event.create({
        organizerId: org._id, categoryId: catMusicFestival._id,
        title: 'EDM Rave Revolution - Ultra Vietnam Festival 2026',
        description: 'Đại tiệc âm thanh điện tử hoành tráng ngoài trời với dàn âm thanh Line Array khủng, pháo sáng nghệ thuật, CO2 jet và visual laser đẳng cấp thế giới kéo dài từ trưa đến nửa đêm.',
        date: '2026-06-08', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=1200&q=80',
        location: 'SECC Phú Mỹ Hưng, TP.HCM', eventType: 'PUBLIC', ticketingEnabled: true
    });

    // ═══ 2 SỰ KIỆN TIÊU BIỂU VIỆT NAM (BENCHMARK) ═══
    const e11 = await Event.create({
        organizerId: org._id, categoryId: catFanMeeting._id,
        title: 'Mini Concert & Fan Meeting: Ca Sĩ Vũ & Những Kỷ Niệm',
        description: 'Đêm nhạc ấm cúng và buổi họp mặt người hâm mộ của "hoàng tử indie" Vũ. Chia sẻ những câu chuyện âm nhạc chưa từng công bố cùng những bản tình ca da diết.',
        date: '2026-06-20', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=1200&q=80',
        location: 'GEM Center, TP.HCM', eventType: 'PUBLIC', ticketingEnabled: true
    });

    const e12 = await Event.create({
        organizerId: org2._id, categoryId: catMusicFestival._id,
        title: 'Đại Nhạc Hội Rock Hè: Saigon Rock Revival 2026',
        description: 'Lễ hội Rock bùng cháy năng lượng mùa hè với sự góp mặt của các ban nhạc Rock gạo cội Bức Tường, Ngũ Cung và các đại diện Indie Rock trẻ đầy tài năng.',
        date: '2026-07-10', status: 'Approved',
        coverImg: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?auto=format&fit=crop&w=1200&q=80',
        location: 'Phú Thọ Indoor Stadium, TP.HCM', eventType: 'PUBLIC', ticketingEnabled: true
    });
    console.log("✅ 12 Music & Ticketed Events created (100% đúng 5 loại hình chuẩn).");

    // ═══════════════════════════════════════════════════
    // 7. TICKET TIERS — Cho tất cả sự kiện bán vé chuẩn
    // ═══════════════════════════════════════════════════
    // Event 11 - Mini Concert & Fan Meeting Vũ
    await TicketTier.create({ eventId: e11._id, tierName: 'Vé Fan Zone Giao Lưu', price: 650000, totalQuantity: 80, availableQuantity: 15 });
    await TicketTier.create({ eventId: e11._id, tierName: 'Vé Ghế Tiêu Chuẩn', price: 350000, totalQuantity: 70, availableQuantity: 28 });

    // Event 12 - Đại Nhạc Hội Rock Hè
    await TicketTier.create({ eventId: e12._id, tierName: 'Moshpit Front Stage', price: 850000, totalQuantity: 200, availableQuantity: 45 });
    await TicketTier.create({ eventId: e12._id, tierName: 'Khán Đài Rock Zone', price: 450000, totalQuantity: 1500, availableQuantity: 620 });

    // Event 1 - KOSMIK
    const tt_e1_svip = await TicketTier.create({ eventId: e1._id, tierName: 'SVIP - Front Stage', price: 3500000, totalQuantity: 50, availableQuantity: 32 });
    const tt_e1_vip = await TicketTier.create({ eventId: e1._id, tierName: 'VIP - Golden Zone', price: 2000000, totalQuantity: 200, availableQuantity: 145 });
    const tt_e1_ga = await TicketTier.create({ eventId: e1._id, tierName: 'Standard GA', price: 800000, totalQuantity: 2000, availableQuantity: 1720 });

    // Event 2 - Masked Singer All-Star Concert
    const tt_e2_vip = await TicketTier.create({ eventId: e2._id, tierName: 'Diamond Mask VIP', price: 3500000, totalQuantity: 100, availableQuantity: 42 });
    const tt_e2_std = await TicketTier.create({ eventId: e2._id, tierName: 'Gold Arena', price: 1200000, totalQuantity: 800, availableQuantity: 280 });

    // Event 3 - Chân Trời Rực Rỡ
    const tt_e3_dia = await TicketTier.create({ eventId: e3._id, tierName: 'Vé Kim Cương - Rực Rỡ', price: 2800000, totalQuantity: 80, availableQuantity: 20 });
    const tt_e3_vip = await TicketTier.create({ eventId: e3._id, tierName: 'Vé VIP - Chân Trời', price: 1800000, totalQuantity: 300, availableQuantity: 110 });
    const tt_e3_std = await TicketTier.create({ eventId: e3._id, tierName: 'Vé Tiêu Chuẩn', price: 750000, totalQuantity: 1500, availableQuantity: 850 });

    // Event 4 - Fan Meeting Sơn Tùng M-TP
    await TicketTier.create({ eventId: e4._id, tierName: 'VVIP Fan Benefit (Soundcheck + Sign)', price: 2500000, totalQuantity: 100, availableQuantity: 12 });
    await TicketTier.create({ eventId: e4._id, tierName: 'SKY Zone Standing', price: 950000, totalQuantity: 1500, availableQuantity: 420 });

    // Event 5 - Monsoon Music Festival
    await TicketTier.create({ eventId: e5._id, tierName: 'Combo 3 Ngày Hội Nhạc', price: 1600000, totalQuantity: 500, availableQuantity: 180 });
    await TicketTier.create({ eventId: e5._id, tierName: 'Vé 1 Ngày Trải Nghiệm', price: 650000, totalQuantity: 2000, availableQuantity: 820 });

    // Event 6 - Saigon Symphonic Rock
    await TicketTier.create({ eventId: e6._id, tierName: 'Hạng Vé Thính Phòng VIP', price: 1200000, totalQuantity: 100, availableQuantity: 35 });
    await TicketTier.create({ eventId: e6._id, tierName: 'Hạng Vé Phổ Thông', price: 450000, totalQuantity: 800, availableQuantity: 390 });

    // Event 7 - SMTOWN LIVE Vietnam
    await TicketTier.create({ eventId: e7._id, tierName: 'SMTOWN Ultimate VIP', price: 4500000, totalQuantity: 200, availableQuantity: 40 });
    await TicketTier.create({ eventId: e7._id, tierName: 'Khán Đài A-B', price: 1800000, totalQuantity: 3000, availableQuantity: 1100 });

    // Event 8 - Rap Việt Concert
    const tt_e8_vvip = await TicketTier.create({ eventId: e8._id, tierName: 'VVIP - Backstage & Cypher', price: 5000000, totalQuantity: 30, availableQuantity: 5 });
    const tt_e8_vip = await TicketTier.create({ eventId: e8._id, tierName: 'VIP Standing - Moshpit', price: 2000000, totalQuantity: 500, availableQuantity: 180 });
    const tt_e8_ga = await TicketTier.create({ eventId: e8._id, tierName: 'GA - Khán Đài', price: 700000, totalQuantity: 3000, availableQuantity: 1250 });

    // Event 9 - See Sing Share Sunset
    await TicketTier.create({ eventId: e9._id, tierName: 'Hàng Ghế Sunset Lãng Mạn', price: 1500000, totalQuantity: 150, availableQuantity: 30 });
    await TicketTier.create({ eventId: e9._id, tierName: 'Vé Đêm Nhạc Mộc', price: 600000, totalQuantity: 800, availableQuantity: 240 });

    // Event 10 - Ultra Vietnam Festival
    await TicketTier.create({ eventId: e10._id, tierName: 'PGA 2-Day Pass', price: 2200000, totalQuantity: 500, availableQuantity: 110 });
    await TicketTier.create({ eventId: e10._id, tierName: 'GA Early Entry', price: 900000, totalQuantity: 2500, availableQuantity: 850 });
    console.log("✅ Ticket Tiers concert created.");

    // ═══════════════════════════════════════════════════
    // 8. CONTRACTS — Hợp đồng dịch vụ tổ chức sự kiện âm nhạc
    // ═══════════════════════════════════════════════════
    await Contract.create({ memberId: mem._id, employeeId: emp._id, eventId: e1._id, details: 'Hợp đồng tổ chức Siêu Nhạc Hội KOSMIK 2026 — Thuê sân khấu ngoài trời, hệ thống âm thanh line array, ánh sáng, bảo vệ SVĐ', totalAmount: 850000000, status: 'Approved' });
    await Contract.create({ memberId: mem._id, employeeId: emp._id, eventId: e2._id, details: 'Hợp đồng The Masked Singer Concert — Hệ thống sân khấu nhà thi đấu, âm thanh vòm Dolby Atmos, màn hình LED cong', totalAmount: 620000000, status: 'Paid' });
    await Contract.create({ memberId: mem2._id, employeeId: emp2._id, eventId: e3._id, details: 'Hợp đồng Liveshow Chân Trời Rực Rỡ — Âm thanh dàn nhạc giao hưởng, kỹ xảo visual nghệ thuật', totalAmount: 480000000, status: 'Approved' });
    await Contract.create({ memberId: mem._id, eventId: e4._id, details: 'Hợp đồng Fan Meeting Sơn Tùng M-TP — Thiết kế layout sân khấu chữ T, kiểm soát an ninh fandom và hệ thống check-in QR', totalAmount: 380000000, status: 'Pending' });
    await Contract.create({ memberId: mem2._id, employeeId: emp._id, eventId: e5._id, details: 'Hợp đồng Monsoon Music Festival — Cụm sân khấu đa năng ngoài trời, lều trại nghệ sĩ và âm thanh 3 ngày hội', totalAmount: 750000000, status: 'Deposited' });
    await Contract.create({ memberId: mem._id, employeeId: emp2._id, eventId: e8._id, details: 'Hợp đồng Rap Việt All-Star Concert — Sân khấu LED 3D mapping, hệ thống laser, hiệu ứng khói lửa CO2 jet', totalAmount: 680000000, status: 'Approved' });
    console.log("✅ Contracts created.");

    // ═══════════════════════════════════════════════════
    // 9. ORDERS — Đơn đặt vé thực tế đa dạng trạng thái
    // ═══════════════════════════════════════════════════
    const orderDefs = [
      // KOSMIK 2026
      { memberId: mem._id, eventId: e1._id, ticketTierId: tt_e1_svip._id, quantity: 2, totalAmount: 7000000, status: 'CheckedIn', checkinMethod: 'FACE', checkinAt: new Date('2026-06-15T18:30:00Z'), createdAt: new Date('2026-05-10T10:15:00Z') },
      { memberId: mem2._id, eventId: e1._id, ticketTierId: tt_e1_vip._id, quantity: 4, totalAmount: 8000000, status: 'CheckedIn', checkinMethod: 'QR', checkinAt: new Date('2026-06-15T18:45:00Z'), createdAt: new Date('2026-05-12T14:20:00Z') },
      { memberId: mem._id, eventId: e1._id, ticketTierId: tt_e1_ga._id, quantity: 6, totalAmount: 4800000, status: 'Paid', createdAt: new Date('2026-05-20T09:30:00Z') },
      { memberId: mem2._id, eventId: e1._id, ticketTierId: tt_e1_ga._id, quantity: 2, totalAmount: 1600000, status: 'Paid', createdAt: new Date('2026-06-01T11:00:00Z') },
      { memberId: mem._id, eventId: e1._id, ticketTierId: tt_e1_vip._id, quantity: 2, totalAmount: 4000000, status: 'Held', holdExpiresAt: new Date(Date.now() + 86400000), createdAt: new Date() },
      { memberId: mem2._id, eventId: e1._id, ticketTierId: tt_e1_ga._id, quantity: 2, totalAmount: 1600000, status: 'Cancelled', refundAmount: 1600000, cancelledAt: new Date('2026-06-05'), createdAt: new Date('2026-06-02') },

      // Tech Summit 2026
      { memberId: mem._id, eventId: e2._id, ticketTierId: tt_e2_vip._id, quantity: 2, totalAmount: 10000000, status: 'CheckedIn', checkinMethod: 'QR', checkinAt: new Date('2026-07-20T08:15:00Z'), createdAt: new Date('2026-06-18T16:00:00Z') },
      { memberId: mem2._id, eventId: e2._id, ticketTierId: tt_e2_std._id, quantity: 5, totalAmount: 7500000, status: 'CheckedIn', checkinMethod: 'FACE', checkinAt: new Date('2026-07-20T08:30:00Z'), createdAt: new Date('2026-06-25T11:45:00Z') },
      { memberId: mem._id, eventId: e2._id, ticketTierId: tt_e2_std._id, quantity: 3, totalAmount: 4500000, status: 'Paid', createdAt: new Date('2026-07-05T13:10:00Z') },
      { memberId: mem2._id, eventId: e2._id, ticketTierId: tt_e2_vip._id, quantity: 1, totalAmount: 5000000, status: 'Paid', createdAt: new Date('2026-07-10T15:25:00Z') },
      { memberId: mem._id, eventId: e2._id, ticketTierId: tt_e2_std._id, quantity: 2, totalAmount: 3000000, status: 'Held', holdExpiresAt: new Date(Date.now() + 86400000), createdAt: new Date() },

      // Masked Singer Concert
      { memberId: mem2._id, eventId: e3._id, ticketTierId: tt_e3_dia._id, quantity: 2, totalAmount: 5000000, status: 'CheckedIn', checkinMethod: 'QR', checkinAt: new Date('2026-05-25T19:00:00Z'), createdAt: new Date('2026-05-01T08:00:00Z') },
      { memberId: mem._id, eventId: e3._id, ticketTierId: tt_e3_vip._id, quantity: 3, totalAmount: 4500000, status: 'CheckedIn', checkinMethod: 'MANUAL', checkinAt: new Date('2026-05-25T19:15:00Z'), createdAt: new Date('2026-05-05T14:30:00Z') },
      { memberId: mem2._id, eventId: e3._id, ticketTierId: tt_e3_std._id, quantity: 4, totalAmount: 2400000, status: 'Paid', createdAt: new Date('2026-05-15T10:20:00Z') },
      { memberId: mem._id, eventId: e3._id, ticketTierId: tt_e3_std._id, quantity: 2, totalAmount: 1200000, status: 'Cancelled', refundAmount: 1200000, cancelledAt: new Date('2026-05-22'), createdAt: new Date('2026-05-18') },

      // Rap Việt All-Star Concert
      { memberId: mem._id, eventId: e8._id, ticketTierId: tt_e8_vvip._id, quantity: 2, totalAmount: 10000000, status: 'CheckedIn', checkinMethod: 'FACE', checkinAt: new Date('2026-05-30T18:00:00Z'), createdAt: new Date('2026-05-10T12:00:00Z') },
      { memberId: mem2._id, eventId: e8._id, ticketTierId: tt_e8_vip._id, quantity: 4, totalAmount: 8000000, status: 'CheckedIn', checkinMethod: 'QR', checkinAt: new Date('2026-05-30T18:30:00Z'), createdAt: new Date('2026-05-14T09:15:00Z') },
      { memberId: mem._id, eventId: e8._id, ticketTierId: tt_e8_ga._id, quantity: 8, totalAmount: 5600000, status: 'Paid', createdAt: new Date('2026-05-20T17:40:00Z') },
      { memberId: mem2._id, eventId: e8._id, ticketTierId: tt_e8_ga._id, quantity: 5, totalAmount: 3500000, status: 'Paid', createdAt: new Date('2026-05-25T14:50:00Z') },
      { memberId: mem._id, eventId: e8._id, ticketTierId: tt_e8_vip._id, quantity: 2, totalAmount: 4000000, status: 'Held', holdExpiresAt: new Date(Date.now() + 86400000), createdAt: new Date() },
      { memberId: mem2._id, eventId: e8._id, ticketTierId: tt_e8_ga._id, quantity: 3, totalAmount: 2100000, status: 'Paid', createdAt: new Date('2026-08-15T10:00:00Z') },
      { memberId: mem._id, eventId: e8._id, ticketTierId: tt_e8_vip._id, quantity: 2, totalAmount: 4000000, status: 'Paid', createdAt: new Date('2026-09-02T16:30:00Z') }
    ];

    for (const od of orderDefs) {
      await Order.create({
        ...od,
        seatLabels: [`G-${Math.floor(Math.random()*20)+1}`],
        zoneName: 'Khu vực Trung Tâm',
        qrCode: `QR-EMS-${Math.random().toString(36).substring(2, 9).toUpperCase()}`
      });
    }
    console.log(`✅ ${orderDefs.length} Orders created with rich statuses (CheckedIn, Paid, Held, Cancelled).`);

    // ═══════════════════════════════════════════════════
    // 10. VENDOR CONTRACTS — Dữ liệu mua sắm & nhà cung cấp
    // ═══════════════════════════════════════════════════
    await VendorContract.create([
      {
        eventId: e1._id,
        vendorId: supplier._id,
        vendorName: 'Công Ty Âm Thanh SoundPro',
        serviceCategory: 'AV',
        description: 'Cung cấp hệ thống loa Line Array 15,000W và Mixer Yamaha CL5 cho KOSMIK',
        amount: 180000000,
        paymentTerms: '50% đặt cọc, 50% sau nghiệm thu bàn giao',
        paymentSchedule: [{ installment: 1, percentage: 50, amount: 90000000, status: 'PENDING' }],
        deliveryDate: new Date('2026-06-12'),
        deliveryStatus: 'NOT_STARTED',
        paymentStatus: 'UNPAID',
        overallRating: 3.6,
        status: 'SENT'
      },
      {
        eventId: e2._id,
        vendorId: supplier._id,
        vendorName: 'Nhà Thi Đấu Phú Thọ - Ban Quản Lý',
        serviceCategory: 'VENUE',
        description: 'Thuê toàn bộ khán đài & sàn nhà thi đấu tổ chức The Masked Singer Concert',
        amount: 250000000,
        deliveryDate: new Date('2026-07-19'),
        deliveryStatus: 'DELIVERED',
        paymentStatus: 'PAID',
        overallRating: 4.8,
        status: 'COMPLETED'
      },
      {
        eventId: e8._id,
        vendorId: supplier._id,
        vendorName: 'Công ty Ánh Sáng Laser Pro Event',
        serviceCategory: 'AV',
        description: 'Hệ thống ánh sáng moving head beam và laser mapping sân khấu Rap Việt',
        amount: 140000000,
        deliveryDate: new Date('2026-05-29'),
        deliveryStatus: 'DELIVERED',
        paymentStatus: 'PAID',
        overallRating: 4.5,
        status: 'ACCEPTED'
      },
      {
        eventId: e11._id,
        vendorId: supplier._id,
        vendorName: 'Công ty Thiết Bị Âm Thanh SoundPro Sài Gòn',
        serviceCategory: 'AV',
        description: 'Micro Sennheiser cao cấp cho ca sĩ + Hệ thống âm thanh acoustic Mini Concert',
        amount: 25000000,
        paymentTerms: '100% thanh toán sau nghiệm thu và cung cấp hóa đơn VAT',
        paymentSchedule: [{ installment: 1, percentage: 100, amount: 25000000, status: 'PAID' }],
        deliveryDate: new Date('2026-06-19'),
        deliveryStatus: 'DELIVERED',
        paymentStatus: 'PAID',
        overallRating: 4.8,
        status: 'COMPLETED'
      },
      {
        eventId: e12._id,
        vendorId: supplier._id,
        vendorName: 'Công Ty Âm Thanh Ánh Sáng SoundPro',
        serviceCategory: 'AV',
        description: 'Màn hình LED P3.91 (40m2) + Dàn âm thanh Rock Festival Phú Thọ',
        amount: 85000000,
        paymentTerms: 'Đợt 1: Cọc 30%, Đợt 2: 50% trước setup, Đợt 3: 20% nghiệm thu',
        paymentSchedule: [
          { installment: 1, percentage: 30, amount: 25500000, status: 'PAID' },
          { installment: 2, percentage: 50, amount: 42500000, status: 'PAID' },
          { installment: 3, percentage: 20, amount: 17000000, status: 'PENDING' }
        ],
        deliveryDate: new Date('2026-07-09'),
        deliveryStatus: 'DELIVERED',
        paymentStatus: 'PARTIAL',
        overallRating: 4.6,
        status: 'ACCEPTED'
      }
    ]);
    console.log("✅ VendorContracts created.");

    // ═══════════════════════════════════════════════════
    // 11. EVENT BUDGETS — Quản lý dự toán và chi phí thực tế
    // ═══════════════════════════════════════════════════
    await EventBudget.create([
      // Budget e11 (Workshop KHTN ~28M)
      {
        eventId: e11._id,
        category: 'VENUE',
        description: 'Hỗ trợ kỹ thuật & dọn dẹp Hội trường I KHTN',
        estimatedAmount: 8000000,
        actualAmount: 8000000,
        variance: 0,
        variancePercent: 0,
        status: 'SETTLED',
        approvedBy: executive._id,
        notes: 'Đã hoàn tất thanh toán cho trung tâm hỗ trợ sinh viên'
      },
      {
        eventId: e11._id,
        category: 'CATERING',
        description: 'Teabreak sinh viên (bánh mì tươi + trà sữa, đệm 16% no-show)',
        estimatedAmount: 6500000,
        actualAmount: 5800000,
        variance: -700000,
        variancePercent: -10.8,
        status: 'UNDER_BUDGET',
        approvedBy: executive._id,
        notes: 'Tối ưu suất ăn dựa trên số liệu xác nhận điểm danh sớm'
      },
      // Budget e12 (F&B Sài Gòn ~180M)
      {
        eventId: e12._id,
        category: 'VENUE',
        description: 'Sảnh Grand Ballroom The Adora Center 1 ngày trọn gói',
        estimatedAmount: 65000000,
        actualAmount: 65000000,
        variance: 0,
        variancePercent: 0,
        status: 'APPROVED',
        approvedBy: executive._id,
        notes: 'Bao gồm sảnh đón khách B2B và bãi đỗ xe'
      },
      {
        eventId: e12._id,
        category: 'CATERING',
        description: '2 tiệc Teabreak cao cấp + tiệc buffet Gala Networking (350 khách)',
        estimatedAmount: 36000000,
        actualAmount: 34500000,
        variance: -1500000,
        variancePercent: -4.2,
        status: 'APPROVED',
        approvedBy: executive._id,
        notes: 'Menu món Việt Nam & Âu fusion'
      },
      {
        eventId: e1._id,
        category: 'CATERING',
        description: 'Suất ăn VIP & tiệc teabreak nghệ sĩ KOSMIK',
        estimatedAmount: 80000000,
        actualAmount: 94000000,
        variance: 14000000,
        variancePercent: 17.5,
        status: 'OVERSPENT',
        approvedBy: executive._id,
        notes: 'Phát sinh thêm 60 khách mời VIP B2B từ đối tác'
      },
      {
        eventId: e1._id,
        category: 'AV',
        description: 'Thuê dàn Line Array 15,000W và kỹ thuật viên FOH',
        estimatedAmount: 160000000,
        actualAmount: 180000000,
        variance: 20000000,
        variancePercent: 12.5,
        status: 'APPROVED',
        approvedBy: executive._id,
        notes: 'Bổ sung 04 sub-woofer chống méo âm góc khán đài'
      },
      {
        eventId: e1._id,
        category: 'SECURITY',
        description: 'Bảo vệ chuyên nghiệp & barie kiểm soát đám đông',
        estimatedAmount: 40000000,
        actualAmount: 38000000,
        variance: -2000000,
        variancePercent: -5.0,
        status: 'SETTLED',
        approvedBy: executive._id
      },
      {
        eventId: e2._id,
        category: 'VENUE',
        description: 'Chi phí thuê sảnh SECC 3 ngày',
        estimatedAmount: 250000000,
        actualAmount: 250000000,
        variance: 0,
        variancePercent: 0,
        status: 'SETTLED',
        approvedBy: executive._id
      },
      {
        eventId: e2._id,
        category: 'CATERING',
        description: 'Tiệc buffet trưa cho 800 đại biểu Tech Summit',
        estimatedAmount: 120000000,
        actualAmount: 114000000,
        variance: -6000000,
        variancePercent: -5.0,
        status: 'SETTLED',
        approvedBy: executive._id
      }
    ]);
    console.log("✅ EventBudgets created.");

    // ═══════════════════════════════════════════════════
    // 12. INTERNAL REQUESTS (P2P Procurement)
    // ═══════════════════════════════════════════════════
    await InternalRequest.create([
      {
        employeeId: emp._id,
        employeeName: 'Phạm Văn Đức',
        organizationId: orgBranch1._id,
        organizationName: 'Chi nhánh Quận 1',
        type: 'EXPENSE',
        subject: 'Thuê 02 xe tải vận chuyển thiết bị âm thanh hỗ trợ SoundPro cho Siêu Nhạc Hội KOSMIK',
        content: 'Theo khuyến nghị AI, SoundPro thiếu xe vận chuyển dẫn đến nguy cơ trễ soundcheck 3.5 giờ. Cần thuê gấp đơn vị vận chuyển hỗ trợ để bảo đảm tiến độ.',
        amount: 15000000,
        status: 'Pending',
        managerNote: 'Đang xem xét điều chuyển từ quỹ dự phòng KOSMIK'
      },
      {
        employeeId: emp2._id,
        employeeName: 'Hoàng Thị Mai',
        organizationId: orgBranch2._id,
        organizationName: 'Chi nhánh Quận 3',
        type: 'EXPENSE',
        subject: 'Điều chỉnh đặt suất ăn giảm 15% theo dự báo AI No-Show Rate',
        content: 'Dựa trên dự báo AI về tỷ lệ khách vắng mặt 16.8%, đề xuất giảm 75 suất ăn tiệc Networking Tech Summit, tiết kiệm ngân sách 18,500,000đ.',
        amount: 18500000,
        status: 'Approved',
        managerNote: 'Đã phê duyệt điều chỉnh đơn đặt hàng nhà hàng'
      }
    ]);
    console.log("✅ InternalRequests (Procurement P2P) created.");

    // ═══════════════════════════════════════════════════
    // 13. EVENT PROPOSALS — Đề xuất sự kiện từ khách hàng
    // ═══════════════════════════════════════════════════
    await EventProposal.create({ memberId: mem._id, title: 'Đêm Nhạc Sinh Viên ĐH Bách Khoa', description: 'Tổ chức đêm nhạc cuối năm cho sinh viên ĐH Bách Khoa TP.HCM, quy mô 2000 người, cần sân khấu, âm thanh, MC.', eventType: 'PUBLIC', expectedDate: '2026-12-15', expectedLocation: 'Nhà Văn hóa Thanh Niên', budget: 150000000, status: 'Pending' });
    await EventProposal.create({ memberId: mem2._id, title: 'Team Building Công Ty FPT Software', description: 'Tổ chức team building cho 500 nhân viên FPT Software, bao gồm games, tiệc BBQ, chương trình nghệ thuật.', eventType: 'PRIVATE', expectedDate: '2026-10-20', expectedLocation: 'Resort Long Hải', budget: 200000000, status: 'Approved', reviewNote: 'Đã duyệt, giao cho nhân viên Phạm Văn Đức phụ trách.' });
    await EventProposal.create({ memberId: mem._id, title: 'Lễ Ra Mắt Sản Phẩm Startup XYZ', description: 'Tổ chức lễ ra mắt sản phẩm công nghệ mới cho Startup XYZ, cần MC, catering, LED, truyền thông.', eventType: 'PUBLIC', expectedDate: '2026-11-05', expectedLocation: 'GEM Center', budget: 300000000, status: 'Pending' });
    console.log("✅ Event Proposals created.");

    // ═══════════════════════════════════════════════════
    // EVENT BENCHMARKS — Dữ liệu chuẩn ngành
    // ═══════════════════════════════════════════════════
    await EventBenchmark.create([
      {
        eventType: 'PRODUCT_LAUNCH', description: 'Lễ ra mắt sản phẩm / thương hiệu',
        guestRange: { min: 500, max: 3000 },
        budgetBreakdown: {
          venue: { minRatio: 0.20, maxRatio: 0.30, avgRatio: 0.25 },
          stage: { minRatio: 0.08, maxRatio: 0.15, avgRatio: 0.10 },
          led: { minRatio: 0.05, maxRatio: 0.12, avgRatio: 0.08 },
          sound: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          lighting: { minRatio: 0.03, maxRatio: 0.08, avgRatio: 0.05 },
          catering: { minRatio: 0.15, maxRatio: 0.25, avgRatio: 0.20 },
          livestream: { minRatio: 0.03, maxRatio: 0.06, avgRatio: 0.04 },
          photography: { minRatio: 0.02, maxRatio: 0.05, avgRatio: 0.03 },
          mc: { minRatio: 0.01, maxRatio: 0.03, avgRatio: 0.02 },
          decoration: { minRatio: 0.03, maxRatio: 0.08, avgRatio: 0.05 },
          security: { minRatio: 0.02, maxRatio: 0.05, avgRatio: 0.03 },
          staff: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.06 },
          contingency: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.06 }
        },
        timelineTemplate: [
          { taskName: 'Dựng sân khấu & truss', typicalDuration: 360, dependsOn: [], phase: 'setup', category: 'STAGE', crewNeeded: 12 },
          { taskName: 'Lắp đặt LED', typicalDuration: 120, dependsOn: ['Dựng sân khấu & truss'], phase: 'setup', category: 'LED', crewNeeded: 4 },
          { taskName: 'Lắp đặt âm thanh', typicalDuration: 180, dependsOn: ['Dựng sân khấu & truss'], phase: 'setup', category: 'SOUND', crewNeeded: 6 },
          { taskName: 'Lắp đặt ánh sáng', typicalDuration: 150, dependsOn: ['Dựng sân khấu & truss'], phase: 'setup', category: 'LIGHTING', crewNeeded: 4 },
          { taskName: 'Setup catering', typicalDuration: 120, dependsOn: [], phase: 'setup', category: 'CATERING', crewNeeded: 15 },
          { taskName: 'Setup livestream', typicalDuration: 90, dependsOn: ['Lắp đặt LED'], phase: 'setup', category: 'LIVESTREAM', crewNeeded: 4 },
          { taskName: 'Trang trí & backdrop', typicalDuration: 240, dependsOn: ['Dựng sân khấu & truss'], phase: 'setup', category: 'DECORATION', crewNeeded: 8 },
          { taskName: 'Sound check', typicalDuration: 60, dependsOn: ['Lắp đặt âm thanh', 'Lắp đặt ánh sáng'], phase: 'setup', category: 'SOUND', crewNeeded: 3 },
          { taskName: 'Tổng duyệt (Rehearsal)', typicalDuration: 90, dependsOn: ['Sound check', 'Setup livestream', 'Trang trí & backdrop'], phase: 'setup', category: 'STAGE', crewNeeded: 20 },
          { taskName: 'Đón khách & check-in', typicalDuration: 60, dependsOn: [], phase: 'execution', category: 'SECURITY', crewNeeded: 10 },
          { taskName: 'Khai mạc (Opening)', typicalDuration: 15, dependsOn: ['Tổng duyệt (Rehearsal)', 'Đón khách & check-in'], phase: 'execution', category: 'MC', crewNeeded: 2 }
        ],
        riskFactors: [
          { condition: 'loadingEntrances < totalTransportVehicles / 3', severity: 'HIGH', description: 'Venue không đủ cửa loading cho lượng xe vận chuyển cần thiết' },
          { condition: 'contingencyRatio < 0.05', severity: 'MEDIUM', description: 'Ngân sách dự phòng dưới 5% — rủi ro khi phát sinh chi phí' },
          { condition: 'setupTotalTime > availableSetupTime', severity: 'CRITICAL', description: 'Tổng thời gian setup vượt quá thời gian venue cho phép' },
          { condition: 'parkingSpots < guests * 0.15', severity: 'MEDIUM', description: 'Bãi đỗ xe không đủ cho lượng khách dự kiến' },
          { condition: 'ceilingHeight < 8', severity: 'HIGH', description: 'Trần nhà quá thấp cho sân khấu + LED + lighting rig' }
        ]
      },
      {
        eventType: 'CONCERT', description: 'Đại nhạc hội / Live concert',
        guestRange: { min: 2000, max: 50000 },
        budgetBreakdown: {
          venue: { minRatio: 0.15, maxRatio: 0.25, avgRatio: 0.20 },
          stage: { minRatio: 0.10, maxRatio: 0.20, avgRatio: 0.15 },
          led: { minRatio: 0.08, maxRatio: 0.15, avgRatio: 0.10 },
          sound: { minRatio: 0.10, maxRatio: 0.18, avgRatio: 0.14 },
          lighting: { minRatio: 0.08, maxRatio: 0.15, avgRatio: 0.10 },
          catering: { minRatio: 0.03, maxRatio: 0.08, avgRatio: 0.05 },
          livestream: { minRatio: 0.03, maxRatio: 0.08, avgRatio: 0.05 },
          photography: { minRatio: 0.02, maxRatio: 0.05, avgRatio: 0.03 },
          mc: { minRatio: 0.01, maxRatio: 0.02, avgRatio: 0.01 },
          decoration: { minRatio: 0.02, maxRatio: 0.05, avgRatio: 0.03 },
          security: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          staff: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          contingency: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.06 }
        },
        timelineTemplate: [
          { taskName: 'Dựng sân khấu concert', typicalDuration: 480, dependsOn: [], phase: 'setup', category: 'STAGE', crewNeeded: 20 },
          { taskName: 'Lắp LED wall + mapping', typicalDuration: 180, dependsOn: ['Dựng sân khấu concert'], phase: 'setup', category: 'LED', crewNeeded: 6 },
          { taskName: 'Lắp PA system + delay towers', typicalDuration: 240, dependsOn: ['Dựng sân khấu concert'], phase: 'setup', category: 'SOUND', crewNeeded: 8 },
          { taskName: 'Lắp lighting rig + laser', typicalDuration: 240, dependsOn: ['Dựng sân khấu concert'], phase: 'setup', category: 'LIGHTING', crewNeeded: 6 },
          { taskName: 'Sound check & tuning', typicalDuration: 120, dependsOn: ['Lắp PA system + delay towers', 'Lắp lighting rig + laser'], phase: 'setup', category: 'SOUND', crewNeeded: 4 },
          { taskName: 'Tổng duyệt', typicalDuration: 120, dependsOn: ['Sound check & tuning', 'Lắp LED wall + mapping'], phase: 'setup', category: 'STAGE', crewNeeded: 30 },
          { taskName: 'Mở cổng & check-in', typicalDuration: 90, dependsOn: [], phase: 'execution', category: 'SECURITY', crewNeeded: 25 },
          { taskName: 'Show bắt đầu', typicalDuration: 0, dependsOn: ['Tổng duyệt', 'Mở cổng & check-in'], phase: 'execution', category: 'STAGE', crewNeeded: 5 }
        ],
        riskFactors: [
          { condition: 'ceilingHeight < 12 && indoor', severity: 'CRITICAL', description: 'Concert indoor cần trần tối thiểu 12m cho lighting rig + truss' },
          { condition: 'parkingSpots < guests * 0.10', severity: 'HIGH', description: 'Bãi xe thiếu nghiêm trọng cho concert quy mô lớn' },
          { condition: 'loadingEntrances < 4', severity: 'HIGH', description: 'Concert cần tối thiểu 4 cửa loading cho stage + sound + lighting + effects' },
          { condition: 'powerCapacity < 3000', severity: 'CRITICAL', description: 'Công suất điện không đủ cho PA + lighting + LED concert' }
        ]
      },
      {
        eventType: 'WEDDING', description: 'Tiệc cưới / Lễ cưới',
        guestRange: { min: 100, max: 1000 },
        budgetBreakdown: {
          venue: { minRatio: 0.20, maxRatio: 0.35, avgRatio: 0.28 },
          stage: { minRatio: 0.03, maxRatio: 0.08, avgRatio: 0.05 },
          led: { minRatio: 0.03, maxRatio: 0.08, avgRatio: 0.05 },
          sound: { minRatio: 0.03, maxRatio: 0.06, avgRatio: 0.04 },
          lighting: { minRatio: 0.03, maxRatio: 0.06, avgRatio: 0.04 },
          catering: { minRatio: 0.25, maxRatio: 0.40, avgRatio: 0.30 },
          livestream: { minRatio: 0.01, maxRatio: 0.03, avgRatio: 0.02 },
          photography: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          mc: { minRatio: 0.02, maxRatio: 0.04, avgRatio: 0.03 },
          decoration: { minRatio: 0.08, maxRatio: 0.15, avgRatio: 0.10 },
          security: { minRatio: 0.01, maxRatio: 0.03, avgRatio: 0.02 },
          staff: { minRatio: 0.03, maxRatio: 0.06, avgRatio: 0.04 },
          contingency: { minRatio: 0.05, maxRatio: 0.08, avgRatio: 0.06 }
        },
        timelineTemplate: [
          { taskName: 'Trang trí hoa & backdrop', typicalDuration: 300, dependsOn: [], phase: 'setup', category: 'DECORATION', crewNeeded: 10 },
          { taskName: 'Setup sân khấu lễ', typicalDuration: 120, dependsOn: [], phase: 'setup', category: 'STAGE', crewNeeded: 6 },
          { taskName: 'Setup âm thanh & ánh sáng', typicalDuration: 90, dependsOn: ['Setup sân khấu lễ'], phase: 'setup', category: 'SOUND', crewNeeded: 4 },
          { taskName: 'Setup catering & bàn tiệc', typicalDuration: 120, dependsOn: [], phase: 'setup', category: 'CATERING', crewNeeded: 12 },
          { taskName: 'Đón khách & cocktail', typicalDuration: 45, dependsOn: [], phase: 'execution', category: 'CATERING', crewNeeded: 8 },
          { taskName: 'Lễ cưới chính thức', typicalDuration: 0, dependsOn: ['Setup âm thanh & ánh sáng', 'Trang trí hoa & backdrop', 'Đón khách & cocktail'], phase: 'execution', category: 'MC', crewNeeded: 3 }
        ],
        riskFactors: [
          { condition: 'no_catering_inhouse && catering_setup > venue_access', severity: 'HIGH', description: 'Venue không có bếp nội bộ, cần thêm thời gian setup catering ngoài' },
          { condition: 'parkingSpots < guests * 0.3', severity: 'MEDIUM', description: 'Đám cưới cần nhiều chỗ đỗ xe hơn (gia đình di chuyển bằng ô tô)' }
        ]
      },
      {
        eventType: 'CONFERENCE', description: 'Hội nghị / Hội thảo chuyên đề',
        guestRange: { min: 200, max: 5000 },
        budgetBreakdown: {
          venue: { minRatio: 0.25, maxRatio: 0.35, avgRatio: 0.30 },
          stage: { minRatio: 0.03, maxRatio: 0.08, avgRatio: 0.05 },
          led: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          sound: { minRatio: 0.04, maxRatio: 0.08, avgRatio: 0.06 },
          lighting: { minRatio: 0.02, maxRatio: 0.05, avgRatio: 0.03 },
          catering: { minRatio: 0.15, maxRatio: 0.25, avgRatio: 0.18 },
          livestream: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          photography: { minRatio: 0.02, maxRatio: 0.05, avgRatio: 0.03 },
          mc: { minRatio: 0.01, maxRatio: 0.03, avgRatio: 0.02 },
          decoration: { minRatio: 0.02, maxRatio: 0.05, avgRatio: 0.03 },
          security: { minRatio: 0.02, maxRatio: 0.04, avgRatio: 0.03 },
          staff: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          contingency: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.06 }
        },
        timelineTemplate: [
          { taskName: 'Setup phòng hội nghị & booth', typicalDuration: 240, dependsOn: [], phase: 'setup', category: 'DECORATION', crewNeeded: 8 },
          { taskName: 'Setup AV & translation', typicalDuration: 120, dependsOn: [], phase: 'setup', category: 'SOUND', crewNeeded: 4 },
          { taskName: 'Setup livestream multi-platform', typicalDuration: 90, dependsOn: ['Setup AV & translation'], phase: 'setup', category: 'LIVESTREAM', crewNeeded: 4 },
          { taskName: 'Registration & networking', typicalDuration: 60, dependsOn: [], phase: 'execution', category: 'SECURITY', crewNeeded: 6 },
          { taskName: 'Khai mạc', typicalDuration: 0, dependsOn: ['Setup AV & translation', 'Registration & networking'], phase: 'execution', category: 'MC', crewNeeded: 2 }
        ],
        riskFactors: [
          { condition: 'no_wifi || wifi_bandwidth < guests * 2', severity: 'HIGH', description: 'Hội nghị yêu cầu WiFi băng thông lớn cho attendees + livestream' },
          { condition: 'no_translation_booth', severity: 'MEDIUM', description: 'Hội nghị quốc tế cần booth phiên dịch cabin' }
        ]
      },
      {
        eventType: 'GALA_DINNER', description: 'Dạ tiệc / Gala trao giải',
        guestRange: { min: 200, max: 2000 },
        budgetBreakdown: {
          venue: { minRatio: 0.22, maxRatio: 0.32, avgRatio: 0.27 },
          stage: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          led: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          sound: { minRatio: 0.04, maxRatio: 0.08, avgRatio: 0.06 },
          lighting: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          catering: { minRatio: 0.20, maxRatio: 0.30, avgRatio: 0.25 },
          livestream: { minRatio: 0.01, maxRatio: 0.03, avgRatio: 0.02 },
          photography: { minRatio: 0.03, maxRatio: 0.06, avgRatio: 0.04 },
          mc: { minRatio: 0.02, maxRatio: 0.04, avgRatio: 0.03 },
          decoration: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          security: { minRatio: 0.02, maxRatio: 0.04, avgRatio: 0.03 },
          staff: { minRatio: 0.04, maxRatio: 0.08, avgRatio: 0.05 },
          contingency: { minRatio: 0.05, maxRatio: 0.08, avgRatio: 0.06 }
        },
        timelineTemplate: [
          { taskName: 'Trang trí sảnh & bàn tiệc', typicalDuration: 300, dependsOn: [], phase: 'setup', category: 'DECORATION', crewNeeded: 12 },
          { taskName: 'Setup sân khấu & LED', typicalDuration: 180, dependsOn: [], phase: 'setup', category: 'STAGE', crewNeeded: 8 },
          { taskName: 'Setup âm thanh & ánh sáng', typicalDuration: 120, dependsOn: ['Setup sân khấu & LED'], phase: 'setup', category: 'SOUND', crewNeeded: 4 },
          { taskName: 'Setup bếp & catering', typicalDuration: 180, dependsOn: [], phase: 'setup', category: 'CATERING', crewNeeded: 20 },
          { taskName: 'Tổng duyệt', typicalDuration: 60, dependsOn: ['Setup âm thanh & ánh sáng', 'Setup bếp & catering'], phase: 'setup', category: 'STAGE', crewNeeded: 15 },
          { taskName: 'Cocktail & red carpet', typicalDuration: 60, dependsOn: [], phase: 'execution', category: 'CATERING', crewNeeded: 10 },
          { taskName: 'Khai mạc gala', typicalDuration: 0, dependsOn: ['Tổng duyệt', 'Cocktail & red carpet'], phase: 'execution', category: 'MC', crewNeeded: 3 }
        ],
        riskFactors: [
          { condition: 'no_vip_lounge', severity: 'MEDIUM', description: 'Gala cần phòng VIP riêng cho khách đặc biệt' },
          { condition: 'ceilingHeight < 6', severity: 'HIGH', description: 'Trần thấp ảnh hưởng trải nghiệm ánh sáng sân khấu gala' }
        ]
      },
      {
        eventType: 'EXHIBITION', description: 'Triển lãm / Expo thương mại',
        guestRange: { min: 1000, max: 20000 },
        budgetBreakdown: {
          venue: { minRatio: 0.25, maxRatio: 0.40, avgRatio: 0.32 },
          stage: { minRatio: 0.03, maxRatio: 0.08, avgRatio: 0.05 },
          led: { minRatio: 0.03, maxRatio: 0.08, avgRatio: 0.05 },
          sound: { minRatio: 0.02, maxRatio: 0.05, avgRatio: 0.03 },
          lighting: { minRatio: 0.03, maxRatio: 0.06, avgRatio: 0.04 },
          catering: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          livestream: { minRatio: 0.02, maxRatio: 0.05, avgRatio: 0.03 },
          photography: { minRatio: 0.02, maxRatio: 0.04, avgRatio: 0.03 },
          mc: { minRatio: 0.01, maxRatio: 0.02, avgRatio: 0.01 },
          decoration: { minRatio: 0.15, maxRatio: 0.25, avgRatio: 0.20 },
          security: { minRatio: 0.05, maxRatio: 0.08, avgRatio: 0.06 },
          staff: { minRatio: 0.05, maxRatio: 0.10, avgRatio: 0.07 },
          contingency: { minRatio: 0.05, maxRatio: 0.08, avgRatio: 0.06 }
        },
        timelineTemplate: [
          { taskName: 'Xây dựng booth & gian hàng', typicalDuration: 480, dependsOn: [], phase: 'setup', category: 'DECORATION', crewNeeded: 20 },
          { taskName: 'Setup hệ thống PA khu vực', typicalDuration: 120, dependsOn: [], phase: 'setup', category: 'SOUND', crewNeeded: 4 },
          { taskName: 'Setup sân khấu chính', typicalDuration: 180, dependsOn: [], phase: 'setup', category: 'STAGE', crewNeeded: 8 },
          { taskName: 'Kiểm tra PCCC & an toàn', typicalDuration: 60, dependsOn: ['Xây dựng booth & gian hàng'], phase: 'setup', category: 'SECURITY', crewNeeded: 4 },
          { taskName: 'Mở cửa triển lãm', typicalDuration: 0, dependsOn: ['Kiểm tra PCCC & an toàn', 'Setup sân khấu chính'], phase: 'execution', category: 'SECURITY', crewNeeded: 15 }
        ],
        riskFactors: [
          { condition: 'maxLoadWeight < 5', severity: 'HIGH', description: 'Sàn không chịu được tải trọng booth nặng' },
          { condition: 'loadingEntrances < 3', severity: 'HIGH', description: 'Triển lãm cần nhiều cửa loading cho các gian hàng' }
        ]
      }
    ]);
    console.log("✅ EventBenchmarks created.");

    console.log("\n🎉 Seed hoàn tất! Tất cả dữ liệu thực tế đã được tạo.");
    process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
