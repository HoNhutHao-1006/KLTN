const mongoose = require('mongoose');

// Danh mục 5 loại hình sự kiện chuẩn Lumina EMS (Mục 1 & 3)
const EVENT_TYPES = ['MUSIC_FESTIVAL', 'CONCERT', 'LIVESHOW', 'FAN_MEETING', 'TICKETING_OTHER'];

const parsedFieldSchema = new mongoose.Schema({
  field: { type: String, required: true },         // Mã trường (ví dụ: expectedAudience, budget, date, area, venueHint...)
  label: { type: String, default: '' },            // Tên hiển thị tiếng Việt (ví dụ: Số khán giả dự kiến)
  value: { type: String, default: '' },            // Giá trị đã hiểu hoặc do người dùng sửa
  status: { 
    type: String, 
    enum: ['UNDERSTOOD', 'NEEDS_CLARIFICATION'], 
    default: 'NEEDS_CLARIFICATION' 
  },                                               // Đã hiểu / Cần hỏi
  sourceText: { type: String, default: '' },       // Đoạn gốc trích từ ghi chú
  locked: { type: Boolean, default: false }        // Cờ khóa: true thì AI không được phép ghi đè
}, { _id: false });

const eventRequestSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // Khối 1: Biểu mẫu
  type: { 
    type: String, 
    enum: EVENT_TYPES, 
    required: true,
    default: 'MUSIC_FESTIVAL'
  },
  expectedAudience: { type: Number, default: 0 },
  budget: { type: Number, default: 0 },
  date: { type: String, required: true },          // YYYY-MM-DD
  area: { type: String, default: '' },             // Khu vực ưu tiên (Quận 1, Thủ Đức, SVD...)
  venueHint: { type: String, default: '' },        // Địa điểm cụ thể (không bắt buộc)
  
  // Hạng vé và giá dự kiến
  ticketTiersHint: [{
    name: { type: String, default: '' },
    price: { type: Number, default: 0 },
    quantity: { type: Number, default: 0 }
  }],
  
  // Mô hình bán vé mong muốn (A: Tự bán, B: Lumina bán hộ, NONE: Chưa chọn)
  desiredTicketModel: { 
    type: String, 
    enum: ['A', 'B', 'NONE'], 
    default: 'NONE' 
  },
  
  // Nhu cầu kỹ thuật đánh dấu ô
  technicalNeeds: [{ 
    type: String, 
    enum: ['STAGE', 'SOUND', 'LIGHTING', 'LED_SCREEN', 'GENERATOR', 'SECURITY'] 
  }],
  
  // Thông tin liên hệ tách 4 ô riêng + mã số thuế
  contact: {
    representativeName: { type: String, default: '' },
    phone: { type: String, default: '' },
    companyName: { type: String, default: '' },
    email: { type: String, default: '' },
    taxId: { type: String, default: '' }
  },

  // Khối 2: Bảng đọc hiểu AI (parsedFields)
  parsedFields: [parsedFieldSchema],

  // Khối 3: Ghi chú văn bản tự do
  freeText: { type: String, default: '' },

  // Kết quả sơ bộ lưu kèm
  technicalEstimate: {
    totalCost: { type: Number, default: 0 },
    source: { type: String, default: 'TechPriceList' },
    updatedAt: { type: Date, default: Date.now }
  },

  breakEvenEstimate: {
    expectedRevenue: { type: Number, default: 0 },
    breakEvenTickets: { type: Number, default: 0 },
    status: { type: String, default: 'Chưa đủ dữ liệu' }
  },

  aiSummary: { type: String, default: '' },

  // Trạng thái yêu cầu: REQUESTED (Tiếp nhận), SCREENED (Đạt sàng lọc), REJECTED (Không nhận)
  status: {
    type: String,
    enum: ['REQUESTED', 'SCREENED', 'REJECTED'],
    default: 'REQUESTED'
  },

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('EventRequest', eventRequestSchema);

