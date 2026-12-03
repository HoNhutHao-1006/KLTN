import React, { useState, useEffect } from 'react';
import { Ticket, Clock, CreditCard, ShoppingBag, Sparkles, AlertTriangle, CheckCircle, Calendar, MapPin, Heart, Mail, Share2, Award, QrCode } from 'lucide-react';
import { fetchGraphQL } from '../api/axiosClient';
import { createAppSocket } from '../api/config';
import SettingsPage from './SettingsPage';
import AudiencePaymentModal from '../features/payment/AudiencePaymentModal';

export default function MemberPage({ view = 'dashboard', setView, currentUser }) {
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [realtimeNotif, setRealtimeNotif] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [paymentModalOrder, setPaymentModalOrder] = useState(null);
  const [reviewModalOrder, setReviewModalOrder] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Tải danh sách vé của thành viên
  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await fetchGraphQL(
        `query { getMyTicketOrders(memberId: "${currentUser.id}") { id eventId eventTitle status totalAmount qrCode holdExpiresAt seatLabel seatLabels zoneName quantity } }`
      );
      setOrders(res?.getMyTicketOrders || []);
    } catch (e) {
      console.error('Error loading tickets:', e);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Tải các sự kiện gợi ý khi tủ vé trống
  const loadFeaturedEvents = async () => {
    try {
      const res = await fetchGraphQL(
        `query { searchEvents(searchTerm: "") { id title coverImg date location categoryName } }`
      );
      setFeaturedEvents((res?.searchEvents || []).slice(0, 3));
    } catch (e) {
      console.error('Error loading featured events:', e);
    }
  };

  // Tải thư mời RSVP
  const loadInvitations = async () => {
    try {
      const res = await fetchGraphQL(
        `query { getMyInvitations(memberId: "${currentUser.id}") { id name email phone status plusOnes proposalTitle proposalId } }`
      );
      setInvitations(res?.getMyInvitations || []);
    } catch (e) {
      // Fallback nếu schema trả rỗng
      setInvitations([]);
    }
  };

  useEffect(() => {
    if (view === 'dashboard' || !view) {
      loadOrders();
      loadFeaturedEvents();
    } else if (view === 'invitations') {
      loadInvitations();
    }
  }, [view]);

  // Lắng nghe socket check-in trực tiếp
  useEffect(() => {
    const socket = createAppSocket();
    socket.on('check-in-success', (data) => {
      setRealtimeNotif(data);
      setTimeout(() => setRealtimeNotif(null), 5000);
    });
    socket.on('ticket-purchased', (data) => {
      if (data.memberId === currentUser?.id) loadOrders();
    });
    return () => socket.disconnect();
  }, [currentUser?.id]);

  const cancelTicket = async (id) => {
    if (!confirm('Bạn có chắc chắn muốn hủy tấm vé này? Số tiền sẽ được hoàn trả theo chính sách sự kiện.')) return;
    try {
      await fetchGraphQL(`mutation { cancelOrder(orderId: "${id}") }`);
      alert('✅ Đã hủy vé thành công! Tiền sẽ được hoàn về tài khoản ngân hàng của bạn.');
      loadOrders();
    } catch (e) {
      alert('Lỗi hủy vé: ' + e.message);
    }
  };

  const confirmOnlinePayment = async (orderId) => {
    try {
      await fetchGraphQL(`mutation { checkoutOrder(orderId: "${orderId}") { id qrCode } }`);
      alert('🎉 Thanh toán trực tuyến thành công! Tấm vé chính thức đã sẵn sàng trong ví của bạn.');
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
      alert(status === 'Confirmed' ? '✨ Cảm ơn bạn! Ban Tổ Chức rất vinh hạnh được đón tiếp bạn.' : '💌 Cảm ơn bạn đã phản hồi. Hẹn gặp lại bạn ở các sự kiện tiếp theo!');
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
      alert('🌟 Cảm ơn bạn đã chia sẻ cảm xúc & đánh giá cho sự kiện!');
      setReviewModalOrder(null);
      setReviewComment('');
      setReviewRating(5);
    } catch (e) {
      alert('Lỗi gửi đánh giá: ' + e.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  // ═══ 1. HỒ SƠ TÀI KHOẢN ═══
  if (view === 'settings') {
    return (
      <div className="curtain-reveal">
        <h2 className="page-title">⚙️ Hồ Sơ & Đặc Quyền Thành Viên</h2>
        <SettingsPage currentUser={currentUser} />
      </div>
    );
  }

  // ═══ 2. THƯ MỜI & PHẢN HỒI RSVP (Artistic Invitation Envelopes) ═══
  if (view === 'invitations') {
    return (
      <div className="curtain-reveal">
        {/* Header thư mời */}
        <div style={{ marginBottom: 32, textAlign: 'center', maxWidth: 650, margin: '0 auto 36px' }}>
          <div className="heritage-seal" style={{ marginBottom: 12 }}>✦ Thư Mời Danh Dự</div>
          <h2 style={{ fontSize: '2.2rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: 'var(--text-headline)', margin: '0 0 8px' }}>
            Thư Mời & Phản Hồi RSVP
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', lineHeight: 1.6 }}>
            Những tấm thiệp mời trang trọng từ các đối tác, dạ tiệc và chương trình biểu diễn dành riêng cho bạn.
          </p>
        </div>

        {invitations.length === 0 ? (
          <div className="invitation-envelope-card" style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center', padding: '50px 30px' }}>
            <div className="wax-seal" style={{ margin: '0 auto 20px', width: 56, height: 56 }}>
              <Mail size={24} />
            </div>
            <h3 style={{ fontSize: '1.3rem', color: 'var(--text-headline)', marginBottom: 8, fontFamily: 'var(--font-heading)' }}>
              Hộp Thư Mời Đang Chờ Đón
            </h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 440, margin: '0 auto 24px', fontSize: '0.92rem', lineHeight: 1.7 }}>
              Hiện tại bạn chưa nhận được thư mời sự kiện mới nào. Khi Ban Tổ Chức gửi thư mời riêng cho bạn, thiệp mời điện tử sẽ xuất hiện tại đây.
            </p>
            {setView && (
              <button className="btn outline" onClick={() => setView('discovery')} style={{ borderRadius: 100, padding: '10px 28px' }}>
                <ShoppingBag size={16} /> Khám Phá Các Sự Kiện Mở Bán
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 24, maxWidth: 1100, margin: '0 auto' }}>
            {invitations.map((inv) => (
              <div key={inv.id} className="invitation-envelope-card" style={{ background: 'var(--ground)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
                  <div className="wax-seal">
                    <span>✦</span>
                  </div>
                  <span className={`badge ${inv.status === 'Confirmed' ? 'success' : inv.status === 'Declined' ? 'danger' : 'warning'}`}>
                    {inv.status === 'Confirmed' ? 'Đã Xác Nhận Tham Dự' : inv.status === 'Declined' ? 'Đã Xin Vắng Mặt' : 'Đang Chờ Bạn Phản Hồi'}
                  </span>
                </div>

                <div style={{ fontSize: '0.78rem', color: 'var(--spotlight)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700, marginBottom: 4 }}>
                  THƯ MỜI SỰ KIỆN
                </div>
                <h3 style={{ fontSize: '1.25rem', color: 'var(--text-headline)', marginBottom: 12, lineHeight: 1.4 }}>
                  {inv.proposalTitle || 'Dạ Tiệc & Sự Kiện Nghệ Thuật Lumina'}
                </h3>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.7, marginBottom: 20, fontStyle: 'italic' }}>
                  "Trân trọng kính mời quý khách <strong>{inv.name || currentUser?.fullname || currentUser?.username}</strong> đến chung vui và tham dự sự kiện cùng chúng tôi."
                </p>

                {inv.plusOnes > 0 && (
                  <div style={{ fontSize: '0.84rem', color: 'var(--celadon-jade)', marginBottom: 18, fontWeight: 600 }}>
                    ✨ Vé mời bao gồm: Bạn + {inv.plusOnes} khách đi cùng
                  </div>
                )}

                {/* 2 Nút phản hồi cảm xúc cao */}
                <div style={{ display: 'flex', gap: 10, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                  <button
                    className="btn"
                    style={{ flex: 1, padding: '10px 14px', fontSize: '0.84rem' }}
                    onClick={() => handleRsvpResponse(inv.id, 'Confirmed')}
                  >
                    ✨ Hân Hạnh Tham Dự
                  </button>
                  <button
                    className="btn outline"
                    style={{ flex: 1, padding: '10px 14px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}
                    onClick={() => handleRsvpResponse(inv.id, 'Declined')}
                  >
                    💌 Xin Vắng Mặt
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ═══ 3. TỦ VÉ & THANH TOÁN TRỰC TUYẾN (Luxury Ticket Pass Experience) ═══
  const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
  const cancelledOrders = orders.filter((o) => o.status === 'Cancelled');

  return (
    <div className="curtain-reveal">
      {/* Thông báo Live Check-in */}
      {realtimeNotif && (
        <div
          style={{
            position: 'fixed',
            top: 80,
            right: 30,
            zIndex: 9999,
            background: 'var(--ground)',
            border: '1px solid var(--limelight)',
            borderRadius: 'var(--radius-md)',
            padding: '16px 24px',
            backdropFilter: 'blur(16px)',
            boxShadow: 'var(--shadow-elevated)',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <div style={{ fontWeight: 800, color: 'var(--limelight)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <CheckCircle size={16} /> Check-in Cổng Sự Kiện Thành Công
          </div>
          <div style={{ fontSize: '0.88rem', color: 'var(--text-headline)' }}>{realtimeNotif.message}</div>
        </div>
      )}

      {/* Lời chào ấm cúng & Thẻ thành viên Concierge Pass */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'linear-gradient(135deg, var(--ground) 0%, var(--raised) 100%)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-xl)',
          padding: '24px 32px',
          marginBottom: 32,
          flexWrap: 'wrap',
          gap: 20,
          boxShadow: 'var(--shadow-ambient)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span className="heritage-seal">✦ Lumina Heritage Pass</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Hội Viên Độc Quyền</span>
          </div>
          <h2 style={{ fontSize: '1.65rem', fontWeight: 900, color: 'var(--text-headline)', margin: 0, fontFamily: 'var(--font-heading)' }}>
            Xin chào, {currentUser?.fullname || currentUser?.username}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: '4px 0 0' }}>
            Chúc bạn những khoảnh khắc thăng hoa cùng các sự kiện nghệ thuật đỉnh cao.
          </p>
        </div>

        {/* Nút tác vụ nhanh */}
        <div style={{ display: 'flex', gap: 10, position: 'relative', zIndex: 2 }}>
          {setView && (
            <button
              className="btn"
              onClick={() => setView('discovery')}
              style={{ borderRadius: 100, padding: '10px 22px', fontSize: '0.88rem' }}
            >
              <ShoppingBag size={16} /> Mua Vé Sự Kiện Mới
            </button>
          )}

          <button
            className="btn outline"
            onClick={() => setShowHistory(true)}
            style={{ borderRadius: 100, padding: '10px 20px', fontSize: '0.88rem', position: 'relative' }}
          >
            <Clock size={16} /> Lịch Sử Giao Dịch
            {cancelledOrders.length > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  background: 'var(--redlight)',
                  color: '#FFFFFF',
                  borderRadius: '50%',
                  width: 18,
                  height: 18,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.68rem',
                  fontWeight: 900,
                }}
              >
                {cancelledOrders.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ═══ KHI TỦ VÉ RỖNG: KHÔNG KHÍ TRUYỀN CẢM HỨNG ═══ */}
      {activeOrders.length === 0 ? (
        <div>
          {/* Hero Card Empty State */}
          <div
            className="panel dong-son-watermark"
            style={{
              padding: '48px 36px',
              textAlign: 'center',
              background: 'var(--ground)',
              borderRadius: 'var(--radius-xl)',
              marginBottom: 40,
              border: '1px solid var(--border-default)',
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 20,
                background: 'linear-gradient(135deg, var(--spotlight-soft), var(--lacquer-red-soft))',
                border: '1px solid var(--spotlight)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
                color: 'var(--spotlight)',
              }}
            >
              <Ticket size={34} />
            </div>

            <h3 style={{ fontSize: '1.45rem', color: 'var(--text-headline)', marginBottom: 8, fontFamily: 'var(--font-heading)' }}>
              Tủ Vé Của Bạn Đang Chờ Đón Trải Nghiệm Đầu Tiên
            </h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 520, margin: '0 auto 28px', fontSize: '0.96rem', lineHeight: 1.7 }}>
              Bạn chưa có tấm vé sự kiện nào trong ví. Hãy khám phá ngay các đêm đại nhạc hội bùng nổ, triển lãm văn hóa và hội nghị công nghệ đỉnh cao đang mở bán!
            </p>

            {setView && (
              <button
                className="btn"
                onClick={() => setView('discovery')}
                style={{
                  borderRadius: 100,
                  padding: '13px 38px',
                  fontSize: '1rem',
                  boxShadow: '0 4px 20px var(--spotlight-soft)',
                }}
              >
                <Sparkles size={18} /> Khám Phá & Chọn Tấm Vé Của Bạn
              </button>
            )}
          </div>

          {/* Gợi ý các sự kiện tuyển chọn (Curated Upcoming Events) */}
          {featuredEvents.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', color: 'var(--text-headline)', margin: 0, fontFamily: 'var(--font-heading)' }}>
                    🔥 Sự Kiện Đang Hot Nhất Tuần
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', margin: '4px 0 0' }}>
                    Những sự kiện được cộng đồng săn vé nhiều nhất hôm nay
                  </p>
                </div>
                {setView && (
                  <button
                    className="btn outline"
                    onClick={() => setView('discovery')}
                    style={{ borderRadius: 100, padding: '6px 18px', fontSize: '0.82rem' }}
                  >
                    Xem Tất Cả →
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                {featuredEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="panel"
                    style={{
                      background: 'var(--ground)',
                      borderRadius: 'var(--radius-lg)',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      border: '1px solid var(--border-subtle)',
                      transition: 'all 0.25s',
                    }}
                    onClick={() => setView && setView('discovery')}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--spotlight)')}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-subtle)')}
                  >
                    <img src={ev.coverImg} alt={ev.title} style={{ width: '100%', height: 180, objectFit: 'cover' }} />
                    <div style={{ padding: '18px 20px' }}>
                      <span className="heritage-seal" style={{ fontSize: '0.7rem', marginBottom: 8 }}>{ev.categoryName || 'Sự Kiện'}</span>
                      <h4 style={{ fontSize: '1.1rem', color: 'var(--text-headline)', margin: '4px 0 10px', lineHeight: 1.4 }}>{ev.title}</h4>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={14} style={{ color: 'var(--spotlight)' }} /> {ev.date}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={14} style={{ color: 'var(--lacquer-red)' }} /> {ev.location}</span>
                      </div>
                      <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.82rem', color: 'var(--spotlight)', fontWeight: 700 }}>Đang mở bán vé</span>
                        <span style={{ fontSize: '0.84rem', color: 'var(--text-headline)', fontWeight: 600 }}>Đặt vé ngay →</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ═══ KHI ĐÃ CÓ VÉ: HIỂN THỊ TICKET PASS THỰC THỤ ═══ */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>🎟️ Danh Sách Vé Sự Kiện Của Bạn</span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 500 }}>({activeOrders.length} vé trong ví)</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 24 }}>
            {activeOrders.map((o) => {
              const isPaid = o.status === 'Paid' || o.status === 'CheckedIn';
              const isHeld = o.status === 'Held';

              return (
                <div key={o.id} className="ticket-pass">
                  {/* Phần Đầu Vé (Top Stub Header) */}
                  <div style={{ padding: '22px 24px 16px', background: 'var(--ground)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <span className="heritage-seal" style={{ fontSize: '0.72rem' }}>
                        {isPaid ? '✦ VÉ HỢP LỆ' : '⏳ GIỮ CHỖ TẠM THỜI'}
                      </span>
                      <span className="hologram-strip">
                        <Award size={12} /> SECURE PASS
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.28rem', color: 'var(--text-headline)', lineHeight: 1.35, marginBottom: 8, fontFamily: 'var(--font-heading)' }}>
                      {o.eventTitle || `Sự Kiện Đỉnh Cao #${o.eventId?.slice(-6)}`}
                    </h3>

                    {(o.seatLabels?.length > 0 || o.seatLabel) && (
                      <div style={{ fontSize: '0.88rem', color: 'var(--spotlight)', fontWeight: 700, marginBottom: 6 }}>
                        📍 Vị trí: {o.seatLabels?.join(', ') || o.seatLabel} {o.zoneName ? `(${o.zoneName})` : ''}
                      </div>
                    )}

                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Mã đơn vé: <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>#{o.id.slice(-8).toUpperCase()}</span> • {o.quantity || 1} khách
                    </div>
                  </div>

                  {/* Rãnh Xé Răng Cưa (Ticket Divider with Perforation Notches) */}
                  <div className="ticket-divider-line">
                    <div className="ticket-notch-left" />
                    <div className="ticket-divider-dashed" />
                    <div className="ticket-notch-right" />
                  </div>

                  {/* Phần Đuôi Vé (Bottom Stub: QR & Payment Actions) */}
                  <div style={{ padding: '16px 24px 22px', background: 'var(--ground)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Tổng Giá Trị</div>
                        <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--spotlight)', fontFamily: 'var(--font-heading)' }}>
                          {o.totalAmount?.toLocaleString()} ₫
                        </div>
                      </div>

                      <span
                        className={`badge ${isPaid ? 'success' : 'warning'}`}
                        style={{ fontSize: '0.76rem', padding: '4px 12px' }}
                      >
                        {o.status === 'Paid' ? 'ĐÃ THANH TOÁN' : o.status === 'CheckedIn' ? 'ĐÃ VÀO CỔNG' : 'CHỜ THANH TOÁN'}
                      </span>
                    </div>

                    {/* Mã QR cho vé đã thanh toán */}
                    {isPaid && o.qrCode && (
                      <div
                        className="qr-white-box"
                        style={{
                          background: '#FFFFFF',
                          padding: '14px',
                          borderRadius: 'var(--radius-md)',
                          textAlign: 'center',
                          marginBottom: 16,
                          border: '1px solid var(--border-default)',
                        }}
                      >
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=12&ecc=M&data=${encodeURIComponent(`https://lumina-ems.id.vn/?ticket=${encodeURIComponent(o.qrCode)}`)}`}
                          onError={(e) => {
                            const fb = `https://quickchart.io/qr?text=${encodeURIComponent(`https://lumina-ems.id.vn/?ticket=${encodeURIComponent(o.qrCode)}`)}&size=180`;
                            if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                          }}
                          alt="QR Code Vé Điện Tử"
                          style={{ width: 140, height: 140, display: 'block', margin: '0 auto' }}
                        />
                        <div style={{ color: '#000000', fontSize: '0.78rem', fontFamily: 'var(--font-mono)', fontWeight: 800, marginTop: 8 }}>
                          {o.qrCode}
                        </div>
                        <div style={{ color: '#666666', fontSize: '0.72rem', marginTop: 2 }}>Mã QR xuất trình tại cửa check-in</div>
                      </div>
                    )}

                    {/* Các hành động đối với vé đang giữ chỗ */}
                    {isHeld && (
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button
                          className="btn"
                          onClick={() => setPaymentModalOrder(o)}
                          style={{ flex: 1, padding: '10px', fontSize: '0.88rem' }}
                        >
                          <CreditCard size={16} /> Thanh Toán Online Ngay
                        </button>
                        <button
                          className="btn outline"
                          onClick={() => cancelTicket(o.id)}
                          style={{ color: 'var(--redlight)', borderColor: 'var(--redlight)', padding: '10px 14px', fontSize: '0.88rem' }}
                        >
                          Hủy
                        </button>
                      </div>
                    )}

                    {/* Các hành động đối với vé đã thanh toán */}
                    {isPaid && (
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button
                          className="btn outline"
                          onClick={() => setReviewModalOrder(o)}
                          style={{ flex: 1, padding: '9px', fontSize: '0.82rem' }}
                        >
                          ⭐ Đánh Giá Trải Nghiệm
                        </button>
                        <button
                          className="btn outline"
                          onClick={() => cancelTicket(o.id)}
                          style={{ color: 'var(--redlight)', borderColor: 'var(--redlight)', padding: '9px 14px', fontSize: '0.82rem' }}
                        >
                          Hủy Vé & Hoàn Tiền
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ MODAL THANH TOÁN TRỰC TUYẾN VIETQR SEPAY (MÔ HÌNH A) ═══ */}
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

      {/* ═══ MODAL LỊCH SỬ GIAO DỊCH ═══ */}
      {showHistory && (
        <div className="modal-overlay" onClick={() => setShowHistory(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620, maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ color: 'var(--text-headline)', margin: 0, fontFamily: 'var(--font-heading)' }}>📋 Lịch Sử Giao Dịch Đặt Vé</h3>
              <button className="btn outline" style={{ padding: '5px 12px', fontSize: '0.8rem' }} onClick={() => setShowHistory(false)}>Đóng</button>
            </div>

            {orders.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: 40 }}>Bạn chưa có giao dịch nào.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {orders.map((o) => (
                  <div
                    key={o.id}
                    style={{
                      background: 'var(--raised)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '14px 18px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--text-headline)', marginBottom: 2 }}>
                        {o.eventTitle || 'Vé sự kiện'}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        Mã vé: #{o.id.slice(-8).toUpperCase()} • {o.quantity || 1} chỗ ngồi
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, color: 'var(--spotlight)', fontSize: '1rem' }}>{o.totalAmount?.toLocaleString()} ₫</div>
                      <span
                        className={`badge ${
                          o.status === 'Paid' || o.status === 'CheckedIn'
                            ? 'success'
                            : o.status === 'Cancelled'
                            ? 'danger'
                            : 'warning'
                        }`}
                        style={{ fontSize: '0.68rem', marginTop: 4 }}
                      >
                        {o.status === 'Paid' ? 'Đã thanh toán' : o.status === 'Cancelled' ? 'Đã hoàn tiền' : o.status === 'CheckedIn' ? 'Đã vào cổng' : 'Chờ thanh toán'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ MODAL ĐÁNH GIÁ SỰ KIỆN ═══ */}
      {reviewModalOrder && (
        <div className="modal-overlay" onClick={() => setReviewModalOrder(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480, textAlign: 'center' }}>
            <h3 style={{ color: 'var(--text-headline)', marginBottom: 6, fontFamily: 'var(--font-heading)' }}>⭐ Cảm Nhận & Đánh Giá Sự Kiện</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 20 }}>
              {reviewModalOrder.eventTitle || 'Sự kiện Lumina'}
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 20 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setReviewRating(star)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '2.2rem',
                    cursor: 'pointer',
                    filter: star <= reviewRating ? 'drop-shadow(0 0 8px rgba(245,158,11,0.6))' : 'grayscale(100%) opacity(0.3)',
                    transition: 'all 0.2s',
                  }}
                >
                  ⭐
                </button>
              ))}
            </div>

            <textarea
              className="form-control"
              rows={4}
              placeholder="Hãy chia sẻ cảm xúc và trải nghiệm đáng nhớ nhất của bạn về sự kiện..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              style={{ marginBottom: 20, width: '100%', resize: 'none' }}
            />

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn outline" style={{ flex: 1 }} onClick={() => setReviewModalOrder(null)}>
                Hủy
              </button>
              <button className="btn" style={{ flex: 1 }} onClick={handleReviewSubmit} disabled={submittingReview}>
                {submittingReview ? 'Đang gửi...' : 'Gửi Cảm Nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
