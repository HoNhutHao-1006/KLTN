import React from 'react';

const SIZE_PRESETS = {
  sm: {
    icon: 32,
    titleSize: '1.04rem',
    emsSize: '0.62rem',
    subSize: '0.68rem',
    gap: 10
  },
  md: {
    icon: 38,
    titleSize: '1.18rem',
    emsSize: '0.66rem',
    subSize: '0.72rem',
    gap: 11
  },
  lg: {
    icon: 48,
    titleSize: '1.42rem',
    emsSize: '0.74rem',
    subSize: '0.76rem',
    gap: 14
  }
};

export default function LuminaBrand({
  size = 'sm',
  showSubtitle = false,
  forceLightText = false,
  onClick,
  style
}) {
  const preset = SIZE_PRESETS[size] || SIZE_PRESETS.sm;
  const titleColor = forceLightText ? '#FFFFFF' : 'var(--text-headline)';
  const emsColor = forceLightText ? '#F5A623' : 'var(--spotlight)';
  const subColor = forceLightText ? 'rgba(226, 232, 240, 0.72)' : 'var(--text-secondary)';

  return (
    <div
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: preset.gap,
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none',
        flexShrink: 0,
        ...style
      }}
    >
      <img
        src="/lumina-icon.png"
        alt="Lumina EMS"
        width={preset.icon}
        height={preset.icon}
        style={{
          width: preset.icon,
          height: preset.icon,
          objectFit: 'contain',
          display: 'block',
          flexShrink: 0,
          filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.18))'
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', lineHeight: 1.1 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: showSubtitle ? 0 : 6, flexDirection: showSubtitle ? 'column' : 'row' }}>
          <span
            style={{
              fontFamily: 'var(--font-heading)',
              fontWeight: 600,
              fontSize: preset.titleSize,
              color: titleColor,
              letterSpacing: '-0.015em',
              lineHeight: 1.08
            }}
          >
            Lumina
          </span>
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontWeight: 600,
              fontSize: preset.emsSize,
              color: emsColor,
              letterSpacing: '0.18em',
              marginTop: showSubtitle ? 3 : 0,
              lineHeight: 1.1
            }}
          >
            EMS
          </span>
        </div>
        {showSubtitle && (
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontWeight: 400,
              fontSize: preset.subSize,
              color: subColor,
              marginTop: 3,
              letterSpacing: '0.01em',
              lineHeight: 1.2
            }}
          >
            Event Management System
          </span>
        )}
      </div>
    </div>
  );
}
