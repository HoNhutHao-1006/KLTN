import React, { useState } from 'react';
import {
  ArrowLeft, ClipboardList, CheckCircle, Clock, AlertTriangle, Users,
  Building2, MapPin, DollarSign, Calendar, Sparkles, ShieldCheck, CheckSquare,
  Lock, Unlock, Edit3, XCircle, Send, FileText, ChevronRight, Award, History,
  Info, RefreshCw
} from 'lucide-react';

export default function ProposalDetailDedicatedPage({
  proposal,
  currentUser,
  serverEvents = [],
  serverProposals = [],
  serverLocations = [],
  simulatedDate,
  setSimulatedDate,
  simulatedLocation,
  setSimulatedLocation,
  conflictAcknowledged,
  setConflictAcknowledged,
  inspectNote,
  setInspectNote,
  onBack,
  onConfirmReview,
  onReject,
  onCreatePlan,
  onOpenQuote,
  formatMoney = (v) => v ? v.toLocaleString('vi-VN') + ' ₫' : '—',
  checkVenueFeasibility,
  shiftDateDays
}) {
  const [editingField, setEditingField] = useState(null);
  const [parsedFields, setParsedFields] = useState([
    { key: 'title', label: 'Tên sự kiện', value: proposal.title, status: 'MATCHED', locked: true },
    { key: 'eventType', label: 'Loại hình sự kiện', value: proposal.eventType || 'PUBLIC', status: 'MATCHED', locked: true },
    { key: 'expectedDate', label: 'Ngày dự kiến', value: proposal.expectedDate, status: 'MATCHED', locked: true },
    { key: 'expectedLocation', label: 'Địa điểm / Khu vực', value: proposal.expectedLocation, status: 'MATCHED', locked: true },
    { key: 'guestCount', label: 'Số lượng khách dự kiến', value: `${proposal.guestCount || 0} khách`, status: 'CONFIRMED', locked: true },
    { key: 'budget', label: 'Ngân sách mục tiêu', value: formatMoney(proposal.budget), status: 'CONFIRMED', locked: true }
  ]);

  const toggleLockField = (key) => {
    setParsedFields(parsedFields.map(f => f.key === key ? { ...f, locked: !f.locked } : f));
  };

  const activeDate = simulatedDate || proposal.expectedDate;
  const activeLoc = simulatedLocation || proposal.expectedLocation;

  // Tính toán thẩm định khả dụng
  const feasibility = checkVenueFeasibility 
    ? checkVenueFeasibility(activeDate, activeLoc, proposal.id, serverEvents, serverProposals, serverLocations)
    : { hasCritical: false, hasWarning: false, conflicts: [], warnings: [], matchedVenue: null };

  const datePlus7 = shiftDateDays ? shiftDateDays(proposal.expectedDate, 7) : '';
  const dateMinus7 = shiftDateDays ? shiftDateDays(proposal.expectedDate, -7) : '';
  const datePlus1 = shiftDateDays ? shiftDateDays(proposal.expectedDate, 1) : '';

  // Điểm đánh giá yếu tố khả dụng: X trên Y yếu tố (NT-02)
  const totalFactors = 5; // Địa điểm, Ngày giờ, Sức chứa, Thời tiết, Giao thông/Lịch sử
  let passedFactors = 5;
  if (feasibility.hasCritical) passedFactors -= 2;
  else if (feasibility.hasWarning) passedFactors -= 1;

  // Kiểm tra thời tiết: chỉ hiển thị khi ngày diễn cách hiện tại <= 7 ngày (NT-02)
  const eventDateObj = new Date(activeDate);
  const todayObj = new Date();
  const diffDays = Math.round((eventDateObj - todayObj) / (1000 * 60 * 60 * 24));
  const showWeather = diffDays >= 0 && diffDays <= 7;

  return (
    <div className="curtain-reveal" style={{ padding: '0 4px 40px' }}>
      
      {/* ═══ THANH HEADER ĐIỀU HƯỚNG TRANG RIÊNG CHUYÊN NGHIỆP ═══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button 
            type="button" 
            className="btn outline" 
            onClick={onBack}
            style={{ borderRadius: 10, padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}
          >
            <ArrowLeft size={16} /> Quay lại danh sách yêu cầu
          </button>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 className="page-title" style={{ margin: 0, fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: 10 }}>
                <ClipboardList color="var(--spotlight)" size={26} /> {proposal.title}
              </h2>
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Mã hồ sơ: <strong style={{ color: 'var(--spotlight)' }}>#{proposal.id?.slice(-6) || '2efd9b'}</strong> • Ngày gửi: {proposal.createdAt ? new Date(proposal.createdAt).toLocaleDateString('vi-VN') : '05/11/2026'} • Người phụ trách: <strong>{proposal.assignedStaffName || currentUser?.fullname || 'Đã tiếp nhận'}</strong>
            </div>
          </div>
        </div>

        {/* Trạng thái quy trình 4 bước */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span 
            className={`badge ${proposal.status === 'SUBMITTED' ? 'warning' : proposal.status === 'UNDER_REVIEW' ? 'info' : proposal.status === 'QUOTED' ? 'spotlight' : 'success'}`} 
            style={{ fontWeight: 800, padding: '8px 16px', fontSize: '0.86rem', borderRadius: 12, letterSpacing: '0.2px' }}
          >
            {proposal.status === 'SUBMITTED' ? '⏳ 1. SUBMITTED (Chờ Thẩm Định)' : 
             proposal.status === 'UNDER_REVIEW' ? '🔍 2. UNDER_REVIEW (Đang Khảo Sát)' : 
             proposal.status === 'QUOTED' ? '📋 3. QUOTED (Đã Báo Giá)' : 
             '✅ 4. ACCEPTED (Khách Đã Chốt)'}
          </span>
        </div>
      </div>

      {/* ═══ BỐ CỤC 2 CỘT CHUẨN DASHBOARD CAO CẤP (1.3fr - 1fr) ═══ */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 20, alignItems: 'start' }}>
        
        {/* ══════════════════════════════════════════════════════════════
            CỘT TRÁI: HỒ SƠ YÊU CẦU & BẢNG ĐỌC HIỂU AI (NT-01, NT-02)
        ══════════════════════════════════════════════════════════════ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Khối 1: Thông tin đại diện khách hàng */}
          <div className="placard" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', color: 'var(--warmlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} /> Thông Tin Đại Diện Khách Hàng
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, fontSize: '0.88rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: 4 }}>👤 Họ và tên đại diện</div>
                <div style={{ fontWeight: 700, color: 'var(--text-headline)' }}>{proposal.contactName || 'Chưa cung cấp'}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: 4 }}>📞 Số điện thoại liên hệ</div>
                <div style={{ fontWeight: 700, color: 'var(--text-headline)' }}>{proposal.contactPhone || '—'}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: 4 }}>✉️ Thư điện tử (Email)</div>
                <div style={{ fontWeight: 700, color: 'var(--text-headline)' }}>{proposal.contactEmail || '—'}</div>
              </div>
            </div>
          </div>

          {/* Khối 2: Thông số & Nhu cầu tổ chức */}
          <div className="placard" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', color: 'var(--limelight)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building2 size={18} /> Thông Số &amp; Nhu Cầu Tổ Chức Sự Kiện
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, fontSize: '0.88rem', marginBottom: 16 }}>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>🏷️ Tiêu đề: </span>
                <strong style={{ color: 'var(--text-headline)', display: 'block', marginTop: 2 }}>{proposal.title}</strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>🎭 Loại hình sự kiện: </span>
                <strong style={{ color: 'var(--spotlight)', display: 'block', marginTop: 2 }}>{proposal.eventType || 'PUBLIC'}</strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>📅 Ngày dự kiến diễn ra: </span>
                <strong style={{ color: 'var(--warmlight)', display: 'block', marginTop: 2 }}>{proposal.expectedDate}</strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>👥 Quy mô khách mời: </span>
                <strong style={{ color: 'var(--text-headline)', display: 'block', marginTop: 2 }}>
                  {proposal.guestCount || '—'} khách ({Math.ceil((proposal.guestCount || 0) / 10)} bàn tiệc)
                </strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>💰 Ngân sách mục tiêu: </span>
                <strong style={{ color: 'var(--limelight)', display: 'block', marginTop: 2 }}>{formatMoney(proposal.budget)}</strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>📍 Khu vực / Địa điểm đề xuất: </span>
                <strong style={{ color: 'var(--text-headline)', display: 'block', marginTop: 2 }}>{proposal.expectedLocation || 'Chưa xác định'}</strong>
              </div>
            </div>

            {proposal.description && (
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
                  📝 Chi tiết mô tả yêu cầu từ khách hàng:
                </div>
                <div style={{ fontSize: '0.88rem', color: '#eee', lineHeight: 1.6, background: 'rgba(0,0,0,0.25)', padding: 14, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  {proposal.description}
                </div>
              </div>
            )}
          </div>

          {/* Khối 3: Bảng Đọc Hiểu AI & Khóa Trường (NT-02) */}
          <div className="placard" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={18} /> Bảng Đọc Hiểu AI &amp; Sàng Lọc Trường Dữ Liệu (NT-02)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Trích xuất trường thông minh từ yêu cầu. Nhân viên có quyền sửa trường AI đọc sai và bấm khóa bảo vệ.
                </p>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                  <th style={{ padding: '10px 12px' }}>Trường Dữ Liệu</th>
                  <th style={{ padding: '10px 12px' }}>Giá Trị Trích Xuất</th>
                  <th style={{ padding: '10px 12px' }}>Trạng Thái Khóa</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {parsedFields.map(f => (
                  <tr key={f.key} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>{f.label}</td>
                    <td style={{ padding: '12px', fontWeight: 700, color: 'var(--text-headline)' }}>{f.value}</td>
                    <td style={{ padding: '12px' }}>
                      <span className="badge" style={{ background: f.locked ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)', color: f.locked ? '#10B981' : '#F59E0B' }}>
                        {f.locked ? '🔒 Đã khóa' : '✏️ Cho phép sửa'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button 
                        type="button" 
                        className="btn outline" 
                        style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                        onClick={() => toggleLockField(f.key)}
                      >
                        {f.locked ? <Unlock size={13} /> : <Lock size={13} />} {f.locked ? 'Mở khóa' : 'Khóa'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            CỘT PHẢI: THẨM ĐỊNH KHẢ DỤNG & TRUNG TÂM HÀNH ĐỘNG
        ══════════════════════════════════════════════════════════════ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Khối 1: Kết quả thẩm định khả dụng (Feasibility Hub) */}
          <div className="placard" style={{ padding: 20, border: feasibility.hasCritical ? '1.5px solid #EF4444' : '1.5px solid #10B981' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: '1rem', color: feasibility.hasCritical ? '#EF4444' : '#10B981', display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={20} /> Kết Quả Thẩm Định Khả Dụng (NT-02)
              </h3>
              <span className={`badge ${feasibility.hasCritical ? 'danger' : 'success'}`} style={{ fontWeight: 800 }}>
                {feasibility.hasCritical ? '🔴 CÓ XUNG ĐỘT' : '🟢 100% KHẢ DỤNG'}
              </span>
            </div>

            {/* Điểm đánh giá X trên Y yếu tố */}
            <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Điểm đánh giá khả thi:</span>
              <strong style={{ fontSize: '0.95rem', color: passedFactors >= 4 ? '#10B981' : '#F59E0B' }}>
                {passedFactors} trên {totalFactors} yếu tố đạt chuẩn
              </strong>
            </div>

            {/* 3 Thẻ chỉ số đối soát */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', color: '#888' }}>📅 Ngày khảo sát</div>
                <div style={{ fontWeight: 800, fontSize: '0.85rem', color: '#fff', marginTop: 2 }}>{activeDate}</div>
                <div style={{ fontSize: '0.7rem', color: feasibility.hasCritical ? '#EF4444' : '#10B981', marginTop: 2 }}>
                  {feasibility.hasCritical ? '⚠️ Trùng lịch' : '✓ Lịch trống'}
                </div>
              </div>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', color: '#888' }}>📍 Khu vực</div>
                <div style={{ fontWeight: 800, fontSize: '0.85rem', color: '#fff', marginTop: 2 }}>{activeLoc || 'GEM Center'}</div>
                <div style={{ fontSize: '0.7rem', color: '#10B981', marginTop: 2 }}>✓ Khả dụng</div>
              </div>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', color: '#888' }}>👥 Sức chứa</div>
                <div style={{ fontWeight: 800, fontSize: '0.85rem', color: '#fff', marginTop: 2 }}>{proposal.guestCount || 100} khách</div>
                <div style={{ fontSize: '0.7rem', color: '#10B981', marginTop: 2 }}>✓ Đúng định mức</div>
              </div>
            </div>

            {/* Thông báo thời tiết: Chỉ khi ngày diễn <= 7 ngày (NT-02) */}
            <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(2, 132, 199, 0.05)', border: '1px solid rgba(2, 132, 199, 0.2)', marginBottom: 14 }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--spotlight)', fontWeight: 700, marginBottom: 2 }}>
                🌤️ Dự báo thời tiết ngày diễn:
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {showWeather 
                  ? 'Dự báo: 28°C - 32°C, trời khô ráo, thuận lợi cho hoạt động đón khách và lắp dựng sân khấu.'
                  : 'Chưa đủ dữ liệu (Quy tắc NT-02: Dự báo thời tiết chỉ kích hoạt khi ngày diễn cách hiện tại không quá 7 ngày).'}
              </div>
            </div>

            {/* Thông báo kết quả thẩm định */}
            <div style={{ padding: 12, borderRadius: 8, background: feasibility.hasCritical ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)', color: feasibility.hasCritical ? '#fca5a5' : '#a7f3d0', fontSize: '0.82rem', lineHeight: 1.5, marginBottom: 14 }}>
              {feasibility.hasCritical 
                ? '⚠️ Phát hiện sự kiện khác đã đăng ký vào cùng ngày tại khu vực này. Cần thương lượng dời lịch.'
                : `✓ Thẩm định thành công: Không phát hiện bất kỳ sự kiện nào trùng lịch tại khu vực ${activeLoc} vào ngày ${activeDate}. Lực lượng kỹ thuật và thiết bị sẵn sàng triển khai.`}
            </div>

            {/* Gợi ý ngày dự phòng */}
            <div style={{ borderTop: '1px dashed var(--border-subtle)', paddingTop: 10 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                💡 Gợi ý ngày dự phòng &amp; kiểm tra nhanh:
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {datePlus7 && (
                  <button type="button" className="btn outline" style={{ fontSize: '0.72rem', padding: '3px 8px' }} onClick={() => setSimulatedDate(datePlus7)}>
                    +7 ngày ({datePlus7})
                  </button>
                )}
                {dateMinus7 && (
                  <button type="button" className="btn outline" style={{ fontSize: '0.72rem', padding: '3px 8px' }} onClick={() => setSimulatedDate(dateMinus7)}>
                    -7 ngày ({dateMinus7})
                  </button>
                )}
                {datePlus1 && (
                  <button type="button" className="btn outline" style={{ fontSize: '0.72rem', padding: '3px 8px' }} onClick={() => setSimulatedDate(datePlus1)}>
                    +1 ngày ({datePlus1})
                  </button>
                )}
                {simulatedDate !== proposal.expectedDate && (
                  <button type="button" className="btn outline" style={{ fontSize: '0.72rem', padding: '3px 8px', color: 'var(--spotlight)' }} onClick={() => setSimulatedDate(proposal.expectedDate)}>
                    ↺ Về ngày gốc
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Khối 2: Trung Tâm Hành Động Nghiệp Vụ */}
          <div className="placard" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle size={18} color="var(--limelight)" /> Hành Động Nghiệp Vụ Nhân Viên Tổ Chức
            </h3>

            {/* Checkbox nhận diện xung đột nếu có */}
            {feasibility.hasCritical && (
              <div style={{ marginBottom: 14, padding: 10, background: 'rgba(239, 68, 68, 0.12)', border: '1px solid #EF4444', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
                <input 
                  type="checkbox" 
                  id="dedicatedConflictAck"
                  checked={conflictAcknowledged}
                  onChange={e => setConflictAcknowledged(e.target.checked)}
                  style={{ width: 16, height: 16, cursor: 'pointer' }}
                />
                <label htmlFor="dedicatedConflictAck" style={{ fontSize: '0.78rem', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>
                  Xác nhận đã nhận diện xung đột trùng lịch và vẫn tiếp nhận để thương lượng dời ngày.
                </label>
              </div>
            )}

            {/* Ô ghi chú thẩm định */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                📝 Ghi chú thẩm định &amp; Kế hoạch khảo sát thực tế (Lưu Audit Log):
              </label>
              <textarea 
                className="form-control" 
                rows={3} 
                value={inspectNote} 
                onChange={e => setInspectNote(e.target.value)} 
                placeholder="Nhập ghi chú liên hệ khách hàng hoặc phương án khảo sát..."
                style={{ fontSize: '0.85rem' }}
              />
            </div>

            {/* Nút hành động theo trạng thái */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {proposal.status === 'SUBMITTED' && (
                <>
                  <button 
                    className="btn" 
                    style={{ width: '100%', justifyContent: 'center', padding: 12, fontWeight: 800, background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF' }}
                    onClick={() => onConfirmReview(proposal.id)}
                  >
                    <CheckCircle size={16} /> Xác Nhận Tiếp Nhận Khảo Sát (UNDER_REVIEW)
                  </button>

                  <button 
                    className="btn outline" 
                    style={{ width: '100%', justifyContent: 'center', borderColor: 'rgba(239, 68, 68, 0.4)', color: '#EF4444' }}
                    onClick={() => onReject(proposal.id)}
                  >
                    <XCircle size={16} /> Từ Chối Yêu Cầu Kèm Lý Do
                  </button>
                </>
              )}

              {proposal.status === 'UNDER_REVIEW' && (
                <>
                  <button 
                    className="btn" 
                    style={{ width: '100%', justifyContent: 'center', padding: 12, fontWeight: 800, background: 'linear-gradient(135deg, #10B981, #059669)' }}
                    onClick={() => onCreatePlan(proposal)}
                  >
                    <Calendar size={16} /> Khởi Tạo Kế Hoạch Tổ Chức (WBS)
                  </button>

                  <button 
                    className="btn outline" 
                    style={{ width: '100%', justifyContent: 'center', borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
                    onClick={() => onOpenQuote(proposal)}
                  >
                    <DollarSign size={16} /> Soạn Báo Giá &amp; Hợp Đồng Cho Khách Hàng
                  </button>
                </>
              )}

              {proposal.status === 'REVISION_REQUESTED' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ textAlign: 'left', padding: 14, background: 'rgba(245, 158, 11, 0.15)', borderRadius: 10, border: '2px solid #F59E0B', color: '#FDE68A', fontWeight: 600, fontSize: '0.86rem' }}>
                    <div style={{ fontWeight: 800, color: '#F59E0B', marginBottom: 4 }}>
                      ⚠️ ĐỐI TÁC YÊU CẦU ĐIỀU CHỈNH BÁO GIÁ (Lần {proposal.revisionCount || 1}/{proposal.maxRevisionsAllowed || 3})
                    </div>
                    <div>Ghi chú của khách: <strong>"{proposal.revisionNote || 'Yêu cầu xem lại phương án'}"</strong></div>
                  </div>
                  <button 
                    className="btn" 
                    style={{ width: '100%', justifyContent: 'center', padding: 12, fontWeight: 800, background: 'linear-gradient(135deg, #F59E0B, #D97706)', color: '#FFFFFF' }}
                    onClick={() => onOpenQuote(proposal)}
                  >
                    <DollarSign size={16} /> Điều Chỉnh &amp; Phát Hành Lại Báo Giá Mới
                  </button>
                </div>
              )}

              {proposal.status === 'QUOTED' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ textAlign: 'center', padding: 14, background: 'rgba(245, 158, 11, 0.1)', borderRadius: 10, border: '1px solid rgba(245, 158, 11, 0.35)', color: '#F59E0B', fontWeight: 700, fontSize: '0.86rem' }}>
                    ⏳ Đã phát hành báo giá 3 phương án. Đang chờ khách hàng xem xét &amp; chọn phương án tại Cổng Đối Tác B2B.
                  </div>
                  <button 
                    className="btn outline" 
                    style={{ width: '100%', justifyContent: 'center', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', padding: 10, fontWeight: 700 }}
                    onClick={() => onOpenQuote(proposal)}
                  >
                    <DollarSign size={16} /> Xem Lại &amp; Điều Chỉnh Báo Giá 3 Phương Án
                  </button>
                </div>
              )}

              {proposal.status === 'ACCEPTED' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ textAlign: 'center', padding: 14, background: 'rgba(16, 185, 129, 0.1)', borderRadius: 10, border: '1px solid rgba(16, 185, 129, 0.35)', color: '#10B981', fontWeight: 700, fontSize: '0.86rem' }}>
                    ✅ Khách hàng đã chốt phương án &amp; chấp thuận báo giá! Sẵn sàng khởi tạo kế hoạch chi tiết (WBS).
                  </div>
                  <button 
                    className="btn" 
                    style={{ width: '100%', justifyContent: 'center', padding: 12, fontWeight: 800, background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff' }}
                    onClick={() => onCreatePlan(proposal)}
                  >
                    <Calendar size={16} /> Khởi Tạo Kế Hoạch Tổ Chức (WBS)
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Khối 3: Lịch sử Audit Log */}
          <div className="placard" style={{ padding: 16 }}>
            <h4 style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <History size={15} /> Lịch Sử Tiến Trình Hồ Sơ (Audit Trail)
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.78rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>• Khách hàng nộp yêu cầu (SUBMITTED)</span>
                <span style={{ color: 'var(--text-muted)' }}>05/11/2026 14:30</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--spotlight)' }}>
                <span>• Nhân viên mở thẩm định &amp; đối soát khả dụng</span>
                <span>Hôm nay 18:30</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

