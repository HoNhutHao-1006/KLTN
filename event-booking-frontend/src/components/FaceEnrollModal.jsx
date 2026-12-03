import React, { useEffect, useRef, useState } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import { Camera, CheckCircle, X, ShieldAlert, Sparkles, RefreshCw } from 'lucide-react';
import {
  loadFaceModels,
  areFaceModelsLoaded,
  resetFaceModelsCache,
  analyzeSingleFaceFrame
} from '../utils/faceModelLoader';

export default function FaceEnrollModal({ orderId, onClose }) {
  const videoRef = useRef(null);
  const [loaded, setLoaded] = useState(areFaceModelsLoaded());
  const [loadingStage, setLoadingStage] = useState('Đang tải mô hình…');
  const [modelError, setModelError] = useState('');
  const [status, setStatus] = useState('idle'); // idle | capturing | success | error | fallback
  const [errorMessage, setErrorMessage] = useState('');

  const initModels = async () => {
    setModelError('');
    setLoadingStage('Đang tải mô hình…');
    try {
      await loadFaceModels((stage) => setLoadingStage(stage));
      setLoaded(true);
    } catch (err) {
      setLoaded(false);
      setModelError(err?.message || 'Không thể tải mô hình nhận diện khuôn mặt từ "/models".');
    }
  };

  useEffect(() => {
    let isMounted = true;
    loadFaceModels((stage) => {
      if (isMounted) setLoadingStage(stage);
    })
      .then(() => {
        if (isMounted) setLoaded(true);
      })
      .catch((err) => {
        if (isMounted) {
          setLoaded(false);
          setModelError(err?.message || 'Không thể tải mô hình nhận diện khuôn mặt từ "/models".');
        }
      });
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    // Chỉ cho phép bật camera SAU KHI 3 mô hình đã nạp xong
    if (!loaded || !areFaceModelsLoaded() || modelError || status === 'fallback') return;
    let stream = null;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('fallback');
      return;
    }

    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } })
      .then(s => {
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(err => {
        console.error('Camera error in enroll modal:', err);
        setStatus('fallback');
      });

    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [loaded, modelError, status]);

  const enroll = async () => {
    if (!loaded || !areFaceModelsLoaded()) {
      setErrorMessage('Mô hình nhận diện chưa tải xong. Vui lòng đợi trong giây lát!');
      return;
    }
    if (status === 'capturing' || !videoRef.current) return;

    setStatus('capturing');
    setErrorMessage('');

    try {
      const frameRes = await analyzeSingleFaceFrame(videoRef.current, 0.5);
      if (!frameRes.ok) {
        setStatus('error');
        setErrorMessage(frameRes.reason);
        return;
      }

      const res = await fetchGraphQL(`
        mutation EnrollFace($orderId: ID!, $descriptor: [Float!]!, $quality: Float) {
          enrollFace(orderId: $orderId, descriptor: $descriptor, quality: $quality)
        }
      `, { orderId, descriptor: frameRes.descriptor, quality: frameRes.score });

      if (res && res.enrollFace === true) {
        setStatus('success');
      } else {
        setStatus('error');
        setErrorMessage('Đăng ký khuôn mặt thất bại. Vui lòng thử lại.');
      }
    } catch (err) {
      console.error('Enroll Face error:', err);
      setStatus('error');
      setErrorMessage(err?.message || 'Lỗi xử lý nhận diện khuôn mặt. Bạn có thể dùng mã QR để vào cổng.');
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '520px', padding: 0 }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
          background: 'var(--surface-ground)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: 34, height: 34, borderRadius: 'var(--radius-sm)',
              background: 'var(--lumina-glow-soft)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--lumina-400)'
            }}>
              <Sparkles size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-luminous)' }}>
                Đăng Ký Check-in Khuôn Mặt
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                V2.0 AI Fast Pass Entrance (1:N Walk-through)
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', textAlign: 'center' }}>
          {modelError ? (
            <div style={{ padding: '18px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid #EF4444', borderRadius: 'var(--radius-md)' }}>
              <ShieldAlert size={40} style={{ color: '#EF4444', marginBottom: '10px' }} />
              <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.96rem', marginBottom: '8px' }}>
                Lỗi nạp mô hình nhận diện khuôn mặt
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '14px' }}>
                {modelError}
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => { resetFaceModelsCache(); initModels(); }}
              >
                <RefreshCw size={15} /> Thử tải lại mô hình
              </button>
            </div>
          ) : !loaded ? (
            <div style={{ padding: '32px 16px' }}>
              <RefreshCw size={36} className="spin" style={{ color: 'var(--daylight)', marginBottom: '12px' }} />
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-headline)' }}>
                {loadingStage || 'Đang tải mô hình…'}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                Camera sẽ tự động mở ngay sau khi mô hình nạp hoàn tất.
              </div>
            </div>
          ) : status === 'fallback' ? (
            <div style={{ padding: '16px', background: 'var(--lumina-glow-soft)', borderRadius: 'var(--radius-md)' }}>
              <ShieldAlert size={40} style={{ color: 'var(--signal-warning)', marginBottom: '12px' }} />
              <div style={{ fontWeight: 700, color: 'var(--text-luminous)', fontSize: '1rem', marginBottom: '8px' }}>
                Cổng Check-in Tiêu Chuẩn (QR Code)
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Camera hoặc thư viện AI chưa sẵn sàng. Đừng lo lắng! Vé của bạn vẫn hoạt động hoàn hảo với <strong>QR Code 2D Tiêu Chuẩn</strong> tại tất cả các cổng kiểm soát.
              </div>
            </div>
          ) : status === 'success' ? (
            <div style={{ padding: '20px' }}>
              <CheckCircle size={56} style={{ color: 'var(--signal-success)', marginBottom: '16px' }} />
              <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--text-luminous)', marginBottom: '8px' }}>
                Đăng Ký Thành Công!
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
                Vector 128D đã được mã hóa bảo mật. Bạn có thể sử dụng Làn Check-in Nhanh tại sự kiện.
              </div>
              <button className="btn" onClick={onClose} style={{ width: '100%' }}>
                Hoàn Tất
              </button>
            </div>
          ) : (
            <>
              <div style={{
                position: 'relative',
                display: 'inline-block',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                border: '2px solid var(--border-strong)',
                background: 'var(--void)',
                marginBottom: '16px'
              }}>
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  width={400}
                  height={300}
                  style={{ display: 'block', objectFit: 'cover' }}
                />

                {status === 'capturing' && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    background: 'rgba(19, 17, 28, 0.75)',
                    backdropFilter: 'blur(3px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'var(--lumina-400)', fontWeight: 700
                  }}>
                    ✦ AI đang trích xuất 128-D Vector...
                  </div>
                )}
              </div>

              {errorMessage && (
                <div style={{ color: 'var(--signal-danger)', fontSize: '0.85rem', marginBottom: '14px', fontWeight: 600 }}>
                  ⚠️ {errorMessage}
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn outline" onClick={onClose} style={{ flex: 1 }}>
                  Bỏ qua (Dùng QR)
                </button>
                <button
                  className="btn btn-ai"
                  onClick={enroll}
                  disabled={!loaded || status === 'capturing'}
                  style={{ flex: 1 }}
                >
                  <Camera size={16} /> Chụp & Đăng Ký
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
