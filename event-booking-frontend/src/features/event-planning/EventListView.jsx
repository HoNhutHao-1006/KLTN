import React, { useState, useMemo } from 'react';
import { 
  Calendar, MapPin, User, CheckCircle, Clock, AlertTriangle, 
  Search, Filter, Plus, ArrowRight, Table, Grid, List, Lock, Sparkles,
  Ticket, DollarSign, Activity, Eye, ShieldAlert, RefreshCw
} from 'lucide-react';

export default function EventListView({
  events = [],
  currentUser,
  loading = false,
  onRefresh,
  onCreateEvent,
  onOpenWorkspace,
  onExecuteAction
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyMyTasks, setOnlyMyTasks] = useState(false);
  const [displayMode, setDisplayMode] = useState('GRID'); // 'GRID', 'TABLE', 'CALENDAR'

  // Trạng thái vòng đời & màu sắc
  const LIFECYCLE_CONFIG = {
    DRAFT: { label: 'Nháp', bg: 'rgba(156,163,175,0.15)', color: '#9CA3AF', icon: '📝' },
    FEASIBILITY_PENDING: { label: 'Chờ AI khả thi', bg: 'rgba(2, 132, 199, 0.15)', color: 'var(--daylight)', icon: '🎯' },
    APPROVAL_PENDING: { label: 'Chờ duyệt', bg: 'rgba(245,158,11,0.15)', color: '#F59E0B', icon: '⏳' },
    APPROVED: { label: 'Đã duyệt', bg: 'rgba(16,185,129,0.15)', color: '#10B981', icon: '✅' },
    LOCKED: { label: 'Đã chốt (Khóa)', bg: 'rgba(59,130,246,0.15)', color: '#3B82F6', icon: '🔒' },
    TICKETING: { label: 'Đang bán', bg: 'rgba(236,72,153,0.15)', color: '#EC4899', icon: '🎫' },
    UPCOMING: { label: 'Sắp diễn', bg: 'rgba(249,115,22,0.15)', color: '#F97316', icon: '⚡' },
    LIVE: { label: 'Đang diễn', bg: 'rgba(239,68,68,0.2)', color: '#EF4444', icon: '🔴' },
    COMPLETED: { label: 'Đã kết thúc', bg: 'rgba(107,114,128,0.2)', color: '#9CA3AF', icon: '🏁' },
    SETTLEMENT: { label: 'Quyết toán', bg: 'rgba(139,92,246,0.15)', color: '#8B5CF6', icon: '💰' },
    CLOSED: { label: 'Đã đóng', bg: 'rgba(75,85,99,0.2)', color: '#6B7280', icon: '📁' },
    CANCELLED: { label: 'Đã hủy', bg: 'rgba(239,68,68,0.15)', color: '#EF4444', icon: '✖️' },
    POSTPONED: { label: 'Tạm hoãn', bg: 'rgba(234,179,8,0.15)', color: '#EAB308', icon: '⏸️' },
    // Legacy mapping
    Pending: { label: 'Chờ duyệt', bg: 'rgba(245,158,11,0.15)', color: '#F59E0B', icon: '⏳' },
    Approved: { label: 'Đã duyệt', bg: 'rgba(16,185,129,0.15)', color: '#10B981', icon: '✅' },
    Locked: { label: 'Đã chốt (Khóa)', bg: 'rgba(59,130,246,0.15)', color: '#3B82F6', icon: '🔒' }
  };

  const getStatusBadge = (status) => {
    const config = LIFECYCLE_CONFIG[status] || { label: status || 'Nháp', bg: 'rgba(156,163,175,0.15)', color: '#9CA3AF', icon: '📌' };
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '4px 10px',
        borderRadius: 8,
        background: config.bg,
        color: config.color,
        fontWeight: 700,
        fontSize: '0.78rem',
        border: `1px solid ${config.color}33`
      }}>
        <span>{config.icon}</span> {config.label}
      </span>
    );
  };

  // Nút hành động đơn nhất phụ thuộc trạng thái
  const getDynamicAction = (event) => {
    const status = event.lifecycleStatus || event.status || 'DRAFT';
    switch (status) {
      case 'DRAFT':
        return { label: '🚀 Gửi Quản Lý Duyệt', color: '#F59E0B', bg: 'rgba(245,158,11,0.15)', action: 'SUBMIT_APPROVAL' };
      case 'RevisionRequested':
        return { label: '🔄 Gửi Lại Quản Lý Duyệt', color: '#F59E0B', bg: 'rgba(245,158,11,0.2)', action: 'SUBMIT_APPROVAL' };
      case 'FEASIBILITY_PENDING':
      case 'APPROVAL_PENDING':
      case 'Pending':
        return { label: '⏳ Đang Chờ Quản Lý Duyệt', color: '#9CA3AF', bg: 'rgba(156,163,175,0.1)', action: 'VIEW_STATUS', disabled: true };
      case 'APPROVED':
      case 'Approved':
        return { label: '👥 Xem / Phân Công Nhân Sự', color: '#10B981', bg: 'rgba(16,185,129,0.2)', action: 'VIEW' };
      case 'LOCKED':
      case 'Locked':
        return { label: '🔒 Đã Khóa (Sẵn Sàng Triển Khai)', color: '#3B82F6', bg: 'rgba(59,130,246,0.2)', action: 'VIEW' };
      case 'TICKETING':
        return { label: '📋 Chạy Checklist D-1', color: '#F97316', bg: 'rgba(249,115,22,0.2)', action: 'D_MINUS_1' };
      case 'UPCOMING':
        return { label: '⚡ Kích Hoạt Vận Hành', color: '#EF4444', bg: 'rgba(239,68,68,0.2)', action: 'ACTIVATE_LIVE' };
      case 'LIVE':
        return { label: '🔴 Điều Hành Onsite (Rundown)', color: '#EF4444', bg: 'rgba(239,68,68,0.3)', action: 'LIVE_RUNDOWN' };
      case 'COMPLETED':
        return { label: '💰 Bắt Đầu Quyết Toán', color: '#8B5CF6', bg: 'rgba(139,92,246,0.2)', action: 'SETTLEMENT' };
      case 'SETTLEMENT':
        return { label: '📁 Hoàn Tất & Đóng Sự Kiện', color: '#10B981', bg: 'rgba(16,185,129,0.2)', action: 'CLOSE_EVENT' };
      default:
        return { label: '🔍 Xem Chi Tiết', color: 'var(--daylight)', bg: 'rgba(2, 132, 199, 0.1)', action: 'VIEW' };
    }
  };

  // Tính D-day countdown
  const getDDayBadge = (dDayOffset, dateStr) => {
    let offset = dDayOffset;
    if (typeof offset !== 'number' && dateStr) {
      const today = new Date();
      const eventDate = new Date(dateStr);
      offset = Math.round((eventDate - today) / (1000 * 60 * 60 * 24));
    }

    if (offset === undefined || offset === null || isNaN(offset)) return null;

    let text = offset === 0 ? 'D-Day' : offset < 0 ? `D+${Math.abs(offset)}` : `D-${offset}`;
    let bg = 'rgba(2, 132, 199, 0.15)';
    let color = '#00F0FF';

    if (offset < 0) {
      bg = 'rgba(107,114,128,0.2)';
      color = '#9CA3AF';
    } else if (offset === 0) {
      bg = 'rgba(239,68,68,0.25)';
      color = '#FF4444';
    } else if (offset <= 3) {
      bg = 'rgba(239,68,68,0.2)';
      color = '#EF4444';
    } else if (offset <= 14) {
      bg = 'rgba(245,158,11,0.2)';
      color = '#F59E0B';
    }

    return (
      <span style={{
        padding: '3px 8px',
        borderRadius: 6,
        background: bg,
        color: color,
        fontWeight: 800,
        fontSize: '0.82rem',
        letterSpacing: '0.5px',
        border: `1px solid ${color}44`
      }}>
        {text}
      </span>
    );
  };

  // Lọc sự kiện
  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      // Tìm kiếm
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchTitle = (e.title || '').toLowerCase().includes(term);
        const matchCode = (e.eventCode || '').toLowerCase().includes(term);
        const matchLoc = (e.location || '').toLowerCase().includes(term);
        if (!matchTitle && !matchCode && !matchLoc) return false;
      }
      // Trạng thái vòng đời
      if (statusFilter !== 'ALL') {
        const currentStatus = e.lifecycleStatus || e.status || 'DRAFT';
        if (currentStatus !== statusFilter) return false;
      }
      // Bộ lọc Việc của tôi
      if (onlyMyTasks && currentUser) {
        const isMine = e.projectLeadId === currentUser.id ||
                       e.organizerId === currentUser.id ||
                       e.salesOwner === currentUser.id;
        if (!isMine) return false;
      }
      return true;
    });
  }, [events, searchTerm, statusFilter, onlyMyTasks, currentUser]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── HEADER TẦNG 1 ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 className="page-title" style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>
              📅 Kế Hoạch Sự Kiện
            </h2>
            <span style={{ fontSize: '0.75rem', padding: '3px 8px', borderRadius: 6, background: 'rgba(2, 132, 199, 0.1)', color: 'var(--daylight)', fontWeight: 700 }}>
              TẦNG 1: QUẢN TRỊ DANH MỤC
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '6px 0 0' }}>
            Tổng quan vòng đời sự kiện, chỉ số sẵn sàng D-day và điều hướng nhanh vào không gian làm việc chuyên sâu.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button className="btn outline" onClick={onRefresh} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={15} /> Làm mới
          </button>
          <button className="btn" onClick={onCreateEvent} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--spotlight)', color: '#FFFFFF', fontWeight: 800 }}>
            <Plus size={16} /> Tạo Sự Kiện Mới
          </button>
        </div>
      </div>

      {/* ── THANH CÔNG CỤ TÌM KIẾM, LỌC & CHẾ ĐỘ HIỂN THỊ ── */}
      <div className="panel" style={{ padding: 14, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, flex: 1, minWidth: 280, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text"
              placeholder="Tìm theo tên sự kiện, mã sự kiện, địa điểm..."
              className="form-control"
              style={{ paddingLeft: 36, height: 38, fontSize: '0.85rem', width: '100%' }}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <select 
            className="form-control" 
            style={{ width: 180, height: 38, fontSize: '0.85rem' }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="ALL">-- Tất cả trạng thái --</option>
            <option value="DRAFT">📝 Nháp</option>
            <option value="FEASIBILITY_PENDING">🎯 Chờ AI khả thi</option>
            <option value="APPROVAL_PENDING">⏳ Chờ duyệt</option>
            <option value="APPROVED">✅ Đã duyệt</option>
            <option value="LOCKED">🔒 Đã chốt (Khóa)</option>
            <option value="TICKETING">🎫 Đang bán</option>
            <option value="UPCOMING">⚡ Sắp diễn</option>
            <option value="LIVE">🔴 Đang diễn</option>
            <option value="COMPLETED">🏁 Đã kết thúc</option>
            <option value="SETTLEMENT">💰 Quyết toán</option>
            <option value="CLOSED">📁 Đã đóng</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          {/* Bộ lọc Việc của tôi */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: '0.85rem', color: onlyMyTasks ? 'var(--daylight)' : 'var(--text-secondary)', fontWeight: onlyMyTasks ? 800 : 500, userSelect: 'none' }}>
            <input 
              type="checkbox" 
              checked={onlyMyTasks} 
              onChange={e => setOnlyMyTasks(e.target.checked)} 
              style={{ accentcolor: 'var(--daylight)' }}
            />
            👤 Việc của tôi
          </label>

          <div style={{ height: 20, width: 1, background: 'var(--border-color)' }} />

          {/* Chế độ Thẻ / Bảng / Lịch */}
          <div style={{ display: 'flex', background: 'var(--raised)', borderRadius: 8, padding: 3, gap: 2, border: '1px solid var(--border-subtle)' }}>
            <button 
              className="btn outline"
              onClick={() => setDisplayMode('GRID')}
              title="Chế độ Thẻ"
              style={{
                padding: '6px 10px',
                border: 'none',
                background: displayMode === 'GRID' ? 'var(--daylight-soft)' : 'transparent',
                color: displayMode === 'GRID' ? 'var(--daylight)' : 'var(--text-muted)',
                fontWeight: displayMode === 'GRID' ? 800 : 500
              }}
            >
              <Grid size={16} />
            </button>
            <button 
              className="btn outline"
              onClick={() => setDisplayMode('TABLE')}
              title="Chế độ Bảng"
              style={{
                padding: '6px 10px',
                border: 'none',
                background: displayMode === 'TABLE' ? 'var(--daylight-soft)' : 'transparent',
                color: displayMode === 'TABLE' ? 'var(--daylight)' : 'var(--text-muted)',
                fontWeight: displayMode === 'TABLE' ? 800 : 500
              }}
            >
              <Table size={16} />
            </button>
            <button 
              className="btn outline"
              onClick={() => setDisplayMode('CALENDAR')}
              title="Chế độ Lịch"
              style={{
                padding: '6px 10px',
                border: 'none',
                background: displayMode === 'CALENDAR' ? 'var(--daylight-soft)' : 'transparent',
                color: displayMode === 'CALENDAR' ? 'var(--daylight)' : 'var(--text-muted)',
                fontWeight: displayMode === 'CALENDAR' ? 800 : 500
              }}
            >
              <Calendar size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* ── THỐNG KÊ NHANH TRẠNG THÁI ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
        {[
          { label: 'Tổng sự kiện', val: events.length, color: 'var(--daylight)', icon: '📅' },
          { label: 'Đang lập kế hoạch', val: events.filter(e => ['DRAFT', 'FEASIBILITY_PENDING', 'APPROVAL_PENDING', 'Pending'].includes(e.lifecycleStatus || e.status)).length, color: '#F59E0B', icon: '📝' },
          { label: 'Đã duyệt & Đã chốt', val: events.filter(e => ['APPROVED', 'LOCKED', 'Approved', 'Locked'].includes(e.lifecycleStatus || e.status)).length, color: '#10B981', icon: '🔒' },
          { label: 'Đang bán & Sắp diễn', val: events.filter(e => ['TICKETING', 'UPCOMING', 'LIVE'].includes(e.lifecycleStatus || e.status)).length, color: '#EC4899', icon: '🎫' },
          { label: 'Đã hoàn thành', val: events.filter(e => ['COMPLETED', 'SETTLEMENT', 'CLOSED'].includes(e.lifecycleStatus || e.status)).length, color: '#8B5CF6', icon: '🏁' }
        ].map((stat, idx) => (
          <div key={idx} className="panel" style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '1.6rem' }}>{stat.icon}</span>
            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: stat.color }}>{stat.val}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── DANH SÁCH SỰ KIỆN: HIỂN THỊ THEO CHẾ ĐỘ ── */}
      {loading ? (
        <div className="panel" style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
          <RefreshCw className="spin" size={28} style={{ margin: '0 auto 12px' }} />
          <div>Đang tải danh sách kế hoạch sự kiện...</div>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>📂</div>
          <h4 style={{ margin: '0 0 8px', fontWeight: 700 }}>Không tìm thấy sự kiện nào phù hợp</h4>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 16 }}>
            Thử thay đổi bộ lọc tìm kiếm hoặc tạo một sự kiện mới để bắt đầu lập kế hoạch D-day.
          </p>
          <button className="btn" onClick={onCreateEvent} style={{ margin: '0 auto', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Plus size={16} /> Tạo Sự Kiện Mới
          </button>
        </div>
      ) : displayMode === 'GRID' ? (
        /* ═════ CHẾ ĐỘ THẺ (CARDS) ═════ */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 18 }}>
          {filteredEvents.map(e => {
            const action = getDynamicAction(e);
            const readiness = e.readinessScore || 0;
            const overdueCount = e.overdueTasksCount || 0;
            const ticketsSold = e.ticketsSold || 0;
            const totalTickets = e.totalTicketCapacity || e.venueCapacity || 0;
            const isApprovedLifecycle = ['TICKETING', 'READY', 'EXECUTING', 'ONGOING', 'COMPLETED'].includes(e.lifecycleStatus) ||
                                        (e.status === 'Approved' && e.ticketingEnabled && !['DRAFT', 'REQUESTED', 'PLAN_DRAFT'].includes(e.lifecycleStatus));
            const isSellingTickets = (e.isReadyForSale ?? isApprovedLifecycle) && totalTickets > 0;
            const ticketPercent = totalTickets > 0 ? Math.round((ticketsSold / totalTickets) * 100) : 0;

            return (
              <div 
                key={e.id} 
                className="panel" 
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  border: e.isPlanLocked ? '1px solid rgba(59,130,246,0.3)' : '1px solid var(--border-color)',
                  position: 'relative'
                }}
              >
                {/* Ảnh bìa + Badge Trạng thái & D-day */}
                <div style={{ position: 'relative', width: '100%', height: 160, background: '#111' }}>
                  <img 
                    src={e.coverImg || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800'} 
                    alt={e.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                  />
                  <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
                    {getDDayBadge(e.dDayOffset, e.date)}
                    {e.eventCode && (
                      <span style={{ padding: '3px 7px', borderRadius: 6, background: 'rgba(0,0,0,0.7)', color: '#fff', fontSize: '0.72rem', fontWeight: 600 }}>
                        {e.eventCode}
                      </span>
                    )}
                  </div>
                  <div style={{ position: 'absolute', top: 10, right: 10 }}>
                    {getStatusBadge(e.lifecycleStatus || e.status)}
                  </div>
                </div>

                {/* Nội dung Thẻ */}
                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', flex: 1 }}>
                  {/* Tên sự kiện */}
                  <h3 
                    style={{ 
                      margin: '0 0 8px', 
                      fontSize: '1.05rem', 
                      fontWeight: 800,
                      cursor: 'pointer',
                      color: 'var(--text-primary)'
                    }}
                    onClick={() => onOpenWorkspace(e)}
                    title="Nhấn để mở Không gian làm việc"
                  >
                    {e.title}
                  </h3>

                  {/* Ngày & Địa điểm */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={13} style={{ color: 'var(--daylight)' }} />
                      <span>{e.date}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={13} style={{ color: '#F59E0B' }} />
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {e.location || 'Chưa cấu hình địa điểm'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <User size={13} style={{ color: e.projectLeadName ? '#10B981' : '#F59E0B' }} />
                      {e.projectLeadName ? (
                        <span>Phụ trách: <strong style={{ color: 'var(--text-primary)' }}>{e.projectLeadName}</strong></span>
                      ) : (
                        <span style={{ color: '#F59E0B', fontWeight: 700 }}>
                          ⚠️ Chưa phân công phụ trách
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Thanh Điểm sẵn sàng (%) */}
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Điểm sẵn sàng D-day:</span>
                      <span style={{ fontWeight: 800, color: readiness >= 80 ? '#10B981' : readiness >= 50 ? '#F59E0B' : 'var(--daylight)' }}>
                        {readiness}%
                      </span>
                    </div>
                    <div style={{ width: '100%', height: 6, background: 'var(--overlay)', borderRadius: 4, overflow: 'hidden' }}>
                      <div 
                        style={{
                          width: `${readiness}%`,
                          height: '100%',
                          background: readiness >= 80 ? 'linear-gradient(90deg, #059669, #0284C7)' : readiness >= 50 ? 'linear-gradient(90deg, #F59E0B, #10B981)' : 'linear-gradient(90deg, var(--daylight), #0369A1)',
                          borderRadius: 4,
                          transition: 'width 0.4s'
                        }}
                      />
                    </div>
                  </div>

                  {/* Dòng nhỏ: Vé đã bán & Số việc quá hạn (Logic chuẩn: Sự kiện chưa xong kế hoạch/chưa mở bán thì KHÔNG bịa số vé) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', marginBottom: 14, color: 'var(--text-muted)' }}>
                    {!isSellingTickets ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '2px 8px',
                        borderRadius: 6,
                        background: 'rgba(239,68,68,0.1)',
                        color: '#F87171',
                        fontWeight: 700,
                        border: '1px solid rgba(239,68,68,0.25)'
                      }}>
                        🔒 Chưa mở bán vé (Đang lập kế hoạch)
                      </span>
                    ) : (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        color: '#38BDF8',
                        fontWeight: 700
                      }}>
                        🎫 Vé: {ticketsSold.toLocaleString('vi-VN')} / {totalTickets.toLocaleString('vi-VN')} ({ticketPercent}%)
                      </span>
                    )}
                    {overdueCount > 0 ? (
                      <span style={{ padding: '2px 6px', borderRadius: 4, background: 'rgba(239,68,68,0.2)', color: '#EF4444', fontWeight: 700 }}>
                        ⚠️ {overdueCount} việc quá hạn
                      </span>
                    ) : (
                      <span style={{ color: '#10B981' }}>✓ Tiến độ tốt</span>
                    )}
                  </div>

                  <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {/* Nút hành động phụ thuộc trạng thái */}
                    <button
                      className="btn"
                      disabled={action.disabled}
                      onClick={() => onExecuteAction(e, action.action)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        background: action.bg,
                        color: action.color,
                        border: `1px solid ${action.color}44`,
                        cursor: action.disabled ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      {action.label}
                    </button>

                    {/* Nút Mở không gian làm việc Tầng 2 */}
                    <button
                      className="btn outline"
                      onClick={() => onOpenWorkspace(e)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: '0.82rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      Mở Không Gian Làm Việc <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : displayMode === 'TABLE' ? (
        /* ═════ CHẾ ĐỘ BẢNG (TABLE) ═════ */
        <div className="panel" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                <th style={{ padding: 12 }}>Mã / Sự Kiện</th>
                <th style={{ padding: 12 }}>Ngày Diễn & Mốc</th>
                <th style={{ padding: 12 }}>Địa Điểm</th>
                <th style={{ padding: 12 }}>Người Phụ Trách</th>
                <th style={{ padding: 12 }}>Trạng Thái</th>
                <th style={{ padding: 12 }}>Điểm Sẵn Sàng</th>
                <th style={{ padding: 12 }}>Quá Hạn</th>
                <th style={{ padding: 12 }}>Vé Đã Bán</th>
                <th style={{ padding: 12, textAlign: 'right' }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.map(e => {
                const action = getDynamicAction(e);
                const readiness = e.readinessScore || 0;
                const overdueCount = e.overdueTasksCount || 0;
                const ticketsSold = e.ticketsSold || 0;
                const totalTickets = e.totalTicketCapacity || e.venueCapacity || 0;
                const isApprovedLifecycle = ['TICKETING', 'READY', 'EXECUTING', 'ONGOING', 'COMPLETED'].includes(e.lifecycleStatus) ||
                                            (e.status === 'Approved' && e.ticketingEnabled && !['DRAFT', 'REQUESTED', 'PLAN_DRAFT'].includes(e.lifecycleStatus));
                const isSellingTickets = (e.isReadyForSale ?? isApprovedLifecycle) && totalTickets > 0;

                return (
                  <tr key={e.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.2s' }}>
                    <td style={{ padding: 12 }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{e.title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{e.eventCode || e.id.slice(-6)}</div>
                    </td>
                    <td style={{ padding: 12 }}>
                      <div>{e.date}</div>
                      <div style={{ marginTop: 2 }}>{getDDayBadge(e.dDayOffset, e.date)}</div>
                    </td>
                    <td style={{ padding: 12, maxWidth: 160, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {e.location || '—'}
                    </td>
                    <td style={{ padding: 12 }}>
                      {e.projectLeadName ? (
                        <strong style={{ color: 'var(--text-primary)' }}>{e.projectLeadName}</strong>
                      ) : (
                        <span style={{ color: '#F59E0B', fontSize: '0.78rem', fontWeight: 700 }}>
                          ⚠️ Chưa phân công
                        </span>
                      )}
                    </td>
                    <td style={{ padding: 12 }}>
                      {getStatusBadge(e.lifecycleStatus || e.status)}
                    </td>
                    <td style={{ padding: 12 }}>
                      <div style={{ fontWeight: 800, color: readiness >= 80 ? '#10B981' : '#00F0FF' }}>{readiness}%</div>
                    </td>
                    <td style={{ padding: 12 }}>
                      {overdueCount > 0 ? (
                        <span style={{ color: '#EF4444', fontWeight: 700 }}>⚠️ {overdueCount}</span>
                      ) : (
                        <span style={{ color: '#10B981' }}>0</span>
                      )}
                    </td>
                    <td style={{ padding: 12, fontSize: '0.8rem' }}>
                      {!isSellingTickets ? (
                        <span style={{ color: '#F87171', fontSize: '0.74rem', fontWeight: 600 }}>
                          🔒 Chưa mở bán
                        </span>
                      ) : (
                        <span style={{ color: '#38BDF8', fontWeight: 700 }}>
                          {ticketsSold.toLocaleString('vi-VN')} / {totalTickets.toLocaleString('vi-VN')} vé
                        </span>
                      )}
                    </td>
                    <td style={{ padding: 12, textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          className="btn"
                          disabled={action.disabled}
                          onClick={() => onExecuteAction(e, action.action)}
                          style={{
                            padding: '6px 10px',
                            fontSize: '0.78rem',
                            background: action.bg,
                            color: action.color,
                            border: `1px solid ${action.color}44`
                          }}
                        >
                          {action.label}
                        </button>
                        <button
                          className="btn outline"
                          onClick={() => onOpenWorkspace(e)}
                          style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                        >
                          Mở Tầng 2 ➔
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* ═════ CHẾ ĐỘ LỊCH (CALENDAR PREVIEW) ═════ */
        <div className="panel" style={{ padding: 20 }}>
          <h4 style={{ margin: '0 0 16px', fontWeight: 700 }}>📅 Lịch D-Day Các Sự Kiện</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filteredEvents
              .slice()
              .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
              .map(e => (
                <div 
                  key={e.id} 
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ textAlign: 'center', minWidth: 60, padding: '4px 8px', borderRadius: 8, background: 'rgba(2, 132, 199, 0.1)' }}>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--daylight)' }}>{e.date.slice(-2)}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Tháng {e.date.slice(5, 7)}</div>
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem' }}>{e.title}</h4>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>📍 {e.location} • Phụ trách: {e.projectLeadName || '—'}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {getDDayBadge(e.dDayOffset, e.date)}
                    {getStatusBadge(e.lifecycleStatus || e.status)}
                    <button className="btn outline" onClick={() => onOpenWorkspace(e)} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                      Xem chi tiết ➔
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
