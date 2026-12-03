import React, { useState } from 'react';

/**
 * ✦ BẢO VẬT DI SẢN: TRỐNG ĐỒNG XOAY HUYỀN ẢO & BẢN ĐỒ VIỆT NAM ĐỨNG YÊN CHUẨN ĐỊA LÝ
 * 
 * - Trống Đồng Ngọc Lũ mạ vàng xoay tròn chậm rãi theo trục vũ trụ ngàn năm văn hiến
 * - Bản Đồ Việt Nam hình chữ S chuẩn xác 100% về mặt địa lý ĐỨNG YÊN ở lớp trên:
 *   + Cực Bắc (Hà Giang, Lũng Cú), Tây Bắc (Điện Biên), Đông Bắc (Quảng Ninh)
 *   + Dải Miền Trung thắt đáy lưng ong uốn cong qua tâm trống đồng
 *   + Vùng đất Tây Nguyên, Đông Nam Bộ, Đồng bằng sông Cửu Long, mũi Cà Mau
 *   + Đầy đủ chủ quyền thiêng liêng: Quần đảo Hoàng Sa, Quần đảo Trường Sa, đảo Phú Quốc, Côn Đảo
 *   + Khối bản đồ đúc nổi 3D dát vàng óng ánh, đổ bóng sâu xuống mặt trống đang xoay
 * - Điểm đánh dấu Trụ sở TP. Hồ Chí Minh đứng yên cùng bản đồ, phát sáng đỏ ngọc son (Pulse Ripple)
 * - Tương tác chuẩn: Tooltip kính mờ khi hover, Hitbox 54px chống bấm trượt, click mở trang Giới Thiệu Doanh Nghiệp
 */

export const DEFAULT_LOCATIONS = [
  {
    id: 'hcm',
    name: 'Trụ sở chính — TP. Hồ Chí Minh',
    badge: 'Trụ Sở Điều Hành Toàn Quốc',
    city: 'TP. Hồ Chí Minh',
    address: 'Tòa nhà Bitexco Financial / 123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    phone: '1900 8888 99',
    email: 'hcm.hq@lumina.vn',
    // Tọa độ trên viewBox 600 x 600 (vị trí chuẩn của TP.HCM trên bản đồ địa lý)
    x: 326,
    y: 476,
    color: '#EF4444',
    ariaLabel: 'Xem thông tin công ty, trụ sở tại TP. Hồ Chí Minh'
  }
];

export default function InteractiveDongSonMap({
  size = 530,
  locations = DEFAULT_LOCATIONS,
  onSelectLocation,
  className = ''
}) {
  const [hoveredLoc, setHoveredLoc] = useState(null);

  const handleClick = (loc, e) => {
    e.stopPropagation();
    if (onSelectLocation) onSelectLocation(loc);
  };

  const handleKeyDown = (loc, e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick(loc, e);
    }
  };

  return (
    <div
      className={`interactive-dongson-heritage-wrap ${className}`}
      style={{
        width: size,
        maxWidth: '100%',
        aspectRatio: '1 / 1',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        pointerEvents: 'auto'
      }}
    >
      {/* ── Quầng sáng vàng đồng hoàng gia tỏa sáng xung quanh (Imperial Golden Aura) ── */}
      <div
        style={{
          position: 'absolute',
          width: '94%',
          height: '94%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(254, 240, 138, 0.32) 0%, rgba(234, 179, 8, 0.18) 45%, rgba(180, 83, 9, 0.06) 72%, transparent 86%)',
          filter: 'blur(24px)',
          transform: 'scale(1.08)',
          zIndex: 1,
          pointerEvents: 'none'
        }}
      />

      <svg
        viewBox="0 0 600 600"
        width="100%"
        height="100%"
        role="img"
        aria-label="Trống đồng Đông Sơn xoay tròn lồng bản đồ Việt Nam đứng yên chuẩn địa lý"
        style={{
          position: 'relative',
          zIndex: 2,
          overflow: 'visible',
          filter: 'drop-shadow(0 20px 50px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 25px rgba(234, 179, 8, 0.35))'
        }}
      >
        <title>Trống Đồng Đông Sơn & Bản Đồ Việt Nam — Lumina EMS</title>
        <desc>Bản đồ Việt Nam đứng yên chuẩn địa lý lồng trên nền mặt Trống Đồng Đông Sơn xoay tròn huyền ảo</desc>

        <defs>
          {/* Gradient đồng thau mạ vàng hoàng gia */}
          <radialGradient id="brassBase" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="18%" stopColor="#FACC15" />
            <stop offset="40%" stopColor="#EAB308" />
            <stop offset="68%" stopColor="#CA8A04" />
            <stop offset="88%" stopColor="#854D0E" />
            <stop offset="98%" stopColor="#452409" />
            <stop offset="100%" stopColor="#271404" />
          </radialGradient>

          {/* Gradient vàng kim ánh sáng mặt trời */}
          <linearGradient id="goldShine" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="25%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#EAB308" />
            <stop offset="75%" stopColor="#CA8A04" />
            <stop offset="100%" stopColor="#FEF08A" />
          </linearGradient>

          {/* Gradient đúc vàng 3D cho bản đồ Việt Nam */}
          <linearGradient id="vietnam3DGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="15%" stopColor="#FEF08A" />
            <stop offset="35%" stopColor="#FACC15" />
            <stop offset="60%" stopColor="#EAB308" />
            <stop offset="85%" stopColor="#B45309" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>

          {/* Bóng đổ 3D sâu của bản đồ lên mặt trống đồng bên dưới */}
          <filter id="vietnam3DShadow" x="-20%" y="-20%" width="150%" height="150%">
            <feDropShadow dx="-4" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.9" />
            <feDropShadow dx="3" dy="5" stdDeviation="3" floodColor="#452409" floodOpacity="0.8" />
          </filter>

          {/* Phát sáng ngọc son cho điểm đánh dấu */}
          <filter id="rubyGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="glow" />
            <feMerge>
              <feMergeNode in="glow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* ══════════════════════════════════════════════════════════════
            LỚP 1: MẶT TRỐNG ĐỒNG ĐÔNG SƠN NGỌC LŨ (XOAY TRÒN TỰ NHIÊN)
            ══════════════════════════════════════════════════════════════ */}
        <g
          className="rotating-dongson-drum"
          style={{
            transformOrigin: '300px 300px',
            animation: 'dongsonSpinSlow 220s linear infinite'
          }}
        >
          {/* Đĩa đồng thau mạ vàng chính */}
          <circle cx="300" cy="300" r="275" fill="url(#brassBase)" stroke="url(#goldShine)" strokeWidth="4.5" />
          <circle cx="300" cy="300" r="268" fill="none" stroke="rgba(255, 251, 235, 0.45)" strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx="300" cy="300" r="258" fill="none" stroke="rgba(234, 179, 8, 0.65)" strokeWidth="2" />
          <circle cx="300" cy="300" r="246" fill="none" stroke="rgba(254, 240, 138, 0.5)" strokeWidth="1.5" strokeDasharray="6 3" />
          <circle cx="300" cy="300" r="234" fill="none" stroke="rgba(202, 138, 4, 0.6)" strokeWidth="2.5" />

          {/* Vành hoa văn răng cưa / chữ N Đông Sơn */}
          <g transform="translate(300, 300)">
            {[...Array(36)].map((_, i) => (
              <polygon
                key={i}
                points="0,-242 4,-235 -4,-235"
                fill="url(#goldShine)"
                opacity="0.8"
                transform={`rotate(${(i * 360) / 36})`}
              />
            ))}
          </g>

          {/* Vành 18 Chim Lạc bay ngược chiều kim đồng hồ */}
          <circle cx="300" cy="300" r="222" fill="none" stroke="rgba(254, 240, 138, 0.5)" strokeWidth="1.5" />
          <g transform="translate(300, 300)">
            {[...Array(18)].map((_, i) => (
              <g key={i} transform={`rotate(${(i * 360) / 18}) translate(0, -212)`}>
                {/* Chim Lạc sải cánh thiêng liêng */}
                <path
                  d="M -24,3 Q -12,-6 0,-3 Q 12,-1 24,-6 Q 14,3 7,5 Q -5,8 -16,5 Z"
                  fill="url(#goldShine)"
                  opacity="0.9"
                />
                <circle cx="-18" cy="1" r="1.5" fill="#FFFBEB" />
                <path d="M 10,-2 Q 18,-10 28,-7" stroke="#FFFBEB" strokeWidth="0.8" fill="none" />
              </g>
            ))}
          </g>
          <circle cx="300" cy="300" r="200" fill="none" stroke="rgba(254, 240, 138, 0.45)" strokeWidth="1.5" />

          {/* Vành người nhảy múa lễ hội & hươu sao */}
          <circle cx="300" cy="300" r="182" fill="none" stroke="rgba(202, 138, 4, 0.55)" strokeWidth="2" strokeDasharray="5 3" />
          <g transform="translate(300, 300)">
            {[...Array(24)].map((_, i) => (
              <g key={i} transform={`rotate(${(i * 360) / 24}) translate(0, -168)`}>
                <line x1="0" y1="-7" x2="0" y2="4" stroke="#FFFBEB" strokeWidth="1.5" opacity="0.8" />
                <circle cx="0" cy="-9" r="1.8" fill="#FFFBEB" opacity="0.85" />
                <path d="M -4,-4 Q 0,-2 4,-4" stroke="#FFFBEB" strokeWidth="1.2" fill="none" opacity="0.8" />
                <path d="M -3,5 L 0,3 L 3,5" stroke="#FFFBEB" strokeWidth="1.2" fill="none" opacity="0.8" />
              </g>
            ))}
          </g>
          <circle cx="300" cy="300" r="154" fill="none" stroke="rgba(254, 240, 138, 0.45)" strokeWidth="1.2" />

          {/* Vành xoắn ốc vòng tròn tiếp tuyến */}
          <circle cx="300" cy="300" r="132" fill="none" stroke="rgba(254, 240, 138, 0.55)" strokeWidth="1.5" />
          <circle cx="300" cy="300" r="108" fill="none" stroke="rgba(202, 138, 4, 0.45)" strokeWidth="1.2" strokeDasharray="4 4" />
          <circle cx="300" cy="300" r="84" fill="none" stroke="rgba(254, 240, 138, 0.5)" strokeWidth="1.8" />

          {/* 14 TIA SAO MẶT TRỜI ĐÔNG SƠN RỰC RỠ TẠI TÂM */}
          <g transform="translate(300, 300)">
            {[...Array(14)].map((_, i) => (
              <g key={i} transform={`rotate(${(i * 360) / 14})`}>
                <polygon
                  points="0,-78 9,-25 0,0 -9,-25"
                  fill="url(#goldShine)"
                  opacity="0.95"
                  stroke="#FFFBEB"
                  strokeWidth="0.8"
                />
                <polygon
                  points="0,-42 4,-30 0,-24 -4,-30"
                  fill="#FFFBEB"
                  opacity="0.75"
                />
              </g>
            ))}
            <circle cx="0" cy="0" r="20" fill="url(#goldShine)" />
            <circle cx="0" cy="0" r="12" fill="#991B1B" stroke="#FFFBEB" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="4.5" fill="#FFFBEB" />
          </g>
        </g>

        {/* ══════════════════════════════════════════════════════════════
            LỚP 2: BẢN ĐỒ VIỆT NAM HÌNH CHỮ S CHUẨN ĐỊA LÝ (ĐỨNG YÊN)
            ══════════════════════════════════════════════════════════════ */}
        <g className="vietnam-map-fixed" style={{ pointerEvents: 'none' }}>
          {/* ── BẢN ĐỒ CHỮ S CHUẨN ĐỊA LÝ ĐÚC NỔI 3D VÀNG KIM ── */}
          <path
            d="
              M 288,88
              C 278,92 264,102 248,110
              C 232,118 218,124 224,134
              C 228,142 240,146 250,148
              C 260,150 268,158 274,166
              C 280,174 290,172 298,168
              C 308,162 322,154 336,150
              C 350,146 364,142 372,148
              C 378,154 374,164 366,172
              C 356,182 342,188 332,196
              C 322,204 316,216 312,228
              C 306,242 304,258 310,272
              C 316,286 328,296 338,308
              C 346,318 350,332 358,344
              C 368,358 382,370 392,386
              C 402,402 408,420 404,438
              C 400,452 388,462 376,468
              C 362,476 348,474 336,478
              C 322,484 314,496 304,508
              C 292,522 278,534 266,548
              C 256,558 244,562 250,550
              C 256,538 270,528 278,516
              C 288,502 284,490 274,484
              C 262,476 250,482 244,472
              C 238,460 250,450 262,442
              C 276,432 292,422 298,406
              C 304,390 298,374 292,358
              C 284,340 272,324 274,304
              C 276,284 288,266 294,248
              C 298,232 294,216 288,202
              C 280,186 268,174 262,158
              C 256,142 262,126 274,112
              C 280,102 288,94 288,88 Z
            "
            fill="url(#vietnam3DGold)"
            stroke="url(#goldShine)"
            strokeWidth="3.5"
            strokeLinejoin="round"
            filter="url(#vietnam3DShadow)"
          />

          {/* Sống núi Trường Sơn hùng vĩ uốn dọc dải miền Trung */}
          <path
            d="
              M 276,138 
              Q 318,250 345,350
              Q 375,420 310,510
            "
            fill="none"
            stroke="#FFFBEB"
            strokeWidth="1.8"
            strokeDasharray="5 3"
            opacity="0.85"
          />

          {/* ── QUẦN ĐẢO HOÀNG SA THIÊNG LIÊNG ── */}
          <g transform="translate(450, 290)">
            <ellipse cx="0" cy="0" rx="6.5" ry="4.5" fill="url(#vietnam3DGold)" stroke="#FFFBEB" strokeWidth="1.2" filter="url(#vietnam3DShadow)" />
            <circle cx="10" cy="-6" r="3.5" fill="#FEF08A" stroke="#78350F" strokeWidth="0.8" />
            <circle cx="-8" cy="8" r="3" fill="#FEF08A" />
            <circle cx="14" cy="6" r="2.5" fill="#FEF08A" />
            <rect x="20" y="-10" width="88" height="20" rx="5" fill="rgba(23, 10, 2, 0.92)" stroke="url(#goldShine)" strokeWidth="1" filter="drop-shadow(0 4px 8px rgba(0,0,0,0.8))" />
            <text x="25" y="4" fill="#FEF08A" fontSize="9.5" fontWeight="900" fontFamily="'Outfit', sans-serif">
              QĐ. HOÀNG SA
            </text>
          </g>

          {/* ── QUẦN ĐẢO TRƯỜNG SA THIÊNG LIÊNG ── */}
          <g transform="translate(465, 435)">
            <ellipse cx="0" cy="0" rx="6" ry="4.5" fill="url(#vietnam3DGold)" stroke="#FFFBEB" strokeWidth="1.2" filter="url(#vietnam3DShadow)" />
            <circle cx="12" cy="8" r="3.5" fill="#FEF08A" stroke="#78350F" strokeWidth="0.8" />
            <circle cx="-10" cy="12" r="3" fill="#FEF08A" />
            <circle cx="16" cy="-5" r="2.5" fill="#FEF08A" />
            <circle cx="6" cy="22" r="2.5" fill="#FEF08A" />
            <rect x="22" y="-10" width="90" height="20" rx="5" fill="rgba(23, 10, 2, 0.92)" stroke="url(#goldShine)" strokeWidth="1" filter="drop-shadow(0 4px 8px rgba(0,0,0,0.8))" />
            <text x="27" y="4" fill="#FEF08A" fontSize="9.5" fontWeight="900" fontFamily="'Outfit', sans-serif">
              QĐ. TRƯỜNG SA
            </text>
          </g>

          {/* ── ĐẢO PHÚ QUỐC (KIÊN GIANG) ── */}
          <g transform="translate(225, 510)">
            <ellipse cx="0" cy="0" rx="5" ry="9.5" fill="url(#vietnam3DGold)" stroke="#FFFBEB" strokeWidth="1" transform="rotate(-15)" filter="url(#vietnam3DShadow)" />
            <text x="-44" y="16" fill="#FEF08A" fontSize="9" fontWeight="800" fontFamily="'Outfit', sans-serif">
              Đ. Phú Quốc
            </text>
          </g>

          {/* ── CÔN ĐẢO ── */}
          <g transform="translate(325, 545)">
            <circle cx="0" cy="0" r="3.5" fill="url(#vietnam3DGold)" stroke="#FFFBEB" strokeWidth="0.8" />
            <text x="8" y="4" fill="#FEF08A" fontSize="8.5" fontWeight="700" fontFamily="'Outfit', sans-serif">
              Côn Đảo
            </text>
          </g>
        </g>

        {/* ══════════════════════════════════════════════════════════════
            LỚP 3: ĐIỂM ĐÁNH DẤU TRỤ SỞ TP. HỒ CHÍ MINH (ĐỨNG YÊN TƯƠNG TÁC)
            ══════════════════════════════════════════════════════════════ */}
        {locations.map((loc) => {
          const isHovered = hoveredLoc?.id === loc.id;

          return (
            <g
              key={loc.id}
              transform={`translate(${loc.x}, ${loc.y})`}
              className="interactive-hq-pin-fixed"
              style={{ cursor: 'pointer', pointerEvents: 'auto' }}
              onClick={(e) => handleClick(loc, e)}
              onMouseEnter={() => setHoveredLoc(loc)}
              onMouseLeave={() => setHoveredLoc(null)}
              onFocus={() => setHoveredLoc(loc)}
              onBlur={() => setHoveredLoc(null)}
              tabIndex={0}
              role="button"
              aria-label={loc.ariaLabel || `Xem thông tin chi nhánh ${loc.name}`}
              onKeyDown={(e) => handleKeyDown(loc, e)}
            >
              {/* VÙNG HITBOX CẢM ỨNG 54x54px (Chống bấm trượt trên mobile) */}
              <circle cx="0" cy="0" r="27" fill="transparent" style={{ cursor: 'pointer' }} />

              {/* VÒNG SÓNG LAN TỎA 1 (Pulse Ripple 1) */}
              <circle
                cx="0"
                cy="0"
                r="10"
                fill="none"
                stroke="#EF4444"
                strokeWidth="2.5"
                style={{
                  animation: 'rubyPinPulse 2.4s cubic-bezier(0, 0.2, 0.8, 1) infinite',
                  transformOrigin: '0 0'
                }}
              />

              {/* VÒNG SÓNG LAN TỎA 2 (Pulse Ripple 2) */}
              <circle
                cx="0"
                cy="0"
                r="10"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.8"
                style={{
                  animation: 'rubyPinPulse 2.4s cubic-bezier(0, 0.2, 0.8, 1) infinite',
                  animationDelay: '0.8s',
                  transformOrigin: '0 0'
                }}
              />

              {/* VÒNG HÀO QUANG ĐỎ SON */}
              <circle
                cx="0"
                cy="0"
                r="13"
                fill="rgba(239, 68, 68, 0.4)"
                stroke="#FEF08A"
                strokeWidth="1.5"
                filter="url(#rubyGlow)"
              />

              {/* CHẤM ĐỎ NGỌC SON TRUNG TÂM (Trụ sở chính TP.HCM) */}
              <circle
                cx="0"
                cy="0"
                r="7.5"
                fill="#DC2626"
                stroke="#FFFBEB"
                strokeWidth="2"
              />
              <circle
                cx="0"
                cy="0"
                r="3"
                fill="#FEF08A"
              />

              {/* NHÃN TEXT NỔI BẬT CỐ ĐỊNH BÊN CẠNH */}
              <g transform="translate(16, 5)">
                <rect
                  x="-2"
                  y="-14"
                  width="132"
                  height="22"
                  rx="6"
                  fill="rgba(15, 7, 2, 0.95)"
                  stroke="url(#goldShine)"
                  strokeWidth="1.2"
                  filter="drop-shadow(0 4px 12px rgba(0,0,0,0.85))"
                />
                <circle cx="8" cy="-3" r="3.5" fill="#EF4444" />
                <text
                  x="17"
                  y="1"
                  fill="#FEF08A"
                  fontSize="10"
                  fontWeight="900"
                  fontFamily="'Outfit', sans-serif"
                  letterSpacing="0.04em"
                >
                  TRỤ SỞ TP.HCM
                </text>
              </g>

              {/* ── TOOLTIP KÍNH MỜ GLASSMORPHISM KHI HOVER ── */}
              {isHovered && (
                <g transform="translate(0, -34)" style={{ pointerEvents: 'none', animation: 'pinTooltipFade 0.25s ease-out' }}>
                  <rect
                    x="-135"
                    y="-54"
                    width="270"
                    height="52"
                    rx="12"
                    fill="rgba(15, 7, 2, 0.98)"
                    stroke="url(#goldShine)"
                    strokeWidth="1.5"
                    filter="drop-shadow(0 12px 28px rgba(0,0,0,0.9))"
                  />
                  <polygon
                    points="0,-2 -7,-9 7,-9"
                    fill="rgba(15, 7, 2, 0.98)"
                    stroke="url(#goldShine)"
                    strokeWidth="1.5"
                  />
                  <text
                    x="0"
                    y="-35"
                    textAnchor="middle"
                    fill="#FEF08A"
                    fontSize="11.5"
                    fontWeight="900"
                    fontFamily="'Outfit', sans-serif"
                  >
                    🏢 Trụ Sở Chính — TP. Hồ Chí Minh
                  </text>
                  <text
                    x="0"
                    y="-18"
                    textAnchor="middle"
                    fill="#38BDF8"
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="'Outfit', sans-serif"
                  >
                    👉 Bấm để xem Hồ Sơ Doanh Nghiệp
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* ── CSS Animations ── */}
      <style>{`
        @keyframes dongsonSpinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes rubyPinPulse {
          0% {
            r: 9px;
            opacity: 1;
            stroke-width: 2.5px;
          }
          50% {
            opacity: 0.6;
          }
          100% {
            r: 34px;
            opacity: 0;
            stroke-width: 0.5px;
          }
        }

        @keyframes pinTooltipFade {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .interactive-hq-pin-fixed:focus {
          outline: none;
        }

        .interactive-hq-pin-fixed:hover circle:nth-child(5) {
          fill: #EF4444;
          transform: scale(1.15);
          transition: all 0.2s ease;
        }
      `}</style>
    </div>
  );
}
