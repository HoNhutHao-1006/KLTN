import React, { useState, useEffect } from 'react';
import { RefreshCw, CheckCircle2, XCircle, Landmark, AlertCircle, QrCode, X } from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import { createAppSocket } from '../../api/config';

const fmtMoney = (v) => `${Number(v || 0).toLocaleString('vi-VN')}\u00A0₫`;

function buildRefundVietQrUrl(item) {
  const bankMap = {
    vietcombank: 'VCB',
    mbbank: 'MB',
    techcombank: 'TCB',
    acb: 'ACB',
    bidv: 'BIDV',
    vietinbank: 'ICB',
    vpbank: 'VPB',
    tpbank: 'TPB',
    sacombank: 'STB',
    agribank: 'VBA',
    vib: 'VIB',
    hdbank: 'HDB'
  };
  const key = String(item.bankName || 'MBBank').toLowerCase().replace(/[\s\-_.]+/g, '');
  const code = bankMap[key] || encodeURIComponent(item.bankName || 'MB');
  const acc = encodeURIComponent(String(item.bankAccount || '').trim());
  const amt = Math.round(Number(item.amount || 0));
  const info = encodeURIComponent(`HOANVE ${String(item.orderId || '').slice(-6).toUpperCase()}`);
  const holder = encodeURIComponent(String(item.accountHolder || '').toUpperCase());
  return `https://img.vietqr.io/image/${code}-${acc}-compact2.png?amount=${amt}&addInfo=${info}&accountName=${holder}`;
}

export default function AccountantTicketRefundQueue() {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [activeModal, setActiveModal] = useState(null); // { item, mode: 'APPROVE' | 'REJECT' }
  const [bankRefInput, setBankRefInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`query {
        getTicketRefundRequests {
          id
          orderId
          eventId
          eventTitle
          eventDate
          memberName
          memberEmail
          zoneName
          seatLabel
          quantity
          orderAmount
          refundPercent
          amount
          feeAmount
          daysBeforeEvent
          policyLabel
          bankName
          bankAccount
          accountHolder
          reason
          status
          bankReference
          adminNote
          processedByName
          processedAt
          createdAt
        }
      }`);
      setRequests(res?.getTicketRefundRequests || []);
    } catch (err) {
      setNotice({ type: 'error', text: 'Không thể tải danh sách yêu cầu hoàn vé: ' + err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
    const socket = createAppSocket();
    socket.on('ticket-refund-requested', () => loadRequests());
    socket.on('ticket-refund-updated', () => loadRequests());
    return () => socket.disconnect();
  }, []);

  const openActionModal = (item, mode) => {
    setActiveModal({ item, mode });
    setBankRefInput(mode === 'APPROVE' ? `FT${Date.now().toString().slice(-8)}` : '');
    setNoteInput(
      mode === 'APPROVE'
        ? `Đã chuyển khoản hoàn ${item.refundPercent}% vé đơn #${item.orderId.slice(-6).toUpperCase()}`
        : ''
    );
    setNotice(null);
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!activeModal) return;
    const { item, mode } = activeModal;

    if (mode === 'REJECT' && noteInput.trim().length < 5) {
      setNotice({ type: 'error', text: 'Từ chối hoàn vé bắt buộc nhập rõ lý do phản hồi cho khách hàng.' });
      return;
    }

    setSubmitting(true);
    try {
      await fetchGraphQL(
        `mutation ProcessRefund($requestId: ID!, $action: String!, $bankReference: String, $adminNote: String) {
          processTicketRefundRequest(
            requestId: $requestId,
            action: $action,
            bankReference: $bankReference,
            adminNote: $adminNote
          ) {
            id
            status
            bankReference
            processedByName
            processedAt
          }
        }`,
        {
          requestId: item.id,
          action: mode,
          bankReference: bankRefInput.trim(),
          adminNote: noteInput.trim()
        }
      );

      setNotice({
        type: 'success',
        text: mode === 'APPROVE'
          ? `Đã xác nhận chuyển khoản hoàn ${fmtMoney(item.amount)} cho khách "${item.accountHolder || item.memberName}", ghi âm sổ cái và mở lại ghế "${item.seatLabel}" lên sơ đồ bán vé!`
          : `Đã từ chối yêu cầu hoàn vé đơn #${item.orderId.slice(-6).toUpperCase()} (vé QR của khách giữ nguyên hiệu lực).`
      });
      setActiveModal(null);
      await loadRequests();
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Xử lý yêu cầu hoàn vé thất bại.' });
    } finally {
      setSubmitting(false);
    }
  };

  const pendingList = requests.filter(r => r.status === 'Pending');
  const processedList = requests.filter(r => r.status === 'Processed');
  const totalRefundedVnd = processedList.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalRetainedFeeVnd = processedList.reduce((s, r) => s + Number(r.feeAmount || 0), 0);

  const filtered = requests.filter(r => {
    if (statusFilter === 'ALL') return true;
    return r.status === statusFilter;
  });

  const renderStatusPill = (st) => {
    const map = {
      Pending: { label: 'Chờ chi hoàn', dot: '#E08A1E', bg: 'rgba(224,138,30,0.13)', color: '#E9A246' },
      Processed: { label: 'Đã hoàn tiền', dot: '#4CC38A', bg: 'rgba(76,195,138,0.12)', color: '#6BD4A2' },
      Rejected: { label: 'Từ chối', dot: '#EC6A6E', bg: 'rgba(229,72,77,0.12)', color: '#EC6A6E' },
      Cancelled: { label: 'Khách tự rút', dot: '#85858D', bg: 'rgba(237,237,238,0.07)', color: 'var(--text-secondary)' }
    };
    const s = map[st] || map.Pending;
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 9px', borderRadius: 6, background: s.bg, color: s.color, fontSize: '0.75rem', fontWeight: 500, whiteSpace: 'nowrap' }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot }} />
        {s.label}
      </span>
    );
  };

  return (
    <div className="placard" style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.04rem', fontWeight: 600, color: 'var(--text-headline)' }}>
            Hàng chờ đối soát &amp; chi hoàn tiền vé cho khán giả
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Áp dụng chính sách hoàn 100% (trước ≥ 7 ngày) và 50% (trước 3–6 ngày). Khi Kế toán xác nhận đã chuyển khoản hoàn, hệ thống tự ghi bút toán âm sổ cái (`HOAN_VE`) và mở khóa ghế về sơ đồ bán vé.
          </p>
        </div>
        <button type="button" className="btn outline" onClick={loadRequests} disabled={loading} style={{ height: 34, padding: '0 12px', fontSize: '0.81rem', borderRadius: 8 }}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Làm mới
        </button>
      </div>

      {/* 4 thẻ số liệu thật */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
        {[
          { label: 'Yêu cầu chờ hoàn tiền', val: `${pendingList.length} đơn`, color: 'var(--spotlight)' },
          { label: 'Đơn đã hoàn tất chi hoàn', val: `${processedList.length} đơn`, color: 'var(--limelight)' },
          { label: 'Tổng tiền đã chi hoàn', val: fmtMoney(totalRefundedVnd), color: 'var(--text-headline)' },
          { label: 'Phí hủy cận ngày giữ lại', val: fmtMoney(totalRetainedFeeVnd), color: 'var(--daylight)' }
        ].map((m, i) => (
          <div key={i} style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{m.label}</div>
            <div style={{ fontSize: '1.22rem', fontWeight: 600, color: m.color, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{m.val}</div>
          </div>
        ))}
      </div>

      {notice && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 8,
          marginBottom: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: '0.82rem',
          background: notice.type === 'success' ? 'var(--status-success-bg)' : 'var(--status-danger-bg)',
          border: `1px solid ${notice.type === 'success' ? 'rgba(76, 195, 138, 0.3)' : 'rgba(229, 72, 77, 0.3)'}`,
          color: notice.type === 'success' ? 'var(--status-success-text)' : 'var(--status-danger-text)'
        }}>
          {notice.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Bộ lọc trạng thái */}
      <div style={{ display: 'inline-flex', padding: 3, background: 'var(--ground)', border: '1px solid var(--border-subtle)', borderRadius: 8, gap: 2, marginBottom: 14 }}>
        {[
          { id: 'ALL', label: `Tất cả (${requests.length})` },
          { id: 'Pending', label: `Chờ chi hoàn (${pendingList.length})` },
          { id: 'Processed', label: `Đã hoàn tiền (${processedList.length})` },
          { id: 'Rejected', label: 'Đã từ chối' }
        ].map(f => {
          const active = statusFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              style={{
                height: 28,
                padding: '0 12px',
                borderRadius: 6,
                border: 'none',
                background: active ? 'var(--raised)' : 'transparent',
                color: active ? 'var(--text-headline)' : 'var(--text-secondary)',
                fontSize: '0.78rem',
                fontWeight: active ? 500 : 400,
                cursor: 'pointer'
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Bảng yêu cầu hoàn vé */}
      <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--table-header-bg)', fontSize: '0.76rem' }}>
              <th style={{ padding: '10px 14px', fontWeight: 500, whiteSpace: 'nowrap' }}>Đơn vé &amp; sự kiện</th>
              <th style={{ padding: '10px 12px', fontWeight: 500 }}>Khách hàng &amp; lý do</th>
              <th style={{ padding: '10px 12px', fontWeight: 500 }}>Tài khoản nhận hoàn</th>
              <th style={{ padding: '10px 12px', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>Mức hoàn</th>
              <th style={{ padding: '10px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Trạng thái</th>
              <th style={{ padding: '10px 14px', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>Thao tác Kế toán</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Chưa có yêu cầu hoàn vé nào trong danh sách lọc hiện tại.
                </td>
              </tr>
            ) : (
              filtered.map(item => (
                <tr key={item.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{item.eventTitle}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Đơn <code style={{ fontFamily: 'var(--font-mono)' }}>#{item.orderId.slice(-6).toUpperCase()}</code> · Ghế <strong style={{ color: 'var(--text-body)' }}>{item.seatLabel}</strong> ({item.zoneName})
                    </div>
                    {item.eventDate && (
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 1 }}>
                        Ngày diễn: {item.eventDate} (trước {item.daysBeforeEvent} ngày)
                      </div>
                    )}
                  </td>

                  <td style={{ padding: '12px' }}>
                    <div style={{ fontWeight: 500, color: 'var(--text-body)' }}>{item.memberName}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>Lý do: "{item.reason}"</div>
                  </td>

                  <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Landmark size={13} color="var(--daylight)" /> {item.bankName} · {item.bankAccount}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>{item.accountHolder}</div>
                  </td>

                  <td style={{ padding: '12px', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                    <div style={{ fontWeight: 700, color: 'var(--spotlight)', fontSize: '0.92rem' }}>{fmtMoney(item.amount)}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {item.refundPercent}% của {fmtMoney(item.orderAmount)}
                    </div>
                  </td>

                  <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                    {renderStatusPill(item.status)}
                    {item.bankReference && (
                      <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
                        Mã GD: {item.bankReference}
                      </div>
                    )}
                  </td>

                  <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {item.status === 'Pending' ? (
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn"
                          style={{ height: 30, padding: '0 10px', fontSize: '0.77rem', borderRadius: 6 }}
                          onClick={() => openActionModal(item, 'APPROVE')}
                        >
                          <QrCode size={13} /> Xác nhận đã hoàn tiền
                        </button>
                        <button
                          type="button"
                          className="btn outline"
                          style={{ height: 30, padding: '0 10px', fontSize: '0.77rem', borderRadius: 6, color: 'var(--status-danger-text)' }}
                          onClick={() => openActionModal(item, 'REJECT')}
                        >
                          <XCircle size={13} /> Từ chối
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {item.processedByName ? `Bởi ${item.processedByName}` : 'Đã đóng'}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Hộp thoại Kế toán quét QR chuyển hoàn cho khách & nhập mã tham chiếu */}
      {activeModal && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: 480, width: '95%', padding: 24, borderRadius: 12 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                {activeModal.mode === 'APPROVE'
                  ? 'Xác nhận chuyển khoản hoàn vé cho khách hàng'
                  : 'Từ chối yêu cầu hoàn vé'}
              </h4>
              <button type="button" onClick={() => setActiveModal(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmAction}>
              {activeModal.mode === 'APPROVE' && (
                <>
                  <div style={{ textAlign: 'center', background: '#fff', borderRadius: 12, padding: 14, marginBottom: 14 }}>
                    <img
                      src={buildRefundVietQrUrl(activeModal.item)}
                      alt="VietQR hoàn tiền cho khách"
                      style={{ width: 190, height: 190, objectFit: 'contain', display: 'block', margin: '0 auto' }}
                    />
                    <div style={{ color: '#0f172a', fontSize: '0.82rem', fontWeight: 600, marginTop: 8 }}>
                      Chuyển hoàn {fmtMoney(activeModal.item.amount)} → {activeModal.item.bankName} · {activeModal.item.bankAccount}
                    </div>
                    <div style={{ color: '#475569', fontSize: '0.75rem', marginTop: 2 }}>
                      Chủ TK: <strong>{activeModal.item.accountHolder}</strong>
                    </div>
                  </div>

                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                      Mã giao dịch chuyển khoản ngân hàng (lưu sổ cái) *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={bankRefInput}
                      onChange={e => setBankRefInput(e.target.value)}
                      placeholder="Nhập mã FT / UNC chuyển khoản hoàn tiền..."
                      required
                    />
                  </div>
                </>
              )}

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                  {activeModal.mode === 'APPROVE' ? 'Ghi chú chứng từ chi hoàn' : 'Lý do từ chối hoàn vé (gửi thông báo cho khách) *'}
                </label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={noteInput}
                  onChange={e => setNoteInput(e.target.value)}
                  placeholder={activeModal.mode === 'REJECT' ? 'Ví dụ: Sai thông tin số tài khoản ngân hàng nhận hoàn...' : ''}
                  required={activeModal.mode === 'REJECT'}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn outline" onClick={() => setActiveModal(null)} disabled={submitting} style={{ height: 34, padding: '0 14px', borderRadius: 8 }}>
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn"
                  disabled={submitting}
                  style={{
                    height: 34,
                    padding: '0 16px',
                    borderRadius: 8,
                    background: activeModal.mode === 'REJECT' ? 'var(--redlight)' : undefined
                  }}
                >
                  {submitting
                    ? 'Đang lưu...'
                    : activeModal.mode === 'APPROVE'
                      ? 'Xác nhận đã chuyển hoàn & ghi sổ cái'
                      : 'Xác nhận từ chối'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
