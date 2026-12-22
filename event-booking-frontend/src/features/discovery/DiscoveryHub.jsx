import React, { useState, useEffect } from 'react';
import {
  Search, Calendar, MapPin, Ticket, Tag, ShieldCheck, CreditCard,
  Cpu, ChevronRight, PhoneCall, Phone, Mail, Building2, FileText,
  HelpCircle, Menu, X, Music, Radio, Mic2, Users, Layers, Share2
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import AuthModal from '../auth/AuthModal';
import InfoModal from './InfoModal';
import ThemeToggle from '../../components/common/ThemeToggle';
import LuminaBrand from '../../components/common/LuminaBrand';
import AboutCompanyModal from './AboutCompanyModal';

const BANNERS = [
  {
    img: 'https://images.unsplash.com/photo-1540039155732-6761b54cbaca?auto=format&fit=crop&w=1920&q=80',
    title: 'Đại nhạc hội KOSMIK Live Concert',
    sub: 'Đêm nhạc điện tử và Hip-Hop quy mô sân vận động với sơ đồ phân khu 3D trực quan, khóa giữ chỗ 10 phút và vé điện tử QR động.',
    tag: 'Đại nhạc hội sân vận động',
    promo: 'EARLY20'
  },
  {
    img: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1920&q=80',
    title: 'The Masked Singer All-Star Concert',
    sub: 'Đêm diễn trực tiếp quy tụ dàn nghệ sĩ khách mời cùng hệ thống âm thanh sân khấu tiêu chuẩn nhà thi đấu.',
    tag: 'Đêm nhạc trực tiếp',
    promo: 'CONCERT20'
  },
  {
    img: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1920&q=80',
    title: 'Chân Trời Rực Rỡ Liveshow',
    sub: 'Chương trình biểu diễn âm nhạc kết hợp dàn nhạc giao hưởng và nghệ thuật sân khấu đương đại Việt Nam.',
    tag: 'Liveshow nghệ thuật',
    promo: 'VIP15'
  }
];

const PROMO_CODES = { EARLY20: 20, CONCERT20: 20, VIP15: 15, KOSMIK10: 10 };

export default function DiscoveryHub({ currentUser, onLogin, onSelectEvent, setView, onLogout, hideNav = false }) {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [activeCat, setActiveCat] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [promoCode, setPromoCode] = useState('');
  const [promoResult, setPromoResult] = useState(null);
  const [infoPage, setInfoPage] = useState(null);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [seatHoldMinutes, setSeatHoldMinutes] = useState(10);

  const loadData = async () => {
    try {
      const res = await fetchGraphQL(
        `query Search($term: String, $cat: String) {
          getAllCategories { id name }
          getSeatHoldConfig { seatHoldMinutes }
          searchEvents(searchTerm: $term, categoryId: $cat) {
            id title description date location coverImg status categoryName ticketingEnabled
            ticketTiers { id tierName price originalPrice discountPercent discountRule availableQuantity totalQuantity }
          }
        }`,
        { term: searchTerm, cat: activeCat }
      );
      setCategories(res.getAllCategories || []);
      if (res?.getSeatHoldConfig?.seatHoldMinutes) {
        setSeatHoldMinutes(res.getSeatHoldConfig.seatHoldMinutes);
      }
      let evs = res.searchEvents || [];
      if (filterLocation) evs = evs.filter(e => e.location?.toLowerCase().includes(filterLocation.toLowerCase()));
      if (filterDate) evs = evs.filter(e => e.date >= filterDate);
      setEvents(evs);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchTerm, activeCat, filterLocation, filterDate]);

  useEffect(() => {
    const t = setInterval(() => setSlideIdx(p => (p + 1) % BANNERS.length), 6000);
    return () => clearInterval(t);
  }, []);

  const applyPromo = () => {
    const disc = PROMO_CODES[promoCode.trim().toUpperCase()];
    if (disc) {
      setPromoResult({ success: true, msg: `Đã áp dụng mã ưu đãi giảm ${disc}% cho đơn đặt vé tiếp theo`, disc });
    } else {
      setPromoResult({ success: false, msg: 'Mã ưu đãi không hợp lệ hoặc đã hết hiệu lực' });
    }
  };

  const handleShare = (e, platform) => {
    const url = encodeURIComponent(`${window.location.origin}?event=${e.id}`);
    const text = encodeURIComponent(`Tham dự sự kiện "${e.title}" tại ${e.location}`);
    const links = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      zalo: `https://zalo.me/share?url=${url}&title=${text}`
    };
    window.open(links[platform] || links.facebook, '_blank', 'width=600,height=500');
  };

  return (
    <div className="discovery-root" style={{ overflowY: 'auto', overflowX: 'hidden', height: hideNav ? 'auto' : '100vh', background: 'var(--bg-main)' }}>
      {/* ── QUIET NAVIGATION BAR ── */}
      {!hideNav && (
        <header style={{ position: 'sticky', top: 0, zIndex: 1000 }}>
          <nav
            className="discovery-nav"
            style={{
              height: 60,
              padding: '0 32px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              background: 'var(--glass-bg)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              borderBottom: '1px solid var(--border-subtle)'
            }}
          >
            {/* Brand Mark */}
            <LuminaBrand
              size="sm"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            />

            {/* Links */}
            <div className="discovery-quick-links" style={{ display: 'flex', alignItems: 'center', gap: 20, flexShrink: 0 }}>
              <a href="#events" className="discovery-nav-link" style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Lịch mở bán</a>
              <a href="#capabilities" className="discovery-nav-link" style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Năng lực vận hành</a>
              <a href="#services" className="discovery-nav-link" style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Loại hình sự kiện</a>
              <button
                type="button"
                onClick={() => setShowCompanyModal(true)}
                className="discovery-nav-link"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, fontWeight: 500, color: 'var(--text-secondary)' }}
              >
                Hồ sơ nền tảng
              </button>
            </div>

            {/* Compact Search Bar (8px control radius) */}
            <div className="discovery-search" style={{ flex: '1 1 280px', maxWidth: 460, minWidth: 220 }}>
              <div
                className="discovery-search-pill"
                style={{
                  display: 'flex',
                  gap: 8,
                  height: 36,
                  background: 'var(--ground)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 8,
                  padding: '0 12px',
                  alignItems: 'center'
                }}
              >
                <Search size={15} strokeWidth={1.5} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input
                  className="discovery-search-input"
                  style={{ flex: 1.2, minWidth: 0 }}
                  placeholder="Tìm sự kiện"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
                <div className="search-divider-loc" style={{ width: 1, height: 16, background: 'var(--border-subtle)', flexShrink: 0 }} />
                <MapPin size={14} strokeWidth={1.5} className="search-divider-loc" style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input
                  className="discovery-search-input search-input-loc"
                  style={{ flex: 0.9, minWidth: 0 }}
                  placeholder="Địa điểm"
                  value={filterLocation}
                  onChange={e => setFilterLocation(e.target.value)}
                />
                <div className="search-date-group" style={{ width: 1, height: 16, background: 'var(--border-subtle)', flexShrink: 0 }} />
                <input
                  type="date"
                  className="discovery-search-input search-date-group"
                  style={{ width: 112, flexShrink: 0, color: 'var(--text-secondary)' }}
                  value={filterDate}
                  onChange={e => setFilterDate(e.target.value)}
                />
              </div>
            </div>

            {/* Right Actions: Theme + Quiet Log in link + Primary button */}
            <div className="discovery-auth" style={{ display: 'flex', gap: 12, alignItems: 'center', flexShrink: 0 }}>
              <button
                type="button"
                className="discovery-mobile-search-btn"
                onClick={() => { setMobileSearchOpen(v => !v); setMobileMenuOpen(false); }}
                aria-label="Tìm kiếm"
              >
                <Search size={18} strokeWidth={1.5} />
              </button>

              <ThemeToggle variant="pill" showLabel={false} />

              <div className="discovery-auth-desktop" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                {!currentUser ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowAuthModal('login')}
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', fontSize: '0.86rem', fontWeight: 500, cursor: 'pointer', padding: '6px 4px', whiteSpace: 'nowrap' }}
                    >
                      Đăng nhập
                    </button>
                    <button
                      className="btn"
                      onClick={() => setShowAuthModal('register')}
                      style={{ borderRadius: 8, padding: '6px 14px', minHeight: 34, fontSize: '0.85rem', whiteSpace: 'nowrap' }}
                    >
                      Đăng ký
                    </button>
                  </>
                ) : (
                  <>
                    <button className="btn outline" onClick={() => setView('dashboard')} style={{ borderRadius: 8, padding: '6px 14px', minHeight: 34, fontSize: '0.85rem' }}>
                      Tủ vé của tôi
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.84rem', fontWeight: 500, cursor: 'pointer', padding: '6px 4px' }}
                    >
                      Đăng xuất
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                className="discovery-mobile-menu-btn"
                onClick={() => { setMobileMenuOpen(v => !v); setMobileSearchOpen(false); }}
                aria-label="Mở menu"
              >
                {mobileMenuOpen ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
              </button>
            </div>
          </nav>

          {/* Mobile Search Panel */}
          {mobileSearchOpen && (
            <div className="discovery-mobile-search-panel">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--canvas)', border: '1px solid var(--border-default)', borderRadius: 8, padding: '8px 12px' }}>
                  <Search size={16} strokeWidth={1.5} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  <input className="discovery-search-input" style={{ flex: 1 }} placeholder="Tìm sự kiện" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--canvas)', border: '1px solid var(--border-default)', borderRadius: 8, padding: '8px 10px' }}>
                    <MapPin size={15} strokeWidth={1.5} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <input className="discovery-search-input" style={{ flex: 1, minWidth: 0 }} placeholder="Địa điểm" value={filterLocation} onChange={e => setFilterLocation(e.target.value)} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--canvas)', border: '1px solid var(--border-default)', borderRadius: 8, padding: '8px 10px' }}>
                    <Calendar size={15} strokeWidth={1.5} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <input type="date" className="discovery-search-input" style={{ flex: 1, minWidth: 0 }} value={filterDate} onChange={e => setFilterDate(e.target.value)} />
                  </div>
                </div>
                <button className="btn" style={{ width: '100%', borderRadius: 8, justifyContent: 'center' }} onClick={() => { setMobileSearchOpen(false); document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' }); }}>
                  Xem kết quả
                </button>
              </div>
            </div>
          )}

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="discovery-mobile-drawer">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <a href="#events" className="discovery-mobile-link" onClick={() => setMobileMenuOpen(false)}>Lịch mở bán</a>
                <a href="#capabilities" className="discovery-mobile-link" onClick={() => setMobileMenuOpen(false)}>Năng lực vận hành</a>
                <a href="#services" className="discovery-mobile-link" onClick={() => setMobileMenuOpen(false)}>Loại hình sự kiện</a>
                <button type="button" className="discovery-mobile-link" onClick={() => { setMobileMenuOpen(false); setShowCompanyModal(true); }}>Hồ sơ nền tảng</button>
              </div>
              <div style={{ height: 1, background: 'var(--border-subtle)', margin: '12px 0' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {!currentUser ? (
                  <>
                    <button className="btn outline" style={{ width: '100%', borderRadius: 8 }} onClick={() => { setMobileMenuOpen(false); setShowAuthModal('login'); }}>Đăng nhập</button>
                    <button className="btn" style={{ width: '100%', borderRadius: 8 }} onClick={() => { setMobileMenuOpen(false); setShowAuthModal('register'); }}>Đăng ký</button>
                  </>
                ) : (
                  <>
                    <button className="btn outline" style={{ width: '100%', borderRadius: 8 }} onClick={() => { setMobileMenuOpen(false); setView('dashboard'); }}>Tủ vé</button>
                    <button className="btn outline" style={{ width: '100%', borderRadius: 8, color: 'var(--redlight)' }} onClick={() => { setMobileMenuOpen(false); onLogout(); }}>Đăng xuất</button>
                  </>
                )}
              </div>
            </div>
          )}
        </header>
      )}

      {/* ── SCENE HERO (CALM LEFT TEXT SPACE, ONE PRIMARY + ONE SECONDARY ACTION) ── */}
      <div className="discovery-hero" style={{ position: 'relative', overflow: 'hidden' }}>
        {BANNERS.map((b, idx) => (
          <div
            key={idx}
            className="discovery-hero-slide"
            style={{
              position: idx === slideIdx ? 'relative' : 'absolute',
              inset: 0,
              opacity: idx === slideIdx ? 1 : 0,
              visibility: idx === slideIdx ? 'visible' : 'hidden',
              pointerEvents: idx === slideIdx ? 'auto' : 'none',
              transition: 'opacity 400ms cubic-bezier(0.22, 1, 0.36, 1)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              background: `linear-gradient(90deg, rgba(14,15,17,0.92) 0%, rgba(14,15,17,0.68) 52%, rgba(14,15,17,0.20) 100%), linear-gradient(to bottom, rgba(14,15,17,0.2) 0%, var(--canvas) 100%), url('${b.img}') center/cover`
            }}
          >
            <div className="discovery-hero-inner" style={{ maxWidth: 680, width: '100%', zIndex: 2 }}>
              <div style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: '#D8D8DC', marginBottom: 12 }}>
                {b.tag} · Mã ưu đãi {b.promo}
              </div>
              <h1
                className="discovery-hero-title"
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 600,
                  lineHeight: 1.12,
                  color: '#EDEDEE',
                  letterSpacing: '-0.02em'
                }}
              >
                {b.title}
              </h1>
              <p
                className="discovery-hero-sub"
                style={{
                  color: '#C8C8CE',
                  maxWidth: 560,
                  marginTop: 16,
                  lineHeight: 1.65
                }}
              >
                {b.sub}
              </p>
              <div className="discovery-hero-actions" style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
                <button
                  className="btn"
                  onClick={() => document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })}
                  style={{ borderRadius: 8, padding: '10px 20px', minHeight: 44, fontSize: '0.92rem' }}
                >
                  <Ticket size={17} strokeWidth={1.5} /> Xem lịch mở bán
                </button>
                <button
                  className="btn outline"
                  onClick={() => setPromoCode(b.promo)}
                  style={{ borderRadius: 8, padding: '10px 18px', minHeight: 44, background: 'rgba(25,26,29,0.75)', borderColor: 'rgba(237,237,238,0.18)', color: '#EDEDEE' }}
                >
                  <Tag size={16} strokeWidth={1.5} /> Điền mã {b.promo}
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* Quiet Slide Dots */}
        <div style={{ position: 'absolute', bottom: 20, left: 60, display: 'flex', gap: 8, zIndex: 5 }}>
          {BANNERS.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Chuyển banner ${i + 1}`}
              onClick={() => setSlideIdx(i)}
              style={{
                width: i === slideIdx ? 24 : 8,
                height: 6,
                borderRadius: 3,
                border: 'none',
                padding: 0,
                background: i === slideIdx ? '#EDEDEE' : 'rgba(237,237,238,0.3)',
                cursor: 'pointer',
                transition: 'background-color 180ms ease'
              }}
            />
          ))}
        </div>
      </div>

      {/* ── CORE SYSTEM GUARANTEES (VERIFIED PRODUCT FACTS ONLY) ── */}
      <div
        className="discovery-trust-bar"
        style={{
          background: 'var(--ground)',
          borderTop: '1px solid var(--border-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '20px 48px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
          gap: 20
        }}
      >
        {[
          { icon: Layers, title: `Sơ đồ ghế 3D & Giữ chỗ ${seatHoldMinutes} phút`, sub: 'Khóa ghế nguyên tử và đồng bộ tức thời qua Socket.IO' },
          { icon: CreditCard, title: 'Thanh toán VietQR tự động', sub: 'Đối soát biến động số dư trực tiếp qua cổng SePay' },
          { icon: ShieldCheck, title: 'Vé điện tử E-Ticket QR động', sub: 'Mã xác thực TOTP xoay vòng chống sao chép ảnh chụp' },
          { icon: Cpu, title: 'Điều hành sản xuất khép kín', sub: 'Đấu thầu thiết bị, chấm công khuôn mặt và quyết toán P&L' }
        ].map((item, idx) => {
          const IconComp = item.icon;
          return (
            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--raised)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'var(--text-secondary)' }}>
                <IconComp size={18} strokeWidth={1.5} />
              </div>
              <div>
                <div style={{ fontWeight: 500, fontSize: '0.9rem', color: 'var(--text-headline)' }}>{item.title}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 2 }}>{item.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── EVENT LIST (PRIMARY PRODUCT VIEW) ── */}
      <div id="events" className="discovery-events" style={{ padding: '64px 48px', background: 'var(--canvas)' }}>
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6 }}>
                Lịch biểu diễn & mở bán
              </div>
              <h2 style={{ fontSize: '1.85rem', fontWeight: 600, margin: 0 }}>Sự kiện đang mở bán vé</h2>
            </div>

            {/* Promo code inline bar */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Tag size={14} strokeWidth={1.5} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', left: 10, color: 'var(--text-muted)' }} />
                <input
                  className="form-control"
                  style={{ paddingLeft: 32, width: 196, minHeight: 36, borderRadius: 8, fontSize: '0.84rem' }}
                  placeholder="Kiểm tra mã ưu đãi"
                  value={promoCode}
                  onChange={e => { setPromoCode(e.target.value); setPromoResult(null); }}
                  onKeyDown={e => e.key === 'Enter' && applyPromo()}
                />
              </div>
              <button className="btn outline" onClick={applyPromo} style={{ minHeight: 36, padding: '6px 14px', fontSize: '0.84rem' }}>
                Kiểm tra
              </button>
              {promoResult && (
                <div style={{ color: promoResult.success ? 'var(--limelight)' : 'var(--redlight)', fontSize: '0.82rem', fontWeight: 500, width: '100%' }}>
                  {promoResult.msg}
                </div>
              )}
            </div>
          </div>

          {/* Embedded Search when inside Member dashboard */}
          {hideNav && (
            <div style={{ marginBottom: 24 }}>
              <div
                className="discovery-embedded-search"
                style={{
                  display: 'flex',
                  gap: 12,
                  background: 'var(--ground)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 8,
                  padding: '8px 16px',
                  alignItems: 'center',
                  flexWrap: 'wrap'
                }}
              >
                <Search size={16} strokeWidth={1.5} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input className="discovery-search-input" style={{ flex: 1, minWidth: 140 }} placeholder="Tìm sự kiện" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                <div className="search-divider-loc" style={{ width: 1, height: 20, background: 'var(--border-subtle)' }} />
                <MapPin size={16} strokeWidth={1.5} className="search-divider-loc" style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input className="discovery-search-input" style={{ flex: 1, minWidth: 120 }} placeholder="Địa điểm" value={filterLocation} onChange={e => setFilterLocation(e.target.value)} />
                <div className="search-date-group" style={{ width: 1, height: 20, background: 'var(--border-subtle)' }} />
                <input type="date" className="discovery-search-input search-date-group" style={{ width: 128 }} value={filterDate} onChange={e => setFilterDate(e.target.value)} />
              </div>
            </div>
          )}

          {/* Category Filter Tabs */}
          <div className="discovery-categories" style={{ display: 'flex', gap: 8, marginBottom: 32, flexWrap: 'wrap' }}>
            {[{ id: '', name: 'Tất cả danh mục' }, ...categories].map(c => {
              const active = activeCat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCat(c.id)}
                  style={{
                    padding: '6px 14px',
                    minHeight: 34,
                    borderRadius: 8,
                    fontFamily: 'var(--font-body)',
                    fontWeight: 500,
                    fontSize: '0.85rem',
                    border: `1px solid ${active ? 'var(--border-strong)' : 'var(--border-subtle)'}`,
                    background: active ? 'var(--raised)' : 'var(--ground)',
                    color: active ? 'var(--text-headline)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    transition: 'background-color 140ms ease, border-color 140ms ease',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {/* Event Cards Grid */}
          <div className="discovery-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 24 }}>
            {events.length === 0 ? (
              <div style={{ textAlign: 'center', gridColumn: '1/-1', color: 'var(--text-secondary)', padding: '48px 0', background: 'var(--ground)', borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
                Không có sự kiện khớp bộ lọc hiện tại
              </div>
            ) : (
              events.map(e => (
                <div
                  key={e.id}
                  style={{
                    background: 'var(--ground)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 12,
                    overflow: 'hidden',
                    transition: 'border-color 160ms ease',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                  onMouseEnter={ev => { ev.currentTarget.style.borderColor = 'var(--border-strong)'; }}
                  onMouseLeave={ev => { ev.currentTarget.style.borderColor = 'var(--border-subtle)'; }}
                >
                  {/* Poster */}
                  <div style={{ position: 'relative', cursor: 'pointer', height: 208, overflow: 'hidden', background: 'var(--raised)' }} onClick={() => onSelectEvent(e.id)}>
                    <img
                      src={e.coverImg || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80'}
                      alt={e.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      onError={ev => {
                        ev.target.onerror = null;
                        ev.target.src = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80';
                      }}
                    />

                    {/* Quiet Category Tag */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                        background: 'rgba(20, 21, 23, 0.86)',
                        padding: '4px 8px',
                        borderRadius: 6,
                        fontSize: '0.74rem',
                        fontWeight: 500,
                        color: '#EDEDEE',
                        border: '1px solid rgba(237, 237, 238, 0.14)'
                      }}
                    >
                      {e.categoryName || 'Sự kiện bán vé'}
                    </div>

                    {/* Live Status Indicator */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        background: 'rgba(20, 21, 23, 0.86)',
                        padding: '4px 8px',
                        borderRadius: 6,
                        fontSize: '0.74rem',
                        fontWeight: 500,
                        color: '#D8D8DC',
                        border: '1px solid rgba(237, 237, 238, 0.14)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4CC38A' }} />
                      Đang mở bán
                    </div>
                  </div>

                  {/* Card Body */}
                  <div style={{ padding: 20, display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <h3
                      style={{
                        fontSize: '1.08rem',
                        fontWeight: 600,
                        marginBottom: 12,
                        lineHeight: 1.38,
                        cursor: 'pointer',
                        color: 'var(--text-headline)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        minHeight: '2.76em'
                      }}
                      onClick={() => onSelectEvent(e.id)}
                    >
                      {e.title}
                    </h3>

                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Calendar size={14} strokeWidth={1.5} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                        <span style={{ color: 'var(--text-body)', fontVariantNumeric: 'tabular-nums' }}>
                          {new Date(e.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </span>
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <MapPin size={14} strokeWidth={1.5} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.location}</span>
                      </span>
                    </div>

                    {/* Price & Action Footer */}
                    <div
                      style={{
                        marginTop: 'auto',
                        paddingTop: 14,
                        borderTop: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{Array.isArray(e.ticketTiers) && e.ticketTiers.length > 1 ? 'Giá vé từ' : 'Giá vé'}</span>
                          {(() => {
                            const maxDisc = Math.max(0, ...(e.ticketTiers || []).map(t => Number(t.discountPercent || 0)));
                            if (maxDisc > 0) {
                              return (
                                <span style={{ padding: '1px 6px', borderRadius: 4, background: 'rgba(245, 158, 11, 0.16)', color: 'var(--spotlight)', fontWeight: 700, fontSize: '0.68rem' }}>
                                  -{maxDisc}%
                                </span>
                              );
                            }
                            return null;
                          })()}
                        </div>
                        {(() => {
                          const validTiers = (e.ticketTiers || []).filter(t => Number.isFinite(Number(t.price)) && Number(t.price) >= 0);
                          if (validTiers.length === 0) {
                            return (
                              <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', fontFamily: 'var(--font-mono)' }}>
                                Đang cập nhật
                              </div>
                            );
                          }
                          const cheapest = [...validTiers].sort((a, b) => Number(a.price) - Number(b.price))[0];
                          const minPrice = Number(cheapest.price);
                          const maxPrice = Math.max(...validTiers.map(t => Number(t.price)));
                          if (minPrice === 0 && maxPrice === 0) {
                            return (
                              <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', fontFamily: 'var(--font-mono)' }}>
                                Miễn phí
                              </div>
                            );
                          }
                          const orig = Number(cheapest.originalPrice || 0);
                          const hasStrike = Number(cheapest.discountPercent || 0) > 0 && orig > minPrice;
                          return (
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
                                {minPrice.toLocaleString('vi-VN')} ₫
                              </span>
                              {hasStrike && (
                                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textDecoration: 'line-through', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
                                  {orig.toLocaleString('vi-VN')} ₫
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => handleShare(e, 'facebook')}
                          title="Chia sẻ sự kiện"
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 8,
                            background: 'var(--raised)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-secondary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer'
                          }}
                        >
                          <Share2 size={15} strokeWidth={1.5} />
                        </button>
                        <button
                          className="btn"
                          onClick={() => onSelectEvent(e.id)}
                          style={{ borderRadius: 8, padding: '8px 14px', minHeight: 36, fontSize: '0.85rem' }}
                        >
                          Chọn chỗ
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ── CAPABILITIES & EVENT FORMATS (CLEAN LINE ICONS, NO EMOJI FILLER) ── */}
      <div id="capabilities" style={{ padding: '56px 48px', background: 'var(--ground)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          <div style={{ maxWidth: 640, marginBottom: 32 }}>
            <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6 }}>
              Kiến trúc nghiệp vụ
            </div>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 600, margin: '0 0 8px' }}>
              Vận hành đồng bộ từ hậu trường sản xuất đến cổng soát vé
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.65, margin: 0 }}>
              Kết nối trực tiếp đối tác thuê tổ chức B2B, nhà cung cấp sân bãi – âm thanh – ánh sáng, đội ngũ nhân sự theo ca và hệ thống phân phối vé khán giả.
            </p>
          </div>

          <div id="services" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 20 }}>
            {[
              { icon: Radio, title: 'Đại nhạc hội ngoài trời', desc: 'Quản lý sơ đồ phân khu sức chứa lớn, điều phối thiết bị sân khấu và kiểm soát vé nhiều cổng.' },
              { icon: Music, title: 'Concert & Nhà thi đấu', desc: 'Chọn ghế trực quan theo khán đài, giữ chỗ tạm thời 10 phút và phát hành vé điện tử tức thời.' },
              { icon: Mic2, title: 'Liveshow & Thính phòng', desc: 'Quản lý kịch bản chương trình (Rundown), đối soát hợp đồng nghệ sĩ và nghiệm thu từng chặng.' },
              { icon: Users, title: 'Sự kiện doanh nghiệp B2B', desc: 'Tạo yêu cầu tổ chức, so sánh 3 phương án báo giá sơ bộ, quản lý thư mời RSVP và quyết toán P&L.' }
            ].map((s, i) => {
              const IconComp = s.icon;
              return (
                <div key={i} className="panel" style={{ padding: 24, background: 'var(--canvas)', borderRadius: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--raised)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', marginBottom: 16 }}>
                    <IconComp size={18} strokeWidth={1.5} />
                  </div>
                  <h3 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: 8, color: 'var(--text-headline)' }}>{s.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', lineHeight: 1.6, margin: 0 }}>{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── QUIET FOOTER ── */}
      <footer className="discovery-footer" style={{ padding: '48px 48px 32px', background: 'var(--canvas)' }}>
        <div
          className="discovery-footer-grid"
          style={{
            maxWidth: 1320,
            margin: '0 auto 32px',
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 1.6fr) minmax(220px, 1fr) minmax(240px, 1.1fr)',
            gap: 40,
            alignItems: 'start'
          }}
        >
          <div>
            <div style={{ marginBottom: 14 }}>
              <LuminaBrand size="md" showSubtitle={true} />
            </div>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65, fontSize: '0.86rem', margin: '0 0 16px', maxWidth: 420 }}>
              Hệ thống quản lý tổ chức đại nhạc hội và đặt vé trực tuyến tích hợp đối soát VietQR SePay, sơ đồ chọn chỗ 3D và chấm công nhận diện khuôn mặt hiện trường.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className="btn outline"
                onClick={() => setShowCompanyModal(true)}
                style={{ borderRadius: 8, padding: '6px 12px', minHeight: 34, fontSize: '0.82rem' }}
              >
                <Building2 size={14} strokeWidth={1.5} />
                <span>Hồ sơ nền tảng</span>
              </button>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <Phone size={14} strokeWidth={1.5} /> 1900 6868
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <Mail size={14} strokeWidth={1.5} /> Lumina102.event@gmail.com
              </span>
            </div>
          </div>

          <div>
            <h4 style={{ margin: '0 0 12px', fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-headline)' }}>
              Hướng dẫn khán giả
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                { t: 'Hướng dẫn mua vé & sơ đồ ghế', k: 'guide', icon: Ticket },
                { t: 'Chính sách hoàn & hủy vé', k: 'refund', icon: CreditCard },
                { t: 'Câu hỏi thường gặp', k: 'faq', icon: HelpCircle }
              ].map(i => {
                const IconComponent = i.icon;
                return (
                  <div
                    key={i.k}
                    onClick={() => setInfoPage(i.k)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-secondary)', background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <IconComponent size={15} strokeWidth={1.5} />
                      <span>{i.t}</span>
                    </span>
                    <ChevronRight size={14} strokeWidth={1.5} />
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 style={{ margin: '0 0 12px', fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-headline)' }}>
              Quy định & Bảo mật dữ liệu
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
              {[
                { t: 'Điều khoản sử dụng dịch vụ', k: 'terms', icon: FileText },
                { t: 'Liên hệ Ban tổ chức', k: 'contact', icon: PhoneCall }
              ].map(i => {
                const IconComponent = i.icon;
                return (
                  <div
                    key={i.k}
                    onClick={() => setInfoPage(i.k)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-secondary)', background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <IconComponent size={15} strokeWidth={1.5} />
                      <span>{i.t}</span>
                    </span>
                    <ChevronRight size={14} strokeWidth={1.5} />
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Bảo vệ dữ liệu cá nhân và sinh trắc học theo quy định tại Nghị định 13/2023/NĐ-CP.
            </div>
          </div>
        </div>

        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            paddingTop: 18,
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            fontSize: '0.8rem',
            color: 'var(--text-muted)'
          }}
        >
          <div>© 2026 Lumina EMS · Hệ thống quản lý sự kiện và đặt vé trực tuyến</div>
          <div>TP. Hồ Chí Minh · Hà Nội · Đà Nẵng</div>
        </div>
      </footer>

      {showAuthModal && <AuthModal mode={showAuthModal} onClose={() => setShowAuthModal(false)} onLogin={onLogin} />}
      {infoPage && <InfoModal pageKey={infoPage} onClose={() => setInfoPage(null)} />}
      <AboutCompanyModal isOpen={showCompanyModal} onClose={() => setShowCompanyModal(false)} />
    </div>
  );
}
