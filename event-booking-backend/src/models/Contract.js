const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema({
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
    proposalId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventProposal' },
    details: { type: String, required: true },
    totalAmount: { type: Number, default: 0 },
    totalPaid: { type: Number, default: 0 },
    remainingDebt: { type: Number, default: 0 },
    isFullyPaid: { type: Boolean, default: false },
    status: { type: String, enum: ['Pending', 'MemberConfirmed', 'MemberRejected', 'EmployeeConfirmed', 'Approved', 'Deposited', 'Paid', 'Completed', 'Cancelled'], default: 'Pending' },
    fileUrl: { type: String, default: '' },
    fileName: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
    vat: { type: Number, default: 0 },
    vatAmount: { type: Number, default: 0 },
    scope: String,
    deliverables: [String],
    cancellationTerms: String,
    penalties: String,
    paymentSchedule: [{
        installment: { type: Number },
        percentage: { type: Number },
        amount: { type: Number },
        paidAmount: { type: Number, default: 0 },
        description: String,
        dueDate: Date,
        status: { type: String, enum: ['PENDING', 'PENDING_CONFIRM', 'PAID', 'OVERDUE'], default: 'PENDING' },
        transferReportedByPartner: { type: Boolean, default: false },
        reportedAmount: { type: Number, default: 0 },
        reportedAt: Date,
        reportedByName: { type: String, default: '' },
        transferNote: { type: String, default: '' },
        paidDate: Date,
        receiptNo: { type: String, default: '' },
        ledgerEntryId: { type: String, default: '' },
        bankReference: { type: String, default: '' },
        transferContent: { type: String, default: '' },
        confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        confirmedByName: { type: String, default: '' },
        confirmedAt: Date
    }],
    signedDate: Date,
    signedByCustomer: Boolean,
    signedByCompany: Boolean,
    // Revenue sharing — Đối soát doanh thu vé B2B
    commissionRate: { type: Number, default: 10, min: 0, max: 100 }, // % hoa hồng nền tảng Lumina
    commissionType: { type: String, enum: ['PERCENTAGE', 'FIXED'], default: 'PERCENTAGE' }
});

module.exports = mongoose.model('Contract', contractSchema);
