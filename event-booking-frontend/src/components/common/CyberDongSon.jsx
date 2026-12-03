import React, { useState } from 'react';

export default function CyberDongSon({ size = 580, interactive = true, className = '' }) {
  const [isHovered, setIsHovered] = useState(false);

  // 14 Tia sao mặt trời Đông Sơn
  const sunPoints = [];
  const totalRays = 14;
  for (let i = 0; i < totalRays; i++) {
    const angle = (i * 360) / totalRays;
    const rad = (angle * Math.PI) / 180;
    const nextRad = (((i + 0.5) * 360) / totalRays * Math.PI) / 180;
    const outerX = 300 + 72 * Math.cos(rad);
    const outerY = 300 + 72 * Math.sin(rad);
    const innerX = 300 + 28 * Math.cos(nextRad);
    const innerY = 300 + 28 * Math.sin(nextRad);
    sunPoints.push(`${outerX},${outerY} ${innerX},${innerY}`);
  }

  // 12 Chim Lạc sải cánh bay quanh mặt trời
  const birds = [];
  const totalBirds = 12;
  for (let i = 0; i < totalBirds; i++) {
    const angle = (i * 360) / totalBirds;
    birds.push(angle);
  }

  // 36 Điểm vạch đo góc công nghệ HUD
  const hudTicks = [];
  for (let i = 0; i < 36; i++) {
    const angle = i * 10;
    hudTicks.push(angle);
  }

  return (
    <div 
      className={`cyber-dong-son-wrapper ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        filter: isHovered 
          ? 'drop-shadow(0 0 35px rgba(245, 158, 11, 0.7)) drop-shadow(0 0 60px rgba(220, 38, 38, 0.45))'
          : 'drop-shadow(0 0 25px rgba(245, 158, 11, 0.45)) drop-shadow(0 0 45px rgba(220, 38, 38, 0.25))',
        transition: 'filter 0.4s ease, transform 0.4s ease',
        transform: isHovered ? 'scale(1.03)' : 'scale(1)',
        userSelect: 'none',
        pointerEvents: interactive ? 'auto' : 'none',
      }}
    >
      <svg 
        viewBox="0 0 600 600" 
        width={size} 
        height={size} 
        style={{ overflow: 'visible' }}
      >
        <defs>
          {/* Gradients */}
          <linearGradient id="cyberGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF2B2" />
            <stop offset="40%" stopColor="#F59E0B" />
            <stop offset="80%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#EF4444" />
          </linearGradient>

          <linearGradient id="neonCyanGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>

          <radialGradient id="sunCoreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF8E7" stopOpacity="1" />
            <stop offset="35%" stopColor="#F59E0B" stopOpacity="0.9" />
            <stop offset="70%" stopColor="#EF4444" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#B91C1C" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="radarSweepGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.35" />
            <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.15" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>

          {/* Glow Filters */}
          <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* ── 1. VÒNG HÀO QUANG RADAR QUÉT CÔNG NGHỆ ── */}
        <g style={{ 
          transformOrigin: '300px 300px', 
          animation: 'cyberRadarScan 6s linear infinite' 
        }}>
          <path 
            d="M 300,300 L 300,10 A 290 290 0 0 1 505,100 Z" 
            fill="url(#radarSweepGrad)"
            opacity="0.6"
          />
        </g>

        {/* ── 2. VÒNG NGOÀI CÙNG: THƯỚC ĐO GÓC ĐỘ HUD & TỌA ĐỘ VĂN HÓA ĐÔNG SƠN ── */}
        <g style={{ 
          transformOrigin: '300px 300px', 
          animation: 'cyberRotateCounter 80s linear infinite' 
        }}>
          {/* Vòng viền ngoài đứt khúc */}
          <circle cx="300" cy="300" r="290" fill="none" stroke="url(#cyberGoldGrad)" strokeWidth="1.8" strokeDasharray="16,8,4,8" opacity="0.85" />
          <circle cx="300" cy="300" r="282" fill="none" stroke="#38BDF8" strokeWidth="1" strokeDasharray="2,6" opacity="0.6" />

          {/* Các vạch đo góc HUD */}
          {hudTicks.map((angle) => {
            const rad = (angle * Math.PI) / 180;
            const isMajor = angle % 30 === 0;
            const x1 = 300 + 290 * Math.cos(rad);
            const y1 = 300 + 290 * Math.sin(rad);
            const x2 = 300 + (isMajor ? 276 : 282) * Math.cos(rad);
            const y2 = 300 + (isMajor ? 276 : 282) * Math.sin(rad);
            return (
              <line 
                key={angle} 
                x1={x1} 
                y1={y1} 
                x2={x2} 
                y2={y2} 
                stroke={isMajor ? '#F59E0B' : 'rgba(56,189,248,0.7)'} 
                strokeWidth={isMajor ? 2 : 1} 
              />
            );
          })}

          {/* Tọa độ công nghệ số hóa di sản */}
          <text x="300" y="22" fill="#F59E0B" fontSize="7.5" fontFamily="monospace" fontWeight="900" textAnchor="middle" letterSpacing="2">
            00° • DONG SON HERITAGE CYBER MATRIX • LAT 21.0285° N
          </text>
          <text x="578" y="303" fill="#38BDF8" fontSize="7.5" fontFamily="monospace" fontWeight="900" textAnchor="middle" transform="rotate(90 578 303)" letterSpacing="2">
            90° • LUMINA VIETNAM PROTOCOL
          </text>
          <text x="300" y="586" fill="#F59E0B" fontSize="7.5" fontFamily="monospace" fontWeight="900" textAnchor="middle" letterSpacing="2">
            180° • ĐẠI VIỆT HOÀNG GIA • LONG 105.8542° E
          </text>
          <text x="22" y="303" fill="#38BDF8" fontSize="7.5" fontFamily="monospace" fontWeight="900" textAnchor="middle" transform="rotate(-90 22 303)" letterSpacing="2">
            270° • QUANTUM TICKET NETWORK
          </text>
        </g>

        {/* ── 3. VÒNG CHIM LẠC SẢI CÁNH (THUẬN CHIỀU KIM ĐỒNG HỒ) ── */}
        <g style={{ 
          transformOrigin: '300px 300px', 
          animation: 'cyberRotateClockwise 48s linear infinite' 
        }}>
          {/* Đường dẫn quỹ đạo chim Lạc */}
          <circle cx="300" cy="300" r="248" fill="none" stroke="url(#cyberGoldGrad)" strokeWidth="2" opacity="0.9" />
          <circle cx="300" cy="300" r="218" fill="none" stroke="url(#cyberGoldGrad)" strokeWidth="1.6" opacity="0.75" />

          {/* 12 Chim Lạc thiêng cách điệu */}
          {birds.map((angle) => (
            <g key={angle} transform={`rotate(${angle} 300 300)`}>
              {/* Thân & Cánh Chim Lạc (Ngọc Lũ Sacred Crane) */}
              <path 
                d="M 285,67 
                   C 292,62 305,62 315,68 
                   C 328,75 338,62 344,56 
                   C 338,72 328,84 316,84 
                   C 305,84 296,80 290,75 
                   Z" 
                fill="url(#cyberGoldGrad)" 
                filter="url(#neonGlow)"
              />
              {/* Mỏ dài đặc trưng của Chim Lạc Đông Sơn */}
              <path 
                d="M 344,56 L 360,50 L 342,60 Z" 
                fill="#FFF8E7" 
              />
              {/* Đuôi lông dài vút bay */}
              <path 
                d="M 285,67 C 275,70 262,80 252,94 C 265,86 278,80 290,75 Z" 
                fill="#F59E0B" 
                opacity="0.85"
              />
              {/* Mắt chim phát sáng neon */}
              <circle cx="334" cy="64" r="1.8" fill="#EF4444" />
            </g>
          ))}
        </g>

        {/* ── 4. VÒNG HOA VĂN RĂNG CƯA & TAM GIÁC HÌNH HỌC (NGƯỢC CHIỀU) ── */}
        <g style={{ 
          transformOrigin: '300px 300px', 
          animation: 'cyberRotateCounter 36s linear infinite' 
        }}>
          <circle cx="300" cy="300" r="198" fill="none" stroke="url(#cyberGoldGrad)" strokeWidth="1.8" opacity="0.9" />
          <circle cx="300" cy="300" r="172" fill="none" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="5,5" opacity="0.8" />

          {/* Vòng tam giác răng cưa đối xứng */}
          {Array.from({ length: 28 }).map((_, i) => {
            const a = (i * 360) / 28;
            return (
              <polygon
                key={i}
                points="296,104 304,104 300,118"
                fill="url(#cyberGoldGrad)"
                transform={`rotate(${a} 300 300)`}
                opacity="0.85"
              />
            );
          })}
        </g>

        {/* ── 5. VÒNG CHÂU BÁU & MẮT CÔNG ĐỒNG TÂM ── */}
        <g style={{ 
          transformOrigin: '300px 300px', 
          animation: 'cyberRotateClockwise 28s linear infinite' 
        }}>
          <circle cx="300" cy="300" r="156" fill="none" stroke="#38BDF8" strokeWidth="1.5" opacity="0.75" />
          <circle cx="300" cy="300" r="132" fill="none" stroke="url(#cyberGoldGrad)" strokeWidth="1.8" opacity="0.9" />

          {Array.from({ length: 24 }).map((_, i) => {
            const a = (i * 360) / 24;
            return (
              <g key={i} transform={`rotate(${a} 300 300)`}>
                <circle cx="300" cy="144" r="3.5" fill="none" stroke="#F59E0B" strokeWidth="1.2" />
                <circle cx="300" cy="144" r="1.5" fill="#EF4444" />
              </g>
            );
          })}
        </g>

        {/* ── 6. VÒNG QUẢ TRÁM NỘI TÂM ── */}
        <g style={{ 
          transformOrigin: '300px 300px', 
          animation: 'cyberRotateCounter 20s linear infinite' 
        }}>
          <circle cx="300" cy="300" r="114" fill="none" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="3,3" opacity="0.85" />
          <circle cx="300" cy="300" r="92" fill="none" stroke="url(#cyberGoldGrad)" strokeWidth="2" opacity="0.95" />

          {Array.from({ length: 16 }).map((_, i) => {
            const a = (i * 360) / 16;
            return (
              <polygon
                key={i}
                points="300,188 305,198 300,208 295,198"
                fill="#38BDF8"
                transform={`rotate(${a} 300 300)`}
                opacity="0.8"
              />
            );
          })}
        </g>

        {/* ── 7. TÂM ĐIỂM: MẶT TRỜI 14 TIA SÁNG THẦN THÁNH PHÁT QUANG (SOLAR CORE) ── */}
        <g style={{ filter: 'url(#neonGlow)' }}>
          {/* Quầng sáng năng lượng tâm điểm */}
          <circle cx="300" cy="300" r="82" fill="url(#sunCoreGlow)" />

          {/* Vòng xoay mặt trời Đông Sơn */}
          <g style={{ 
            transformOrigin: '300px 300px', 
            animation: 'cyberPulseSun 4s ease-in-out infinite' 
          }}>
            <polygon 
              points={sunPoints.join(' ')} 
              fill="url(#cyberGoldGrad)" 
              stroke="#FFF8E7" 
              strokeWidth="1.8"
            />
            {/* Tâm cầu ruby hoàng cung */}
            <circle cx="300" cy="300" r="18" fill="radial-gradient(circle, #EF4444 0%, #B91C1C 70%, #7F1D1D 100%)" stroke="#FFF2B2" strokeWidth="2" />
            <circle cx="300" cy="300" r="7" fill="#FFE4E6" />
          </g>
        </g>
      </svg>

      {/* ── KEYFRAME ANIMATIONS (INLINE CSS) ── */}
      <style>{`
        @keyframes cyberRotateClockwise {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes cyberRotateCounter {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes cyberRadarScan {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes cyberPulseSun {
          0%, 100% { transform: scale(1); opacity: 0.95; }
          50% { transform: scale(1.08); opacity: 1; filter: drop-shadow(0 0 15px #F59E0B); }
        }
      `}</style>
    </div>
  );
}
