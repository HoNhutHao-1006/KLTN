import React, { useState } from 'react';
import { 
  X, CheckCircle2, AlertTriangle, ShieldCheck, FileText, 
  MapPin, Calendar, DollarSign, Layers, Users, Clock, Send, 
  ChevronRight, Sparkles, Check, MessageSquare, AlertCircle
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';

export default function PartnerPlanReviewModal({ plan, currentUser, onClose, onApproved, onRevisionRequested }) {
  const [activeTab, setActiveTab] = useState('layout'); // 'layout' | 'budget' | 'risks' | 'timeline'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRevisionInput, setShowRevisionInput] = useState(false);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!plan) return null;

  // Giải mã dữ liệu mở rộng từ visibleToClientJson
  let visibleData = {};
  try {
    if (plan.visibleToClientJson) {
      visibleData = typeof plan.visibleToClientJson === 'string' 
        ? JSON.parse(plan.visibleToClientJson) 
        : plan.visibleToClientJson;
    }
  } catch (e) {
    console.warn('Lỗi parse visibleToClientJson:', e);
  }

  const bleacher = visibleData.bleacherTemplate || null;
  const risks = visibleData.risks || [];
  const ticketSaleDate = visibleData.ticketSaleDate || '';
  const customStageFileName = visibleData.customStageFileName || '';
  const budgetItems = plan.items || [];
  const timelineMilestones = plan.timeline || [];
  const totalBudget = plan.totalBudget || 0;

  // Xử lý phê duyệt kế hoạch
  const handleApprove = async () => {
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const res = await fetchGraphQL(`mutation ApprovePlan($planId: ID!, $decision: String!, $revisionNotes: String) {
        clientRespondPlan(planId: $planId, decision: $decision, revisionNotes: $revisionNotes) {
          success
          message
          contractSigned
        }
      }`, {
        planId: plan.id,
        decision: 'ACCEPTED',
        revisionNotes: ''
      });

      if (res?.clientRespondPlan?.success) {
        setSuccessMessage('✅ Phê duyệt bản kế hoạch thành công! Hợp đồng điện tử đã được ký kết và chuyển giao ban tổ chức tiến hành mở bán vé.');
        setTimeout(() => {
          if (onApproved) onApproved(res.clientRespondPlan);
          onClose();
        }, 1500);
      } else {
        setErrorMessage(res?.errors?.[0]?.message || 'Không thể phê duyệt kế hoạch. Vui lòng thử lại.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Lỗi hệ thống khi gửi phê duyệt kế hoạch.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Xử lý gửi yêu cầu chỉnh sửa
  const handleRequestRevision = async () => {
    if (!revisionNotes.trim()) {
      setErrorMessage('Vui lòng ghi rõ nội dung hoặc yêu cầu cần ban tổ chức điều chỉnh.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const res = await fetchGraphQL(`mutation RevisePlan($planId: ID!, $decision: String!, $revisionNotes: String) {
        clientRespondPlan(planId: $planId, decision: $decision, revisionNotes: $revisionNotes) {
          success
          message
        }
      }`, {
        planId: plan.id,
        decision: 'REVISION_REQUESTED',
        revisionNotes: revisionNotes.trim()
      });

      if (res?.clientRespondPlan?.success) {
        setSuccessMessage('💬 Đã gửi yêu cầu chỉnh sửa đến Ban Tổ Chức sự kiện.');
        setTimeout(() => {
          if (onRevisionRequested) onRevisionRequested(revisionNotes);
          onClose();
        }, 1500);
      } else {
        setErrorMessage(res?.errors?.[0]?.message || 'Không thể gửi yêu cầu chỉnh sửa. Vui lòng thử lại.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Lỗi khi gửi yêu cầu chỉnh sửa.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="modal-overlay" 
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(6px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
    >
      <div 
        className="modal-content" 
        onClick={e => e.stopPropagation()} 
        style={{ 
          maxWidth: 960, 
          width: '100%', 
          maxHeight: '90vh', 
          display: 'flex', 
          flexDirection: 'column', 
          background: 'var(--surface-card)', 
          borderRadius: 16, 
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)', 
          border: '1px solid var(--border-default)',
          overflow: 'hidden'
        }}
      >
        {/* HEADER */}
        <div style={{ 
          padding: '20px 24px', 
          borderBottom: '1px solid var(--border-subtle)', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          background: 'var(--surface-panel)'
        }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', borderRadius: 20, background: 'rgba(59, 130, 246, 0.14)', color: '#38BDF8', fontSize: '0.75rem', fontWeight: 800, border: '1px solid rgba(59, 130, 246, 0.35)', marginBottom: 6 }}>
              <ShieldCheck size={14} /> HỒ SƠ KẾ HOẠCH TỔ CHỨC SỰ KIỆN CHÍNH THỨC (STAGE 3)
            </div>
            <h2 style={{ margin: 0, fontSize: '1.28rem', fontWeight: 800, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
              {plan.eventTitle || plan.title || 'Hồ sơ kế hoạch sự kiện'}
            </h2>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <span>Địa điểm: <strong style={{ color: 'var(--text-headline)' }}>{plan.venueDetails?.venueName || 'Địa điểm chính thức'}</strong></span>
              <span>•</span>
              <span>Tổng ngân sách dự toán: <strong style={{ color: '#10B981' }}>{Number(totalBudget).toLocaleString('vi-VN')} ₫</strong></span>
              {ticketSaleDate && (
                <>
                  <span>•</span>
                  <span>Ngày mở bán vé: <strong style={{ color: '#38BDF8' }}>{ticketSaleDate}</strong></span>
                </>
              )}
            </div>
          </div>
          <button 
            onClick={onClose} 
            style={{ 
              background: 'var(--raised)', 
              border: '1px solid var(--border-subtle)', 
              width: 36, 
              height: 36, 
              borderRadius: '50%', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              cursor: 'pointer',
              color: 'var(--text-secondary)'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* NOTIFICATIONS */}
        {errorMessage && (
          <div style={{ padding: '10px 24px', background: 'rgba(239, 68, 68, 0.14)', borderBottom: '1px solid rgba(239, 68, 68, 0.35)', color: '#F87171', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={16} /> {errorMessage}
          </div>
        )}
        {successMessage && (
          <div style={{ padding: '10px 24px', background: 'rgba(16, 185, 129, 0.14)', borderBottom: '1px solid rgba(16, 185, 129, 0.35)', color: '#34D399', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} /> {successMessage}
          </div>
        )}

        {/* 4 TABS NAVIGATION */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-panel)', padding: '0 24px', overflowX: 'auto' }}>
          <button 
            onClick={() => setActiveTab('layout')}
            style={{
              padding: '12px 18px',
              border: 'none',
              background: 'transparent',
              fontSize: '0.88rem',
              fontWeight: 800,
              color: activeTab === 'layout' ? '#38BDF8' : 'var(--text-secondary)',
              borderBottom: activeTab === 'layout' ? '2.5px solid #38BDF8' : '2.5px solid transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <Layers size={16} /> 1. Sơ Đồ Khán Đài &amp; Sân Khấu
          </button>

          <button 
            onClick={() => setActiveTab('budget')}
            style={{
              padding: '12px 18px',
              border: 'none',
              background: 'transparent',
              fontSize: '0.88rem',
              fontWeight: 800,
              color: activeTab === 'budget' ? '#38BDF8' : 'var(--text-secondary)',
              borderBottom: activeTab === 'budget' ? '2.5px solid #38BDF8' : '2.5px solid transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <DollarSign size={16} /> 2. Phân Bổ Ngân Sách Dự Toán
          </button>

          <button 
            onClick={() => setActiveTab('risks')}
            style={{
              padding: '12px 18px',
              border: 'none',
              background: 'transparent',
              fontSize: '0.88rem',
              fontWeight: 800,
              color: activeTab === 'risks' ? '#38BDF8' : 'var(--text-secondary)',
              borderBottom: activeTab === 'risks' ? '2.5px solid #38BDF8' : '2.5px solid transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <AlertTriangle size={16} /> 3. Quản Trị Rủi Ro &amp; Phương Án B
          </button>

          <button 
            onClick={() => setActiveTab('timeline')}
            style={{
              padding: '12px 18px',
              border: 'none',
              background: 'transparent',
              fontSize: '0.88rem',
              fontWeight: 800,
              color: activeTab === 'timeline' ? '#38BDF8' : 'var(--text-secondary)',
              borderBottom: activeTab === 'timeline' ? '2.5px solid #38BDF8' : '2.5px solid transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <Clock size={16} /> 4. Lịch Trình &amp; Timeline D-Day
          </button>
        </div>

        {/* TAB CONTENTS (SCROLLABLE BODY) */}
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1, color: 'var(--text-body)', background: 'var(--surface-card)' }}>
          
          {/* TAB 1: SƠ ĐỒ KHÁN ĐÀI & SÂN KHẤU */}
          {activeTab === 'layout' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ background: 'var(--surface-panel)', padding: '16px 20px', borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
                <h4 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={18} color="#38BDF8" /> Mẫu Sơ Đồ Khán Đài Ban Tổ Chức Thiết Kế: {bleacher?.name || 'Mẫu Sân Khấu Tiêu Chuẩn'}
                </h4>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {bleacher?.desc || 'Mô hình sân khấu hoành tráng kèm các phân khu fanzone và khán đài tối ưu tầm nhìn cho khán giả.'}
                </p>
                {customStageFileName && (
                  <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#10B981', fontWeight: 600 }}>
                    📎 Tệp bản vẽ phối cảnh hiện trường: <u>{customStageFileName}</u>
                  </div>
                )}
              </div>

              {/* BẢNG CÁC PHÂN KHU VÉ & GIÁ DỰ KIẾN */}
              <div>
                <h5 style={{ margin: '0 0 10px', fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                  Các Phân Khu Sức Chứa &amp; Giá Vé Mở Bán Dự Kiến:
                </h5>
                <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ background: 'var(--table-header-bg)', borderBottom: '1px solid var(--border-default)', color: 'var(--table-header-text)', fontWeight: 800 }}>
                        <th style={{ padding: '10px 14px' }}>Tên Phân Khu Khán Đài</th>
                        <th style={{ padding: '10px 14px', textAlign: 'center' }}>Màu Nhận Diện</th>
                        <th style={{ padding: '10px 14px', textAlign: 'right' }}>Sức Chứa (Ghế/Chỗ)</th>
                        <th style={{ padding: '10px 14px', textAlign: 'right' }}>Giá Vé Dự Kiến</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(bleacher?.zones || [
                        { name: 'Khu Fanzone (Đứng VIP)', capacity: 800, color: '#EF4444', price: 1200000 },
                        { name: 'Khu VIP Seated (Ghế Ngồi)', capacity: 600, color: '#F59E0B', price: 900000 },
                        { name: 'Khán Đài A (Cánh Trái)', capacity: 800, color: '#10B981', price: 650000 },
                        { name: 'Khán Đài B (Cánh Phải)', capacity: 800, color: 'var(--daylight)', price: 650000 },
                        { name: 'Khán Đài C (Chính Diện)', capacity: 500, color: '#A855F7', price: 450000 }
                      ]).map((zone, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)', background: idx % 2 === 0 ? 'var(--table-row-even)' : 'var(--table-row-odd)' }}>
                          <td style={{ padding: '10px 14px', fontWeight: 700, color: 'var(--text-headline)' }}>{zone.name}</td>
                          <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                            <span style={{ display: 'inline-block', width: 18, height: 18, borderRadius: 4, background: zone.color, border: '1px solid var(--border-subtle)' }} />
                          </td>
                          <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: 'var(--text-body)' }}>{zone.capacity.toLocaleString('vi-VN')} chỗ</td>
                          <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 800, color: '#10B981' }}>{zone.price.toLocaleString('vi-VN')} ₫</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DỰ TOÁN NGÂN SÁCH */}
          {activeTab === 'budget' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(16, 185, 129, 0.12)', padding: '14px 18px', borderRadius: 10, border: '1px solid rgba(16, 185, 129, 0.35)' }}>
                <span style={{ fontWeight: 800, color: '#34D399', fontSize: '0.92rem' }}>
                  Tổng Chi Phí Dự Toán Ban Tổ Chức Trình Duyệt:
                </span>
                <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#10B981' }}>
                  {Number(totalBudget).toLocaleString('vi-VN')} ₫
                </span>
              </div>

              <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--table-header-bg)', borderBottom: '1px solid var(--border-default)', color: 'var(--table-header-text)', fontWeight: 800 }}>
                      <th style={{ padding: '10px 14px' }}>Hạng Mục Chi Phí Tổ Chức</th>
                      <th style={{ padding: '10px 14px', textAlign: 'right' }}>Dự Toán Kế Hoạch (VNĐ)</th>
                      <th style={{ padding: '10px 14px', textAlign: 'center' }}>Trạng Thái Cam Kết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {budgetItems.map((item, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)', background: idx % 2 === 0 ? 'var(--table-row-even)' : 'var(--table-row-odd)' }}>
                        <td style={{ padding: '10px 14px', fontWeight: 700, color: 'var(--text-headline)' }}>{item.name || item.category}</td>
                        <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 800, color: 'var(--text-body)' }}>
                          {Number(item.cost || item.planCost || 0).toLocaleString('vi-VN')} ₫
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                          <span style={{ fontSize: '0.74rem', padding: '3px 8px', borderRadius: 12, background: 'rgba(16, 185, 129, 0.14)', color: '#10B981', fontWeight: 800 }}>
                            ✓ Đã khóa dự toán
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: PHƯƠNG ÁN RỦI RO B */}
          {activeTab === 'risks' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 4 }}>
                Ban tổ chức đã thiết lập sẵn các kịch bản ứng phó kỹ thuật và dự phòng khẩn cấp nhằm đảm bảo an toàn tuyệt đối cho đêm diễn:
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 14 }}>
                {risks.map((risk, idx) => (
                  <div key={idx} style={{ background: 'var(--surface-panel)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: '14px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.9rem' }}>
                        ⚠️ {risk.title}
                      </span>
                      <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 100, background: 'rgba(239, 68, 68, 0.16)', color: '#F87171', fontWeight: 800 }}>
                        {risk.impact}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                      <strong>Dấu hiệu cảnh báo:</strong> {risk.warningSigns || 'Giám sát kỹ thuật'}
                    </div>
                    <div style={{ fontSize: '0.82rem', background: 'rgba(56, 189, 248, 0.12)', padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(56, 189, 248, 0.3)', color: '#38BDF8', fontWeight: 600 }}>
                      <strong>🛡️ Phương án B:</strong> {risk.planB}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: TIMELINE D-DAY */}
          {activeTab === 'timeline' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                Lộ trình triển khai các mốc giai đoạn sự kiện:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {timelineMilestones.map((ml, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 14, background: 'var(--surface-panel)', padding: '12px 16px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#0284C7', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.8rem', flexShrink: 0 }}>
                      {idx + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.88rem' }}>{ml.task || ml.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        Giai đoạn: <strong>{ml.phase}</strong>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.74rem', padding: '3px 8px', borderRadius: 6, background: 'rgba(56, 189, 248, 0.14)', color: '#38BDF8', fontWeight: 700 }}>
                      Hoàn thành đúng hạn
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* INPUT NHẬP YÊU CẦU CHỈNH SỬA (NẾU CHỌN REVISION) */}
          {showRevisionInput && (
            <div style={{ marginTop: 20, background: 'rgba(245, 158, 11, 0.14)', border: '1.5px solid rgba(245, 158, 11, 0.4)', borderRadius: 12, padding: 16 }}>
              <h5 style={{ margin: '0 0 8px', fontSize: '0.9rem', fontWeight: 800, color: '#FBBF24', display: 'flex', alignItems: 'center', gap: 6 }}>
                <MessageSquare size={16} /> Nhập Nội Dung Cần Ban Tổ Chức Điều Chỉnh:
              </h5>
              <textarea 
                rows={3}
                value={revisionNotes}
                onChange={e => setRevisionNotes(e.target.value)}
                placeholder="Ví dụ: Đề nghị tăng thêm 150 vé VIP tại Khán đài A và điều chỉnh ngày mở bán vé sang 10/01..."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  fontSize: '0.85rem',
                  fontFamily: 'inherit',
                  outline: 'none',
                  resize: 'vertical'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button 
                  className="btn outline"
                  onClick={() => setShowRevisionInput(false)}
                  style={{ fontSize: '0.82rem', padding: '6px 14px' }}
                >
                  Đóng lại
                </button>
                <button 
                  className="btn"
                  onClick={handleRequestRevision}
                  disabled={isSubmitting}
                  style={{ 
                    fontSize: '0.82rem', 
                    padding: '6px 14px', 
                    background: '#D97706', 
                    color: '#FFF', 
                    fontWeight: 800,
                    border: 'none'
                  }}
                >
                  {isSubmitting ? 'Đang gửi phản hồi...' : 'Gửi Yêu Cầu Chỉnh Sửa'}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* FOOTER ACTIONS */}
        <div style={{ 
          padding: '16px 24px', 
          borderTop: '1px solid var(--border-subtle)', 
          background: 'var(--surface-panel)', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          flexWrap: 'wrap', 
          gap: 12 
        }}>
          <button 
            className="btn outline" 
            onClick={onClose}
            style={{ fontSize: '0.86rem', padding: '9px 18px', color: 'var(--text-body)', borderColor: 'var(--border-default)' }}
          >
            Đóng cửa sổ
          </button>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button 
              className="btn"
              onClick={() => setShowRevisionInput(prev => !prev)}
              disabled={isSubmitting}
              style={{
                fontSize: '0.86rem',
                padding: '9px 18px',
                background: 'var(--raised)',
                color: 'var(--text-headline)',
                border: '1px solid var(--border-default)',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <MessageSquare size={16} /> 💬 Yêu Cầu Chỉnh Sửa
            </button>

            <button 
              className="btn"
              onClick={handleApprove}
              disabled={isSubmitting}
              style={{
                fontSize: '0.88rem',
                padding: '9px 22px',
                background: 'linear-gradient(135deg, #059669, #10B981)',
                color: '#FFFFFF',
                fontWeight: 800,
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                cursor: 'pointer'
              }}
            >
              {isSubmitting ? (
                <span>Đang xử lý phê duyệt...</span>
              ) : (
                <>
                  <CheckCircle2 size={18} /> ✅ Đồng Ý Phê Duyệt Kế Hoạch &amp; Ký Hợp Đồng
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
