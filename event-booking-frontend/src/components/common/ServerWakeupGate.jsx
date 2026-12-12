import React, { useEffect, useState, useCallback } from 'react';
import { HEALTH_URL } from '../../api/config';
import LuminaBrand from './LuminaBrand';

const MAX_RETRIES = 6;
const PER_ATTEMPT_TIMEOUT_MS = 12000;
const RETRY_DELAY_MS = 3500;
const SHOW_BANNER_DELAY_MS = 900;

/**
 * Cổng kiểm tra sức khỏe và đánh thức máy chủ Render (chỉ dựa vào GET /health).
 * Nếu máy chủ phản hồi nhanh (< 900ms), hiển thị ngay ứng dụng không nháy màn hình.
 * Nếu máy chủ Render Free đang ngủ, hiển thị màn hình chờ tiếng Việt và tự động thử lại.
 */
export default function ServerWakeupGate({ children }) {
  const [ready, setReady] = useState(false);
  const [showWakeupScreen, setShowWakeupScreen] = useState(false);
  const [attempt, setAttempt] = useState(1);
  const [failedError, setFailedError] = useState('');

  const pingHealthOnce = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PER_ATTEMPT_TIMEOUT_MS);
    try {
      const res = await fetch(HEALTH_URL, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return data && data.status === 'ok';
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  };

  const runWakeupSequence = useCallback(async () => {
    setFailedError('');
    setAttempt(1);

    const slowBannerTimer = setTimeout(() => {
      setShowWakeupScreen(true);
    }, SHOW_BANNER_DELAY_MS);

    for (let i = 1; i <= MAX_RETRIES; i++) {
      setAttempt(i);
      try {
        const ok = await pingHealthOnce();
        if (ok) {
          clearTimeout(slowBannerTimer);
          setReady(true);
          setShowWakeupScreen(false);
          return;
        }
      } catch (_) {
        setShowWakeupScreen(true);
      }

      if (i < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
      }
    }

    clearTimeout(slowBannerTimer);
    setShowWakeupScreen(true);
    setFailedError('Không thể kết nối tới máy chủ sau nhiều lần thử lại. Vui lòng kiểm tra kết nối mạng hoặc bấm "Thử kết nối lại".');
  }, []);

  useEffect(() => {
    runWakeupSequence();
  }, [runWakeupSequence]);

  if (ready) {
    return children;
  }

  if (!showWakeupScreen) {
    return null;
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      background: '#0B0F19',
      color: '#F8FAFC',
      fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
      textAlign: 'center'
    }}>
      <div style={{
        maxWidth: 460,
        width: '100%',
        padding: '28px 24px',
        borderRadius: 16,
        background: '#111827',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
          <LuminaBrand size="md" showSubtitle={true} forceLightText={true} />
        </div>
        <h2 style={{ margin: '0 0 10px', fontSize: '1.08rem', fontWeight: 600, color: '#EDEDEE' }}>
          Đang đánh thức máy chủ, vui lòng chờ khoảng 1 phút…
        </h2>

        {!failedError ? (
          <>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: '#CBD5E1', lineHeight: 1.6 }}>
              Hệ thống đang khởi động dịch vụ máy chủ sau thời gian nghỉ tiết kiệm tài nguyên. Ứng dụng sẽ tự động mở ngay khi máy chủ sẵn sàng (Lần thử {attempt}/{MAX_RETRIES}).
            </p>
            <div style={{ width: '100%', height: 6, background: '#1E293B', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{
                width: `${Math.min(100, Math.round((attempt / MAX_RETRIES) * 100))}%`,
                height: '100%',
                background: '#2563EB',
                transition: 'width 0.35s ease'
              }} />
            </div>
          </>
        ) : (
          <>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: '#FCA5A5', lineHeight: 1.6 }}>
              {failedError}
            </p>
            <button
              type="button"
              onClick={runWakeupSequence}
              style={{
                padding: '10px 20px',
                borderRadius: 8,
                border: 'none',
                background: '#0284C7',
                color: '#FFFFFF',
                fontWeight: 600,
                fontSize: '0.88rem',
                cursor: 'pointer'
              }}
            >
              Thử kết nối lại
            </button>
          </>
        )}
      </div>
    </div>
  );
}
