import React, { useState, useEffect } from 'react';
import { Clock, Save, RefreshCw, CheckCircle2, AlertCircle, RotateCcw, History } from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';

const QUICK_PRESETS = [
  { minutes: 2, label: '2 phút' },
  { minutes: 3, label: '3 phút' },
  { minutes: 5, label: '5 phút' },
  { minutes: 8, label: '8 phút' },
  { minutes: 10, label: '10 phút (Mặc định)' },
  { minutes: 15, label: '15 phút' },
  { minutes: 20, label: '20 phút' },
  { minutes: 30, label: '30 phút' }
];

export default function SeatHoldConfigPanel({ compact = false }) {
  const [config, setConfig] = useState({
    seatHoldMinutes: 10,
    seatHoldSeconds: 600,
    minMinutes: 1,
    maxMinutes: 60,
    defaultMinutes: 10,
    updatedByName: 'Mặc định hệ thống',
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
          reason: reasonInput.trim() || `Điều chỉnh thời gian giữ ghế & đợi thanh toán sang ${parsed} phút`
        }
      );

      if (res?.updateSeatHoldConfig) {
        setConfig(res.updateSeatHoldConfig);
        setMinutesInput(res.updateSeatHoldConfig.seatHoldMinutes);
        setReasonInput('');
        setNotice({
          type: 'success',
          text: `Đã cập nhật thời gian giữ ghế & đợi thanh toán thành ${res.updateSeatHoldConfig.seatHoldMinutes} phút (${res.updateSeatHoldConfig.seatHoldSeconds} giây). Có hiệu lực ngay cho mọi phiên đặt vé mới!`
        });
      }
    } catch (e) {
      setNotice({ type: 'error', text: e.message || 'Cập nhật thất bại.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="placard" style={{ padding: compact ? 18 : 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: compact ? '1.02rem' : '1.15rem', color: 'var(--text-headline)' }}>
            <Clock size={20} color="var(--spotlight)" /> Cấu Hình Thời Gian Giữ Ghế &amp; Đợi Thanh Toán
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Áp dụng đồng bộ cho khóa ghế trên sơ đồ 2D/3D, đồng hồ đếm ngược phiên giữ ghế và thời hạn mã VietQR SePay (hỗ trợ chỉnh từ 10 phút trở xuống hoặc trên 10 phút).
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ padding: '6px 14px', borderRadius: 10, background: 'rgba(245, 158, 11, 0.14)', border: '1px solid rgba(245, 158, 11, 0.35)', textAlign: 'right' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Đang áp dụng</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--spotlight)', fontVariantNumeric: 'tabular-nums' }}>
              {loading ? '...' : `${config.seatHoldMinutes} phút`}
            </div>
          </div>
          <button type="button" className="btn outline" onClick={loadConfig} disabled={loading} style={{ padding: '8px 12px' }} title="Tải lại cấu hình">
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {notice && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 8,
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: '0.84rem',
          fontWeight: 500,
          background: notice.type === 'success' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
          border: `1px solid ${notice.type === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
          color: notice.type === 'success' ? '#10B981' : '#EF4444'
        }}>
          {notice.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Mốc chọn nhanh <= 10 phút và >= 10 phút */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
          Chọn nhanh mốc thời gian (dưới 10 phút, mặc định 10 phút hoặc trên 10 phút):
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {QUICK_PRESETS.map(p => {
            const active = Number(minutesInput) === p.minutes;
            const isCurrentSaved = config.seatHoldMinutes === p.minutes;
            return (
              <button
                key={p.minutes}
                type="button"
                onClick={() => setMinutesInput(p.minutes)}
                className={`btn ${active ? '' : 'outline'}`}
                style={{
                  padding: '6px 12px',
                  fontSize: '0.82rem',
                  borderRadius: 8,
                  borderColor: isCurrentSaved && !active ? 'var(--spotlight)' : undefined
                }}
              >
                {p.label} {isCurrentSaved ? '• Hiện tại' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Thanh trượt + ô nhập số tùy ý (1 - 60 phút) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, alignItems: 'end', marginBottom: 16 }}>
        <div>
          <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
            Nhập số phút giữ ghế tùy chỉnh ({config.minMinutes} – {config.maxMinutes} phút)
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
              style={{ width: 88, textAlign: 'center', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
              value={minutesInput}
              onChange={e => setMinutesInput(e.target.value === '' ? '' : Number(e.target.value))}
            />
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>phút</span>
          </div>
        </div>

        <div>
          <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
            Ghi chú điều chỉnh (lưu nhật ký kiểm toán)
          </label>
          <input
            type="text"
            className="form-control"
            placeholder="VD: Giảm xuống 5 phút giờ cao điểm mở bán / Tăng lên 15 phút..."
            value={reasonInput}
            onChange={e => setReasonInput(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Cập nhật gần nhất: <strong>{config.updatedByName || 'Hệ thống'}</strong>
          {config.updatedAt ? ` (${new Date(config.updatedAt).toLocaleString('vi-VN')})` : ''}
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
              style={{ padding: '8px 14px', fontSize: '0.84rem' }}
            >
              <RotateCcw size={14} /> Khôi phục {config.defaultMinutes} phút mặc định
            </button>
          )}
          <button
            type="button"
            className="btn"
            disabled={saving}
            onClick={() => handleSave(minutesInput)}
            style={{ padding: '8px 18px', fontSize: '0.86rem', fontWeight: 600 }}
          >
            <Save size={15} /> {saving ? 'Đang lưu...' : `Lưu cấu hình (${minutesInput || 0} phút)`}
          </button>
        </div>
      </div>

      {!compact && Array.isArray(config.history) && config.history.length > 0 && (
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <History size={15} color="var(--spotlight)" /> Lịch sử điều chỉnh thời gian giữ ghế gần đây
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.81rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '8px 10px' }}>Thời điểm</th>
                  <th style={{ padding: '8px 10px' }}>Người thực hiện</th>
                  <th style={{ padding: '8px 10px' }}>Thay đổi</th>
                  <th style={{ padding: '8px 10px' }}>Lý do / Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {config.history.slice(0, 6).map((h, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '8px 10px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {h.changedAt ? new Date(h.changedAt).toLocaleString('vi-VN') : '—'}
                    </td>
                    <td style={{ padding: '8px 10px', fontWeight: 600 }}>
                      {h.changedByName} <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>({h.changedByRole})</span>
                    </td>
                    <td style={{ padding: '8px 10px', fontWeight: 600, color: 'var(--spotlight)' }}>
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
