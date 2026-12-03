import React, { useState, useEffect } from 'react';
import { Search, Calendar, MapPin, Ticket, Share2, Tag, Globe, ShieldCheck, CreditCard, Sparkles, Award, Cpu, ChevronRight, PhoneCall, CheckCircle2, Phone, Mail, Building2, FileText, HelpCircle, Menu, X } from 'lucide-react';

// Custom Social Icons
const IconFB = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>;
const IconIG = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.5" fill="currentColor"/></svg>;
import { fetchGraphQL } from '../../api/axiosClient';
import AuthModal from '../auth/AuthModal';
import InfoModal from './InfoModal';
import ThemeToggle from '../../components/common/ThemeToggle';
import AboutCompanyModal from './AboutCompanyModal';

const BANNERS = [
  { img: 'https://images.unsplash.com/photo-1540039155732-6761b54cbaca?auto=format&fit=crop&w=1920&q=80', title: 'Siêu Nhạc Hội KOSMIK', sub: 'Đại nhạc hội EDM & Hip-Hop lớn nhất Việt Nam — Hội tụ dàn line-up DJ và nghệ sĩ hàng đầu thế giới trên sân khấu 360 độ', tag: 'Đại Nhạc Hội Toàn Cầu', promo: 'EARLY20' },
  { img: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1920&q=80', title: 'The Masked Singer All-Star', sub: 'Live concert đỉnh cao quy tụ những giọng ca huyền thoại — Hệ thống âm thanh vòm Dolby Atmos chuẩn Arena quốc tế', tag: 'Concert Đẳng Cấp', promo: 'CONCERT20' },
  { img: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1920&q=80', title: 'Chân Trời Rực Rỡ Liveshow', sub: 'Liveshow âm nhạc giao thoa di sản văn hóa Việt Nam và đương đại — Trải nghiệm thính giác và thị giác đỉnh cao', tag: 'Liveshow Tinh Hoa', promo: 'VIP15' }
];

const PROMO_CODES = { 'EARLY20': 20, 'CONCERT20': 20, 'VIP15': 15, 'KOSMIK10': 10 };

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
  const [showAdvSearch, setShowAdvSearch] = useState(false);
  const [sharedEvent, setSharedEvent] = useState(null);
  const [infoPage, setInfoPage] = useState(null);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [currency, setCurrency] = useState('VND'); // 'VND' | 'USD'
  const [lang, setLang] = useState('vi'); // 'vi' | 'en'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const loadData = async () => {
    try {
      const res = await fetchGraphQL(
        `query Search($term: String, $cat: String) { getAllCategories { id name } searchEvents(searchTerm: $term, categoryId: $cat) { id title description date location coverImg status categoryName ticketingEnabled } }`,
        { term: searchTerm, cat: activeCat }
      );
      setCategories(res.getAllCategories || []);
      let evs = res.searchEvents || [];
      if (filterLocation) evs = evs.filter(e => e.location?.toLowerCase().includes(filterLocation.toLowerCase()));
      if (filterDate) evs = evs.filter(e => e.date >= filterDate);
      setEvents(evs);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [searchTerm, activeCat, filterLocation, filterDate]);
  useEffect(() => {
    const t = setInterval(() => setSlideIdx(p => (p + 1) % BANNERS.length), 5000);
    return () => clearInterval(t);
  }, []);

  const applyPromo = () => {
    const disc = PROMO_CODES[promoCode.toUpperCase()];
    if (disc) setPromoResult({ success: true, msg: `🎉 Áp dụng thành công! Giảm ${disc}% cho đơn hàng tiếp theo.`, disc });
    else setPromoResult({ success: false, msg: '❌ Mã không hợp lệ hoặc đã hết hạn.' });
  };

  const handleShare = (e, platform) => {
    const url = encodeURIComponent(`${window.location.origin}?event=${e.id}`);
    const text = encodeURIComponent(`Cùng tham dự sự kiện "${e.title}" ngày ${e.date} tại ${e.location}!`);
    const links = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      zalo: `https://zalo.me/share?url=${url}&title=${text}`,
      instagram: `https://www.instagram.com/`,
    };
    window.open(links[platform], '_blank', 'width=600,height=500');
  };

  return (
    <div className="discovery-root" style={{ overflowY: 'auto', overflowX: 'hidden', height: hideNav ? 'auto' : '100vh', background: 'var(--bg-main)' }}>
      {/* ── TOP UTILITY RIBBON: DI SẢN & HỘI NHẬP QUỐC TẾ ── */}
      {!hideNav && (
        <div className="discovery-top-ribbon" style={{
          background: 'linear-gradient(90deg, #1A0D00 0%, #2D1600 50%, #1A0D00 100%)',
          borderBottom: '1px solid rgba(245, 158, 11, 0.25)',
          padding: '6px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '0.78rem',
          color: '#E2E8F0',
          position: 'relative',
          zIndex: 1001,
          gap: 10
        }}>
          <div className="ribbon-left" style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <span style={{ 
              background: 'linear-gradient(135deg, #DC2626, #991B1B)', 
              color: '#FFF8E7', 
              padding: '2px 8px', 
              borderRadius: 4, 
              fontWeight: 800,
              fontSize: '0.68rem',
              letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              boxShadow: '0 2px 6px rgba(220, 38, 38, 0.4)'
            }}>
              ★ VIỆT NAM
            </span>
            <span className="ribbon-tagline" style={{ color: '#FACC15', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              ✦ Nền tảng Đặt vé &amp; Quản lý Sự kiện Thông minh — Tinh hoa Bản sắc Việt
            </span>
            <span className="ribbon-cities" style={{ color: '#64748B', whiteSpace: 'nowrap' }}>|</span>
            <span className="ribbon-cities" style={{ color: '#94A3B8', whiteSpace: 'nowrap' }}>
              Hà Nội • Huế • Đà Nẵng • TP.HCM • Cần Thơ
            </span>
          </div>

          <div className="ribbon-right" style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            {/* Currency switch */}
            <div className="ribbon-currency" style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 20, padding: '2px 8px' }}>
              <span style={{ color: '#94A3B8', fontSize: '0.72rem' }}>Tiền tệ:</span>
              <button 
                onClick={() => setCurrency('VND')} 
                style={{ 
                  background: currency === 'VND' ? 'var(--spotlight)' : 'transparent', 
                  color: currency === 'VND' ? '#000' : '#CBD5E1', 
                  border: 'none', 
                  borderRadius: 12, 
                  padding: '1px 6px', 
                  fontWeight: 700, 
                  fontSize: '0.72rem', 
                  cursor: 'pointer' 
                }}>₫ VND</button>
              <button 
                onClick={() => setCurrency('USD')} 
                style={{ 
                  background: currency === 'USD' ? 'var(--spotlight)' : 'transparent', 
                  color: currency === 'USD' ? '#000' : '#CBD5E1', 
                  border: 'none', 
                  borderRadius: 12, 
                  padding: '1px 6px', 
                  fontWeight: 700, 
                  fontSize: '0.72rem', 
                  cursor: 'pointer' 
                }}>$ USD</button>
            </div>

            {/* Lang switch */}
            <div className="ribbon-lang" style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 20, padding: '2px 8px' }}>
              <Globe size={12} style={{ color: '#FACC15' }} />
              <button 
                onClick={() => setLang('vi')} 
                style={{ 
                  background: lang === 'vi' ? 'rgba(245, 158, 11, 0.25)' : 'transparent', 
                  color: lang === 'vi' ? '#FACC15' : '#CBD5E1', 
                  border: 'none', 
                  borderRadius: 12, 
                  padding: '1px 6px', 
                  fontWeight: 700, 
                  fontSize: '0.72rem', 
                  cursor: 'pointer' 
                }}>VN</button>
              <button 
                onClick={() => setLang('en')} 
                style={{ 
                  background: lang === 'en' ? 'rgba(245, 158, 11, 0.25)' : 'transparent', 
                  color: lang === 'en' ? '#FACC15' : '#CBD5E1', 
                  border: 'none', 
                  borderRadius: 12, 
                  padding: '1px 6px', 
                  fontWeight: 700, 
                  fontSize: '0.72rem', 
                  cursor: 'pointer' 
                }}>EN</button>
            </div>

            {/* Hotline */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#FEF08A', fontWeight: 700, whiteSpace: 'nowrap' }}>
              <PhoneCall size={12} style={{ color: 'var(--spotlight)' }} />
              <span>1900 8888 99</span>
            </div>
          </div>
        </div>
      )}

      {/* ── NAVBAR (Ẩn khi nhúng trong MemberExperience) ── */}
      {!hideNav && (
      <header style={{ position: 'sticky', top: 0, zIndex: 1000 }}>
        <nav className="discovery-nav" style={{
          padding: '12px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          background: 'var(--glass-bg)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-ambient)'
        }}>
          {/* Brand Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, cursor: 'pointer' }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, var(--spotlight), var(--lacquer-red))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 10px var(--spotlight-soft)',
              flexShrink: 0
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="#FFE3B3" strokeWidth="1.2" strokeDasharray="2,2"/>
                <polygon points="12,4 14,10 20,12 14,14 12,20 10,14 4,12 10,10" fill="#FFF8E7"/>
                <circle cx="12" cy="12" r="2.5" fill="#991B1B"/>
              </svg>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 900, fontSize: '1.38rem', color: 'var(--text-headline)', letterSpacing: '-0.02em' }}>
                Lu<span style={{ color: 'var(--spotlight)' }}>mina</span>
              </span>
              <span className="heritage-seal discovery-brand-seal" style={{ fontSize: '0.6rem', padding: '1px 6px' }}>
                VIỆT NAM
              </span>
            </div>
          </div>

          {/* Quick Nav Links (Desktop - không bao giờ xuống dòng dọc) */}
          <div className="discovery-quick-links" style={{ display: 'flex', alignItems: 'center', gap: 18, flexShrink: 0 }}>
            <a href="#events" className="discovery-nav-link">Sự Kiện Hot</a>
            <a href="#heritage" className="discovery-nav-link">✦ Tinh Hoa</a>
            <a href="#services" className="discovery-nav-link">Dịch Vụ</a>
            <button type="button" onClick={() => setShowCompanyModal(true)} className="discovery-nav-link" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}>
              Về Lumina
            </button>
          </div>

          {/* Search bar nâng cao thích ứng cả Sáng & Tối */}
          <div className="discovery-search" style={{ flex: '1 1 280px', maxWidth: 480, minWidth: 220 }}>
            <div className="discovery-search-pill" style={{
              display: 'flex',
              gap: 8,
              background: 'var(--ground)',
              border: '1px solid var(--border-default)',
              borderRadius: 100,
              padding: '6px 14px',
              alignItems: 'center',
              boxShadow: 'var(--shadow-ambient)'
            }}>
              <Search size={15} style={{ color: 'var(--spotlight)', flexShrink: 0 }} />
              <input className="discovery-search-input" style={{ flex: 1.2, minWidth: 0 }}
                placeholder="Tìm sự kiện, concert..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              <div className="search-divider-loc" style={{ width: 1, height: 18, background: 'var(--border-subtle)', flexShrink: 0 }} />
              <MapPin size={15} className="search-divider-loc" style={{ color: 'var(--lacquer-red)', flexShrink: 0 }} />
              <input className="discovery-search-input search-input-loc" style={{ flex: 0.9, minWidth: 0 }}
                placeholder="Địa điểm..." value={filterLocation} onChange={e => setFilterLocation(e.target.value)} />
              <div className="search-date-group" style={{ width: 1, height: 18, background: 'var(--border-subtle)', flexShrink: 0 }} />
              <Calendar size={15} className="search-date-group" style={{ color: 'var(--celadon-jade)', flexShrink: 0 }} />
              <input type="date" className="discovery-search-input search-date-group" style={{ width: 118, flexShrink: 0 }}
                value={filterDate} onChange={e => setFilterDate(e.target.value)} />
            </div>
          </div>

          {/* Theme Toggle + Social links + Auth + Mobile buttons */}
          <div className="discovery-auth" style={{ display: 'flex', gap: 10, alignItems: 'center', flexShrink: 0 }}>
            {/* Nút mở tìm kiếm nhanh trên Mobile */}
            <button
              type="button"
              className="discovery-mobile-search-btn"
              onClick={() => { setMobileSearchOpen(v => !v); setMobileMenuOpen(false); }}
              aria-label="Tìm kiếm"
              title="Tìm kiếm sự kiện"
            >
              <Search size={18} />
            </button>

            <ThemeToggle variant="pill" showLabel={false} />

            <div className="discovery-socials" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 1, height: 20, background: 'var(--border-subtle)' }} />
              <a href="https://facebook.com" target="_blank" rel="noreferrer" style={{ color: '#4267B2', display: 'flex', alignItems: 'center' }} title="Facebook"><IconFB /></a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" style={{ color: '#E1306C', display: 'flex', alignItems: 'center' }} title="Instagram"><IconIG /></a>
              <a href="https://zalo.me" target="_blank" rel="noreferrer" style={{ color: '#0068FF', fontWeight: 900, fontSize: '0.78rem', textDecoration: 'none', border: '1px solid #0068FF', borderRadius: 6, padding: '1px 6px' }} title="Zalo">Zalo</a>
              <div style={{ width: 1, height: 20, background: 'var(--border-subtle)' }} />
            </div>

            <div className="discovery-auth-desktop" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {!currentUser ? (
                <>
                  <button className="btn outline" onClick={() => setShowAuthModal('login')} style={{ borderRadius: 100, padding: '7px 16px', fontSize: '0.83rem', whiteSpace: 'nowrap' }}>Đăng Nhập</button>
                  <button className="btn" onClick={() => setShowAuthModal('register')} style={{ borderRadius: 100, padding: '7px 16px', fontSize: '0.83rem', whiteSpace: 'nowrap' }}>Đăng Ký</button>
                </>
              ) : (
                <>
                  <button className="btn outline" onClick={() => setView('dashboard')} style={{ borderRadius: 100, padding: '7px 16px', fontSize: '0.83rem', whiteSpace: 'nowrap' }}>Tủ Vé</button>
                  <button className="btn outline" onClick={onLogout} style={{ borderRadius: 100, padding: '7px 16px', borderColor: 'var(--redlight)', color: 'var(--redlight)', fontSize: '0.83rem', whiteSpace: 'nowrap' }}>Thoát</button>
                </>
              )}
            </div>

            {/* Nút Menu Hamburger trên Mobile & Tablet */}
            <button
              type="button"
              className="discovery-mobile-menu-btn"
              onClick={() => { setMobileMenuOpen(v => !v); setMobileSearchOpen(false); }}
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>

        {/* Thanh tìm kiếm xổ xuống cho Điện thoại */}
        {mobileSearchOpen && (
          <div className="discovery-mobile-search-panel">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--canvas)', border: '1px solid var(--border-default)', borderRadius: 12, padding: '8px 12px' }}>
                <Search size={16} style={{ color: 'var(--spotlight)', flexShrink: 0 }} />
                <input className="discovery-search-input" style={{ flex: 1 }} placeholder="Tìm tên sự kiện, concert, lễ hội..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--canvas)', border: '1px solid var(--border-default)', borderRadius: 12, padding: '8px 10px' }}>
                  <MapPin size={15} style={{ color: 'var(--lacquer-red)', flexShrink: 0 }} />
                  <input className="discovery-search-input" style={{ flex: 1, minWidth: 0 }} placeholder="Địa điểm..." value={filterLocation} onChange={e => setFilterLocation(e.target.value)} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--canvas)', border: '1px solid var(--border-default)', borderRadius: 12, padding: '8px 10px' }}>
                  <Calendar size={15} style={{ color: 'var(--celadon-jade)', flexShrink: 0 }} />
                  <input type="date" className="discovery-search-input" style={{ flex: 1, minWidth: 0 }} value={filterDate} onChange={e => setFilterDate(e.target.value)} />
                </div>
              </div>
              <button className="btn" style={{ width: '100%', borderRadius: 12, justifyContent: 'center' }} onClick={() => { setMobileSearchOpen(false); document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' }); }}>
                Tìm Sự Kiện Ngay
              </button>
            </div>
          </div>
        )}

        {/* Menu Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="discovery-mobile-drawer">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <a href="#events" className="discovery-mobile-link" onClick={() => setMobileMenuOpen(false)}>🔥 Sự Kiện Hot</a>
              <a href="#heritage" className="discovery-mobile-link" onClick={() => setMobileMenuOpen(false)}>✦ Tinh Hoa Bản Sắc</a>
              <a href="#services" className="discovery-mobile-link" onClick={() => setMobileMenuOpen(false)}>🎯 Dịch Vụ Sự Kiện</a>
              <button type="button" className="discovery-mobile-link" onClick={() => { setMobileMenuOpen(false); setShowCompanyModal(true); }}>🏢 Về Lumina EMS</button>
            </div>

            <div style={{ height: 1, background: 'var(--border-subtle)', margin: '12px 0' }} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {!currentUser ? (
                <>
                  <button className="btn outline" style={{ width: '100%', borderRadius: 12, justifyContent: 'center' }} onClick={() => { setMobileMenuOpen(false); setShowAuthModal('login'); }}>Đăng Nhập</button>
                  <button className="btn" style={{ width: '100%', borderRadius: 12, justifyContent: 'center' }} onClick={() => { setMobileMenuOpen(false); setShowAuthModal('register'); }}>Đăng Ký</button>
                </>
              ) : (
                <>
                  <button className="btn outline" style={{ width: '100%', borderRadius: 12, justifyContent: 'center' }} onClick={() => { setMobileMenuOpen(false); setView('dashboard'); }}>Tủ Vé</button>
                  <button className="btn outline" style={{ width: '100%', borderRadius: 12, justifyContent: 'center', borderColor: 'var(--redlight)', color: 'var(--redlight)' }} onClick={() => { setMobileMenuOpen(false); onLogout(); }}>Thoát</button>
                </>
              )}
            </div>
          </div>
        )}
      </header>
      )}

      {/* ── HERO SLIDER (Sạch đẹp, thoáng rộng cho cả Desktop & Mobile) ── */}
      <div className="discovery-hero" style={{ position: 'relative', overflow: 'hidden' }}>
        {BANNERS.map((b, idx) => (
          <div key={idx} className="discovery-hero-slide" style={{
            position: idx === slideIdx ? 'relative' : 'absolute',
            inset: 0,
            opacity: idx === slideIdx ? 1 : 0,
            visibility: idx === slideIdx ? 'visible' : 'hidden',
            pointerEvents: idx === slideIdx ? 'auto' : 'none',
            transition: 'opacity 0.75s ease, visibility 0.75s ease',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            background: `linear-gradient(90deg, rgba(8,10,16,0.88) 0%, rgba(8,10,16,0.58) 55%, rgba(8,10,16,0.22) 100%), linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, var(--canvas) 100%), url('${b.img}') center/cover`
          }}>
            <div className="discovery-hero-inner" style={{ maxWidth: 880, width: '100%', zIndex: 2 }}>
              <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="heritage-seal" style={{ fontSize: '0.82rem' }}>✦ {b.tag}</span>
                <span style={{ background: 'var(--spotlight-soft)', border: '1px solid var(--spotlight)', color: 'var(--spotlight)', borderRadius: 6, padding: '4px 12px', fontSize: '0.8rem', fontFamily: 'var(--font-heading)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  <Tag size={12} style={{ display: 'inline', marginRight: 4 }} />MÃ ƯU ĐÃI: {b.promo}
                </span>
              </div>
              <h1 className="discovery-hero-title" style={{
                margin: 0,
                fontFamily: 'var(--font-heading)',
                fontWeight: 900,
                textTransform: 'uppercase',
                lineHeight: 1.18,
                paddingTop: '8px',
                paddingBottom: '6px',
                color: '#FFFFFF',
                textShadow: '0 4px 24px rgba(0,0,0,0.85), 0 2px 6px rgba(0,0,0,0.95)',
                letterSpacing: '0.01em',
                transform: idx === slideIdx ? 'translateY(0)' : 'translateY(24px)',
                transition: 'transform 0.9s ease'
              }}>
                {b.title}
              </h1>
              <p className="discovery-hero-sub" style={{
                color: '#F1F5F9',
                maxWidth: 660,
                marginTop: 14,
                lineHeight: 1.7,
                textShadow: '0 2px 10px rgba(0,0,0,0.85)',
                transform: idx === slideIdx ? 'translateY(0)' : 'translateY(24px)',
                transition: 'transform 0.9s ease 0.12s'
              }}>
                {b.sub}
              </p>
              <div className="discovery-hero-actions" style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
                <button className="btn" onClick={() => document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })} style={{ borderRadius: 100, padding: '13px 32px', fontSize: '0.98rem', boxShadow: '0 4px 25px var(--spotlight-soft)' }}>
                  <Ticket size={19} /> Săn Vé Ngay
                </button>
                <button className="btn outline" onClick={() => setPromoCode(b.promo)} style={{ borderRadius: 100, padding: '13px 24px', background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(8px)', color: '#F8FAFC' }}>
                  <Tag size={17} /> Lấy Mã Giảm Giá
                </button>
                <button 
                  className="btn outline" 
                  onClick={() => setShowCompanyModal(true)} 
                  style={{ 
                    borderRadius: 100, 
                    padding: '13px 22px', 
                    background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.18), rgba(220, 38, 38, 0.18))', 
                    borderColor: 'var(--spotlight)', 
                    color: '#FEF08A',
                    backdropFilter: 'blur(8px)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 700
                  }}>
                  <Sparkles size={17} style={{ color: 'var(--spotlight)' }} /> Hồ Sơ Doanh Nghiệp
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* Indicators */}
        <div style={{ position: 'absolute', bottom: 22, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 10, zIndex: 5 }}>
          {BANNERS.map((_, i) => <div key={i} onClick={() => setSlideIdx(i)} style={{ width: i === slideIdx ? 32 : 10, height: 10, borderRadius: 5, background: i === slideIdx ? 'var(--spotlight)' : 'rgba(255,255,255,0.35)', cursor: 'pointer', transition: 'all 0.3s', boxShadow: i === slideIdx ? '0 0 12px var(--spotlight)' : 'none' }} />)}
        </div>
      </div>

      {/* ── BẢO CHỨNG DI SẢN & TIÊU CHUẨN QUỐC TẾ (GLOBAL TRUST BAR) ── */}
      <div className="discovery-trust-bar" style={{
        background: 'var(--ground)',
        borderTop: '1px solid var(--border-default)',
        borderBottom: '1px solid var(--border-default)',
        padding: '20px 40px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
        gap: 18,
        boxShadow: 'var(--shadow-ambient)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--spotlight-soft)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <ShieldCheck size={22} style={{ color: 'var(--spotlight)' }} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '0.94rem', color: 'var(--text-headline)' }}>Bảo Mật Quốc Tế ISO 27001</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>Mã hóa cấp ngân hàng & chuẩn PCI-DSS</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--lacquer-red-soft)', border: '1px solid rgba(220, 38, 38, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <CreditCard size={22} style={{ color: 'var(--lacquer-red)' }} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '0.94rem', color: 'var(--text-headline)' }}>Thanh Toán Toàn Cầu</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>VietQR • Apple Pay • Google Pay • Visa/Master</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--celadon-soft)', border: '1px solid rgba(13, 148, 136, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Cpu size={22} style={{ color: 'var(--celadon-jade)' }} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '0.94rem', color: 'var(--text-headline)' }}>Vé Số Hóa QR & Face ID AI</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>Chống vé giả 100%, check-in trong 0.2 giây</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--daylight-soft)', border: '1px solid rgba(56, 189, 248, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Award size={22} style={{ color: 'var(--daylight)' }} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '0.94rem', color: 'var(--text-headline)' }}>Tự Hào Trí Tuệ Việt Nam</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>100% Kỹ sư Việt phát triển theo chuẩn toàn cầu</div>
          </div>
        </div>
      </div>

      {/* ── PROMO BANNER ── */}
      <div className="discovery-promo" style={{ background: 'linear-gradient(90deg, var(--spotlight-soft), var(--lacquer-red-soft))', borderTop: '1px solid var(--border-default)', borderBottom: '1px solid var(--border-default)', padding: '24px 60px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 18 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.2rem', color: 'var(--text-headline)' }}>🎁 Đặc Quyền Ưu Đãi Sự Kiện Đỉnh Cao</div>
          <div style={{ color: 'var(--text-secondary)', marginTop: 4, fontSize: '0.9rem' }}>Nhập mã để nhận giảm giá ngay — <strong style={{ color: 'var(--spotlight)' }}>EARLY20 | TECH30 | VIP15 | KOSMIK10</strong></div>
        </div>
        <div className="discovery-promo-form" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 180px' }}>
            <Tag size={16} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', left: 14, color: 'var(--spotlight)', zIndex: 1 }} />
            <input className="form-control" style={{ paddingLeft: 38, width: '100%', minWidth: 180, borderRadius: 100, borderColor: 'var(--border-default)', background: 'var(--ground)' }}
              placeholder="Nhập mã ưu đãi..." value={promoCode} onChange={e => { setPromoCode(e.target.value); setPromoResult(null); }}
              onKeyDown={e => e.key === 'Enter' && applyPromo()} />
          </div>
          <button className="btn" onClick={applyPromo} style={{ borderRadius: 100, padding: '10px 24px', flexShrink: 0 }}>Áp Dụng</button>
          {promoResult && (
            <div style={{ color: promoResult.success ? 'var(--limelight)' : 'var(--redlight)', fontWeight: 600, fontSize: '0.88rem', width: '100%' }}>{promoResult.msg}</div>
          )}
        </div>
      </div>

      {/* ── TINH HOA BẢN SẮC & HỘI NHẬP TOÀN CẦU ── */}
      <div id="heritage" className="discovery-heritage" style={{ padding: '72px 60px', background: 'var(--canvas)', borderBottom: '1px solid var(--border-subtle)', position: 'relative' }}>
        <div style={{ textAlign: 'center', marginBottom: 48, maxWidth: 840, margin: '0 auto 48px' }}>
          <div className="heritage-seal" style={{ marginBottom: 14 }}>✦ TINH HOA DI SẢN — GIAO THOA CÔNG NGHỆ ĐƯƠNG ĐẠI</div>
          <h2 style={{ fontSize: 'clamp(1.65rem, 3.5vw, 2.7rem)', fontFamily: 'var(--font-heading)', fontWeight: 900, lineHeight: 1.3 }}>
            Bản Sắc Ngàn Năm Vươn Tầm <span style={{ color: 'var(--spotlight)' }}>Kỷ Nguyên Toàn Cầu</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 14, fontSize: '1.02rem', lineHeight: 1.8 }}>
            Kết hợp trọn vẹn bản sắc văn hóa nghệ thuật Việt Nam với chuẩn mực hạ tầng điện toán đám mây quốc tế, Lumina kiến tạo nền tảng tổ chức và phân phối vé sự kiện thế hệ mới.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 24, maxWidth: 1200, margin: '0 auto' }}>
          {/* Card 1: Trống Đồng & Lễ Hội */}
          <div className="panel" style={{ padding: '36px 30px', background: 'var(--ground)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--spotlight-soft)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', marginBottom: 20 }}>
              🥁
            </div>
            <div className="heritage-seal" style={{ marginBottom: 10, fontSize: '0.72rem' }}>ÂM VANG TRỐNG ĐỒNG</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.3rem', marginBottom: 12, color: 'var(--text-headline)' }}>
              Đại Nhạc Hội & Festival Văn Hóa Đỉnh Cao
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.75, marginBottom: 20 }}>
              Hòa quyện âm hưởng dân gian đương đại với công nghệ sân khấu 3D visual mapping, hệ thống âm thanh Dolby Atmos chuẩn rạp hát thế giới, mang đến trải nghiệm cảm xúc đa tầng cho hàng vạn khán giả.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--spotlight)', fontSize: '0.86rem', fontWeight: 700 }}>
              <CheckCircle2 size={16} /> Âm thanh & Ánh sáng chuẩn quốc tế Rider
            </div>
          </div>

          {/* Card 2: Sân Khấu Âm Nhạc & Nghệ Thuật Đỉnh Cao */}
          <div className="panel" style={{ padding: '36px 30px', background: 'var(--ground)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--lacquer-red-soft)', border: '1px solid rgba(220, 38, 38, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', marginBottom: 20 }}>
              🎤
            </div>
            <div className="heritage-seal" style={{ marginBottom: 10, fontSize: '0.72rem', borderColor: 'rgba(220, 38, 38, 0.4)', color: 'var(--lacquer-red)', background: 'var(--lacquer-red-soft)' }}>NGHỆ THUẬT BIỂU DIỄN</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.3rem', marginBottom: 12, color: 'var(--text-headline)' }}>
              Liveshow & Concert Âm Nhạc Đẳng Cấp
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.75, marginBottom: 20 }}>
              Hệ thống sân khấu biểu diễn chuyên nghiệp từ nhà hát thính phòng đến nhà thi đấu quy mô lớn. Kết hợp visual mapping nghệ thuật, âm thanh vòm Dolby Atmos tôn vinh trọn vẹn giọng hát nghệ sĩ.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--lacquer-red)', fontSize: '0.86rem', fontWeight: 700 }}>
              <CheckCircle2 size={16} /> Tiêu chuẩn kỹ thuật Rider ca sĩ hàng đầu
            </div>
          </div>

          {/* Card 3: Hạ tầng Toàn cầu */}
          <div className="panel" style={{ padding: '36px 30px', background: 'var(--ground)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--daylight-soft)', border: '1px solid rgba(56, 189, 248, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', marginBottom: 20 }}>
              🌐
            </div>
            <div className="heritage-seal" style={{ marginBottom: 10, fontSize: '0.72rem', borderColor: 'rgba(56, 189, 248, 0.4)', color: 'var(--daylight)', background: 'var(--daylight-soft)' }}>HỘI NHẬP TOÀN CẦU</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.3rem', marginBottom: 12, color: 'var(--text-headline)' }}>
              Hạ Tầng Điện Toán Chịu Tải 100K Vé / Phút
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.75, marginBottom: 20 }}>
              Sẵn sàng đón tiếp khán giả quốc tế đến Việt Nam tham dự các tour diễn thế giới. Hỗ trợ thanh toán đa tiền tệ, phòng vé thông minh AI chống đầu cơ, tích hợp xếp hàng ảo và check-in không chạm Face ID.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--daylight)', fontSize: '0.86rem', fontWeight: 700 }}>
              <CheckCircle2 size={16} /> Độ trễ 18ms, đảm bảo thông suốt 99.99%
            </div>
          </div>
        </div>
      </div>

      {/* ── ABOUT & SERVICES ── */}
      <div id="services" className="discovery-about" style={{ padding: '70px 60px', background: 'var(--canvas)' }}>
        <div style={{ textAlign: 'center', marginBottom: 50 }}>
          <div className="heritage-seal" style={{ marginBottom: 12 }}>✦ Bản Sắc & Công Nghệ</div>
          <h2 style={{ fontSize: '2.4rem', fontFamily: 'var(--font-heading)', fontWeight: 900 }}>Về <span style={{ color: 'var(--spotlight)' }}>Lumina Vietnam</span></h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 10, fontSize: '1.05rem', maxWidth: 700, margin: '10px auto 0' }}>Nền tảng quản lý và đặt vé sự kiện tiên phong tại Việt Nam — Nơi hội tụ tinh hoa công nghệ quốc tế và nét đẹp văn hóa Việt, kết nối Ban Tổ Chức với hàng triệu khán giả.</p>
        </div>
        <div className="discovery-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, maxWidth: 960, margin: '0 auto 60px' }}>
          {[
            { num: '150K+', label: 'Vé Đã Phát Hành', icon: '🎟️' },
            { num: '500+', label: 'Sự Kiện Thành Công', icon: '📅' },
            { num: '120+', label: 'Đối Tác B2B', icon: '🤝' },
            { num: '99.9%', label: 'Khách Hài Lòng', icon: '⭐' },
          ].map((s, i) => (
            <div key={i} className="panel" style={{ textAlign: 'center', padding: '28px 20px', background: 'var(--ground)' }}>
              <div style={{ fontSize: '2rem', marginBottom: 8 }}>{s.icon}</div>
              <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 900, fontSize: '2rem', color: 'var(--spotlight)' }}>{s.num}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: 4, fontWeight: 600 }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <h2 style={{ fontSize: '2rem', fontFamily: 'var(--font-heading)', fontWeight: 900 }}>🎯 Hệ Sinh Thái Sự Kiện Âm Nhạc & Bán Vé</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 8, fontSize: '1rem' }}>Chuyên biệt hóa tuyệt đối cho các đêm diễn nghệ thuật, đại nhạc hội và sự kiện bán vé</p>
        </div>
        <div className="discovery-services-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 20, maxWidth: 1200, margin: '0 auto' }}>
          {[
            { icon: '🥁', title: 'Đại Nhạc Hội (Festival)', desc: 'Tổ chức đại nhạc hội ngoài trời, quy mô sân vận động hàng vạn khán giả với sân khấu 360 độ và kỹ xảo laser tối tân.', color: 'var(--spotlight)' },
            { icon: '🎵', title: 'Concert / Đêm Nhạc', desc: 'Live concert trong nhà, arena đa năng với hệ thống âm thanh vòm Dolby Atmos, màn hình LED cong visual sống động.', color: '#8B5CF6' },
            { icon: '🎤', title: 'Liveshow Ca Sĩ & Band', desc: 'Đêm diễn nghệ thuật riêng biệt, kết nối cảm xúc người hâm mộ với giọng ca đỉnh cao và hòa âm phối khí tinh tế.', color: 'var(--lacquer-red)' },
            { icon: '✨', title: 'Fan Meeting & Showcase', desc: 'Sự kiện giao lưu người hâm mộ, showcase ra mắt album, trải nghiệm fanchant bùng nổ cùng quà tặng merchandise.', color: '#06B6D4' },
            { icon: '🎻', title: 'Sự Kiện Bán Vé Nghệ Thuật Khác', desc: 'Hòa nhạc giao hưởng thính phòng, kịch nghệ đương đại, hòa nhạc di sản văn hóa truyền thống kết hợp phương Tây.', color: '#EC4899' },
          ].map((s, i) => (
            <div key={i} className="panel" style={{ padding: 26, transition: 'all 0.3s', cursor: 'default', background: 'var(--ground)' }}
              onMouseEnter={ev => ev.currentTarget.style.borderColor = s.color}
              onMouseLeave={ev => ev.currentTarget.style.borderColor = 'var(--border-subtle)'}>
              <div style={{ fontSize: '2.4rem', marginBottom: 12 }}>{s.icon}</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '1.15rem', marginBottom: 10, color: s.color }}>{s.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.7 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── EVENT LIST ── */}
      <div id="events" className="discovery-events" style={{ padding: '70px 60px', background: 'var(--canvas)' }}>
        <div style={{ textAlign: 'center', marginBottom: 50 }}>
          <div className="heritage-seal" style={{ marginBottom: 12 }}>✦ Lịch Sự Kiện Đang Mở Bán</div>
          <h2 style={{ fontSize: '2.4rem', fontFamily: 'var(--font-heading)', fontWeight: 900 }}>Sự Kiện Nổi Bật</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 8, fontSize: '1.05rem' }}>Khám phá và tận hưởng những trải nghiệm đỉnh cao</p>
        </div>

        {/* Search bar nâng cao khi ẩn Navbar chính */}
        {hideNav && (
          <div style={{ maxWidth: 740, margin: '0 auto 36px' }}>
            <div className="discovery-embedded-search" style={{
              display: 'flex',
              gap: 10,
              background: 'var(--ground)',
              border: '1px solid var(--border-default)',
              borderRadius: 100,
              padding: '8px 20px',
              alignItems: 'center',
              boxShadow: 'var(--shadow-ambient)',
              flexWrap: 'wrap'
            }}>
              <Search size={18} style={{ color: 'var(--spotlight)', flexShrink: 0 }} />
              <input className="discovery-search-input" style={{ flex: 1, minWidth: 140 }}
                placeholder="Tìm sự kiện, concert, lễ hội..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              <div className="search-divider-loc" style={{ width: 1, height: 22, background: 'var(--border-subtle)' }} />
              <MapPin size={18} className="search-divider-loc" style={{ color: 'var(--lacquer-red)', flexShrink: 0 }} />
              <input className="discovery-search-input" style={{ flex: 1, minWidth: 120 }}
                placeholder="Địa điểm..." value={filterLocation} onChange={e => setFilterLocation(e.target.value)} />
              <div className="search-date-group" style={{ width: 1, height: 22, background: 'var(--border-subtle)' }} />
              <Calendar size={18} className="search-date-group" style={{ color: 'var(--celadon-jade)', flexShrink: 0 }} />
              <input type="date" className="discovery-search-input search-date-group" style={{ width: 128 }}
                value={filterDate} onChange={e => setFilterDate(e.target.value)} />
            </div>
          </div>
        )}

        {/* Category Filter */}
        <div className="discovery-categories" style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 40, flexWrap: 'wrap' }}>
          {[{ id: '', name: '🔥 Tất Cả Sự Kiện' }, ...categories].map(c => (
            <button key={c.id} onClick={() => setActiveCat(c.id)}
              style={{
                padding: '9px 20px',
                borderRadius: 100,
                fontFamily: 'var(--font-heading)',
                fontWeight: 700,
                fontSize: '0.88rem',
                letterSpacing: '0.02em',
                border: `1.5px solid ${activeCat === c.id ? 'var(--spotlight)' : 'var(--border-default)'}`,
                background: activeCat === c.id ? 'linear-gradient(135deg, var(--spotlight), #D97706)' : 'var(--ground)',
                color: activeCat === c.id ? '#000000' : 'var(--text-secondary)',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
                boxShadow: activeCat === c.id ? '0 6px 20px rgba(245, 158, 11, 0.35)' : 'none',
                whiteSpace: 'nowrap'
              }}>
              {c.name}
            </button>
          ))}
        </div>

        {/* Event Cards - Thiết Kế Sang Trọng & Đẳng Cấp */}
        <div className="discovery-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 28, maxWidth: 1300, margin: '0 auto' }}>
          {events.length === 0
            ? <p style={{ textAlign: 'center', gridColumn: '1/-1', color: 'var(--text-secondary)', padding: '60px 0', fontSize: '1.1rem' }}>Không tìm thấy sự kiện nào phù hợp.</p>
            : events.map(e => {
              const catName = e.categoryName || '';
              const isFestival = catName.includes('Đại Nhạc Hội') || catName.includes('Festival');
              const isConcert = catName.includes('Concert') || catName.includes('Đêm Nhạc');
              const isLiveshow = catName.includes('Liveshow');
              const isFanMeeting = catName.includes('Fan Meeting');

              const badgeStyle = isFestival
                ? { bg: 'rgba(245, 158, 11, 0.15)', border: 'rgba(245, 158, 11, 0.5)', color: '#FCD34D', text: '✦ ĐẠI NHẠC HỘI' }
                : isConcert
                ? { bg: 'rgba(139, 92, 246, 0.15)', border: 'rgba(139, 92, 246, 0.5)', color: '#DDD6FE', text: '✦ CONCERT' }
                : isLiveshow
                ? { bg: 'rgba(239, 68, 68, 0.15)', border: 'rgba(239, 68, 68, 0.5)', color: '#FECACA', text: '✦ LIVESHOW' }
                : isFanMeeting
                ? { bg: 'rgba(6, 182, 212, 0.15)', border: 'rgba(6, 182, 212, 0.5)', color: '#A5F3FC', text: '✦ FAN MEETING' }
                : { bg: 'rgba(236, 72, 153, 0.15)', border: 'rgba(236, 72, 153, 0.5)', color: '#FBCFE8', text: `✦ ${catName.toUpperCase() || 'BÁN VÉ'}` };

              return (
                <div key={e.id} style={{
                  background: 'var(--ground)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 22,
                  overflow: 'hidden',
                  transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
                  boxShadow: 'var(--shadow-ambient)',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative'
                }}
                  onMouseEnter={ev => {
                    ev.currentTarget.style.transform = 'translateY(-8px)';
                    ev.currentTarget.style.borderColor = 'var(--spotlight)';
                    ev.currentTarget.style.boxShadow = '0 20px 35px -10px rgba(0, 0, 0, 0.5), 0 0 25px var(--spotlight-soft)';
                  }}
                  onMouseLeave={ev => {
                    ev.currentTarget.style.transform = 'translateY(0)';
                    ev.currentTarget.style.borderColor = 'var(--border-default)';
                    ev.currentTarget.style.boxShadow = 'var(--shadow-ambient)';
                  }}>
                  {/* Poster Thumbnail */}
                  <div style={{ position: 'relative', cursor: 'pointer', height: 230, overflow: 'hidden' }} onClick={() => onSelectEvent(e.id)}>
                    <img 
                      src={e.coverImg || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80'} 
                      alt={e.title} 
                      style={{ 
                        width: '100%', 
                        height: '100%', 
                        objectFit: 'cover', 
                        display: 'block',
                        transition: 'transform 0.5s ease'
                      }}
                      onError={ev => {
                        ev.target.onerror = null;
                        ev.target.src = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80';
                      }}
                      onMouseEnter={ev => ev.currentTarget.style.transform = 'scale(1.05)'}
                      onMouseLeave={ev => ev.currentTarget.style.transform = 'scale(1)'}
                    />
                    
                    {/* Dark gradient overlay at bottom of image */}
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.7) 100%)',
                      pointerEvents: 'none'
                    }} />

                    {/* Category Pill Badge - Sang trọng & Tinh tế */}
                    <div style={{
                      position: 'absolute',
                      top: 14,
                      left: 14,
                      background: badgeStyle.bg,
                      backdropFilter: 'blur(12px)',
                      padding: '5px 12px',
                      borderRadius: 100,
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                      color: badgeStyle.color,
                      border: `1px solid ${badgeStyle.border}`,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
                    }}>
                      {badgeStyle.text}
                    </div>

                    {/* Status Pill Badge - Glowing Green */}
                    <div style={{
                      position: 'absolute',
                      top: 14,
                      right: 14,
                      background: 'rgba(10, 20, 15, 0.82)',
                      backdropFilter: 'blur(12px)',
                      padding: '5px 12px',
                      borderRadius: 100,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#4ADE80',
                      border: '1px solid rgba(74, 222, 128, 0.35)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
                    }}>
                      <span style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: '#4ADE80',
                        boxShadow: '0 0 8px #4ADE80'
                      }} />
                      Đang mở bán
                    </div>
                  </div>

                  {/* Card Body */}
                  <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                    {/* Event Title */}
                    <h3 
                      style={{ 
                        fontSize: '1.25rem', 
                        fontWeight: 800, 
                        marginBottom: 14, 
                        lineHeight: 1.4, 
                        cursor: 'pointer', 
                        color: 'var(--text-headline)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        minHeight: '2.8em',
                        transition: 'color 0.2s'
                      }} 
                      onClick={() => onSelectEvent(e.id)}
                      onMouseEnter={ev => ev.currentTarget.style.color = 'var(--spotlight)'}
                      onMouseLeave={ev => ev.currentTarget.style.color = 'var(--text-headline)'}
                    >
                      {e.title}
                    </h3>

                    {/* Event Metadata */}
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Calendar size={15} style={{ color: 'var(--spotlight)', flexShrink: 0 }} /> 
                        <strong style={{ color: 'var(--text-body)', fontWeight: 600 }}>
                          {new Date(e.date).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </strong>
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <MapPin size={15} style={{ color: 'var(--lacquer-red)', flexShrink: 0 }} /> 
                        <span style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {e.location}
                        </span>
                      </span>
                    </div>

                    {/* Price & Guarantee Box - Tối giản sang trọng chuẩn VNĐ */}
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between', 
                      marginBottom: 20, 
                      background: 'var(--canvas)', 
                      padding: '12px 16px', 
                      borderRadius: 14, 
                      border: '1px solid var(--border-default)' 
                    }}>
                      <div>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 700 }}>
                          GIÁ TỪ
                        </div>
                        <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--spotlight)', fontFamily: 'var(--font-heading)', lineHeight: 1.2 }}>
                          10.000 đ
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <ShieldCheck size={13} style={{ color: 'var(--spotlight)' }} /> Vé QR Bảo Mật
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--limelight)', fontWeight: 700, marginTop: 2 }}>
                          Check-in 0.2s
                        </div>
                      </div>
                    </div>

                    {/* Card Actions: Primary CTA & Compact Share */}
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 'auto', paddingTop: 8 }}>
                      {/* Compact Share Button with Dropdown/Direct Option */}
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button 
                          onClick={() => handleShare(e, 'facebook')} 
                          title="Chia sẻ lên Facebook"
                          style={{ 
                            background: 'rgba(66, 103, 178, 0.15)', 
                            border: '1px solid rgba(66, 103, 178, 0.35)', 
                            color: '#60A5FA', 
                            borderRadius: 10, 
                            width: 38, 
                            height: 38, 
                            cursor: 'pointer', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={ev => ev.currentTarget.style.background = '#4267B2'}
                          onMouseLeave={ev => ev.currentTarget.style.background = 'rgba(66, 103, 178, 0.15)'}
                        >
                          <IconFB />
                        </button>
                        <button 
                          onClick={() => handleShare(e, 'zalo')} 
                          title="Chia sẻ qua Zalo"
                          style={{ 
                            background: 'rgba(0, 104, 255, 0.15)', 
                            border: '1px solid rgba(0, 104, 255, 0.35)', 
                            color: '#38BDF8', 
                            borderRadius: 10, 
                            width: 38, 
                            height: 38, 
                            cursor: 'pointer', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={ev => { ev.currentTarget.style.background = '#0068FF'; ev.currentTarget.style.color = '#fff'; }}
                          onMouseLeave={ev => { ev.currentTarget.style.background = 'rgba(0, 104, 255, 0.15)'; ev.currentTarget.style.color = '#38BDF8'; }}
                        >
                          Zalo
                        </button>
                      </div>

                      {/* Main Booking Button */}
                      <button 
                        onClick={() => onSelectEvent(e.id)} 
                        style={{ 
                          flex: 1, 
                          padding: '11px 20px', 
                          borderRadius: 100, 
                          fontSize: '0.9rem',
                          fontWeight: 800,
                          fontFamily: 'var(--font-heading)',
                          letterSpacing: '0.02em',
                          background: 'linear-gradient(135deg, var(--spotlight), #D97706)',
                          color: '#000000',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          boxShadow: '0 4px 15px rgba(245, 158, 11, 0.3)',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={ev => {
                          ev.currentTarget.style.boxShadow = '0 6px 20px rgba(245, 158, 11, 0.5)';
                          ev.currentTarget.style.transform = 'scale(1.02)';
                        }}
                        onMouseLeave={ev => {
                          ev.currentTarget.style.boxShadow = '0 4px 15px rgba(245, 158, 11, 0.3)';
                          ev.currentTarget.style.transform = 'scale(1)';
                        }}
                      >
                        <Ticket size={16} /> Xem Vé & Đặt Chỗ →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* ── FOOTER CAO CẤP & SÁNG RÕ THEO THEME (LUMINA SIGNATURE FOOTER) ── */}
      <footer className="discovery-footer">
        {/* Ánh sáng nhấn Hoàng Kim / Heritage Gold tinh tế ở đỉnh footer */}
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: '60%',
            height: '2px',
            background: 'linear-gradient(90deg, transparent, #D97706, #EA580C, transparent)',
            opacity: 0.8
          }}
        />

        <div 
          className="discovery-footer-grid" 
          style={{ 
            display: 'grid', 
            gridTemplateColumns: 'minmax(320px, 1.8fr) minmax(220px, 1fr) minmax(260px, 1.2fr)', 
            gap: 48, 
            marginBottom: 36,
            alignItems: 'start'
          }}
        >
          {/* CỘT 1: THƯƠNG HIỆU & HỒ SƠ DOANH NGHIỆP */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <span className="discovery-brand-title" style={{ fontFamily: 'var(--font-heading)', fontWeight: 900, fontSize: '2rem', letterSpacing: '-0.5px' }}>
                Lu<span style={{ color: '#D97706' }}>mina</span>
              </span>
              <span className="heritage-seal" style={{ fontSize: '0.65rem', padding: '3px 8px', letterSpacing: '0.5px' }}>
                VIỆT NAM EDITION
              </span>
            </div>

            <p className="discovery-footer-desc" style={{ lineHeight: 1.7, fontSize: '0.88rem', margin: '0 0 20px', maxWidth: 460 }}>
              Hệ thống công nghệ quản lý vận hành và phân phối vé sự kiện chuẩn mực quốc tế. Đồng hành cùng các concert đỉnh cao, lễ hội âm nhạc và trải nghiệm văn hóa nghệ thuật đương đại Việt Nam.
            </p>

            {/* Khung nút Hồ sơ Doanh nghiệp & Hotline */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <button 
                  type="button"
                  className="discovery-footer-btn"
                  onClick={() => setShowCompanyModal(true)}
                  style={{
                    padding: '9px 20px',
                    borderRadius: 100,
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    transition: 'all 0.25s ease'
                  }}
                >
                  <Building2 size={16} />
                  <span>Hồ Sơ Doanh Nghiệp Lumina EMS</span>
                  <ChevronRight size={15} />
                </button>
              </div>

              {/* Thông tin liên hệ nhanh dạng thẻ pill sáng sủa, thanh lịch */}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="discovery-footer-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 8, fontSize: '0.82rem' }}>
                  <Phone size={14} color="#D97706" />
                  <span>Tổng đài: <strong>1900 6868</strong> (8:00 - 22:00)</span>
                </div>
                <div className="discovery-footer-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 8, fontSize: '0.82rem' }}>
                  <Mail size={14} color="#EA580C" />
                  <span>Email: <strong>contact@lumina.vn</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* CỘT 2: HỖ TRỢ KHÁCH HÀNG (INTERACTIVE CARDS) */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
              <div style={{ width: 3, height: 16, background: '#D97706', borderRadius: 2 }} />
              <h4 className="discovery-footer-heading" style={{ margin: 0, fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '0.98rem', letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                Hỗ Trợ Khách Hàng
              </h4>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { t: 'Hướng dẫn mua vé & sơ đồ ghế', k: 'guide', icon: Ticket },
                { t: 'Chính sách hoàn & hủy vé', k: 'refund', icon: CreditCard },
                { t: 'Câu hỏi thường gặp (FAQ)', k: 'faq', icon: HelpCircle }
              ].map(i => {
                const IconComponent = i.icon;
                return (
                  <div 
                    key={i.k} 
                    className="discovery-footer-link"
                    onClick={() => setInfoPage(i.k)} 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      padding: '10px 14px', 
                      borderRadius: 8, 
                      cursor: 'pointer', 
                      fontSize: '0.88rem', 
                      fontWeight: 600,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <IconComponent size={16} color="#D97706" />
                      <span>{i.t}</span>
                    </span>
                    <ChevronRight size={14} style={{ opacity: 0.6 }} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* CỘT 3: PHÁP LÝ & AN TOÀN DỮ LIỆU */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
              <div style={{ width: 3, height: 16, background: '#EA580C', borderRadius: 2 }} />
              <h4 className="discovery-footer-heading" style={{ margin: 0, fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '0.98rem', letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                Pháp Lý &amp; An Toàn
              </h4>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {[
                { t: 'Điều khoản & Quy định dịch vụ', k: 'terms', icon: FileText },
                { t: 'Liên hệ Ban Tổ Chức sự kiện', k: 'contact', icon: PhoneCall }
              ].map(i => {
                const IconComponent = i.icon;
                return (
                  <div 
                    key={i.k} 
                    className="discovery-footer-link"
                    onClick={() => setInfoPage(i.k)} 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      padding: '10px 14px', 
                      borderRadius: 8, 
                      cursor: 'pointer', 
                      fontSize: '0.88rem', 
                      fontWeight: 600,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <IconComponent size={16} color="#EA580C" />
                      <span>{i.t}</span>
                    </span>
                    <ChevronRight size={14} style={{ opacity: 0.6 }} />
                  </div>
                );
              })}
            </div>

            {/* Thẻ chứng nhận an ninh dữ liệu Nghị định 13 */}
            <div className="discovery-footer-compliance" style={{ 
              padding: '14px 16px', 
              borderRadius: 12, 
              display: 'flex', 
              alignItems: 'flex-start', 
              gap: 12 
            }}>
              <ShieldCheck size={22} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.8rem', lineHeight: 1.55 }}>
                <strong style={{ display: 'block', marginBottom: 3, fontWeight: 700, fontSize: '0.83rem' }}>
                  An Toàn &amp; Bảo Mật Dữ Liệu
                </strong>
                <span>Tuân thủ Nghị định 13/2023/NĐ-CP và mã hóa bảo mật chuẩn cấp cao cho mọi giao dịch đặt chỗ &amp; vé điện tử.</span>
              </div>
            </div>
          </div>
        </div>

        {/* DÒNG CHÂN TRANG BẢN QUYỀN */}
        <div 
          className="discovery-footer-bottom"
          style={{ 
            paddingTop: 22, 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            flexWrap: 'wrap', 
            gap: 12,
            fontSize: '0.82rem'
          }}
        >
          <div>
            © 2026 Lumina EMS Vietnam — Bản sắc Văn hóa Việt Nam &amp; Chuẩn Mực Quốc Tế.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#059669', fontWeight: 600 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#059669', boxShadow: '0 0 8px #059669' }} />
              Hệ thống vận hành ổn định 99.98% SLA
            </span>
            <span style={{ opacity: 0.4 }}>•</span>
            <span>Hà Nội • TP. Hồ Chí Minh • Đà Nẵng</span>
          </div>
        </div>
      </footer>

      {showAuthModal && <AuthModal mode={showAuthModal} onClose={() => setShowAuthModal(false)} onLogin={onLogin} />}
      {infoPage && <InfoModal pageKey={infoPage} onClose={() => setInfoPage(null)} />}
      <AboutCompanyModal isOpen={showCompanyModal} onClose={() => setShowCompanyModal(false)} />
    </div>
  );
}
