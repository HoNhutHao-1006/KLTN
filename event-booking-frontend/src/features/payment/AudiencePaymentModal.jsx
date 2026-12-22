import React, { useState, useEffect, useRef } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { createAppSocket } from '../../api/config';
import { 
  X, Copy, Check, Clock, AlertTriangle, CheckCircle2, 
  RefreshCw, Landmark, CreditCard, ShieldCheck 
} from 'lucide-react';

export default function AudiencePaymentModal({ order, onClose, onSuccess }) {
  const [loading, setLoading] = useState(true);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [timeLeftSeconds, setTimeLeftSeconds] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const [checkingManual, setCheckingManual] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const pollTimerRef = useRef(null);

  // Khởi tạo yêu cầu thanh toán
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setErrorMessage('');

    fetchGraphQL(`
      mutation TaoThanhToan($orderId: ID!) {
        taoThanhToanVe(orderId: $orderId) {
          intentId
          orderId
          soTien
          nganHang
          soTaiKhoan
          tenChuTaiKhoan
          noiDungChuyenKhoan
          hetHanLuc
          conLaiGiay
          thoiGianGiuPhut
          duongDanAnhQr
          trangThai
        }
      }
    `, { orderId: order.id })
      .then(res => {
        if (!isMounted) return;
        if (res?.errors?.length) {
          throw new Error(res.errors[0].message);
        }
        const info = res?.taoThanhToanVe || res?.data?.taoThanhToanVe;
        if (info) {
          setPaymentInfo(info);
          if (info.trangThai === 'DA_THANH_TOAN') {
            setIsSuccess(true);
          }
        } else {
          throw new Error('Không thể khởi tạo thông tin thanh toán.');
        }
      })
      .catch(err => {
        if (!isMounted) return;
        setErrorMessage(err.message || 'Lỗi kết nối máy chủ thanh toán');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [order.id]);

  // Đếm ngược thời gian giữ chỗ (ưu tiên số giây máy chủ tính sẵn để không lệch đồng hồ máy khách)
  useEffect(() => {
    if (!paymentInfo || isSuccess) return;

    const initialSec = (typeof paymentInfo.conLaiGiay === 'number' && paymentInfo.conLaiGiay >= 0)
      ? paymentInfo.conLaiGiay
      : (paymentInfo.hetHanLuc ? Math.max(0, Math.floor((new Date(paymentInfo.hetHanLuc).getTime() - Date.now()) / 1000)) : 0);

    setTimeLeftSeconds(initialSec);
    if (initialSec <= 0) return;

    const timer = setInterval(() => {
      setTimeLeftSeconds(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [paymentInfo, isSuccess]);

  // Polling tự động lắng nghe xác nhận từ ngân hàng SePay
  useEffect(() => {
    if (!paymentInfo || isSuccess || timeLeftSeconds === 0) return;

    const checkStatus = async () => {
      try {
        const res = await fetchGraphQL(`
          query KiemTraDon($orderId: ID!) {
            trangThaiThanhToanDon(orderId: $orderId) {
              trangThai
            }
          }
        `, { orderId: order.id });

        const currentStatus = res?.trangThaiThanhToanDon?.trangThai || res?.data?.trangThaiThanhToanDon?.trangThai;
        if (currentStatus === 'DA_THANH_TOAN') {
          setIsSuccess(true);
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          setTimeout(() => {
            if (onSuccess) onSuccess();
          }, 2000);
        }
      } catch (err) {
        // Lỗi mạng tạm thời, tiếp tục lượt sau
      }
    };

    pollTimerRef.current = setInterval(checkStatus, 3000);

    // Kết hợp Socket thời gian thực từ máy chủ Render ngay khi nhận Webhook SePay
    const socket = createAppSocket();
    socket.on('sepay-payment-confirmed', (payload) => {
      if (
        String(payload?.orderId) === String(order.id) ||
        (paymentInfo?.noiDungChuyenKhoan && payload?.maThanhToan === paymentInfo.noiDungChuyenKhoan)
      ) {
        setIsSuccess(true);
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        setTimeout(() => {
          if (onSuccess) onSuccess();
        }, 1800);
      }
    });

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      socket.disconnect();
    };
  }, [paymentInfo, isSuccess, timeLeftSeconds, order.id, onSuccess]);

  // Kiểm tra thủ công khi người dùng bấm
  const handleManualCheck = async () => {
    setCheckingManual(true);
    try {
      const res = await fetchGraphQL(`
        query KiemTraDon($orderId: ID!) {
          trangThaiThanhToanDon(orderId: $orderId) {
            trangThai
          }
        }
      `, { orderId: order.id });

      const currentStatus = res?.trangThaiThanhToanDon?.trangThai || res?.data?.trangThaiThanhToanDon?.trangThai;
      if (currentStatus === 'DA_THANH_TOAN') {
        setIsSuccess(true);
        setTimeout(() => {
          if (onSuccess) onSuccess();
        }, 1800);
      } else {
        alert('Hệ thống đang chờ thông báo biến động số dư từ SePay. Quá trình xử lý thường chỉ mất vài giây sau khi quý khách chuyển khoản thành công.');
      }
    } catch (err) {
      alert('Không thể kiểm tra: ' + err.message);
    } finally {
      setCheckingManual(false);
    }
  };

  const copyToClipboard = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const formatCountdown = (seconds) => {
    if (seconds === null) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.75)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000,
      padding: 16
    }} onClick={onClose}>
      <div style={{
        background: 'var(--card-bg, #111827)',
        borderRadius: 24,
        border: '1px solid var(--border-default, #374151)',
        maxWidth: 480,
        width: '100%',
        padding: 24,
        position: 'relative',
        boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
        color: 'var(--text-primary, #f9fafb)'
      }} onClick={e => e.stopPropagation()}>
        
        {/* Nút đóng */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 18,
            right: 18,
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary, #9ca3af)',
            cursor: 'pointer'
          }}
        >
          <X size={20} />
        </button>

        {/* Trạng thái tải */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <RefreshCw size={36} className="spin" color="var(--daylight)" />
            <p style={{ marginTop: 16, fontSize: '0.95rem' }}>Đang khởi tạo mã thanh toán chuyển khoản...</p>
          </div>
        )}

        {/* Trạng thái lỗi */}
        {!loading && errorMessage && (
          <div style={{ textAlign: 'center', padding: '30px 20px' }}>
            <AlertTriangle size={44} color="#ef4444" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '1.15rem', color: '#ef4444', margin: '0 0 8px' }}>Chưa thể thanh toán</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary, #9ca3af)', lineHeight: 1.5 }}>
              {errorMessage}
            </p>
            <button className="btn outline" onClick={onClose} style={{ marginTop: 20 }}>
              Đóng cửa sổ
            </button>
          </div>
        )}

        {/* Trạng thái thành công */}
        {isSuccess && (
          <div style={{ textAlign: 'center', padding: '30px 20px' }}>
            <CheckCircle2 size={54} color="#22c55e" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '1.3rem', fontWeight: 600, margin: '0 0 8px', color: '#22c55e' }}>
              Thanh Toán Thành Công!
            </h3>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary, #9ca3af)', marginBottom: 20 }}>
              Hệ thống đã nhận diện giao dịch và phát hành vé điện tử chính thức vào tủ vé của quý khách.
            </p>
            <button
              className="btn"
              style={{ background: '#22c55e', borderColor: '#22c55e', padding: '10px 24px', fontSize: '0.95rem' }}
              onClick={() => {
                if (onSuccess) onSuccess();
                onClose();
              }}
            >
              Xem vé điện tử
            </button>
          </div>
        )}

        {/* Giao diện thanh toán VietQR SePay */}
        {!loading && !errorMessage && !isSuccess && paymentInfo && (
          <div>
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.05em', color: 'var(--daylight)', textTransform: 'none' }}>
                Thanh Toán Vé Trực Tiếp Cho Đối Tác
              </span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: '4px 0 0' }}>
                Quét Mã QR Chuyển Khoản Ngân Hàng
              </h3>
            </div>

            {/* Đồng hồ đếm ngược giữ chỗ */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '6px 14px',
              borderRadius: 20,
              background: timeLeftSeconds && timeLeftSeconds < 120 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(234, 179, 8, 0.15)',
              color: timeLeftSeconds && timeLeftSeconds < 120 ? '#ef4444' : '#eab308',
              fontSize: '0.86rem',
              fontWeight: 600,
              margin: '0 auto 16px',
              width: 'fit-content'
            }}>
              <Clock size={16} />
              <span>Thời gian giữ vé còn lại: {formatCountdown(timeLeftSeconds)}</span>
            </div>

            {/* Khối Mã QR SePay */}
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div className="qr-white-box" style={{
                background: '#ffffff',
                padding: 12,
                borderRadius: 16,
                display: 'inline-block',
                boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
              }}>
                <img
                  src={paymentInfo.duongDanAnhQr}
                  alt="Mã QR Chuyển Khoản"
                  style={{ width: 190, height: 190, display: 'block', margin: '0 auto' }}
                />
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #9ca3af)', marginTop: 8 }}>
                Mở ứng dụng Ngân hàng bất kỳ để quét mã tự động điền số tiền và nội dung
              </div>
            </div>

            {/* Hộp thông tin chuyển khoản */}
            <div style={{
              background: 'rgba(255,255,255,0.03)',
              borderRadius: 12,
              border: '1px solid var(--border-subtle, #1f2937)',
              padding: 14,
              fontSize: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              marginBottom: 16
            }}>
              {/* Ngân hàng */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary, #9ca3af)' }}>Ngân hàng nhận:</span>
                <span style={{ fontWeight: 600 }}>{paymentInfo.nganHang}</span>
              </div>

              {/* Số tài khoản */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary, #9ca3af)' }}>Số tài khoản:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.95rem' }}>{paymentInfo.soTaiKhoan}</span>
                  <button
                    onClick={() => copyToClipboard(paymentInfo.soTaiKhoan, 'stk')}
                    style={{ background: 'transparent', border: 'none', color: copiedField === 'stk' ? '#22c55e' : 'var(--daylight)', cursor: 'pointer', padding: 2 }}
                    title="Sao chép số tài khoản"
                  >
                    {copiedField === 'stk' ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>

              {/* Tên chủ tài khoản */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary, #9ca3af)' }}>Chủ tài khoản:</span>
                <span style={{ fontWeight: 600 }}>{paymentInfo.tenChuTaiKhoan}</span>
              </div>

              {/* Số tiền */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary, #9ca3af)' }}>Số tiền chuyển khoản:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 600, color: '#22c55e', fontSize: '1.05rem' }}>
                    {new Intl.NumberFormat('vi-VN').format(paymentInfo.soTien)} đ
                  </span>
                  <button
                    onClick={() => copyToClipboard(String(paymentInfo.soTien), 'tien')}
                    style={{ background: 'transparent', border: 'none', color: copiedField === 'tien' ? '#22c55e' : 'var(--daylight)', cursor: 'pointer', padding: 2 }}
                    title="Sao chép số tiền"
                  >
                    {copiedField === 'tien' ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>

              {/* Nội dung bắt buộc */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(2, 132, 199, 0.1)', padding: '8px 10px', borderRadius: 8 }}>
                <div>
                  <span style={{ color: 'var(--daylight)', fontWeight: 600 }}>Nội dung chuyển khoản:</span>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary, #9ca3af)' }}>
                    Bắt buộc ghi chính xác để hệ thống nhận diện
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--daylight)', fontSize: '1rem' }}>
                    {paymentInfo.noiDungChuyenKhoan}
                  </span>
                  <button
                    onClick={() => copyToClipboard(paymentInfo.noiDungChuyenKhoan, 'nd')}
                    style={{ background: 'transparent', border: 'none', color: copiedField === 'nd' ? '#22c55e' : 'var(--daylight)', cursor: 'pointer', padding: 2 }}
                    title="Sao chép nội dung"
                  >
                    {copiedField === 'nd' ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Nút hành động */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="btn outline"
                style={{ flex: 1, padding: 11, fontSize: '0.88rem' }}
                onClick={onClose}
              >
                Đóng
              </button>
              <button
                className="btn"
                style={{ flex: 2, padding: 11, fontSize: '0.88rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                onClick={handleManualCheck}
                disabled={checkingManual}
              >
                <RefreshCw size={15} className={checkingManual ? 'spin' : ''} />
                Tôi đã chuyển khoản xong
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
