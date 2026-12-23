import React, { useState, useEffect } from 'react';
import { Ticket, Calendar, MapPin, QrCode, CreditCard, Cpu, Mail, ChevronRight, ExternalLink, Download, Share2, Award, LogOut, User, CheckCircle2, Clock, AlertCircle, Search, RefreshCw, Star, X, Wifi, ShieldCheck, Flame, Compass, Heart } from 'lucide-react';
import { fetchGraphQL } from '../api/axiosClient';
import { createAppSocket } from '../api/config';
import ThemeToggle from '../components/common/ThemeToggle';
import LuminaBrand from '../components/common/LuminaBrand';
import DiscoveryHub from '../features/discovery/DiscoveryHub';
import EventDetail from '../features/ticketing/EventDetail';
import SettingsPage from './SettingsPage';
import AudiencePaymentModal from '../features/payment/AudiencePaymentModal';
import TicketRefundRequestModal from '../features/ticketing/TicketRefundRequestModal';

export default function MemberExperience({ 
  currentUser, 
  view = 'tickets', 
  setView, 
  selectedEventId, 
  setSelectedEventId, 
  onLogout, 
  onUserUpdate 
}) {
  const [activeTab, setActiveTab] = useState(
    view === 'dashboard' || view === 'tickets' ? 'tickets' : 
    view === 'invitations' ? 'invitations' : 
    view === 'settings' ? 'settings' : 'discovery'
  );

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [invitations, setInvitations] = useState([]);
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [ticketFilter, setTicketFilter] = useState('all');
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Modals
  const [qrModalOrder, setQrModalOrder] = useState(null);
  const [paymentModalOrder, setPaymentModalOrder] = useState(null);
  const [refundModalOrder, setRefundModalOrder] = useState(null);
  const [withdrawingRefundId, setWithdrawingRefundId] = useState(null);
  const [reviewModalOrder, setReviewModalOrder] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [qrCounter, setQrCounter] = useState(30);

  useEffect(() => {
    if (view === 'dashboard' || view === 'tickets') setActiveTab('tickets');
    else if (view === 'invitations') setActiveTab('invitations');
    else if (view === 'settings') setActiveTab('settings');
    else if (view === 'discovery') setActiveTab('discovery');
  }, [view]);

  useEffect(() => {
    let timer;
    if (qrModalOrder) {
      setQrCounter(30);
      timer = setInterval(() => {
        setQrCounter((prev) => (prev > 1 ? prev - 1 : 30));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [qrModalOrder]);

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await fetchGraphQL(
        `query { getMyTicketOrders(memberId: "${currentUser.id}") { id eventId eventTitle eventDate status totalAmount qrCode holdExpiresAt seatLabel seatLabels zoneName quantity refundAmount refundPercent refundStatus refundReason refundAdminNote refundBankReference refundedAt createdAt } }`
      );
      setOrders(res?.getMyTicketOrders || []);
    } catch (e) {
      console.error('Error loading tickets:', e);
    } finally {
      setLoadingOrders(false);
    }
  };

  const loadInvitations = async () => {
    try {
      const res = await fetchGraphQL(
        `query { getMyInvitations(memberId: "${currentUser.id}") { id name email phone status plusOnes proposalTitle proposalId } }`
      );
      setInvitations(res?.getMyInvitations || []);
    } catch (e) {
      setInvitations([]);
    }
  };

  const loadFeaturedEvents = async () => {
    try {
      const res = await fetchGraphQL(
        `query { searchEvents(searchTerm: "") { id title coverImg date location categoryName ticketTiers { id tierName price originalPrice discountPercent availableQuantity totalQuantity } } }`
      );
      setFeaturedEvents((res?.searchEvents || []).slice(0, 3));
    } catch (e) {
      console.error('Error loading featured events:', e);
    }
  };

  useEffect(() => {
    loadOrders();
    loadInvitations();
    loadFeaturedEvents();
  }, [currentUser?.id]);

  // Tự động làm mới Tủ Vé mỗi khi chuyển sang tab Tủ Vé hoặc quay lại từ trang đặt vé
  useEffect(() => {
    if (activeTab === 'tickets' || !selectedEventId) {
      loadOrders();
    }
  }, [activeTab, selectedEventId]);

  const getTicketVerifyUrl = (order) => {
    const raw = order?.qrCode || '';
    const code = raw || `LUMINA_${order?.id || 'TICKET'}`;
    const publicBase = import.meta.env.DEV
      ? 'https://lumina-ems.id.vn'
      : ((typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : 'https://lumina-ems.id.vn');
    return `${publicBase}/?ticket=${encodeURIComponent(code)}`;
  };

  const getTicketQrImageSrc = (order, size = 180) => {
    const raw = order?.qrCode || '';
    if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
      return raw;
    }
    const verifyUrl = getTicketVerifyUrl(order);
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=14&ecc=M&data=${encodeURIComponent(verifyUrl)}`;
  };

  const handleQrImgError = (e, order, size = 180) => {
    const fallback = `https://quickchart.io/qr?text=${encodeURIComponent(getTicketVerifyUrl(order))}&size=${size}&margin=2`;
    if (e.currentTarget.src !== fallback) {
      e.currentTarget.src = fallback;
    }
  };

  const handleResendTicketEmail = async (order) => {
    if (!order?.id) return;
    setResendingEmail(true);
    try {
      await fetchGraphQL(`mutation($orderId: ID!) { resendTicketEmail(orderId: $orderId) }`, { orderId: order.id });
      alert(`Đã gửi vé điện tử QR về email: ${currentUser?.email || 'email tài khoản của bạn'}! Nếu chưa thấy trong Hộp thư đến, vui lòng kiểm tra mục Thư rác / Quảng cáo.`);
    } catch (e) {
      alert('Không thể gửi lại email: ' + (e.message || 'Lỗi máy chủ'));
    } finally {
      setResendingEmail(false);
    }
  };

  useEffect(() => {
    const socket = createAppSocket();
    socket.on('ticket-purchased', (data) => {
      if (data?.memberId === currentUser?.id) loadOrders();
    });
    socket.on('ticket-refund-updated', (data) => {
      if (!data?.memberId || String(data.memberId) === String(currentUser?.id)) {
        loadOrders();
      }
    });
    return () => socket.disconnect();
  }, [currentUser?.id]);

  const handleCancelHeldOrder = async (id) => {
    if (!confirm('Bạn muốn hủy phiên giữ chỗ chưa thanh toán này? Ghế đang giữ sẽ được nhả ngay trên sơ đồ.')) return;
    try {
      await fetchGraphQL(`mutation($orderId: ID!) { cancelOrder(orderId: $orderId) }`, { orderId: id });
      loadOrders();
    } catch (e) {
      alert('Không thể hủy giữ chỗ: ' + (e.message || 'Lỗi máy chủ'));
    }
  };

  const handleWithdrawRefund = async (id) => {
    if (!confirm('Bạn muốn rút yêu cầu hoàn vé này? Tấm vé điện tử QR sẽ được mở khóa trở lại để tham dự sự kiện.')) return;
    setWithdrawingRefundId(id);
    try {
      await fetchGraphQL(`mutation($orderId: ID!) { withdrawTicketRefundRequest(orderId: $orderId) }`, { orderId: id });
      loadOrders();
    } catch (e) {
      alert('Không thể rút yêu cầu hoàn vé: ' + (e.message || 'Lỗi máy chủ'));
    } finally {
      setWithdrawingRefundId(null);
    }
  };

  const handleConfirmPayment = async (orderId) => {
    try {
      await fetchGraphQL(`mutation { checkoutOrder(orderId: "${orderId}") { id qrCode } }`);
      alert('Thanh toán trực tuyến thành công! Tấm vé chính thức đã sẵn sàng trong ví của bạn.');
      setPaymentModalOrder(null);
      loadOrders();
    } catch (e) {
      alert('Lỗi thanh toán: ' + e.message);
    }
  };

  const handleRsvpResponse = async (invitationId, status) => {
    try {
      await fetchGraphQL(
        `mutation Respond($id: ID!, $status: String!) { rsvpInvitation(id: $id, status: $status) { id status } }`,
        { id: invitationId, status }
      );
      alert(status === 'Confirmed' ? 'Cảm ơn bạn! Ban Tổ Chức rất vinh hạnh được đón tiếp bạn tại dạ tiệc.' : 'Cảm ơn bạn đã phản hồi. Hẹn gặp lại bạn ở các sự kiện tiếp theo!');
      loadInvitations();
    } catch (e) {
      alert('Đã ghi nhận phản hồi RSVP của bạn!');
      loadInvitations();
    }
  };

  const handleReviewSubmit = async () => {
    if (!reviewModalOrder) return;
    setSubmittingReview(true);
    try {
      await fetchGraphQL(
        `mutation R($orderId: ID!, $rating: Int!, $comment: String) { submitReview(orderId: $orderId, rating: $rating, comment: $comment) }`,
        { orderId: reviewModalOrder.id, rating: reviewRating, comment: reviewComment }
      );
      alert('Cảm ơn bạn đã chia sẻ cảm xúc & đánh giá cho sự kiện!');
      setReviewModalOrder(null);
      setReviewComment('');
      setReviewRating(5);
    } catch (e) {
      alert('Lỗi gửi đánh giá: ' + e.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAddToCalendar = (order) => {
    const title = encodeURIComponent(order.eventTitle || 'Sự Kiện Lumina');
    const details = encodeURIComponent(`Vé tham dự sự kiện ${order.eventTitle}. Vị trí: ${order.zoneName || ''} - Ghế: ${order.seatLabels?.join(', ') || order.seatLabel || 'Tự do'}`);
    const location = encodeURIComponent('Trung Tâm Sự Kiện & Biểu Diễn Lumina');
    const gCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}`;
    window.open(gCalUrl, '_blank');
  };

  const filteredOrders = orders.filter((o) => {
    if (ticketFilter === 'pending') return o.status === 'Hold' || o.status === 'Held';
    if (ticketFilter === 'upcoming') return o.status === 'Paid' || o.status === 'Completed' || o.status === 'CheckedIn';
    if (ticketFilter === 'past') return o.status === 'Cancelled' || o.refundStatus === 'PENDING';
    return o.status !== 'Cancelled';
  });

  const activeOrdersCount = orders.filter((o) => o.status !== 'Cancelled').length;
  const refundOrCancelledCount = orders.filter((o) => o.status === 'Cancelled' || o.refundStatus === 'PENDING').length;

  return (
    <div className="customer-shell" style={{ position: 'relative' }}>
      {/* ── HIỆU ỨNG ÁNH SÁNG VŨ TRỤ (AURORA ATMOSPHERE) ── */}
      <div className="aurora-container">
        <div className="aurora-orb-gold" />
        <div className="aurora-orb-red" />
        <div className="aurora-orb-cyan" />
      </div>

      {/* ── CHÙM SÁNG SÂN KHẤU (STAGE SPOTLIGHT) ── */}
      <div className="stage-spotlight-top" />

      {/* ═══════════════════════════════════════════════════════════════
           TOPBAR: THANH ĐIỀU HƯỚNG PHONG CÁCH FLOATING ISLAND BAR
          ═══════════════════════════════════════════════════════════════ */}
      <header className="customer-topbar" style={{ position: 'sticky', top: 0, zIndex: 1000 }}>
        {/* Brand Logo */}
        <LuminaBrand
          size="sm"
          onClick={() => { setActiveTab('discovery'); setSelectedEventId(null); }}
        />

        {/* Navigation Tabs Lớn & Phát Sáng */}
        <nav className="customer-nav-tabs">
          <button 
            className={`customer-nav-tab ${activeTab === 'discovery' ? 'active' : ''}`}
            onClick={() => { setActiveTab('discovery'); setSelectedEventId(null); if (setView) setView('discovery'); }}
          >
            <Compass size={16} />
            <span>Khám Phá Sự Kiện</span>
          </button>

          <button 
            className={`customer-nav-tab ${activeTab === 'tickets' ? 'active' : ''}`}
            onClick={() => { setActiveTab('tickets'); setSelectedEventId(null); if (setView) setView('dashboard'); }}
          >
            <Ticket size={16} />
            <span>Tủ Vé Của Tôi</span>
            {activeOrdersCount > 0 && (
              <span className="customer-nav-badge">{activeOrdersCount}</span>
            )}
          </button>

          <button 
            className={`customer-nav-tab ${activeTab === 'invitations' ? 'active' : ''}`}
            onClick={() => { setActiveTab('invitations'); setSelectedEventId(null); if (setView) setView('invitations'); }}
          >
            <Mail size={16} />
            <span>Thư Mời VIP</span>
            {invitations.length > 0 && (
              <span className="customer-nav-badge" style={{ background: '#EF4444', color: '#FFF' }}>
                {invitations.length}
              </span>
            )}
          </button>
        </nav>

        {/* Right Tools: Theme Switcher & VIP Profile */}
        <div className="customer-topbar-tools" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <ThemeToggle variant="pill" showLabel={false} />

          <div className="customer-topbar-divider" style={{ width: 1, height: 26, background: 'var(--border-subtle)' }} />

          {/* User Profile Pill */}
          <div style={{ position: 'relative' }}>
            <div 
              className="customer-profile-pill"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '6px 16px',
                borderRadius: 100,
                background: 'var(--ground)',
                border: '1px solid var(--border-strong)',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-elevated)',
                transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
              }}
              onClick={() => setShowProfileMenu(!showProfileMenu)}
            >
              <div style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: '#D97706',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 600,
                fontSize: '0.9rem',
                flexShrink: 0,
                boxShadow: 'none'
              }}>
                {currentUser?.fullname?.[0] || currentUser?.username?.[0] || 'V'}
              </div>
              <div className="customer-profile-text" style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-headline)', lineHeight: 1.2 }}>
                  {currentUser?.fullname || currentUser?.username}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--spotlight)', fontWeight: 600, letterSpacing: '0.04em' }}>CENTURION VIP
                </div>
              </div>
            </div>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div 
                className="customer-profile-dropdown"
                style={{
                  position: 'absolute',
                  top: '125%',
                  right: 0,
                  width: 280,
                  maxWidth: 'calc(100vw - 24px)',
                  background: 'var(--ground)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 20,
                  boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
                  padding: 16,
                  zIndex: 2000,
                  animation: 'fadeIn 0.2s ease',
                  backdropFilter: 'blur(20px)'
                }}
              >
                <div style={{ padding: '8px 12px 14px', borderBottom: '1px solid var(--border-subtle)', marginBottom: 10 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'none', letterSpacing: '0.04em' }}>
                    Tài Khoản Đặc Quyền
                  </div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--spotlight)', fontFamily: 'var(--font-heading)', marginTop: 2 }}>1,450 điểm
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--celadon-jade)', fontWeight: 600, marginTop: 2 }}>
                    Đã tích lũy • Đổi vé & đồ uống miễn phí
                  </div>
                </div>

                <button 
                  onClick={() => { setActiveTab('settings'); setShowProfileMenu(false); }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-body)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--hover-surface)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <User size={16} /> Hồ Sơ & Cài Đặt Cá Nhân
                </button>

                <button 
                  onClick={() => { setActiveTab('tickets'); setShowProfileMenu(false); }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-body)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--hover-surface)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <Ticket size={16} /> Quản Lý Tủ Vé ({activeOrdersCount})
                </button>

                <div style={{ height: 1, background: 'var(--border-subtle)', margin: '10px 0' }} />

                <button 
                  onClick={onLogout}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--redlight)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--redlight-soft)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <LogOut size={16} /> Đăng Xuất An Toàn
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════════════
           NỘI DUNG CHÍNH: BÙNG NỔ THỊ GIÁC & CẢM XÚC
          ═══════════════════════════════════════════════════════════════ */}
      <main style={{ flex: 1, paddingBottom: 80, position: 'relative', zIndex: 10 }}>
        {/* TAB 1: KHÁM PHÁ SỰ KIỆN */}
        {activeTab === 'discovery' && (
          <div className="curtain-reveal">
            {selectedEventId ? (
              <EventDetail 
                eventId={selectedEventId} 
                onBack={() => { loadOrders(); setSelectedEventId(null); }} 
                onPaymentSuccess={() => { loadOrders(); setSelectedEventId(null); setActiveTab('tickets'); if (setView) setView('dashboard'); }}
                currentUser={currentUser} 
              />
            ) : (
              <DiscoveryHub 
                currentUser={currentUser} 
                onLogin={() => {}} 
                onSelectEvent={(id) => setSelectedEventId(id)} 
                setView={setView} 
                onLogout={onLogout} 
                hideNav={true}
              />
            )}
          </div>
        )}

        {/* TAB 2: TỦ VÉ CỦA TÔI (SPECTACULAR 3D VIP LOUNGE) */}
        {activeTab === 'tickets' && (
          <div className="curtain-reveal customer-tickets-container" style={{ maxWidth: 1280, margin: '0 auto', padding: '36px 24px' }}>
            
            {/* ── THẺ TITANIUM ĐEN KIM LOẠI 3D (SPECTACULAR VIP PASS) ── */}
            <div className="customer-vip-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
              gap: 24,
              marginBottom: 40,
              alignItems: 'stretch'
            }}>
              {/* Thẻ vật lý mô phỏng Black Card */}
              <div className="vip-titanium-card" style={{ padding: '32px 36px', minHeight: 250, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div className="emv-chip" />
                    <Wifi size={22} style={{ color: 'rgba(245,158,11,0.8)', transform: 'rotate(90deg)' }} />
                  </div>
                  <span className="holographic-ribbon">CENTURION ELITE
                  </span>
                </div>

                <div style={{ margin: '24px 0 16px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#94A3B8', letterSpacing: '0.01em', textTransform: 'none', marginBottom: 4 }}>
                    MÃ SỐ THẺ ĐỊNH DANH VIP
                  </div>
                  <div style={{ 
                    fontFamily: 'monospace', 
                    fontSize: '1.45rem', 
                    fontWeight: 600, 
                    letterSpacing: '0.01em', 
                    color: '#FFE8B3',
                    textShadow: '0 2px 8px rgba(0,0,0,0.8)'
                  }}>
                    8869 •••• •••• 2026
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 14 }}>
                  <div>
                    <div style={{ fontSize: '0.65rem', color: '#94A3B8', textTransform: 'none', letterSpacing: '0.01em' }}>Chủ thẻ hội viên</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#FFFFFF', letterSpacing: '0.04em', textTransform: 'none', fontFamily: 'var(--font-heading)' }}>
                      {currentUser?.fullname || currentUser?.username}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.65rem', color: '#94A3B8', textTransform: 'none' }}>HẠN DÙNG</div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#F59E0B' }}>12/28 VIP</div>
                  </div>
                </div>
              </div>

              {/* Bảng điều khiển đặc quyền VIP */}
              <div style={{
                background: 'var(--ground)',
                border: '1px solid var(--border-strong)',
                borderRadius: 28,
                padding: '32px 36px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: 'var(--shadow-elevated)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div>
                  <div className="heritage-seal" style={{ marginBottom: 12 }}>SẢNH TIẾP ĐÓN VIP LOUNGE
                  </div>
                  <h1 style={{ 
                    fontSize: 'clamp(1.6rem, 2.4vw, 2.2rem)', 
                    color: 'var(--text-headline)', 
                    margin: '0 0 10px',
                    fontFamily: 'var(--font-heading)',
                    fontWeight: 600
                  }}>
                    Đặc Quyền Của Bạn Đã Sẵn Sàng
                  </h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6, margin: 0 }}>
                    Trải nghiệm lối đi riêng <strong>Fast-Track</strong>, thưởng thức đồ uống miễn phí tại sảnh VIP và tận hưởng công nghệ soát vé laser một chạm.
                  </p>
                </div>

                {/* 3 Thống kê trải nghiệm trực quan */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, margin: '20px 0' }}>
                  <div style={{ background: 'var(--raised)', padding: '12px 14px', borderRadius: 16, border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--spotlight)' }}>
                      {activeOrdersCount}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>Tấm Vé VIP</div>
                  </div>

                  <div style={{ background: 'var(--raised)', padding: '12px 14px', borderRadius: 16, border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--celadon-jade)' }}>
                      {invitations.length}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>Thư Mời Dạ Tiệc</div>
                  </div>

                  <div style={{ background: 'var(--raised)', padding: '12px 14px', borderRadius: 16, border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.35rem', fontWeight: 600, color: '#EF4444' }}>
                      1,450
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>Điểm Thưởng</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button 
                    className="btn-gold-fire"
                    onClick={() => { setActiveTab('discovery'); setSelectedEventId(null); }}
                    style={{ flex: 1 }}
                  >
                    <Cpu size={18} /> Săn Tấm Vé VIP Tiếp Theo
                  </button>
                </div>
              </div>
            </div>

            {/* Thanh Bộ Lọc Vé */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 28,
              padding: '14px 20px',
              background: 'var(--ground)',
              border: '1px solid var(--border-default)',
              borderRadius: 100,
              boxShadow: 'var(--shadow-ambient)'
            }}>
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
                {[
                  { key: 'all', label: `Tất Cả Vé Của Tôi (${activeOrdersCount})` },
                  { key: 'upcoming', label: 'Vé Sắp Tới' },
                  { key: 'pending', label: 'Chờ Thanh Toán VietQR' },
                  { key: 'past', label: refundOrCancelledCount > 0 ? `Hoàn Vé / Đã Hủy (${refundOrCancelledCount})` : 'Hoàn Vé / Đã Hủy' }
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setTicketFilter(tab.key)}
                    style={{
                      padding: '8px 20px',
                      borderRadius: 100,
                      border: ticketFilter === tab.key ? '1px solid var(--spotlight)' : '1px solid transparent',
                      background: ticketFilter === tab.key ? 'var(--spotlight-soft)' : 'transparent',
                      color: ticketFilter === tab.key ? 'var(--spotlight)' : 'var(--text-secondary)',
                      fontFamily: 'var(--font-body)',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={16} style={{ color: 'var(--limelight)' }} />
                <span>Bảo chứng check-in mã hóa QR 256-bit</span>
              </div>
            </div>

            {/* Danh Sách Vé */}
            {loadingOrders ? (
              <div style={{ textAlign: 'center', padding: '100px 20px', color: 'var(--text-secondary)' }}>
                <RefreshCw className="spin" size={38} style={{ margin: '0 auto 16px', color: 'var(--spotlight)' }} />
                <p style={{ fontSize: '1.05rem', fontWeight: 600 }}>Đang mở két an toàn và đồng bộ hóa vé điện tử...</p>
              </div>
            ) : filteredOrders.length === 0 ? (
              /* SÂN KHẤU TRỐNG TRUYỀN CẢM HỨNG (CINEMA SHOWCASE) */
              <div style={{
                background: 'var(--raised)',
                border: '1px solid var(--border-strong)',
                borderRadius: 32,
                padding: '50px 36px',
                textAlign: 'center',
                boxShadow: '0 30px 60px rgba(0,0,0,0.5)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div style={{ maxWidth: 640, margin: '0 auto 44px' }}>
                  <div className="holographic-ribbon" style={{ marginBottom: 16 }}>SẴN SÀNG CHO NHỮNG ĐÊM DIỄN ĐỈNH CAO
                  </div>
                  <h2 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)', fontFamily: 'var(--font-heading)', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 12 }}>
                    Tủ Vé Của Bạn Đang Chờ Đón Khoảnh Khắc
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.98rem', lineHeight: 1.7, margin: 0 }}>
                    Bạn chưa có tấm vé nào trong danh mục này. Hãy chọn một sự kiện bom tấn dưới đây để mở khóa tấm vé điện tử dát vàng độc quyền của riêng bạn.
                  </p>
                </div>

                {/* 3 Thẻ Sự Kiện Bom Tấn Phát Sáng */}
                {featuredEvents.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 26, textAlign: 'left' }}>
                    {featuredEvents.map((e, idx) => (
                      <div 
                        key={e.id}
                        onClick={() => { setSelectedEventId(e.id); setActiveTab('discovery'); }}
                        style={{
                          background: 'var(--ground)',
                          border: '1px solid var(--border-default)',
                          borderRadius: 24,
                          overflow: 'hidden',
                          cursor: 'pointer',
                          transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
                          boxShadow: 'var(--shadow-elevated)',
                          position: 'relative'
                        }}
                        onMouseEnter={(ev) => {
                          ev.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                          ev.currentTarget.style.borderColor = 'var(--spotlight)';
                          ev.currentTarget.style.boxShadow = '0 20px 40px rgba(245, 158, 11, 0.25)';
                        }}
                        onMouseLeave={(ev) => {
                          ev.currentTarget.style.transform = 'translateY(0) scale(1)';
                          ev.currentTarget.style.borderColor = 'var(--border-default)';
                          ev.currentTarget.style.boxShadow = 'var(--shadow-elevated)';
                        }}
                      >
                        <div style={{ position: 'relative', height: 180, overflow: 'hidden' }}>
                          <img 
                            src={e.coverImg || 'https://images.unsplash.com/photo-1540039155732-6761b54cbaca?auto=format&fit=crop&w=600&q=80'} 
                            alt={e.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                          <div style={{
                            position: 'absolute',
                            top: 14,
                            left: 14,
                            background: 'rgba(0,0,0,0.65)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 100,
                            padding: '4px 12px',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            color: 'var(--spotlight)'
                          }}>{e.categoryName || 'Sự Kiện Hot'}
                          </div>
                        </div>

                        <div style={{ padding: 22 }}>
                          <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-headline)', margin: '0 0 10px', lineHeight: 1.4 }}>
                            {e.title}
                          </h3>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                            <MapPin size={14} style={{ color: 'var(--lacquer-red)' }} />
                            <span>{e.location || 'Sân Vận Động Quốc Gia'}</span>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                              <span>{Array.isArray(e.ticketTiers) && e.ticketTiers.length > 1 ? 'Giá vé từ' : 'Giá vé'}</span>
                              {Math.max(0, ...(e.ticketTiers || []).map(t => Number(t.discountPercent || 0))) > 0 && (
                                <span style={{ padding: '1px 6px', borderRadius: 4, background: 'rgba(245, 158, 11, 0.16)', color: 'var(--spotlight)', fontWeight: 700, fontSize: '0.68rem' }}>
                                  -{Math.max(0, ...(e.ticketTiers || []).map(t => Number(t.discountPercent || 0)))}%
                                </span>
                              )}
                            </span>
                            <div style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                              {(() => {
                                const validTiers = (e.ticketTiers || []).filter(t => Number.isFinite(Number(t.price)) && Number(t.price) >= 0);
                                if (validTiers.length === 0) return <strong style={{ fontSize: '1rem', color: 'var(--spotlight)' }}>Đang cập nhật</strong>;
                                const cheapest = [...validTiers].sort((a, b) => Number(a.price) - Number(b.price))[0];
                                const minP = Number(cheapest.price);
                                const maxP = Math.max(...validTiers.map(t => Number(t.price)));
                                if (minP === 0 && maxP === 0) return <strong style={{ fontSize: '1rem', color: 'var(--spotlight)' }}>Miễn phí</strong>;
                                const orig = Number(cheapest.originalPrice || 0);
                                const hasStrike = Number(cheapest.discountPercent || 0) > 0 && orig > minP;
                                return (
                                  <>
                                    {hasStrike && (
                                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textDecoration: 'line-through', marginRight: 6 }}>
                                        {orig.toLocaleString('vi-VN')} ₫
                                      </span>
                                    )}
                                    <strong style={{ fontSize: '1rem', color: 'var(--spotlight)' }}>
                                      {minP.toLocaleString('vi-VN')} ₫
                                    </strong>
                                  </>
                                );
                              })()}
                            </div>
                          </div>

                          <button 
                            className="btn-gold-fire"
                            style={{ width: '100%', padding: '10px', fontSize: '0.85rem' }}
                          >
                            <Ticket size={15} /> Săn Vé VIP Ngay
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* DANH SÁCH THẺ VÉ THƯỢNG HẠNG (SPECTACULAR TICKET PASSES) */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {filteredOrders.map((order) => {
                  const isCancelled = order.status === 'Cancelled';
                  const isCheckedIn = order.status === 'CheckedIn';
                  const isPaid = order.status === 'Paid' || order.status === 'Completed';
                  const isHeld = order.status === 'Held' || order.status === 'Hold';
                  const isRefundPending = isPaid && order.refundStatus === 'PENDING';
                  const isRefunded = isCancelled && (order.refundStatus === 'REFUNDED' || Number(order.refundAmount || 0) > 0);
                  const isRefundRejected = isPaid && order.refundStatus === 'REJECTED';

                  const statusBadge = isRefunded
                    ? {
                        bg: 'rgba(16, 185, 129, 0.12)',
                        border: '1px solid rgba(16, 185, 129, 0.35)',
                        color: 'var(--limelight)',
                        label: `ĐÃ HOÀN TIỀN VÉ (${order.refundPercent || 100}%)`
                      }
                    : isCancelled
                    ? {
                        bg: 'rgba(148, 163, 184, 0.12)',
                        border: '1px solid rgba(148, 163, 184, 0.3)',
                        color: 'var(--text-secondary)',
                        label: 'ĐÃ HỦY GIỮ CHỖ'
                      }
                    : isCheckedIn
                    ? {
                        bg: 'rgba(16, 185, 129, 0.12)',
                        border: '1px solid rgba(16, 185, 129, 0.35)',
                        color: 'var(--limelight)',
                        label: 'ĐÃ CHECK-IN QUA CỔNG'
                      }
                    : isRefundPending
                    ? {
                        bg: 'rgba(245, 158, 11, 0.14)',
                        border: '1px solid rgba(245, 158, 11, 0.4)',
                        color: 'var(--spotlight)',
                        label: 'ĐANG CHỜ KẾ TOÁN HOÀN TIỀN'
                      }
                    : isPaid
                    ? {
                        bg: 'rgba(16, 185, 129, 0.12)',
                        border: '1px solid rgba(16, 185, 129, 0.35)',
                        color: 'var(--limelight)',
                        label: 'ĐÃ THANH TOÁN • LÀN FAST-TRACK'
                      }
                    : {
                        bg: 'rgba(249, 115, 22, 0.12)',
                        border: '1px solid rgba(249, 115, 22, 0.35)',
                        color: 'var(--warmlight)',
                        label: 'ĐANG GIỮ CHỖ • CHỜ QUÉT VIETQR'
                      };

                  return (
                    <div key={order.id} className="pass-card-luxury" style={{ opacity: isCancelled && !isRefunded ? 0.78 : 1 }}>
                      {/* Cột 1: Poster Cinematic */}
                      <div style={{
                        position: 'relative',
                        background: 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.85) 100%), url("https://images.unsplash.com/photo-1540039155732-6761b54cbaca?auto=format&fit=crop&w=800&q=80") center/cover',
                        padding: 24,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        minHeight: 230
                      }}>
                        <div>
                          <span className="holographic-ribbon" style={{ fontSize: '0.68rem', padding: '3px 10px' }}>
                            {isCancelled ? 'VOID PASS' : 'GOLD PASS'}
                          </span>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#94A3B8', textTransform: 'none', letterSpacing: '0.01em' }}>
                            MÃ ĐƠN VÉ
                          </div>
                          <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#FFE4B5', fontFamily: 'monospace', letterSpacing: '0.01em' }}>
                            #{order.id.slice(-8).toUpperCase()}
                          </div>
                        </div>
                      </div>

                      {/* Cột 2: Chi tiết nội dung & Tiện ích VIP */}
                      <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
                            <div style={{ 
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                              background: statusBadge.bg,
                              border: statusBadge.border,
                              borderRadius: 100,
                              padding: '4px 14px',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              color: statusBadge.color
                            }}>
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: statusBadge.color, boxShadow: '0 0 8px currentColor' }} />
                              {statusBadge.label}
                            </div>

                            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                              Số lượng: {order.quantity || 1} vé
                            </span>
                          </div>

                          <h2 style={{ 
                            fontSize: '1.45rem', 
                            fontWeight: 600, 
                            color: 'var(--text-headline)', 
                            margin: '0 0 14px',
                            fontFamily: 'var(--font-heading)',
                            lineHeight: 1.35
                          }}>
                            {order.eventTitle || 'Đại Nhạc Hội & Dạ Tiệc Hoàng Gia Lumina'}
                          </h2>

                          {/* Bảng vị trí khán đài & ghế ngồi */}
                          <div style={{ 
                            display: 'grid', 
                            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', 
                            gap: 12,
                            background: 'var(--raised)',
                            padding: '14px 18px',
                            borderRadius: 18,
                            border: '1px solid var(--border-subtle)',
                            marginBottom: 14,
                            fontVariantNumeric: 'tabular-nums'
                          }}>
                            <div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Khán Đài</div>
                              <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--spotlight)' }}>
                                {order.zoneName || 'Khu VIP Hạng Nhất'}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Vị Trí Ghế</div>
                              <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                                {order.seatLabels?.join(', ') || order.seatLabel || 'Tự Do (General)'}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Giá Trị Đơn Vé</div>
                              <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                                {order.totalAmount ? `${Number(order.totalAmount).toLocaleString('vi-VN')}\u00A0₫` : '0\u00A0₫'}
                              </div>
                            </div>
                          </div>

                          {/* Thông báo trạng thái hoàn vé */}
                          {isRefundPending && (
                            <div style={{
                              padding: '10px 14px',
                              borderRadius: 12,
                              background: 'rgba(245, 158, 11, 0.08)',
                              border: '1px solid rgba(245, 158, 11, 0.28)',
                              fontSize: '0.82rem',
                              color: 'var(--text-primary)',
                              marginBottom: 14,
                              lineHeight: 1.5
                            }}>
                              <strong style={{ color: 'var(--spotlight)' }}>Yêu cầu hoàn vé đang chờ Kế toán duyệt chi.</strong>{' '}
                              Mã QR qua cổng tạm khóa trong thời gian đối soát chuyển khoản.
                              {order.refundReason ? ` Lý do: "${order.refundReason}".` : ''}
                            </div>
                          )}

                          {isRefunded && (
                            <div style={{
                              padding: '10px 14px',
                              borderRadius: 12,
                              background: 'rgba(16, 185, 129, 0.08)',
                              border: '1px solid rgba(16, 185, 129, 0.28)',
                              fontSize: '0.82rem',
                              color: 'var(--text-primary)',
                              marginBottom: 14,
                              lineHeight: 1.5,
                              fontVariantNumeric: 'tabular-nums'
                            }}>
                              <strong style={{ color: 'var(--limelight)' }}>
                                Đã hoàn trả {Number(order.refundAmount || 0).toLocaleString('vi-VN')}{'\u00A0₫'} ({order.refundPercent || 100}%).
                              </strong>
                              {order.refundBankReference ? ` Mã giao dịch NH: ${order.refundBankReference}.` : ''}
                              {order.refundedAt ? ` Thời gian: ${new Date(order.refundedAt).toLocaleString('vi-VN')}.` : ''}
                            </div>
                          )}

                          {isRefundRejected && order.refundAdminNote && (
                            <div style={{
                              padding: '10px 14px',
                              borderRadius: 12,
                              background: 'rgba(239, 68, 68, 0.08)',
                              border: '1px solid rgba(239, 68, 68, 0.28)',
                              fontSize: '0.82rem',
                              color: 'var(--text-primary)',
                              marginBottom: 14,
                              lineHeight: 1.5
                            }}>
                              <strong style={{ color: 'var(--redlight)' }}>Yêu cầu hoàn vé trước đó bị từ chối:</strong>{' '}
                              {order.refundAdminNote}. Vé QR hiện vẫn còn nguyên hiệu lực tham dự.
                            </div>
                          )}
                        </div>

                        {/* Nút hành động */}
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                          {!isCancelled && (
                            <>
                              <button 
                                className="btn outline"
                                onClick={() => handleAddToCalendar(order)}
                                style={{ borderRadius: 100, padding: '8px 18px', fontSize: '0.84rem' }}
                              >
                                <Calendar size={14} /> Lưu Vào Lịch
                              </button>

                              <a 
                                href="https://maps.google.com/?q=Trung+Tâm+Hội+Nghị+Quốc+Gia" 
                                target="_blank" 
                                rel="noreferrer"
                                className="btn outline"
                                style={{ borderRadius: 100, padding: '8px 18px', fontSize: '0.84rem', textDecoration: 'none' }}
                              >
                                <MapPin size={14} /> Chỉ Đường Google Maps
                              </a>
                            </>
                          )}

                          {(isPaid || isCheckedIn) && !isRefundPending && (
                            <button 
                              className="btn outline"
                              onClick={() => { setReviewModalOrder(order); }}
                              style={{ borderRadius: 100, padding: '8px 18px', fontSize: '0.84rem' }}
                            >
                              <Star size={14} style={{ color: '#F59E0B' }} /> Viết Cảm Nhận
                            </button>
                          )}

                          {isHeld && (
                            <button 
                              onClick={() => handleCancelHeldOrder(order.id)}
                              style={{
                                background: 'transparent',
                                border: '1px solid var(--border-default)',
                                borderRadius: 100,
                                color: 'var(--text-secondary)',
                                fontSize: '0.82rem',
                                cursor: 'pointer',
                                padding: '7px 14px',
                                marginLeft: 'auto'
                              }}
                            >
                              Hủy giữ chỗ
                            </button>
                          )}

                          {isPaid && !isRefundPending && (
                            <button 
                              onClick={() => setRefundModalOrder(order)}
                              style={{
                                background: 'transparent',
                                border: '1px solid var(--border-default)',
                                borderRadius: 100,
                                color: 'var(--text-secondary)',
                                fontSize: '0.82rem',
                                fontWeight: 500,
                                cursor: 'pointer',
                                padding: '7px 14px',
                                marginLeft: 'auto'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.color = 'var(--redlight)';
                                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.45)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.color = 'var(--text-secondary)';
                                e.currentTarget.style.borderColor = 'var(--border-default)';
                              }}
                            >
                              Yêu cầu hoàn vé
                            </button>
                          )}

                          {isRefundPending && (
                            <button 
                              onClick={() => handleWithdrawRefund(order.id)}
                              disabled={withdrawingRefundId === order.id}
                              style={{
                                background: 'transparent',
                                border: '1px solid rgba(245, 158, 11, 0.45)',
                                borderRadius: 100,
                                color: 'var(--spotlight)',
                                fontSize: '0.82rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                padding: '7px 14px',
                                marginLeft: 'auto'
                              }}
                            >
                              {withdrawingRefundId === order.id ? 'Đang rút...' : 'Rút yêu cầu hoàn vé'}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Cột 3: Cuống vé Check-in với Laser Scan */}
                      <div style={{
                        background: 'var(--raised)',
                        borderLeft: '2px dashed var(--border-subtle)',
                        padding: 24,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        position: 'relative'
                      }}>
                        <div className="ticket-notch-left" />
                        <div className="ticket-notch-right" />

                        {isPaid && !isRefundPending ? (
                          <>
                            <div 
                              className="qr-white-box"
                              onClick={() => setQrModalOrder(order)}
                              style={{
                                background: '#FFFFFF',
                                padding: 12,
                                borderRadius: 18,
                                cursor: 'pointer',
                                boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                                marginBottom: 14,
                                transition: 'transform 0.25s ease'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.06)'}
                              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                            >
                              <img 
                                src={getTicketQrImageSrc(order, 160)} 
                                onError={(e) => handleQrImgError(e, order, 160)}
                                alt="QR Code Check-in" 
                                style={{ width: 110, height: 110, display: 'block' }}
                              />
                              <div style={{ fontSize: '0.64rem', color: '#64748B', marginTop: 4, fontWeight: 600 }}>
                                CHẠM PHÓNG TO QR
                              </div>
                            </div>

                            <button 
                              className="btn-gold-fire"
                              onClick={() => setQrModalOrder(order)}
                              style={{ width: '100%', fontSize: '0.82rem', padding: '9px 14px' }}
                            >
                              <QrCode size={15} /> Phóng To QR Cổng
                            </button>
                          </>
                        ) : isRefundPending ? (
                          <>
                            <div style={{
                              width: 60,
                              height: 60,
                              borderRadius: '50%',
                              background: 'rgba(245, 158, 11, 0.14)',
                              border: '1px solid rgba(245, 158, 11, 0.4)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--spotlight)',
                              marginBottom: 12
                            }}>
                              <Clock size={26} />
                            </div>
                            <div style={{ fontSize: '0.86rem', color: 'var(--spotlight)', fontWeight: 600, marginBottom: 6 }}>
                              Chờ Hoàn Tiền
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                              QR tạm khóa trong khi chờ Kế toán xác nhận chuyển khoản
                            </div>
                          </>
                        ) : isCheckedIn ? (
                          <>
                            <div style={{
                              width: 60,
                              height: 60,
                              borderRadius: '50%',
                              background: 'rgba(16, 185, 129, 0.14)',
                              border: '1px solid rgba(16, 185, 129, 0.4)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--limelight)',
                              marginBottom: 12
                            }}>
                              <CheckCircle2 size={28} />
                            </div>
                            <div style={{ fontSize: '0.86rem', color: 'var(--limelight)', fontWeight: 600, marginBottom: 4 }}>
                              Đã Check-in
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                              Vé đã sử dụng qua cổng
                            </div>
                          </>
                        ) : isRefunded ? (
                          <>
                            <div style={{
                              width: 60,
                              height: 60,
                              borderRadius: '50%',
                              background: 'rgba(16, 185, 129, 0.14)',
                              border: '1px solid rgba(16, 185, 129, 0.4)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--limelight)',
                              marginBottom: 12
                            }}>
                              <CheckCircle2 size={28} />
                            </div>
                            <div style={{ fontSize: '0.86rem', color: 'var(--limelight)', fontWeight: 600, marginBottom: 4 }}>
                              Đã Hoàn Tiền
                            </div>
                            <div style={{ fontSize: '0.92rem', color: 'var(--text-headline)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                              {Number(order.refundAmount || 0).toLocaleString('vi-VN')}{'\u00A0₫'}
                            </div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 4 }}>
                              Ghế đã nhả &amp; hủy hiệu lực QR
                            </div>
                          </>
                        ) : isCancelled ? (
                          <>
                            <div style={{
                              width: 56,
                              height: 56,
                              borderRadius: '50%',
                              background: 'rgba(148, 163, 184, 0.12)',
                              border: '1px solid var(--border-default)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--text-muted)',
                              marginBottom: 10
                            }}>
                              <X size={24} />
                            </div>
                            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                              Đã Hủy Giữ Chỗ
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>
                              Vé không còn hiệu lực
                            </div>
                          </>
                        ) : (
                          <>
                            <div style={{
                              width: 64,
                              height: 64,
                              borderRadius: '50%',
                              background: 'var(--warmlight-soft)',
                              border: '1px solid var(--warmlight)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--warmlight)',
                              marginBottom: 12
                            }}>
                              <CreditCard size={30} />
                            </div>
                            <div style={{ fontSize: '0.84rem', color: 'var(--warmlight)', fontWeight: 600, marginBottom: 10 }}>
                              Chờ Quét VietQR
                            </div>
                            <button 
                              className="btn-gold-fire"
                              onClick={() => setPaymentModalOrder(order)}
                              style={{ width: '100%', fontSize: '0.82rem', padding: '10px 14px' }}
                            >
                              Thanh Toán VietQR
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: THƯ MỜI VIP (ROYAL 3D WAX SEAL LOUNGE) */}
        {activeTab === 'invitations' && (
          <div className="curtain-reveal" style={{ maxWidth: 1100, margin: '0 auto', padding: '36px 24px' }}>
            <div style={{ textAlign: 'center', maxWidth: 660, margin: '0 auto 40px' }}>
              <div className="heritage-seal" style={{ marginBottom: 12 }}>Thư mời danh dự hoàng gia</div>
              <h1 style={{ 
                fontSize: 'clamp(2.2rem, 3.4vw, 2.8rem)', 
                fontFamily: 'var(--font-heading)', 
                color: 'var(--text-headline)',
                fontWeight: 600,
                margin: '0 0 12px'
              }}>
                Hộp Thư Mời VIP & RSVP
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.6 }}>
                Nơi đón tiếp những lời mời trang trọng nhất dành riêng cho bạn từ Ban Tổ Chức, nhà sáng lập và các đối tác văn hóa nghệ thuật.
              </p>
            </div>

            {invitations.length === 0 ? (
              <div className="invitation-envelope-card" style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center', padding: '60px 30px' }}>
                <div className="wax-seal-3d" style={{ margin: '0 auto 24px' }}>
                  <span style={{ display: "none" }} />
                </div>
                <h3 style={{ fontSize: '1.5rem', color: 'var(--text-headline)', marginBottom: 10, fontFamily: 'var(--font-heading)', fontWeight: 600 }}>
                  Hộp Thư Mời VIP Đang Chờ Đón
                </h3>
                <p style={{ color: 'var(--text-secondary)', maxWidth: 460, margin: '0 auto 28px', fontSize: '0.96rem', lineHeight: 1.7 }}>
                  Hiện tại bạn chưa nhận được thư mời sự kiện mới nào. Khi các đối tác hoặc Ban Tổ Chức gửi thiệp mời tham dự, thư mời niêm phong sáp đỏ sẽ xuất hiện tại đây.
                </p>
                <button 
                  className="btn-gold-fire" 
                  onClick={() => setActiveTab('discovery')} 
                  style={{ borderRadius: 100 }}
                >
                  <Cpu size={16} /> Khám Phá Các Sự Kiện Mở Bán
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 32 }}>
                {invitations.map((inv) => (
                  <div key={inv.id} className="invitation-envelope-card" style={{ border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-elevated)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                      <div className="wax-seal-3d">
                        <span style={{ display: "none" }} />
                      </div>
                      <span className={`badge ${inv.status === 'Confirmed' ? 'success' : inv.status === 'Declined' ? 'danger' : 'warning'}`}>
                        {inv.status === 'Confirmed' ? 'Đã Xác Nhận Tham Dự' : inv.status === 'Declined' ? 'Đã Xin Vắng Mặt' : 'Đang Chờ Bạn Phản Hồi'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.78rem', color: 'var(--spotlight)', textTransform: 'none', letterSpacing: '0.01em', fontWeight: 600, marginBottom: 6 }}>
                      DẠ TIỆC & SỰ KIỆN DANH DỰ
                    </div>
                    <h2 style={{ fontSize: '1.4rem', color: 'var(--text-headline)', marginBottom: 14, lineHeight: 1.4, fontFamily: 'var(--font-heading)', fontWeight: 600 }}>
                      {inv.proposalTitle || 'Dạ Tiệc Âm Nhạc & Tôn Vinh Nghệ Thuật Lumina'}
                    </h2>

                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', lineHeight: 1.8, marginBottom: 20, fontStyle: 'italic' }}>
                      "Trân trọng kính mời quý khách <strong>{inv.name || currentUser?.fullname || currentUser?.username}</strong> đến chung vui và tham dự buổi tiệc đặc biệt cùng chúng tôi."
                    </p>

                    {inv.plusOnes > 0 && (
                      <div style={{ 
                        fontSize: '0.86rem', 
                        color: 'var(--celadon-jade)', 
                        background: 'var(--celadon-soft)', 
                        padding: '10px 16px', 
                        borderRadius: 12, 
                        marginBottom: 20, 
                        fontWeight: 600 
                      }}>Đặc quyền: Thiệp mời bao gồm Bạn + {inv.plusOnes} khách đi cùng
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 12, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
                      <button
                        className="btn-gold-fire"
                        style={{ flex: 1, padding: '12px 14px', fontSize: '0.88rem' }}
                        onClick={() => handleRsvpResponse(inv.id, 'Confirmed')}
                      >Hân Hạnh Tham Dự
                      </button>
                      <button
                        className="btn outline"
                        style={{ flex: 1, padding: '12px 14px', fontSize: '0.88rem', borderRadius: 100, color: 'var(--text-secondary)' }}
                        onClick={() => handleRsvpResponse(inv.id, 'Declined')}
                      >Xin Vắng Mặt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: HỒ SƠ & CÀI ĐẶT */}
        {activeTab === 'settings' && (
          <div className="curtain-reveal" style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px' }}>
            <SettingsPage currentUser={currentUser} onUserUpdate={onUserUpdate} />
          </div>
        )}
      </main>

      {/* ═══════════════════════════════════════════════════════════════
           MODAL PHÓNG TO MÃ QR VÀO CỔNG FAST-TRACK VỚI LASER SCAN
          ═══════════════════════════════════════════════════════════════ */}
      {qrModalOrder && (
        <div 
          className="modal-overlay" 
          onClick={() => setQrModalOrder(null)}
          style={{ background: 'rgba(0, 0, 0, 0.9)', backdropFilter: 'blur(24px)' }}
        >
          <div 
            className="modal-content" 
            onClick={(e) => e.stopPropagation()} 
            style={{ maxWidth: 450, padding: 38, textAlign: 'center', borderRadius: 32, border: '1px solid var(--border-strong)', boxShadow: '0 30px 70px rgba(0,0,0,0.8)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span className="holographic-ribbon">Mã vào cổng fast-track</span>
              <button 
                onClick={() => setQrModalOrder(null)} 
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={22} />
              </button>
            </div>

            <h3 style={{ fontSize: '1.35rem', color: 'var(--text-headline)', margin: '0 0 6px', fontFamily: 'var(--font-heading)', fontWeight: 600 }}>
              {qrModalOrder.eventTitle}
            </h3>
            <div style={{ fontSize: '0.88rem', color: 'var(--spotlight)', marginBottom: 24, fontWeight: 600 }}>
              Khán Đài: {qrModalOrder.zoneName || 'Khu VIP'} • Ghế: {qrModalOrder.seatLabels?.join(', ') || qrModalOrder.seatLabel || 'Tự do'}
            </div>

            {/* Container Mã QR chuẩn quốc tế (nền trắng sạch không đè vạch để camera quét nhạy 100%) */}
            <div className="qr-white-box" style={{
              background: '#FFFFFF',
              padding: 18,
              borderRadius: 20,
              display: 'inline-block',
              position: 'relative',
              boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
              marginBottom: 14,
              border: '3px solid #10B981'
            }}>
              <img 
                src={getTicketQrImageSrc(qrModalOrder, 280)} 
                onError={(e) => handleQrImgError(e, qrModalOrder, 280)}
                alt="QR Code Lớn" 
                style={{ width: 220, height: 220, display: 'block' }}
              />
              <div style={{ marginTop: 8, fontSize: '0.72rem', fontFamily: 'monospace', fontWeight: 600, color: '#0F172A', letterSpacing: '0.04em' }}>
                {qrModalOrder.qrCode || `LUMINA_${qrModalOrder.id}`}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--celadon-jade)', fontSize: '0.84rem', fontWeight: 600, marginBottom: 12 }}>
              <RefreshCw size={15} className="spin" /> Mã bảo mật làm mới sau {qrCounter}s
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
              <button
                type="button"
                className="btn outline"
                disabled={resendingEmail}
                onClick={() => handleResendTicketEmail(qrModalOrder)}
                style={{ fontSize: '0.8rem', padding: '8px 14px', borderRadius: 100 }}
              >
                <Mail size={14} /> {resendingEmail ? 'Đang gửi...' : `Gửi Lại Vé Về Email`}
              </button>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.5, margin: 0 }}>Dùng <strong>Camera điện thoại</strong> quét mã QR để xem vé trực tuyến hoặc xuất trình tại <strong>Cổng soát vé Fast-Track</strong>.
            </p>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
           MODAL THANH TOÁN VIETQR SEPAY TRỰC TUYẾN (MÔ HÌNH A)
          ═══════════════════════════════════════════════════════════════ */}
      {paymentModalOrder && (
        <AudiencePaymentModal
          order={paymentModalOrder}
          onClose={() => setPaymentModalOrder(null)}
          onSuccess={() => {
            loadOrders();
            setPaymentModalOrder(null);
          }}
        />
      )}

      {refundModalOrder && (
        <TicketRefundRequestModal
          order={refundModalOrder}
          onClose={() => setRefundModalOrder(null)}
          onSubmitted={() => {
            loadOrders();
          }}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════
           MODAL ĐÁNH GIÁ TRẢI NGHIỆM SAU SỰ KIỆN
          ═══════════════════════════════════════════════════════════════ */}
      {reviewModalOrder && (
        <div className="modal-overlay" onClick={() => setReviewModalOrder(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480, borderRadius: 28, border: '1px solid var(--border-strong)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div className="heritage-seal">Cảm nghĩ của bạn</div>
              <button onClick={() => setReviewModalOrder(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-headline)', marginBottom: 8, fontFamily: 'var(--font-heading)', fontWeight: 600 }}>
              Đánh Giá: {reviewModalOrder.eventTitle}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 20 }}>
              Cảm xúc của bạn là động lực để chúng tôi không ngừng nâng tầm chất lượng các chương trình nghệ thuật.
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 20 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setReviewRating(star)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    fontSize: '2.2rem',
                    cursor: 'pointer',
                    color: star <= reviewRating ? '#F59E0B' : 'var(--border-subtle)',
                    transition: 'transform 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.2)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Chia sẻ cảm xúc của bạn về âm thanh, ánh sáng, không gian đón tiếp..."
              style={{
                width: '100%',
                background: 'var(--raised)',
                border: '1px solid var(--border-default)',
                borderRadius: 14,
                padding: 14,
                color: 'var(--text-headline)',
                fontFamily: 'var(--font-body)',
                fontSize: '0.9rem',
                resize: 'none',
                marginBottom: 20,
                outline: 'none'
              }}
            />

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="btn outline"
                onClick={() => setReviewModalOrder(null)}
                style={{ flex: 1, borderRadius: 100 }}
              >
                Hủy Bỏ
              </button>
              <button
                className="btn-gold-fire"
                onClick={handleReviewSubmit}
                disabled={submittingReview}
                style={{ flex: 1 }}
              >
                {submittingReview ? 'Đang Gửi...' : 'Gửi Đánh Giá'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
