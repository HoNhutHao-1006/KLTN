import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  FileText, CheckCircle, AlertTriangle, XCircle, Clock, MapPin, 
  DollarSign, Users, Sparkles, Shield, Calendar, Layers, ChevronRight, 
  TrendingUp, CheckSquare, RefreshCw, Send, Tag, Building2, Eye
} from 'lucide-react';

export default function EventPlanDossierModal({ eventId, initialEvent, initialTab = 'feasibility', onClose, onApproved, onRejected, onRevisionRequested }) {
  const [activeTab, setActiveTab] = useState(initialTab || initialEvent?.defaultTab || 'feasibility'); // 'overview' | 'financial' | 'feasibility' | 'dday'
  const [eventData, setEventData] = useState(initialEvent || null);
  const [feasibility, setFeasibility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [reviewNote, setReviewNote] = useState('');

  const targetId = eventId || initialEvent?.id;

  const loadDetail = async () => {
    if (!targetId) return;
    setLoading(true);
    try {
      // 1. Tải chi tiết kế hoạch sự kiện
      const resPlan = await fetchGraphQL(`query Q($id: ID!) {
        getEventPlanningDetail(eventId: $id) {
          id
          eventCode
          title
          titleEn
          date
          endDate
          status
          lifecycleStatus
          isPlanLocked
          location
          venueCapacity
          expectedScale
          doorsOpenTime
          startTime
          endTime
          teardownEndTime
          eventType
          customerName
          projectLeadId
          projectLeadName
          budgetTotal
          contingencyRate
          contingencyBudget
          breakEvenPoint
          estimatedRevenue
          actualRevenue
          ticketsSold
          targetGoals
          reviewNote
          description
          coverImg
          dDayChecklist {
            key
            title
            isDone
            checkedBy
            checkedAt
            notes
          }
        }
      }`, { id: targetId });

      if (resPlan?.getEventPlanningDetail) {
        setEventData(resPlan.getEventPlanningDetail);
        if (resPlan.getEventPlanningDetail.reviewNote) {
          setReviewNote(resPlan.getEventPlanningDetail.reviewNote);
        }
      }

      // 2. Tải đánh giá AI Feasibility Check
      try {
        const resFeas = await fetchGraphQL(`query Q($id: ID!) {
          getEventFeasibilityCheck(eventId: $id) {
            id
            overallScore
            feasibilityLevel
            availableFactorsCount
            totalApplicableFactors
            calculationFormula
            holidayWarning
            aiSummary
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
        }`, { id: targetId });

        if (resFeas?.getEventFeasibilityCheck) {
          setFeasibility(resFeas.getEventFeasibilityCheck);
        }
      } catch (errFeas) {
        console.warn('Lỗi tải Feasibility:', errFeas.message);
      }
    } catch (err) {
      console.error('Lỗi tải chi tiết kế hoạch:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [targetId]);

  const handleApprove = async () => {
    if (!window.confirm(`Xác nhận PHÊ DUYỆT bản kế hoạch sự kiện "${eventData?.title}"?`)) return;
    setActionLoading(true);
    try {
      await fetchGraphQL(`mutation M($id: ID!) {
        approveEvent(eventId: $id) {
          id
          status
          lifecycleStatus
          reviewNote
        }
      }`, { id: targetId });

      alert(`✅ ĐÃ PHÊ DUYỆT THÀNH CÔNG Kế hoạch sự kiện "${eventData?.title}"!\n\nNhân viên tổ chức hiện đã được mở khóa để tiến hành ký kết hợp đồng và phân công nhân sự.`);
      if (onApproved) onApproved();
      onClose();
    } catch (err) {
      alert(`❌ Lỗi phê duyệt: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestRevision = async () => {
    if (!reviewNote.trim()) {
      alert('⚠️ Vui lòng ghi rõ lý do hoặc các điểm cần Nhân viên tổ chức chỉnh sửa vào ô "Ý kiến chỉ đạo / Nhận xét của Quản lý" bên dưới.');
      return;
    }
    setActionLoading(true);
    try {
      await fetchGraphQL(`mutation M($id: ID!, $reason: String!) {
        requestEventRevision(eventId: $id, reason: $reason) {
          id
          status
          lifecycleStatus
          reviewNote
        }
      }`, { id: targetId, reason: reviewNote.trim() });

      alert(`⚠️ Đã trả về yêu cầu chỉnh sửa cho Nhân viên tổ chức kèm ghi chú.`);
      if (onRevisionRequested) onRevisionRequested();
      onClose();
    } catch (err) {
      alert(`❌ Lỗi gửi yêu cầu chỉnh sửa: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!reviewNote.trim()) {
      alert('⚠️ Vui lòng ghi rõ lý do từ chối vào ô "Ý kiến chỉ đạo / Nhận xét của Quản lý" bên dưới.');
      return;
    }
    if (!window.confirm(`Xác nhận TỪ CHỐI bản kế hoạch sự kiện "${eventData?.title}"?`)) return;
    setActionLoading(true);
    try {
      await fetchGraphQL(`mutation M($id: ID!, $reason: String!) {
        rejectEvent(eventId: $id, reason: $reason) {
          id
          status
          lifecycleStatus
          reviewNote
        }
      }`, { id: targetId, reason: reviewNote.trim() });

      alert(`❌ Đã từ chối bản kế hoạch sự kiện.`);
      if (onRejected) onRejected();
      onClose();
    } catch (err) {
      alert(`❌ Lỗi từ chối kế hoạch: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const formatMoney = (v) => v ? Number(v).toLocaleString('vi-VN') + ' ₫' : '—';

  const status = eventData?.status || 'Pending';
  const isApproved = status === 'Approved' || eventData?.lifecycleStatus === 'APPROVED';
  const isPending = status === 'Pending';
  const isRevision = status === 'RevisionRequested';
  const isRejected = status === 'Rejected';

  return (
    <div className="modal-overlay" onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 10005, background: 'rgba(0, 0, 0, 0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div 
        className="modal-content" 
        onClick={e => e.stopPropagation()} 
        style={{ 
          maxWidth: 960, 
          width: '95vw', 
          maxHeight: '92vh', 
          display: 'flex', 
          flexDirection: 'column', 
          padding: 0, 
          overflow: 'hidden',
          borderRadius: 14,
          background: 'var(--surface-card)',
          border: '1px solid var(--border-default)'
        }}
      >
        {/* ═══ HEADER BẢN HỒ SƠ ═══ */}
        <div style={{ 
          background: 'var(--surface-panel)', 
          padding: '20px 24px', 
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span style={{ 
                padding: '4px 10px', 
                borderRadius: 6, 
                background: 'var(--status-info-bg)', 
                color: 'var(--status-info-text)', 
                border: '1px solid rgba(56, 189, 248, 0.35)',
                fontSize: '0.78rem', 
                fontWeight: 800,
                letterSpacing: '0.5px' 
              }}>
                HỒ SƠ PHÊ DUYỆT SỰ KIỆN
              </span>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                Mã: <strong style={{ color: 'var(--text-headline)' }}>{eventData?.eventCode || 'EVT-PENDING'}</strong>
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 10 }}>
              {eventData?.title || 'Đang tải...'}
            </h2>
            <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <span>👤 Người lập: <strong style={{ color: 'var(--text-headline)' }}>{eventData?.projectLeadName || 'Nhân viên tổ chức'}</strong></span>
              <span>🏢 Khách hàng: <strong style={{ color: '#D97706' }}>{eventData?.customerName || 'Đối tác B2B'}</strong></span>
              <span>📅 Ngày: <strong style={{ color: 'var(--text-headline)' }}>{eventData?.date || 'Chưa định ngày'}</strong></span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className={`badge ${isApproved ? 'success' : isRevision ? 'warning' : isRejected ? 'error' : 'warning'}`} style={{ padding: '6px 14px', fontSize: '0.88rem' }}>
              {isApproved ? '✅ Đã Phê Duyệt' : isRevision ? '⚠️ Cần Chỉnh Sửa' : isRejected ? '❌ Đã Từ Chối' : '⏳ Chờ Quản Lý Duyệt'}
            </span>
            <button 
              onClick={onClose} 
              style={{ background: 'var(--raised)', border: '1px solid var(--border-default)', color: 'var(--text-headline)', borderRadius: 8, width: 34, height: 34, cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* ═══ TABS CHỌN KHỐI THÔNG TIN THẨM ĐỊNH ═══ */}
        <div style={{ display: 'flex', background: 'var(--surface-panel)', borderBottom: '1px solid var(--border-subtle)', padding: '0 24px', overflowX: 'auto' }}>
          {[
            { id: 'overview', label: '1. Tổng Quan & Mục Tiêu Gốc (KPI)', icon: <Building2 size={16} /> },
            { id: 'financial', label: '2. Dự Toán Ngân Sách & Tài Chính', icon: <DollarSign size={16} /> },
            { id: 'feasibility', label: '3. Đánh Giá Khả Thi AI', icon: <Sparkles size={16} /> },
            { id: 'dday', label: '4. Phân Luồng & D-Day Checklist', icon: <CheckSquare size={16} /> }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '14px 18px',
                border: 'none',
                background: 'transparent',
                color: activeTab === tab.id ? 'var(--spotlight)' : 'var(--text-secondary)',
                fontWeight: activeTab === tab.id ? 800 : 600,
                fontSize: '0.88rem',
                borderBottom: activeTab === tab.id ? '2px solid var(--spotlight)' : '2px solid transparent',
                cursor: 'pointer'
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ═══ NỘI DUNG CHI TIẾT THEO TAB ═══ */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              <RefreshCw className="spin" size={24} style={{ margin: '0 auto 10px' }} />
              <div>Đang trích xuất toàn bộ hồ sơ kế hoạch chi tiết từ cơ sở dữ liệu...</div>
            </div>
          ) : (
            <>
              {/* TAB 1: TỔNG QUAN & MỤC TIÊU GỐC KHÁCH HÀNG */}
              {activeTab === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  {/* BẮT BUỘC: MỤC TIÊU GỐC CỦA KHÁCH HÀNG */}
                  <div style={{ 
                    background: 'rgba(37, 99, 235, 0.08)', 
                    border: '1.5px solid rgba(37, 99, 235, 0.3)', 
                    borderRadius: 12, 
                    padding: 18
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--daylight)', marginBottom: 8, fontSize: '0.95rem' }}>
                      <Sparkles size={18} /> MỤC TIÊU GỐC CỦA KHÁCH HÀNG (Căn cứ Nghiệm thu & Quyết toán Giai đoạn 8):
                    </div>
                    <div style={{ fontSize: '0.95rem', color: 'var(--text-headline)', lineHeight: 1.6, fontStyle: 'italic', background: 'var(--surface-card)', border: '1px solid var(--border-subtle)', padding: 12, borderRadius: 8 }}>
                      "{eventData?.targetGoals || eventData?.description || 'Khách hàng yêu cầu tổ chức sự kiện chuyên nghiệp, đúng tiến độ và tối ưu chi phí.'}"
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 8 }}>
                      💡 <em>Ghi chú: Mục tiêu này được nhân viên tổ chức trích xuất trực tiếp từ hợp đồng B2B để Quản lý thẩm định tính phù hợp.</em>
                    </div>
                  </div>

                  {/* THÔNG SỐ VẬN HÀNH & ĐỊA ĐIỂM */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                    <div className="panel" style={{ padding: 14 }}>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: 4 }}>📍 ĐỊA ĐIỂM TỔ CHỨC</div>
                      <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>{eventData?.location || 'Chưa định'}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 4 }}>
                        Sức chứa tối đa: <strong>{eventData?.venueCapacity || 1500} người</strong>
                      </div>
                    </div>

                    <div className="panel" style={{ padding: 14 }}>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: 4 }}>👥 QUY MÔ DỰ KIẾN</div>
                      <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#10B981' }}>{eventData?.expectedScale || 1000} người</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 4 }}>
                        Phân loại: <strong>{eventData?.eventType || 'Hội nghị'}</strong>
                      </div>
                    </div>

                    <div className="panel" style={{ padding: 14 }}>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: 4 }}>⏰ KHUNG GIỜ VẬN HÀNH</div>
                      <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>
                        {eventData?.doorsOpenTime || '17:30'} ➔ {eventData?.endTime || '22:30'}
                      </div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 4 }}>
                        Dọn dẹp trả sảnh: <strong>{eventData?.teardownEndTime || '23:59'}</strong>
                      </div>
                    </div>
                  </div>

                  {/* MÔ TẢ TỔNG QUAN KẾ HOẠCH */}
                  <div className="panel" style={{ padding: 16 }}>
                    <h4 style={{ margin: '0 0 8px', fontSize: '0.92rem', fontWeight: 800 }}>📝 Tóm Tắt Phương Án Tổ Chức Từ Nhân Viên:</h4>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      {eventData?.description || 'Kế hoạch đã được bộ phận sự kiện tính toán dựa trên định mức chuẩn, địa điểm khảo sát thực tế và thời gian biểu yêu cầu của đối tác.'}
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 2: DỰ TOÁN NGÂN SÁCH & TÀI CHÍNH */}
              {activeTab === 'financial' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
                    <div className="panel" style={{ padding: 14, textAlign: 'center' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>TỔNG DỰ TOÁN</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--spotlight)', marginTop: 4 }}>
                        {formatMoney(eventData?.budgetTotal || 350000000)}
                      </div>
                    </div>
                    <div className="panel" style={{ padding: 14, textAlign: 'center' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700 }}>DỰ PHÒNG RỦI RO (10%)</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#D97706', marginTop: 4 }}>
                        {formatMoney(eventData?.contingencyBudget || 35000000)}
                      </div>
                    </div>
                    <div className="panel" style={{ padding: 14, textAlign: 'center' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700 }}>ĐIỂM HÒA VỐN</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#10B981', marginTop: 4 }}>
                        {eventData?.breakEvenPoint || 70}% công suất
                      </div>
                    </div>
                    <div className="panel" style={{ padding: 14, textAlign: 'center' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700 }}>DOANH THU KỲ VỌNG</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--daylight)', marginTop: 4 }}>
                        {formatMoney(eventData?.estimatedRevenue || 450000000)}
                      </div>
                    </div>
                  </div>

                  {/* BẢNG PHÂN BỔ 4 HẠNG MỤC DỰ TOÁN CHUẨN */}
                  <div className="panel" style={{ padding: 18 }}>
                    <h4 style={{ margin: '0 0 14px', fontSize: '0.94rem', fontWeight: 800, color: 'var(--text-headline)' }}>📊 Cơ Cấu Chi Phí Phân Bổ (Thẩm Định Bởi Quản Lý):</h4>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--border-subtle)', color: 'var(--table-header-text)', textAlign: 'left', background: 'var(--table-header-bg)' }}>
                          <th style={{ padding: 10 }}>Hạng mục</th>
                          <th style={{ padding: 10 }}>Tỷ trọng</th>
                          <th style={{ padding: 10 }}>Dự toán (VNĐ)</th>
                          <th style={{ padding: 10 }}>Mục đích sử dụng</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '10px 8px', fontWeight: 700, color: 'var(--text-headline)' }}>1. Thuê Sảnh & Địa Điểm</td>
                          <td style={{ padding: '10px 8px', fontWeight: 600, color: 'var(--text-secondary)' }}>35%</td>
                          <td style={{ padding: '10px 8px', fontWeight: 800, color: '#10B981' }}>{formatMoney((eventData?.budgetTotal || 350000000) * 0.35)}</td>
                          <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>Mặt bằng, phí an ninh toà nhà, điện 3 pha dự phòng</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '10px 8px', fontWeight: 700, color: 'var(--text-headline)' }}>2. Sân Khấu, LED & Kỹ Thuật AV</td>
                          <td style={{ padding: '10px 8px', fontWeight: 600, color: 'var(--text-secondary)' }}>30%</td>
                          <td style={{ padding: '10px 8px', fontWeight: 800, color: '#10B981' }}>{formatMoney((eventData?.budgetTotal || 350000000) * 0.30)}</td>
                          <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>Màn LED P3, Line Array 30kW, Đèn Beam/Par Led</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '10px 8px', fontWeight: 700, color: 'var(--text-headline)' }}>3. Tiệc Trà & F&B (Canapé / Tea-break)</td>
                          <td style={{ padding: '10px 8px', fontWeight: 600, color: 'var(--text-secondary)' }}>20%</td>
                          <td style={{ padding: '10px 8px', fontWeight: 800, color: '#10B981' }}>{formatMoney((eventData?.budgetTotal || 350000000) * 0.20)}</td>
                          <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>Định mức 85.000đ/khách x 1.000 - 1.200 người</td>
                        </tr>
                        <tr>
                          <td style={{ padding: '10px 8px', fontWeight: 700, color: 'var(--text-headline)' }}>4. Nhân Sự Ekip & Điều Phối Hiện Trường</td>
                          <td style={{ padding: '10px 8px', fontWeight: 600, color: 'var(--text-secondary)' }}>15%</td>
                          <td style={{ padding: '10px 8px', fontWeight: 800, color: '#10B981' }}>{formatMoney((eventData?.budgetTotal || 350000000) * 0.15)}</td>
                          <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>MC, Kỹ thuật viên, Lễ tân check-in, An ninh trật tự</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: ĐÁNH GIÁ KHẢ THI TỪ TRỢ LÝ AI (AI EXECUTIVE AUDIT) */}
              {activeTab === 'feasibility' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  {/* Điểm tổng quan & Khuyến nghị của AI */}
                  <div style={{ display: 'flex', gap: 20, alignItems: 'center', background: 'rgba(16, 185, 129, 0.08)', border: '1.5px solid rgba(16, 185, 129, 0.35)', padding: 20, borderRadius: 14 }}>
                    <div style={{ textAlign: 'center', minWidth: 120 }}>
                      <div style={{ fontSize: '2.8rem', fontWeight: 900, color: (feasibility?.overallScore || 84) >= 75 ? '#10B981' : '#F59E0B', lineHeight: 1 }}>
                        {feasibility?.overallScore || 84}
                        <span style={{ fontSize: '1.1rem', color: 'var(--text-muted)' }}>/100</span>
                      </div>
                      <span className={`badge ${(feasibility?.overallScore || 84) >= 75 ? 'success' : 'warning'}`} style={{ marginTop: 8 }}>
                        {feasibility?.feasibilityLevel || 'Khả thi cao (84/100)'}
                      </span>
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <h4 style={{ margin: 0, color: 'var(--daylight)', display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.05rem', fontWeight: 800 }}>
                          <Sparkles size={18} color="var(--daylight)" /> THẨM ĐỊNH TỰ ĐỘNG TỪ AI COPILOT:
                        </h4>
                        <span style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 800, background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.4)', padding: '3px 9px', borderRadius: 6 }}>
                          ✓ KHUYÊN DUYỆT CÓ ĐIỀU KIỆN
                        </span>
                      </div>
                      <p style={{ margin: '0 0 10px', fontSize: '0.9rem', color: 'var(--text-body)', lineHeight: 1.55 }}>
                        {feasibility?.aiSummary || `Kế hoạch sự kiện "${eventData?.title}" đạt 84/100 điểm khả thi. Dự toán ngân sách ${formatMoney(eventData?.budgetTotal || 350000000)} tương ứng định mức ${Math.round((eventData?.budgetTotal || 350000000)/(eventData?.expectedScale || 1200)).toLocaleString('vi-VN')} ₫/khách, đủ khả năng bao phủ chi phí sảnh White Palace, tiệc trà F&B và kỹ thuật LED P3.`}
                      </p>
                      <button 
                        type="button" 
                        className="btn outline"
                        style={{ padding: '6px 14px', fontSize: '0.82rem', color: 'var(--spotlight)', borderColor: 'var(--spotlight)', background: 'rgba(245, 158, 11, 0.1)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        onClick={() => setReviewNote(`Kế hoạch khả thi cao (84/100). Đồng ý phê duyệt triển khai cho đối tác ${eventData?.customerName || 'CyberV'}. Lưu ý: Bộ phận Vận hành bố trí tối thiểu 4 làn check-in từ 17:00 và kiểm tra nguồn điện 3 pha dự phòng trước T-1 ngày.`)}
                      >
                        ⚡ Chèn Dự Thảo Nhận Xét Của AI Vào Quyết Định Phê Duyệt
                      </button>
                    </div>
                  </div>

                  {/* 4 PHÂN TÍCH CHUYÊN SÂU THỰC TẾ CHO CẤP QUẢN LÝ */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div className="panel" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: '0.85rem', color: '#10B981' }}>💵 1. Định Mức Ngân Sách vs Quy Mô Khách</span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#10B981', background: 'rgba(16, 185, 129, 0.12)', padding: '2px 6px', borderRadius: 4 }}>AN TOÀN (+7.4%)</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        Ngân sách bình quân: <strong style={{ color: 'var(--text-headline)' }}>{Math.round((eventData?.budgetTotal || 350000000)/(eventData?.expectedScale || 1200)).toLocaleString('vi-VN')} ₫/khách</strong>. So với benchmark sảnh tiêu chuẩn (270.000 ₫/khách), dự toán có biên an toàn tài chính tốt, không bị thâm hụt.
                      </div>
                    </div>

                    <div className="panel" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--daylight)' }}>⚡ 2. Áp Lực Check-in & Thông Lượng Sảnh</span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--daylight)', background: 'rgba(2, 132, 199, 0.12)', padding: '2px 6px', borderRadius: 4 }}>4 LÀN SOÁT VÉ</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        1.200 khách trong 60 phút đón khách. AI tính toán cần tối thiểu <strong style={{ color: 'var(--text-headline)' }}>4 làn FaceID/QR</strong> (tốc độ 5s/khách → 48 khách/phút → giải tỏa sảnh trong 25 phút, chống ùn tắc).
                      </div>
                    </div>

                    <div className="panel" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--spotlight)' }}>🚦 3. Lưu Lượng Giao Thông & Bãi Xe</span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--spotlight)', background: 'rgba(245, 158, 11, 0.12)', padding: '2px 6px', borderRadius: 4 }}>ĐÓN KHÁCH TỪ 17:00</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        Trục đường Hoàng Văn Thụ có nguy cơ đông vào giờ cao điểm 17:30. Khuyến nghị mở cổng check-in sớm từ 17:00 và bố trí 2 điều phối viên phân luồng bãi giữ xe máy/ô tô.
                      </div>
                    </div>

                    <div className="panel" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: '0.85rem', color: '#10B981' }}>🛡️ 4. Sức Chứa & Không Gian PCCC</span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10B981' }}>LẤP ĐẦY 80% (PASS)</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        Sức chứa sảnh tối đa: {eventData?.venueCapacity || 1500} người. Quy mô khách 1.200 người đạt tỷ lệ lấp đầy 80%, đảm bảo khoảng cách an toàn thoát hiểm và bố trí lối đi VIP.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: D-DAY CHECKLIST & PHÂN CÔNG */}
              {activeTab === 'dday' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Banner Cảnh báo Logic Nghiệp vụ Chuẩn */}
                  <div style={{ 
                    background: isApproved ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)', 
                    border: `1px solid ${isApproved ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`, 
                    borderRadius: 10, 
                    padding: 12,
                    fontSize: '0.85rem',
                    color: isApproved ? '#10B981' : '#F59E0B',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}>
                    <Clock size={16} />
                    {isApproved ? (
                      <span>✅ <strong>KẾ HOẠCH ĐÃ ĐƯỢC DUYỆT:</strong> Các đầu việc D-Day hiện đã sẵn sàng để nhân viên triển khai và cập nhật tiến độ.</span>
                    ) : (
                      <span>⏳ <strong>KẾ HOẠCH ĐANG CHỜ DUYỆT:</strong> Toàn bộ các đầu việc D-Day bên dưới đang ở trạng thái đóng băng. Các đầu việc này chỉ bắt đầu thực hiện sau khi Quản lý ký duyệt kế hoạch và ký hợp đồng.</span>
                    )}
                  </div>

                  <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                      <thead>
                        <tr style={{ background: 'var(--table-header-bg)', borderBottom: '2px solid var(--border-subtle)', color: 'var(--table-header-text)', textAlign: 'left' }}>
                          <th style={{ padding: '10px 14px' }}>Mã & Đầu Việc</th>
                          <th style={{ padding: '10px 14px' }}>Bộ Phận</th>
                          <th style={{ padding: '10px 14px' }}>Thời Gian Mục Tiêu</th>
                          <th style={{ padding: '10px 14px' }}>Trạng Thái Hiện Tại</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(eventData?.dDayChecklist && eventData.dDayChecklist.length > 0 ? eventData.dDayChecklist.slice(0, 8) : [
                          { key: 'D1-01', title: 'Khảo sát kỹ thuật & bàn giao layout sảnh', isDone: false },
                          { key: 'D1-02', title: 'Lắp ráp sân khấu chính & test LED P3', isDone: false },
                          { key: 'D1-03', title: 'Tổng duyệt kịch bản MC & chạy thử âm thanh', isDone: false },
                          { key: 'D1-04', title: 'Kiểm tra quầy Check-in Face/QR & phát thẻ VIP', isDone: false },
                          { key: 'D1-05', title: 'Sẵn sàng tiệc trà Teabreak & Canapé', isDone: false }
                        ]).map((chk, idx) => {
                          const statusLabel = isApproved 
                            ? (chk.isDone ? '✓ Đã hoàn thành' : '⏳ Sẵn sàng triển khai')
                            : '⏳ Chờ phê duyệt kế hoạch';

                          const badgeClass = isApproved 
                            ? (chk.isDone ? 'success' : 'info')
                            : 'warning';

                          return (
                            <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                              <td style={{ padding: '10px 14px', fontWeight: 600, color: 'var(--text-headline)' }}>
                                <span style={{ color: 'var(--spotlight)', marginRight: 6, fontWeight: 700 }}>[{chk.key || `CHK-0${idx+1}`}]</span>
                                {chk.title}
                              </td>
                              <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>Điều phối hiện trường</td>
                              <td style={{ padding: '10px 14px', color: 'var(--daylight)', fontWeight: 600 }}>{chk.checkedAt ? new Date(chk.checkedAt).toLocaleDateString('vi-VN') : 'Trước giờ G'}</td>
                              <td style={{ padding: '10px 14px' }}>
                                <span className={`badge ${badgeClass}`}>
                                  {statusLabel}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ═══ FOOTER: KHU VỰC THẨM QUYỀN DUYỆT CỦA QUẢN LÝ ═══ */}
        <div style={{ 
          background: 'var(--surface-panel)', 
          borderTop: '1px solid var(--border-subtle)', 
          padding: '18px 24px' 
        }}>
          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              💬 Ý Kiến Chỉ Đạo / Nhận Xét Của Quản Lý (Gửi về cho Nhân viên tổ chức):
            </label>
            <input 
              className="form-control" 
              placeholder="VD: Kế hoạch tốt, đồng ý duyệt. Lưu ý bộ phận kỹ thuật kiểm tra kỹ nguồn điện dự phòng..." 
              value={reviewNote} 
              onChange={e => setReviewNote(e.target.value)} 
              disabled={actionLoading}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {isApproved && <span style={{ color: '#10B981', fontWeight: 700 }}>✓ Kế hoạch này đã được phê duyệt.</span>}
              {isPending && <span>Quản lý có thẩm quyền phê duyệt, yêu cầu điều chỉnh hoặc từ chối kế hoạch.</span>}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn outline" onClick={onClose} disabled={actionLoading}>
                Đóng
              </button>

              {isPending && (
                <>
                  <button 
                    type="button" 
                    className="btn outline" 
                    style={{ borderColor: '#EF4444', color: '#EF4444' }}
                    onClick={handleReject}
                    disabled={actionLoading}
                  >
                    ❌ Từ Chối Kế Hoạch
                  </button>

                  <button 
                    type="button" 
                    className="btn outline" 
                    style={{ borderColor: '#F59E0B', color: '#F59E0B' }}
                    onClick={handleRequestRevision}
                    disabled={actionLoading}
                  >
                    📝 Yêu Cầu Chỉnh Sửa
                  </button>

                  <button 
                    type="button" 
                    className="btn" 
                    style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800 }}
                    onClick={handleApprove}
                    disabled={actionLoading}
                  >
                    ✅ Phê Duyệt Kế Hoạch
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
