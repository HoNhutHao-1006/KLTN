import React, { useState, useEffect } from 'react';
import { 
  Sparkles, RefreshCw, X, CheckCircle2, AlertTriangle, AlertOctagon, 
  CloudRain, Sun, Car, TrendingUp, Calendar, CalendarDays, ExternalLink,
  ShieldAlert, Info, Database, MapPin, Check, Flag, Clock
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';

export default function EventFeasibilityModal({ event, onClose, onApproved, onNavigateToRisk }) {
  const [feasibility, setFeasibility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    if (event?.id) {
      loadFeasibilityData();
    }
  }, [event?.id]);

  const loadFeasibilityData = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetFeasibility($eventId: ID!) {
          getEventFeasibilityCheck(eventId: $eventId) {
            id
            eventId
            eventTitle
            eventDate
            location
            eventType
            isOutdoor
            overallScore
            feasibilityLevel
            availableFactorsCount
            totalApplicableFactors
            calculationFormula
            holidayWarning
            riskScoreLink
            aiSummary
            evaluatedAt
            factors {
              key
              name
              score
              weight
              hasData
              status
              statusText
              details
              dataSource
              includedInScore
            }
          }
        }
      `, { eventId: event.id });

      if (res?.getEventFeasibilityCheck) {
        setFeasibility(res.getEventFeasibilityCheck);
      }
    } catch (err) {
      console.error('Lỗi tải đánh giá khả thi:', err);
    }
    setLoading(false);
  };

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      const res = await fetchGraphQL(`
        mutation RunFeasibility($eventId: ID!) {
          runEventFeasibilityCheck(eventId: $eventId) {
            id
            eventId
            eventTitle
            eventDate
            location
            eventType
            isOutdoor
            overallScore
            feasibilityLevel
            availableFactorsCount
            totalApplicableFactors
            calculationFormula
            holidayWarning
            riskScoreLink
            aiSummary
            evaluatedAt
            factors {
              key
              name
              score
              weight
              hasData
              status
              statusText
              details
              dataSource
              includedInScore
            }
          }
        }
      `, { eventId: event.id });

      if (res?.runEventFeasibilityCheck) {
        setFeasibility(res.runEventFeasibilityCheck);
      }
    } catch (err) {
      alert('❌ Lỗi cập nhật đánh giá khả thi: ' + err.message);
    }
    setRecalculating(false);
  };

  const handleApprove = async () => {
    if (approving) return;
    setApproving(true);
    try {
      await fetchGraphQL(`mutation { approveEvent(eventId: "${event.id}") { id } }`);
      if (onApproved) onApproved();
      onClose();
    } catch (err) {
      alert('❌ Lỗi duyệt sự kiện: ' + err.message);
    }
    setApproving(false);
  };

  const getFactorIcon = (key) => {
    switch (key) {
      case 'weather': return <CloudRain size={20} color="var(--daylight)" />;
      case 'traffic': return <Car size={20} color="#F59E0B" />;
      case 'salesPotential': return <TrendingUp size={20} color="#10B981" />;
      case 'scheduleConflict': return <AlertOctagon size={20} color="#EF4444" />;
      case 'holiday': return <CalendarDays size={20} color="#C084FC" />;
      case 'dayOfWeek': return <Calendar size={20} color="#3B82F6" />;
      default: return <Info size={20} />;
    }
  };

  const getScoreBadge = (score, includedInScore, status) => {
    if (status === 'INDOOR_SKIPPED') {
      return <span className="badge" style={{ background: 'rgba(255,255,255,0.08)', color: '#aaa' }}>Bỏ qua (Indoor)</span>;
    }
    if (status === 'OUT_OF_RANGE') {
      return <span className="badge warning" style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B' }}>Chưa đến ngưỡng 7 ngày</span>;
    }
    if (status === 'ERROR') {
      return <span className="badge error">Lỗi lấy dữ liệu</span>;
    }
    if (!includedInScore || score === null) {
      return <span className="badge info" style={{ background: 'rgba(192, 132, 252, 0.15)', color: '#C084FC' }}>Ghi chú tham chiếu</span>;
    }
    if (score >= 80) {
      return <span className="badge success" style={{ fontWeight: 800 }}>{score} / 100</span>;
    }
    if (score >= 50) {
      return <span className="badge warning" style={{ fontWeight: 800 }}>{score} / 100</span>;
    }
    return <span className="badge error" style={{ fontWeight: 800 }}>{score} / 100</span>;
  };

  if (!event) return null;

  return (
    <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10005, position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)' }}>
      <div 
        className="modal-box curtain-reveal" 
        style={{ 
          maxWidth: 920, 
          width: '95%', 
          maxHeight: '90vh', 
          overflowY: 'auto',
          background: 'var(--panel)',
          borderRadius: 18,
          border: '1px solid var(--border-default)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
          padding: 28
        }}
      >
        {/* Header Modal */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
              <Sparkles size={16} /> Lumina AI Assistant • Event Feasibility Check
            </div>
            <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 900, color: '#fff' }}>
              Đánh Giá Tính Khả Thi Kế Hoạch Sự Kiện
            </h2>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              🎪 <strong>{event.title}</strong> • Ngày: <strong>{event.date}</strong> • Địa điểm: <strong>{event.location}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button 
              className="btn outline" 
              onClick={handleRecalculate} 
              disabled={recalculating || loading}
              style={{ padding: '8px 14px', fontSize: '0.84rem' }}
              title="Chạy lại đánh giá khả thi với dữ liệu mới nhất"
            >
              <RefreshCw size={14} className={recalculating ? 'spin' : ''} /> {recalculating ? 'Đang tính toán...' : 'Cập nhật lại đánh giá'}
            </button>
            <button 
              onClick={onClose}
              style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', padding: 6 }}
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)' }}>
            <RefreshCw size={32} className="spin" style={{ margin: '0 auto 12px', display: 'block', color: 'var(--spotlight)' }} />
            Đang phân tích thời tiết thật, mật độ giao thông, lịch sử bán vé & đối thủ cạnh tranh...
          </div>
        ) : feasibility ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* ══ OVERALL FEASIBILITY BANNER ══ */}
            <div 
              style={{ 
                padding: '20px 24px', 
                borderRadius: 14, 
                background: feasibility.overallScore >= 75 
                  ? 'linear-gradient(135deg, rgba(16,185,129,0.15) 0%, rgba(2, 132, 199, 0.08) 100%)'
                  : feasibility.overallScore >= 50
                  ? 'linear-gradient(135deg, rgba(245,158,11,0.15) 0%, rgba(139,92,246,0.08) 100%)'
                  : 'linear-gradient(135deg, rgba(239,68,68,0.15) 0%, rgba(245,158,11,0.08) 100%)',
                border: `1px solid ${feasibility.overallScore >= 75 ? '#10B981' : feasibility.overallScore >= 50 ? '#F59E0B' : '#EF4444'}`,
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                flexWrap: 'wrap', 
                gap: 16 
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '2.5rem', fontWeight: 900, color: feasibility.overallScore >= 75 ? '#10B981' : feasibility.overallScore >= 50 ? '#F59E0B' : '#EF4444', lineHeight: 1 }}>
                    {feasibility.overallScore}
                  </span>
                  <span style={{ fontSize: '1.2rem', color: '#888', fontWeight: 600 }}>/ 100 điểm</span>

                  <span 
                    className="badge" 
                    style={{ 
                      background: feasibility.overallScore >= 75 ? 'rgba(16,185,129,0.2)' : '#F59E0B', 
                      color: feasibility.overallScore >= 75 ? '#10B981' : '#000', 
                      fontSize: '0.85rem', 
                      padding: '4px 12px',
                      fontWeight: 800
                    }}
                  >
                    {feasibility.overallScore >= 75 ? '🟢 KHẢ THI CAO (ĐỦ ĐIỀU KIỆN DUYỆT)' : feasibility.overallScore >= 50 ? '🟡 KHẢ THI VỪA (CẦN LƯU Ý)' : '🔴 RỦI RO CAO / KHÓ THỰC THI'}
                  </span>
                </div>

                <div style={{ fontSize: '0.84rem', color: '#ccc', marginTop: 8 }}>
                  📊 Điểm số được tính trên <strong>{feasibility.availableFactorsCount}/{feasibility.totalApplicableFactors} yếu tố có dữ liệu thật</strong> (yếu tố thiếu dữ liệu tự động loại khỏi trọng số).
                </div>
              </div>

              {/* Link sang Event Risk Score */}
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.78rem', color: '#aaa', marginBottom: 4 }}>Xung đột tài nguyên & phân bổ P2P:</div>
                <button 
                  className="badge outline" 
                  style={{ cursor: 'pointer', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: 6, borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
                  onClick={() => {
                    if (onNavigateToRisk) onNavigateToRisk();
                    else alert('Đã chuyển liên kết sang module Event Risk Score & Digital Twin.');
                  }}
                >
                  <ShieldAlert size={14} /> Xem Phân Tích Rủi Ro Vận Hành <ExternalLink size={12} />
                </button>
              </div>
            </div>

            {/* ══ AI GEMINI SUMMARY BOX ══ */}
            <div 
              style={{ 
                padding: '16px 20px', 
                borderRadius: 12, 
                background: 'rgba(139, 92, 246, 0.08)', 
                border: '1px solid rgba(139, 92, 246, 0.3)',
                boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#C084FC', fontWeight: 800, fontSize: '0.9rem', marginBottom: 8 }}>
                <Sparkles size={18} /> Nhận Xét Khả Thi Từ Trợ Lý AI (Gemini Assistant):
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#e2e8f0', lineHeight: 1.6 }}>
                {feasibility.aiSummary}
              </p>
              <div style={{ fontSize: '0.74rem', color: '#888', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Info size={12} /> Số liệu trích xuất trực tiếp từ các bộ đo dữ liệu thật, mô hình LLM không tự tạo số liệu.
              </div>
            </div>

            {/* ══ CHI TIẾT 6 YẾU TỐ ĐÁNH GIÁ ══ */}
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fff', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Database size={18} color="var(--spotlight)" /> Bảng Phân Rã Chi Tiết 6 Yếu Tố Khả Thi:
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {feasibility.factors.map((f, idx) => (
                  <div 
                    key={idx}
                    className="cue-card"
                    style={{ 
                      padding: '16px 18px', 
                      background: 'rgba(255,255,255,0.02)', 
                      borderRadius: 12,
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {getFactorIcon(f.key)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#fff' }}>
                            {f.name}
                            {f.includedInScore && (
                              <span style={{ fontSize: '0.72rem', color: '#888', marginLeft: 8, fontWeight: 500 }}>
                                (Trọng số: {Math.round(f.weight * 100)}%)
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.82rem', color: f.score >= 70 ? '#10B981' : f.score >= 50 ? '#F59E0B' : '#ccc', marginTop: 2 }}>
                            {f.statusText}
                          </div>
                        </div>
                      </div>

                      <div>
                        {getScoreBadge(f.score, f.includedInScore, f.status)}
                      </div>
                    </div>

                    {/* Chi tiết nội dung */}
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: 4, paddingLeft: 46 }}>
                      {f.details}
                    </div>

                    {/* Nhãn nguồn dữ liệu nhỏ bên dưới */}
                    <div style={{ fontSize: '0.73rem', color: '#777', paddingLeft: 46, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                      <span style={{ color: 'var(--spotlight)' }}>📌</span>
                      <span style={{ fontStyle: 'italic' }}>{f.dataSource}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ══ ACTIONS FOOTER ══ */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ fontSize: '0.82rem', color: '#888' }}>
                Đánh giá vào lúc: {new Date(feasibility.evaluatedAt).toLocaleString('vi-VN')}
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button 
                  className="btn outline" 
                  onClick={onClose}
                  style={{ padding: '10px 18px' }}
                >
                  Đóng
                </button>
                <button 
                  className="btn" 
                  onClick={handleApprove}
                  disabled={approving || event.status === 'Approved'}
                  style={{ 
                    padding: '10px 22px', 
                    fontWeight: 800, 
                    background: event.status === 'Approved' ? '#333' : 'linear-gradient(135deg, #10B981, #059669)', 
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}
                >
                  <CheckCircle2 size={16} /> {event.status === 'Approved' ? '✅ Sự Kiện Đã Được Duyệt' : (approving ? 'Đang duyệt...' : 'Phê Duyệt Sự Kiện Ngay')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
            Không tìm thấy dữ liệu đánh giá khả thi cho sự kiện này.
          </div>
        )}
      </div>
    </div>
  );
}
