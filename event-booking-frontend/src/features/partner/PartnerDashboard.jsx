import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, Clock, AlertTriangle, ArrowRight, ShieldCheck, 
  Sparkles, Calendar, TrendingUp, FileText, ChevronRight, PhoneCall,
  DollarSign, Activity, AlertCircle, Award, Eye, PlusCircle, Layers, MessageSquare, Building2
} from 'lucide-react';
import { 
  getPartnerEvents, 
  getPartnerPendingActions, 
  isDemoPartnerAccount,
  getPartnerStorageKey,
  markPartnerRealMode
} from './partnerDataService';
import { AvatarDisplay } from '../../components/layout/Topbar';
import { fetchGraphQL } from '../../api/axiosClient';
import PartnerPlanReviewModal from './PartnerPlanReviewModal';

export default function PartnerDashboard({ currentUser, onNavigate }) {
  const [activeEvents, setActiveEvents] = useState([]);
  const [pendingActions, setPendingActions] = useState([]);
  const [selectedReviewPlan, setSelectedReviewPlan] = useState(null);
  const isDemo = isDemoPartnerAccount(currentUser);

  // Hàm tải danh sách kế hoạch từ backend & local
  const loadClientPlans = async (currentActions = []) => {
    try {
      const res = await fetchGraphQL(`query GetPlans {
        getMyClientPlans {
          id
          eventId
          eventTitle
          version
          title
          status
          totalBudget
          visibleToClientJson
          reviewNote
          items {
            key
            name
            category
            cost
          }
          timeline {
            phase
            task
          }
          venueDetails {
            venueName
            address
            capacity
          }
        }
      }`);

      let plans = res?.getMyClientPlans || [];
      if (plans.length === 0) {
        try {
          const localStored = localStorage.getItem('partner_pending_plans');
          if (localStored) plans = JSON.parse(localStored);
        } catch (_) {}
      }

      // Lọc các bản kế hoạch đang chờ đối tác phê duyệt (status: PLAN_SENT_CLIENT)
      const pendingPlans = plans.filter(p => p.status === 'PLAN_SENT_CLIENT');
      if (pendingPlans.length > 0) {
        const planActionItems = pendingPlans.map(plan => {
          let visible = {};
          try {
            visible = typeof plan.visibleToClientJson === 'string' ? JSON.parse(plan.visibleToClientJson) : (plan.visibleToClientJson || {});
          } catch (_) {}
          const bleacherName = visible.bleacherTemplate?.name || 'End-Stage';

          return {
            id: `plan-review-${plan.id}`,
            type: 'PLAN_REVIEW',
            title: `Bản Kế Hoạch Tổ Chức: ${plan.eventTitle || plan.title}`,
            desc: `Ban tổ chức đã gửi hồ sơ chi tiết (sơ đồ khán đài ${bleacherName}, dự toán ngân sách, kịch bản rủi ro B, timeline). Vui lòng xem và phê duyệt.`,
            deadline: 'Hạn phản hồi: 48h tới',
            urgent: true,
            targetView: 'dashboard',
            buttonText: 'Xem & Phê Duyệt Kế Hoạch',
            badge: 'Chờ Bạn Phê Duyệt',
            planData: plan
          };
        });

        // Đưa các bản kế hoạch cần duyệt lên ĐẦU danh sách hành động
        setPendingActions(prev => {
          const withoutOldPlans = prev.filter(a => a.type !== 'PLAN_REVIEW');
          return [...planActionItems, ...withoutOldPlans];
        });
      }
    } catch (err) {
      console.warn('Lỗi lấy danh sách kế hoạch đối tác:', err);
    }
  };

  // Tải dữ liệu phân lập cho tài khoản đối tác hiện tại và đồng bộ theo backend realtime
  useEffect(() => {
    let events = getPartnerEvents(currentUser);
    setActiveEvents(events);
    const initialActions = getPartnerPendingActions(currentUser, events);
    setPendingActions(initialActions);

    // Tải các kế hoạch đang chờ duyệt từ ban tổ chức
    loadClientPlans(initialActions);

    const memberId = currentUser?.id || currentUser?._id;
    if (!memberId) return;

    // Truy vấn trạng thái mới nhất từ server
    fetchGraphQL(`query Q($memberId: ID!) {
      getMyEventProposals(memberId: $memberId) {
        id
        title
        status
        expectedDate
        expectedLocation
        budget
        guestCount
        quotationPlans
      }
    }`, { memberId }).then(res => {
      if (res?.getMyEventProposals?.length > 0) {
        const prop = res.getMyEventProposals[0];
        markPartnerRealMode(currentUser);
        const userKey = getPartnerStorageKey(currentUser);

        // Cập nhật trạng thái sự kiện đầu tiên
        if (events.length > 0) {
          const updated = [...events];
          updated[0].status = prop.status;
          if (prop.title) updated[0].title = prop.title;
          if (prop.budget) updated[0].budget = prop.budget;
          setActiveEvents(updated);
          localStorage.setItem(`partner_events_${userKey}`, JSON.stringify(updated));
          const updatedActions = getPartnerPendingActions(currentUser, updated);
          setPendingActions(updatedActions);
          loadClientPlans(updatedActions);
        }
      }
    }).catch(err => {
      console.warn('Dashboard fetch proposal error:', err);
    });
  }, [currentUser]);

  const hasEvents = activeEvents.length > 0;

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* ══ BANNER CHÀO MỪNG & GIẢI ĐÁP: HÔM NAY TÔI CẦN LÀM GÌ? ══ */}
      <div 
        className="panel" 
        style={{ 
          padding: '24px 28px', 
          background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.12) 0%, rgba(139, 92, 246, 0.08) 50%, rgba(11, 11, 15, 0.95) 100%)',
          borderRadius: 16, 
          border: '1px solid rgba(2, 132, 199, 0.3)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ cursor: 'pointer' }} onClick={() => onNavigate('settings')} title="Xem & chỉnh sửa hồ sơ đối tác">
            <AvatarDisplay user={currentUser} size={54} />
          </div>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 20, background: 'rgba(2, 132, 199, 0.15)', border: '1px solid var(--spotlight)', color: 'var(--spotlight)', fontSize: '0.78rem', fontWeight: 800, marginBottom: 8, letterSpacing: '0.04em' }}>
              <Sparkles size={14} /> CỔNG ĐỐI TÁC B2B (CLIENT PORTAL)
            </div>
            <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900, color: '#fff', letterSpacing: '-0.02em' }}>
              {hasEvents ? (
                <>Hôm nay bạn có <span style={{ color: 'var(--spotlight)' }}>{pendingActions.length} việc</span> cần hành động!</>
              ) : (
                <>Chào mừng bạn đến với <span style={{ color: 'var(--spotlight)' }}>Lumina EMS</span>!</>
              )}
            </h2>
            <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Đại diện đối tác: <strong>{currentUser?.fullname || currentUser?.username}</strong> ({currentUser?.companyName || 'Doanh nghiệp Đối tác'})
              {!hasEvents && ' • Tài khoản mới chưa có dự án đang chạy'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button 
            className="btn" 
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, padding: '10px 18px', borderRadius: 10 }}
            onClick={() => onNavigate('ai-create-request')}
          >
            <Sparkles size={16} /> + Tạo Yêu Cầu RFP Mới
          </button>
          <button 
            className="btn outline" 
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10, borderColor: '#FEF08A', color: '#FEF08A' }}
            onClick={() => onNavigate('company-profile')}
          >
            <Building2 size={16} /> 🏢 Hồ Sơ Doanh Nghiệp
          </button>
          <button 
            className="btn outline" 
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10 }}
            onClick={() => onNavigate('ai-chat')}
          >
            <Sparkles size={16} color="var(--spotlight)" /> Trợ Lý AI 24/7
          </button>
        </div>
      </div>

      {/* ══ THẺ ĐỊNH DANH PHÁP NHÂN DOANH NGHIỆP B2B ══ */}
      <div 
        style={{ 
          background: 'rgba(255, 255, 255, 0.03)', 
          border: '1px solid rgba(234, 179, 8, 0.25)', 
          borderRadius: 14, 
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg, #EAB308, #B45309)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building2 size={22} color="#FFF" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 800, fontSize: '1rem', color: '#FFF' }}>
                {currentUser?.companyName || 'Công Ty Cổ Phần Đối Tác B2B Lumina'}
              </span>
              <span style={{ fontSize: '0.74rem', padding: '2px 8px', borderRadius: 100, background: 'rgba(16, 185, 129, 0.2)', color: '#10B981', fontWeight: 800, border: '1px solid #10B981' }}>
                ✓ ĐÃ XÁC THỰC PHÁP NHÂN
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginTop: 2 }}>
              Mã Số Thuế: <strong style={{ color: '#FEF08A' }}>{currentUser?.taxCode || '0318992341'}</strong> • Người đại diện: <strong style={{ color: '#E2E8F0' }}>{currentUser?.fullname || currentUser?.username}</strong> • Loại hình: <strong>{currentUser?.businessType || 'Công Ty Cổ Phần'}</strong>
            </div>
          </div>
        </div>

        <button 
          className="btn outline"
          onClick={() => onNavigate('company-profile')}
          style={{ fontSize: '0.82rem', padding: '6px 14px', borderRadius: 8, borderColor: 'rgba(254, 240, 138, 0.4)', color: '#FEF08A' }}
        >
          Cập nhật hồ sơ &amp; Hóa đơn VAT →
        </button>
      </div>

      {/* ══ KHỐI 1: VIỆC CẦN BẠN LÀM (ACTION REQUIRED) ══ */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-color, #0f172a)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={22} color="var(--spotlight)" /> Việc Cần Bạn Làm (Action Items)
          </h3>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #475569)', fontWeight: 600 }}>
            {pendingActions.length > 0 ? 'Mỗi việc đều có nút bấm xử lý trực tiếp' : 'Không có việc tồn đọng'}
          </span>
        </div>

        {pendingActions.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            {pendingActions.map(action => (
              <div 
                key={action.id} 
                className="placard"
                style={{ 
                  padding: '20px', 
                  borderLeft: action.urgent ? '4px solid #EF4444' : '4px solid var(--spotlight)',
                  background: 'var(--panel-bg, #ffffff)',
                  border: '1.5px solid var(--border-color, #cbd5e1)',
                  borderLeftWidth: 4,
                  borderRadius: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  transition: 'transform 0.2s ease, border-color 0.2s ease'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, gap: 8 }}>
                    <span className={`badge ${action.urgent ? 'error' : 'warning'}`} style={{ fontSize: '0.74rem', padding: '3px 8px', fontWeight: 800 }}>
                      {action.badge}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: action.urgent ? '#DC2626' : 'var(--text-secondary, #475569)', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                      <Clock size={13} /> {action.deadline}
                    </span>
                  </div>
                  <h4 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800, color: 'var(--text-color, #0f172a)' }}>
                    {action.title}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary, #334155)', lineHeight: 1.5, fontWeight: 500 }}>
                    {action.desc}
                  </p>
                </div>

                <button 
                  className="btn" 
                  style={{ 
                    width: '100%', 
                    justifyContent: 'center', 
                    fontSize: '0.84rem', 
                    padding: '9px 12px',
                    background: action.urgent ? 'linear-gradient(135deg, #EF4444, #DC2626)' : 'var(--spotlight-soft)',
                    color: action.urgent ? '#fff' : 'var(--spotlight)',
                    border: action.urgent ? 'none' : '1px solid var(--spotlight)',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    if (action.type === 'PLAN_REVIEW' && action.planData) {
                      setSelectedReviewPlan(action.planData);
                    } else {
                      onNavigate(action.targetView);
                    }
                  }}
                >
                  {action.buttonText} <ArrowRight size={14} style={{ marginLeft: 6 }} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          /* TRẠNG THÁI RỖNG CHO TÀI KHOẢN MỚI (EMPTY STATE) */
          <div 
            className="panel" 
            style={{ 
              padding: '32px 24px', 
              borderRadius: 14, 
              border: '1.5px dashed var(--border-color, #cbd5e1)', 
              textAlign: 'center',
              background: 'var(--panel-bg, #ffffff)'
            }}
          >
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
              <CheckCircle2 size={30} color="#059669" />
            </div>
            <h4 style={{ margin: '0 0 6px', color: 'var(--text-color, #0f172a)', fontSize: '1.1rem', fontWeight: 900 }}>
              Không có việc nào cần bạn xử lý!
            </h4>
            <p style={{ color: 'var(--text-secondary, #334155)', fontSize: '0.88rem', maxWidth: 520, margin: '0 auto 18px', lineHeight: 1.5 }}>
              Tài khoản của bạn hiện tại chưa có đề xuất sự kiện nào. Hãy gửi yêu cầu RFP đầu tiên để hệ thống AI tính toán báo giá 3 phương án cho bạn.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button 
                className="btn" 
                style={{ background: 'var(--spotlight)', color: '#000', fontWeight: 800, fontSize: '0.82rem', padding: '8px 18px' }}
                onClick={() => onNavigate('ai-create-request')}
              >
                + Bắt Đầu Tạo Yêu Cầu RFP Ngay
              </button>
              <button 
                className="btn outline" 
                style={{ fontSize: '0.82rem', padding: '8px 16px' }}
                onClick={() => onNavigate('ai-chat')}
              >
                Trò Chuyện Cùng AI Tư Vấn
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ══ KHỐI 2: THẺ CÁC SỰ KIỆN ĐANG CHẠY ══ */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900, color: 'var(--text-color, #0f172a)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Calendar size={24} color="#059669" /> Các Sự Kiện Của Bạn
          </h3>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #334155)', fontWeight: 600 }}>
            {hasEvents ? `${activeEvents.length} sự kiện đang vận hành` : 'Chưa có sự kiện'}
          </span>
        </div>

        {hasEvents ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
            {activeEvents.map(event => {
              const eventTitle = event.title || event.name || 'Sự kiện đối tác B2B';
              const isTicketingOpen = event.isTicketingOpen === true || (event.ticketsSold > 0 && event.status === 'GOOD');
              const ticketsSold = Number(event.ticketsSold) || 0;
              const totalTickets = Number(event.totalTickets) || 0;

              return (
                <div 
                  key={event.id}
                  className="panel"
                  style={{ 
                    padding: '24px', 
                    borderRadius: 16, 
                    border: '1.5px solid var(--border-color, #cbd5e1)',
                    background: 'var(--panel-bg, #ffffff)',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 16
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ margin: '0 0 6px', fontSize: '1.12rem', fontWeight: 900, color: 'var(--text-color, #0f172a)', lineHeight: 1.4 }}>
                        {eventTitle}
                      </h4>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #334155)', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12, fontWeight: 600 }}>
                        <span>📅 {event.date}</span>
                        <span>📍 {event.venue || event.location || 'Địa điểm chính'}</span>
                      </div>
                    </div>
                    <div 
                      style={{ 
                        padding: '5px 12px', 
                        borderRadius: 20, 
                        fontSize: '0.78rem', 
                        fontWeight: 800, 
                        background: `${event.statusColor || '#10B981'}15`, 
                        color: event.statusColor || '#059669',
                        border: `1.5px solid ${event.statusColor || '#10B981'}40`,
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {event.status === 'GOOD' && '● Ổn định'}
                      {event.status === 'WARNING' && '▲ Cần chú ý'}
                      {event.status === 'DELAYED' && '■ Chậm tiến độ'}
                      {event.status === 'SUBMITTED' && '⏳ Chờ duyệt'}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 6 }}>
                      <span style={{ color: 'var(--text-secondary, #475569)', fontWeight: 600 }}>Tiến độ tổng thể</span>
                      <span style={{ fontWeight: 900, color: event.statusColor || '#059669' }}>{event.progress || 10}%</span>
                    </div>
                    <div style={{ width: '100%', height: 8, background: 'var(--bg-secondary, rgba(0,0,0,0.06))', borderRadius: 4, overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          width: `${event.progress || 10}%`, 
                          height: '100%', 
                          background: `linear-gradient(90deg, ${event.statusColor || '#10B981'}99, ${event.statusColor || '#10B981'})`,
                          borderRadius: 4,
                          transition: 'width 0.4s ease'
                        }} 
                      />
                    </div>
                  </div>

                  {/* Thông số vé logic chân thực (không đưa số liệu giả) */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: 'var(--bg-secondary, rgba(0,0,0,0.02))', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border-color, #cbd5e1)' }}>
                    <div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary, #475569)', textTransform: 'uppercase', fontWeight: 700 }}>
                        {event.isGuestList ? 'ĐẠI BIỂU XÁC NHẬN' : 'VÉ ĐÃ BÁN'}
                      </div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 900, color: isTicketingOpen ? 'var(--spotlight, #0284c7)' : 'var(--text-secondary, #334155)', marginTop: 2 }}>
                        {isTicketingOpen ? `${ticketsSold} / ${totalTickets}` : `0 / ${totalTickets}`}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary, #475569)', textTransform: 'uppercase', fontWeight: 700 }}>
                        TÌNH TRẠNG MỞ BÁN
                      </div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 800, marginTop: 2 }}>
                        {isTicketingOpen ? (
                          <span style={{ color: '#059669' }}>Đang bán ({totalTickets > 0 ? Math.round((ticketsSold / totalTickets) * 100) : 0}%)</span>
                        ) : (
                          <span style={{ color: '#D97706', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            🔒 Chưa mở bán
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #334155)', borderTop: '1px dashed var(--border-color, #cbd5e1)', paddingTop: 12 }}>
                    <span style={{ color: 'var(--text-muted, #64748b)', fontWeight: 600 }}>Mốc kế tiếp:</span> <strong style={{ color: 'var(--text-color, #0f172a)' }}>{event.nextMilestone}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #475569)', fontWeight: 600 }}>
                      Phụ trách: {event.manager}
                    </span>
                    <button 
                      className="btn outline" 
                      style={{ padding: '7px 14px', fontSize: '0.8rem', fontWeight: 700 }}
                      onClick={() => onNavigate('milestones')}
                    >
                      Chi tiết tiến độ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* TRẠNG THÁI RỖNG KHI CHƯA CÓ SỰ KIỆN NÀO */
          <div 
            className="panel" 
            style={{ 
              padding: '40px 24px', 
              borderRadius: 14, 
              border: '1px dashed var(--border-subtle)', 
              textAlign: 'center',
              background: 'rgba(255,255,255,0.01)'
            }}
          >
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <Calendar size={32} color="var(--spotlight)" />
            </div>
            <h4 style={{ margin: '0 0 6px', color: '#fff', fontSize: '1.1rem', fontWeight: 800 }}>
              Chưa có sự kiện nào đang chạy
            </h4>
            <p style={{ color: '#888', fontSize: '0.88rem', maxWidth: 500, margin: '0 auto 20px', lineHeight: 1.5 }}>
              Tất cả các sự kiện sau khi bạn gửi yêu cầu và duyệt hợp đồng sẽ xuất hiện tại đây kèm thanh tiến độ thi công, doanh thu bán vé và tình trạng vận hành theo thời gian thực.
            </p>
            <button 
              className="btn" 
              style={{ background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, fontSize: '0.85rem', padding: '10px 20px' }}
              onClick={() => onNavigate('ai-create-request')}
            >
              <Sparkles size={15} style={{ marginRight: 6 }} /> + Tạo Yêu Cầu Tổ Chức Sự Kiện Đầu Tiên
            </button>
          </div>
        )}
      </div>

      {/* ══ KHỐI 3: CẢNH BÁO AI HOẶC HƯỚNG DẪN KHỞI TẠO ══ */}
      <div 
        className="placard" 
        style={{ 
          padding: '20px 24px', 
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.08), rgba(2, 132, 199, 0.04))',
          borderRadius: 14, 
          border: '1px solid rgba(139, 92, 246, 0.3)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Sparkles size={20} color="#C084FC" />
          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#C084FC' }}>
            💡 Cảnh Báo & Khuyến Nghị Tối Ưu Từ AI (Copilot Recommendations)
          </h4>
        </div>

        {hasEvents ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 10, borderLeft: '3px solid #F59E0B' }}>
              <AlertTriangle size={18} color="#F59E0B" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1, fontSize: '0.85rem' }}>
                <strong style={{ color: '#fff' }}>Dự toán tối ưu ngân sách:</strong>
                <span style={{ color: '#bbb' }}> Hệ thống đề xuất lựa chọn gói màn hình LED P3 và tiệc trà Deluxe để đạt tỷ lệ phản hồi tích cực cao nhất từ khách mời.</span>
                <div style={{ marginTop: 6 }}>
                  <button 
                    className="btn" 
                    style={{ padding: '4px 10px', fontSize: '0.75rem', background: '#F59E0B', color: '#000', fontWeight: 800 }}
                    onClick={() => onNavigate('quotations')}
                  >
                    Xem Bảng Báo Giá 3 Phương Án
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: '0.86rem', color: '#ccc', lineHeight: 1.6 }}>
            📌 <strong>Gợi ý dành cho Đối tác mới:</strong> Bạn có thể tạo yêu cầu bằng cách nhập tự do một câu văn thông thường tại module <strong>"2. Tạo Yêu Cầu (AI RFP)"</strong> (Ví dụ: <em>"Liveshow âm nhạc 2.500 khán giả, ngân sách 500 triệu, cuối tháng sau tại SVĐ Quân Khu 7"</em>). Trợ lý AI của Lumina sẽ tự động bóc tách thành các thông số chi tiết và đề xuất các phương án tối ưu nhất.
          </div>
        )}
      </div>

      {/* ══ MODAL ĐỐI TÁC XEM XÉT & PHÊ DUYỆT BẢN KẾ HOẠCH SỰ KIỆN ══ */}
      {selectedReviewPlan && (
        <PartnerPlanReviewModal
          plan={selectedReviewPlan}
          currentUser={currentUser}
          onClose={() => setSelectedReviewPlan(null)}
          onApproved={() => {
            setSelectedReviewPlan(null);
            // Refresh danh sách sau khi duyệt
            let events = getPartnerEvents(currentUser);
            if (events.length > 0) {
              events[0].status = 'CLIENT_APPROVED';
              setActiveEvents([...events]);
            }
            loadClientPlans();
          }}
          onRevisionRequested={() => {
            setSelectedReviewPlan(null);
            loadClientPlans();
          }}
        />
      )}
    </div>
  );
}
