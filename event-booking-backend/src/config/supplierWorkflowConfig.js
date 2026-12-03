/**
 * CẤU HÌNH NGHIỆP VỤ NHÀ CUNG CẤP & BÁO GIÁ ĐỐI TÁC (KHÔNG HARDCODE)
 */

module.exports = {
  // Hạn giữ chỗ tạm thời trên lịch NCC khi đối tác đã chọn phương án (Giờ)
  HOLD_HOURS: Number(process.env.PO_HOLD_HOURS || 48),

  // Ngưỡng phát hiện giá thay đổi bất thường (Phần trăm, vd 30%)
  PRICE_ANOMALY_THRESHOLD_PERCENT: Number(process.env.PRICE_ANOMALY_THRESHOLD_PERCENT || 30),

  // Chi phí vận hành & dự phòng rủi ro (%)
  OPERATING_COST_PERCENT: Number(process.env.OPERATING_COST_PERCENT || 10),

  // Biên lợi nhuận cho 3 phương án báo giá đối tác (%)
  MARGIN_CONFIG: {
    ECONOMY: Number(process.env.MARGIN_ECONOMY || 15),     // Gói Tiết Kiệm: 15%
    STANDARD: Number(process.env.MARGIN_STANDARD || 22),   // Gói Tiêu Chuẩn: 22%
    PREMIUM: Number(process.env.MARGIN_PREMIUM || 30)      // Gói Cao Cấp: 30%
  },

  // Hệ số trọng số xếp hạng phương án: Giá (40%), Uy tín NCC (40%), Vị trí/Khả dụng (20%)
  RANKING_WEIGHTS: {
    PRICE: 0.4,
    RELIABILITY: 0.4,
    SPEC_MATCH: 0.2
  }
};
