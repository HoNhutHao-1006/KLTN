import React, { useState } from 'react';
import { Tag, TrendingUp, TrendingDown, Percent, Save, X, AlertCircle, RotateCcw } from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';

const fmtVnd = (v) => Number(v || 0).toLocaleString('vi-VN') + ' ₫';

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

  // Thao tác nhanh cho toàn bộ hạng vé: Tăng / Hạ giá niêm yết
  const applyBatchBaseChange = (factor = 1, delta = 0) => {
    setRows(prev =>
      prev.map(r => {
        const nextBase = Math.max(1000, Math.round((Number(r.basePrice || 0) * factor + delta) / 1000) * 1000);
        return { ...r, basePrice: nextBase };
      })
    );
  };

  // Thao tác nhanh cho toàn bộ hạng vé: Áp dụng % Giảm giá khuyến mãi
  const applyBatchDiscount = (pct, labelText = '') => {
    setRows(prev =>
      prev.map(r => ({
        ...r,
        discountPercent: pct,
        discountRule: pct > 0 ? (labelText || `Ưu đãi giảm ${pct}%`) : ''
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
      setErrorMsg('Vui lòng nhập lý do điều chỉnh giá / chương trình giảm giá (tối thiểu 5 ký tự) để lưu nhật ký kiểm toán.');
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

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: 980, width: '96%', maxHeight: '90vh', overflowY: 'auto', padding: 26, borderRadius: 16 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingBottom: 14, marginBottom: 18, borderBottom: '1px solid var(--border-subtle)' }}>
          <div>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.22rem', fontWeight: 600 }}>
              <Tag size={20} color="var(--spotlight)" /> Điều Chỉnh Giá Bán &amp; Giảm Giá Vé: "{event?.title || post?.eventTitle}"
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Tăng giá, hạ giá niêm yết hoặc áp dụng % giảm giá khuyến mãi. Giá mới đồng bộ tức thời ra thẻ sự kiện ngoài trang chủ, sơ đồ ghế 2D/3D và mã VietQR (các vé khách đã mua trước đó vẫn giữ nguyên giá cũ).
            </p>
          </div>
          <button type="button" className="btn outline" onClick={onClose} style={{ padding: '6px 12px' }}>
            <X size={16} /> Đóng
          </button>
        </div>

        {errorMsg && (
          <div style={{
            padding: '10px 14px',
            borderRadius: 8,
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.45)',
            color: '#EF4444',
            fontSize: '0.84rem',
            fontWeight: 500
          }}>
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Thanh thao tác nhanh: Tăng giá / Hạ giá / Khuyến mãi % */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 12,
          marginBottom: 18,
          padding: 14,
          borderRadius: 12,
          background: 'var(--ground)',
          border: '1px solid var(--border-subtle)'
        }}>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
              <TrendingUp size={14} color="#10B981" /> Tăng / Hạ giá niêm yết nhanh (toàn bộ hạng vé):
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="btn outline" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={() => applyBatchBaseChange(0.9, 0)}>
                <TrendingDown size={12} /> Hạ 10%
              </button>
              <button type="button" className="btn outline" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={() => applyBatchBaseChange(1, -50000)}>
                -50.000 ₫
              </button>
              <button type="button" className="btn outline" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={() => applyBatchBaseChange(1, 50000)}>
                +50.000 ₫
              </button>
              <button type="button" className="btn outline" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={() => applyBatchBaseChange(1.1, 0)}>
                <TrendingUp size={12} /> Tăng 10%
              </button>
              <button type="button" className="btn outline" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={() => applyBatchBaseChange(1.2, 0)}>
                <TrendingUp size={12} /> Tăng 20%
              </button>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Percent size={14} color="var(--spotlight)" /> Áp dụng % Giảm giá khuyến mãi (gạch giá gốc):
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[0, 10, 15, 20, 30, 50].map(pct => (
                <button
                  key={pct}
                  type="button"
                  className="btn outline"
                  style={{
                    padding: '4px 10px',
                    fontSize: '0.76rem',
                    borderColor: pct > 0 ? 'rgba(245, 158, 11, 0.45)' : undefined,
                    color: pct > 0 ? 'var(--spotlight)' : undefined
                  }}
                  onClick={() => applyBatchDiscount(pct)}
                >
                  {pct === 0 ? 'Bỏ giảm (0%)' : `-${pct}%`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div style={{ overflowX: 'auto', marginBottom: 16 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '10px 8px' }}>Hạng Vé</th>
                  <th style={{ padding: '10px 8px' }}>Giá Trước Đó</th>
                  <th style={{ padding: '10px 8px' }}>Giá Niêm Yết (Tăng / Hạ)</th>
                  <th style={{ padding: '10px 8px' }}>Giảm Giá (%)</th>
                  <th style={{ padding: '10px 8px' }}>Nhãn Ưu Đãi</th>
                  <th style={{ padding: '10px 8px' }}>Giá Bán Thực Tế Mới</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => {
                  const eff = computeEffective(r.basePrice, r.discountPercent);
                  const diff = eff - r.prevEffectivePrice;
                  return (
                    <tr key={r.key} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '10px 8px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{r.tierName}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Sức chứa: {r.quantity.toLocaleString('vi-VN')} vé</div>
                      </td>

                      <td style={{ padding: '10px 8px', fontVariantNumeric: 'tabular-nums', color: 'var(--text-secondary)' }}>
                        {fmtVnd(r.prevEffectivePrice)}
                        {r.prevDiscount > 0 && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--spotlight)' }}>
                            (Gốc {fmtVnd(r.prevBasePrice)} • -{r.prevDiscount}%)
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '10px 8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <button
                            type="button"
                            className="btn outline"
                            style={{ padding: '4px 7px', fontSize: '0.75rem' }}
                            title="Hạ 20.000 ₫"
                            onClick={() => updateRow(idx, { basePrice: Math.max(1000, Number(r.basePrice || 0) - 20000) })}
                          >
                            -20k
                          </button>
                          <input
                            type="number"
                            min={1}
                            className="form-control"
                            style={{ width: 125, padding: '5px 8px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
                            value={r.basePrice}
                            onChange={e => updateRow(idx, { basePrice: e.target.value === '' ? 0 : Number(e.target.value) })}
                          />
                          <button
                            type="button"
                            className="btn outline"
                            style={{ padding: '4px 7px', fontSize: '0.75rem' }}
                            title="Tăng 20.000 ₫"
                            onClick={() => updateRow(idx, { basePrice: Number(r.basePrice || 0) + 20000 })}
                          >
                            +20k
                          </button>
                        </div>
                        {Number(r.basePrice) > 0 && Number(r.basePrice) < 1000 && (
                          <button
                            type="button"
                            onClick={() => updateRow(idx, { basePrice: Number(r.basePrice) * 1000 })}
                            style={{
                              marginTop: 4,
                              padding: '2px 6px',
                              borderRadius: 4,
                              border: '1px solid #D97706',
                              background: 'rgba(245, 158, 11, 0.14)',
                              color: '#F59E0B',
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Đặt thành {fmtVnd(Number(r.basePrice) * 1000)}?
                          </button>
                        )}
                      </td>

                      <td style={{ padding: '10px 8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <input
                            type="number"
                            min={0}
                            max={90}
                            className="form-control"
                            style={{ width: 74, padding: '5px 8px', textAlign: 'center', fontWeight: 600 }}
                            value={r.discountPercent}
                            onChange={e => {
                              const val = e.target.value === '' ? 0 : Math.min(90, Math.max(0, Number(e.target.value)));
                              updateRow(idx, {
                                discountPercent: val,
                                discountRule: val > 0 ? (r.discountRule || `Ưu đãi giảm ${val}%`) : ''
                              });
                            }}
                          />
                          <span style={{ color: 'var(--text-muted)' }}>%</span>
                        </div>
                      </td>

                      <td style={{ padding: '10px 8px' }}>
                        <input
                          type="text"
                          className="form-control"
                          style={{ width: 145, padding: '5px 8px', fontSize: '0.8rem' }}
                          placeholder={r.discountPercent > 0 ? `Giảm ${r.discountPercent}%` : ' Không giảm giá'}
                          value={r.discountRule}
                          disabled={!r.discountPercent}
                          onChange={e => updateRow(idx, { discountRule: e.target.value })}
                        />
                      </td>

                      <td style={{ padding: '10px 8px', fontVariantNumeric: 'tabular-nums' }}>
                        {r.discountPercent > 0 && (
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                            {fmtVnd(r.basePrice)}
                          </div>
                        )}
                        <div style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--spotlight)' }}>
                          {fmtVnd(eff)}
                        </div>
                        {diff !== 0 && (
                          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: diff > 0 ? '#10B981' : '#38BDF8' }}>
                            {diff > 0 ? `▲ Tăng +${fmtVnd(diff)}` : `▼ Giảm ${fmtVnd(Math.abs(diff))}`}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="form-group" style={{ marginBottom: 16 }}>
            <label style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-headline)', display: 'block', marginBottom: 6 }}>
              Lý do điều chỉnh giá / chương trình ưu đãi * (ghi vào Nhật ký kiểm toán)
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="VD: Tăng giá giai đoạn vé chính thức / Giảm giá 20% kích cầu tuần cuối..."
              value={reason}
              onChange={e => setReason(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn outline" onClick={handleReset} disabled={saving}>
              <RotateCcw size={15} /> Hoàn tác về giá hiện tại
            </button>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn outline" onClick={onClose} disabled={saving}>
                Hủy
              </button>
              <button type="submit" className="btn" disabled={saving} style={{ fontWeight: 600, padding: '8px 20px' }}>
                <Save size={15} /> {saving ? 'Đang đồng bộ giá...' : 'Xác nhận Cập nhật Giá Vé'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
