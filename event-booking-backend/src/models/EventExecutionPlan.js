const mongoose = require('mongoose');

const factorSchema = new mongoose.Schema({
  key: { 
    type: String, 
    required: true,
    enum: ['weather', 'traffic', 'salesPotential', 'scheduleConflict', 'holiday', 'dayOfWeek']
  },
  name: { type: String, required: true },
  score: { type: Number, default: null },
  weight: { type: Number, default: 0 },
  hasData: { type: Boolean, default: false },
  status: { 
    type: String, 
    enum: ['VALID', 'OUT_OF_RANGE', 'INDOOR_SKIPPED', 'ERROR', 'NO_DATA'], 
    default: 'VALID' 
  },
  statusText: { type: String, default: '' },
  details: { type: String, default: '' },
  dataSource: { type: String, required: true },
  includedInScore: { type: Boolean, default: true }
}, { _id: false });

const planFeasibilitySchema = new mongoose.Schema({
  overallScore: { type: Number, required: true },
  feasibilityLevel: { type: String, enum: ['HIGH', 'MEDIUM', 'LOW'], default: 'HIGH' },
  availableFactorsCount: { type: Number, default: 0 },
  totalApplicableFactors: { type: Number, default: 4 },
  calculationFormula: { type: String, default: '' },
  factors: [factorSchema],
  holidayWarning: { type: String, default: '' },
  aiSummary: { type: String, default: '' },
  evaluatedAt: { type: Date, default: Date.now }
}, { _id: false });

const eventExecutionPlanSchema = new mongoose.Schema({
  planTitle: { type: String, required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  eventTitle: { type: String, required: true },
  eventType: { type: String, default: 'PUBLIC' },
  
  // Thông số kế hoạch triển khai chi tiết do nhân viên tổ chức gửi
  targetDate: { type: String, required: true },
  timeSlot: { type: String, default: '18:00 - 22:00' },
  locationName: { type: String, required: true },
  venueAddress: { type: String, default: '' },
  venueCoordinates: {
    latitude: { type: Number, default: 10.7769 },
    longitude: { type: Number, default: 106.7009 }
  },
  spaceType: { type: String, enum: ['INDOOR', 'OUTDOOR'], default: 'OUTDOOR' },
  expectedGuests: { type: Number, default: 1000 },
  expectedTicketPrice: { type: Number, default: 0 },
  targetSalesRate: { type: Number, default: 80 },
  trafficArrangement: { type: String, default: '' },
  estimatedBudget: { type: Number, default: 0 },
  personnelCount: { type: Number, default: 0 },
  equipmentSummary: { type: String, default: '' },
  contingencyPlan: { type: String, default: '' },

  // Thông tin người gửi & trạng thái phê duyệt
  coordinatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  coordinatorName: { type: String, default: 'Nhân viên điều phối' },
  status: { 
    type: String, 
    enum: ['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED'], 
    default: 'SUBMITTED' 
  },
  adminFeedback: { type: String, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },

  // Kết quả đánh giá tính khả thi từ Trợ Lý AI
  feasibilityCheck: planFeasibilitySchema
}, { timestamps: true });

eventExecutionPlanSchema.index({ status: 1 });
eventExecutionPlanSchema.index({ coordinatorId: 1 });
eventExecutionPlanSchema.index({ eventId: 1 });

module.exports = mongoose.model('EventExecutionPlan', eventExecutionPlanSchema);
