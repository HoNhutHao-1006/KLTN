const mongoose = require('mongoose');
const { connectDB } = require('./src/config/db');

// Models
const User = require('./src/models/User');
const PartnerProfile = require('./src/models/PartnerProfile');
const Location = require('./src/models/Location');
const Category = require('./src/models/Category');
const Event = require('./src/models/Event');
const Contract = require('./src/models/Contract');
const Payment = require('./src/models/Payment');
const EventBudget = require('./src/models/EventBudget');
const VendorContract = require('./src/models/VendorContract');
const Task = require('./src/models/Task');
const StaffAssignment = require('./src/models/StaffAssignment');
const Incident = require('./src/models/Incident');
const ChangeRequest = require('./src/models/ChangeRequest');
const Survey = require('./src/models/Survey');
const LessonLearned = require('./src/models/LessonLearned');
const Poll = require('./src/models/Poll');
const EventDocument = require('./src/models/EventDocument');
const EventSettlement = require('./src/models/EventSettlement');

async function seed() {
    try {
        await connectDB();
        console.log("🌱 Bắt đầu seed dữ liệu Tất Niên Minh Phát 2025...");

        // 1. Fetch existing users or create if not exists
        let sales = await User.findOne({ username: 'sales' });
        if (!sales) sales = await User.create({ username: 'sales', password: '123', role: 'SALES', fullname: 'Nguyễn Văn Thành', email: 'sales@ems.vn' });

        let employee = await User.findOne({ username: 'employee' });
        if (!employee) employee = await User.create({ username: 'employee', password: '123', role: 'EMPLOYEE', fullname: 'Phạm Văn Đức', email: 'duc.pham@ems.vn' });

        let accountant = await User.findOne({ username: 'accountant' });
        if (!accountant) accountant = await User.create({ username: 'accountant', password: '123', role: 'ACCOUNTANT', fullname: 'Trần Thị Thu Thảo', email: 'accountant@ems.vn' });

        let soundPro = await User.findOne({ username: 'supplier' });
        if (!soundPro) soundPro = await User.create({ username: 'supplier', password: '123', role: 'SUPPLIER', fullname: 'Công Ty Âm Thanh SoundPro', email: 'supplier@soundpro.vn' });

        // 2. Create new users
        const minhPhat = await User.findOneAndUpdate(
            { username: 'minhphat' },
            { username: 'minhphat', password: '123', role: 'PARTNER', fullname: 'Công ty TNHH Minh Phát', email: 'contact@minhphat.vn' },
            { upsert: true, new: true }
        );
        await PartnerProfile.findOneAndUpdate(
            { userId: minhPhat._id },
            { userId: minhPhat._id, companyName: 'Công ty TNHH Minh Phát', taxCode: '0312345678', businessType: 'Technology', contactPerson: 'Nguyễn Văn A', verificationStatus: 'APPROVED' },
            { upsert: true }
        );

        const supplierRex = await User.findOneAndUpdate({ username: 'rex_saigon' }, { username: 'rex_saigon', password: '123', role: 'SUPPLIER', fullname: 'Rex Sài Gòn', email: 'contact@rex.vn' }, { upsert: true, new: true });
        const supplierCatering = await User.findOneAndUpdate({ username: 'golden_lotus' }, { username: 'golden_lotus', password: '123', role: 'SUPPLIER', fullname: 'Nhà hàng Golden Lotus', email: 'catering@golden.vn' }, { upsert: true, new: true });
        const supplierStage = await User.findOneAndUpdate({ username: 'sankhau_viet' }, { username: 'sankhau_viet', password: '123', role: 'SUPPLIER', fullname: 'Sân khấu Việt', email: 'stage@viet.vn' }, { upsert: true, new: true });
        const supplierMc = await User.findOneAndUpdate({ username: 'mc_quocdung' }, { username: 'mc_quocdung', password: '123', role: 'SUPPLIER', fullname: 'MC Quốc Dũng', email: 'mc@quocdung.vn' }, { upsert: true, new: true });
        const supplierDecor = await User.findOneAndUpdate({ username: 'decor_dep' }, { username: 'decor_dep', password: '123', role: 'SUPPLIER', fullname: 'Decor Đẹp Event', email: 'decor@dep.vn' }, { upsert: true, new: true });

        // Category & Location
        let catParty = await Category.findOne({ name: 'Tiệc Doanh Nghiệp' });
        if (!catParty) catParty = await Category.create({ name: 'Tiệc Doanh Nghiệp' });

        let rexLoc = await Location.findOne({ name: 'Rex Sài Gòn' });
        if (!rexLoc) rexLoc = await Location.create({
            name: 'Rex Sài Gòn', address: '141 Nguyễn Huệ, Quận 1, TP.HCM', capacity: 500, dailyRate: 45000000,
            description: 'Khách sạn 5 sao Rex Sài Gòn', amenities: ['wifi', 'ac', 'parking'], rating: 4.8
        });

        // 3. Event
        const event = await Event.create({
            organizerId: minhPhat._id, customerId: minhPhat._id, categoryId: catParty._id,
            title: 'Tất Niên Minh Phát 2025',
            description: 'Tiệc Tất Niên / Year-End Party / Gala Dinner',
            date: '2025-12-28',
            status: 'Approved',
            location: 'Rex Sài Gòn',
            venueName: 'Rex Sài Gòn',
            eventType: 'PRIVATE', ticketingEnabled: false,
            salesOwner: sales._id, eventOwner: employee._id, accountingOwner: accountant._id,
            contractValue: 178000000, budgetTotal: 178000000, guestCount: 200, priority: 'HIGH',
            completionPercent: 97, riskLevel: 'LOW',
            lifecycleStatus: 'SETTLEMENT',
            lifecycleHistory: [
                { fromStatus: 'LEAD', toStatus: 'QUALIFIED', changedBy: sales._id, reason: 'Khách hàng có nhu cầu tổ chức YEP', changedAt: new Date('2025-10-01') },
                { fromStatus: 'QUALIFIED', toStatus: 'PROPOSAL', changedBy: sales._id, reason: 'Gửi báo giá', changedAt: new Date('2025-10-05') },
                { fromStatus: 'PROPOSAL', toStatus: 'CONTRACT_PENDING', changedBy: sales._id, reason: 'Chốt báo giá', changedAt: new Date('2025-10-10') },
                { fromStatus: 'CONTRACT_PENDING', toStatus: 'CONFIRMED', changedBy: sales._id, reason: 'Ký hợp đồng', changedAt: new Date('2025-10-15') },
                { fromStatus: 'CONFIRMED', toStatus: 'PLANNING', changedBy: employee._id, reason: 'Bắt đầu lập kế hoạch', changedAt: new Date('2025-10-20') },
                { fromStatus: 'PLANNING', toStatus: 'PREPARATION', changedBy: employee._id, reason: 'Chuẩn bị hậu cần', changedAt: new Date('2025-11-15') },
                { fromStatus: 'PREPARATION', toStatus: 'IN_PROGRESS', changedBy: employee._id, reason: 'Sự kiện diễn ra', changedAt: new Date('2025-12-28') },
                { fromStatus: 'IN_PROGRESS', toStatus: 'COMPLETED', changedBy: employee._id, reason: 'Kết thúc sự kiện', changedAt: new Date('2025-12-29') },
                { fromStatus: 'COMPLETED', toStatus: 'SETTLEMENT', changedBy: accountant._id, reason: 'Chuyển sang quyết toán', changedAt: new Date('2025-12-30') }
            ]
        });

        // 4. Contract
        const contract = await Contract.create({
            memberId: minhPhat._id, employeeId: sales._id, eventId: event._id,
            details: 'Hợp đồng tổ chức tiệc Tất Niên Minh Phát 2025',
            totalAmount: 178000000, vat: 10, vatAmount: 17800000,
            scope: 'Tổ chức tiệc tất niên trọn gói 200 khách tại Rex Sài Gòn',
            deliverables: ['Sân khấu', 'Buffet 200 người', 'MC chuyên nghiệp', 'Âm thanh ánh sáng', 'Photobooth', 'Backdrop logo'],
            status: 'Paid', signedDate: new Date('2025-10-15'), signedByCustomer: true, signedByCompany: true,
            paymentSchedule: [
                { installment: 1, percentage: 30, amount: 53400000, dueDate: new Date('2025-10-15'), status: 'PAID', paidDate: new Date('2025-10-16') },
                { installment: 2, percentage: 50, amount: 89000000, dueDate: new Date('2025-12-15'), status: 'PAID', paidDate: new Date('2025-12-16') },
                { installment: 3, percentage: 20, amount: 35600000, dueDate: new Date('2026-01-05'), status: 'PENDING' }
            ]
        });
        
        event.contractId = contract._id;
        await event.save();

        // 5. Payments (CASH_IN)
        await Payment.create([
            { eventId: event._id, contractId: contract._id, type: 'DEPOSIT', direction: 'CASH_IN', amount: 53400000, dueDate: new Date('2025-10-15'), paidDate: new Date('2025-10-16'), paidAmount: 53400000, status: 'PAID', payerName: 'Minh Phát', description: 'Cọc 30%' },
            { eventId: event._id, contractId: contract._id, type: 'MILESTONE_2', direction: 'CASH_IN', amount: 89000000, dueDate: new Date('2025-12-15'), paidDate: new Date('2025-12-16'), paidAmount: 89000000, status: 'PAID', payerName: 'Minh Phát', description: 'Đợt 2 50%' },
            { eventId: event._id, contractId: contract._id, type: 'FINAL_PAYMENT', direction: 'CASH_IN', amount: 35600000, dueDate: new Date('2026-01-05'), paidAmount: 0, status: 'PENDING', payerName: 'Minh Phát', description: 'Thanh toán đợt cuối 20%' }
        ]);

        // 6. EventBudget
        await EventBudget.create([
            { eventId: event._id, category: 'VENUE', estimatedAmount: 45000000, actualAmount: 45000000, status: 'SETTLED', approvedBy: employee._id },
            { eventId: event._id, category: 'CATERING', estimatedAmount: 80000000, actualAmount: 76000000, status: 'SETTLED', approvedBy: employee._id },
            { eventId: event._id, category: 'STAGE', estimatedAmount: 15000000, actualAmount: 14000000, status: 'SETTLED', approvedBy: employee._id },
            { eventId: event._id, category: 'AV', estimatedAmount: 10000000, actualAmount: 10000000, status: 'SETTLED', approvedBy: employee._id },
            { eventId: event._id, category: 'MC', estimatedAmount: 8000000, actualAmount: 8000000, status: 'SETTLED', approvedBy: employee._id },
            { eventId: event._id, category: 'DECORATION', estimatedAmount: 8000000, actualAmount: 7500000, status: 'SETTLED', approvedBy: employee._id },
            { eventId: event._id, category: 'PRINTING', estimatedAmount: 3000000, actualAmount: 2800000, status: 'SETTLED', approvedBy: employee._id },
            { eventId: event._id, category: 'STAFF', estimatedAmount: 5000000, actualAmount: 4500000, status: 'SETTLED', approvedBy: employee._id },
            { eventId: event._id, category: 'CONTINGENCY', estimatedAmount: 4000000, actualAmount: 9000000, status: 'OVERSPENT', variance: 5000000, notes: 'OVERSPENT due to canopy' }
        ]);

        // 7. VendorContracts
        const vendors = [
            { vendor: supplierRex, cat: 'VENUE', amt: 45000000, rating: 4.5 },
            { vendor: supplierCatering, cat: 'CATERING', amt: 76000000, rating: 4.8 },
            { vendor: supplierStage, cat: 'STAGE', amt: 14000000, rating: 4.2 },
            { vendor: soundPro, cat: 'AV', amt: 10000000, rating: 4.6 },
            { vendor: supplierMc, cat: 'MC', amt: 8000000, rating: 4.7 },
            { vendor: supplierDecor, cat: 'DECORATION', amt: 7500000, rating: 4.3 }
        ];

        for (const v of vendors) {
            const vc = await VendorContract.create({
                eventId: event._id, vendorId: v.vendor._id, vendorName: v.vendor.fullname, serviceCategory: v.cat,
                amount: v.amt, status: 'COMPLETED', paymentStatus: 'PAID', overallRating: v.rating,
                paymentSchedule: [{ installment: 1, percentage: 100, amount: v.amt, status: 'PAID', paidDate: new Date('2025-12-25') }]
            });
            // 8. Vendor Payments
            await Payment.create({
                eventId: event._id, contractId: contract._id, type: 'VENDOR_PAYMENT', direction: 'CASH_OUT', amount: v.amt, paidAmount: v.amt,
                dueDate: new Date('2025-12-25'), paidDate: new Date('2025-12-25'), status: 'PAID', vendorId: v.vendor._id, receiverName: v.vendor.fullname, description: 'Thanh toán NCC ' + v.vendor.fullname
            });
        }

        // 9. Tasks (Sample 15 tasks)
        const phases = ['PLANNING', 'PREPARATION', 'SETUP', 'EXECUTION', 'TEARDOWN', 'POST_EVENT'];
        for (let i=0; i<15; i++) {
            await Task.create({
                eventId: event._id, title: `Task ${i+1} for Tất Niên`, assigneeId: employee._id, creatorId: employee._id,
                status: 'DONE', phase: phases[i % phases.length], completionPercent: 100
            });
        }

        // 10. StaffAssignments
        let staffUser = await User.findOne({ username: 'collaborator' });
        if (!staffUser) staffUser = employee; // fallback
        
        const roles = ['CHECK_IN', 'CHECK_IN', 'CHECK_IN', 'CHECK_IN', 'BUFFET', 'BUFFET', 'STAGE_MANAGER', 'RUNNER', 'RUNNER'];
        for (const r of roles) {
            await StaffAssignment.create({
                eventId: event._id, employeeId: staffUser._id, employeeName: staffUser.fullname,
                role: r, status: 'COMPLETED', actualHours: 8, hourlyRate: 50000, totalPay: 400000
            });
        }

        // 11. Incidents
        await Incident.create([
            { eventId: event._id, type: 'PERSONNEL', severity: 'HIGH', title: 'MC bị kẹt xe', status: 'RESOLVED', timeShiftMinutes: 10, runsheetImpact: true },
            { eventId: event._id, type: 'WEATHER', severity: 'MEDIUM', title: 'Thời tiết mưa', status: 'RESOLVED', solution: 'Lắp canopy dự phòng', actualCost: 5000000 }
        ]);

        // 12. ChangeRequests
        await ChangeRequest.create({
            eventId: event._id, requestedBy: minhPhat._id, type: 'SCOPE', title: 'Khách thêm 1 bàn VIP + red carpet',
            description: 'Khách yêu cầu thêm bàn VIP', budgetImpact: 5000000, status: 'APPROVED'
        });

        // 13. Surveys
        for (let i=0; i<10; i++) {
            await Survey.create({
                eventId: event._id, npsScore: 8, overallRating: 4.6,
                categoryRatings: { venue: 4.5, catering: 4.8, program: 4.4, staff: 4.7, organization: 4.5 },
                status: 'COMPLETED'
            });
        }

        // 14. LessonsLearned
        const lessons = [
            { cat: 'WHAT_WENT_WELL', title: 'Check-in nhanh', desc: 'Sử dụng QR check-in hiệu quả' },
            { cat: 'WHAT_WENT_WELL', title: 'Poll hiệu quả', desc: 'Khán giả tham gia nhiệt tình' },
            { cat: 'WHAT_WENT_WRONG', title: 'MC chưa confirm sớm', desc: 'MC kẹt xe, tới sát giờ' },
            { cat: 'WHAT_TO_CHANGE', title: 'Chuẩn bị canopy cho mưa', desc: 'Mùa này hay mưa rào' },
            { cat: 'AI_INSIGHT', title: 'Chi phí Catering', desc: 'Catering 200 pax tại Rex ≈ 76-80m' }
        ];
        for (const l of lessons) {
            await LessonLearned.create({ eventId: event._id, createdBy: employee._id, category: l.cat, title: l.title, description: l.desc });
        }

        // 15. Polls
        await Poll.create({
            eventId: event._id, question: 'Đồng nghiệp yêu thích tiết mục nào nhất?',
            options: [
                { optionId: '1', text: 'Nhảy hiện đại', voteCount: 40 },
                { optionId: '2', text: 'Hát Acoustic', voteCount: 20 },
                { optionId: '3', text: 'Gameshow', voteCount: 30 },
                { optionId: '4', text: 'Trao giải', voteCount: 30 }
            ],
            totalVotes: 120, status: 'CLOSED'
        });

        // 16. EventDocuments
        const docs = ['PROPOSAL', 'CONTRACT', 'RUNSHEET', 'FINAL_REPORT', 'PNL_REPORT'];
        for (const d of docs) {
            await EventDocument.create({ eventId: event._id, category: d, title: `Tài liệu ${d}`, fileUrl: `https://fakeurl.com/${d}.pdf`, uploadedBy: employee._id });
        }

        // 17. EventSettlement
        await EventSettlement.create({
            eventId: event._id, contractRevenue: 178000000, totalPaymentsReceived: 142400000, totalVendorPayments: 161000000,
            totalStaffCosts: 4500000, otherExpenses: 11300000, totalActualCost: 176800000,
            grossProfit: 1200000, grossMargin: 0.67, status: 'IN_REVIEW', preparedBy: accountant._id
        });

        console.log("✅ Seed dữ liệu Tất Niên Minh Phát 2025 hoàn tất!");
    } catch (error) {
        console.error("❌ Lỗi seed:", error);
    } finally {
        mongoose.connection.close();
    }
}

seed();
