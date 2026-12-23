import React, { useState } from 'react';
import { X, AlertCircle, RotateCcw } from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';

const fmtVnd = (v) => `${Number(v || 0).toLocaleString('vi-VN')}\u00A0₫`;

export default function TicketPriceAdjustmentModal({ post, event, onClose, onSaved }) {
  const sourceTiers = (event?.ticketTiers && event.ticketTiers.length > 0)
    ? event.ticketTiers
    : (post?.priceTiers || []);

  const [rows, setRows] = useState(() =>
    sourceTiers.map((t, idx) => {
      const currentEffective = Math.round(Number(t.price || 0));
      const currentDiscount = Math.min(90, Math.max(0, Number(t.discountPercent || 0)));
      const currentBase = currentDiscount > 0 && Number(t.originalPrice) > currentEffective
        ? Math.round(Number(t.originalPrice))
        : currentEffective;

      return {
        key: t.id || `${t.tierName || idx}`,
        tierName: t.tierName || `Hạng vé ${idx + 1}`,
        quantity: Number(t.totalQuantity ?? t.quantity ?? 100),
        prevEffectivePrice: currentEffective,
        prevBasePrice: currentBase,
        prevDiscount: currentDiscount,
        basePrice: currentBase,
        discountPercent: currentDiscount,
        discountRule: t.discountRule || ''
      };
    })
  );

  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const computeEffective = (basePrice, discountPercent) => {
    const b = Math.max(0, Math.round(Number(basePrice) || 0));
    const d = Math.min(90, Math.max(0, Number(discountPercent) || 0));
    return Math.max(0, Math.round((b * (100 - d)) / 100));
  };

  const updateRow = (idx, patch) => {
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const applyBatchBaseChange = (factor = 1, delta = 0) => {
    setRows(prev =>
      prev.map(r => {
        const nextBase = Math.max(1000, Math.round((Number(r.basePrice || 0) * factor + delta) / 1000) * 1000);
        return { ...r, basePrice: nextBase };
      })
    );
  };

  const applyBatchDiscount = (pct) => {
    setRows(prev =>
      prev.map(r => ({
        ...r,
        discountPercent: pct,
        discountRule: pct > 0 ? `Ưu đãi giảm ${pct}%` : ''
      }))
    );
  };

  const handleReset = () => {
    setRows(prev =>
      prev.map(r => ({
        ...r,
        basePrice: r.prevBasePrice,
        discountPercent: r.prevDiscount,
        discountRule: r.prevDiscount > 0 ? r.discountRule : ''
      }))
    );
    setErrorMsg('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (rows.length === 0) {
      setErrorMsg('Sự kiện chưa có hạng vé nào để điều chỉnh giá.');
      return;
    }

    for (const r of rows) {
      const eff = computeEffective(r.basePrice, r.discountPercent);
      if (!Number.isFinite(eff) || eff <= 0) {
        setErrorMsg(`Giá bán thực tế của hạng "${r.tierName}" phải lớn hơn 0 ₫.`);
        return;
      }
    }

    if (!reason.trim() || reason.trim().length < 5) {
      setErrorMsg('Vui lòng nhập lý do điều chỉnh giá (tối thiểu 5 ký tự) để lưu nhật ký kiểm toán.');
      return;
    }

    const payloadTiers = rows.map(r => {
      const discount = Math.min(90, Math.max(0, Number(r.discountPercent) || 0));
      const base = Math.max(1, Math.round(Number(r.basePrice) || 0));
      const eff = computeEffective(base, discount);
      return {
        tierName: r.tierName,
        basePrice: base,
        originalPrice: base,
        price: eff,
        discountPercent: discount,
        discountRule: discount > 0 ? (r.discountRule.trim() || `Giảm ${discount}%`) : '',
        quantity: r.quantity
      };
    });

    const oldSummary = rows.map(r => `${r.tierName}: ${fmtVnd(r.prevEffectivePrice)}`).join(', ');
    const newSummary = payloadTiers
      .map(t =>
        t.discountPercent > 0
          ? `${t.tierName}: ${fmtVnd(t.price)} (-${t.discountPercent}% từ ${fmtVnd(t.originalPrice)})`
          : `${t.tierName}: ${fmtVnd(t.price)}`
      )
      .join(', ');

    setSaving(true);
    try {
      const eventId = event?.id || post?.eventId;
      await fetchGraphQL(
        `mutation AdjustTicketPricing($eventId: ID!, $tiersJson: String!, $reason: String) {
          adjustEventTicketPricing(eventId: $eventId, tiersJson: $tiersJson, reason: $reason) {
            id
            ticketingEnabled
            ticketTiers {
              id
              tierName
              price
              originalPrice
              discountPercent
              discountRule
              availableQuantity
              totalQuantity
            }
          }
        }`,
        {
          eventId,
          tiersJson: JSON.stringify(payloadTiers),
          reason: reason.trim()
        }
      );

      if (onSaved) {
        await onSaved({
          eventId,
          tiers: payloadTiers,
          reason: reason.trim(),
          oldSummary,
          newSummary
        });
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Không thể cập nhật giá vé lên máy chủ.');
    } finally {
      setSaving(false);
    }
  };

  const chipBtn = {
    height: 28,
    padding: '0 10px',
    borderRadius: 6,
    border: '1px solid var(--border-default)',
    background: 'var(--raised)',
    color: 'var(--text-body)',
    fontSize: '0.76rem',
    fontWeight: 500,
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: 940, width: '95%', maxHeight: '90vh', overflowY: 'auto', padding: 24, borderRadius: 12 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, paddingBottom: 14, marginBottom: 16, borderBottom: '1px solid var(--border-subtle)' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              Điều chỉnh giá vé — {event?.title || post?.eventTitle}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Tăng giá, hạ giá niêm yết hoặc áp dụng giảm giá phần trăm. Giá mới đồng bộ ngay sang trang sự kiện, sơ đồ ghế và thanh toán VietQR.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>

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

        {/* Thao tác hàng loạt gọn gàng */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
          padding: '10px 14px',
          borderRadius: 8,
          background: 'var(--ground)',
          border: '1px solid var(--border-subtle)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.77rem', color: 'var(--text-secondary)', marginRight: 4 }}>Giá niêm yết:</span>
            <button type="button" style={chipBtn} onClick={() => applyBatchBaseChange(0.9, 0)}>Hạ 10%</button>
            <button type="button" style={chipBtn} onClick={() => applyBatchBaseChange(1, -50000)}>-50.000 ₫</button>
            <button type="button" style={chipBtn} onClick={() => applyBatchBaseChange(1, 50000)}>+50.000 ₫</button>
            <button type="button" style={chipBtn} onClick={() => applyBatchBaseChange(1.1, 0)}>Tăng 10%</button>
            <button type="button" style={chipBtn} onClick={() => applyBatchBaseChange(1.2, 0)}>Tăng 20%</button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.77rem', color: 'var(--text-secondary)', marginRight: 4 }}>Khuyến mãi:</span>
            {[0, 10, 15, 20, 30, 50].map(pct => (
              <button
                key={pct}
                type="button"
                style={chipBtn}
                onClick={() => applyBatchDiscount(pct)}
              >
                {pct === 0 ? '0%' : `-${pct}%`}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div style={{ overflowX: 'auto', marginBottom: 16, border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--table-header-bg)', fontSize: '0.76rem' }}>
                  <th style={{ padding: '10px 12px', fontWeight: 500 }}>Hạng vé</th>
                  <th style={{ padding: '10px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Giá hiện tại</th>
                  <th style={{ padding: '10px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Giá niêm yết (₫)</th>
                  <th style={{ padding: '10px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Giảm (%)</th>
                  <th style={{ padding: '10px 12px', fontWeight: 500 }}>Ghi chú ưu đãi</th>
                  <th style={{ padding: '10px 12px', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>Giá bán mới</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => {
                  const eff = computeEffective(r.basePrice, r.discountPercent);
                  const diff = eff - r.prevEffectivePrice;
                  return (
                    <tr key={r.key} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '12px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{r.tierName}</div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{r.quantity.toLocaleString('vi-VN')} vé</div>
                      </td>

                      <td style={{ padding: '12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: 'var(--text-secondary)' }}>
                        {fmtVnd(r.prevEffectivePrice)}
                        {r.prevDiscount > 0 && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            Gốc {fmtVnd(r.prevBasePrice)} (-{r.prevDiscount}%)
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            type="button"
                            style={{ ...chipBtn, padding: '0 7px' }}
                            onClick={() => updateRow(idx, { basePrice: Math.max(1000, Number(r.basePrice || 0) - 20000) })}
                          >
                            -20k
                          </button>
                          <input
                            type="number"
                            min={1}
                            className="form-control"
                            style={{ width: 120, height: 30, padding: '0 8px', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}
                            value={r.basePrice}
                            onChange={e => updateRow(idx, { basePrice: e.target.value === '' ? 0 : Number(e.target.value) })}
                          />
                          <button
                            type="button"
                            style={{ ...chipBtn, padding: '0 7px' }}
                            onClick={() => updateRow(idx, { basePrice: Number(r.basePrice || 0) + 20000 })}
                          >
                            +20k
                          </button>
                        </div>
                        {Number(r.basePrice) > 0 && Number(r.basePrice) < 1000 && (
                          <div style={{ marginTop: 4 }}>
                            <button
                              type="button"
                              onClick={() => updateRow(idx, { basePrice: Number(r.basePrice) * 1000 })}
                              style={{ ...chipBtn, height: 24, fontSize: '0.7rem', color: 'var(--spotlight)' }}
                            >
                              Đặt thành {fmtVnd(Number(r.basePrice) * 1000)}
                            </button>
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <input
                            type="number"
                            min={0}
                            max={90}
                            className="form-control"
                            style={{ width: 64, height: 30, padding: '0 6px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}
                            value={r.discountPercent}
                            onChange={e => {
                              const val = e.target.value === '' ? 0 : Math.min(90, Math.max(0, Number(e.target.value)));
                              updateRow(idx, {
                                discountPercent: val,
                                discountRule: val > 0 ? (r.discountRule || `Ưu đãi giảm ${val}%`) : ''
                              });
                            }}
                          />
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>%</span>
                        </div>
                      </td>

                      <td style={{ padding: '12px' }}>
                        <input
                          type="text"
                          className="form-control"
                          style={{ minWidth: 140, height: 30, padding: '0 8px', fontSize: '0.8rem' }}
                          placeholder={r.discountPercent > 0 ? `Giảm ${r.discountPercent}%` : '—'}
                          value={r.discountRule}
                          disabled={!r.discountPercent}
                          onChange={e => updateRow(idx, { discountRule: e.target.value })}
                        />
                      </td>

                      <td style={{ padding: '12px', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                        {r.discountPercent > 0 && (
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                            {fmtVnd(r.basePrice)}
                          </div>
                        )}
                        <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                          {fmtVnd(eff)}
                        </div>
                        {diff !== 0 && (
                          <div style={{ fontSize: '0.72rem', color: diff > 0 ? 'var(--limelight)' : 'var(--spotlight)' }}>
                            {diff > 0 ? `+${fmtVnd(diff)}` : `-${fmtVnd(Math.abs(diff))}`}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="form-group" style={{ marginBottom: 18 }}>
            <label style={{ fontSize: '0.81rem', fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
              Lý do điều chỉnh giá (lưu nhật ký kiểm toán) *
            </label>
            <input
              type="text"
              className="form-control"
              style={{ height: 36, fontSize: '0.84rem' }}
              placeholder="Ví dụ: Chuyển sang giá vé tiêu chuẩn sau đợt mở bán sớm / Giảm giá 20% tuần cuối..."
              value={reason}
              onChange={e => setReason(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn outline" onClick={handleReset} disabled={saving} style={{ height: 34, padding: '0 12px', fontSize: '0.82rem', borderRadius: 8 }}>
              <RotateCcw size={14} /> Khôi phục
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn outline" onClick={onClose} disabled={saving} style={{ height: 34, padding: '0 14px', fontSize: '0.82rem', borderRadius: 8 }}>
                Hủy
              </button>
              <button type="submit" className="btn" disabled={saving} style={{ height: 34, padding: '0 16px', fontSize: '0.83rem', borderRadius: 8 }}>
                {saving ? 'Đang lưu...' : 'Lưu giá vé mới'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
