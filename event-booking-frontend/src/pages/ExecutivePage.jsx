import React, { useState } from 'react';
import { DollarSign, ShieldAlert, Sparkles, CheckCircle2, TrendingUp, BarChart3, AlertOctagon, FileText } from 'lucide-react';

export default function ExecutivePage({ currentUser }) {
  const [approvals, setApprovals] = useState(() => {
    try {
      const saved = localStorage.getItem('lumina_sales_quotations');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.filter(q => q.status === 'Escalated').map(q => ({
          id: q.id,
          client: q.clientName,
          event: q.eventTitle,
          totalAmount: Number(q.totalAmount).toLocaleString('vi-VN') + ' ₫',
          margin: `${q.margin}% (Dưới mốc 25%)`,
          discount: `${q.discount}% (Vượt mốc 10%)`,
          status: 'Pending'
        }));
      }
    } catch (_) {}
    return [];
  });

  const [fundLogs, setFundLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('lumina_emergency_funds');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [];
  });

  const handleApproveQuote = (id) => {
    setApprovals(approvals.map(a => a.id === id ? { ...a, status: 'Approved' } : a));
    alert('✅ Executive đã duyệt chiết khấu & biên lợi nhuận đặc biệt cho Hợp đồng B2B!');
  };

  const handleApproveFund = (id) => {
    setFundLogs(fundLogs.map(f => f.id === id ? { ...f, status: 'Disbursed' } : f));
    alert('💰 Executive đã phê duyệt giải ngân Quỹ khẩn cấp Cấp Công Ty (>50 triệu)!');
  };

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <TrendingUp color="var(--spotlight)" size={28} /> Executive Dashboard — Tổng Giám Đốc / Ban Điều Hành C-Level
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Phê duyệt Hợp đồng B2B vượt hạn mức chiết khấu, Kích hoạt Quỹ khẩn cấp hiện trường & Giám sát P&L Real-time.
          </p>
        </div>
        <span className="actor-badge" style={{ borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}>
          EXECUTIVE ROLE
        </span>
      </div>

      {/* P&L Cards */}
      <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
        <div className="placard">
          <div className="placard-phase-bar" style={{ background: 'var(--spotlight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Doanh Thu Cam Kết B2B</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>42.800.000.000 ₫</div>
        </div>
        <div className="placard">
          <div className="placard-phase-bar" style={{ background: 'var(--limelight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Biên Lợi Nhuận Trung Bình</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--limelight)', margin: '4px 0' }}>31.4%</div>
        </div>
        <div className="placard">
          <div className="placard-phase-bar" style={{ background: 'var(--daylight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Chi Phí Đã Giải Ngân</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--daylight)', margin: '4px 0' }}>28.500.000.000 ₫</div>
        </div>
        <div className="placard">
          <div className="placard-phase-bar" style={{ background: '#EF4444' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Quỹ Khẩn Cấp Đã Duyệt</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#EF4444', margin: '4px 0' }}>345.000.000 ₫</div>
        </div>
      </div>

      {/* Approvals Threshold Overrides */}
      <div className="placard" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertOctagon color="#F59E0B" /> 1. Phê Duyệt Báo Giá B2B Vượt Hạn Mức (Margin &lt; 25% hoặc Discount &gt; 10%)
        </h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              <th style={{ padding: '12px 16px' }}>Đối Tác B2B</th>
              <th style={{ padding: '12px 16px' }}>Sự Kiện</th>
              <th style={{ padding: '12px 16px' }}>Giá Trị HĐ</th>
              <th style={{ padding: '12px 16px' }}>Biên Lợi Nhuận</th>
              <th style={{ padding: '12px 16px' }}>Chiết Khấu</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao Tác Executive</th>
            </tr>
          </thead>
          <tbody>
            {approvals.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>💼</div>
                  <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: 2 }}>
                    Không có báo giá B2B nào vượt hạn mức cần phê duyệt
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Khi có báo giá vượt hạn mức chiết khấu &gt; 10% hoặc biên lợi nhuận &lt; 25% từ Quản lý, yêu cầu sẽ chuyển lên đây.
                  </span>
                </td>
              </tr>
            ) : (
              approvals.map(a => (
                <tr key={a.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '14px 16px', fontWeight: 700 }}>{a.client}</td>
                  <td style={{ padding: '14px 16px', color: 'var(--spotlight)' }}>{a.event}</td>
                  <td style={{ padding: '14px 16px', fontWeight: 600 }}>{a.totalAmount}</td>
                  <td style={{ padding: '14px 16px', color: '#EF4444', fontWeight: 700 }}>{a.margin}</td>
                  <td style={{ padding: '14px 16px', color: '#F59E0B', fontWeight: 700 }}>{a.discount}</td>
                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    {a.status === 'Pending' ? (
                      <button className="btn" style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#10B981' }} onClick={() => handleApproveQuote(a.id)}>
                        ✅ Executive Phê Duyệt
                      </button>
                    ) : (
                      <span className="badge success">✅ ĐÃ PHÊ DUYỆT OVERRIDE</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Emergency Fund High Value Approvals */}
      <div className="placard">
        <h3 style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldAlert color="#EF4444" /> 2. Kích Hoạt Quỹ Khẩn Cấp Cấp Công Ty (&gt; 50 triệu ₫ - Dual-Sign Signed)
        </h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              <th style={{ padding: '12px 16px' }}>Sự Kiện</th>
              <th style={{ padding: '12px 16px' }}>Số Tiền Yêu Cầu</th>
              <th style={{ padding: '12px 16px' }}>Lý Do Sự Cố Khẩn Cấp</th>
              <th style={{ padding: '12px 16px' }}>Chữ Ký PM & Ops</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Quyết Định Giải Ngân</th>
            </tr>
          </thead>
          <tbody>
            {fundLogs.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>🛡️</div>
                  <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: 2 }}>
                    Không có đề xuất quỹ khẩn cấp nào cần duyệt
                  </strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Các sự cố hiện trường cần bổ sung ngân sách &gt; 50 triệu có chữ ký kép (PM &amp; Ops) sẽ hiển thị tại đây.
                  </span>
                </td>
              </tr>
            ) : (
              fundLogs.map(f => (
                <tr key={f.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '14px 16px', fontWeight: 700 }}>{f.event}</td>
                  <td style={{ padding: '14px 16px', fontWeight: 800, color: '#EF4444' }}>{f.amount}</td>
                  <td style={{ padding: '14px 16px', fontSize: '0.85rem' }}>{f.reason}</td>
                  <td style={{ padding: '14px 16px', fontSize: '0.78rem' }}>
                    <div style={{ color: '#10B981' }}>{f.pmSign}</div>
                    <div style={{ color: '#10B981' }}>{f.opsSign}</div>
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    {f.status === 'Pending' ? (
                      <button className="btn" style={{ padding: '5px 12px', fontSize: '0.78rem', background: 'linear-gradient(135deg, #EF4444, #F59E0B)' }} onClick={() => handleApproveFund(f.id)}>
                        🚨 Executive Duyệt Chi Khẩn Cấp
                      </button>
                    ) : (
                      <span className="badge success">💰 ĐÃ TIẾN HÀNH CHUYỂN KHOẢN</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
