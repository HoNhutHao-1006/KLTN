import React, { useState } from 'react';
import { 
  Star, Award, Download, Sparkles, MessageSquare, ThumbsUp, 
  ThumbsDown, CheckCircle2, TrendingUp, Users, DollarSign, Send
} from 'lucide-react';
import { isDemoPartnerAccount, getPartnerStorageKey, getPartnerEvents } from './partnerDataService';
import { fetchGraphQL } from '../../api/axiosClient';

export default function PartnerPostEventAudit({ currentUser, onNavigate }) {
  const isDemo = isDemoPartnerAccount(currentUser);

  // Điểm đánh giá đối tác chấm
  const [ratingPunctuality, setRatingPunctuality] = useState(5);
  const [ratingQuality, setRatingQuality] = useState(5);
  const [ratingCommunication, setRatingCommunication] = useState(5);
  const [partnerFeedback, setPartnerFeedback] = useState('Đội ngũ Lumina EMS rất chuyên nghiệp, xử lý sự cố sân khấu nhanh chóng và kịch bản khớp chuẩn xác.');
  const [hasSubmittedRating, setHasSubmittedRating] = useState(false);

  if (!isDemo) {
    return (
      <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#F59E0B', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
            <Award size={16} /> Báo Cáo Nghiệm Thu & Đánh Giá Dịch Vụ
          </div>
          <h2 className="page-title" style={{ margin: 0 }}>
            Báo Cáo Tổng Kết Sau Sự Kiện & Audit Chất Lượng
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Tổng kết các chỉ số KPI thực tế so với báo giá, nghiệm thu dịch vụ và chấm điểm phục vụ của Lumina EMS.
          </p>
        </div>

        <div 
          className="panel" 
          style={{ 
            padding: '54px 28px', 
            textAlign: 'center', 
            borderRadius: 16, 
            border: '1px dashed var(--border-subtle)',
            background: 'var(--surface-panel)'
          }}
        >
          <div style={{ width: 68, height: 68, borderRadius: '50%', background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Award size={32} color="#F59E0B" />
          </div>
          <h3 style={{ color: 'var(--text-headline)', fontSize: '1.25rem', fontWeight: 800, marginBottom: 8 }}>
            Tài Khoản Chưa Có Báo Cáo Nghiệm Thu Nào
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: 540, margin: '0 auto 24px', lineHeight: 1.6 }}>
            Chào <strong>{currentUser?.fullname || currentUser?.username}</strong>, sau khi sự kiện đầu tiên của bạn kết thúc, hệ thống AI Lumina EMS sẽ tự động tổng hợp báo cáo nghiệm thu (KPI, chi phí thực tế so với dự toán, khảo sát ý kiến khán giả và biểu mẫu đánh giá nhà cung cấp) tại đây.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button 
              className="btn" 
              style={{ background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, padding: '12px 24px' }}
              onClick={() => onNavigate && onNavigate('ai-create-request')}
            >
              <Sparkles size={16} style={{ marginRight: 6 }} /> + Tạo Yêu Cầu RFP Sự Kiện Mới
            </button>
            <button 
              className="btn outline" 
              style={{ padding: '12px 20px' }}
              onClick={() => onNavigate && onNavigate('ai-chat')}
            >
              Hỏi Trợ Lý AI 24/7
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Thống kê nghiệm thu sự kiện
  const postEventReport = {
    eventName: 'SpaceSpeakers Live Concert 2026',
    date: '10/08/2026',
    attendeesActual: 1468,
    attendeesPlanned: 1500,
    attendanceRate: 97.8,
    finalRevenue: 1850000000,
    initialQuote: 1800000000,
    actualCost: 1785000000, // Tiết kiệm so với báo giá
    costVariance: -15000000, // Tiết kiệm 15tr
    satisfactionScore: 4.85,
    surveyCount: 420
  };

  // AI tóm tắt các phản hồi tiếng Việt
  const aiSentimentAnalysis = {
    summary: 'AI đã tổng hợp từ 420 câu trả lời khảo sát của khán giả và đánh giá của đối tác:',
    praises: [
      'Visual hiệu ứng màn hình LED và hệ thống âm thanh Line Array siêu đỉnh, không bị méo tiếng dù ở khán đài xa.',
      'Soát vé QR Code và nhận diện khuôn mặt cực kỳ nhanh chóng, không có cảnh chen lấn cổng vào.',
      'Đội ngũ lễ tân và nhân viên điều phối hiện trường niềm nở, hỗ trợ nhiệt tình.'
    ],
    complaints: [
      'Bãi đỗ xe bên ngoài sân vận động hơi xa và thiếu biển chỉ dẫn lối vào sảnh VIP.',
      'Khu vực quầy nước uống đóng gói hết nhanh trong khoảng 20:30.'
    ]
  };

  const handleSubmitReview = async () => {
    const avgRating = Math.round((ratingPunctuality + ratingQuality + ratingCommunication) / 3);
    const partnerSigner = currentUser?.fullname || currentUser?.username || 'Đại diện đối tác';

    // Tìm sự kiện đang chờ nghiệm thu
    const userEvents = getPartnerEvents(currentUser);
    const activeEvent = userEvents.find(e => e && (e.status === 'OPERATING' || e.status === 'AWAITING_ACCEPTANCE' || e.status === 'COMPLETED')) || userEvents[0];
    const eventId = activeEvent?.id;

    if (eventId && /^[a-f0-9]{24}$/i.test(String(eventId))) {
      try {
        await fetchGraphQL(`mutation M($eventId: ID!, $rating: Int, $feedback: String, $signature: String) {
          partnerSignAcceptanceCertificate(eventId: $eventId, rating: $rating, feedback: $feedback, signature: $signature) {
            id
            status
          }
        }`, {
          eventId,
          rating: avgRating,
          feedback: partnerFeedback,
          signature: partnerSigner
        });
      } catch (err) {
        console.warn('Lỗi gọi partnerSignAcceptanceCertificate:', err);
      }
    }

    setHasSubmittedRating(true);
    alert(
      `⭐ ĐÃ KÝ BIÊN BẢN NGHIỆM THU THÀNH CÔNG (BƯỚC 10)!\n\n` +
      `• Đại diện ký: ${partnerSigner}\n` +
      `• Đánh giá trung bình: ${avgRating}/5 sao\n` +
      `• Ý kiến: "${partnerFeedback}"\n\n` +
      `Trạng thái sự kiện đã chuyển sang: Chờ thanh toán số tiền còn lại (Bước 11). Vui lòng chuyển sang mục "Hợp Đồng & Thanh Toán" để thanh toán số dư đợt cuối.`
    );
  };

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#F59E0B', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
            <Award size={16} /> Báo Cáo Nghiệm Thu & Đánh Giá Dịch Vụ
          </div>
          <h2 className="page-title" style={{ margin: 0 }}>
            Báo Cáo Tổng Kết Sau Sự Kiện & Audit Chất Lượng
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Tổng kết các chỉ số KPI thực tế so với báo giá, nghiệm thu dịch vụ và chấm điểm phục vụ của Lumina EMS.
          </p>
        </div>

        <button 
          className="btn" 
          style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'linear-gradient(135deg, #F59E0B, #10B981)', color: '#000', fontWeight: 800 }}
          onClick={() => alert('Đang tạo và tải xuống file Báo Cáo Tổng Kết PDF chính thức...')}
        >
          <Download size={16} /> Xuất Báo Cáo Tổng Kết (PDF)
        </button>
      </div>

      {/* ══ BẢNG KPI TỔNG KẾT SAU SỰ KIỆN ══ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div className="panel" style={{ padding: 20, borderRadius: 12 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Người Tham Dự Thực Tế</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--text-headline)', marginTop: 4 }}>
            {postEventReport.attendeesActual.toLocaleString()} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>/ {postEventReport.attendeesPlanned}</span>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#10B981', marginTop: 4 }}>
            ✓ Tỷ lệ tham gia: {postEventReport.attendanceRate}%
          </div>
        </div>

        <div className="panel" style={{ padding: 20, borderRadius: 12 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Doanh Thu Vé Chính Thức</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--limelight)', marginTop: 4 }}>
            {postEventReport.finalRevenue.toLocaleString('vi-VN')} ₫
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            Đã thanh toán đủ 100%
          </div>
        </div>

        <div className="panel" style={{ padding: 20, borderRadius: 12 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Chi Phí Thực Tế vs Báo Giá</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#10B981', marginTop: 4 }}>
            {postEventReport.actualCost.toLocaleString('vi-VN')} ₫
          </div>
          <div style={{ fontSize: '0.8rem', color: '#10B981', marginTop: 4 }}>
            ✓ Tiết kiệm: {Math.abs(postEventReport.costVariance).toLocaleString('vi-VN')} ₫
          </div>
        </div>

        <div className="panel" style={{ padding: 20, borderRadius: 12 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Điểm Hài Lòng Khán Giả</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#F59E0B', marginTop: 4 }}>
            {postEventReport.satisfactionScore} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>/ 5.0 ⭐</span>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            Từ {postEventReport.surveyCount} phiếu khảo sát
          </div>
        </div>
      </div>

      {/* ══ AI TỔNG HỢP Ý KIẾN KHEN & CHÊ (SENTIMENT ANALYSIS) ══ */}
      <div 
        className="panel" 
        style={{ 
          padding: '22px', 
          borderRadius: 14, 
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.08), rgba(2, 132, 199, 0.04))',
          border: '1px solid rgba(139, 92, 246, 0.3)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Sparkles size={20} color="#8B5CF6" />
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: 'var(--text-headline)' }}>
            AI Phân Tích Ý Kiến Phản Hồi (Khen & Chê Thực Tế)
          </h3>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          {aiSentimentAnalysis.summary}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
          {/* Khen */}
          <div style={{ padding: 16, background: 'rgba(16, 185, 129, 0.08)', borderRadius: 10, borderLeft: '4px solid #10B981' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#059669', fontWeight: 800, fontSize: '0.85rem', marginBottom: 8 }}>
              <ThumbsUp size={16} /> ĐIỂM ĐƯỢC KHEN NHIỀU NHẤT (+94% Positive)
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', color: 'var(--text-body)', lineHeight: 1.6 }}>
              {aiSentimentAnalysis.praises.map((p, idx) => (
                <li key={idx}>{p}</li>
              ))}
            </ul>
          </div>

          {/* Chê */}
          <div style={{ padding: 16, background: 'rgba(239, 68, 68, 0.08)', borderRadius: 10, borderLeft: '4px solid #EF4444' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#DC2626', fontWeight: 800, fontSize: '0.85rem', marginBottom: 8 }}>
              <ThumbsDown size={16} /> ĐIỂM CẦN RÚT KINH NGHIỆM
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', color: 'var(--text-body)', lineHeight: 1.6 }}>
              {aiSentimentAnalysis.complaints.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ══ BIỂU MẪU ĐỐI TÁC CHẤM ĐIỂM DỊCH VỤ ══ */}
      <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
        <h3 style={{ margin: '0 0 16px', fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Star size={20} color="#F59E0B" /> Đánh Giá Trải Nghiệm Đối Tác B2B
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 18 }}>
          {/* Tiêu chí 1 */}
          <div style={{ padding: 14, background: 'var(--surface-subtle)', border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-headline)', fontWeight: 700, marginBottom: 6 }}>
              1. Đúng Tiến Độ & Lịch Trình
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3, 4, 5].map(star => (
                <span 
                  key={star} 
                  style={{ fontSize: '1.5rem', cursor: 'pointer', color: star <= ratingPunctuality ? '#F59E0B' : 'var(--border-active)' }}
                  onClick={() => setRatingPunctuality(star)}
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          {/* Tiêu chí 2 */}
          <div style={{ padding: 14, background: 'var(--surface-subtle)', border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-headline)', fontWeight: 700, marginBottom: 6 }}>
              2. Chất Lượng Kỹ Thuật & Sân Khấu
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3, 4, 5].map(star => (
                <span 
                  key={star} 
                  style={{ fontSize: '1.5rem', cursor: 'pointer', color: star <= ratingQuality ? '#F59E0B' : 'var(--border-active)' }}
                  onClick={() => setRatingQuality(star)}
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          {/* Tiêu chí 3 */}
          <div style={{ padding: 14, background: 'var(--surface-subtle)', border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-headline)', fontWeight: 700, marginBottom: 6 }}>
              3. Thái Độ Giao Tiếp & Phối Hợp
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3, 4, 5].map(star => (
                <span 
                  key={star} 
                  style={{ fontSize: '1.5rem', cursor: 'pointer', color: star <= ratingCommunication ? '#F59E0B' : 'var(--border-active)' }}
                  onClick={() => setRatingCommunication(star)}
                >
                  ★
                </span>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
            Nhận xét chi tiết của đại diện doanh nghiệp:
          </label>
          <textarea
            className="form-control"
            rows={3}
            value={partnerFeedback}
            onChange={e => setPartnerFeedback(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button 
            className="btn" 
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#10B981', color: '#fff', fontWeight: 800, padding: '10px 22px' }}
            onClick={handleSubmitReview}
            disabled={hasSubmittedRating}
          >
            {hasSubmittedRating ? <CheckCircle2 size={16} /> : <Send size={16} />}
            {hasSubmittedRating ? 'Đã Gửi Đánh Giá Thành Công' : 'Gửi Đánh Giá Nghiệm Thu'}
          </button>
        </div>
      </div>
    </div>
  );
}
