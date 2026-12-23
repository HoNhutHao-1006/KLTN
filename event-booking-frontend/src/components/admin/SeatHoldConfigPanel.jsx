import React, { useState, useEffect } from 'react';
import { Clock, RefreshCw, CheckCircle2, AlertCircle, RotateCcw } from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';

const QUICK_PRESETS = [2, 3, 5, 8, 10, 15, 20, 30];

export default function SeatHoldConfigPanel({ compact = false }) {
  const [config, setConfig] = useState({
    seatHoldMinutes: 10,
    seatHoldSeconds: 600,
    minMinutes: 1,
    maxMinutes: 60,
    defaultMinutes: 10,
    updatedByName: 'Hệ thống',
    updatedByRole: 'SYSTEM',
    reason: '',
    updatedAt: '',
    history: []
  });
  const [minutesInput, setMinutesInput] = useState(10);
  const [reasonInput, setReasonInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`query {
        getSeatHoldConfig {
          seatHoldMinutes
          seatHoldSeconds
          minMinutes
          maxMinutes
          defaultMinutes
          updatedByName
          updatedByRole
          reason
          updatedAt
          history {
            oldMinutes
            newMinutes
            changedByName
            changedByRole
            reason
            changedAt
          }
        }
      }`);
      if (res?.getSeatHoldConfig) {
        setConfig(res.getSeatHoldConfig);
        setMinutesInput(res.getSeatHoldConfig.seatHoldMinutes);
      }
    } catch (e) {
      setNotice({ type: 'error', text: 'Không thể tải cấu hình thời gian giữ ghế: ' + e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleSave = async (targetMinutes = minutesInput) => {
    const parsed = Math.round(Number(targetMinutes));
    if (!Number.isFinite(parsed) || parsed < config.minMinutes || parsed > config.maxMinutes) {
      setNotice({
        type: 'error',
        text: `Vui lòng nhập số phút nguyên từ ${config.minMinutes} đến ${config.maxMinutes} phút.`
      });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const res = await fetchGraphQL(
        `mutation UpdateSeatHold($minutes: Int!, $reason: String) {
          updateSeatHoldConfig(minutes: $minutes, reason: $reason) {
            seatHoldMinutes
            seatHoldSeconds
            minMinutes
            maxMinutes
            defaultMinutes
            updatedByName
            updatedByRole
            reason
            updatedAt
            history {
              oldMinutes
              newMinutes
              changedByName
              changedByRole
              reason
              changedAt
            }
          }
        }`,
        {
          minutes: parsed,
          reason: reasonInput.trim() || `Điều chỉnh thời gian giữ ghế sang ${parsed} phút`
        }
      );

      if (res?.updateSeatHoldConfig) {
        setConfig(res.updateSeatHoldConfig);
        setMinutesInput(res.updateSeatHoldConfig.seatHoldMinutes);
        setReasonInput('');
        setNotice({
          type: 'success',
          text: `Đã lưu thời gian giữ ghế ${res.updateSeatHoldConfig.seatHoldMinutes} phút (${res.updateSeatHoldConfig.seatHoldSeconds} giây).`
        });
      }
    } catch (e) {
      setNotice({ type: 'error', text: e.message || 'Cập nhật thất bại.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="placard" style={{ padding: compact ? 18 : 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.02rem', fontWeight: 600, color: 'var(--text-headline)' }}>
            <Clock size={17} color="var(--spotlight)" /> Thời gian giữ ghế và đợi thanh toán
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Áp dụng đồng bộ cho khóa ghế trên sơ đồ 2D/3D, đồng hồ phiên giữ ghế và thời hạn mã VietQR SePay ({config.minMinutes}–{config.maxMinutes} phút).
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ padding: '5px 12px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-default)', textAlign: 'right' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Hiện hành</div>
            <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-headline)', fontVariantNumeric: 'tabular-nums' }}>
              {loading ? '...' : `${config.seatHoldMinutes} phút`}
            </div>
          </div>
          <button type="button" className="btn outline" onClick={loadConfig} disabled={loading} style={{ height: 34, padding: '0 10px', borderRadius: 8 }} title="Tải lại">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {notice && (
        <div style={{
          padding: '9px 12px',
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

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {QUICK_PRESETS.map(mins => {
          const active = Number(minutesInput) === mins;
          return (
            <button
              key={mins}
              type="button"
              onClick={() => setMinutesInput(mins)}
              style={{
                height: 30,
                padding: '0 11px',
                borderRadius: 6,
                border: `1px solid ${active ? 'var(--spotlight)' : 'var(--border-default)'}`,
                background: active ? 'var(--spotlight-soft)' : 'var(--raised)',
                color: active ? 'var(--text-headline)' : 'var(--text-secondary)',
                fontSize: '0.79rem',
                fontWeight: active ? 600 : 500,
                cursor: 'pointer',
                fontVariantNumeric: 'tabular-nums'
              }}
            >
              {mins} phút{mins === 10 ? ' (mặc định)' : ''}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'end', marginBottom: 14 }}>
        <div>
          <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
            Số phút tùy chỉnh ({config.minMinutes}–{config.maxMinutes} phút)
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="range"
              min={config.minMinutes}
              max={config.maxMinutes}
              value={Number(minutesInput) || config.minMinutes}
              onChange={e => setMinutesInput(Number(e.target.value))}
              style={{ flex: 1, accentColor: 'var(--spotlight)' }}
            />
            <input
              type="number"
              min={config.minMinutes}
              max={config.maxMinutes}
              className="form-control"
              style={{ width: 76, height: 34, textAlign: 'center', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
              value={minutesInput}
              onChange={e => setMinutesInput(e.target.value === '' ? '' : Number(e.target.value))}
            />
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>phút</span>
          </div>
        </div>

        <div>
          <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
            Ghi chú điều chỉnh
          </label>
          <input
            type="text"
            className="form-control"
            style={{ height: 34, fontSize: '0.83rem' }}
            placeholder="Ví dụ: Giảm xuống 5 phút trong khung giờ mở bán cao điểm..."
            value={reasonInput}
            onChange={e => setReasonInput(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
          Cập nhật gần nhất: <strong style={{ color: 'var(--text-secondary)' }}>{config.updatedByName || 'Hệ thống'}</strong>
          {config.updatedAt ? ` · ${new Date(config.updatedAt).toLocaleString('vi-VN')}` : ''}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {Number(config.seatHoldMinutes) !== Number(config.defaultMinutes) && (
            <button
              type="button"
              className="btn outline"
              disabled={saving}
              onClick={() => {
                setMinutesInput(config.defaultMinutes);
                handleSave(config.defaultMinutes);
              }}
              style={{ height: 34, padding: '0 12px', fontSize: '0.81rem', borderRadius: 8 }}
            >
              <RotateCcw size={13} /> Đặt lại {config.defaultMinutes} phút
            </button>
          )}
          <button
            type="button"
            className="btn"
            disabled={saving}
            onClick={() => handleSave(minutesInput)}
            style={{ height: 34, padding: '0 16px', fontSize: '0.82rem', borderRadius: 8 }}
          >
            {saving ? 'Đang lưu...' : `Lưu cấu hình (${minutesInput || 0} phút)`}
          </button>
        </div>
      </div>

      {!compact && Array.isArray(config.history) && config.history.length > 0 && (
        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>
            Lịch sử thay đổi gần đây
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  <th style={{ padding: '7px 10px', fontWeight: 500 }}>Thời điểm</th>
                  <th style={{ padding: '7px 10px', fontWeight: 500 }}>Người thực hiện</th>
                  <th style={{ padding: '7px 10px', fontWeight: 500 }}>Thay đổi</th>
                  <th style={{ padding: '7px 10px', fontWeight: 500 }}>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {config.history.slice(0, 6).map((h, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '8px 10px', color: 'var(--text-muted)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {h.changedAt ? new Date(h.changedAt).toLocaleString('vi-VN') : '—'}
                    </td>
                    <td style={{ padding: '8px 10px', color: 'var(--text-body)' }}>
                      {h.changedByName} <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>({h.changedByRole})</span>
                    </td>
                    <td style={{ padding: '8px 10px', fontWeight: 500, color: 'var(--text-headline)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {h.oldMinutes} phút → {h.newMinutes} phút
                    </td>
                    <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>
                      {h.reason || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
