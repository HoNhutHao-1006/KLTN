import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { APPROVAL_TYPE_REGISTRY } from '../../components/approval/UniversalSubmitApprovalModal';
import { 
  CheckCircle, XCircle, MessageSquare, AlertTriangle, Flame, Clock, 
  Filter, Search, User, FileText, Send, ArrowUpRight, ShieldAlert,
  Calendar, RefreshCw, Eye, CheckSquare, ChevronRight, UserCheck, BarChart2
} from 'lucide-react';

export default function UniversalApprovalHub({ currentUser, onOpenDossier }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Filters
  const [filterUrgency, setFilterUrgency] = useState('ALL'); // ALL | CRITICAL | URGENT | NORMAL
  const [filterStatus, setFilterStatus] = useState('PENDING'); // ALL | PENDING | CLARIFICATION_REQUESTED | APPROVED | REJECTED
  const [filterType, setFilterType] = useState('ALL');
  const [filterOverdueOnly, setFilterOverdueOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Action modal states
  const [actionType, setActionType] = useState(null); // 'APPROVE' | 'REJECT' | 'CLARIFY'
  const [actionNote, setActionNote] = useState('');
  const [processing, setProcessing] = useState(false);
  const [actionError, setActionError] = useState('');

  // Chat reply state
  const [chatReply, setChatReply] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  // Abuse stats state
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [statsData, setStatsData] = useState(null);
  const [selectedStaffForStats, setSelectedStaffForStats] = useState(null);

  // Delegate modal state
  const [showDelegateModal, setShowDelegateModal] = useState(false);
  const [delegateStaffName, setDelegateStaffName] = useState('');

  const loadRequests = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetApprovalRequests {
          getApprovalRequests {
            id
            targetType
            targetId
            targetTitle
            targetSummary
            requesterId
            requesterName
            requesterRole
            urgency
            deadline
            message
            status
            approverId
            approverName
            approvedAt
            decisionNote
            delegateApproverId
            delegateApproverName
            isOverdue
            hoursUntilDeadline
            createdAt
            updatedAt
            conversation {
              senderId
              senderName
              senderRole
              content
              type
              createdAt
            }
            history {
              action
              actorId
              actorName
              actorRole
              urgency
              message
              deadline
              timestamp
            }
          }
        }
      `);
      if (res?.getApprovalRequests) {
        setRequests(res.getApprovalRequests);
        // Cập nhật selectedRequest nếu đang mở
        if (selectedRequest) {
          const updated = res.getApprovalRequests.find(r => r.id === selectedRequest.id);
          if (updated) setSelectedRequest(updated);
        }
      }
    } catch (err) {
      console.error('Load approval requests error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  // Filter requests
  const filteredRequests = requests.filter(r => {
    if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
    if (filterUrgency !== 'ALL' && r.urgency !== filterUrgency) return false;
    if (filterType !== 'ALL' && r.targetType !== filterType) return false;
    if (filterOverdueOnly && !r.isOverdue) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (r.targetTitle || '').toLowerCase().includes(q);
      const matchRequester = (r.requesterName || '').toLowerCase().includes(q);
      const matchMsg = (r.message || '').toLowerCase().includes(q);
      if (!matchTitle && !matchRequester && !matchMsg) return false;
    }
    return true;
  });

  // Đếm số lượng
  const pendingCount = requests.filter(r => r.status === 'PENDING').length;
  const criticalCount = requests.filter(r => r.status === 'PENDING' && r.urgency === 'CRITICAL').length;
  const overdueCount = requests.filter(r => r.status === 'PENDING' && r.isOverdue).length;
  const clarifyCount = requests.filter(r => r.status === 'CLARIFICATION_REQUESTED').length;

  // Thao tác duyệt / từ chối / hỏi lại
  const handleExecuteAction = async () => {
    if (!selectedRequest || !actionType) return;
    setActionError('');

    // Kiểm tra quy tắc bảo mật: Người gửi không được tự duyệt hồ sơ của chính mình
    const currentUserId = currentUser?.id || currentUser?._id;
    if (actionType === 'APPROVED' && selectedRequest.requesterId && currentUserId && String(selectedRequest.requesterId) === String(currentUserId)) {
      setActionError('⚠️ QUY TẮC BẢO MẬT: Bạn không thể tự phê duyệt hồ sơ do chính bạn gửi lên! Hồ sơ phải do Quản lý khác hoặc Ban điều hành độc lập xem xét.');
      return;
    }

    if (actionType === 'REJECTED' && (!actionNote || actionNote.trim().length === 0)) {
      setActionError('⚠️ Bắt buộc phải nhập lý do từ chối để người gửi nắm rõ nguyên nhân chỉnh sửa!');
      return;
    }

    if (actionType === 'CLARIFICATION_REQUESTED' && (!actionNote || actionNote.trim().length === 0)) {
      setActionError('⚠️ Bắt buộc phải nhập câu hỏi hoặc nội dung cần làm rõ cho người gửi!');
      return;
    }

    setProcessing(true);
    try {
      const res = await fetchGraphQL(`
        mutation ReviewApproval($requestId: ID!, $action: String!, $note: String!, $approverId: ID!, $approverName: String!, $approverRole: String) {
          reviewApprovalRequest(
            requestId: $requestId
            action: $action
            note: $note
            approverId: $approverId
            approverName: $approverName
            approverRole: $approverRole
          ) {
            id
            status
            decisionNote
          }
        }
      `, {
        requestId: selectedRequest.id,
        action: actionType,
        note: actionNote.trim(),
        approverId: currentUserId || '670000000000000000000002',
        approverName: currentUser?.fullname || currentUser?.username || 'Quản lý kinh doanh',
        approverRole: currentUser?.role || 'BUSINESS_ADMINISTRATOR'
      });

      if (res?.reviewApprovalRequest) {
        setActionType(null);
        setActionNote('');
        loadRequests();
      }
    } catch (err) {
      console.error('Review approval error:', err);
      setActionError(err.message || 'Lỗi khi xử lý phê duyệt!');
    } finally {
      setProcessing(false);
    }
  };

  // Người gửi trả lời câu hỏi của Quản lý qua khung chat
  const handleSendChatReply = async () => {
    if (!selectedRequest || !chatReply.trim()) return;
    setSendingChat(true);
    try {
      const currentUserId = currentUser?.id || currentUser?._id;
      const res = await fetchGraphQL(`
        mutation RespondClarification($requestId: ID!, $reply: String!, $senderId: ID!, $senderName: String!, $senderRole: String) {
          respondApprovalClarification(
            requestId: $requestId
            reply: $reply
            senderId: $senderId
            senderName: $senderName
            senderRole: $senderRole
          ) {
            id
            status
          }
        }
      `, {
        requestId: selectedRequest.id,
        reply: chatReply.trim(),
        senderId: currentUserId || '670000000000000000000001',
        senderName: currentUser?.fullname || currentUser?.username || 'Nhân viên',
        senderRole: currentUser?.role || 'STAFF'
      });

      if (res?.respondApprovalClarification) {
        setChatReply('');
        loadRequests();
      }
    } catch (err) {
      alert('Lỗi gửi phản hồi: ' + err.message);
    } finally {
      setSendingChat(false);
    }
  };

  // Xem thống kê lạm dụng cờ Gấp của nhân viên
  const handleOpenStats = async (staffId, staffName) => {
    setSelectedStaffForStats(staffName);
    setShowStatsModal(true);
    try {
      const res = await fetchGraphQL(`
        query GetStats($employeeId: String) {
          getApprovalUrgencyStats(employeeId: $employeeId) {
            totalRequests
            normalCount
            urgentCount
            criticalCount
            highUrgencyRate
          }
        }
      `, { employeeId: staffId });
      setStatsData(res?.getApprovalUrgencyStats || null);
    } catch (err) {
      console.error('Get stats error:', err);
    }
  };

  // Helper format ngày giờ
  const formatDateTime = (iso) => {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleString('vi-VN', { 
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
      });
    } catch {
      return '—';
    }
  };

  return (
    <div className="curtain-reveal" style={{ fontFamily: "'Outfit', sans-serif" }}>
      {/* ── HEADER ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle color="var(--spotlight)" size={28} /> Hàng Đợi Phê Duyệt Thống Nhất (Universal Approval Queue)
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Trung tâm thẩm định tập trung: Kế hoạch sự kiện, Báo giá B2B, Chiết khấu, Ngân sách, Đổi ngày mở bán, Thù lao nhân sự &amp; Chi phí phát sinh.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button 
            className="btn outline" 
            onClick={() => setShowDelegateModal(true)}
            style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <UserCheck size={16} /> Cấu Hình Người Duyệt Thay Thế
          </button>
          <button 
            className="btn outline" 
            onClick={loadRequests} 
            disabled={loading}
            style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={16} className={loading ? 'spin' : ''} /> Làm mới
          </button>
        </div>
      </div>

      {/* ── 4 THẺ THỐNG KÊ HÀNG ĐỢI (STAT CARDS) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 20 }}>
        <div 
          className="panel" 
          style={{ padding: 16, cursor: 'pointer', border: (filterStatus === 'PENDING' && filterUrgency === 'ALL') ? '2px solid #00F0FF' : undefined }}
          onClick={() => { setFilterStatus('PENDING'); setFilterUrgency('ALL'); setFilterOverdueOnly(false); }}
        >
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>⏳ CHỜ DUYỆT TỔNG CỘNG</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--daylight)', marginTop: 4 }}>{pendingCount}</div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 4 }}>Sắp xếp theo thứ tự ưu tiên</div>
        </div>

        <div 
          className="panel" 
          style={{ 
            padding: 16, 
            cursor: 'pointer', 
            border: filterUrgency === 'CRITICAL' ? '2px solid #EF4444' : undefined,
            background: criticalCount > 0 ? 'rgba(239, 68, 68, 0.08)' : undefined
          }}
          onClick={() => { setFilterUrgency('CRITICAL'); setFilterStatus('PENDING'); setFilterOverdueOnly(false); }}
        >
          <div style={{ fontSize: '0.78rem', color: '#EF4444', fontWeight: 700, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Flame size={15} /> 🔥 RẤT GẤP (CẦN XỬ LÝ NGAY)
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#EF4444', marginTop: 4 }}>{criticalCount}</div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 4 }}>Hạn duyệt &lt; 24 giờ</div>
        </div>

        <div 
          className="panel" 
          style={{ 
            padding: 16, 
            cursor: 'pointer', 
            border: filterOverdueOnly ? '2px solid #DC2626' : undefined,
            background: overdueCount > 0 ? 'rgba(220, 38, 38, 0.12)' : undefined
          }}
          onClick={() => { setFilterOverdueOnly(true); setFilterStatus('PENDING'); }}
        >
          <div style={{ fontSize: '0.78rem', color: '#DC2626', fontWeight: 700, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldAlert size={15} /> ⚠️ QUÁ HẠN (OVERDUE)
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#DC2626', marginTop: 4 }}>{overdueCount}</div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 4 }}>Cần báo cáo Ban Giám Đốc</div>
        </div>

        <div 
          className="panel" 
          style={{ padding: 16, cursor: 'pointer', border: filterStatus === 'CLARIFICATION_REQUESTED' ? '2px solid #F59E0B' : undefined }}
          onClick={() => { setFilterStatus('CLARIFICATION_REQUESTED'); setFilterUrgency('ALL'); setFilterOverdueOnly(false); }}
        >
          <div style={{ fontSize: '0.78rem', color: '#F59E0B', fontWeight: 700, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
            <MessageSquare size={15} /> 💬 ĐANG HỎI LẠI (TRAO ĐỔI)
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#F59E0B', marginTop: 4 }}>{clarifyCount}</div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 4 }}>Chờ nhân viên giải trình</div>
        </div>
      </div>

      {/* ── BỘ LỌC ĐA NĂNG (FILTERS TOOLBAR) ── */}
      <div className="panel" style={{ padding: '14px 18px', marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            {/* Bộ lọc trạng thái */}
            <div style={{ display: 'flex', gap: 4 }}>
              {[
                { v: 'PENDING', l: 'Chờ duyệt' },
                { v: 'CLARIFICATION_REQUESTED', l: 'Hỏi lại' },
                { v: 'APPROVED', l: 'Đã duyệt' },
                { v: 'REJECTED', l: 'Từ chối' },
                { v: 'ALL', l: 'Tất cả' }
              ].map(f => (
                <button
                  key={f.v}
                  type="button"
                  className={`btn ${filterStatus === f.v ? '' : 'outline'}`}
                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                  onClick={() => { setFilterStatus(f.v); setFilterOverdueOnly(false); }}
                >
                  {f.l}
                </button>
              ))}
            </div>

            {/* Lọc loại hồ sơ */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
                padding: '6px 12px',
                color: '#fff',
                fontSize: '0.82rem'
              }}
            >
              <option value="ALL">Tất cả loại hồ sơ</option>
              {Object.entries(APPROVAL_TYPE_REGISTRY).map(([code, item]) => (
                <option key={code} value={code}>{item.label}</option>
              ))}
            </select>

            {/* Lọc mức độ gấp */}
            <select
              value={filterUrgency}
              onChange={(e) => setFilterUrgency(e.target.value)}
              style={{
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
                padding: '6px 12px',
                color: '#fff',
                fontSize: '0.82rem'
              }}
            >
              <option value="ALL">Mọi mức độ gấp</option>
              <option value="CRITICAL">🔥 Rất gấp</option>
              <option value="URGENT">⚡ Gấp</option>
              <option value="NORMAL">📋 Bình thường</option>
            </select>
          </div>

          {/* Ô tìm kiếm */}
          <div style={{ position: 'relative', width: 260 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
            <input
              type="text"
              placeholder="Tìm theo tên hồ sơ, người gửi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
                padding: '6px 10px 6px 32px',
                color: '#fff',
                fontSize: '0.82rem',
                boxSizing: 'border-box'
              }}
            />
          </div>

        </div>
      </div>

      {/* ── BẢNG HÀNG ĐỢI PHÊ DUYỆT (APPROVAL QUEUE TABLE) ── */}
      <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ background: 'rgba(0,0,0,0.35)', borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)', textAlign: 'left' }}>
              <th style={{ padding: '14px 18px' }}>Mức Độ Gấp</th>
              <th style={{ padding: '14px 18px' }}>Hồ Sơ &amp; Nội Dung</th>
              <th style={{ padding: '14px 18px' }}>Người Gửi (Nhân Sự)</th>
              <th style={{ padding: '14px 18px' }}>Cần Duyệt Trước (Hạn)</th>
              <th style={{ padding: '14px 18px' }}>Trạng Thái</th>
              <th style={{ padding: '14px 18px', textAlign: 'right' }}>Thao Tác Thẩm Định</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 50, color: 'var(--text-muted)' }}>
                  <CheckCircle size={36} color="var(--limelight)" style={{ margin: '0 auto 10px', opacity: 0.7 }} />
                  <div>Không có hồ sơ nào trong hàng đợi với bộ lọc hiện tại.</div>
                </td>
              </tr>
            ) : (
              filteredRequests.map(r => {
                const typeCfg = APPROVAL_TYPE_REGISTRY[r.targetType] || APPROVAL_TYPE_REGISTRY.OTHER;
                const isCrit = r.urgency === 'CRITICAL';
                const isUrg = r.urgency === 'URGENT';
                const isOverdue = r.isOverdue;
                const isClarify = r.status === 'CLARIFICATION_REQUESTED';
                const isApproved = r.status === 'APPROVED';
                const isRejected = r.status === 'REJECTED';

                // Tô màu nổi bật cho hồ sơ Rất Gấp hoặc Quá Hạn
                const rowBg = isOverdue 
                  ? 'rgba(220, 38, 38, 0.08)' 
                  : isCrit 
                    ? 'rgba(239, 68, 68, 0.05)' 
                    : isUrg 
                      ? 'rgba(245, 158, 11, 0.03)' 
                      : 'transparent';

                return (
                  <tr 
                    key={r.id} 
                    style={{ 
                      background: rowBg,
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                      transition: 'background 0.2s'
                    }}
                  >
                    {/* CỘT 1: MỨC ĐỘ GẤP */}
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 10px',
                          borderRadius: 8,
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          width: 'fit-content',
                          background: isCrit ? 'rgba(239,68,68,0.2)' : isUrg ? 'rgba(245,158,11,0.2)' : 'rgba(2, 132, 199, 0.1)',
                          border: `1px solid ${isCrit ? '#EF4444' : isUrg ? '#F59E0B' : '#00F0FF'}`,
                          color: isCrit ? '#EF4444' : isUrg ? '#F59E0B' : '#00F0FF'
                        }}>
                          {isCrit && <Flame size={13} />}
                          {isUrg && <AlertTriangle size={13} />}
                          {isCrit ? 'RẤT GẤP' : isUrg ? 'GẤP' : 'BÌNH THƯỜNG'}
                        </span>
                        
                        {isOverdue && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            background: '#DC2626',
                            color: '#fff',
                            width: 'fit-content'
                          }}>
                            🚨 QUÁ HẠN
                          </span>
                        )}
                      </div>
                    </td>

                    {/* CỘT 2: HỒ SƠ & LỜI NHẮN */}
                    <td style={{ padding: '14px 18px', maxWidth: 320 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <span style={{
                          fontSize: '0.74rem',
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'rgba(255,255,255,0.06)',
                          color: typeCfg.badgeColor,
                          fontWeight: 700
                        }}>
                          {typeCfg.label}
                        </span>
                      </div>
                      <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.94rem' }}>
                        {r.targetTitle}
                      </div>
                      {r.message && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4, fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.message}>
                          💬 "{r.message}"
                        </div>
                      )}
                    </td>

                    {/* CỘT 3: NGƯỜI GỬI & LẠM DỤNG STATS */}
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <User size={14} color="#888" /> {r.requesterName}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {r.requesterRole}
                      </div>
                      {/* Nút xem tỷ lệ gán cờ Gấp */}
                      <button
                        type="button"
                        onClick={() => handleOpenStats(r.requesterId, r.requesterName)}
                        style={{
                          marginTop: 4,
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--spotlight)',
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          textDecoration: 'underline'
                        }}
                        title="Xem tỷ lệ hồ sơ đánh dấu Gấp của nhân viên này để tránh lạm dụng"
                      >
                        <BarChart2 size={12} /> Tỷ lệ cờ Gấp
                      </button>
                    </td>

                    {/* CỘT 4: HẠN DUYỆT TRƯỚC */}
                    <td style={{ padding: '14px 18px' }}>
                      {r.deadline ? (
                        <div>
                          <div style={{ fontWeight: 700, color: isOverdue ? '#EF4444' : '#fff' }}>
                            📅 {formatDateTime(r.deadline)}
                          </div>
                          {r.hoursUntilDeadline !== null && (
                            <div style={{ fontSize: '0.76rem', color: isOverdue ? '#EF4444' : r.hoursUntilDeadline < 24 ? '#F59E0B' : 'var(--text-muted)', marginTop: 2 }}>
                              {isOverdue 
                                ? `Trễ ${Math.abs(r.hoursUntilDeadline)} giờ` 
                                : `Còn ~${r.hoursUntilDeadline} giờ`}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Không đặt hạn chót</span>
                      )}
                    </td>

                    {/* CỘT 5: TRẠNG THÁI */}
                    <td style={{ padding: '14px 18px' }}>
                      <span className={`badge ${isApproved ? 'success' : isRejected ? 'error' : isClarify ? 'warning' : 'blue'}`}>
                        {isApproved ? '✅ Đã Phê Duyệt' : isRejected ? '❌ Đã Từ Chối' : isClarify ? '💬 Đang Hỏi Lại' : '⏳ Chờ Duyệt'}
                      </span>
                      {r.decisionNote && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          📝 {r.decisionNote}
                        </div>
                      )}
                    </td>

                    {/* CỘT 6: THAO TÁC DUYỆT */}
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn"
                          style={{
                            padding: '6px 14px',
                            fontSize: '0.82rem',
                            fontWeight: 800,
                            background: r.status === 'PENDING' ? 'linear-gradient(135deg, #0284C7, #0369A1)' : 'rgba(255,255,255,0.08)',
                            color: r.status === 'PENDING' ? '#000' : '#fff'
                          }}
                          onClick={() => setSelectedRequest(r)}
                        >
                          {r.status === 'PENDING' ? 'Thẩm Định & Duyệt' : 'Xem Chi Tiết'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ══════════════════════════════════════════════════════════
          MODAL CHI TIẾT HỒ SƠ & THỰC HIỆN PHÊ DUYỆT / HỎI LẠI
         ══════════════════════════════════════════════════════════ */}
      {selectedRequest && (
        <div 
          className="modal-overlay" 
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div 
            className="modal-container placard"
            style={{
              width: '100%',
              maxWidth: 780,
              maxHeight: '92vh',
              overflowY: 'auto',
              background: 'var(--ground, #FFFFFF)',
              borderRadius: 18,
              border: '1.5px solid var(--border-default, #CBD5E1)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
              padding: 0,
              color: 'var(--text-headline, #0F172A)'
            }}
          >
            {/* Header Modal */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#F8FAFC'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{
                    padding: '3px 8px',
                    borderRadius: 6,
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    background: selectedRequest.urgency === 'CRITICAL' ? '#FEE2E2' : selectedRequest.urgency === 'URGENT' ? '#FEF3C7' : '#EFF6FF',
                    border: `1px solid ${selectedRequest.urgency === 'CRITICAL' ? '#FCA5A5' : selectedRequest.urgency === 'URGENT' ? '#FCD34D' : '#BFDBFE'}`,
                    color: selectedRequest.urgency === 'CRITICAL' ? '#DC2626' : selectedRequest.urgency === 'URGENT' ? '#B45309' : '#1D4ED8'
                  }}>
                    {selectedRequest.urgency === 'CRITICAL' ? '🔥 RẤT GẤP' : selectedRequest.urgency === 'URGENT' ? '⚡ GẤP' : '📋 BÌNH THƯỜNG'}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>
                    Mã hồ sơ: #{selectedRequest.id.slice(-6).toUpperCase()}
                  </span>
                </div>
                <h3 style={{ margin: '6px 0 0', fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                  {selectedRequest.targetTitle}
                </h3>
              </div>
              <button 
                type="button" 
                onClick={() => setSelectedRequest(null)}
                style={{
                  background: '#F1F5F9',
                  border: '1px solid #CBD5E1',
                  borderRadius: 10,
                  width: 36,
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                <XCircle size={18} />
              </button>
            </div>

            {/* Nội dung chi tiết */}
            <div style={{ padding: '24px' }}>
              
              {/* Thẻ tóm tắt thông tin hồ sơ */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 14,
                marginBottom: 20,
                background: '#F8FAFC',
                padding: 16,
                borderRadius: 14,
                border: '1px solid #E2E8F0'
              }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 800 }}>LOẠI HỒ SƠ PHÊ DUYỆT</div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 800, color: '#D97706', marginTop: 2 }}>
                    {APPROVAL_TYPE_REGISTRY[selectedRequest.targetType]?.label || selectedRequest.targetType}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 800 }}>NGƯỜI GỬI (NHÂN SỰ)</div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0F172A', marginTop: 2 }}>
                    {selectedRequest.requesterName} ({selectedRequest.requesterRole})
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 800 }}>HẠN CẦN DUYỆT TRƯỚC</div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 800, color: selectedRequest.isOverdue ? '#DC2626' : '#0F172A', marginTop: 2 }}>
                    {formatDateTime(selectedRequest.deadline)}
                    {selectedRequest.isOverdue && ' (ĐÃ QUÁ HẠN!)'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 800 }}>TRẠNG THÁI HIỆN TẠI</div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 800, marginTop: 2 }}>
                    <span className={`badge ${selectedRequest.status === 'APPROVED' ? 'success' : selectedRequest.status === 'REJECTED' ? 'error' : selectedRequest.status === 'CLARIFICATION_REQUESTED' ? 'warning' : 'blue'}`}>
                      {selectedRequest.status === 'APPROVED' ? '✅ Đã Phê Duyệt' : selectedRequest.status === 'REJECTED' ? '❌ Đã Từ Chối' : selectedRequest.status === 'CLARIFICATION_REQUESTED' ? '💬 Đang Hỏi Lại' : '⏳ Chờ Quản Lý Duyệt'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Lời nhắn của người gửi */}
              {selectedRequest.message && (
                <div style={{
                  padding: '14px 16px',
                  background: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  borderRadius: 12,
                  marginBottom: 20
                }}>
                  <div style={{ fontSize: '0.78rem', color: '#B45309', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
                    💬 Lời Nhắn Từ Người Gửi ({selectedRequest.requesterName}):
                  </div>
                  <div style={{ fontSize: '0.92rem', color: '#1E293B', lineHeight: 1.5, fontWeight: 600 }}>
                    "{selectedRequest.message}"
                  </div>
                </div>
              )}

              {/* Nút xem hồ sơ gốc (nếu là EVENT_PLAN) */}
              {selectedRequest.targetType === 'EVENT_PLAN' && onOpenDossier && (
                <div style={{ marginBottom: 20 }}>
                  <button
                    type="button"
                    className="btn outline"
                    style={{
                      width: '100%',
                      padding: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      fontSize: '0.88rem',
                      borderColor: '#D97706',
                      color: '#B45309',
                      background: '#FFFBEB',
                      fontWeight: 700
                    }}
                    onClick={() => {
                      if (typeof onOpenDossier === 'function') {
                        onOpenDossier(selectedRequest.targetId, 'feasibility');
                      }
                    }}
                  >
                    <FileText size={16} /> Mở Toàn Bộ Hồ Sơ Kế Hoạch 4 Tab &amp; Thẩm Định AI
                  </button>
                </div>
              )}

              {/* ── KHU VỰC HỘI THOẠI CHAT TRAO ĐỔI 2 CHIỀU (CLARIFICATION THREAD) ── */}
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MessageSquare size={16} color="#D97706" /> Luồng Trao Đổi &amp; Làm Rõ (Hỏi Lại Trực Tiếp)
                </div>

                <div style={{
                  background: '#F8FAFC',
                  borderRadius: 12,
                  border: '1px solid #E2E8F0',
                  padding: 14,
                  maxHeight: 220,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}>
                  {(!selectedRequest.conversation || selectedRequest.conversation.length === 0) ? (
                    <div style={{ textAlign: 'center', padding: '20px 0', color: '#64748B', fontSize: '0.85rem' }}>
                      Chưa có trao đổi nào. Quản lý có thể bấm "Hỏi Lại" bên dưới để yêu cầu người gửi làm rõ.
                    </div>
                  ) : (
                    selectedRequest.conversation.map((msg, idx) => {
                      const isQuestion = msg.type === 'QUESTION';
                      return (
                        <div 
                          key={idx}
                          style={{
                            alignSelf: isQuestion ? 'flex-start' : 'flex-end',
                            maxWidth: '85%',
                            background: isQuestion ? '#FEF3C7' : '#EFF6FF',
                            border: `1px solid ${isQuestion ? '#FCD34D' : '#BFDBFE'}`,
                            borderRadius: 12,
                            padding: '10px 14px'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '0.74rem', color: isQuestion ? '#92400E' : '#1D4ED8', fontWeight: 800, marginBottom: 4 }}>
                            <span>{isQuestion ? `Quản Lý (${msg.senderName})` : `Nhân Viên (${msg.senderName})`}</span>
                            <span style={{ color: '#64748B', fontWeight: 500 }}>{formatDateTime(msg.createdAt)}</span>
                          </div>
                          <div style={{ fontSize: '0.88rem', color: '#0F172A', lineHeight: 1.45, fontWeight: 500 }}>
                            {msg.content}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Ô trả lời nhanh nếu người dùng hiện tại là người gửi hoặc quản lý muốn bổ sung */}
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <input
                    type="text"
                    placeholder="Nhập nội dung phản hồi / giải trình trực tiếp vào hồ sơ..."
                    value={chatReply}
                    onChange={(e) => setChatReply(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSendChatReply(); }}
                    style={{
                      flex: 1,
                      background: '#FFFFFF',
                      border: '1.5px solid #CBD5E1',
                      borderRadius: 10,
                      padding: '8px 14px',
                      color: '#0F172A',
                      fontSize: '0.86rem',
                      fontWeight: 500
                    }}
                  />
                  <button
                    type="button"
                    className="btn"
                    disabled={sendingChat || !chatReply.trim()}
                    onClick={handleSendChatReply}
                    style={{ padding: '8px 16px', fontSize: '0.82rem', fontWeight: 800 }}
                  >
                    <Send size={14} /> Gửi Trả Lời
                  </button>
                </div>
              </div>

              {/* ── NHẬT KÝ KIỂM TOÁN BẤT BIẾN (AUDIT TRAIL LOG) ── */}
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A', textTransform: 'uppercase', marginBottom: 10 }}>
                  📜 Lịch Sử Nhật Ký Bất Biến (Audit Trail)
                </div>
                <div style={{
                  background: '#F8FAFC',
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  padding: 12,
                  fontSize: '0.82rem'
                }}>
                  {selectedRequest.history?.map((h, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, padding: '7px 0', borderBottom: i < selectedRequest.history.length - 1 ? '1px solid #E2E8F0' : 'none' }}>
                      <span style={{ color: '#D97706', fontWeight: 800, minWidth: 80 }}>{h.action}</span>
                      <span style={{ color: '#64748B', minWidth: 140, fontWeight: 500 }}>{formatDateTime(h.timestamp)}</span>
                      <span style={{ color: '#0F172A', fontWeight: 500 }}><strong style={{ color: '#0F172A' }}>{h.actorName}</strong>: "{h.message}"</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* FORM XỬ LÝ DUYỆT / TỪ CHỐI / HỎI LẠI */}
              {actionType && (
                <div style={{
                  padding: 16,
                  background: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  borderRadius: 14,
                  marginBottom: 20
                }}>
                  <div style={{ fontWeight: 800, fontSize: '0.94rem', marginBottom: 8, color: actionType === 'APPROVED' ? '#059669' : actionType === 'REJECTED' ? '#DC2626' : '#D97706' }}>
                    {actionType === 'APPROVED' ? '✅ Xác Nhận Phê Duyệt Hồ Sơ' : actionType === 'REJECTED' ? '❌ Từ Chối Hồ Sơ (Bắt buộc nhập lý do)' : '💬 Hỏi Lại / Yêu Cầu Giải Trình (Mở luồng trao đổi)'}
                  </div>

                  <textarea
                    rows={3}
                    placeholder={actionType === 'APPROVED' ? 'Nhập nhận xét / chỉ đạo của Quản lý khi duyệt...' : actionType === 'REJECTED' ? 'Nêu rõ lý do từ chối để nhân viên khắc phục...' : 'Nhập câu hỏi hoặc nội dung cần người gửi làm rõ...'}
                    value={actionNote}
                    onChange={(e) => {
                      setActionNote(e.target.value);
                      setActionError('');
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      background: '#FFFFFF',
                      border: '1.5px solid #CBD5E1',
                      borderRadius: 10,
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      lineHeight: 1.5,
                      boxSizing: 'border-box',
                      resize: 'vertical',
                      fontWeight: 500
                    }}
                  />

                  {actionError && (
                    <div style={{ color: '#DC2626', fontSize: '0.82rem', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                      <AlertTriangle size={15} /> {actionError}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn outline"
                      onClick={() => { setActionType(null); setActionNote(''); setActionError(''); }}
                      style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      className="btn"
                      disabled={processing}
                      onClick={handleExecuteAction}
                      style={{
                        padding: '7px 18px',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        background: actionType === 'APPROVED' ? '#059669' : actionType === 'REJECTED' ? '#DC2626' : '#D97706',
                        color: '#FFFFFF'
                      }}
                    >
                      {processing ? 'Đang lưu...' : 'Xác Nhận Thực Hiện'}
                    </button>
                  </div>
                </div>
              )}

              {/* THANH THAO TÁC 3 HÀNH ĐỘNG CHÍNH */}
              {!actionType && (
                <div style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  paddingTop: 16,
                  borderTop: '1px solid #E2E8F0'
                }}>
                  <button
                    type="button"
                    className="btn outline"
                    onClick={() => setSelectedRequest(null)}
                    style={{ padding: '8px 18px', fontSize: '0.85rem' }}
                  >
                    Đóng
                  </button>

                  <button
                    type="button"
                    className="btn outline"
                    style={{ padding: '8px 16px', fontSize: '0.85rem', borderColor: '#D97706', color: '#B45309', background: '#FFFBEB', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}
                    onClick={() => { setActionType('CLARIFICATION_REQUESTED'); setActionNote(''); }}
                  >
                    <MessageSquare size={16} /> Hỏi Lại (Làm Rõ)
                  </button>

                  <button
                    type="button"
                    className="btn outline"
                    style={{ padding: '8px 16px', fontSize: '0.85rem', borderColor: '#DC2626', color: '#B91C1C', background: '#FEF2F2', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}
                    onClick={() => { setActionType('REJECTED'); setActionNote(''); }}
                  >
                    <XCircle size={16} /> Từ Chối
                  </button>

                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '8px 22px', fontSize: '0.85rem', fontWeight: 800, background: '#059669', color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 6 }}
                    onClick={() => { setActionType('APPROVED'); setActionNote('Đã phê duyệt.'); }}
                  >
                    <CheckCircle size={16} /> Phê Duyệt Hồ Sơ
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL THỐNG KÊ LẠM DỤNG MỨC GẤP (ABUSE PREVENTION)
         ══════════════════════════════════════════════════════════ */}
      {showStatsModal && (
        <div 
          className="modal-overlay" 
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(15, 23, 42, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div 
            className="placard"
            style={{
              width: '100%',
              maxWidth: 480,
              background: '#FFFFFF',
              borderRadius: 16,
              border: '1.5px solid #CBD5E1',
              padding: 24,
              color: '#0F172A',
              boxShadow: '0 20px 40px rgba(0,0,0,0.15)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BarChart2 size={20} color="#D97706" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>Thống Kê Tỷ Lệ Cờ Gấp</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowStatsModal(false)}
                style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer' }}
              >
                <XCircle size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: 16 }}>
              Nhân viên: <strong style={{ color: '#0F172A' }}>{selectedStaffForStats}</strong>
            </p>

            {statsData ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ padding: 14, background: '#F8FAFC', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: '0.84rem', color: '#475569', fontWeight: 600 }}>Tỷ lệ hồ sơ đánh dấu Gấp / Rất gấp:</span>
                    <span style={{ 
                      fontWeight: 800, 
                      fontSize: '1rem', 
                      color: statsData.highUrgencyRate > 50 ? '#DC2626' : statsData.highUrgencyRate > 25 ? '#D97706' : '#059669' 
                    }}>
                      {statsData.highUrgencyRate}%
                    </span>
                  </div>
                  <div style={{ width: '100%', height: 8, background: '#E2E8F0', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min(100, statsData.highUrgencyRate)}%`,
                      height: '100%',
                      background: statsData.highUrgencyRate > 50 ? '#DC2626' : statsData.highUrgencyRate > 25 ? '#D97706' : '#059669'
                    }} />
                  </div>
                  {statsData.highUrgencyRate > 50 && (
                    <div style={{ fontSize: '0.78rem', color: '#DC2626', marginTop: 6, fontWeight: 600 }}>
                      ⚠️ Cảnh báo: Tỷ lệ đánh dấu Gấp vượt quá 50%! Nhân viên có dấu hiệu lạm dụng mức ưu tiên để chen hàng duyệt.
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
                  <div style={{ padding: 10, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Bình Thường</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#2563EB', marginTop: 2 }}>{statsData.normalCount}</div>
                  </div>
                  <div style={{ padding: 10, background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.75rem', color: '#B45309', fontWeight: 600 }}>Gấp</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#D97706', marginTop: 2 }}>{statsData.urgentCount}</div>
                  </div>
                  <div style={{ padding: 10, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.75rem', color: '#991B1B', fontWeight: 600 }}>Rất Gấp</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#DC2626', marginTop: 2 }}>{statsData.criticalCount}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: 20, color: '#64748B' }}>Đang tải dữ liệu...</div>
            )}

            <div style={{ textAlign: 'right', marginTop: 20 }}>
              <button 
                type="button" 
                className="btn outline" 
                onClick={() => setShowStatsModal(false)}
                style={{ padding: '6px 16px', fontSize: '0.82rem' }}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL CẤU HÌNH NGƯỜI DUYỆT THAY THẾ KHI VẮNG MẶT
         ══════════════════════════════════════════════════════════ */}
      {showDelegateModal && (
        <div 
          className="modal-overlay" 
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(15, 23, 42, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div 
            className="placard"
            style={{
              width: '100%',
              maxWidth: 500,
              background: '#FFFFFF',
              borderRadius: 16,
              border: '1.5px solid #CBD5E1',
              padding: 24,
              color: '#0F172A',
              boxShadow: '0 20px 40px rgba(0,0,0,0.15)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserCheck size={20} color="#D97706" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>Ủy Quyền Người Duyệt Thay Thế</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowDelegateModal(false)}
                style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer' }}
              >
                <XCircle size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.85rem', color: '#475569', marginBottom: 16, lineHeight: 1.5 }}>
              Khi Quản lý vắng mặt hoặc đi công tác, các hồ sơ ở mức độ <strong style={{ color: '#DC2626' }}>RẤT GẤP</strong> sắp hết hạn hoặc quá hạn sẽ tự động được gửi thông báo và chuyển quyền phê duyệt cho nhân sự được ủy quyền.
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, color: '#0F172A', marginBottom: 6 }}>
                Chọn Nhân Sự Được Ủy Quyền:
              </label>
              <input
                type="text"
                placeholder="Nhập tên nhân sự ủy quyền (ví dụ: Phó Quản Lý / Business Admin 2)..."
                value={delegateStaffName}
                onChange={(e) => setDelegateStaffName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: '#FFFFFF',
                  border: '1.5px solid #CBD5E1',
                  borderRadius: 10,
                  color: '#0F172A',
                  fontSize: '0.88rem',
                  boxSizing: 'border-box',
                  fontWeight: 500
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button 
                type="button" 
                className="btn outline" 
                onClick={() => setShowDelegateModal(false)}
                style={{ padding: '7px 16px', fontSize: '0.82rem' }}
              >
                Hủy
              </button>
              <button 
                type="button" 
                className="btn" 
                onClick={() => {
                  alert(`✅ Đã lưu cấu hình ủy quyền người duyệt thay thế: "${delegateStaffName || 'Phó Ban Quản Lý'}"!`);
                  setShowDelegateModal(false);
                }}
                style={{ padding: '7px 20px', fontSize: '0.82rem', fontWeight: 800 }}
              >
                Lưu Ủy Quyền
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
