import React, { useState, useEffect, useRef } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  X, 
  Clock, 
  ShieldAlert, 
  Check, 
  FileText 
} from 'lucide-react';
import { notificationEmitter, installGlobalAlertInterceptor } from '../../utils/luminaNotification';

export default function LuminaNotificationContainer() {
  const [toasts, setToasts] = useState([]);
  const [activeModal, setActiveModal] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    // Kích hoạt bộ chặn alert toàn cục để đồng bộ thông báo
    installGlobalAlertInterceptor();

    const unsubToast = notificationEmitter.onToast((newToast) => {
      setToasts((prev) => [newToast, ...prev.slice(0, 4)]); // Giữ tối đa 5 toast
    });

    const unsubModal = notificationEmitter.onModal((modalConfig) => {
      setActiveModal(modalConfig);
      setInputValue(modalConfig.defaultValue || '');
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 100);
    });

    return () => {
      unsubToast();
      unsubModal();
    };
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleModalConfirm = () => {
    if (!activeModal) return;
    if (activeModal.mode === 'prompt') {
      if (!inputValue.trim()) {
        if (inputRef.current) inputRef.current.focus();
        return;
      }
      activeModal.onConfirm(inputValue.trim());
    } else {
      activeModal.onConfirm();
    }
    setActiveModal(null);
    setInputValue('');
  };

  const handleModalCancel = () => {
    if (!activeModal) return;
    activeModal.onCancel();
    setActiveModal(null);
    setInputValue('');
  };

  return (
    <>
      {/* ── 1. TOAST NOTIFICATIONS STACK (GÓC TRÊN BÊN PHẢI) ── */}
      <div 
        style={{
          position: 'fixed',
          top: 20,
          right: 24,
          zIndex: 999999,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          pointerEvents: 'none',
          maxWidth: '420px',
          width: 'calc(100vw - 48px)'
        }}
      >
        {toasts.map((toast) => (
          <ToastCard 
            key={toast.id} 
            toast={toast} 
            onClose={() => removeToast(toast.id)} 
          />
        ))}
      </div>

      {/* ── 2. ENTERPRISE ACTION MODAL / PROMPT DIALOG ── */}
      {activeModal && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999999,
            backgroundColor: 'rgba(5, 10, 20, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            animation: 'luminaFadeIn 0.2s ease-out'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleModalCancel();
          }}
        >
          <div 
            style={{
              width: '100%',
              maxWidth: 520,
              background: 'var(--card-bg, #0F172A)',
              border: '1px solid var(--border-color, rgba(255, 255, 255, 0.15))',
              borderRadius: 16,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6), 0 0 30px rgba(2, 132, 199, 0.15)',
              overflow: 'hidden',
              animation: 'luminaScaleUp 0.2s ease-out'
            }}
          >
            {/* Modal Header */}
            <div 
              style={{
                padding: '20px 24px 16px',
                borderBottom: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 12
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div 
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: activeModal.type === 'error' ? 'rgba(239, 68, 68, 0.15)' : 
                                activeModal.type === 'warning' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(2, 132, 199, 0.15)',
                    color: activeModal.type === 'error' ? '#EF4444' : 
                           activeModal.type === 'warning' ? '#F59E0B' : '#00F0FF',
                    border: `1px solid ${
                      activeModal.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : 
                      activeModal.type === 'warning' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(2, 132, 199, 0.3)'
                    }`
                  }}
                >
                  {activeModal.type === 'error' ? <ShieldAlert size={22} /> : 
                   activeModal.type === 'warning' ? <AlertTriangle size={22} /> : <FileText size={22} />}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary, #fff)' }}>
                    {activeModal.title}
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #94A3B8)', marginTop: 2 }}>
                    {activeModal.subtitle}
                  </div>
                </div>
              </div>

              <button 
                onClick={handleModalCancel}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-secondary, #94A3B8)',
                  cursor: 'pointer',
                  padding: 4,
                  borderRadius: 6,
                  display: 'flex'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px 24px' }}>
              {activeModal.message && (
                <p style={{ margin: '0 0 16px', fontSize: '0.9rem', color: 'var(--text-primary, #E2E8F0)', lineHeight: 1.5 }}>
                  {activeModal.message}
                </p>
              )}

              {activeModal.mode === 'prompt' && (
                <div>
                  {activeModal.presets && activeModal.presets.length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary, #94A3B8)', marginBottom: 6 }}>
                        GỢI Ý NHANH (BẤM ĐỂ CHỌN):
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {activeModal.presets.map((preset, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setInputValue(preset)}
                            style={{
                              padding: '5px 10px',
                              fontSize: '0.75rem',
                              borderRadius: 6,
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              background: inputValue === preset ? 'rgba(2, 132, 199, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                              color: inputValue === preset ? '#00F0FF' : 'var(--text-secondary, #CBD5E1)',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            + {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary, #94A3B8)', marginBottom: 6 }}>
                    Nội dung chi tiết (Bắt buộc):
                  </label>
                  <textarea
                    ref={inputRef}
                    rows={4}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={activeModal.placeholder}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        handleModalConfirm();
                      }
                    }}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1px solid var(--border-color, rgba(255, 255, 255, 0.15))',
                      background: 'rgba(0, 0, 0, 0.3)',
                      color: '#fff',
                      fontSize: '0.88rem',
                      fontFamily: 'inherit',
                      resize: 'vertical',
                      outline: 'none'
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: '0.72rem', color: 'var(--text-secondary, #64748B)' }}>
                    <span>Ấn Ctrl+Enter để xác nhận nhanh</span>
                    <span>{inputValue.length} ký tự</span>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div 
              style={{
                padding: '14px 24px',
                borderTop: '1px solid var(--border-color, rgba(255, 255, 255, 0.08))',
                background: 'rgba(0, 0, 0, 0.2)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 12
              }}
            >
              <button
                type="button"
                onClick={handleModalCancel}
                style={{
                  padding: '9px 18px',
                  borderRadius: 8,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  background: 'transparent',
                  color: 'var(--text-secondary, #94A3B8)',
                  cursor: 'pointer'
                }}
              >
                {activeModal.cancelText || 'Hủy Bỏ'}
              </button>

              <button
                type="button"
                onClick={handleModalConfirm}
                style={{
                  padding: '9px 20px',
                  borderRadius: 8,
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: activeModal.type === 'error' ? 'linear-gradient(135deg, #EF4444, #DC2626)' :
                              activeModal.type === 'warning' ? 'linear-gradient(135deg, #F59E0B, #D97706)' :
                              'linear-gradient(135deg, #0284C7, #0369A1)',
                  color: activeModal.type === 'info' || activeModal.type === undefined ? '#000' : '#fff',
                  boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)'
                }}
              >
                <Check size={16} />
                {activeModal.confirmText || 'Xác Nhận'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Animation Styles */}
      <style>{`
        @keyframes luminaSlideIn {
          from {
            opacity: 0;
            transform: translateY(-16px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes luminaFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes luminaScaleUp {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </>
  );
}

/**
 * Thẻ Toast thông báo đơn lẻ có thanh thời gian tự hủy
 */
function ToastCard({ toast, onClose }) {
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(100);
  const startTimeRef = useRef(Date.now());
  const remainingRef = useRef(toast.duration);

  useEffect(() => {
    if (toast.duration <= 0) return;

    const interval = 50;
    const timer = setInterval(() => {
      if (!isPaused) {
        remainingRef.current -= interval;
        const pct = Math.max(0, (remainingRef.current / toast.duration) * 100);
        setProgress(pct);

        if (remainingRef.current <= 0) {
          clearInterval(timer);
          onClose();
        }
      }
    }, interval);

    return () => clearInterval(timer);
  }, [toast.duration, isPaused, onClose]);

  const styleConfig = {
    success: {
      borderColor: 'rgba(16, 185, 129, 0.45)',
      glowColor: 'rgba(16, 185, 129, 0.2)',
      tagBg: 'rgba(16, 185, 129, 0.15)',
      tagColor: '#10B981',
      iconColor: '#10B981',
      progressBg: 'linear-gradient(90deg, #10B981, #34D399)',
      icon: <CheckCircle2 size={20} />
    },
    warning: {
      borderColor: 'rgba(245, 158, 11, 0.45)',
      glowColor: 'rgba(245, 158, 11, 0.2)',
      tagBg: 'rgba(245, 158, 11, 0.15)',
      tagColor: '#F59E0B',
      iconColor: '#F59E0B',
      progressBg: 'linear-gradient(90deg, #F59E0B, #FBBF24)',
      icon: <AlertTriangle size={20} />
    },
    error: {
      borderColor: 'rgba(239, 68, 68, 0.45)',
      glowColor: 'rgba(239, 68, 68, 0.2)',
      tagBg: 'rgba(239, 68, 68, 0.15)',
      tagColor: '#EF4444',
      iconColor: '#EF4444',
      progressBg: 'linear-gradient(90deg, #EF4444, #F87171)',
      icon: <AlertCircle size={20} />
    },
    info: {
      borderColor: 'rgba(2, 132, 199, 0.45)',
      glowColor: 'rgba(2, 132, 199, 0.2)',
      tagBg: 'rgba(2, 132, 199, 0.15)',
      tagcolor: 'var(--daylight)',
      iconcolor: 'var(--daylight)',
      progressBg: 'linear-gradient(90deg, #00F0FF, #3B82F6)',
      icon: <Info size={20} />
    }
  }[toast.type] || {
    borderColor: 'rgba(255, 255, 255, 0.2)',
    glowColor: 'rgba(255, 255, 255, 0.05)',
    tagBg: 'rgba(255, 255, 255, 0.1)',
    tagColor: '#fff',
    iconcolor: 'var(--daylight)',
    progressBg: '#00F0FF',
    icon: <Info size={20} />
  };

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      style={{
        pointerEvents: 'auto',
        background: 'var(--card-bg, #0B1120)',
        border: `1px solid ${styleConfig.borderColor}`,
        borderRadius: 12,
        padding: '14px 16px',
        boxShadow: `0 12px 28px -4px rgba(0, 0, 0, 0.65), 0 0 20px ${styleConfig.glowColor}`,
        backdropFilter: 'blur(16px)',
        position: 'relative',
        overflow: 'hidden',
        animation: 'luminaSlideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        transition: 'transform 0.2s ease, box-shadow 0.2s ease'
      }}
    >
      {/* Header dòng tag và timestamp */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ color: styleConfig.iconColor, display: 'flex', alignItems: 'center' }}>
            {styleConfig.icon}
          </div>
          <span 
            style={{
              padding: '2px 8px',
              borderRadius: 4,
              fontSize: '0.68rem',
              fontWeight: 800,
              letterSpacing: '0.5px',
              background: styleConfig.tagBg,
              color: styleConfig.tagColor,
              border: `1px solid ${styleConfig.borderColor}`
            }}
          >
            {toast.tag || 'LUMINA EMS'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary, #64748B)', display: 'flex', alignItems: 'center', gap: 3 }}>
            <Clock size={11} /> {toast.timestamp}
          </span>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary, #94A3B8)',
              cursor: 'pointer',
              padding: 2,
              borderRadius: 4,
              display: 'flex'
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Tiêu đề & Nội dung */}
      <div style={{ paddingLeft: 28 }}>
        {toast.title && (
          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary, #fff)', marginBottom: 3 }}>
            {toast.title}
          </div>
        )}
        <div 
          style={{ 
            fontSize: '0.82rem', 
            color: 'var(--text-secondary, #CBD5E1)', 
            lineHeight: 1.45,
            whiteSpace: 'pre-line' 
          }}
        >
          {toast.message}
        </div>

        {/* Nút tác vụ nếu có */}
        {toast.action && (
          <div style={{ marginTop: 8 }}>
            <button
              onClick={() => {
                toast.action.onClick();
                onClose();
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#fff',
                fontSize: '0.75rem',
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: 6,
                cursor: 'pointer'
              }}
            >
              {toast.action.label}
            </button>
          </div>
        )}
      </div>

      {/* Progress countdown bar */}
      {toast.duration > 0 && (
        <div 
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 3,
            background: 'rgba(255, 255, 255, 0.08)'
          }}
        >
          <div 
            style={{
              height: '100%',
              width: `${progress}%`,
              background: styleConfig.progressBg,
              transition: 'width 50ms linear'
            }}
          />
        </div>
      )}
    </div>
  );
}
