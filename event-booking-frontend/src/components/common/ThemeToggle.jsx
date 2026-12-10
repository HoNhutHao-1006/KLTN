import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle({ variant = 'pill', showLabel = true, className = '' }) {
  const { toggleTheme, isDark } = useTheme();

  if (variant === 'icon-only') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className={`theme-toggle-btn ${className}`}
        aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        title={isDark ? 'Giao diện sáng' : 'Giao diện tối'}
        style={{
          width: 36,
          height: 36,
          borderRadius: 8,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--ground)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--text-secondary)',
          cursor: 'pointer',
          transition: 'background-color 140ms ease, border-color 140ms ease, color 140ms ease'
        }}
      >
        {isDark ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`theme-toggle-pill ${className}`}
      aria-label="Chuyển chế độ giao diện"
      title={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        height: 36,
        padding: showLabel ? '0 12px' : '0 10px',
        borderRadius: 8,
        background: 'var(--ground)',
        border: '1px solid var(--border-subtle)',
        cursor: 'pointer',
        fontSize: '0.82rem',
        fontWeight: 500,
        color: 'var(--text-secondary)',
        transition: 'background-color 140ms ease, border-color 140ms ease, color 140ms ease'
      }}
    >
      {isDark ? <Sun size={15} strokeWidth={1.5} /> : <Moon size={15} strokeWidth={1.5} />}
      {showLabel && (
        <span className="theme-toggle-label" style={{ fontSize: '0.8rem', userSelect: 'none' }}>
          {isDark ? 'Chế độ tối' : 'Chế độ sáng'}
        </span>
      )}
    </button>
  );
}
