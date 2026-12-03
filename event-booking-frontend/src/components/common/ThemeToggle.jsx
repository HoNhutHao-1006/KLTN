import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle({ variant = 'pill', showLabel = true, className = '' }) {
  const { theme, toggleTheme, isDark } = useTheme();

  if (variant === 'icon-only') {
    return (
      <button
        onClick={toggleTheme}
        className={`theme-toggle-btn ${className}`}
        aria-label={isDark ? 'Chuyển sang chế độ Sáng (Bạch Ngọc Giấy Dó)' : 'Chuyển sang chế độ Tối (Dạ Khúc Sơn Mài)'}
        title={isDark ? 'Chế độ Sáng (Bạch Ngọc Giấy Dó)' : 'Chế độ Tối (Dạ Khúc Sơn Mài)'}
        style={{
          width: 38,
          height: 38,
          borderRadius: '50%',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: isDark ? 'rgba(232, 164, 73, 0.12)' : 'rgba(217, 119, 6, 0.12)',
          border: isDark ? '1px solid rgba(232, 164, 73, 0.35)' : '1px solid rgba(217, 119, 6, 0.35)',
          color: isDark ? '#F59E0B' : '#B45309',
          cursor: 'pointer',
          transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          boxShadow: isDark ? '0 0 12px rgba(245, 158, 11, 0.2)' : '0 2px 8px rgba(217, 119, 6, 0.15)',
        }}
      >
        {isDark ? (
          <Sun size={18} style={{ transition: 'transform 0.4s ease', transform: 'rotate(0deg)' }} />
        ) : (
          <Moon size={18} style={{ transition: 'transform 0.4s ease', transform: 'rotate(0deg)' }} />
        )}
      </button>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      className={`theme-toggle-pill ${className}`}
      aria-label="Chuyển chế độ Giao diện"
      title={isDark ? 'Đang ở Chế độ Tối — Bấm chuyển Sáng' : 'Đang ở Chế độ Sáng — Bấm chuyển Tối'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '5px 12px',
        borderRadius: 9999,
        background: isDark ? 'rgba(26, 29, 39, 0.85)' : 'rgba(243, 239, 230, 0.9)',
        border: isDark ? '1px solid rgba(245, 158, 11, 0.25)' : '1px solid rgba(180, 83, 9, 0.25)',
        cursor: 'pointer',
        fontSize: '0.82rem',
        fontWeight: 600,
        color: 'var(--text-headline)',
        backdropFilter: 'blur(8px)',
        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.06)',
      }}
    >
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: isDark
            ? 'linear-gradient(135deg, #F59E0B, #D97706)'
            : 'linear-gradient(135deg, #0F766E, #042F2E)',
          color: '#fff',
          boxShadow: isDark
            ? '0 0 8px rgba(245, 158, 11, 0.5)'
            : '0 0 6px rgba(15, 118, 110, 0.4)',
        }}
      >
        {isDark ? <Sun size={13} /> : <Moon size={13} />}
      </span>

      {showLabel && (
        <span className="theme-toggle-label" style={{ fontSize: '0.8rem', letterSpacing: '0.01em', userSelect: 'none' }}>
          {isDark ? 'Giao diện Tối' : 'Giao diện Sáng'}
        </span>
      )}
    </button>
  );
}
