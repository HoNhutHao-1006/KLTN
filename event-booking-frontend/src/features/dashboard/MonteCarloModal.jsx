import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { Sliders, Activity, TrendingUp, AlertTriangle, CheckCircle2, ShieldAlert, Sparkles, RefreshCw, X } from 'lucide-react';

export default function MonteCarloModal({ isOpen, onClose, initialEventId = null, eventTitle = 'Siêu Nhạc Hội KOSMIK 2026' }) {
  const [discount, setDiscount] = useState(0);
  const [mktSpend, setMktSpend] = useState(0);
  const [iterations, setIterations] = useState(2000);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const runSimulation = async (customDiscount = discount, customMkt = mktSpend, customN = iterations) => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query RunMonteCarlo(
          $eventId: ID, 
          $iterations: Int, 
          $whatIfDiscount: Float, 
          $whatIfMarketingSpend: Float
        ) {
          runMonteCarloSimulation(
            eventId: $eventId, 
            iterations: $iterations, 
            whatIfDiscount: $whatIfDiscount, 
            whatIfMarketingSpend: $whatIfMarketingSpend
          ) {
            eventId
            iterations
            expectedRevenue
            expectedProfit
            probabilityOfLoss
            var90MinRevenue
            var90MaxRevenue
            breakEvenTickets
            meanDemand
            demandStdDev
            actualDemand
            whatIfSummary
            bins {
              rangeMin
              rangeMax
              count
              probability
            }
          }
        }
      `, {
        eventId: initialEventId,
        iterations: customN,
        whatIfDiscount: parseFloat(customDiscount),
        whatIfMarketingSpend: parseFloat(customMkt)
      });

      if (res?.runMonteCarloSimulation) {
        setResult(res.runMonteCarloSimulation);
      }
    } catch (err) {
      console.error('Lỗi chạy mô phỏng Monte Carlo:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      runSimulation(discount, mktSpend, iterations);
    }
  }, [isOpen, initialEventId]);

  if (!isOpen) return null;

  const bins = result?.bins || [];
  const maxCount = Math.max(...bins.map(b => b.count), 1);
  const probLoss = result?.probabilityOfLoss ?? 0;

  return (
    <div 
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
        zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
      }}
      onClick={onClose}
    >
      <div 
        style={{
          background: '#0e0e17', borderRadius: '18px',
          border: '1px solid rgba(2, 132, 199, 0.3)',
          width: '95%', maxWidth: '950px', maxHeight: '90vh',
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          boxShadow: '0 25px 60px rgba(0,0,0,0.9), 0 0 40px rgba(2, 132, 199, 0.1)'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div style={{
          padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'linear-gradient(90deg, rgba(2, 132, 199, 0.12), rgba(167,139,250,0.05))'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: 'rgba(2, 132, 199, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(2, 132, 199, 0.4)'
            }}>
              <Activity size={22} color="var(--daylight)" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontFamily: 'Outfit', fontSize: '1.2rem', color: '#fff' }}>
                Mô Phỏng Monte Carlo & Phân Tích What-If
              </h3>
              <div style={{ fontSize: '0.75rem', color: '#888', marginTop: '2px' }}>
                Phân phối xác suất định lượng (N={iterations.toLocaleString()} kịch bản) • {eventTitle}
              </div>
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
              color: '#888', borderRadius: 8, width: 32, height: 32, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s'
            }}
            onMouseEnter={e => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(239,68,68,0.2)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#888'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
          
          {/* Top KPI row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', marginBottom: '22px' }}>
            {/* 1. Probability of Loss */}
            <div style={{
              background: probLoss > 20 ? 'rgba(239, 68, 68, 0.1)' : probLoss > 10 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
              border: `1px solid ${probLoss > 20 ? 'rgba(239, 68, 68, 0.4)' : probLoss > 10 ? 'rgba(245, 158, 11, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
              borderRadius: '12px', padding: '14px', textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.72rem', color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>Xác Suất Bị Lỗ P(Loss)</div>
              <div style={{
                fontSize: '1.9rem', fontWeight: 900, fontFamily: 'Outfit',
                color: probLoss > 20 ? '#EF4444' : probLoss > 10 ? '#F59E0B' : '#10B981',
                marginTop: '4px'
              }}>
                {probLoss.toFixed(1)}%
              </div>
              <div style={{ fontSize: '0.68rem', color: probLoss > 20 ? '#EF4444' : '#10B981', marginTop: '2px' }}>
                {probLoss > 20 ? '⚠️ Cảnh báo thâm hụt' : '✅ Mức độ an toàn cao'}
              </div>
            </div>

            {/* 2. Expected Revenue */}
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>Doanh Thu Kỳ Vọng</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'Outfit', color: 'var(--daylight)', marginTop: '6px' }}>
                {((result?.expectedRevenue || 0) / 1000000).toFixed(1)} Triệu
              </div>
              <div style={{ fontSize: '0.68rem', color: '#888', marginTop: '4px' }}>
                Lợi nhuận: <strong style={{ color: (result?.expectedProfit || 0) >= 0 ? '#10B981' : '#EF4444' }}>{((result?.expectedProfit || 0) / 1000000).toFixed(1)}M</strong>
              </div>
            </div>

            {/* 3. VaR 90% Bound */}
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>Biên Độ VaR 90%</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, fontFamily: 'Outfit', color: '#A78BFA', marginTop: '6px' }}>
                {((result?.var90MinRevenue || 0) / 1000000).toFixed(0)}M - {((result?.var90MaxRevenue || 0) / 1000000).toFixed(0)}M
              </div>
              <div style={{ fontSize: '0.68rem', color: '#A78BFA', marginTop: '4px' }}>Độ tin cậy 90% (Box-Muller)</div>
            </div>

            {/* 4. Break-even Tickets */}
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>Số Vé Hòa Vốn</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'Outfit', color: '#FBBF24', marginTop: '6px' }}>
                {(result?.breakEvenTickets || 0).toLocaleString()} vé
              </div>
              <div style={{ fontSize: '0.68rem', color: '#888', marginTop: '4px' }}>
                Nhu cầu TB: <strong>{(result?.meanDemand || 0).toLocaleString()}</strong> vé
              </div>
            </div>
          </div>

          {/* Histogram Gaussian Bell Curve */}
          <div style={{
            background: '#07070c', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '14px', padding: '20px', marginBottom: '22px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={16} color="var(--daylight)" />
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fff' }}>
                  Phổ Phân Phối Lợi Nhuận Monte Carlo (Gaussian Histogram 15 Bins)
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.72rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: 10, height: 10, background: '#EF4444', borderRadius: 2 }} />
                  <span style={{ color: '#aaa' }}>Kịch bản Lỗ (&lt; 0đ)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: 10, height: 10, background: '#10B981', borderRadius: 2 }} />
                  <span style={{ color: '#aaa' }}>Kịch bản Lãi (&gt; 0đ)</span>
                </div>
              </div>
            </div>

            {/* SVG Histogram */}
            <div style={{ width: '100%', height: '180px', position: 'relative' }}>
              {bins.length > 0 ? (
                <svg width="100%" height="180" viewBox="0 0 800 180" preserveAspectRatio="none">
                  {/* Grid lines */}
                  {[0.25, 0.5, 0.75].map((r, i) => (
                    <line key={i} x1="0" y1={180 * (1 - r)} x2="800" y2={180 * (1 - r)} stroke="#222" strokeDasharray="3 3" />
                  ))}

                  {/* Histogram Bars */}
                  {bins.map((bin, idx) => {
                    const barWidth = 800 / bins.length - 4;
                    const x = idx * (800 / bins.length) + 2;
                    const barHeight = Math.max(4, (bin.count / maxCount) * 145);
                    const y = 160 - barHeight;
                    const isLoss = bin.rangeMax <= 0;
                    const isMixed = bin.rangeMin < 0 && bin.rangeMax > 0;
                    const fillColor = isLoss ? '#EF4444' : isMixed ? '#F59E0B' : '#10B981';

                    return (
                      <g key={idx}>
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          fill={fillColor}
                          opacity={0.85}
                          rx="3"
                        />
                        {/* Bin percentage label on top if count is significant */}
                        {bin.probability > 3 && (
                          <text
                            x={x + barWidth / 2}
                            y={y - 4}
                            textAnchor="middle"
                            fill="#bbb"
                            fontSize="9"
                            fontFamily="monospace"
                          >
                            {bin.probability}%
                          </text>
                        )}
                        {/* X-axis label */}
                        <text
                          x={x + barWidth / 2}
                          y={174}
                          textAnchor="middle"
                          fill="#666"
                          fontSize="8"
                          fontFamily="sans-serif"
                        >
                          {(bin.rangeMin / 1000000).toFixed(0)}M
                        </text>
                      </g>
                    );
                  })}
                </svg>
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666' }}>
                  Đang tính toán phân phối...
                </div>
              )}
            </div>
          </div>

          {/* Interactive What-If Sliders */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.05), rgba(167,139,250,0.05))',
            border: '1px solid rgba(2, 132, 199, 0.2)',
            borderRadius: '14px', padding: '20px', marginBottom: '18px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <Sliders size={18} color="var(--daylight)" />
              <h4 style={{ margin: 0, fontSize: '0.92rem', color: 'var(--daylight)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Bộ Điều Khiển Tình Huống Giả Định (What-If Interactive Controls)
              </h4>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 180px', gap: '24px', alignItems: 'center' }}>
              {/* Slider 1: Discount % */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.78rem' }}>
                  <span style={{ color: '#ccc' }}>Chiết khấu vé Flash Sale:</span>
                  <span style={{ color: 'var(--daylight)', fontWeight: 800, fontFamily: 'Outfit', fontSize: '0.9rem' }}>{discount}%</span>
                </div>
                <input 
                  type="range" min="0" max="30" step="2"
                  value={discount}
                  onChange={e => {
                    const val = Number(e.target.value);
                    setDiscount(val);
                    runSimulation(val, mktSpend, iterations);
                  }}
                  style={{ width: '100%', accentcolor: 'var(--daylight)', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#666', marginTop: '4px' }}>
                  <span>0% (Nguyên giá)</span>
                  <span>15%</span>
                  <span>30% (Xả vé)</span>
                </div>
              </div>

              {/* Slider 2: Marketing spend */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.78rem' }}>
                  <span style={{ color: '#ccc' }}>Ngân sách Marketing bổ sung:</span>
                  <span style={{ color: '#A78BFA', fontWeight: 800, fontFamily: 'Outfit', fontSize: '0.9rem' }}>
                    {(mktSpend / 1000000).toFixed(0)} Triệu VNĐ
                  </span>
                </div>
                <input 
                  type="range" min="0" max="50000000" step="5000000"
                  value={mktSpend}
                  onChange={e => {
                    const val = Number(e.target.value);
                    setMktSpend(val);
                    runSimulation(discount, val, iterations);
                  }}
                  style={{ width: '100%', accentColor: '#A78BFA', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#666', marginTop: '4px' }}>
                  <span>0đ</span>
                  <span>25M</span>
                  <span>50M (Chiến dịch lớn)</span>
                </div>
              </div>

              {/* Iterations selector */}
              <div>
                <div style={{ fontSize: '0.75rem', color: '#ccc', marginBottom: '6px' }}>Số lần lặp (N):</div>
                <select 
                  value={iterations}
                  onChange={e => {
                    const val = Number(e.target.value);
                    setIterations(val);
                    runSimulation(discount, mktSpend, val);
                  }}
                  style={{
                    width: '100%', padding: '8px 12px', background: '#1c1c28',
                    border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px',
                    color: '#fff', fontSize: '0.8rem', cursor: 'pointer'
                  }}
                >
                  <option value={1000}>1,000 lần lặp</option>
                  <option value={2000}>2,000 lần lặp (Khuyên dùng)</option>
                  <option value={5000}>5,000 lần lặp (Chính xác cao)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Natural Language Summary */}
          <div style={{
            background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '10px', padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: '12px'
          }}>
            <Sparkles size={20} color="#FBBF24" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#FBBF24', marginBottom: '4px' }}>
                KẾT LUẬN ĐỊNH LƯỢNG TỪ MÔ HÌNH WHAT-IF:
              </div>
              <div style={{ fontSize: '0.75rem', color: '#ddd', lineHeight: '1.6' }}>
                {result?.whatIfSummary || 'Đang tải phân tích định lượng...'}
              </div>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div style={{
          padding: '14px 24px', borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0a0a12'
        }}>
          <div style={{ fontSize: '0.72rem', color: '#666' }}>
            Mô hình toán: <strong>Hộp biến đổi Box-Muller kết hợp phân phối tam giác (Triangular Contingency)</strong>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => runSimulation(discount, mktSpend, iterations)}
              disabled={loading}
              style={{
                padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(2, 132, 199, 0.4)',
                background: 'rgba(2, 132, 199, 0.12)', color: 'var(--daylight)', cursor: 'pointer',
                fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              {loading ? 'Đang mô phỏng...' : 'Chạy lại mô phỏng'}
            </button>
            <button
              onClick={onClose}
              style={{
                padding: '8px 18px', borderRadius: '8px', border: 'none',
                background: '#222', color: '#eee', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600
              }}
            >
              Đóng
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
