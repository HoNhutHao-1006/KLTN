import React, { useState } from 'react';

// Định dạng tiền VND viết tắt (triệu / nghìn / tỷ)
const formatVND = (num) => {
  if (num === null || num === undefined) return '0 ₫';
  return Number(num).toLocaleString('vi-VN') + ' ₫';
};

const formatShortVND = (num) => {
  if (!num && num !== 0) return '0đ';
  const n = Number(num);
  if (n >= 1000000000) return (n / 1000000000).toFixed(1) + ' tỷ';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(0) + 'k';
  return n.toLocaleString('vi-VN') + 'đ';
};

// ══════════════════════════════════════════════════════════════════
// 1. BIỂU ĐỒ 1: REVENUE VS ORDERS (TREND) - COMBO BAR + LINE AREA
// ══════════════════════════════════════════════════════════════════
export function RevenueVsOrdersTrendChart({ data = [], isMasked = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  // Lấy tối đa 8-10 mốc gần nhất để trục hoành hiển thị thoáng và chuẩn xác như hình
  const rawData = data.length > 8 ? data.slice(-8) : data;

  const chartData = rawData.length > 0 ? rawData : [
    { date: '2026-11-13', revenue: 1300000, ordersCount: 4.0 },
    { date: '2026-11-14', revenue: 1800000, ordersCount: 2.8 },
    { date: '2026-11-15', revenue: 3100000, ordersCount: 2.0 },
    { date: '2026-11-20', revenue: 1600000, ordersCount: 1.8 },
    { date: '2026-11-22', revenue: 1300000, ordersCount: 1.8 },
    { date: '2026-11-24', revenue: 2100000, ordersCount: 2.3 },
    { date: '2026-11-27', revenue: 1900000, ordersCount: 2.8 },
    { date: '2026-12-02', revenue: 2400000, ordersCount: 4.0 }
  ];

  const maxRev = Math.max(...chartData.map(d => d.revenue), 3500000);
  const maxOrders = Math.max(...chartData.map(d => d.ordersCount), 4.5);

  const svgWidth = 620;
  const svgHeight = 220;
  const paddingLeft = 65;
  const paddingRight = 45;
  const paddingTop = 20;
  const paddingBottom = 45;

  const innerWidth = svgWidth - paddingLeft - paddingRight;
  const innerHeight = svgHeight - paddingTop - paddingBottom;
  const count = chartData.length;
  const stepX = innerWidth / Math.max(count - 1, 1);

  // Tính tọa độ đường cong mượt Bezier
  const points = chartData.map((d, i) => {
    const x = paddingLeft + i * stepX;
    const yVal = isMasked ? 0 : d.revenue;
    const y = paddingTop + innerHeight - (yVal / maxRev) * innerHeight;
    return { x, y, d };
  });

  let linePath = '';
  if (points.length > 0) {
    linePath = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cp1x = p0.x + (p1.x - p0.x) / 2;
      const cp1y = p0.y;
      const cp2x = p0.x + (p1.x - p0.x) / 2;
      const cp2y = p1.y;
      linePath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`;
    }
  }

  const areaPath = linePath ? `${linePath} L ${points[points.length - 1].x} ${paddingTop + innerHeight} L ${points[0].x} ${paddingTop + innerHeight} Z` : '';

  // Các mốc lưới ngang
  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 800, color: '#1E293B' }}>
            Xu hướng doanh thu &amp; đơn đặt vé
          </h4>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: 2 }}>
            Thống kê doanh thu bán vé và lượng đơn đặt theo thời gian
          </div>
        </div>

        {/* LEGEND */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: '0.78rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 14, height: 10, background: '#93C5FD', borderRadius: 2 }} />
            <span style={{ color: '#64748B', fontWeight: 600 }}>Số đơn vé</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 14, height: 10, background: '#F43F5E', borderRadius: 2 }} />
            <span style={{ color: '#64748B', fontWeight: 600 }}>Doanh thu</span>
          </div>
        </div>
      </div>

      {/* SVG CHART */}
      <div style={{ width: '100%', overflowX: 'auto', position: 'relative' }}>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', height: 'auto', minWidth: 500, display: 'block' }}>
          <defs>
            <linearGradient id="pinkRevAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FB7185" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FDA4AF" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="blueBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#BFDBFE" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          {/* GRID LINES & Y-AXIS LABELS */}
          {yTicks.map((ratio, idx) => {
            const yPos = paddingTop + innerHeight - ratio * innerHeight;
            const revVal = Math.round(ratio * maxRev);
            const ordVal = (ratio * maxOrders).toFixed(1);

            return (
              <g key={idx}>
                <line x1={paddingLeft} y1={yPos} x2={svgWidth - paddingRight} y2={yPos} stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3 3" />
                {/* Trục trái: Doanh thu */}
                <text x={paddingLeft - 8} y={yPos + 3} textAnchor="end" fontSize="9" fill="#94A3B8" fontWeight="600">
                  {formatShortVND(revVal)}
                </text>
                {/* Trục phải: Số đơn */}
                <text x={svgWidth - paddingRight + 8} y={yPos + 3} textAnchor="start" fontSize="9" fill="#94A3B8" fontWeight="600">
                  {ordVal}
                </text>
              </g>
            );
          })}

          {/* CỘT: SỐ ĐƠN (LIGHT BLUE BARS) */}
          {chartData.map((d, i) => {
            const barW = Math.min(28, (innerWidth / count) * 0.55);
            const cx = paddingLeft + i * stepX;
            const bHeight = Math.max(6, (d.ordersCount / maxOrders) * innerHeight);
            const bY = paddingTop + innerHeight - bHeight;

            return (
              <rect
                key={`bar-${i}`}
                x={cx - barW / 2}
                y={bY}
                width={barW}
                height={bHeight}
                fill="url(#blueBarGrad)"
                rx="3"
                style={{ cursor: 'pointer', transition: 'opacity 0.2s ease' }}
                opacity={hoveredIdx === i ? 1 : 0.85}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}

          {/* DIỆN TÍCH PHỦ (PINK AREA) */}
          {areaPath && <path d={areaPath} fill="url(#pinkRevAreaGrad)" />}

          {/* ĐƯỜNG CONG (PINK/RED LINE) */}
          {linePath && <path d={linePath} fill="none" stroke="#F43F5E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />}

          {/* CÁC ĐIỂM TRÊN ĐƯỜNG (CIRCLES) */}
          {points.map((p, i) => (
            <circle
              key={`pt-${i}`}
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === i ? 5 : 3}
              fill="#FFFFFF"
              stroke="#F43F5E"
              strokeWidth="2"
              style={{ cursor: 'pointer', transition: 'r 0.2s ease' }}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          ))}

          {/* TRỤC HOÀNH (X-AXIS LABELS) */}
          {chartData.map((d, i) => {
            const x = paddingLeft + i * stepX;
            const y = paddingTop + innerHeight + 18;
            return (
              <text
                key={`xlabel-${i}`}
                x={x}
                y={y}
                textAnchor="middle"
                fontSize="8.5"
                fill="#64748B"
                fontWeight={hoveredIdx === i ? '800' : '500'}
              >
                {d.date}
              </text>
            );
          })}
        </svg>

        {/* TOOLTIP ON HOVER */}
        {hoveredIdx !== null && chartData[hoveredIdx] && (
          <div style={{
            position: 'absolute',
            top: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#0F172A',
            color: '#FFF',
            padding: '5px 12px',
            borderRadius: 6,
            fontSize: '0.74rem',
            fontWeight: 700,
            boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
            pointerEvents: 'none',
            display: 'flex',
            gap: 12
          }}>
            <span>📅 {chartData[hoveredIdx].date}</span>
            <span>💰 Doanh thu: <strong style={{ color: '#FB7185' }}>{formatVND(chartData[hoveredIdx].revenue)}</strong></span>
            <span>📦 Số đơn: <strong style={{ color: '#93C5FD' }}>{chartData[hoveredIdx].ordersCount} đơn</strong></span>
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 2. BIỂU ĐỒ 2: PHÂN BỐ KÊNH BÁN VÉ SỰ KIỆN - DONUT VÀNH KHUYÊN
// ══════════════════════════════════════════════════════════════════
export function OrderChannelDonutChart({ data = [] }) {
  const defaultChannels = [
    { channel: 'ONLINE_WEB', label: 'Cổng trực tuyến (Web & App)', count: 18, percentage: 55, color: '#38BDF8' },
    { channel: 'B2B_GROUP', label: 'Vé đoàn B2B (Doanh nghiệp)', count: 8, percentage: 25, color: '#F43F5E' },
    { channel: 'BOX_OFFICE', label: 'Phòng vé Box Office (SVĐ)', count: 4, percentage: 15, color: '#10B981' },
    { channel: 'OTHER', label: 'Đại lý phân phối & Đối tác', count: 2, percentage: 5, color: '#FBBF24' }
  ];

  const channelData = data && data.length > 0 ? data.map((d, i) => ({
    ...d,
    color: d.color || defaultChannels[i % defaultChannels.length].color,
    label: d.label || defaultChannels[i % defaultChannels.length].label,
    percentage: d.percentage || defaultChannels[i % defaultChannels.length].percentage
  })) : defaultChannels;

  // Tính cung tròn cho từng kênh
  const circumference = 238.76;
  let accumulatedLength = 0;
  const segments = channelData.map(c => {
    const strokeLen = (c.percentage / 100) * circumference;
    const currentOffset = accumulatedLength;
    accumulatedLength += strokeLen;
    return {
      ...c,
      strokeLen: Math.max(0.5, strokeLen),
      dashOffset: -currentOffset
    };
  });

  const topChannel = channelData.reduce((prev, curr) => (curr.percentage > prev.percentage ? curr : prev), channelData[0]);

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div>
        <h4 style={{ margin: '0 0 4px', fontSize: '0.94rem', fontWeight: 800, color: '#1E293B' }}>
          Phân bố kênh bán vé sự kiện
        </h4>
        <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginBottom: 14 }}>
          Phân tích các kênh: Cổng Online, Vé Đoàn B2B, Box Office &amp; Đối Tác
        </div>

        {/* DONUT VÀNH KHUYÊN SVG ĐA PHÂN ĐOẠN */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 160, position: 'relative' }}>
          <svg width="150" height="150" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
            {/* Vòng nền mờ */}
            <circle cx="50" cy="50" r="38" fill="none" stroke="#F1F5F9" strokeWidth="18" />
            
            {/* Các phân đoạn kênh */}
            {segments.map((seg, idx) => (
              <circle
                key={idx}
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke={seg.color}
                strokeWidth="18"
                strokeDasharray={`${seg.strokeLen} ${circumference - seg.strokeLen}`}
                strokeDashoffset={seg.dashOffset}
                style={{ transition: 'stroke-dasharray 0.5s ease' }}
              />
            ))}
          </svg>

          {/* CHỮ TRUNG TÂM VÀNH KHUYÊN */}
          <div style={{ position: 'absolute', textAlign: 'center', pointerEvents: 'none' }}>
            <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', lineHeight: 1.1 }}>
              {topChannel?.percentage || 55}%
            </div>
            <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#64748B', maxWidth: 85, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {topChannel?.label?.split(' ')[0] || 'Online Web'}
            </div>
          </div>
        </div>
      </div>

      {/* LEGEND DƯỚI ĐÁY */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', borderTop: '1px solid #F1F5F9', paddingTop: 10, marginTop: 6, fontSize: '0.72rem' }}>
        {channelData.map((c, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 4, background: c.color, borderRadius: 2 }} />
            <span style={{ color: '#64748B', fontWeight: 600 }}>{c.label}: <strong style={{ color: '#0F172A' }}>{c.percentage}%</strong></span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 3. BIỂU ĐỒ 3: TOP HẠNG VÉ & PHÂN KHU THEO DOANH THU (10 CỘT DỌC NHIỀU MÀU)
// ══════════════════════════════════════════════════════════════════
export function TopItemsRevenueBarChart({ data = [], isMasked = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const defaultItems = [
    { name: 'Khu vực Trung Tâm', revenue: 93500000, color: '#F97316' },
    { name: 'VVIP - Backstage Pass', revenue: 16800000, color: '#EAB308' },
    { name: 'SMTOWN Ultimate VIP', revenue: 15400000, color: '#84CC16' },
    { name: 'SVIP - Front Stage', revenue: 12800000, color: '#22C55E' },
    { name: 'SVIP Stage Standing', revenue: 12800000, color: '#14B8A6' },
    { name: 'Diamond Mask Singer', revenue: 12600000, color: '#0EA5E9' },
    { name: 'Vé Kim Cương Kosmik', revenue: 10800000, color: '#6366F1' },
    { name: 'VVIP Fan Benefits', revenue: 10200000, color: '#A855F7' },
    { name: 'PGA 2-Day Pass', revenue: 8800000, color: '#EC4899' },
    { name: 'VIP - Golden Ring', revenue: 8400000, color: '#F43F5E' }
  ];

  const items = data.length > 0 ? data : defaultItems;
  const maxVal = Math.max(...items.map(i => i.revenue), 1400000);

  const svgWidth = 620;
  const svgHeight = 220;
  const paddingLeft = 55;
  const paddingRight = 20;
  const paddingTop = 15;
  const paddingBottom = 65;

  const innerWidth = svgWidth - paddingLeft - paddingRight;
  const innerHeight = svgHeight - paddingTop - paddingBottom;
  const barWidth = Math.min(32, (innerWidth / items.length) * 0.72);
  const gap = innerWidth / items.length;

  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1.0];

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 800, color: '#1E293B' }}>
          Top hạng vé &amp; phân khu theo doanh thu
        </h4>
        <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
          Doanh thu lũy kế từng phân khu khán đài &amp; gói vé sự kiện
        </span>
      </div>

      <div style={{ width: '100%', overflowX: 'auto', position: 'relative' }}>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', height: 'auto', minWidth: 500, display: 'block' }}>
          {/* LƯỚI NGANG VÀ TRỤC TUNG */}
          {yTicks.map((ratio, idx) => {
            const yPos = paddingTop + innerHeight - ratio * innerHeight;
            const val = Math.round(ratio * maxVal);

            return (
              <g key={idx}>
                <line x1={paddingLeft} y1={yPos} x2={svgWidth - paddingRight} y2={yPos} stroke="#F1F5F9" strokeWidth="1" />
                <text x={paddingLeft - 8} y={yPos + 3} textAnchor="end" fontSize="9" fill="#94A3B8" fontWeight="600">
                  {formatShortVND(val)}
                </text>
              </g>
            );
          })}

          {/* CÁC CỘT 10 MÀU */}
          {items.map((item, idx) => {
            const cx = paddingLeft + idx * gap + gap / 2;
            const bHeight = Math.max(8, ((isMasked ? 0 : item.revenue) / maxVal) * innerHeight);
            const bY = paddingTop + innerHeight - bHeight;

            return (
              <g key={idx}>
                <rect
                  x={cx - barWidth / 2}
                  y={bY}
                  width={barWidth}
                  height={bHeight}
                  fill={item.color || '#3B82F6'}
                  rx="3"
                  style={{ cursor: 'pointer', transition: 'opacity 0.2s ease, transform 0.2s ease' }}
                  opacity={hoveredIdx === idx ? 1 : 0.88}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />

                {/* NHÃN CHÂN CỘT NGHIÊNG 45 ĐỘ */}
                <text
                  x={cx}
                  y={paddingTop + innerHeight + 12}
                  transform={`rotate(40, ${cx}, ${paddingTop + innerHeight + 12})`}
                  textAnchor="start"
                  fontSize="8"
                  fill="#475569"
                  fontWeight={hoveredIdx === idx ? '800' : '600'}
                >
                  {item.name.length > 14 ? item.name.slice(0, 13) + '..' : item.name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* TOOLTIP ON HOVER */}
        {hoveredIdx !== null && items[hoveredIdx] && (
          <div style={{
            position: 'absolute',
            top: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#0F172A',
            color: '#FFF',
            padding: '5px 12px',
            borderRadius: 6,
            fontSize: '0.74rem',
            fontWeight: 700,
            boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
            pointerEvents: 'none'
          }}>
            🏷️ {items[hoveredIdx].name}: <strong style={{ color: items[hoveredIdx].color || '#38BDF8' }}>{formatVND(items[hoveredIdx].revenue)}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 4. BIỂU ĐỒ 4: TOP KHÁCH HÀNG & ĐỐI TÁC ĐẶT VÉ (THANH NGANG ĐA MÀU)
// ══════════════════════════════════════════════════════════════════
export function TopCustomersHorizontalChart({ data = [], isMasked = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const defaultCustomers = [
    { customerName: 'Đối Tác Doanh Nghiệp (Viettel)', spentAmount: 4500000000, color: '#A855F7' },
    { customerName: 'Trần Nhật Hào (VIP Booker)', spentAmount: 50400000, color: '#F43F5E' },
    { customerName: 'Lê Thị Minh Anh (Fan Club)', spentAmount: 43100000, color: '#EAB308' },
    { customerName: 'Nguyễn Vĩnh Bảo', spentAmount: 5800000, color: '#22C55E' },
    { customerName: 'Lê Hoàng Nam', spentAmount: 4700000, color: '#0EA5E9' }
  ];

  const customers = data.length > 0 ? data : defaultCustomers;
  const maxVal = Math.max(...customers.map(c => Number(c.spentAmount) || 0), 1000000);

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div>
        <h4 style={{ margin: '0 0 12px', fontSize: '0.94rem', fontWeight: 800, color: '#1E293B' }}>
          Top khách hàng &amp; đối tác
        </h4>

        {/* 5 BARS NGANG */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11, margin: '8px 0 14px' }}>
          {customers.map((c, idx) => {
            const pct = Math.max(8, Math.min(100, Math.round(((isMasked ? 0 : Number(c.spentAmount) || 0) / maxVal) * 100)));

            return (
              <div 
                key={idx} 
                style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {/* TÊN KHÁCH HÀNG BÊN TRÁI */}
                <div style={{ width: 125, minWidth: 110, textAlign: 'right', fontSize: '0.74rem', color: '#475569', fontWeight: hoveredIdx === idx ? '800' : '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {c.customerName}
                </div>

                {/* THANH NGANG MÀU SẮC */}
                <div style={{ flex: 1, height: 16, background: '#F8FAFC', borderRadius: 8, overflow: 'hidden', border: '1px solid #F1F5F9' }}>
                  <div style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: c.color || '#A855F7',
                    borderRadius: 8,
                    transition: 'width 0.6s ease'
                  }} />
                </div>

                {/* GIÁ TRỊ DOANH THU */}
                <div style={{ width: 68, fontSize: '0.74rem', fontWeight: 700, color: '#0F172A', textAlign: 'right' }}>
                  {formatShortVND(c.spentAmount)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TRỤC HOÀNH DƯỚI ĐÁY TỰ ĐỘNG SCALE THEO MAX THỰC TẾ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #F1F5F9', paddingTop: 8, fontSize: '0.68rem', color: '#94A3B8', fontWeight: 600 }}>
        <span>0đ</span>
        <span>{formatShortVND(maxVal * 0.25)}</span>
        <span>{formatShortVND(maxVal * 0.5)}</span>
        <span>{formatShortVND(maxVal * 0.75)}</span>
        <span>{formatShortVND(maxVal)}</span>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 5. BIỂU ĐỒ 5: KHUNG GIỜ MỞ BÁN VÉ CAO ĐIỂM (COMBO CỘT + ĐƯỜNG)
// ══════════════════════════════════════════════════════════════════
export function PeakHoursComboChart({ data = [], isMasked = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const defaultHours = [
    { hour: '08:00', ordersCount: 1.0, revenue: 500000 },
    { hour: '10:00', ordersCount: 3.0, revenue: 2100000 },
    { hour: '12:00', ordersCount: 1.0, revenue: 700000 },
    { hour: '14:00', ordersCount: 1.0, revenue: 1700000 },
    { hour: '16:00', ordersCount: 4.0, revenue: 2800000 },
    { hour: '18:00', ordersCount: 3.0, revenue: 1600000 },
    { hour: '20:00', ordersCount: 3.0, revenue: 1800000 },
    { hour: '22:00', ordersCount: 1.0, revenue: 650000 },
    { hour: '00:00', ordersCount: 3.0, revenue: 600000 },
    { hour: '02:00', ordersCount: 1.0, revenue: 300000 }
  ];

  const chartData = data.length > 0 ? data : defaultHours;
  const maxRev = Math.max(...chartData.map(d => d.revenue), 3100000);
  const maxOrders = Math.max(...chartData.map(d => d.ordersCount), 4.0);

  const svgWidth = 520;
  const svgHeight = 200;
  const paddingLeft = 45;
  const paddingRight = 45;
  const paddingTop = 20;
  const paddingBottom = 40;

  const innerWidth = svgWidth - paddingLeft - paddingRight;
  const innerHeight = svgHeight - paddingTop - paddingBottom;
  const count = chartData.length;
  const stepX = innerWidth / Math.max(count - 1, 1);

  // Điểm đường cong đỏ
  const points = chartData.map((d, i) => {
    const x = paddingLeft + i * stepX;
    const yVal = isMasked ? 0 : d.revenue;
    const y = paddingTop + innerHeight - (yVal / maxRev) * innerHeight;
    return { x, y, d };
  });

  let linePath = '';
  if (points.length > 0) {
    linePath = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cp1x = p0.x + (p1.x - p0.x) / 2;
      const cp1y = p0.y;
      const cp2x = p0.x + (p1.x - p0.x) / 2;
      const cp2y = p1.y;
      linePath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`;
    }
  }

  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 800, color: '#1E293B' }}>
            Khung giờ mở bán vé cao điểm
          </h4>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: 2 }}>
            Lượng vé đặt và doanh thu bán vé theo khung giờ
          </div>
        </div>

        {/* LEGEND */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.74rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 12, height: 8, background: '#93C5FD', borderRadius: 2 }} />
            <span style={{ color: '#64748B' }}>Số đơn vé</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 12, height: 8, background: '#F43F5E', borderRadius: 2 }} />
            <span style={{ color: '#64748B' }}>Doanh thu</span>
          </div>
        </div>
      </div>

      {/* SVG CHART */}
      <div style={{ width: '100%', overflowX: 'auto', position: 'relative' }}>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', height: 'auto', minWidth: 440, display: 'block' }}>
          {/* LƯỚI NGANG */}
          {yTicks.map((ratio, idx) => {
            const yPos = paddingTop + innerHeight - ratio * innerHeight;
            const revVal = Math.round(ratio * maxRev);
            const ordVal = (ratio * maxOrders).toFixed(1);

            return (
              <g key={idx}>
                <line x1={paddingLeft} y1={yPos} x2={svgWidth - paddingRight} y2={yPos} stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3 3" />
                <text x={paddingLeft - 6} y={yPos + 3} textAnchor="end" fontSize="8.5" fill="#94A3B8" fontWeight="600">
                  {ordVal}
                </text>
                <text x={svgWidth - paddingRight + 6} y={yPos + 3} textAnchor="start" fontSize="8.5" fill="#94A3B8" fontWeight="600">
                  {formatShortVND(revVal)}
                </text>
              </g>
            );
          })}

          {/* CỘT XANH LAM: SỐ ĐƠN */}
          {chartData.map((d, i) => {
            const barW = Math.min(22, (innerWidth / count) * 0.55);
            const cx = paddingLeft + i * stepX;
            const bHeight = Math.max(6, (d.ordersCount / maxOrders) * innerHeight);
            const bY = paddingTop + innerHeight - bHeight;

            return (
              <rect
                key={`b-${i}`}
                x={cx - barW / 2}
                y={bY}
                width={barW}
                height={bHeight}
                fill="#93C5FD"
                rx="2"
                style={{ cursor: 'pointer', transition: 'opacity 0.2s' }}
                opacity={hoveredIdx === i ? 1 : 0.85}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}

          {/* ĐƯỜNG CONG ĐỎ HỒNG: DOANH THU */}
          {linePath && <path d={linePath} fill="none" stroke="#F43F5E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}

          {/* CÁC ĐIỂM TRÒN */}
          {points.map((p, i) => (
            <circle
              key={`p-${i}`}
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === i ? 4.5 : 2.5}
              fill="#FFFFFF"
              stroke="#F43F5E"
              strokeWidth="2"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          ))}

          {/* NHÃN GIỜ TRỤC X */}
          {chartData.map((d, i) => {
            const x = paddingLeft + i * stepX;
            const y = paddingTop + innerHeight + 16;
            return (
              <text
                key={`hl-${i}`}
                x={x}
                y={y}
                textAnchor="middle"
                fontSize="8"
                fill="#64748B"
                fontWeight={hoveredIdx === i ? '800' : '500'}
              >
                {d.hour}
              </text>
            );
          })}
        </svg>

        {hoveredIdx !== null && chartData[hoveredIdx] && (
          <div style={{
            position: 'absolute',
            top: 6,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#0F172A',
            color: '#FFF',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: '0.72rem',
            fontWeight: 700,
            pointerEvents: 'none'
          }}>
            ⏰ {chartData[hoveredIdx].hour} • Doanh thu: <strong style={{ color: '#FB7185' }}>{formatVND(chartData[hoveredIdx].revenue)}</strong> ({chartData[hoveredIdx].ordersCount} đơn)
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 6. BIỂU ĐỒ 6: DOANH THU THEO THỨ (CỘT ĐỨNG 7 NGÀY NHIỀU MÀU)
// ══════════════════════════════════════════════════════════════════
export function DayOfWeekRevenueChart({ data = [], isMasked = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const defaultDays = [
    { day: 'T2', dayLabel: 'Thứ Hai', revenue: 2100000, color: '#10B981' },
    { day: 'T3', dayLabel: 'Thứ Ba', revenue: 2400000, color: '#3B82F6' },
    { day: 'T4', dayLabel: 'Thứ Tư', revenue: 5000000, color: '#C026D3' },
    { day: 'T5', dayLabel: 'Thứ Năm', revenue: 1800000, color: '#EF4444' },
    { day: 'T6', dayLabel: 'Thứ Sáu', revenue: 4900000, color: '#84CC16' },
    { day: 'T7', dayLabel: 'Thứ Bảy', revenue: 3600000, color: '#F97316' },
    { day: 'CN', dayLabel: 'Chủ Nhật', revenue: 4200000, color: '#06B6D4' }
  ];

  const days = data.length > 0 ? data : defaultDays;
  const maxVal = Math.max(...days.map(d => d.revenue), 5500000);

  const svgWidth = 520;
  const svgHeight = 200;
  const paddingLeft = 55;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 35;

  const innerWidth = svgWidth - paddingLeft - paddingRight;
  const innerHeight = svgHeight - paddingTop - paddingBottom;
  const gap = innerWidth / days.length;
  const barWidth = Math.min(36, gap * 0.65);

  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1.0];

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 800, color: '#1E293B' }}>
            Doanh thu bán vé theo thứ
          </h4>
          <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
            Tổng hợp doanh thu vé bán 7 ngày trong tuần (T2 - CN)
          </div>
        </div>
      </div>

      {/* SVG CHART */}
      <div style={{ width: '100%', overflowX: 'auto', position: 'relative' }}>
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', height: 'auto', minWidth: 440, display: 'block' }}>
          {/* LƯỚI NGANG */}
          {yTicks.map((ratio, idx) => {
            const yPos = paddingTop + innerHeight - ratio * innerHeight;
            const val = Math.round(ratio * maxVal);

            return (
              <g key={idx}>
                <line x1={paddingLeft} y1={yPos} x2={svgWidth - paddingRight} y2={yPos} stroke="#F1F5F9" strokeWidth="1" />
                <text x={paddingLeft - 8} y={yPos + 3} textAnchor="end" fontSize="8.5" fill="#94A3B8" fontWeight="600">
                  {formatShortVND(val)}
                </text>
              </g>
            );
          })}

          {/* 7 CỘT BẢY MÀU */}
          {days.map((d, idx) => {
            const cx = paddingLeft + idx * gap + gap / 2;
            const bHeight = Math.max(8, ((isMasked ? 0 : d.revenue) / maxVal) * innerHeight);
            const bY = paddingTop + innerHeight - bHeight;

            return (
              <g key={idx}>
                <rect
                  x={cx - barWidth / 2}
                  y={bY}
                  width={barWidth}
                  height={bHeight}
                  fill={d.color || '#3B82F6'}
                  rx="3"
                  style={{ cursor: 'pointer', transition: 'opacity 0.2s ease' }}
                  opacity={hoveredIdx === idx ? 1 : 0.88}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />

                {/* NHÃN THỨ T2, T3... */}
                <text
                  x={cx}
                  y={paddingTop + innerHeight + 16}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#475569"
                  fontWeight={hoveredIdx === idx ? '800' : '700'}
                >
                  {d.day}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && days[hoveredIdx] && (
          <div style={{
            position: 'absolute',
            top: 6,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#0F172A',
            color: '#FFF',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: '0.72rem',
            fontWeight: 700,
            pointerEvents: 'none'
          }}>
            🗓️ {days[hoveredIdx].dayLabel || days[hoveredIdx].day}: <strong style={{ color: days[hoveredIdx].color }}>{formatVND(days[hoveredIdx].revenue)}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 7. TOÀN BỘ GRID 6 BIỂU ĐỒ BỐ CỤC CHUẨN Y HỆT ẢNH MẪU CỦA USER
// ══════════════════════════════════════════════════════════════════
export default function ExecutiveAnalyticsChartsGrid({ financials = {} }) {
  const isMasked = financials.isMaskedForSales || false;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
      {/* HÀNG 1: REVENUE VS ORDERS (2/3) + PHÂN BỐ KÊNH ĐƠN HÀNG (1/3) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.75fr) minmax(0, 1fr)', gap: 16 }}>
        <RevenueVsOrdersTrendChart 
          data={financials.dailyRevenueOrdersTrend || []} 
          isMasked={isMasked} 
        />
        <OrderChannelDonutChart 
          data={financials.channelDistribution || []} 
        />
      </div>

      {/* HÀNG 2: TOP MÓN THEO DOANH THU (2/3) + TOP KHÁCH HÀNG (1/3) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.75fr) minmax(0, 1fr)', gap: 16 }}>
        <TopItemsRevenueBarChart 
          data={financials.topItemsByRevenue || []} 
          isMasked={isMasked} 
        />
        <TopCustomersHorizontalChart 
          data={financials.topCustomers || []} 
          isMasked={isMasked} 
        />
      </div>

      {/* HÀNG 3: GIỜ VÀNG BÁN CHẠY (1/2) + DOANH THU THEO THỨ (1/2) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16 }}>
        <PeakHoursComboChart 
          data={financials.peakHoursTrend || []} 
          isMasked={isMasked} 
        />
        <DayOfWeekRevenueChart 
          data={financials.dayOfWeekRevenue || []} 
          isMasked={isMasked} 
        />
      </div>
    </div>
  );
}
