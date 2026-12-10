import React from 'react';

/**
 * BẢO VẬT DI SẢN: TRỐNG ĐỒNG NGỌC LŨ / ĐÔNG SƠN NGUYÊN BẢN CỔ TRUYỀN
 * Tái hiện hiện vật nguyên bản bảo vật quốc gia:
 * - 14 tia sao Mặt Trời rực rỡ ở tâm
 * - Hoa văn khắc nổi (bas-relief) chim Lạc bay, người giã gạo, hươu sao, thuyền rồng
 * - Chất liệu đồng thau cổ điểm ánh rỉ xanh ngọc bích (patina verdigris) trầm mặc, tôn nghiêm
 * - Chuyển động xoay chậm rãi theo trục vũ trụ, không hiệu ứng sci-fi lai tạp
 */
export default function DongSonHeritage({ 
  size = 520, 
  opacity = 0.95, 
  className = '',
  onClick,
  showLabel = true
}) {
  return (
    <div 
      className={`dong-son-heritage-container ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: opacity,
        userSelect: 'none',
        pointerEvents: onClick ? 'auto' : 'none',
        cursor: onClick ? 'pointer' : 'default'
      }}
      onClick={onClick}
    >
      {/* Quầng sáng đồng thau hoàng gia lan tỏa phía sau (Imperial Bronze Glow) */}
      <div 
        style={{
          position: 'absolute',
          width: '92%',
          height: '92%',
          borderRadius: '50%',
          background: 'var(--raised)',
          filter: 'blur(20px)',
          transform: 'scale(1.08)',
          zIndex: 1
        }}
      />

      {/* Mặt Trống Đồng Ngọc Lũ xoay chậm tôn nghiêm */}
      <img
        src="/assets/dong_son_authentic.png"
        alt="Trống Đồng Đông Sơn Ngọc Lũ"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          borderRadius: '50%',
          filter: 'drop-shadow(0 14px 40px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 28px rgba(212, 175, 55, 0.28))',
          animation: 'heritageRotate 180s linear infinite',
          zIndex: 2,
          display: 'block'
        }}
      />

      {/* Huy hiệu di sản tinh tế chân đế */}
      {showLabel && (
        <div 
          style={{
            position: 'absolute',
            bottom: -14,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(15, 18, 28, 0.92)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            padding: '6px 18px',
            borderRadius: 100,
            boxShadow: 'var(--shadow-elevated)',
            zIndex: 4,
            pointerEvents: 'auto',
            transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
          }}
        >
          <span style={{ display: "none" }} />
          <span style={{ 
            fontSize: '10.5px', 
            fontWeight: 600, 
            color: 'var(--text-headline)', 
            letterSpacing: '0.01em', 
            fontFamily: 'var(--font-heading)',
            textTransform: 'none'
          }}>
            Bảo Vật Trống Đồng Đông Sơn
          </span>
          <span style={{ 
            fontSize: '9.5px', 
            color: 'var(--spotlight)', 
            background: 'var(--spotlight-soft)',
            padding: '1px 6px',
            borderRadius: 4,
            fontWeight: 600 
          }}>
            Ngọc Lũ
          </span>
        </div>
      )}

      {/* Animation chuyển động tròn tĩnh tại */}
      <style>{`
        @keyframes heritageRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

