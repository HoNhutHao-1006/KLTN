const mongoose = require('mongoose');

const planItemSchema = new mongoose.Schema({
  key: { type: String, required: true },
  name: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['STAGE', 'SOUND', 'LIGHTING', 'LED_SCREEN', 'ARTIST', 'MARKETING', 'SECURITY', 'LOGISTICS', 'TEARDOWN', 'OTHER'],
    default: 'STAGE' 
  },
  cost: { type: Number, default: 0 },
  contingency: { type: Number, default: 0 },
  riskDescription: { type: String, default: '' },
  mitigationPlan: { type: String, default: '' },
  subTasks: [{
    title: String,
    assignedRole: String,
    estimatedHours: Number
  }]
}, { _id: true });

const planSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  version: { type: Number, default: 1 },
  title: { type: String, default: 'Kế hoạch tổ chức sự kiện' },
  status: {
    type: String,
    enum: [
      'PLAN_DRAFT',                 // Bản nháp
      'PLAN_PENDING_MANAGER',       // Chờ Quản lý duyệt
      'PLAN_REVISION_REQUESTED',    // Cần chỉnh sửa
      'PLAN_APPROVED_INTERNAL',     // Đã duyệt nội bộ
      'PLAN_SENT_CLIENT',           // Đã gửi khách
      'CLIENT_REVISION_REQUESTED',  // Khách yêu cầu chỉnh
      'CLIENT_APPROVED'             // Khách đã duyệt
    ],
    default: 'PLAN_DRAFT'
  },
  
  // Thời gian & địa điểm cụ thể
  timeline: [{
    phase: String, // D-30, D-14, D-7, D-1, D-Day
    time: String,
    task: String,
    assignedRole: String
  }],
  venueDetails: {
    venueName: String,
    address: String,
    capacity: Number
  },

  // Hạng vé và phân phối vé
  ticketTiers: [{
    name: String,
    price: Number,
    quantity: Number
  }],

  // Cây hạng mục công việc WBS & Dự toán (Mục 6: Tổng từ các dòng con, không ép theo ngân sách khách)
  items: [planItemSchema],
  totalBudget: { type: Number, default: 0 },
  isBudgetLocked: { type: Boolean, default: false }, // Khóa khi Quản lý duyệt nội bộ

  // Mô hình bán vé & Dòng tiền
  salesModel: { type: String, enum: ['A', 'B', 'C', 'NONE'], default: 'A' },
  financialPlan: {
    expectedRevenue: { type: Number, default: 0 },
    breakEvenTickets: { type: Number, default: 0 },
    ticketRevenueHolder: String, // Khách (Model A) hoặc Lumina (Model B)
    luminaFee: { type: Number, default: 0 },
    flowDescription: String
  },

  // Bản chụp AI Feasibility tại thời điểm bấm Gửi duyệt (Mục 3 & 6)
  aiFeasibilitySnapshot: { type: mongoose.Schema.Types.Mixed },

  // Quyền xem của khách (lọc trường khách được xem)
  visibleToClient: {
    type: mongoose.Schema.Types.Mixed,
    default: () => ({ clientCanView: true })
  },

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date,
  reviewNote: String
}, { timestamps: true });

// Tự động tính totalBudget trước khi save: tổng thuần túy từ cost + contingency của các items
planSchema.pre('save', function() {
  if (Array.isArray(this.items)) {
    this.totalBudget = this.items.reduce((sum, item) => sum + (Number(item.cost) || 0) + (Number(item.contingency) || 0), 0);
  }
});

module.exports = mongoose.model('Plan', planSchema);
