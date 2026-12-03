import React, { useEffect, useState } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { CheckCircle2, XCircle, Ticket, Calendar, MapPin, User, ShieldCheck, ArrowLeft } from 'lucide-react';

export default function TicketVerifyView({ ticketCode, currentUser, onClose }) {
  const [loading, setLoading] = useState(true);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkinMsg, setCheckinMsg] = useState(null);

  const loadTicket = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchGraphQL(
        `query GetTicketByCode($code: String!) {
          getTicketByCode(code: $code) {
            id
            status
            qrCode
            eventTitle
            eventDate
            eventLocation
            customerName
            zoneName
            seatLabel
            quantity
            totalAmount
          }
        }`,
        { code: ticketCode }
      );
      if (res?.getTicketByCode) {
        setTicket(res.getTicketByCode);
      } else {
        setError('Không tìm thấy thông tin vé hợp lệ cho mã QR này.');
      }
    } catch (e) {
      setError(e.message || 'Không thể tải thông tin vé.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
  }, [ticketCode]);

  const handleCheckin = async () => {
    setCheckingIn(true);
    setCheckinMsg(null);
    try {
      const res = await fetchGraphQL(
        `mutation VerifyTicket($tId: ID!) {
          verifyTicketCheckin(ticketId: $tId, otp: "onsite") {
            success
            message
          }
        }`,
        { tId: ticket?.qrCode || ticket?.id || ticketCode }
      );
      const r = res?.verifyTicketCheckin;
      setCheckinMsg({ ok: Boolean(r?.success), text: r?.message || 'Đã xử lý soát vé.' });
      await loadTicket();
    } catch (e) {
      setCheckinMsg({ ok: false, text: e.message || 'Lỗi xác thực soát vé.' });
    } finally {
      setCheckingIn(false);
    }
  };

  const isPaid = ticket?.status === 'Paid';
  const isCheckedIn = ticket?.status === 'CheckedIn';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--canvas, #090A0F)', color: 'var(--text-body, #F8FAFC)', padding: '24px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 460, background: 'var(--surface-card, #181B26)', border: '1px solid var(--border-default, rgba(245,158,11,0.3))', borderRadius: 24, overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.6)' }}>
        <div style={{
          background: isCheckedIn
            ? 'linear-gradient(135deg, #0284C7, #0369A1)'
            : isPaid
              ? 'linear-gradient(135deg, #059669, #10B981)'
              : 'linear-gradient(135deg, #B45309, #D97706)',
          padding: '24px 20px',
          textAlign: 'center',
          color: '#FFFFFF'
        }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.08em', background: 'rgba(0,0,0,0.2)', padding: '4px 12px', borderRadius: 999, marginBottom: 10 }}>
            <ShieldCheck size={14} /> LUMINA EMS • XÁC THỰC VÉ ĐIỆN TỬ
          </div>
          <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, color: '#FFFFFF' }}>
            {loading ? 'Đang kiểm tra vé...' : error ? 'Vé Không Hợp Lệ' : isCheckedIn ? 'VÉ ĐÃ CHECK-IN VÀO CỔNG' : isPaid ? 'VÉ HỢP LỆ — ĐÃ THANH TOÁN' : `TRẠNG THÁI: ${ticket?.status}`}
          </h2>
        </div>

        <div style={{ padding: '22px 20px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-secondary)' }}>⌛ Đang truy xuất dữ liệu vé...</div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <XCircle size={48} color="#EF4444" style={{ marginBottom: 12 }} />
              <div style={{ color: '#FCA5A5', fontWeight: 700, marginBottom: 16 }}>{error}</div>
            </div>
          ) : (
            <>
              <div style={{ fontSize: '1.12rem', fontWeight: 900, color: 'var(--text-headline)', marginBottom: 14, lineHeight: 1.35 }}>
                🎵 {ticket.eventTitle}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--surface-panel, #11131B)', borderRadius: 14, padding: '14px 16px', border: '1px solid var(--border-subtle)', fontSize: '0.88rem', marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}><User size={14} /> Khán giả:</span>
                  <strong style={{ color: 'var(--text-headline)', textAlign: 'right' }}>{ticket.customerName}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}><Ticket size={14} /> Khán đài / Ghế:</span>
                  <strong style={{ color: 'var(--spotlight)', textAlign: 'right' }}>{ticket.zoneName} • {ticket.seatLabel || 'Tự do'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={14} /> Ngày diễn:</span>
                  <strong style={{ color: 'var(--text-headline)', textAlign: 'right' }}>{ticket.eventDate}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={14} /> Địa điểm:</span>
                  <strong style={{ color: 'var(--text-headline)', textAlign: 'right' }}>{ticket.eventLocation}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingTop: 8, borderTop: '1px dashed var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Số lượng / Giá vé:</span>
                  <strong style={{ color: '#10B981' }}>{ticket.quantity} vé • {Number(ticket.totalAmount || 0).toLocaleString('vi-VN')} đ</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Mã vé:</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--daylight)', fontSize: '0.8rem', wordBreak: 'break-all', textAlign: 'right' }}>{ticket.qrCode || ticket.id}</span>
                </div>
              </div>

              {checkinMsg && (
                <div style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  marginBottom: 14,
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  background: checkinMsg.ok ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                  border: `1px solid ${checkinMsg.ok ? '#10B981' : '#EF4444'}`,
                  color: checkinMsg.ok ? '#34D399' : '#FCA5A5'
                }}>
                  {checkinMsg.ok ? '✅ ' : '⚠️ '}{checkinMsg.text}
                </div>
              )}

              {isPaid && (
                <button
                  className="btn"
                  disabled={checkingIn}
                  onClick={handleCheckin}
                  style={{ width: '100%', padding: '13px', fontSize: '0.95rem', fontWeight: 800, marginBottom: 10, background: 'linear-gradient(135deg, #059669, #10B981)' }}
                >
                  <CheckCircle2 size={18} /> {checkingIn ? 'Đang xác nhận...' : 'Xác Nhận Check-in Vào Cổng'}
                </button>
              )}
            </>
          )}

          <button
            className="btn outline"
            onClick={onClose}
            style={{ width: '100%', padding: '11px', fontSize: '0.88rem' }}
          >
            <ArrowLeft size={15} /> Về Trang Chủ Lumina EMS
          </button>
        </div>
      </div>
    </div>
  );
}
