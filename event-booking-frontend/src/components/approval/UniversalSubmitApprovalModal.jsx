import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { Send, X, AlertTriangle, Clock, Calendar, CheckCircle, FileText, ShieldAlert, Cpu, MessageSquare, Flame, Check } from 'lucide-react';

// ══════════════════════════════════════════════════════════
// REGISTRY CẤU HÌNH CÁC LOẠI HỒ SƠ PHÊ DUYỆT (FRONTEND FALLBACK)
// Mở rộng thêm loại duyệt mới chỉ cần khai báo tại đây
// ══════════════════════════════════════════════════════════
export const APPROVAL_TYPE_REGISTRY = {
  EVENT_PLAN: {
    label: 'Kế Hoạch Sự Kiện Chi Tiết',
    badgecolor: 'var(--daylight)',
    quickNotes: [
      'Đã hoàn thiện layout sảnh và dự toán ngân sách, kính gửi Quản lý thẩm định và phê duyệt.',
      'Kế hoạch đã điều chỉnh theo nhận xét trước đó, kính chuyển Quản lý duyệt lại để triển khai.',
      'Sự kiện quy mô lớn cần chốt địa điểm sớm trong 24h để giữ chỗ, xin Quản lý ưu tiên duyệt.',
      'Đã liên hệ đối tác xác nhận KPI mục tiêu, kính gửi hồ sơ hoàn chỉnh để ký duyệt.'
    ]
  },
  QUOTATION: {
    label: 'Báo Giá Khách Hàng B2B',
    badgeColor: '#10B981',
    quickNotes: [
      'Báo giá trọn gói cho đối tác doanh nghiệp, biên lợi nhuận kỳ vọng đạt trên 28%.',
      'Khách hàng yêu cầu chốt báo giá trong ngày để làm thủ tục trình Hội đồng quản trị.',
      'Báo giá điều chỉnh theo yêu cầu bổ sung thiết bị LED và âm thanh biểu diễn.',
      'Gói báo giá đợt 2 đã tối ưu chi phí vận chuyển và nhân sự hiện trường.'
    ]
  },
  B2B_DISCOUNT: {
    label: 'Chiết Khấu Đơn Đoàn B2B',
    badgeColor: '#F59E0B',
    quickNotes: [
      'Đoàn khách B2B đặt mua số lượng trên 300 vé, xin duyệt chiết khấu 12% theo chính sách.',
      'Chiết khấu khách hàng thân thiết thường niên, đảm bảo doanh thu gộp vẫn vượt KPI.',
      'Khách đồng ý thanh toán trả trước 100%, xin áp dụng mức ưu đãi chiết khấu thanh toán sớm.'
    ]
  },
  EVENT_BUDGET: {
    label: 'Ngân Sách & Dự Toán Sự Kiện',
    badgeColor: '#64748B',
    quickNotes: [
      'Bảng tổng hợp dự toán ngân sách chi tiết từng hạng mục Sân khấu, F&B, Kỹ thuật và Lễ tân.',
      'Điều chỉnh phân bổ ngân sách dự phòng phát sinh cho công tác an ninh và PCCC.',
      'Ngân sách đã được phòng Kế toán rà soát định mức đơn giá, kính gửi Quản lý duyệt chi.'
    ]
  },
  SCHEDULE_CHANGE: {
    label: 'Thay Đổi Ngày / Lịch Mở Bán Vé',
    badgeColor: '#D97706',
    quickNotes: [
      'Đối tác đề xuất dời ngày tổ chức thêm 3 ngày để trùng dịp lễ ra mắt sản phẩm mới.',
      'Điều chỉnh thời gian mở bán sớm hơn 48h để tận dụng làn sóng truyền thông họp báo.',
      'Thay đổi khung giờ khai mạc sớm hơn 30 phút nhằm tránh giờ cao điểm kẹt xe.'
    ]
  },
  PAYROLL_TABLE: {
    label: 'Bảng Thù Lao & Chấm Công Sự Kiện',
    badgeColor: '#3B82F6',
    quickNotes: [
      'Bảng nghiệm thu chấm công và tính thù lao đội ngũ vận hành sự kiện cuối tuần.',
      'Danh sách quyết toán lương ca trực của Nhân sự hỗ trợ hiện trường và MC/Kỹ thuật.',
      'Chi thù lao bổ sung ngoài giờ (OT) do sự kiện kéo dài thêm 2 tiếng.'
    ]
  },
  SEASONAL_STAFF: {
    label: 'Hồ Sơ Nhân Sự Thời Vụ (PG/PB/Security)',
    badgeColor: '#14B8A6',
    quickNotes: [
      'Hồ sơ 25 cộng tác viên lễ tân & điều phối đã qua đào tạo sơ bộ và kiểm tra CCCD.',
      'Bổ sung đội ngũ an ninh thời vụ cho khu vực cổng soát vé FaceID giờ cao điểm.',
      'Danh sách đổi nhân sự thay thế cho ca trực sáng ngày D-Day.'
    ]
  },
  COST_OVERRUN: {
    label: 'Chi Phí Phát Sinh Vượt Dự Toán',
    badgeColor: '#EF4444',
    quickNotes: [
      'Phát sinh máy phát điện dự phòng khẩn cấp theo yêu cầu PCCC của cơ quan chức năng.',
      'Bổ sung màn hình LED P3 cánh gà theo yêu cầu đột xuất của khách hàng (khách trả phụ phí).',
      'Chi phí phát sinh gia cố sân khấu chịu lực do điều kiện thời tiết gió mạnh ngoài trời.'
    ]
  },
  OTHER: {
    label: 'Hồ Sơ Nghiệp Vụ Khác',
    badgeColor: '#9CA3AF',
    quickNotes: [
      'Kính gửi Quản lý xem xét và phê duyệt hồ sơ nghiệp vụ phát sinh.',
      'Hồ sơ cần ý kiến chỉ đạo khẩn cấp từ Quản lý vận hành.'
    ]
  }
};

/**
 * Helper lấy giờ hiện tại theo múi giờ Việt Nam định dạng YYYY-MM-DDTHH:mm
 */
const getNowVNString = () => {
  const now = new Date();
  const vnTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return vnTime.toISOString().slice(0, 16);
};

export default function UniversalSubmitApprovalModal({
  targetType = 'EVENT_PLAN',
  targetId,
  targetTitle,
  targetSummary = '',
  targetData = {},
  currentUser,
  onClose,
  onSubmitSuccess
}) {
  const typeConfig = APPROVAL_TYPE_REGISTRY[targetType] || APPROVAL_TYPE_REGISTRY.OTHER;

  // Form states
  const [urgency, setUrgency] = useState('NORMAL'); // 'NORMAL' | 'URGENT' | 'CRITICAL'
  const [deadline, setDeadline] = useState('');
  const [message, setMessage] = useState('');
  
  // Validation states
  const [checkingPrereq, setCheckingPrereq] = useState(true);
  const [prereqResult, setPrereqResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [urgencyTip, setUrgencyTip] = useState('');

  const minDeadlineStr = getNowVNString();

  // Kiểm tra điều kiện hồ sơ trước khi mở modal
  useEffect(() => {
    let isMounted = true;
    const verifyPrerequisites = async () => {
      setCheckingPrereq(true);
      setErrorMessage('');
      try {
        const res = await fetchGraphQL(`
          query CheckPrereq($type: String!, $id: String!) {
            checkApprovalPrerequisites(targetType: $type, targetId: $id) {
              eligible
              missingFields
              warningNote
              suggestedUrgency
              eventDate
            }
          }
        `, { type: targetType, id: targetId });

        if (isMounted) {
          const result = res?.checkApprovalPrerequisites;
          setPrereqResult(result);
          if (result?.suggestedUrgency && result.suggestedUrgency !== 'NORMAL') {
            setUrgency(result.suggestedUrgency);
            setUrgencyTip(result.warningNote || `Khuyến nghị nâng mức độ lên ${result.suggestedUrgency === 'CRITICAL' ? 'RẤT GẤP' : 'GẤP'} do ngày diễn ra sự kiện đang đến gần.`);
          }
        }
      } catch (err) {
        console.warn('Prerequisite check fallback:', err);
        if (isMounted) {
          setPrereqResult({ eligible: true, missingFields: [] });
        }
      } finally {
        if (isMounted) setCheckingPrereq(false);
      }
    };

    if (targetId) {
      verifyPrerequisites();
    } else {
      setCheckingPrereq(false);
    }
    return () => { isMounted = false; };
  }, [targetType, targetId]);

  // Xử lý chọn gợi ý nhanh
  const handleSelectQuickNote = (note) => {
    if (!message) {
      setMessage(note);
    } else {
      setMessage(prev => `${prev}\n• ${note}`);
    }
  };

  // Thay đổi mức độ khẩn cấp
  const handleUrgencyChange = (newUrgency) => {
    setUrgency(newUrgency);
    setErrorMessage('');
    // Nếu chọn Gấp/Rất gấp và chưa có deadline -> Tự động gợi ý mốc thời gian
    if (newUrgency === 'CRITICAL' && !deadline) {
      // Mặc định 6 tiếng sau
      const d = new Date(Date.now() + 6 * 3600 * 1000 + 7 * 3600 * 1000);
      setDeadline(d.toISOString().slice(0, 16));
    } else if (newUrgency === 'URGENT' && !deadline) {
      // Mặc định 24 tiếng sau
      const d = new Date(Date.now() + 24 * 3600 * 1000 + 7 * 3600 * 1000);
      setDeadline(d.toISOString().slice(0, 16));
    }
  };

  // Submit gửi duyệt
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // 1. Kiểm tra điều kiện hồ sơ
    if (prereqResult && !prereqResult.eligible) {
      setErrorMessage(`Hồ sơ chưa đủ điều kiện gửi duyệt: Thiếu ${prereqResult.missingFields?.join(', ')}.`);
      return;
    }

    // 2. Validate mức độ khẩn cấp & Deadline
    if (urgency === 'URGENT' || urgency === 'CRITICAL') {
      if (!deadline) {
        setErrorMessage(`Vui lòng chọn "Cần duyệt trước" (Ngày & Giờ) khi đánh dấu mức độ ${urgency === 'CRITICAL' ? 'RẤT GẤP' : 'GẤP'}!`);
        return;
      }
      const deadlineDate = new Date(deadline);
      const now = new Date();
      if (deadlineDate <= now) {
        setErrorMessage('Thời hạn cần duyệt không được ở trong quá khứ! Vui lòng chọn thời điểm sau hiện tại.');
        return;
      }
      if (!message || message.trim().length < 5) {
        setErrorMessage(`Vui lòng nhập lời nhắn giải trình cụ thể cho Quản lý khi chọn mức độ ${urgency === 'CRITICAL' ? 'RẤT GẤP' : 'GẤP'}!`);
        return;
      }
    } else if (deadline) {
      // Dù NORMAL nhưng nếu có chọn deadline thì không được ở quá khứ
      const deadlineDate = new Date(deadline);
      const now = new Date();
      if (deadlineDate <= now) {
        setErrorMessage('Thời hạn cần duyệt không được ở trong quá khứ!');
        return;
      }
    }

    setSubmitting(true);
    try {
      const input = {
        targetType,
        targetId: String(targetId),
        targetTitle,
        targetSummary,
        requesterId: currentUser?.id || currentUser?._id || '670000000000000000000001',
        requesterName: currentUser?.fullname || currentUser?.username || 'Nhân viên tổ chức',
        requesterRole: currentUser?.role || 'ORGANIZER',
        urgency,
        deadline: deadline ? new Date(deadline).toISOString() : null,
        message: message.trim()
      };

      const res = await fetchGraphQL(`
        mutation SubmitApproval($input: SubmitApprovalInput!) {
          submitApprovalRequest(input: $input) {
            id
            targetTitle
            urgency
            status
            deadline
            message
          }
        }
      `, { input });

      if (res?.submitApprovalRequest) {
        if (onSubmitSuccess) {
          onSubmitSuccess(res.submitApprovalRequest);
        }
        onClose();
      } else {
        throw new Error('Không nhận được phản hồi xác nhận từ máy chủ.');
      }
    } catch (err) {
      console.error('Submit approval error:', err);
      setErrorMessage(err.message || 'Lỗi khi gửi duyệt hồ sơ. Vui lòng thử lại!');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div 
      className="modal-overlay" 
      role="dialog" 
      aria-modal="true" 
      aria-labelledby="approval-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div 
        className="modal-container placard"
        style={{
          width: '100%',
          maxWidth: 620,
          maxHeight: '92vh',
          overflowY: 'auto',
          background: 'linear-gradient(180deg, #181926 0%, #11121A 100%)',
          borderRadius: 18,
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.6)',
          color: '#F3F4F6',
          fontFamily: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
          padding: 0
        }}
      >
        {/* ── HEADER ── */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(255, 255, 255, 0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: 'var(--raised)',
              border: '1px solid rgba(2, 132, 199, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--spotlight)'
            }}>
              <Send size={20} />
            </div>
            <div>
              <h2 id="approval-modal-title" style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600, color: '#FFFFFF', letterSpacing: '-0.02em' }}>
                Gửi Hồ Sơ Phê Duyệt Cho Quản Lý
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Hệ thống phê duyệt thống nhất (Universal Approval Hub) • Lumina EMS
              </p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            aria-label="Đóng hộp thoại"
            className="btn-icon"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: 'none',
              borderRadius: 10,
              width: 36,
              height: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#9CA3AF',
              cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* ── NỘI DUNG FORM ── */}
        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
          
          {/* CẢNH BÁO NẾU THIẾU ĐIỀU KIỆN TIÊN QUYẾT */}
          {checkingPrereq ? (
            <div style={{ padding: 16, background: 'rgba(255,255,255,0.04)', borderRadius: 12, textAlign: 'center', marginBottom: 20, color: '#9CA3AF' }}>
              <Clock size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} /> Đang kiểm tra tính đầy đủ của hồ sơ...
            </div>
          ) : prereqResult && !prereqResult.eligible ? (
            <div style={{
              padding: '16px 18px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              borderRadius: 12,
              marginBottom: 20
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#EF4444', fontWeight: 600, fontSize: '0.95rem' }}>
                <ShieldAlert size={20} /> Hồ sơ chưa đủ điều kiện gửi duyệt!
              </div>
              <p style={{ margin: '8px 0 0', fontSize: '0.85rem', color: '#FCA5A5', lineHeight: 1.5 }}>
                {prereqResult.warningNote || 'Vui lòng bổ sung đầy đủ các trường bắt buộc trước khi gửi cho Quản lý.'}
              </p>
              {prereqResult.missingFields?.length > 0 && (
                <ul style={{ margin: '8px 0 0', paddingLeft: 20, fontSize: '0.82rem', color: '#FCA5A5' }}>
                  {prereqResult.missingFields.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {/* GỢI Ý NÂNG MỨC GẤP DO THỜI ĐIỂM SÁT NGÀY */}
          {urgencyTip && (
            <div style={{
              padding: '12px 16px',
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              borderRadius: 12,
              marginBottom: 20,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10
            }}>
              <Flame size={18} color="#F59E0B" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.84rem', color: '#FDE68A', lineHeight: 1.45 }}>
                {urgencyTip}
              </div>
            </div>
          )}

          {/* 1. TÊN VÀ LOẠI HỒ SƠ ĐANG GỬI (HIỆN SẴN, KHÔNG SỬA ĐƯỢC) */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6, textTransform: 'none', letterSpacing: '0.05em' }}>
              1. Hồ Sơ Đang Gửi Duyệt (Chỉ Đọc)
            </label>
            <div style={{
              padding: '12px 16px',
              background: 'rgba(0, 0, 0, 0.35)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12
            }}>
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: '0.98rem', fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {targetTitle}
                </div>
                {targetSummary && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {targetSummary}
                  </div>
                )}
              </div>
              <span style={{
                padding: '4px 10px',
                borderRadius: 8,
                fontSize: '0.78rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                background: `rgba(${typeConfig.badgeColor === '#5EA3E0' ? '0,240,255' : '16,185,129'}, 0.12)`,
                border: `1px solid ${typeConfig.badgeColor}`,
                color: typeConfig.badgeColor
              }}>
                {typeConfig.label}
              </span>
            </div>
          </div>

          {/* 2. MỨC ĐỘ GẤP (BÌNH THƯỜNG / GẤP / RẤT GẤP) */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'none', letterSpacing: '0.05em' }}>
                2. Mức Độ Gấp Của Hồ Sơ <span style={{ color: '#EF4444' }}>*</span>
              </label>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {urgency === 'NORMAL' ? 'Quy trình chuẩn' : urgency === 'URGENT' ? 'Cần duyệt trong 24h' : 'Cần can thiệp khẩn cấp'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {/* NORMAL */}
              <button
                type="button"
                onClick={() => handleUrgencyChange('NORMAL')}
                style={{
                  padding: '12px 10px',
                  borderRadius: 12,
                  border: urgency === 'NORMAL' ? '2px solid #5EA3E0' : '1px solid rgba(255,255,255,0.08)',
                  background: urgency === 'NORMAL' ? 'rgba(2, 132, 199, 0.12)' : 'rgba(255,255,255,0.02)',
                  color: urgency === 'NORMAL' ? '#5EA3E0' : '#9CA3AF',
                  fontWeight: urgency === 'NORMAL' ? 800 : 600,
                  fontSize: '0.88rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                  transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
                }}
              >
                <Clock size={18} />
                <span>Bình thường</span>
                <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>Mặc định</span>
              </button>

              {/* URGENT */}
              <button
                type="button"
                onClick={() => handleUrgencyChange('URGENT')}
                style={{
                  padding: '12px 10px',
                  borderRadius: 12,
                  border: urgency === 'URGENT' ? '2px solid #F59E0B' : '1px solid rgba(255,255,255,0.08)',
                  background: urgency === 'URGENT' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255,255,255,0.02)',
                  color: urgency === 'URGENT' ? '#F59E0B' : '#9CA3AF',
                  fontWeight: urgency === 'URGENT' ? 800 : 600,
                  fontSize: '0.88rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                  transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
                }}
              >
                <AlertTriangle size={18} />
                <span>Gấp</span>
                <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>Ưu tiên cao</span>
              </button>

              {/* CRITICAL */}
              <button
                type="button"
                onClick={() => handleUrgencyChange('CRITICAL')}
                style={{
                  padding: '12px 10px',
                  borderRadius: 12,
                  border: urgency === 'CRITICAL' ? '2px solid #EF4444' : '1px solid rgba(255,255,255,0.08)',
                  background: urgency === 'CRITICAL' ? 'rgba(239, 68, 68, 0.18)' : 'rgba(255,255,255,0.02)',
                  color: urgency === 'CRITICAL' ? '#EF4444' : '#9CA3AF',
                  fontWeight: urgency === 'CRITICAL' ? 800 : 600,
                  fontSize: '0.88rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                  transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
                }}
              >
                <Flame size={18} />
                <span>Rất gấp</span>
                <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>Hạn &lt; 24h</span>
              </button>
            </div>
          </div>

          {/* 3. CẦN DUYỆT TRƯỚC (NGÀY GIỜ DEADLINE) */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label htmlFor="approval-deadline-input" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'none', letterSpacing: '0.05em' }}>
                3. Cần Duyệt Trước (Hạn Chót) {urgency !== 'NORMAL' && <span style={{ color: '#EF4444' }}>* (Bắt buộc)</span>}
              </label>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Múi giờ Asia/Ho_Chi_Minh</span>
            </div>

            <div style={{ position: 'relative' }}>
              <input
                id="approval-deadline-input"
                type="datetime-local"
                min={minDeadlineStr}
                value={deadline}
                onChange={(e) => {
                  setDeadline(e.target.value);
                  setErrorMessage('');
                }}
                required={urgency === 'URGENT' || urgency === 'CRITICAL'}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: 'rgba(0,0,0,0.3)',
                  border: (urgency !== 'NORMAL' && !deadline) ? '1px solid #F59E0B' : '1px solid rgba(255,255,255,0.14)',
                  borderRadius: 12,
                  color: '#FFFFFF',
                  fontSize: '0.92rem',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>
              * Hệ thống tự động chặn thời gian trong quá khứ. Hồ sơ quá hạn sẽ được gắn cờ báo động đỏ trên hàng đợi Quản lý.
            </div>
          </div>

          {/* 4. LỜI NHẮN CHO QUẢN LÝ & GỢI Ý NHANH */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label htmlFor="approval-message-input" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'none', letterSpacing: '0.05em' }}>
                4. Lời Nhắn Cho Quản Lý {urgency !== 'NORMAL' && <span style={{ color: '#EF4444' }}>* (Bắt buộc khi Gấp)</span>}
              </label>
              <span style={{ fontSize: '0.76rem', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Cpu size={13} /> Gợi ý nhanh bên dưới
              </span>
            </div>

            <textarea
              id="approval-message-input"
              rows={3}
              placeholder={urgency !== 'NORMAL' ? 'Nêu rõ lý do cần duyệt gấp và tác động nếu bị chậm trễ...' : 'Nhập ghi chú hoặc yêu cầu lưu ý cho Quản lý...'}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setErrorMessage('');
              }}
              required={urgency === 'URGENT' || urgency === 'CRITICAL'}
              style={{
                width: '100%',
                padding: '12px 16px',
                background: 'rgba(0,0,0,0.3)',
                border: (urgency !== 'NORMAL' && !message) ? '1px solid #F59E0B' : '1px solid rgba(255,255,255,0.14)',
                borderRadius: 12,
                color: '#FFFFFF',
                fontSize: '0.88rem',
                lineHeight: 1.5,
                outline: 'none',
                resize: 'vertical',
                boxSizing: 'border-box'
              }}
            />

            {/* DANH SÁCH GỢI Ý NHANH THEO CẤU HÌNH LOẠI HỒ SƠ */}
            {typeConfig.quickNotes && typeConfig.quickNotes.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                  Bấm để chèn nhanh lý do chuẩn hóa:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {typeConfig.quickNotes.map((note, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectQuickNote(note)}
                      style={{
                        padding: '5px 10px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: 8,
                        color: '#D1D5DB',
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--spotlight)'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)'; e.currentTarget.style.color = '#D1D5DB'; }}
                    >
                      + {note}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* HIỂN THỊ LỖI NẾU CÓ */}
          {errorMessage && (
            <div style={{
              padding: '10px 14px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: 10,
              color: '#F87171',
              fontSize: '0.82rem',
              marginBottom: 18,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}>
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 5. NÚT "GỬI DUYỆT" VÀ "HỦY" */}
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 12,
            paddingTop: 16,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <button
              type="button"
              className="btn outline"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: '10px 20px',
                borderRadius: 10,
                fontSize: '0.88rem',
                fontWeight: 600
              }}
            >
              Hủy bỏ (Giữ nguyên)
            </button>
            <button
              type="submit"
              className="btn"
              disabled={submitting || (prereqResult && !prereqResult.eligible)}
              style={{
                padding: '10px 24px',
                borderRadius: 10,
                fontSize: '0.88rem',
                fontWeight: 600,
                background: (prereqResult && !prereqResult.eligible) ? 'rgba(255,255,255,0.1)' : urgency === 'CRITICAL' ? '#DC2626' : urgency === 'URGENT' ? '#D97706' : '#2563EB',
                color: (urgency === 'CRITICAL' || urgency === 'NORMAL') ? '#000' : '#000',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                cursor: (submitting || (prereqResult && !prereqResult.eligible)) ? 'not-allowed' : 'pointer',
                boxShadow: urgency === 'CRITICAL' ? '0 0 15px rgba(239, 68, 68, 0.4)' : urgency === 'URGENT' ? '0 0 15px rgba(245, 158, 11, 0.3)' : '0 0 15px rgba(2, 132, 199, 0.3)'
              }}
            >
              {submitting ? (
                <>Đang gửi duyệt...</>
              ) : (
                <>
                  <Send size={16} /> Gửi Phê Duyệt Cho Quản Lý
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
