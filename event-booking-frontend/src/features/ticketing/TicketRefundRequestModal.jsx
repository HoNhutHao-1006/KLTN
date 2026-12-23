import React, { useState, useEffect } from 'react';
import { X, AlertCircle, CheckCircle2, Landmark, RefreshCw, ShieldCheck } from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';

const POPULAR_BANKS = [
  'MBBank',
  'Vietcombank',
  'Techcombank',
  'ACB',
  'BIDV',
  'VietinBank',
  'VPBank',
  'TPBank',
  'Sacombank',
  'Agribank',
  'VIB',
  'HDBank'
];

const fmtMoney = (v) => `${Number(v || 0).toLocaleString('vi-VN')}\u00A0₫`;

export default function TicketRefundRequestModal({ order, onClose, onSubmitted }) {
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [bankName, setBankName] = useState('MBBank');
  const [bankAccount, setBankAccount] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setErrorMsg('');

    fetchGraphQL(
      `query PreviewRefund($orderId: ID!) {
        getTicketRefundPreview(orderId: $orderId) {
          orderId
          eventTitle
          eventDate
          eligible
          daysBeforeEvent
          orderAmount
          refundPercent
          refundAmount
          feeAmount
          policyLabel
          suggestedBankName
          suggestedBankAccount
          suggestedAccountHolder
        }
      }`,
      { orderId: order.id }
    )
      .then(res => {
        if (!mounted) return;
        const p = res?.getTicketRefundPreview;
        if (p) {
          setPreview(p);
          if (p.suggestedBankName) setBankName(p.suggestedBankName);
          if (p.suggestedBankAccount) setBankAccount(p.suggestedBankAccount);
          if (p.suggestedAccountHolder) setAccountHolder(p.suggestedAccountHolder);
        }
      })
      .catch(err => {
        if (mounted) setErrorMsg(err.message || 'Không thể tải thông tin chính sách hoàn vé.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [order.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!preview?.eligible) {
      setErrorMsg(preview?.policyLabel || 'Vé không đủ điều kiện hoàn tiền theo quy định.');
      return;
    }
    if (!bankName.trim() || !bankAccount.trim() || !accountHolder.trim()) {
      setErrorMsg('Vui lòng điền đầy đủ Ngân hàng, Số tài khoản và Tên chủ tài khoản nhận tiền hoàn.');
      return;
    }
    if (reason.trim().length < 5) {
      setErrorMsg('Vui lòng nhập lý do hoàn vé (tối thiểu 5 ký tự).');
      return;
    }

    setSubmitting(true);
    try {
      await fetchGraphQL(
        `mutation RequestRefund($orderId: ID!, $bankName: String!, $bankAccount: String!, $accountHolder: String!, $reason: String!) {
          requestTicketRefund(
            orderId: $orderId,
            bankName: $bankName,
            bankAccount: $bankAccount,
            accountHolder: $accountHolder,
            reason: $reason
          ) {
            id
            status
            amount
            refundPercent
          }
        }`,
        {
          orderId: order.id,
          bankName: bankName.trim(),
          bankAccount: bankAccount.trim(),
          accountHolder: accountHolder.trim().toUpperCase(),
          reason: reason.trim()
        }
      );

      if (onSubmitted) await onSubmitted();
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Gửi yêu cầu hoàn vé thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: 560, width: '95%', maxHeight: '90vh', overflowY: 'auto', padding: 24, borderRadius: 14 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingBottom: 14, marginBottom: 16, borderBottom: '1px solid var(--border-subtle)' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              Yêu cầu hoàn vé &amp; nhận tiền chuyển khoản
            </h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Mã vé: <code style={{ fontFamily: 'var(--font-mono)' }}>#{order.id.slice(-8).toUpperCase()}</code> · Ghế: <strong>{order.seatLabels?.join(', ') || order.seatLabel || 'Tự do'}</strong> ({order.zoneName})
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-secondary)' }}>
            <RefreshCw size={26} className="spin" style={{ margin: '0 auto 10px', color: 'var(--spotlight)' }} />
            <div style={{ fontSize: '0.88rem' }}>Đang kiểm tra điều kiện và mức hoàn tiền theo ngày diễn...</div>
          </div>
        ) : (
          <>
            {/* Khung chính sách & bảng tính hoàn tiền */}
            {preview && (
              <div style={{
                padding: '14px 16px',
                borderRadius: 10,
                marginBottom: 16,
                background: 'var(--ground)',
                border: `1px solid ${preview.eligible ? 'var(--border-default)' : 'rgba(229, 72, 77, 0.35)'}`
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.83rem', fontWeight: 600, color: preview.eligible ? 'var(--limelight)' : 'var(--status-danger-text)', marginBottom: 10 }}>
                  {preview.eligible ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>{preview.policyLabel}</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                  <div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Giá trị vé đã mua</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-body)', marginTop: 2 }}>{fmtMoney(preview.orderAmount)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Phí hủy theo quy định</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {fmtMoney(preview.feeAmount)} ({100 - preview.refundPercent}%)
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Số tiền nhận lại ({preview.refundPercent}%)</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 700, color: preview.eligible ? 'var(--spotlight)' : 'var(--text-muted)', marginTop: 2 }}>
                      {fmtMoney(preview.refundAmount)}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 10, lineHeight: 1.5 }}>
                  Quy chế hoàn vé chuẩn: Hoàn <strong>100%</strong> trước ngày diễn ≥ 7 ngày · Hoàn <strong>50%</strong> trước 3–6 ngày · Dưới 3 ngày trước giờ diễn không hỗ trợ hoàn vé (trừ khi sự kiện thay đổi lịch từ BTC).
                </div>
              </div>
            )}

            {errorMsg && (
              <div style={{
                padding: '10px 12px',
                borderRadius: 8,
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: 'var(--status-danger-bg)',
                border: '1px solid rgba(229, 72, 77, 0.35)',
                color: 'var(--status-danger-text)',
                fontSize: '0.82rem'
              }}>
                <AlertCircle size={15} />
                <span>{errorMsg}</span>
              </div>
            )}

            {preview?.eligible ? (
              <form onSubmit={handleSubmit}>
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Landmark size={15} color="var(--spotlight)" /> Tài khoản ngân hàng nhận tiền hoàn
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 12, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Ngân hàng *</label>
                    <select className="form-control" value={bankName} onChange={e => setBankName(e.target.value)} required>
                      {POPULAR_BANKS.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Số tài khoản *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Nhập số tài khoản nhận tiền"
                      value={bankAccount}
                      onChange={e => setBankAccount(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Tên chủ tài khoản (viết hoa không dấu) *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ví dụ: NGUYEN VAN A"
                    value={accountHolder}
                    onChange={e => setAccountHolder(e.target.value.toUpperCase())}
                    required
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Lý do yêu cầu hoàn vé *</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    placeholder="Ví dụ: Bận công tác đột xuất trùng ngày diễn ra sự kiện..."
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
                  <ShieldCheck size={15} color="var(--daylight)" style={{ flexShrink: 0 }} />
                  <span>Khi gửi yêu cầu, mã QR vé sẽ tạm khóa check-in để Bộ phận Kế toán đối soát và chuyển khoản hoàn tiền. Ghế sẽ được mở bán lại ngay sau khi Kế toán xác nhận chi hoàn.</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn outline" onClick={onClose} disabled={submitting} style={{ height: 36, padding: '0 14px', borderRadius: 8 }}>
                    Đóng
                  </button>
                  <button type="submit" className="btn" disabled={submitting} style={{ height: 36, padding: '0 18px', borderRadius: 8 }}>
                    {submitting ? 'Đang gửi yêu cầu...' : `Gửi yêu cầu hoàn ${fmtMoney(preview.refundAmount)}`}
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn outline" onClick={onClose} style={{ height: 36, padding: '0 16px', borderRadius: 8 }}>
                  Đã hiểu &amp; Đóng
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
