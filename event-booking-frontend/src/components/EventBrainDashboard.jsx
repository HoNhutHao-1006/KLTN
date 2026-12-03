import React, { useState, useEffect, useCallback } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import { 
  ArrowLeft, Calendar, MapPin, AlertCircle, DollarSign, PieChart, TrendingUp, Users, 
  CheckCircle, FileText, Activity, Clock, Star, MessageSquare, AlertTriangle, ShieldAlert, FileSearch, ChevronRight
} from 'lucide-react';

const TRANSITION_LIFECYCLE = `
  mutation TransitionLifecycle($eventId: ID!, $toStatus: String!, $reason: String) {
    transitionEventLifecycle(eventId: $eventId, toStatus: $toStatus, reason: $reason) {
      id
      lifecycleStatus
      completionPercent
    }
  }
`;

const GET_EVENT_AUDIT_LOGS = `
  query GetEventAuditLogs($eventId: ID!) {
    getEventAuditLogs(eventId: $eventId) {
      id
      userName
      userRole
      action
      oldValue
      newValue
      reason
      createdAt
    }
  }
`;

const AuditLogsModal = ({ eventId, onClose }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetchGraphQL(GET_EVENT_AUDIT_LOGS, { eventId })
      .then(res => {
        if (mounted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch(err => {
        if (mounted) {
          setError(err);
          setLoading(false);
        }
      });
    return () => { mounted = false; };
  }, [eventId]);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', justifyContent: 'center', alignItems: 'center' }} onClick={onClose}>
      <div style={{ background: 'var(--surface)', padding: 24, borderRadius: 16, width: '90%', maxWidth: 900, maxHeight: '80vh', overflowY: 'auto', border: '1px solid var(--border)' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-primary)' }}><FileSearch /> Nhật Ký Kiểm Toán (Audit Trail)</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 'bold' }}>✕</button>
        </div>
        
        {loading ? <div style={{ textAlign: 'center', padding: 20 }}><Activity className="spinner" size={24} /> Đang tải nhật ký...</div> : 
         error ? <p style={{ color: '#ef4444', padding: 20 }}>Lỗi tải nhật ký: {error.message}</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '10px 8px' }}>Thời gian</th>
                <th style={{ padding: '10px 8px' }}>Người thực hiện (Role)</th>
                <th style={{ padding: '10px 8px' }}>Hành động</th>
                <th style={{ padding: '10px 8px' }}>Trước / Sau</th>
                <th style={{ padding: '10px 8px' }}>Lý do</th>
              </tr>
            </thead>
            <tbody>
              {data?.getEventAuditLogs?.length > 0 ? data.getEventAuditLogs.map(log => (
                <tr key={log.id} style={{ borderBottom: '1px solid var(--canvas)' }}>
                  <td style={{ padding: '12px 8px' }}>{new Date(Number(log.createdAt)).toLocaleString('vi-VN')}</td>
                  <td style={{ padding: '12px 8px', fontWeight: 500 }}>{log.userName}<br/><span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{log.userRole}</span></td>
                  <td style={{ padding: '12px 8px', fontWeight: 600, color: 'var(--spotlight)' }}>{log.action}</td>
                  <td style={{ padding: '12px 8px' }}>
                    {log.oldValue && <div style={{ color: '#ef4444', fontSize: '0.8rem', background: 'rgba(239, 68, 68, 0.1)', padding: '2px 4px', borderRadius: 4, marginBottom: 4 }}>Cũ: {log.oldValue}</div>}
                    {log.newValue && <div style={{ color: '#10b981', fontSize: '0.8rem', background: 'rgba(16, 185, 129, 0.1)', padding: '2px 4px', borderRadius: 4 }}>Mới: {log.newValue}</div>}
                  </td>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)', maxWidth: 200, wordWrap: 'break-word' }}>{log.reason || '—'}</td>
                </tr>
              )) : (
                <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>Không có lịch sử thay đổi.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const GET_EVENT_BRAIN_DASHBOARD = `
  query GetEventBrainDashboard($eventId: ID!) {
    getEventBrainDashboard(eventId: $eventId) {
      event { 
        id title date location status eventType lifecycleStatus contractValue 
        budgetTotal guestCount venueName salesOwner eventOwner priority completionPercent riskLevel 
      }
      lifecycleStatus
      completionPercent
      budget { 
        totalEstimated totalActual totalVariance utilizationRate 
        items { category estimatedAmount actualAmount variance status } 
      }
      cashflow { totalCashIn totalCashOut netCashflow }
      settlement { 
        contractRevenue totalPaymentsReceived totalActualCost grossProfit 
        grossMargin budgetVariance savings receivableRemaining payableRemaining status 
      }
      staffing { totalRequired totalConfirmed totalCheckedIn totalCheckedOut totalNoShow staffingGap totalPayroll }
      vendorContracts { id vendorName serviceCategory amount deliveryStatus paymentStatus overallRating status }
      incidents { id title severity status resolvedAt }
      changeRequests { id title type budgetImpact status }
      surveySummary { 
        totalSent totalCompleted responseRate avgNPS avgOverallRating 
        npsBreakdown { promoters passives detractors } 
      }
      payments { id type direction amount status dueDate paidDate }
      riskLevel
      pendingTasks
      completedTasks
      totalTasks
      guestCheckedIn
      totalGuests
      attendanceRate
    }
  }
`;

export default function EventBrainDashboard({ eventId, currentUser, onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await fetchGraphQL(GET_EVENT_BRAIN_DASHBOARD, { eventId });
      setData(res);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadData(true);
  }, [loadData]);

  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [transitionError, setTransitionError] = useState('');
  const [transitioning, setTransitioning] = useState(false);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--text-secondary)' }}>
        <Activity className="spinner" size={48} color="var(--spotlight)" />
        <p style={{ marginTop: 16 }}>Đang tải dữ liệu trí tuệ sự kiện...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 24, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: 16, margin: 24 }}>
        <AlertCircle size={32} style={{ marginBottom: 12 }} />
        <h3>Lỗi tải dữ liệu</h3>
        <p>{error.message}</p>
        <button onClick={onBack} style={{ marginTop: 16, padding: '8px 16px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
          Quay lại
        </button>
      </div>
    );
  }

  const db = data?.getEventBrainDashboard;
  if (!db) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>Không tìm thấy thông tin sự kiện.</p>
        <button onClick={onBack} style={{ marginTop: 16, padding: '8px 16px', background: 'var(--surface)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>
          Quay lại
        </button>
      </div>
    );
  }

  const { event, budget, cashflow, settlement, staffing, vendorContracts, incidents, changeRequests, surveySummary } = db;

  const lifecycleStages = [
    'LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONTRACT_PENDING', 
    'CONFIRMED', 'PLANNING', 'PREPARATION', 'READY', 'IN_PROGRESS', 
    'COMPLETED', 'SETTLEMENT', 'CLOSED'
  ];
  const currentStageIndex = lifecycleStages.indexOf(event.lifecycleStatus);
  const nextStage = currentStageIndex >= 0 && currentStageIndex < lifecycleStages.length - 1 ? lifecycleStages[currentStageIndex + 1] : null;

  const handleTransition = async () => {
    if (!nextStage) return;
    const reason = prompt(`Nhập lý do chuyển sang ${nextStage}:`) || 'Tiến trình tự nhiên';
    setTransitioning(true);
    setTransitionError('');
    try {
      await fetchGraphQL(TRANSITION_LIFECYCLE, { eventId, toStatus: nextStage, reason });
      await loadData(false);
    } catch (err) {
      setTransitionError(err.message);
    }
    setTransitioning(false);
  };

  const formatMoney = (v) => v ? v.toLocaleString('vi-VN') + ' đ' : '0 đ';
  const formatDate = (d) => d ? new Date(Number(d)).toLocaleDateString('vi-VN') : '—';
  const formatPercent = (v) => v ? v.toFixed(1) + '%' : '0%';

  const getLifecycleColor = (status) => {
    switch (status) {
      case 'LEAD': case 'QUALIFIED': return 'gray';
      case 'PROPOSAL': case 'NEGOTIATION': return 'blue';
      case 'CONTRACT_PENDING': case 'CONFIRMED': return 'orange';
      case 'PLANNING': case 'PREPARATION': case 'READY': return 'purple';
      case 'IN_PROGRESS': return 'green';
      case 'COMPLETED': case 'SETTLEMENT': return 'teal';
      case 'CLOSED': return 'darkgray';
      default: return 'gray';
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case 'LOW': return '#10b981';
      case 'MEDIUM': return '#f59e0b';
      case 'HIGH': return '#ef4444';
      case 'CRITICAL': return '#b91c1c';
      default: return '#10b981';
    }
  };

  const cardStyle = {
    background: 'var(--surface)',
    borderRadius: 16,
    padding: 24,
    border: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    height: '100%'
  };

  const SectionTitle = ({ icon, title }) => (
    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
      {icon} {title}
    </h3>
  );

  return (
    <div style={{ padding: '0 0 40px 0', color: 'var(--text-primary)', maxWidth: 1400, margin: '0 auto' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, background: 'var(--surface)', padding: 24, borderRadius: 16, border: '1px solid var(--border)' }}>
        <div>
          <button 
            onClick={onBack} 
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: 12, padding: 0 }}
          >
            <ArrowLeft size={16} /> Quay lại
          </button>
          <h1 style={{ margin: '0 0 12px 0', fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: 12 }}>
            {event.title}
          </h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={16} /> {formatDate(event.date)}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={16} /> {event.location}</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, background: `var(--${getLifecycleColor(event.lifecycleStatus)}-soft, rgba(128,128,128,0.2))`, color: `var(--${getLifecycleColor(event.lifecycleStatus)}, gray)` }}>
              Trạng thái: {event.lifecycleStatus}
            </span>
            <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
              Ưu tiên: {event.priority}
            </span>
            <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, background: `${getRiskColor(db.riskLevel)}22`, color: getRiskColor(db.riskLevel) }}>
              Rủi ro: {db.riskLevel}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
            <button 
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--canvas)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '0.85rem' }}
              onClick={() => setShowAuditLogs(true)}
            >
              📜 Nhật Ký Kiểm Toán
            </button>
            {event.lifecycleStatus !== 'CLOSED' && nextStage && (
              <button 
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 16px', borderRadius: 8, border: 'none', background: 'var(--spotlight)', color: '#000', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' }}
                onClick={handleTransition}
                disabled={transitioning}
              >
                {transitioning ? <Activity className="spinner" size={14} /> : <ChevronRight size={14} />} 
                Chuyển sang: {nextStage}
              </button>
            )}
          </div>
          <div style={{ width: 200, marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
              <span>Tiến độ tổng thể</span>
              <span style={{ fontWeight: 'bold', color: 'var(--spotlight)' }}>{db.completionPercent}%</span>
            </div>
            <div style={{ height: 8, background: 'var(--canvas)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', background: 'var(--spotlight)', width: `${db.completionPercent}%`, transition: 'width 0.5s ease' }} />
            </div>
          </div>
        </div>
      </div>

      {transitionError && (
        <div style={{ padding: '12px 20px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', color: '#ef4444', borderRadius: 12, marginBottom: 24, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <AlertCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>Lỗi Chuyển Trạng Thái</div>
            <div style={{ fontSize: '0.9rem', whiteSpace: 'pre-line' }}>{transitionError.replace('GraphQL error: ', '').replace('Network error: ', '')}</div>
          </div>
        </div>
      )}

      {showAuditLogs && <AuditLogsModal eventId={eventId} onClose={() => setShowAuditLogs(false)} />}

      {/* ROW 1: Key Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24, marginBottom: 24 }}>
        <div style={cardStyle}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--spotlight)" /> Giá trị Hợp đồng
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{formatMoney(event.contractValue)}</div>
        </div>
        <div style={cardStyle}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <PieChart size={18} color="#f59e0b" /> Mức dùng Ngân sách
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{formatPercent(budget?.utilizationRate)}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            {formatMoney(budget?.totalActual)} / {formatMoney(budget?.totalEstimated)}
          </div>
        </div>
        <div style={cardStyle}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} color="#10b981" /> Lợi nhuận gộp
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#10b981' }}>{formatMoney(settlement?.grossProfit)}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            Biên lợi nhuận: <strong style={{ color: '#10b981' }}>{formatPercent(settlement?.grossMargin)}</strong>
          </div>
        </div>
        <div style={cardStyle}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="#3b82f6" /> Tỉ lệ tham dự
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{formatPercent(db.attendanceRate)}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            {db.guestCheckedIn} / {db.totalGuests} khách đã check-in
          </div>
        </div>
      </div>

      {/* ROW 2: Financial Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* P&L Summary */}
        <div style={cardStyle}>
          <SectionTitle icon={<DollarSign size={20} color="var(--spotlight)" />} title="Tổng quan P&L (Lãi Lỗ)" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Doanh thu hợp đồng</span>
              <span style={{ fontWeight: 600 }}>{formatMoney(settlement?.contractRevenue)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tổng chi phí thực tế</span>
              <span style={{ fontWeight: 600, color: '#ef4444' }}>{formatMoney(settlement?.totalActualCost)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Lợi nhuận gộp</span>
              <span style={{ fontWeight: 700, color: '#10b981', fontSize: '1.2rem' }}>{formatMoney(settlement?.grossProfit)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Công nợ phải thu còn lại</span>
              <span style={{ fontWeight: 600, color: '#f59e0b' }}>{formatMoney(settlement?.receivableRemaining)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Công nợ phải trả còn lại</span>
              <span style={{ fontWeight: 600, color: '#f59e0b' }}>{formatMoney(settlement?.payableRemaining)}</span>
            </div>
          </div>
        </div>

        {/* Cashflow */}
        <div style={cardStyle}>
          <SectionTitle icon={<Activity size={20} color="#3b82f6" />} title="Dòng tiền (Cashflow)" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: 16, borderRadius: 12 }}>
              <div style={{ color: '#10b981', fontSize: '0.8rem', marginBottom: 4 }}>Tổng Tiền Vào (In)</div>
              <div style={{ color: '#10b981', fontWeight: 700, fontSize: '1.2rem' }}>{formatMoney(cashflow?.totalCashIn)}</div>
            </div>
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: 16, borderRadius: 12 }}>
              <div style={{ color: '#ef4444', fontSize: '0.8rem', marginBottom: 4 }}>Tổng Tiền Ra (Out)</div>
              <div style={{ color: '#ef4444', fontWeight: 700, fontSize: '1.2rem' }}>{formatMoney(cashflow?.totalCashOut)}</div>
            </div>
            <div style={{ background: 'var(--canvas)', padding: 16, borderRadius: 12 }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: 4 }}>Dòng Tiền Thuần</div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '1.2rem' }}>{formatMoney(cashflow?.netCashflow)}</div>
            </div>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <h4 style={{ fontSize: '0.9rem', marginBottom: 12, color: 'var(--text-secondary)' }}>Giao dịch gần đây</h4>
            {db.payments?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {db.payments.map((p, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--canvas)', borderRadius: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: '1.2rem' }}>{p.direction === 'IN' ? '📥' : '📤'}</span>
                      <div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{p.type}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Hạn: {formatDate(p.dueDate)}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 600, color: p.direction === 'IN' ? '#10b981' : '#ef4444' }}>
                        {p.direction === 'IN' ? '+' : '-'}{formatMoney(p.amount)}
                      </div>
                      <span style={{ fontSize: '0.7rem', padding: '2px 6px', borderRadius: 12, background: 'var(--border)' }}>{p.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Chưa có giao dịch.</div>
            )}
          </div>
        </div>
      </div>

      {/* ROW 3: Operations */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.5fr', gap: 24, marginBottom: 24 }}>
        {/* Task Progress */}
        <div style={cardStyle}>
          <SectionTitle icon={<CheckCircle size={20} color="#8b5cf6" />} title="Tiến độ Công việc" />
          <div style={{ textAlign: 'center', margin: 'auto 0' }}>
            <div style={{ fontSize: '3rem', fontWeight: 700, color: '#8b5cf6' }}>
              {db.totalTasks > 0 ? Math.round((db.completedTasks / db.totalTasks) * 100) : 0}%
            </div>
            <div style={{ color: 'var(--text-secondary)', marginTop: 8 }}>
              Hoàn thành {db.completedTasks} / {db.totalTasks} công việc
            </div>
            <div style={{ height: 8, background: 'var(--canvas)', borderRadius: 4, marginTop: 16, overflow: 'hidden' }}>
              <div style={{ height: '100%', background: '#8b5cf6', width: `${db.totalTasks > 0 ? (db.completedTasks / db.totalTasks) * 100 : 0}%` }} />
            </div>
            <div style={{ marginTop: 16, fontSize: '0.9rem', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Clock size={14} /> {db.pendingTasks} việc đang chờ xử lý
            </div>
          </div>
        </div>

        {/* Staffing */}
        <div style={cardStyle}>
          <SectionTitle icon={<Users size={20} color="#ec4899" />} title="Nhân sự (Staffing)" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Yêu cầu / Xác nhận</span>
              <span style={{ fontWeight: 600 }}>{staffing?.totalRequired} / {staffing?.totalConfirmed}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Đã Check-in</span>
              <span style={{ fontWeight: 600, color: '#10b981' }}>{staffing?.totalCheckedIn}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Vắng mặt (No show)</span>
              <span style={{ fontWeight: 600, color: '#ef4444' }}>{staffing?.totalNoShow}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Thiếu hụt (Gap)</span>
              <span style={{ fontWeight: 600, color: staffing?.staffingGap > 0 ? '#ef4444' : 'inherit' }}>{staffing?.staffingGap}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tổng quỹ lương</span>
              <span style={{ fontWeight: 700, color: 'var(--spotlight)' }}>{formatMoney(staffing?.totalPayroll)}</span>
            </div>
          </div>
        </div>

        {/* Budget Breakdown */}
        <div style={cardStyle}>
          <SectionTitle icon={<PieChart size={20} color="#06b6d4" />} title="Chi tiết Ngân sách" />
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '8px 4px' }}>Hạng mục</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Dự toán</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Thực tế</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Chênh lệch</th>
                </tr>
              </thead>
              <tbody>
                {budget?.items?.slice(0, 5).map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--canvas)' }}>
                    <td style={{ padding: '8px 4px' }}>{item.category}</td>
                    <td style={{ padding: '8px 4px', textAlign: 'right' }}>{formatMoney(item.estimatedAmount)}</td>
                    <td style={{ padding: '8px 4px', textAlign: 'right' }}>{formatMoney(item.actualAmount)}</td>
                    <td style={{ padding: '8px 4px', textAlign: 'right', color: item.variance > 0 ? '#ef4444' : '#10b981' }}>
                      {item.variance > 0 ? '+' : ''}{formatMoney(item.variance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {budget?.items?.length > 5 && (
              <div style={{ textAlign: 'center', marginTop: 12, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                ... và {budget.items.length - 5} hạng mục khác
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ROW 4: Vendors & Incidents */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Vendor Contracts */}
        <div style={cardStyle}>
          <SectionTitle icon={<FileText size={20} color="#f97316" />} title="Hợp đồng Nhà cung cấp (Vendors)" />
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '8px 4px' }}>Nhà cung cấp</th>
                  <th style={{ padding: '8px 4px' }}>Dịch vụ</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Giá trị</th>
                  <th style={{ padding: '8px 4px', textAlign: 'center' }}>Thanh toán</th>
                  <th style={{ padding: '8px 4px', textAlign: 'center' }}>Giao hàng</th>
                </tr>
              </thead>
              <tbody>
                {vendorContracts?.length > 0 ? vendorContracts.map((vc) => (
                  <tr key={vc.id} style={{ borderBottom: '1px solid var(--canvas)' }}>
                    <td style={{ padding: '12px 4px', fontWeight: 500 }}>{vc.vendorName}</td>
                    <td style={{ padding: '12px 4px', color: 'var(--text-secondary)' }}>{vc.serviceCategory}</td>
                    <td style={{ padding: '12px 4px', textAlign: 'right', fontWeight: 600 }}>{formatMoney(vc.amount)}</td>
                    <td style={{ padding: '12px 4px', textAlign: 'center' }}>
                      <span style={{ padding: '4px 8px', borderRadius: 12, fontSize: '0.75rem', background: 'var(--canvas)' }}>{vc.paymentStatus}</span>
                    </td>
                    <td style={{ padding: '12px 4px', textAlign: 'center' }}>
                      <span style={{ padding: '4px 8px', borderRadius: 12, fontSize: '0.75rem', background: 'var(--canvas)' }}>{vc.deliveryStatus}</span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>Chưa có hợp đồng nhà cung cấp.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Incidents & Change Requests */}
        <div style={cardStyle}>
          <SectionTitle icon={<ShieldAlert size={20} color="#ef4444" />} title="Sự cố & Thay đổi (Incidents & CR)" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}><AlertTriangle size={14} /> Sự cố phát sinh</h4>
              {incidents?.length > 0 ? incidents.map(inc => (
                <div key={inc.id} style={{ padding: '8px 12px', background: 'var(--canvas)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.9rem' }}>{inc.title}</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <span style={{ fontSize: '0.75rem', padding: '2px 6px', borderRadius: 4, background: inc.severity === 'HIGH' ? '#ef4444' : '#f59e0b', color: '#fff' }}>{inc.severity}</span>
                    <span style={{ fontSize: '0.75rem', padding: '2px 6px', borderRadius: 4, background: 'var(--border)' }}>{inc.status}</span>
                  </div>
                </div>
              )) : <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Không có sự cố nào.</div>}
            </div>

            <div style={{ marginTop: 8 }}>
              <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}><Activity size={14} /> Yêu cầu thay đổi (CR)</h4>
              {changeRequests?.length > 0 ? changeRequests.map(cr => (
                <div key={cr.id} style={{ padding: '8px 12px', background: 'var(--canvas)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.9rem' }}>{cr.title}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '0.8rem', color: cr.budgetImpact > 0 ? '#ef4444' : 'var(--text-secondary)' }}>
                      {cr.budgetImpact > 0 ? `+${formatMoney(cr.budgetImpact)}` : 'Không ảnh hưởng'}
                    </span>
                    <span style={{ fontSize: '0.75rem', padding: '2px 6px', borderRadius: 4, background: 'var(--border)' }}>{cr.status}</span>
                  </div>
                </div>
              )) : <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Không có yêu cầu thay đổi.</div>}
            </div>
          </div>
        </div>
      </div>

      {/* ROW 5: Customer Feedback */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Survey Summary */}
        <div style={cardStyle}>
          <SectionTitle icon={<MessageSquare size={20} color="#10b981" />} title="Đánh giá & Phản hồi (Survey)" />
          {surveySummary?.totalSent > 0 ? (
            <div style={{ display: 'flex', gap: 24, height: '100%', alignItems: 'center' }}>
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Chỉ số NPS</div>
                <div style={{ fontSize: '3rem', fontWeight: 700, color: surveySummary.avgNPS > 0 ? '#10b981' : '#f59e0b' }}>
                  {surveySummary.avgNPS}
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, fontSize: '0.8rem', marginTop: 8 }}>
                  <span style={{ color: '#10b981' }}>{surveySummary.npsBreakdown?.promoters} 😍</span>
                  <span style={{ color: '#f59e0b' }}>{surveySummary.npsBreakdown?.passives} 😐</span>
                  <span style={{ color: '#ef4444' }}>{surveySummary.npsBreakdown?.detractors} 😠</span>
                </div>
              </div>
              <div style={{ flex: 1, borderLeft: '1px solid var(--border)', paddingLeft: 24 }}>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Đánh giá chung</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '1.8rem', fontWeight: 700 }}>{surveySummary.avgOverallRating?.toFixed(1)}</span>
                    <div style={{ display: 'flex', color: '#f59e0b' }}>
                      {[1,2,3,4,5].map(star => <Star key={star} size={16} fill={star <= surveySummary.avgOverallRating ? '#f59e0b' : 'none'} />)}
                    </div>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Tỉ lệ phản hồi</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 600 }}>{formatPercent(surveySummary.responseRate)}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{surveySummary.totalCompleted} / {surveySummary.totalSent} phiếu</div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
              Chưa có dữ liệu khảo sát.
            </div>
          )}
        </div>

        {/* Action Items / Highlights (Placeholder to balance layout) */}
        <div style={{ ...cardStyle, background: 'linear-gradient(145deg, var(--surface) 0%, var(--canvas) 100%)' }}>
          <SectionTitle icon={<Star size={20} color="#f59e0b" />} title="Điểm nhấn Sự kiện (Highlights)" />
          <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--text-primary)', display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.95rem' }}>
            <li>Khách mời check-in đạt <strong style={{ color: 'var(--spotlight)' }}>{formatPercent(db.attendanceRate)}</strong>, một con số rất tích cực.</li>
            <li>Ngân sách đang sử dụng <strong style={{ color: '#10b981' }}>{formatPercent(budget?.utilizationRate)}</strong>, nằm trong ngưỡng an toàn.</li>
            <li>Lợi nhuận gộp tạm tính đạt <strong style={{ color: '#10b981' }}>{formatMoney(settlement?.grossProfit)}</strong> ({formatPercent(settlement?.grossMargin)} biên lợi nhuận).</li>
            {staffing?.staffingGap > 0 && (
              <li style={{ color: '#ef4444' }}>Cảnh báo: Đang thiếu hụt <strong>{staffing.staffingGap}</strong> nhân sự so với yêu cầu.</li>
            )}
            {db.riskLevel === 'HIGH' || db.riskLevel === 'CRITICAL' ? (
              <li style={{ color: '#ef4444' }}>Cảnh báo: Rủi ro sự kiện ở mức <strong>{db.riskLevel}</strong>. Vui lòng kiểm tra các sự cố (Incidents).</li>
            ) : null}
          </ul>
        </div>
      </div>
    </div>
  );
}
