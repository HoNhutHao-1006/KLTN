import React, { useState } from 'react';
import { 
  X, MapPin, Building2, Phone, Mail, Award, Users, ShieldCheck, Sparkles, 
  Globe, Calendar, ArrowLeft, Cpu, Activity, CheckCircle2, ChevronRight, 
  Star, Compass, Layers, Landmark, FileText, Download, Check, ShieldAlert,
  CreditCard, ExternalLink, Briefcase, BarChart3, HelpCircle, Lock
} from 'lucide-react';

export default function AboutCompanyModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'legal' | 'tech' | 'network' | 'leadership' | 'partners'
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  if (!isOpen) return null;

  const handleDownloadProfile = () => {
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  return (
    <div
      className="modal-overlay custom-scrollbar"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(3, 5, 10, 0.92)',
        backdropFilter: 'blur(20px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        animation: 'modalFadeIn 0.3s ease-out'
      }}
    >
      <div
        className="modal-content custom-scrollbar"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'radial-gradient(ellipse at 50% -10%, #171E2E 0%, #0B0E17 55%, #05070B 100%)',
          border: '1.5px solid rgba(234, 179, 8, 0.45)',
          borderRadius: 28,
          maxWidth: 1100,
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: '0 30px 100px rgba(0, 0, 0, 0.95), 0 0 50px rgba(234, 179, 8, 0.25)',
          position: 'relative',
          color: '#FFF',
          animation: 'modalSlideUp 0.38s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Nút Đóng Cửa Sổ */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 24,
            right: 24,
            width: 44,
            height: 44,
            borderRadius: 14,
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(254, 240, 138, 0.3)',
            color: '#FEF08A',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 30,
            transition: 'all 0.25s ease'
          }}
          onMouseEnter={(e) => { 
            e.currentTarget.style.color = '#FFF'; 
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.4)'; 
            e.currentTarget.style.transform = 'rotate(90deg)';
          }}
          onMouseLeave={(e) => { 
            e.currentTarget.style.color = '#FEF08A'; 
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'; 
            e.currentTarget.style.transform = 'rotate(0deg)';
          }}
          aria-label="Đóng cửa sổ hồ sơ doanh nghiệp"
        >
          <X size={22} />
        </button>

        {/* ══════════════════════════════════════════════════════════════
            1. HERO EXECUTIVE HEADER — THƯƠNG HIỆU DOANH NGHIỆP ĐẲNG CẤP
            ══════════════════════════════════════════════════════════════ */}
        <div
          style={{
            padding: '52px 48px 32px',
            background: 'linear-gradient(180deg, rgba(234, 179, 8, 0.2) 0%, rgba(30, 41, 59, 0.3) 60%, transparent 100%)',
            borderBottom: '1px solid rgba(234, 179, 8, 0.25)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Họa tiết ánh sáng vàng kim tinh tế */}
          <div
            style={{
              position: 'absolute',
              right: -50,
              top: -50,
              width: 380,
              height: 380,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(254, 240, 138, 0.18) 0%, transparent 70%)',
              filter: 'blur(35px)',
              pointerEvents: 'none'
            }}
          />

          {/* Huy hiệu chính thức & Xác thực pháp lý */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', borderRadius: 100, background: 'rgba(234, 179, 8, 0.16)', border: '1px solid rgba(254, 240, 138, 0.5)', color: '#FEF08A', fontSize: '0.82rem', fontWeight: 800, letterSpacing: '0.04em' }}>
              <Sparkles size={15} color="#FEF08A" />
              TẬP ĐOÀN CÔNG NGHỆ SỰ KIỆN TIÊN PHONG VIỆT NAM
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 100, background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10B981', color: '#10B981', fontSize: '0.8rem', fontWeight: 700 }}>
              <ShieldCheck size={14} /> ĐÃ XÁC MINH PHÁP NHÂN &amp; GPKD SỞ KH&amp;ĐT TP.HCM
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 100, background: 'rgba(56, 189, 248, 0.15)', border: '1px solid #38BDF8', color: '#38BDF8', fontSize: '0.8rem', fontWeight: 700 }}>
              <Lock size={14} /> CHỨNG NHẬN ISO/IEC 27001:2022
            </div>
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-heading, Outfit)',
              fontSize: '2.8rem',
              fontWeight: 900,
              margin: '0 0 10px',
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
              background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 30%, #FEF08A 65%, #EAB308 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            LUMINA EMS VIETNAM CORP
          </h1>

          <p style={{ color: 'rgba(255, 245, 215, 0.92)', fontSize: '1.15rem', margin: '0 0 20px', maxWidth: 840, lineHeight: 1.65, fontWeight: 500 }}>
            Hệ sinh thái số hóa quản lý sự kiện và đặt vé thông minh — Tiên phong tích hợp <strong>Edge AI Vision, Instant VietQR Webhook, Chống nghẽn Hold-Seat 10 Phút</strong> và kiến trúc chuỗi cung ứng khép kín P2P, kết tinh niềm tự hào di sản ngàn năm <strong>Trống Đồng Đông Sơn</strong>.
          </p>

          {/* Thanh tác vụ nhanh */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 24 }}>
            <button
              onClick={handleDownloadProfile}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 20px',
                borderRadius: 12,
                background: downloadSuccess ? '#10B981' : 'linear-gradient(135deg, #EAB308, #B45309)',
                color: '#FFF',
                fontWeight: 800,
                fontSize: '0.88rem',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 6px 20px rgba(234, 179, 8, 0.35)',
                transition: 'all 0.25s'
              }}
            >
              {downloadSuccess ? (
                <>
                  <Check size={16} /> Đã Tải Hồ Sơ Năng Lực PDF (14.2 MB)
                </>
              ) : (
                <>
                  <Download size={16} /> Tải Hồ Sơ Năng Lực Doanh Nghiệp (PDF)
                </>
              )}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 12, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '0.85rem', color: '#E2E8F0' }}>
              <Building2 size={16} color="#FEF08A" /> Mã Số Thuế: <strong style={{ color: '#FEF08A' }}>0317894562</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 12, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '0.85rem', color: '#E2E8F0' }}>
              <CreditCard size={16} color="#38BDF8" /> Vốn Điều Lệ: <strong style={{ color: '#38BDF8' }}>50.000.000.000 VNĐ</strong>
            </div>
          </div>

          {/* ── THANH ĐIỀU HƯỚNG TAB CHUYÊN NGHIỆP ── */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { id: 'overview', label: '🌟 Tổng Quan & Năng Lực', icon: <Compass size={16} /> },
              { id: 'legal', label: '⚖️ Pháp Nhân & Tài Chính', icon: <Landmark size={16} /> },
              { id: 'tech', label: '⚡ Công Nghệ Lõi & R&D', icon: <Cpu size={16} /> },
              { id: 'network', label: '🏢 Mạng Lưới & Trụ Sở NOC', icon: <Building2 size={16} /> },
              { id: 'leadership', label: '🎓 Ban Lãnh Đạo & Cố Vấn', icon: <Award size={16} /> },
              { id: 'partners', label: '🤝 Đối Tác & Khách Hàng B2B', icon: <Briefcase size={16} /> },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 18px',
                  borderRadius: 100,
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: activeTab === tab.id ? '1.5px solid #FEF08A' : '1px solid rgba(254, 240, 138, 0.18)',
                  background: activeTab === tab.id ? 'linear-gradient(135deg, rgba(234, 179, 8, 0.35), rgba(180, 83, 9, 0.4))' : 'rgba(255, 255, 255, 0.04)',
                  color: activeTab === tab.id ? '#FFFBEB' : '#D1D5DB',
                  boxShadow: activeTab === tab.id ? '0 4px 18px rgba(234, 179, 8, 0.35)' : 'none',
                  transition: 'all 0.25s ease'
                }}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            2. NỘI DUNG CHI TIẾT THEO TAB
            ══════════════════════════════════════════════════════════════ */}
        <div style={{ padding: '36px 48px 48px' }}>

          {/* ── TAB 1: TỔNG QUAN & NĂNG LỰC CỐT LÕI ── */}
          {activeTab === 'overview' && (
            <div style={{ animation: 'tabFadeIn 0.3s ease-out' }}>
              {/* Thư Ngỏ & Cam Kết Doanh Nghiệp */}
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.1) 0%, rgba(15, 23, 42, 0.6) 100%)',
                  border: '1.2px solid rgba(234, 179, 8, 0.3)',
                  borderRadius: 20,
                  padding: '28px 32px',
                  marginBottom: 32,
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #EAB308, #B45309)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Sparkles size={24} color="#FFF" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#FEF08A' }}>
                      Thư Ngỏ Từ Ban Điều Hành &amp; Hội Đồng Sáng Lập
                    </h3>
                    <div style={{ fontSize: '0.82rem', color: '#94A3B8' }}>
                      Cam kết chất lượng vận hành sự kiện chuẩn mực quốc tế tại Việt Nam
                    </div>
                  </div>
                </div>
                <p style={{ margin: 0, color: '#E2E8F0', fontSize: '0.96rem', lineHeight: 1.75 }}>
                  "Trải qua nhiều năm kiến tạo và phục vụ hơn 500 sự kiện quy mô lớn, <strong>Lumina EMS</strong> tự hào là doanh nghiệp công nghệ tiên phong tại Việt Nam làm chủ hoàn toàn hệ thống đặt vé thời gian thực, quản lý vận hành hiện trường khép kín và bảo vệ quyền lợi tối cao của người tham dự. Chúng tôi cam kết mang lại sự minh bạch tuyệt đối về tài chính, xóa bỏ triệt để nạn phe vé và áp dụng chuẩn mực an ninh dữ liệu cao nhất cho mọi đối tác doanh nghiệp."
                </p>
                <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ fontSize: '0.85rem', color: '#FEF08A', fontWeight: 700 }}>
                    ✍️ Ban Tổng Giám Đốc &amp; Hội Đồng Quản Trị Lumina EMS Corp
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                    Chứng nhận bảo hiểm trách nhiệm sự kiện: <strong>20.000.000.000 VNĐ (Bảo Việt)</strong>
                  </div>
                </div>
              </div>

              {/* 5 Thẻ Chỉ Số Năng Lực Vận Hành Đỉnh Cao */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 16, marginBottom: 36 }}>
                {[
                  { num: '150,000+', label: 'Vé Điện Tử Phát Hành', desc: 'Mã QR động mã hoá chống sao chép', icon: '🎟️', color: '#FEF08A' },
                  { num: '500+', label: 'Sự Kiện Thành Công', desc: 'Concert, Gala, Lễ hội, Hội thảo B2B', icon: '🎪', color: '#38BDF8' },
                  { num: '120+', label: 'Tập Đoàn B2B Đồng Hành', desc: 'Vingroup, Sun Group, Viettel, FPT...', icon: '🤝', color: '#10B981' },
                  { num: '99.99%', label: 'Uptime SLA Cam Kết', desc: 'Cụm máy chủ Cloud tự động co giãn', icon: '⚡', color: '#F59E0B' },
                  { num: '< 0.3s', label: 'Tốc Độ Quét Vé Check-in', desc: 'AI Face & QR không bao giờ nghẽn cổng', icon: '⚡', color: '#A855F7' },
                ].map((stat, i) => (
                  <div
                    key={i}
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(234, 179, 8, 0.2)',
                      borderRadius: 18,
                      padding: '22px 18px',
                      textAlign: 'center',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    <div style={{ fontSize: '2.2rem', marginBottom: 6 }}>{stat.icon}</div>
                    <div style={{ fontFamily: 'var(--font-heading, Outfit)', fontSize: '1.85rem', fontWeight: 900, color: stat.color, marginBottom: 4 }}>
                      {stat.num}
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#FFF', marginBottom: 4 }}>{stat.label}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94A3B8', lineHeight: 1.4 }}>{stat.desc}</div>
                  </div>
                ))}
              </div>

              {/* 4 Trụ Cột Giá Trị Cốt Lõi */}
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10, color: '#FEF08A' }}>
                <Layers size={22} color="#FEF08A" /> 4 Trụ Cột Giá Trị Cốt Lõi Doanh Nghiệp
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18 }}>
                {[
                  {
                    title: '1. Đổi Mới Sáng Tạo (Innovation)',
                    desc: 'Liên tục nghiên cứu các mô hình Edge AI, Blockchain vé điện tử và thuật toán phân bổ ghế ngồi thông minh tối ưu doanh thu cho Ban Tổ Chức.',
                    icon: '🚀',
                    color: '#38BDF8'
                  },
                  {
                    title: '2. Toàn Vẹn Dữ Liệu (Data Integrity)',
                    desc: 'Toàn bộ dòng tiền bán vé, chứng từ mua sắm RFQ và đối soát kế toán được lưu trữ bất biến với chữ ký số E-Sign và mã hash kiểm định.',
                    icon: '🔒',
                    color: '#10B981'
                  },
                  {
                    title: '3. Bản Sắc Dân Tộc (Heritage Tech)',
                    desc: 'Tôn vinh văn hoá Việt qua biểu tượng Trống Đồng Đông Sơn, số hóa nghệ thuật truyền thống và đưa các lễ hội văn hóa vươn tầm quốc tế.',
                    icon: '🇻🇳',
                    color: '#EF4444'
                  },
                  {
                    title: '4. Tận Tâm Vì Khách Hàng (Client Centric)',
                    desc: 'Đội ngũ trực hiện trường 24/7, cam kết hoàn tiền nhanh theo chính sách minh bạch và đồng hành sát sao trong mọi tình huống khẩn cấp.',
                    icon: '💎',
                    color: '#FEF08A'
                  }
                ].map((pillar, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: 16,
                      padding: '20px',
                      transition: 'all 0.25s ease'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = pillar.color; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <div style={{ fontSize: '1.8rem', marginBottom: 10 }}>{pillar.icon}</div>
                    <h4 style={{ margin: '0 0 8px', fontSize: '1.02rem', fontWeight: 800, color: pillar.color }}>{pillar.title}</h4>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#94A3B8', lineHeight: 1.65 }}>{pillar.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB 2: PHÁP NHÂN & TÀI CHÍNH KIỂM TOÁN ── */}
          {activeTab === 'legal' && (
            <div style={{ animation: 'tabFadeIn 0.3s ease-out' }}>
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(15, 23, 42, 0.7) 100%)',
                  border: '1.5px solid rgba(16, 185, 129, 0.4)',
                  borderRadius: 22,
                  padding: '30px',
                  marginBottom: 28
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 54, height: 54, borderRadius: 14, background: 'linear-gradient(135deg, #10B981, #047857)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Landmark size={28} color="#FFF" />
                    </div>
                    <div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#10B981', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        THÔNG TIN PHÁP LÝ CHÍNH THỨC
                      </span>
                      <h2 style={{ margin: '2px 0 0', fontSize: '1.5rem', fontWeight: 900, color: '#FFF' }}>
                        CÔNG TY CỔ PHẦN TẬP ĐOÀN CÔNG NGHỆ SỰ KIỆN LUMINA VIỆT NAM
                      </h2>
                    </div>
                  </div>
                  <span style={{ padding: '6px 14px', borderRadius: 100, background: 'rgba(16, 185, 129, 0.2)', border: '1px solid #10B981', color: '#10B981', fontWeight: 800, fontSize: '0.82rem' }}>
                    🛡️ TÌNH TRẠNG: HOẠT ĐỘNG HỢP PHÁP
                  </span>
                </div>

                {/* Bảng Dữ Liệu Pháp Nhân Minh Bạch */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                  {[
                    { label: 'Tên Doanh Nghiệp Viết Tắt', val: 'LUMINA EMS VIETNAM CORP' },
                    { label: 'Mã Số Thuế / Giấy Phép KD', val: '0317894562' },
                    { label: 'Cơ Quan Cấp Giấy Phép', val: 'Sở Kế Hoạch & Đầu Tư TP. Hồ Chí Minh' },
                    { label: 'Ngày Cấp Phép Đầu Tiên', val: '15/03/2022 (Đăng ký thay đổi lần 4)' },
                    { label: 'Vốn Điều Lệ Đã Góp', val: '50.000.000.000 VNĐ (50 Tỷ Đồng)' },
                    { label: 'Người Đại Diện Pháp Luật', val: 'Hội Đồng Quản Trị & Tổng Giám Đốc' },
                    { label: 'Tài Khoản E-Invoice VAT', val: '0071000888999 (Vietcombank CN TP.HCM)' },
                    { label: 'Bảo Hiểm Trách Nhiệm Sự Kiện', val: 'Hợp đồng 20 Tỷ VNĐ (Bảo hiểm Bảo Việt)' },
                    { label: 'Đơn Vị Kiểm Toán Độc Lập', val: 'PwC Vietnam (Báo cáo thường niên)' },
                  ].map((row, idx) => (
                    <div key={idx} style={{ background: 'rgba(0,0,0,0.3)', padding: '14px 16px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
                      <div style={{ fontSize: '0.74rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 700 }}>{row.label}</div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#FEF08A', marginTop: 4 }}>{row.val}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Khối Chứng Chỉ An Ninh & Bản Quyền */}
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShieldCheck size={22} color="#10B981" /> Chứng Chỉ Tiêu Chuẩn Quốc Tế &amp; Sở Hữu Trí Tuệ
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                {[
                  {
                    name: 'ISO/IEC 27001:2022',
                    org: 'Tổ chức Tiêu chuẩn hóa Quốc tế (BSI cấp)',
                    desc: 'Chứng nhận Hệ thống Quản lý An toàn Thông tin, bảo mật tuyệt đối dữ liệu người mua vé và các giao dịch ngân hàng.',
                    badge: 'An Toàn Thông Tin',
                    color: '#38BDF8'
                  },
                  {
                    name: 'PCI-DSS Cấp Độ 1 (Level 1)',
                    org: 'Hội đồng Chuẩn bảo mật Thẻ Thanh toán Quốc tế',
                    desc: 'Tiêu chuẩn bảo mật nghiêm ngặt nhất thế giới dành cho các cổng xử lý giao dịch thẻ tín dụng Visa, Mastercard và Napas.',
                    badge: 'Bảo Mật Thẻ',
                    color: '#10B981'
                  },
                  {
                    name: 'Bản Quyền Đồ Họa Vector Trống Đồng',
                    org: 'Cục Bản Quyền Tác Giả — Bộ VHTT&DL',
                    desc: 'Đăng ký sở hữu độc quyền tác phẩm mỹ thuật ứng dụng Vector Trống Đồng Đông Sơn 3D trên nền tảng số hóa sự kiện.',
                    badge: 'Bản Quyền Tác Giả',
                    color: '#EF4444'
                  }
                ].map((cert, idx) => (
                  <div key={idx} style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: '0.72rem', padding: '3px 10px', borderRadius: 100, background: `${cert.color}20`, color: cert.color, fontWeight: 800 }}>
                        {cert.badge}
                      </span>
                      <CheckCircle2 size={18} color="#10B981" />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#FFF' }}>{cert.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#FEF08A', margin: '4px 0 8px' }}>{cert.org}</div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#94A3B8', lineHeight: 1.6 }}>{cert.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB 3: CÔNG NGHỆ ĐỘT PHÁ & R&D ── */}
          {activeTab === 'tech' && (
            <div style={{ animation: 'tabFadeIn 0.3s ease-out' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 20 }}>
                {[
                  {
                    title: 'Edge AI Face Check-in (Nhận Diện 68 Điểm)',
                    desc: 'Mô hình AI nhúng nhận diện gương mặt chấm công và soát vé dưới 0.3 giây, hoạt động ổn định ngay cả khi mất kết nối Internet tạm thời.',
                    badge: 'Edge AI Vision',
                    icon: '👁️',
                    color: '#38BDF8'
                  },
                  {
                    title: 'Instant VietQR Dynamic Webhook',
                    desc: 'Tự động tạo mã VietQR theo từng đơn hàng với độ chính xác số tiền tuyệt đối. Webhook ngân hàng xác nhận giao dịch thành công trong 3 giây.',
                    badge: 'FinTech Banking',
                    icon: '💳',
                    color: '#10B981'
                  },
                  {
                    title: 'Thuật Toán Hold-Seat 10 Phút Chống Tranh Ghế',
                    desc: 'Kiến trúc Distributed Locking phân tán ngăn chặn hiện tượng Race Condition khi hàng chục nghìn người cùng mua vé trong 1 giây mở bán.',
                    badge: 'High Concurrency',
                    icon: '🪑',
                    color: '#F59E0B'
                  },
                  {
                    title: 'AI Gemini Copilot Phân Tích Tính Khả Thi',
                    desc: 'Đánh giá ma trận rủi ro, dự báo tỷ lệ lấp đầy khán phòng và cân đối ngân sách mua sắm P&L tự động dựa trên 18 tham số dữ liệu thực nghiệm.',
                    badge: 'Predictive AI',
                    icon: '✨',
                    color: '#FEF08A'
                  },
                  {
                    title: 'Quy Trình Mua Sắm Khép Kín P2P (Procure-to-Pay)',
                    desc: 'Liên kết từ Yêu cầu mua sắm RFQ, So sánh báo giá ma trận 3 nhà cung cấp, E-Sign hợp đồng số hóa đến thanh toán giải ngân có phê duyệt.',
                    badge: 'Enterprise P2P',
                    icon: '📦',
                    color: '#A855F7'
                  },
                  {
                    title: 'Đồ Họa Vector Trống Đồng Đông Sơn 3D',
                    desc: 'Toàn bộ hoa văn Hạc bay, Mặt trời 14 tia và vòng tròn văn hoá được tính toán thuần toán học SVG vector, sắc nét tuyệt đối trên màn hình 8K.',
                    badge: 'Heritage Tech',
                    icon: '🇻🇳',
                    color: '#EF4444'
                  }
                ].map((t, i) => (
                  <div
                    key={i}
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1.2px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: 18,
                      padding: '24px',
                      transition: 'all 0.25s'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = t.color; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                      <span style={{ fontSize: '2rem' }}>{t.icon}</span>
                      <span style={{ fontSize: '0.72rem', padding: '3px 10px', borderRadius: 100, background: `${t.color}20`, color: t.color, fontWeight: 800 }}>
                        {t.badge}
                      </span>
                    </div>
                    <h4 style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 800, color: '#FFF' }}>{t.title}</h4>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: '#94A3B8', lineHeight: 1.65 }}>{t.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB 4: MẠNG LƯỚI CHI NHÁNH & TRUNG TÂM NOC ── */}
          {activeTab === 'network' && (
            <div style={{ animation: 'tabFadeIn 0.3s ease-out' }}>
              {/* Thẻ Đại Bản Doanh TP.HCM */}
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(234, 179, 8, 0.08) 50%, rgba(10, 6, 3, 0.8) 100%)',
                  border: '1.5px solid rgba(239, 68, 68, 0.45)',
                  borderRadius: 22,
                  padding: '30px',
                  marginBottom: 28
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 16,
                        background: 'linear-gradient(135deg, #EF4444, #991B1B)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 6px 20px rgba(239, 68, 68, 0.45)'
                      }}
                    >
                      <Building2 size={30} color="#FFF" />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#EF4444', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        ĐẠI BẢN DOANH ĐIỀU HÀNH TOÀN QUỐC
                      </div>
                      <h2 style={{ margin: '4px 0 0', fontSize: '1.65rem', fontWeight: 900, color: '#FFF' }}>
                        Trung Tâm Chỉ Huy &amp; Trụ Sở Chính TP. Hồ Chí Minh
                      </h2>
                    </div>
                  </div>
                  <span style={{ padding: '6px 14px', borderRadius: 100, background: 'rgba(16, 185, 129, 0.2)', border: '1px solid #10B981', color: '#10B981', fontWeight: 800, fontSize: '0.82rem' }}>
                    🟢 NOC ĐANG HOẠT ĐỘNG 24/7
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginTop: 20 }}>
                  <div style={{ background: 'rgba(0, 0, 0, 0.35)', borderRadius: 14, padding: '16px 18px', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#EF4444', fontWeight: 700, fontSize: '0.85rem', marginBottom: 6 }}>
                      <MapPin size={18} /> Địa Chỉ Trụ Sở Chính
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '0.98rem', lineHeight: 1.5 }}>
                      Tòa nhà Bitexco Financial Tower / 123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#94A3B8', marginTop: 4 }}>Tọa độ GPS: 10.7719° N, 106.7044° E</div>
                  </div>

                  <div style={{ background: 'rgba(0, 0, 0, 0.35)', borderRadius: 14, padding: '16px 18px', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#10B981', fontWeight: 700, fontSize: '0.85rem', marginBottom: 6 }}>
                      <Phone size={18} /> Tổng Đài Khẩn Cấp B2B
                    </div>
                    <div style={{ fontWeight: 900, fontSize: '1.25rem', color: '#10B981' }}>
                      1900 8888 99
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#D1D5DB', marginTop: 2 }}>Trực tổng đài kỹ thuật &amp; sự cố hiện trường 24/7</div>
                  </div>

                  <div style={{ background: 'rgba(0, 0, 0, 0.35)', borderRadius: 14, padding: '16px 18px', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#38BDF8', fontWeight: 700, fontSize: '0.85rem', marginBottom: 6 }}>
                      <Mail size={18} /> Kênh Hợp Tác Doanh Nghiệp
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#38BDF8' }}>
                      contact@lumina.vn
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#D1D5DB', marginTop: 2 }}>Ban Quan Hệ Cổ Đông &amp; Đấu Thầu Dự Án</div>
                  </div>

                  <div style={{ background: 'rgba(0, 0, 0, 0.35)', borderRadius: 14, padding: '16px 18px', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#F59E0B', fontWeight: 700, fontSize: '0.85rem', marginBottom: 6 }}>
                      <Activity size={18} /> Phòng Điều Hành Hiện Trường NOC
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                      Giám Sát 50+ Camera AI &amp; Luồng Vé
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#94A3B8', marginTop: 2 }}>Hạ tầng sao lưu kép Multi-Region AWS / VNPT</div>
                  </div>
                </div>
              </div>

              {/* Mạng Lưới 5 Chi Nhánh Toàn Quốc */}
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                <Globe size={22} color="#FEF08A" /> Hệ Thống Chi Nhánh &amp; Hub Vận Hành Trên Toàn Quốc
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
                {[
                  { city: 'TP. Hồ Chí Minh', addr: 'Bitexco Tower, Q.1', type: 'Trụ Sở Chính (HQ & R&D)', tag: 'Tổng Chỉ Huy', color: '#EF4444' },
                  { city: 'Thủ Đô Hà Nội', addr: 'Keangnam Landmark 72, Nam Từ Liêm', type: 'Văn Phòng Miền Bắc', tag: 'Kinh Doanh B2B', color: '#38BDF8' },
                  { city: 'TP. Đà Nẵng', addr: 'Indochina Riverside, Hải Châu', type: 'Hub Điều Phối Miền Trung', tag: 'Vận Hành Hiện Trường', color: '#10B981' },
                  { city: 'TP. Cần Thơ', addr: 'Vincom Plaza Xuân Khánh, Ninh Kiều', type: 'Văn Phòng Tây Nam Bộ', tag: 'Hội Thảo & Gala', color: '#A855F7' },
                  { city: 'TP. Phú Quốc', addr: 'Grand World Phú Quốc, Kiên Giang', type: 'Trung Tâm Festival Biển', tag: 'Sự Kiện Du Lịch', color: '#F59E0B' },
                ].map((b, i) => (
                  <div key={i} style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '16px' }}>
                    <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 4, background: `${b.color}20`, color: b.color, fontWeight: 800 }}>{b.tag}</span>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', margin: '8px 0 2px' }}>{b.city}</div>
                    <div style={{ fontSize: '0.8rem', color: '#FEF08A', marginBottom: 4 }}>{b.type}</div>
                    <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>{b.addr}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB 5: BAN LÃNH ĐẠO & CỐ VẤN HỌC THUẬT ── */}
          {activeTab === 'leadership' && (
            <div style={{ animation: 'tabFadeIn 0.3s ease-out' }}>
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.15), rgba(180, 83, 9, 0.08))',
                  border: '1.5px solid rgba(234, 179, 8, 0.4)',
                  borderRadius: 22,
                  padding: '30px',
                  marginBottom: 30
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                  <div style={{ width: 50, height: 50, borderRadius: 14, background: 'linear-gradient(135deg, #EAB308, #B45309)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Award size={28} color="#FFF" />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#FEF08A', fontWeight: 800 }}>
                      BẢO TRỢ HỌC THUẬT &amp; CỐ VẤN KHOA HỌC
                    </span>
                    <h3 style={{ margin: '2px 0 0', fontSize: '1.4rem', fontWeight: 900 }}>
                      Trường Đại Học Công Nghiệp TP. Hồ Chí Minh (IUH)
                    </h3>
                  </div>
                </div>

                <p style={{ color: '#E2E8F0', fontSize: '0.94rem', lineHeight: 1.7, margin: '0 0 20px' }}>
                  Hệ sinh thái công nghệ <strong>Lumina EMS</strong> được định hướng nghiên cứu chuyên sâu và thẩm định học thuật bởi các chuyên gia công nghệ thông tin hàng đầu:
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                  <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: 16, padding: '20px', border: '1px solid rgba(254, 240, 138, 0.3)' }}>
                    <div style={{ fontSize: '0.78rem', color: '#FEF08A', fontWeight: 800, textTransform: 'uppercase' }}>Giảng Viên Hướng Dẫn &amp; Cố Vấn Trưởng</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FFF', margin: '6px 0 2px' }}>TS. Võ Ngọc Tấn Phước</div>
                    <div style={{ fontSize: '0.84rem', color: '#94A3B8' }}>Khoa Công Nghệ Thông Tin — Bộ Môn Hệ Thống Thông Tin (IUH)</div>
                  </div>

                  <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: 16, padding: '20px', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
                    <div style={{ fontSize: '0.78rem', color: '#38BDF8', fontWeight: 800, textTransform: 'uppercase' }}>Nhóm Kỹ Sư R&amp;D Sáng Lập</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FFF', margin: '6px 0 2px' }}>Cao Hoàng Minh Cơ &amp; Hồ Nhựt Hào</div>
                    <div style={{ fontSize: '0.84rem', color: '#94A3B8' }}>Khóa 2022 – 2026 • Chuyên ngành Hệ Thống Thông Tin</div>
                  </div>
                </div>
              </div>

              {/* Đội ngũ Kỹ Sư & Ban Điều Hành */}
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                <Users size={22} color="#38BDF8" /> Đội Ngũ Nhân Sự Cấp Cao &amp; Chuyên Gia Vận Hành
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                {[
                  { role: 'Giám Đốc Công Nghệ (CTO)', desc: 'Chuyên gia Kiến trúc Cloud Microservices & Distributed Lock' },
                  { role: 'Giám Đốc Vận Hành Hiện Trường (COO)', desc: '10+ năm điều phối đại nhạc hội và lễ hội quốc tế' },
                  { role: 'Trưởng Ban An Ninh Mạng (CISO)', desc: 'Chuyên trách tuân thủ ISO 27001 và kiểm thử thâm nhập PCI' },
                  { role: 'Giám Đốc Quan Hệ Khách Hàng B2B', desc: 'Phụ trách ký kết đối tác tập đoàn và hợp đồng nguyên tắc' },
                ].map((item, idx) => (
                  <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '16px' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#FEF08A' }}>{item.role}</div>
                    <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginTop: 4, lineHeight: 1.5 }}>{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB 6: ĐỐI TÁC CHIẾN LƯỢC & KHÁCH HÀNG DOANH NGHIỆP ── */}
          {activeTab === 'partners' && (
            <div style={{ animation: 'tabFadeIn 0.3s ease-out' }}>
              <div style={{ marginBottom: 24 }}>
                <h3 style={{ margin: '0 0 6px', fontSize: '1.3rem', fontWeight: 800, color: '#FFF' }}>
                  Mạng Lưới Đối Tác Chiến Lược &amp; Khách Hàng Tiêu Biểu
                </h3>
                <div style={{ fontSize: '0.88rem', color: '#94A3B8' }}>
                  Lumina EMS đồng hành cùng các tập đoàn truyền thông, thương mại và các đơn vị sản xuất sự kiện lớn nhất Việt Nam.
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 30 }}>
                {[
                  { name: 'SpaceSpeakers Group', field: 'Âm nhạc & Đại nhạc hội Concert', events: '15+ Liveshow' },
                  { name: 'Yeah1 Network', field: 'Truyền thông & Gameshow truyền hình', events: '30+ Lễ hội' },
                  { name: 'Đài Truyền Hình Việt Nam (VTV)', field: 'Sự kiện quốc gia & Festival', events: '12+ Đại hội' },
                  { name: 'FPT Corporation', field: 'Hội thảo công nghệ Techday B2B', events: '8+ Hội nghị' },
                  { name: 'Vietcombank', field: 'Gala Dinner & Tri ân khách hàng VIP', events: '20+ Dạ tiệc' },
                  { name: 'Sun Group / Sun World', field: 'Festival du lịch & Pháo hoa quốc tế', events: '10+ Lễ hội lớn' },
                ].map((p, idx) => (
                  <div key={idx} style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(234, 179, 8, 0.25)', borderRadius: 16, padding: '18px', textAlign: 'center' }}>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#FEF08A', marginBottom: 4 }}>{p.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#94A3B8', marginBottom: 8 }}>{p.field}</div>
                    <span style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: 100, background: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontWeight: 700 }}>
                      ⭐ Đã phục vụ: {p.events}
                    </span>
                  </div>
                ))}
              </div>

              {/* Cam kết SLA Dịch Vụ Cho Khách Hàng Doanh Nghiệp */}
              <div style={{ padding: '22px 26px', background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <ShieldCheck size={22} color="#38BDF8" />
                  <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#BAE6FD' }}>
                    Chính Sách Cam Kết SLA Cho Khách Hàng Doanh Nghiệp (Enterprise SLA)
                  </h4>
                </div>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#E2E8F0', lineHeight: 1.7 }}>
                  Mọi hợp đồng tổ chức sự kiện B2B đều được đính kèm phụ lục cam kết chất lượng dịch vụ (SLA): Hoàn tiền 100% nếu có lỗi hệ thống do phần mềm, bồi thường thiệt hại tối đa 20 Tỷ VNĐ qua bảo hiểm sự kiện Bảo Việt và hỗ trợ kỹ thuật viên túc trực tại chỗ (On-site Engineer) xuyên suốt thời gian diễn ra sự kiện.
                </p>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              3. FOOTER HÀNH ĐỘNG DƯỚI CÙNG
              ══════════════════════════════════════════════════════════════ */}
          <div
            style={{
              marginTop: 40,
              paddingTop: 24,
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: '1.5rem' }}>🇻🇳</span>
              <div>
                <div style={{ fontSize: '0.88rem', color: '#FFF', fontWeight: 700 }}>
                  Trụ sở chính: <strong>123 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. Hồ Chí Minh</strong>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
                  Hotline Doanh Nghiệp: <strong>1900 8888 99</strong> • Email: <strong>contact@lumina.vn</strong>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                className="btn outline"
                onClick={handleDownloadProfile}
                style={{
                  borderRadius: 100,
                  padding: '11px 22px',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  borderColor: 'rgba(254, 240, 138, 0.35)',
                  color: '#FEF08A'
                }}
              >
                <Download size={16} /> Tải Hồ Sơ PDF
              </button>

              <button
                className="btn"
                onClick={onClose}
                style={{
                  borderRadius: 100,
                  padding: '11px 26px',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'linear-gradient(135deg, #EAB308, #B45309)',
                  color: '#FFF',
                  boxShadow: '0 4px 16px rgba(234, 179, 8, 0.4)'
                }}
              >
                <ArrowLeft size={16} /> Quay Lại
              </button>
            </div>
          </div>

        </div>
      </div>

      <style>{`
        @keyframes modalFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes modalSlideUp {
          from {
            opacity: 0;
            transform: translateY(28px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes tabFadeIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
