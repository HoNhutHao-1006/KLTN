const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  employeeCode: { type: String, required: true, unique: true },
  department: { 
    type: String, 
    enum: ['EXECUTIVE', 'OPERATIONS', 'SALES', 'FINANCE', 'HR', 'TECH'], 
    default: 'OPERATIONS' 
  },
  position: { type: String, default: 'Nhân Viên' },
  hireDate: { type: Date, default: Date.now },
  salary: { type: Number, default: 0 },
  kpiScore: { type: Number, default: 8.5 },
  skills: [{ type: String }],
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
  status: { type: String, enum: ['ACTIVE', 'ON_LEAVE', 'RESIGNED'], default: 'ACTIVE' },
  availability: [{
    date: { type: Date },
    status: { type: String, enum: ['available', 'assigned', 'leave'] },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' }
  }],
  certifications: [{ type: String }], // e.g. 'first_aid', 'fire_safety', 'electrical'
  maxHoursPerWeek: { type: Number, default: 48 },
  skillProficiency: [{
    skill: { type: String },
    level: { type: String, enum: ['junior', 'mid', 'senior', 'expert'] }
  }],
  currentWorkload: { type: Number, default: 0 } // percentage 0-100
}, { timestamps: true });

employeeSchema.index({ department: 1 });

module.exports = mongoose.model('Employee', employeeSchema);
