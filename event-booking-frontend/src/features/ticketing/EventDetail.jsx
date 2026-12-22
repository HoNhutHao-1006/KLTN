import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, ExternalLink, Share2, FileText, Copy, Check, RefreshCw } from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import { createAppSocket } from '../../api/config';
import SeatMapUI from './SeatMapUI';
import ThemeToggle from '../../components/common/ThemeToggle';
import EventDetailInfoTab from './EventDetailInfoTab';

const IconFB = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>;

// Wedding showcase photos
const WEDDING_GALLERY = [
  { src: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=600&fit=crop', caption: 'Không gian tiệc cưới sang trọng' },
  { src: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&fit=crop', caption: 'Trang trí bàn tiệc hoàng gia' },
  { src: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=600&fit=crop', caption: 'Hoa cưới & Backdrop' },
  { src: 'https://images.unsplash.com/photo-1532712938310-34cb3982ef74?w=600&fit=crop', caption: 'Lễ đường outdoor' },
  { src: 'https://images.unsplash.com/photo-1507504031003-b417219a0fde?w=600&fit=crop', caption: 'Không gian lãng mạn' },
  { src: 'https://images.unsplash.com/photo-1549611016-3a70d82b5040?w=600&fit=crop', caption: 'Đêm tiệc ánh nến' },
];
const WEDDING_MENU = [
  { name: 'Khai vị — Súp bào ngư vi cá', desc: 'Súp bào ngư nấu với vi cá, nấm đông cô, hạt sen' },
  { name: 'Món 1 — Tôm hùm sốt bơ tỏi', desc: 'Tôm hùm Alaska nướng bơ tỏi, rau măng tây Úc' },
  { name: 'Món 2 — Bò Wagyu A5 áp chảo', desc: 'Bò Wagyu Nhật grade A5, sốt tiêu đen truffle' },
  { name: 'Món 3 — Cá chẽm hấp Hồng Kông', desc: 'Cá chẽm tươi hấp xì dầu, hành gừng phi thơm' },
  { name: 'Tráng miệng — Bánh cưới 5 tầng', desc: 'Bánh cưới fondant 5 tầng, kem vanilla Madagascar' },
];
const WEDDING_PROGRAMS = [
  { time: '17:00', title: 'Đón khách — Cocktail Reception', icon: '' },
  { time: '18:00', title: 'Lễ cưới chính — Nghi thức trao nhẫn', icon: '' },
  { time: '18:30', title: 'Biểu diễn nhạc sống — Ban nhạc Jazz', icon: '' },
  { time: '19:00', title: 'Tiệc chính — 5-Course Dinner', icon: '' },
  { time: '20:00', title: 'Chương trình nghệ thuật — Múa đương đại', icon: '' },
  { time: '20:30', title: 'Cắt bánh cưới & Toast', icon: '' },
  { time: '21:00', title: 'DJ Party & Khiêu vũ', icon: '' },
];
const WEDDING_EFFECTS = [
  { name: 'Pháo hoa lạnh Indoor', desc: 'Hệ thống 12 cột pháo hoa lạnh sparkular, an toàn trong nhà, hiệu ứng tia sáng 3m', img: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=300&fit=crop' },
  { name: 'Khói sân khấu CO2', desc: 'Máy tạo khói CO2 jet, hiệu ứng khói dày phủ mặt đất tạo không gian mơ màng', img: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&fit=crop' },
  { name: 'LED Mapping 3D', desc: 'Màn hình LED P2.5 cong 180° kết hợp projection mapping tạo không gian 3D immersive', img: 'https://images.unsplash.com/photo-1563770660941-10a63607713a?w=300&fit=crop' },
  { name: 'Laser Show & Hologram', desc: 'Hệ thống laser RGB 20W kết hợp hologram fan tạo hình ảnh 3D trên không', img: 'https://images.unsplash.com/photo-1504509546545-e000b4a62425?w=300&fit=crop' },
];

export default function EventDetail({ eventId, onBack, onPaymentSuccess, currentUser }) {
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [holdTimer, setHoldTimer] = useState(null);
  const [seatHoldMinutes, setSeatHoldMinutes] = useState(10);
  const [cart, setCart] = useState(null);
  const [sepayPayment, setSepayPayment] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');
  const [showPaymentQR, setShowPaymentQR] = useState(false);
  const [paying, setPaying] = useState(false);
  const [activeTab, setActiveTab] = useState('default');
  const [eventContracts, setEventContracts] = useState([]);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const loadEventDetail = (preserveTab = false) =>
      fetchGraphQL(`query { getEventDetail(id: "${eventId}") { id title description date coverImg location venueName venueCapacity status eventType ticketingEnabled categoryName doorsOpenTime startTime endTime salesPostContent ticketTiers { id tierName price originalPrice discountPercent discountRule availableQuantity totalQuantity } } }`)
        .then(res => {
          if (!res?.getEventDetail) {
            if (!preserveTab) setError('Không tìm thấy thông tin sự kiện.');
            return;
          }
          setEvent(res.getEventDetail);
          if (!preserveTab) {
            const cat = (res.getEventDetail?.categoryName || '').toLowerCase();
            const isWedding = cat.includes('cưới') || cat.includes('wedding');
            if (currentUser?.role === 'EMPLOYEE') {
              setActiveTab('info');
            } else {
              setActiveTab(isWedding ? 'gallery' : (res.getEventDetail?.ticketingEnabled ? 'seats' : 'info'));
            }
          }
        })
        .catch(err => {
          if (!preserveTab) setError(err.message || 'Lỗi khi tải chi tiết sự kiện');
        })
        .finally(() => {
          if (!preserveTab) setLoading(false);
        });

    loadEventDetail(false);

    fetchGraphQL(`query { getContractsByEvent(eventId: "${eventId}") { id details totalAmount status createdAt } }`)
      .then(res => setEventContracts(res.getContractsByEvent || [])).catch(() => {});
    fetchGraphQL(`query { getEventReviews(eventId: "${eventId}") { id rating comment memberName createdAt } }`)
      .then(res => setReviews(res.getEventReviews || [])).catch(() => {});
    fetchGraphQL(`query { getSeatHoldConfig { seatHoldMinutes seatHoldSeconds } }`)
      .then(res => {
        if (res?.getSeatHoldConfig?.seatHoldMinutes) {
          setSeatHoldMinutes(res.getSeatHoldConfig.seatHoldMinutes);
        }
      }).catch(() => {});
    const pricingSocket = createAppSocket();
    pricingSocket.on('ticket-pricing-updated', (payload) => {
      if (String(payload?.eventId) === String(eventId)) {
        loadEventDetail(true);
      }
    });
    return () => pricingSocket.disconnect();
  }, [eventId, currentUser]);

  useEffect(() => {
    let t = null;
    if (holdTimer > 0) t = setInterval(() => setHoldTimer(h => h - 1), 1000);
    else if (holdTimer === 0 && cart) { alert('Phiên giữ chỗ đã hết hạn!'); setCart(null); setSepayPayment(null); setShowPaymentQR(false); }
    return () => clearInterval(t);
  }, [holdTimer, cart]);

  // Tự động lắng nghe xác nhận thanh toán SePay (kết hợp Socket.IO thời gian thực & đối soát 3 giây/lần)
  useEffect(() => {
    if (!showPaymentQR || !cart?.id || !sepayPayment) return;
    let stopped = false;

    const finishSepaySuccess = () => {
      if (stopped) return;
      stopped = true;
      setShowPaymentQR(false);
      setCart(null);
      setSepayPayment(null);
      setPaymentStatusMsg('');
      alert('SePay đã tự động xác nhận chuyển khoản thành công! Vé QR điện tử đã có trong Tủ vé và gửi về email của bạn.');
      if (onPaymentSuccess) onPaymentSuccess();
      else onBack();
    };

    const socket = createAppSocket();
    socket.on('sepay-payment-confirmed', (payload) => {
      if (
        String(payload?.orderId) === String(cart.id) ||
        (sepayPayment?.noiDungChuyenKhoan && payload?.maThanhToan === sepayPayment.noiDungChuyenKhoan)
      ) {
        finishSepaySuccess();
      }
    });

    const poll = setInterval(async () => {
      if (stopped) return;
      try {
        const res = await fetchGraphQL(
          `query KiemTraDon($orderId: ID!) { trangThaiThanhToanDon(orderId: $orderId) { trangThai } }`,
          { orderId: cart.id }
        );
        const st = res?.trangThaiThanhToanDon?.trangThai || res?.data?.trangThaiThanhToanDon?.trangThai;
        if (st === 'DA_THANH_TOAN') {
          clearInterval(poll);
          finishSepaySuccess();
        } else if (st === 'CAN_XU_LY') {
          setPaymentStatusMsg('Hệ thống ghi nhận số tiền chuyển khoản chênh lệch so với đơn vé. Bộ phận Kế toán đang kiểm tra xử lý.');
        }
      } catch (_) {}
    }, 3000);

    return () => {
      stopped = true;
      clearInterval(poll);
      socket.disconnect();
    };
  }, [showPaymentQR, cart?.id, sepayPayment, onPaymentSuccess, onBack]);

  const handleOrderHeld = async (order) => {
    setCart(order);
    setSepayPayment(null);
    setPaymentStatusMsg('');
    setShowPaymentQR(true);
    const initialSeconds = (typeof order?.remainingHoldSeconds === 'number' && order.remainingHoldSeconds > 0)
      ? order.remainingHoldSeconds
      : ((typeof order?.holdDurationSeconds === 'number' && order.holdDurationSeconds > 0)
          ? order.holdDurationSeconds
          : seatHoldMinutes * 60);
    setHoldTimer(initialSeconds);
    // Tạo phiên thanh toán VietQR động qua SePay (đồng bộ đúng thời hạn giữ ghế mà Admin cấu hình)
    try {
      const res = await fetchGraphQL(`
        mutation TaoThanhToan($orderId: ID!) {
          taoThanhToanVe(orderId: $orderId) {
            intentId
            orderId
            soTien
            nganHang
            soTaiKhoan
            tenChuTaiKhoan
            noiDungChuyenKhoan
            hetHanLuc
            conLaiGiay
            thoiGianGiuPhut
            duongDanAnhQr
            trangThai
          }
        }
      `, { orderId: order.id });
      const info = res?.taoThanhToanVe || res?.data?.taoThanhToanVe;
      if (info) {
        setSepayPayment(info);
        if (typeof info.thoiGianGiuPhut === 'number' && info.thoiGianGiuPhut > 0) {
          setSeatHoldMinutes(info.thoiGianGiuPhut);
        }
        if (typeof info.conLaiGiay === 'number' && info.conLaiGiay > 0) {
          setHoldTimer(info.conLaiGiay);
        } else if (info.hetHanLuc) {
          const remain = Math.max(1, Math.floor((new Date(info.hetHanLuc).getTime() - Date.now()) / 1000));
          setHoldTimer(remain);
        }
      }
    } catch (err) {
      console.warn('[SePay Init Warning]:', err?.message);
    }
  };

  const handleCopyPaymentField = (value, key) => {
    if (!value) return;
    navigator.clipboard.writeText(String(value));
    setCopiedCode(key);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const confirmPayment = async () => {
    setPaying(true);
    setPaymentStatusMsg('');
    try {
      if (sepayPayment && cart?.id) {
        const res = await fetchGraphQL(
          `query KiemTraDon($orderId: ID!) { trangThaiThanhToanDon(orderId: $orderId) { trangThai } }`,
          { orderId: cart.id }
        );
        const currentStatus = res?.trangThaiThanhToanDon?.trangThai || res?.data?.trangThaiThanhToanDon?.trangThai;
        if (currentStatus === 'DA_THANH_TOAN') {
          setShowPaymentQR(false);
          setCart(null);
          setSepayPayment(null);
          setPaying(false);
          alert('Thanh toán SePay thành công! Vé QR điện tử đã được lưu vào Tủ vé và gửi về email của bạn.');
          if (onPaymentSuccess) onPaymentSuccess();
          else onBack();
          return;
        }
        if (currentStatus === 'CAN_XU_LY') {
          setPaymentStatusMsg('Giao dịch có chênh lệch số tiền và đã chuyển vào hàng chờ Kế toán đối soát.');
          setPaying(false);
          return;
        }
        setPaymentStatusMsg(`Đang chờ thông báo biến động số dư từ SePay cho nội dung "${sepayPayment.noiDungChuyenKhoan}". Hệ thống sẽ tự động xuất vé ngay khi tiền vào tài khoản.`);
        setPaying(false);
        return;
      }

      await fetchGraphQL(`mutation { checkoutOrder(orderId: "${cart.id}") { id qrCode } }`);
      setShowPaymentQR(false); setCart(null); setSepayPayment(null); setPaying(false);
      alert('Thanh toán thành công! Vé QR điện tử đã được lưu vào Tủ vé và gửi về email của bạn.');
      if (onPaymentSuccess) onPaymentSuccess();
      else onBack();
    } catch (e) { alert('' + e.message); setPaying(false); }
  };

  if (loading) return <div style={{ padding: 80, textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải dữ liệu sự kiện...</div>;
  if (error || !event) return (
    <div style={{ padding: 80, textAlign: 'center' }}>
      <span style={{ display: "none" }} />
      <h3 style={{ marginBottom: 16 }}>{error || 'Sự kiện không tồn tại hoặc đã bị xóa.'}</h3>
      <button className="btn" onClick={onBack}>← Quay lại</button>
    </div>
  );

  const catName = (event.categoryName || '').toLowerCase();
  const isWedding = catName.includes('cưới') || catName.includes('wedding');
  const isTicketable = event.ticketingEnabled && !isWedding;

  const amount = cart ? cart.totalAmount : 0;
  const description = cart ? `Thanhtoanve${cart.id.slice(-6)}` : '';
  const vietQRUrl = `https://img.vietqr.io/image/MB-0974174376-compact2.png?amount=${amount}&addInfo=${description}&accountName=${encodeURIComponent('HO NHUT HAO')}`;
  const mapQuery = encodeURIComponent(event.location + ', Việt Nam');

  // Build tabs based on event type
  const tabs = [];
  if (currentUser?.role !== 'EMPLOYEE') {
    if (isWedding) {
      tabs.push({ key: 'gallery', label: 'Album Ảnh' });
      tabs.push({ key: 'menu', label: 'Thực Đơn' });
      tabs.push({ key: 'program', label: 'Chương Trình' });
      tabs.push({ key: 'effects', label: 'Kỹ Xảo' });
    } else if (isTicketable) {
      tabs.push({ key: 'seats', label: 'Chọn Ghế & Đặt Vé' });
    }
    tabs.push({ key: 'info', label: 'Thông Tin Chi Tiết' });
    tabs.push({ key: 'reviews', label: 'Đánh Giá' });
    tabs.push({ key: 'contracts', label: `Hợp Đồng (${eventContracts.length})` });
    tabs.push({ key: 'map', label: 'Bản Đồ' });
  }

  return (
    <div style={{ height: '100vh', overflowY: 'auto', background: 'var(--canvas)' }}>
      {/* Topbar */}
      <div className="event-detail-topbar" style={{
        height: 56,
        background: 'var(--glass-bg)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 40px',
        borderBottom: '1px solid var(--border-default)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: 'var(--shadow-ambient)'
      }}>
        <button className="btn outline" style={{ padding: '6px 14px', fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: '0.86rem', whiteSpace: 'nowrap' }} onClick={onBack}>
          ← Quay lại
        </button>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <ThemeToggle variant="pill" showLabel={false} />
          <div className="event-detail-share-label" style={{ width: 1, height: 20, background: 'var(--border-subtle)' }} />
          <span className="event-detail-share-label" style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}><Share2 size={14} style={{ display: 'inline', marginRight: 4 }} />Chia sẻ:</span>
          <button onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`, '_blank')} style={{ background: '#4267B2', border: 'none', color: '#fff', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}><IconFB /> <span className="event-detail-share-label">Facebook</span></button>
        </div>
      </div>

      {/* Hero */}
      <div className="event-detail-hero" style={{ height: 360, background: `url(${event.coverImg}) center/cover`, position: 'relative' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.2) 20%, var(--canvas) 100%)' }} />
        <div className="event-detail-hero-content" style={{ position: 'absolute', bottom: 28, left: 60, right: 60 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <span className="heritage-seal">{event.categoryName || event.eventType}</span>
            {isTicketable && <span className="badge success">Đang mở bán</span>}
            {isWedding && <span className="badge" style={{ background: 'var(--lacquer-red-soft)', color: 'var(--lacquer-red)', border: '1px solid var(--lacquer-red)' }}>Tiệc Cưới Hoàng Gia</span>}
          </div>
          <h1 style={{ fontSize: 'clamp(1.45rem, 4vw, 3rem)', fontFamily: 'var(--font-heading)', fontWeight: 600, lineHeight: 1.18, marginBottom: 12, color: 'var(--text-headline)' }}>{event.title}</h1>
          <div style={{ display: 'flex', gap: 16, color: 'var(--text-secondary)', flexWrap: 'wrap', fontSize: '0.9rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={15} style={{ color: 'var(--spotlight)', flexShrink: 0 }} /> {new Date(event.date).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={15} style={{ color: 'var(--lacquer-red)', flexShrink: 0 }} /> {event.location}</span>
          </div>
        </div>
      </div>

      {/* Tab Nav */}
      {tabs.length > 0 && (
        <div className="event-detail-tabs" style={{ display: 'flex', gap: 0, padding: '0 40px', background: 'var(--glass-bg)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border-default)', position: 'sticky', top: 56, zIndex: 50, overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          {tabs.map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              style={{
                padding: '14px 22px',
                background: 'transparent',
                border: 'none',
                borderBottom: `3px solid ${activeTab === t.key ? 'var(--spotlight)' : 'transparent'}`,
                color: activeTab === t.key ? 'var(--spotlight)' : 'var(--text-secondary)',
                cursor: 'pointer',
                fontFamily: 'var(--font-heading)',
                fontWeight: activeTab === t.key ? 800 : 600,
                fontSize: '0.88rem',
                transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
                whiteSpace: 'nowrap'
              }}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* ═══ WEDDING TABS ═══ */}
      {activeTab === 'gallery' && isWedding && (
        <div style={{ padding: '40px 60px' }}>
          <h2 className="page-title">Album Ảnh Tiệc Cưới</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {WEDDING_GALLERY.map((p, i) => (
              <div key={i} style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid #333', position: 'relative' }}>
                <img src={p.src} alt={p.caption} style={{ width: '100%', height: 220, objectFit: 'cover', display: 'block' }} />
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent, rgba(0,0,0,0.8))', padding: '20px 16px 12px', fontWeight: 600, fontSize: '0.9rem' }}>{p.caption}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'menu' && isWedding && (
        <div style={{ padding: '40px 60px', maxWidth: 800, margin: '0 auto' }}>
          <h2 className="page-title">Thực Đơn Tiệc Cưới — 5 Course Dinner</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {WEDDING_MENU.map((m, i) => (
              <div key={i} className="panel" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--raised)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem', fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--spotlight)', flexShrink: 0 }}>{i + 1}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '1.02rem' }}>{m.name}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 4 }}>{m.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'program' && isWedding && (
        <div style={{ padding: '40px 60px', maxWidth: 800, margin: '0 auto' }}>
          <h2 className="page-title">Chương Trình & Tiết Mục</h2>
          <div style={{ position: 'relative', paddingLeft: 40 }}>
            <div style={{ position: 'absolute', left: 15, top: 0, bottom: 0, width: 1, background: 'var(--border-default)' }} />
            {WEDDING_PROGRAMS.map((p, i) => (
              <div key={i} style={{ display: 'flex', gap: 20, marginBottom: 24, position: 'relative' }}>
                <div style={{ position: 'absolute', left: -34, width: 30, height: 30, borderRadius: '50%', background: 'var(--bg-main)', border: '2px solid var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem' }}>{p.icon}</div>
                <div className="panel" style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontWeight: 600, fontFamily: 'Outfit', fontSize: '1.05rem' }}>{p.title}</div>
                    <span className="badge blue">{p.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'effects' && isWedding && (
        <div style={{ padding: '40px 60px' }}>
          <h2 className="page-title">Kỹ Thuật & Kỹ Xảo Đặc Biệt</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
            {WEDDING_EFFECTS.map((e, i) => (
              <div key={i} className="panel" style={{ display: 'flex', gap: 20, overflow: 'hidden' }}>
                <img src={e.img} alt={e.name} style={{ width: 120, height: 100, objectFit: 'cover', borderRadius: 12, flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '1.05rem', fontFamily: 'Outfit', marginBottom: 6 }}>{e.name}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>{e.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ TICKETING TAB (only for music/non-wedding) ═══ */}
      {activeTab === 'seats' && isTicketable && (
        !cart || !showPaymentQR ? (
          <SeatMapUI eventId={event.id} event={event} currentUser={currentUser} onSeatHeld={handleOrderHeld} seatHoldMinutes={seatHoldMinutes} />
        ) : (
          <div style={{ maxWidth: 520, margin: '32px auto', padding: '0 16px' }}>
            <div style={{ background: 'var(--surface-card)', border: '1px solid var(--border-default)', borderRadius: 20, padding: '28px 22px', textAlign: 'center', boxShadow: 'var(--shadow-elevated)' }}>
              <h3 style={{ color: 'var(--warning)', margin: 0 }}>Phiên Giữ Ghế</h3>
              <div style={{ fontSize: '3rem', fontWeight: 600, color: 'var(--warning)', margin: '8px 0' }}>
                {Math.floor(holdTimer / 60)}:{(holdTimer % 60).toString().padStart(2, '0')}
              </div>
              {(cart.seatLabels?.length > 0 || cart.seatLabel) && (
                <div style={{ background: 'rgba(2, 132, 199, 0.08)', border: `1px solid ${cart.zoneColor || 'var(--spotlight)'}`, borderRadius: 12, padding: '10px 16px', margin: '0 0 16px', fontSize: '1rem', fontWeight: 600, color: 'var(--text-headline)' }}>{cart.quantity > 1 ? `${cart.quantity} Ghế` : 'Ghế'}: <span style={{ color: 'var(--spotlight)' }}>{cart.seatLabels?.join(', ') || cart.seatLabel}</span> — {cart.zoneName}
                </div>
              )}
              {sepayPayment && (
                <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: 10, padding: '10px 12px', marginBottom: 14, fontSize: '0.82rem', color: '#34D399', fontWeight: 600 }}>Hệ thống đang tự động lắng nghe chuyển khoản SePay (mã nội dung: <span style={{ fontFamily: 'monospace', color: '#FDE68A' }}>{sepayPayment.noiDungChuyenKhoan}</span>)
                </div>
              )}
              <div className="qr-white-box" style={{ background: '#fff', borderRadius: 16, padding: 18, marginBottom: 14 }}>
                <img src={sepayPayment?.duongDanAnhQr || vietQRUrl} alt="QR Thanh toán" style={{ width: '100%', maxWidth: 230, borderRadius: 8 }} />
                <div style={{ color: '#0F172A', fontFamily: 'monospace', fontSize: '0.86rem', fontWeight: 600, marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span>{(sepayPayment?.soTien || amount).toLocaleString('vi-VN')}đ — {sepayPayment?.nganHang || 'MBBank'} • {sepayPayment?.soTaiKhoan || '0974174376'}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyPaymentField(sepayPayment?.soTaiKhoan || '0974174376', 'stk')}
                    style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', color: '#0369A1', borderRadius: 6, padding: '2px 7px', cursor: 'pointer', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                  >
                    {copiedCode === 'stk' ? <Check size={12} /> : <Copy size={12} />} STK
                  </button>
                </div>
                <div style={{ color: '#334155', fontSize: '0.78rem', marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span>Chủ TK: <strong>{sepayPayment?.tenChuTaiKhoan || 'HO NHUT HAO'}</strong> • Nội dung: <strong>{sepayPayment?.noiDungChuyenKhoan || description}</strong></span>
                  <button
                    type="button"
                    onClick={() => handleCopyPaymentField(sepayPayment?.noiDungChuyenKhoan || description, 'code')}
                    style={{ background: '#FEF3C7', border: '1px solid #FCD34D', color: '#92400E', borderRadius: 6, padding: '2px 7px', cursor: 'pointer', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                  >
                    {copiedCode === 'code' ? <Check size={12} /> : <Copy size={12} />} Mã CK
                  </button>
                </div>
              </div>
              {paymentStatusMsg && (
                <div style={{ background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.35)', borderRadius: 10, padding: '10px 12px', marginBottom: 12, fontSize: '0.8rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                  {paymentStatusMsg}
                </div>
              )}
              <button className="btn" style={{ width: '100%', justifyContent: 'center', padding: 15, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }} onClick={confirmPayment} disabled={paying}>
                <RefreshCw size={16} className={paying ? 'spin' : ''} />
                {paying ? 'Đang kiểm tra trạng thái SePay...' : 'Tôi đã chuyển xong! Kiểm tra ngay'}
              </button>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 10 }}>
                Vé QR điện tử sẽ tự động xuất vào <strong>Tủ Vé Của Tôi</strong> và gửi về email tài khoản của bạn.
              </div>
            </div>
          </div>
        )
      )}

      {/* ═══ INFO TAB ═══ */}
      {activeTab === 'info' && (
        <EventDetailInfoTab 
          event={event} 
          isTicketable={isTicketable && currentUser?.role !== 'EMPLOYEE'} 
          onSelectTicketTab={() => setActiveTab('seats')} 
          seatHoldMinutes={seatHoldMinutes}
        />
      )}

      {/* ═══ REVIEWS TAB ═══ */}
      {activeTab === 'reviews' && (
        <div style={{ padding: '40px 60px', maxWidth: 900, margin: '0 auto' }}>
          <h2 className="page-title">Đánh Giá & Phản Hồi Từ Khách Tham Dự</h2>
          {reviews.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: 50 }}>
              <span style={{ display: "none" }} />
              <h3>Chưa có đánh giá nào cho sự kiện này</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Khách hàng tham dự sự kiện có thể gửi đánh giá từ Tủ vé của mình!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {reviews.map(r => (
                <div key={r.id} className="panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-luminous)' }}>{r.memberName}</div>
                    <div style={{ color: '#F59E0B', fontSize: '1.1rem' }}>
                      {''.repeat(r.rating)}
                    </div>
                  </div>
                  {r.comment && (
                    <p style={{ color: 'var(--text-primary)', fontSize: '0.92rem', lineHeight: 1.6, margin: '6px 0 0' }}>
                      "{r.comment}"
                    </p>
                  )}
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: 8 }}>
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ CONTRACTS TAB ═══ */}
      {activeTab === 'contracts' && (
        <div style={{ padding: '40px 60px', maxWidth: 1000, margin: '0 auto' }}>
          <h2 className="page-title">Hợp Đồng Liên Quan</h2>
          {eventContracts.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: 50 }}>
              <FileText size={48} color="var(--text-muted)" style={{ marginBottom: 16 }} />
              <h3>Chưa có hợp đồng nào cho sự kiện này</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {eventContracts.map(c => (
                <div key={c.id} className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><div style={{ fontWeight: 600, marginBottom: 4 }}>{c.details}</div></div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 600, fontSize: '1.2rem', color: 'var(--primary-color)', fontFamily: 'Outfit' }}>{c.totalAmount?.toLocaleString()}đ</div>
                    <span className={`badge ${c.status === 'Paid' ? 'success' : c.status === 'Approved' ? 'blue' : 'warning'}`}>{c.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ MAP TAB ═══ */}
      {activeTab === 'map' && (
        <div className="event-detail-section" style={{ padding: '40px 60px' }}>
          <h2 className="page-title">Địa Điểm</h2>
          <div className="event-detail-map-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 30 }}>
            <div style={{ borderRadius: 20, overflow: 'hidden', border: '1px solid var(--border-color)' }}>
              <iframe title="Map" src={`https://maps.google.com/maps?q=${mapQuery}&output=embed&z=15`} width="100%" height="450" style={{ border: 'none', display: 'block' }} allowFullScreen loading="lazy" />
            </div>
            <div className="panel" style={{ alignSelf: 'start' }}>
              <h3 style={{ marginBottom: 16 }}>Thông Tin</h3>
              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}><MapPin size={18} color="var(--accent-color)" /><div><div style={{ fontWeight: 600 }}>{event.location}</div></div></div>
              <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--primary-color)', color: '#000', padding: '10px 16px', borderRadius: 10, textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem', justifyContent: 'center' }}><ExternalLink size={15} /> Google Maps</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
