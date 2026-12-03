const mongoose = require('mongoose');

const InsightThresholdConfigSchema = new mongoose.Schema({
  permitDeadlineDays: {
    type: Number,
    default: 14,
    description: 'Số ngày trước D-Day giấy phép phải được phê duyệt'
  },
  ticketPaceD7Percent: {
    type: Number,
    default: 50,
    description: 'Tỷ lệ % vé bán tối thiểu tại mốc D-7'
  },
  ticketPaceD14Percent: {
    type: Number,
    default: 30,
    description: 'Tỷ lệ % vé bán tối thiểu tại mốc D-14'
  },
  shiftMaxOvertimeHours: {
    type: Number,
    default: 4,
    description: 'Giới hạn số giờ làm thêm tối đa / ca trực hiện trường'
  },
  costOverrunTolerancePercent: {
    type: Number,
    default: 5,
    description: 'Ngưỡng dung sai chi phí thực tế vượt dự toán ban đầu (%)'
  },
  depositDeadlineDays: {
    type: Number,
    default: 3,
    description: 'Số ngày đối tác phải nộp cọc sau khi ký hợp đồng'
  },
  isDefault: {
    type: Boolean,
    default: true
  },
  updatedBy: {
    type: String,
    default: 'Hệ thống Quản trị Lumina'
  }
}, { timestamps: true });

module.exports = mongoose.model('InsightThresholdConfig', InsightThresholdConfigSchema);
