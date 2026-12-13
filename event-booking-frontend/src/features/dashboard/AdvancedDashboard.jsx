import React, { useState, useEffect, useCallback } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import ExecutiveAnalyticsChartsGrid from './ExecutiveAnalyticsCharts';
import EventAiForecastHub from './EventAiForecastHub';
import { BarChart3, AlertTriangle, CheckCircle2, Clock, Cpu, Sliders, ShieldAlert, DollarSign, Ticket, Calendar, MapPin, TrendingUp, Info, X, ChevronRight, RefreshCw, Users, FileText, Check, Eye, HelpCircle, Lock, ArrowUpRight, Layers, Music, Activity, AlertCircle, PieChart, Wallet, Receipt, Scale } from 'lucide-react';

// Format currency VND
const formatVND = (num) => {
  if (num === null || num === undefined) return '0 ₫';
  return Number(num).toLocaleString('vi-VN') + ' ₫';
};

// SVG Interactive Bar Chart for Monthly Revenue
const MonthlyRevenueBarChart = ({ data, isMasked }) => {
  if (!data || data.length === 0) {
    return (
      <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        Chưa có dữ liệu đơn hàng theo tháng
      </div>
    );
  }

  const maxVal = Math.max(...data.map(d => isMasked ? d.ticketsCount : d.revenue), 1);
  const chartHeight = 160;

  return (
    <div style={{ padding: '10px 0' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, height: chartHeight, paddingBottom: 24, borderBottom: '1px solid #E2E8F0', position: 'relative' }}>
        {data.map((item, idx) => {
          const val = isMasked ? item.ticketsCount : item.revenue;
          const heightPercent = Math.max(12, Math.round((val / maxVal) * 100));

          return (
            <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative' }}>
              {/* Tooltip on hover */}
              <div style={{
                position: 'absolute',
                top: -28,
                background: 'var(--raised)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-headline)',
                fontSize: '0.68rem',
                padding: '2px 6px',
                borderRadius: 4,
                fontWeight: 600,
                whiteSpace: 'nowrap'
              }}>
                {isMasked ? `${item.ticketsCount} vé` : `${(item.revenue / 1000000).toFixed(1)}M`}
              </div>

              {/* Bar */}
              <div
                style={{
                  width: '70%',
                  maxWidth: 42,
                  height: `${heightPercent}%`,
                  background: '#2563EB',
                  borderRadius: '6px 6px 0 0',
                  boxShadow: 'none',
                  transition: 'height 0.8s ease'
                }}
              />

              {/* Month Label */}
              <span style={{ position: 'absolute', bottom: -20, fontSize: '0.72rem', color: '#64748B', fontWeight: 600, whiteSpace: 'nowrap' }}>
                {item.month}
              </span>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
        <span>Đơn vị: {isMasked ? 'Số lượng vé' : 'Triệu VNĐ (M)'}</span>
        <span>{data.reduce((s, d) => s + d.ticketsCount, 0)} vé / {data.reduce((s, d) => s + d.ordersCount, 0)} đơn hàng</span>
      </div>
    </div>
  );
};

// SVG Donut Chart for Event Revenue Share
const EventRevenueDonutChart = ({ data, isMasked }) => {
  if (!data || data.length === 0) {
    return (
      <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        Chưa có dữ liệu phân bổ theo show
      </div>
    );
  }

  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#64748B', '#D97706', '#06B6D4'];
  const total = data.reduce((s, d) => s + (isMasked ? d.ticketsSold : d.revenue), 0) || 1;
  let accumulatedPercent = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', padding: '10px 0' }}>
      {/* SVG Donut */}
      <div style={{ width: 130, height: 130, position: 'relative', flexShrink: 0 }}>
        <svg width="130" height="130" viewBox="0 0 42 42">
          <circle cx="21" cy="21" r="15.9" fill="transparent" stroke="#F1F5F9" strokeWidth="6" />
          {data.map((item, idx) => {
            const val = isMasked ? item.ticketsSold : item.revenue;
            const pct = (val / total) * 100;
            const strokeDash = `${pct} ${100 - pct}`;
            const strokeOffset = 100 - accumulatedPercent + 25;
            accumulatedPercent += pct;

            return (
              <circle
                key={idx}
                cx="21"
                cy="21"
                r="15.9"
                fill="transparent"
                stroke={colors[idx % colors.length]}
                strokeWidth="6"
                strokeDasharray={strokeDash}
                strokeDashoffset={strokeOffset}
                style={{ transition: 'stroke-dasharray 0.8s ease' }}
              />
            );
          })}
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>Tổng show</span>
          <span style={{ fontSize: '1.1rem', fontWeight: 600, color: '#0F172A' }}>{data.length}</span>
        </div>
      </div>

      {/* Legend list */}
      <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {data.slice(0, 4).map((item, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, maxWidth: '65%', overflow: 'hidden' }}>
              <div style={{ width: 8, height: 8, borderRadius: 2, background: colors[idx % colors.length], flexShrink: 0 }} />
              <span style={{ color: '#334155', fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                {item.eventTitle}
              </span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontWeight: 600, color: '#0F172A' }}>
                {isMasked ? `${item.ticketsSold} vé` : `${item.percentage}%`}
              </span>
              {!isMasked && (
                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                  {(item.revenue / 1000000).toFixed(1)}M ₫
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function AdvancedDashboard({ currentUser, setView, onSelectEvent, onOpenWorkspace }) {
  const role = (currentUser?.role || 'BUSINESS_ADMINISTRATOR').toUpperCase();
  const userId = currentUser?.id || currentUser?._id || '';

  // State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [overviewData, setOverviewData] = useState(null);
  const [insights, setInsights] = useState([]);
  const [thresholds, setThresholds] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScopeEventId, setSelectedScopeEventId] = useState('ALL');
  const [focusedForecastEventId, setFocusedForecastEventId] = useState('');

  // Modals
  const [activeWhyInsight, setActiveWhyInsight] = useState(null);
  const [dismissingInsight, setDismissingInsight] = useState(null);
  const [dismissReason, setDismissReason] = useState('');
  const [showThresholdModal, setShowThresholdModal] = useState(false);
  const [thresholdForm, setThresholdForm] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // 1. Fetch Overview, Financials & KPIs
  const loadDashboardData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const scopedEventArg = selectedScopeEventId && selectedScopeEventId !== 'ALL' ? selectedScopeEventId : null;
      const overviewRes = await fetchGraphQL(`
        query GetMusicOverview($role: String, $userId: String, $eventId: ID) {
          getMusicEventsDashboardOverview(role: $role, userId: $userId, eventId: $eventId) {
            kpis {
              activeMusicEventsCount
              overdueTasksCount
              pendingApprovalsCount
              ticketsSoldToday
              ticketRevenueToday
              isMaskedForSales
            }
            financialOverview {
              totalGrossRevenue
              totalTicketRevenue
              totalContractValue
              totalDepositConfirmed
              totalCostBudget
              estimatedGrossProfit
              grossProfitMarginPercent
              avgOrderValue
              totalOrdersCount
              totalTicketsSold
              monthlyRevenueTrend {
                month
                revenue
                ordersCount
                ticketsCount
              }
              eventRevenueShare {
                eventId
                eventTitle
                revenue
                ticketsSold
                percentage
              }
              topTicketTiers {
                tierName
                sold
                total
                price
                revenue
                occupancyPercent
              }
              isMaskedForSales
              dailyRevenueOrdersTrend {
                date
                revenue
                ordersCount
                ticketsCount
              }
              channelDistribution {
                channel
                label
                count
                revenue
                percentage
                color
              }
              topItemsByRevenue {
                name
                revenue
                color
              }
              topCustomers {
                customerName
                spentAmount
                color
              }
              peakHoursTrend {
                hour
                ordersCount
                revenue
              }
              dayOfWeekRevenue {
                day
                dayLabel
                revenue
                ordersCount
                color
              }
            }
            urgentActions {
              id
              eventId
              eventTitle
              title
              category
              urgency
              deadline
              actionRoute
              actionLabel
            }
            eventProgressList {
              id
              eventCode
              title
              date
              rawDate
              location
               venueCapacity
              ticketsSold
              ticketRevenue
              daysToDDay
              lifecyclePhase
              readinessScore
              readinessBreakdown {
                permitsScore
                contractsScore
                ticketsScore
                venueScore
                tasksScore
              }
              projectLeadName
              actionRoute
            }
          }
        }
      `, { role, userId, eventId: scopedEventArg });

      if (overviewRes?.getMusicEventsDashboardOverview) {
        const ov = overviewRes.getMusicEventsDashboardOverview;
        setOverviewData(ov);
        if (ov.eventProgressList?.length > 0) {
          setFocusedForecastEventId((prev) => {
            if (scopedEventArg) return scopedEventArg;
            if (prev && ov.eventProgressList.some((e) => e.id === prev)) return prev;
            return ov.eventProgressList[0].id;
          });
        }
      }

      // Fetch AI Insights
      const insightsRes = await fetchGraphQL(`
        query GetAiInsights($role: String, $userId: String, $status: String, $category: String, $eventId: ID) {
          getAiInsights(role: $role, userId: $userId, status: $status, category: $category, eventId: $eventId) {
            id
            insightCode
            eventId
            eventTitle
            category
            severity
            finding
            evidence
            suggestedAction
            actionRoute
            actionPayload
            whyExplanation
            tier1RuleId
            status
            dismissReason
            resolvedBy
            resolvedAt
            targetRoles
            createdAt
          }
        }
      `, { role, userId, status: statusFilter, category: categoryFilter, eventId: scopedEventArg });

      if (insightsRes?.getAiInsights) {
        setInsights(insightsRes.getAiInsights);
      }

      // Fetch Thresholds
      const threshRes = await fetchGraphQL(`
        query {
          getInsightThresholds {
            id
            permitDeadlineDays
            ticketPaceD7Percent
            ticketPaceD14Percent
            shiftMaxOvertimeHours
            costOverrunTolerancePercent
            depositDeadlineDays
            updatedBy
            updatedAt
          }
        }
      `);

      if (threshRes?.getInsightThresholds) {
        setThresholds(threshRes.getInsightThresholds);
        setThresholdForm(threshRes.getInsightThresholds);
      }
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu dashboard:', err);
      showToast('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [role, userId, statusFilter, categoryFilter, selectedScopeEventId]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Navigate handler with eventId
  const handleNavigate = (route, eventId) => {
    if (eventId) {
      localStorage.setItem('selectedEventId', eventId);
      sessionStorage.setItem('activeEventId', eventId);
      if (onSelectEvent) {
        onSelectEvent(eventId);
      }
    }
    if (setView && route) {
      setView(route);
    }
  };

  // Status transitions
  const handleUpdateInsightStatus = async (insightId, newStatus, reason = '') => {
    try {
      const res = await fetchGraphQL(`
        mutation UpdateInsight($id: ID!, $status: String!, $dismissReason: String, $resolvedBy: String) {
          updateAiInsightStatus(id: $id, status: $status, dismissReason: $dismissReason, resolvedBy: $resolvedBy) {
            id
            status
            dismissReason
          }
        }
      `, {
        id: insightId,
        status: newStatus,
        dismissReason: reason,
        resolvedBy: currentUser?.name || 'Quản lý'
      });

      if (res?.updateAiInsightStatus) {
        showToast(
          newStatus === 'RESOLVED'
            ? 'Đã ghi nhận xử lý cảnh báo thành công!'
            : newStatus === 'DISMISSED'
              ? 'Đã bỏ qua cảnh báo thành công.'
              : 'Đã cập nhật trạng thái cảnh báo.'
        );
        loadDashboardData(true);
      }
    } catch (err) {
      console.error('Lỗi cập nhật trạng thái insight:', err);
      showToast('Lỗi khi cập nhật trạng thái.', 'error');
    } finally {
      setDismissingInsight(null);
      setDismissReason('');
    }
  };

  // Save Threshold Config
  const handleSaveThresholds = async (e) => {
    e.preventDefault();
    try {
      const res = await fetchGraphQL(`
        mutation UpdateThresholds($input: InsightThresholdConfigInput!, $updatedBy: String) {
          updateInsightThresholds(input: $input, updatedBy: $updatedBy) {
            id
            permitDeadlineDays
            ticketPaceD7Percent
            ticketPaceD14Percent
            shiftMaxOvertimeHours
            costOverrunTolerancePercent
            depositDeadlineDays
          }
        }
      `, {
        input: {
          permitDeadlineDays: Number(thresholdForm.permitDeadlineDays),
          ticketPaceD7Percent: Number(thresholdForm.ticketPaceD7Percent),
          ticketPaceD14Percent: Number(thresholdForm.ticketPaceD14Percent),
          shiftMaxOvertimeHours: Number(thresholdForm.shiftMaxOvertimeHours),
          costOverrunTolerancePercent: Number(thresholdForm.costOverrunTolerancePercent),
          depositDeadlineDays: Number(thresholdForm.depositDeadlineDays)
        },
        updatedBy: currentUser?.name || 'Quản trị viên'
      });

      if (res?.updateInsightThresholds) {
        setThresholds(res.updateInsightThresholds);
        setShowThresholdModal(false);
        showToast('Đã lưu cấu hình ngưỡng rủi ro Tầng 1 và tính toán lại!');
        loadDashboardData(true);
      }
    } catch (err) {
      console.error('Lỗi lưu cấu hình ngưỡng:', err);
      showToast('Không thể lưu cấu hình ngưỡng.', 'error');
    }
  };

  // Filtered Events
  const filteredEvents = (overviewData?.eventProgressList || []).filter(ev => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      ev.title?.toLowerCase().includes(q) ||
      ev.eventCode?.toLowerCase().includes(q) ||
      ev.location?.toLowerCase().includes(q)
    );
  });

  const kpis = overviewData?.kpis || {
    activeMusicEventsCount: 0,
    overdueTasksCount: 0,
    pendingApprovalsCount: 0,
    ticketsSoldToday: 0,
    ticketRevenueToday: 0,
    isMaskedForSales: role === 'SALES'
  };

  const financials = overviewData?.financialOverview || {
    totalGrossRevenue: 0,
    totalTicketRevenue: 0,
    totalContractValue: 0,
    totalDepositConfirmed: 0,
    totalCostBudget: 0,
    estimatedGrossProfit: 0,
    grossProfitMarginPercent: 0,
    avgOrderValue: 0,
    totalOrdersCount: 0,
    totalTicketsSold: 0,
    monthlyRevenueTrend: [],
    eventRevenueShare: [],
    topTicketTiers: [],
    isMaskedForSales: role === 'SALES'
  };

  const urgentActions = overviewData?.urgentActions || [];

  return (
    <div style={{ padding: '24px 32px', maxWidth: 1440, margin: '0 auto', color: '#1E293B' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 9999,
          background: toastMessage.type === 'error' ? '#EF4444' : '#10B981',
          color: '#fff',
          padding: '12px 20px',
          borderRadius: 10,
          boxShadow: '0 4px 20px rgba(0,0,0,0.18)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontWeight: 600,
          fontSize: '0.9rem',
          animation: 'fadeIn 0.2s ease-in-out'
        }}>
          {toastMessage.type === 'error' ? <AlertCircle size={20} /> : <Check size={20} />}
          <span>{toastMessage.msg}</span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          HEADER COMMAND BAR
          ══════════════════════════════════════════════════════════ */}
      <div style={{
        background: 'var(--ground)',
        border: '1px solid var(--border-default)',
        borderRadius: 12,
        padding: '24px 28px',
        color: 'var(--text-headline)',
        marginBottom: 24,
        position: 'relative'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{
                background: 'var(--raised)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-default)',
                padding: '2px 10px',
                borderRadius: 6,
                fontSize: '0.73rem',
                fontWeight: 500
              }}>
                Lumina EMS · Bảng điều hành sự kiện âm nhạc
              </span>
              <span style={{
                background: 'var(--daylight-soft)',
                color: 'var(--daylight)',
                padding: '2px 10px',
                borderRadius: 6,
                fontSize: '0.73rem',
                fontWeight: 500
              }}>
                Vai trò: {role === 'SALES' ? 'Nhân viên bán vé' : role === 'ORGANIZER' ? 'Nhân viên tổ chức' : role === 'ACCOUNTANT' ? 'Kế toán' : 'Quản lý điều hành'}
              </span>
            </div>

            <h1 style={{ fontSize: '1.5rem', fontWeight: 600, margin: 0, letterSpacing: '-0.015em', display: 'flex', alignItems: 'center', gap: 10 }}>
              <BarChart3 size={22} color="var(--spotlight)" />
              Tổng quan tài chính, doanh thu & AI Insights
            </h1>
            <p style={{ margin: '6px 0 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Dòng tiền thực tế, tổng quan theo từng sự kiện, đánh giá AI & mô hình dự báo bán vé – vận hành đa chiều
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {/* Bộ chọn phạm vi xem: Toàn hệ thống hoặc Tổng quan từng sự kiện */}
            {(overviewData?.eventProgressList?.length > 0) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Phạm vi:</span>
                <select
                  value={selectedScopeEventId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedScopeEventId(val);
                    if (val !== 'ALL') {
                      setFocusedForecastEventId(val);
                    }
                  }}
                  style={{
                    background: 'var(--canvas)',
                    color: 'var(--text-headline)',
                    border: '1px solid var(--border-default)',
                    padding: '8px 12px',
                    borderRadius: 8,
                    fontSize: '0.83rem',
                    fontWeight: 600,
                    maxWidth: 270,
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">Toàn bộ sự kiện âm nhạc ({overviewData.eventProgressList.length})</option>
                  {overviewData.eventProgressList.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      Sự kiện: {ev.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {['BUSINESS_ADMINISTRATOR', 'MANAGER', 'ADMIN', 'EXECUTIVE'].includes(role) && (
              <button
                onClick={() => setShowThresholdModal(true)}
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.2)',
                  padding: '9px 16px',
                  borderRadius: 8,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
              >
                <Sliders size={16} />
                Cấu hình ngưỡng Tầng 1
              </button>
            )}

            <button
              onClick={() => loadDashboardData(true)}
              disabled={refreshing}
              style={{
                background: '#3B82F6',
                color: '#fff',
                border: 'none',
                padding: '9px 18px',
                borderRadius: 8,
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                cursor: refreshing ? 'not-allowed' : 'pointer',
                boxShadow: 'none',
                transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
              }}
            >
              <RefreshCw size={16} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
              {refreshing ? 'Đang cập nhật...' : 'Làm mới số liệu'}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#64748B' }}>
          <RefreshCw size={36} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 16px auto', display: 'block' }} />
          <p style={{ fontWeight: 600, fontSize: '1rem' }}>Đang tính toán số liệu tài chính & dòng tiền từ cơ sở dữ liệu Lumina...</p>
        </div>
      ) : (
        <>
          {/* ══════════════════════════════════════════════════════════
              KHU VỰC 1: TỔNG QUAN TÀI CHÍNH & DÒNG TIỀN (FINANCIAL CARDS)
              ══════════════════════════════════════════════════════════ */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wallet size={20} color="#059669" />
                <h2 style={{ fontSize: '1.18rem', fontWeight: 600, margin: 0, color: 'var(--text-headline)' }}>
                  {selectedScopeEventId !== 'ALL'
                    ? `Tổng quan tài chính riêng: ${overviewData?.eventProgressList?.find(e => e.id === selectedScopeEventId)?.title || 'Sự kiện đã chọn'}`
                    : 'Tổng quan tài chính & dòng tiền âm nhạc'}
                </h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {selectedScopeEventId !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setSelectedScopeEventId('ALL')}
                    style={{
                      background: 'var(--raised)',
                      color: 'var(--text-headline)',
                      border: '1px solid var(--border-default)',
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Xem lại toàn bộ hệ thống
                  </button>
                )}
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Tổng hợp từ Hợp đồng, Đặt cọc Escrow, Đơn hàng thanh toán thực tế
                </span>
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 14
            }}>
              {/* Thẻ 1: Tổng Doanh Thu Gộp */}
              <div style={{
                background: '#fff',
                padding: '18px 20px',
                borderRadius: 14,
                border: '1px solid #E2E8F0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Tổng Doanh Thu Gộp</span>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <DollarSign size={17} color="#059669" />
                  </div>
                </div>
                {financials.isMaskedForSales ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, padding: '4px 0' }}>
                    <Lock size={14} /> Ẩn với vai trò Bán vé
                  </div>
                ) : (
                  <div style={{ fontSize: '1.65rem', fontWeight: 600, color: '#059669' }}>
                    {formatVND(financials.totalGrossRevenue)}
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                  Gồm Vé B2C & Hợp Đồng B2B
                </div>
              </div>

              {/* Thẻ 2: Doanh Thu Vé Concert */}
              <div
                onClick={() => handleNavigate('ticket-management')}
                style={{
                  background: '#fff',
                  padding: '18px 20px',
                  borderRadius: 14,
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  cursor: 'pointer',
                  transition: 'transform 0.15s'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Doanh Thu Bán Vé</span>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Ticket size={17} color="#2563EB" />
                  </div>
                </div>
                {financials.isMaskedForSales ? (
                  <div style={{ fontSize: '1.65rem', fontWeight: 600, color: '#2563EB' }}>
                    {financials.totalTicketsSold.toLocaleString()} <span style={{ fontSize: '0.9rem' }}>vé</span>
                  </div>
                ) : (
                  <div style={{ fontSize: '1.65rem', fontWeight: 600, color: '#2563EB' }}>
                    {formatVND(financials.totalTicketRevenue)}
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                  {financials.totalOrdersCount} đơn đã thanh toán ({financials.totalTicketsSold} vé)
                </div>
              </div>

              {/* Thẻ 3: Giá Trị Hợp Đồng Đối Tác */}
              <div
                onClick={() => {
                  if (!financials.isMaskedForSales) handleNavigate('contracts');
                }}
                style={{
                  background: '#fff',
                  padding: '18px 20px',
                  borderRadius: 14,
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  cursor: financials.isMaskedForSales ? 'default' : 'pointer'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Giá Trị Hợp Đồng</span>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FileText size={17} color="#64748B" />
                  </div>
                </div>
                {financials.isMaskedForSales ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, padding: '4px 0' }}>
                    <Lock size={14} /> Ẩn theo RBAC
                  </div>
                ) : (
                  <div style={{ fontSize: '1.65rem', fontWeight: 600, color: '#64748B' }}>
                    {formatVND(financials.totalContractValue)}
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                  Hợp đồng tổ chức & tài trợ B2B
                </div>
              </div>

              {/* Thẻ 4: Quỹ Ký Quỹ & Cọc Bảo Chứng */}
              <div
                onClick={() => {
                  if (!financials.isMaskedForSales) handleNavigate('deposit-confirm');
                }}
                style={{
                  background: '#fff',
                  padding: '18px 20px',
                  borderRadius: 14,
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  cursor: financials.isMaskedForSales ? 'default' : 'pointer'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Quỹ Cọc Đã Vào (Escrow)</span>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ShieldAlert size={17} color="#D97706" />
                  </div>
                </div>
                {financials.isMaskedForSales ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, padding: '4px 0' }}>
                    <Lock size={14} /> Ẩn theo RBAC
                  </div>
                ) : (
                  <div style={{ fontSize: '1.65rem', fontWeight: 600, color: '#D97706' }}>
                    {formatVND(financials.totalDepositConfirmed)}
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                  Tiền cọc ngân hàng đã đối soát
                </div>
              </div>

              {/* Thẻ 5: Giá Trị Đơn Trung Bình (AOV) */}
              <div style={{
                background: '#fff',
                padding: '18px 20px',
                borderRadius: 14,
                border: '1px solid #E2E8F0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Giá Trị Đơn TB (AOV)</span>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <TrendingUp size={17} color="#475569" />
                  </div>
                </div>
                {financials.isMaskedForSales ? (
                  <div style={{ fontSize: '1.65rem', fontWeight: 600, color: '#0F172A' }}>
                    {(financials.totalTicketsSold / (financials.totalOrdersCount || 1)).toFixed(1)} <span style={{ fontSize: '0.85rem' }}>vé/đơn</span>
                  </div>
                ) : (
                  <div style={{ fontSize: '1.65rem', fontWeight: 600, color: '#0F172A' }}>
                    {formatVND(financials.avgOrderValue)}
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                  Trung bình mỗi giao dịch vé
                </div>
              </div>

              {/* Thẻ 6: Lợi Nhuận Gộp Ước Tính */}
              <div style={{
                background: '#fff',
                padding: '18px 20px',
                borderRadius: 14,
                border: '1px solid #E2E8F0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Biên Lợi Nhuận Gộp</span>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: '#F0FDF4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Scale size={17} color="#16A34A" />
                  </div>
                </div>
                {financials.isMaskedForSales ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, padding: '4px 0' }}>
                    <Lock size={14} /> Ẩn theo RBAC
                  </div>
                ) : (
                  <div style={{ fontSize: '1.65rem', fontWeight: 600, color: '#16A34A' }}>
                    {financials.grossProfitMarginPercent}%
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                  {financials.isMaskedForSales ? 'Bảo mật biên lợi nhuận' : `Lãi gộp: ${formatVND(financials.estimatedGrossProfit)}`}
                </div>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════
              KHU VỰC 1B: TỔNG QUAN CHUYÊN SÂU, ĐÁNH GIÁ & DỰ BÁO AI THEO TỪNG SỰ KIỆN
              ══════════════════════════════════════════════════════════ */}
          <EventAiForecastHub
            events={overviewData?.eventProgressList || []}
            role={role}
            focusedEventId={focusedForecastEventId}
            onChangeFocusedEvent={(eid) => setFocusedForecastEventId(eid)}
            scopedDashboardEventId={selectedScopeEventId}
            onToggleScopeDashboard={(eid) => {
              setSelectedScopeEventId(eid);
              if (eid !== 'ALL') setFocusedForecastEventId(eid);
            }}
            onNavigate={handleNavigate}
            onOpenWorkspace={onOpenWorkspace}
          />

          {/* ══════════════════════════════════════════════════════════
              KHU VỰC 2: HỆ THỐNG 6 BIỂU ĐỒ BÁO CÁO TOÀN DIỆN (EXECUTIVE CHARTS)
              ══════════════════════════════════════════════════════════ */}
          <ExecutiveAnalyticsChartsGrid financials={financials} />

          {/* KHU VỰC PHÂN TÍCH BỔ TRỢ: TỶ LỆ LẤP ĐẦY VÉ & DÒNG TIỀN */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))',
            gap: 20,
            marginBottom: 32
          }}>

            {/* Biểu Đồ 3: Hiệu Suất Bán Hạng Vé (Ticket Tier Progress Bars) */}
            <div style={{
              background: '#fff',
              borderRadius: 16,
              border: '1px solid #E2E8F0',
              padding: '22px 24px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Ticket size={18} color="#64748B" />
                    Tỷ Lệ Lấp Đầy & Hiệu Suất Theo Hạng Vé
                  </h3>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: 2 }}>
                    Số vé đã bán ra so với tổng sức chứa phân khu
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {financials.topTicketTiers.map((tier, idx) => (
                  <div key={idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>{tier.tierName}</span>
                      <span style={{ color: '#64748B' }}>
                        <strong style={{ color: tier.occupancyPercent >= 70 ? '#10B981' : '#3B82F6' }}>{tier.sold.toLocaleString()}</strong> / {tier.total.toLocaleString()} vé ({tier.occupancyPercent}%)
                      </span>
                    </div>
                    <div style={{ width: '100%', height: 7, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{
                        width: `${tier.occupancyPercent}%`,
                        height: '100%',
                        background: tier.occupancyPercent >= 70 ? '#10B981' : tier.occupancyPercent >= 50 ? '#3B82F6' : '#F59E0B',
                        borderRadius: 999,
                        transition: 'width 0.8s ease'
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Biểu Đồ 4: Cân Đối Dòng Tiền & P&L (Waterfall Breakdown) */}
            <div style={{
              background: '#fff',
              borderRadius: 16,
              border: '1px solid #E2E8F0',
              padding: '22px 24px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Receipt size={18} color="#D97706" />
                    Cơ Cấu Dòng Tiền: Doanh Thu vs Dự Toán Chi Phí
                  </h3>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: 2 }}>
                    Cân đối tài chính giữa tổng nguồn thu và chi phí sản xuất
                  </div>
                </div>
              </div>

              {financials.isMaskedForSales ? (
                <div style={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  <Lock size={16} style={{ marginRight: 6 }} /> Báo cáo chi phí được bảo mật theo phân quyền vai trò
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: '#475569' }}>Tổng nguồn thu (Vé + Hợp đồng)</span>
                      <strong style={{ color: '#059669' }}>{formatVND(financials.totalGrossRevenue)}</strong>
                    </div>
                    <div style={{ width: '100%', height: 10, background: '#ECFDF5', borderRadius: 6, overflow: 'hidden' }}>
                      <div style={{ width: '100%', height: '100%', background: '#10B981' }} />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: '#475569' }}>Dự toán chi phí sản xuất sân khấu/AV</span>
                      <strong style={{ color: '#DC2626' }}>{formatVND(financials.totalCostBudget)}</strong>
                    </div>
                    <div style={{ width: '100%', height: 10, background: '#FEE2E2', borderRadius: 6, overflow: 'hidden' }}>
                      <div style={{
                        width: `${financials.totalGrossRevenue > 0 ? Math.min(100, (financials.totalCostBudget / financials.totalGrossRevenue) * 100) : 10}%`,
                        height: '100%',
                        background: '#EF4444'
                      }} />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>Lợi nhuận gộp giữ lại (Gross Profit)</span>
                      <strong style={{ color: '#2563EB' }}>{formatVND(financials.estimatedGrossProfit)}</strong>
                    </div>
                    <div style={{ width: '100%', height: 10, background: '#EFF6FF', borderRadius: 6, overflow: 'hidden' }}>
                      <div style={{
                        width: `${financials.totalGrossRevenue > 0 ? Math.min(100, (financials.estimatedGrossProfit / financials.totalGrossRevenue) * 100) : 90}%`,
                        height: '100%',
                        background: '#3B82F6'
                      }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════
              KHU VỰC 3: THẺ KPI VẬN HÀNH & HÀNG CHỜ
              ══════════════════════════════════════════════════════════ */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 14,
            marginBottom: 28
          }}>
            {/* KPI 1: Sự kiện âm nhạc đang chạy */}
            <div
              onClick={() => {
                const el = document.getElementById('music-events-progress-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              style={{
                background: '#fff',
                padding: '18px 20px',
                borderRadius: 14,
                border: '1px solid #E2E8F0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Sự kiện đang chạy</span>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Music size={17} color="#2563EB" />
                </div>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: '#0F172A' }}>
                {kpis.activeMusicEventsCount}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                Đang vận hành trong chu trình
              </div>
            </div>

            {/* KPI 2: Nhiệm vụ quá hạn */}
            <div
              onClick={() => handleNavigate('assignment-progress')}
              style={{
                background: '#fff',
                padding: '18px 20px',
                borderRadius: 14,
                border: kpis.overdueTasksCount > 0 ? '1px solid #FECACA' : '1px solid #E2E8F0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Nhiệm vụ quá hạn</span>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: kpis.overdueTasksCount > 0 ? '#FEE2E2' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={17} color={kpis.overdueTasksCount > 0 ? '#DC2626' : '#64748B'} />
                </div>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: kpis.overdueTasksCount > 0 ? '#DC2626' : '#0F172A' }}>
                {kpis.overdueTasksCount}
              </div>
              <div style={{ fontSize: '0.72rem', color: kpis.overdueTasksCount > 0 ? '#DC2626' : '#64748B', marginTop: 4 }}>
                {kpis.overdueTasksCount > 0 ? 'Cần xử lý bù tiến độ' : 'Tất cả đúng hạn'}
              </div>
            </div>

            {/* KPI 3: Mục chờ duyệt */}
            <div
              onClick={() => handleNavigate('approvals')}
              style={{
                background: '#fff',
                padding: '18px 20px',
                borderRadius: 14,
                border: kpis.pendingApprovalsCount > 0 ? '1px solid #FED7AA' : '1px solid #E2E8F0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Hồ sơ chờ duyệt</span>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: '#FFEDD5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle2 size={17} color="#D97706" />
                </div>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: kpis.pendingApprovalsCount > 0 ? '#D97706' : '#0F172A' }}>
                {kpis.pendingApprovalsCount}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                Hàng chờ duyệt tập trung
              </div>
            </div>

            {/* KPI 4: Vé bán hôm nay */}
            <div
              onClick={() => handleNavigate('ticket-management')}
              style={{
                background: '#fff',
                padding: '18px 20px',
                borderRadius: 14,
                border: '1px solid #E2E8F0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'none' }}>Vé bán hôm nay</span>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Ticket size={17} color="#64748B" />
                </div>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: '#0F172A' }}>
                {kpis.ticketsSoldToday} <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#64748B' }}>vé</span>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                Giao dịch hoàn tất trong ngày
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════
              KHU VỰC 4: DANH SÁCH "CẦN XỬ LÝ NGAY" (SẮP THEO MỨC KHẨN)
              ══════════════════════════════════════════════════════════ */}
          <div style={{
            background: '#fff',
            borderRadius: 16,
            border: '1px solid #E2E8F0',
            padding: '24px 28px',
            marginBottom: 32,
            boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldAlert size={18} color="#DC2626" />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.18rem', fontWeight: 600, margin: 0, color: '#0F172A' }}>
                    Cần Xử Lý Ngay (Sắp xếp theo mức độ khẩn cấp)
                  </h2>
                  <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: 2 }}>
                    Tự động lọc các nhiệm vụ quá hạn, giấy phép sát ngày diễn và hồ sơ chờ duyệt
                  </div>
                </div>
              </div>
              <span style={{
                background: urgentActions.length > 0 ? '#FEE2E2' : '#EFF6FF',
                color: urgentActions.length > 0 ? '#DC2626' : '#2563EB',
                padding: '4px 12px',
                borderRadius: 999,
                fontSize: '0.8rem',
                fontWeight: 600
              }}>
                {urgentActions.length} mục hành động
              </span>
            </div>

            {urgentActions.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '36px 20px',
                background: '#F8FAFC',
                borderRadius: 12,
                border: '1px dashed #CBD5E1'
              }}>
                <CheckCircle2 size={36} color="#10B981" style={{ margin: '0 auto 10px auto' }} />
                <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.95rem' }}>
                  Hiện tại không có mục nào cần xử lý khẩn cấp!
                </div>
                <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
                  Tất cả giấy phép, nhiệm vụ và phê duyệt của các sự kiện âm nhạc đang được vận hành đúng tiến độ.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {urgentActions.map((item) => {
                  const isCritical = item.urgency === 'CRITICAL';
                  const isHigh = item.urgency === 'HIGH';

                  return (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16,
                        padding: '14px 18px',
                        borderRadius: 10,
                        border: isCritical ? '1px solid #FCA5A5' : isHigh ? '1px solid #FDBA74' : '1px solid #E2E8F0',
                        background: isCritical ? '#FEF2F2' : isHigh ? '#FFF7ED' : '#F8FAFC',
                        flexWrap: 'wrap'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 280 }}>
                        <span style={{
                          background: isCritical ? '#DC2626' : isHigh ? '#EA580C' : '#CA8A04',
                          color: '#fff',
                          padding: '3px 9px',
                          borderRadius: 6,
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          flexShrink: 0
                        }}>
                          {isCritical ? 'RẤT GẤP' : isHigh ? 'ƯU TIÊN CAO' : 'CẦN XỬ LÝ'}
                        </span>

                        <div>
                          <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>
                            {item.eventTitle}
                          </div>
                          <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#0F172A', marginTop: 2 }}>
                            {item.title}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ textAlign: 'right', fontSize: '0.78rem', color: '#64748B' }}>
                          <span style={{ display: 'block', fontWeight: 600 }}>Hạn chót:</span>
                          <span style={{ color: isCritical ? '#DC2626' : '#0F172A', fontWeight: 600 }}>
                            {item.deadline}
                          </span>
                        </div>

                        <button
                          onClick={() => handleNavigate(item.actionRoute, item.eventId)}
                          style={{
                            background: isCritical ? '#DC2626' : isHigh ? '#EA580C' : '#2563EB',
                            color: '#FFFFFF',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: 8,
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            transition: 'background 0.2s, transform 0.1s',
                            boxShadow: isCritical ? '0 2px 6px rgba(220,38,38,0.25)' : isHigh ? '0 2px 6px rgba(234,88,12,0.25)' : '0 2px 6px rgba(37,99,235,0.25)'
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.background = isCritical ? '#B91C1C' : isHigh ? '#C2410C' : '#1D4ED8';
                            e.currentTarget.style.transform = 'translateY(-1px)';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.background = isCritical ? '#DC2626' : isHigh ? '#EA580C' : '#2563EB';
                            e.currentTarget.style.transform = 'translateY(0)';
                          }}
                        >
                          <span style={{ color: 'var(--text-headline)', fontWeight: 600 }}>{item.actionLabel}</span>
                          <ChevronRight size={14} color="#FFFFFF" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ══════════════════════════════════════════════════════════
              KHU VỰC 5: TIẾN ĐỘ TỪNG SỰ KIỆN ÂM NHẠC & ĐIỂM SẴN SÀNG
              ══════════════════════════════════════════════════════════ */}
          <div
            id="music-events-progress-section"
            style={{
              background: 'var(--ground)',
              borderRadius: 12,
              border: '1px solid var(--border-default)',
              padding: '24px 28px',
              marginBottom: 32
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 14 }}>
              <div>
                <h2 style={{ fontSize: '1.12rem', fontWeight: 600, margin: 0, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Activity size={18} color="var(--daylight)" />
                  Tiến độ từng sự kiện âm nhạc & Điểm sẵn sàng (Readiness Score)
                </h2>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Điểm sẵn sàng tính thực tế 100% từ: Giấy phép (20đ) + Hợp đồng/Cọc (20đ) + Vé (20đ) + Mặt bằng (20đ) + Checklist (20đ)
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  type="text"
                  placeholder="Tìm theo tên sự kiện, mã..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: '1px solid var(--border-default)',
                    background: 'var(--canvas)',
                    color: 'var(--text-headline)',
                    fontSize: '0.85rem',
                    width: 240,
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            {filteredEvents.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '40px 20px',
                background: 'var(--canvas)',
                borderRadius: 10,
                border: '1px dashed var(--border-default)'
              }}>
                <Music size={36} color="var(--text-muted)" style={{ margin: '0 auto 10px auto' }} />
                <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>
                  {searchQuery ? 'Không tìm thấy sự kiện âm nhạc phù hợp với từ khóa' : 'Chưa có sự kiện âm nhạc nào trong hệ thống'}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Vui lòng tạo kế hoạch sự kiện mới để bắt đầu theo dõi tiến độ vận hành.
                </div>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                      <th style={{ padding: '12px 14px' }}>Sự kiện âm nhạc</th>
                      <th style={{ padding: '12px 14px' }}>Ngày diễn & Giờ G</th>
                      <th style={{ padding: '12px 14px' }}>Giai đoạn</th>
                      <th style={{ padding: '12px 14px' }}>Điểm sẵn sàng (0–100)</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvents.map((ev) => {
                      const score = ev.readinessScore || 0;
                      const scoreColor = score >= 80 ? 'var(--limelight)' : score >= 50 ? 'var(--warmlight)' : 'var(--redlight)';

                      return (
                        <tr
                          key={ev.id}
                          style={{
                            borderBottom: '1px solid var(--border-subtle)',
                            transition: 'background 0.15s'
                          }}
                        >
                          <td style={{ padding: '14px' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)', fontSize: '0.93rem' }}>
                              {ev.title}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                              <span style={{ fontWeight: 500, fontFamily: 'var(--font-mono)' }}>{ev.eventCode}</span>
                              <span>•</span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <MapPin size={12} /> {ev.location}
                              </span>
                            </div>
                          </td>

                          <td style={{ padding: '14px', whiteSpace: 'nowrap' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)', fontFamily: 'var(--font-mono)', fontSize: '0.84rem' }}>
                              {ev.date}
                            </div>
                            {ev.daysToDDay !== null && (
                              <div style={{ marginTop: 4 }}>
                                <span style={{
                                  display: 'inline-block',
                                  whiteSpace: 'nowrap',
                                  fontSize: '0.73rem',
                                  fontWeight: 500,
                                  padding: '2px 8px',
                                  borderRadius: 6,
                                  background: ev.daysToDDay <= 3 ? 'var(--redlight-soft)' : ev.daysToDDay <= 14 ? 'var(--warmlight-soft)' : 'var(--daylight-soft)',
                                  color: ev.daysToDDay <= 3 ? 'var(--redlight)' : ev.daysToDDay <= 14 ? 'var(--warmlight)' : 'var(--daylight)',
                                  border: `1px solid ${ev.daysToDDay <= 3 ? 'var(--redlight-soft)' : ev.daysToDDay <= 14 ? 'var(--warmlight-soft)' : 'var(--daylight-soft)'}`
                                }}>
                                  {ev.daysToDDay === 0 ? 'Hôm nay D-Day' : ev.daysToDDay > 0 ? `D-${ev.daysToDDay} ngày` : `Đã diễn ra (${Math.abs(ev.daysToDDay)}d)`}
                                </span>
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '14px' }}>
                            <span style={{
                              fontSize: '0.76rem',
                              fontWeight: 500,
                              background: 'var(--raised)',
                              border: '1px solid var(--border-default)',
                              color: 'var(--text-headline)',
                              padding: '4px 10px',
                              borderRadius: 6,
                              display: 'inline-block',
                              whiteSpace: 'nowrap'
                            }}>
                              {ev.lifecyclePhase}
                            </span>
                          </td>

                          <td style={{ padding: '14px', minWidth: 220 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                              <span style={{ fontSize: '0.9rem', fontWeight: 600, color: scoreColor, fontFamily: 'var(--font-mono)' }}>
                                {score}/100 điểm
                              </span>
                              <span style={{
                                fontSize: '0.74rem',
                                fontWeight: 500,
                                color: scoreColor,
                                background: score >= 80 ? 'var(--limelight-soft)' : score >= 50 ? 'var(--warmlight-soft)' : 'var(--redlight-soft)',
                                padding: '2px 8px',
                                borderRadius: 6,
                                whiteSpace: 'nowrap'
                              }}>
                                {score >= 80 ? 'Sẵn sàng cao' : score >= 50 ? 'Đang hoàn thiện' : 'Cần bổ sung'}
                              </span>
                            </div>
                            {/* Progress bar */}
                            <div style={{ width: '100%', height: 6, background: 'var(--raised)', borderRadius: 999, overflow: 'hidden' }}>
                              <div style={{
                                width: `${score}%`,
                                height: '100%',
                                background: scoreColor,
                                borderRadius: 999,
                                transition: 'width 0.4s ease'
                              }} />
                            </div>
                            {/* Score breakdown tooltip text */}
                            {ev.readinessBreakdown && (
                              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 500, marginTop: 6, lineHeight: 1.4, fontFamily: 'var(--font-mono)' }}>
                                GP: {ev.readinessBreakdown.permitsScore}/20 · HĐ: {ev.readinessBreakdown.contractsScore}/20 · Vé: {ev.readinessBreakdown.ticketsScore}/20 · ĐĐ: {ev.readinessBreakdown.venueScore}/20 · CL: {ev.readinessBreakdown.tasksScore}/20
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setFocusedForecastEventId(ev.id);
                                  const el = document.getElementById('per-event-ai-forecast-hub');
                                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }}
                                style={{
                                  padding: '6px 12px',
                                  minHeight: 34,
                                  borderRadius: 8,
                                  fontSize: '0.8rem',
                                  fontWeight: 600,
                                  background: focusedForecastEventId === ev.id ? 'rgba(59, 130, 246, 0.16)' : 'var(--raised)',
                                  color: focusedForecastEventId === ev.id ? '#60A5FA' : 'var(--text-headline)',
                                  border: focusedForecastEventId === ev.id ? '1px solid #3B82F6' : '1px solid var(--border-default)',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                <Cpu size={13} />
                                <span>Dự báo AI</span>
                              </button>

                              <button
                                className="btn outline"
                                onClick={() => {
                                  if (onOpenWorkspace) {
                                    onOpenWorkspace(ev.id);
                                  } else {
                                    handleNavigate('event-plans', ev.id);
                                  }
                                }}
                                style={{
                                  padding: '6px 14px',
                                  minHeight: 34,
                                  borderRadius: 8,
                                  fontSize: '0.82rem',
                                  fontWeight: 500,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                <span>Vào Workspace</span>
                                <ArrowUpRight size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ══════════════════════════════════════════════════════════
              KHU VỰC 6: AI INSIGHTS 2 TẦNG (TẦNG 1: QUY TẮC + TẦNG 2: AI)
              ══════════════════════════════════════════════════════════ */}
          <div style={{
            background: '#fff',
            borderRadius: 16,
            border: '1px solid #E2E8F0',
            padding: '24px 28px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 8, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Cpu size={20} color="#D97706" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: '#0F172A' }}>
                      AI Insights & Radar Điều Hành 2 Tầng (Lumina Engine)
                    </h2>
                    <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: 2 }}>
                      Tầng 1: Backend tính toán toán học từ ngưỡng cấu hình • Tầng 2: AI diễn giải & gợi ý hành động chính xác
                    </div>
                  </div>
                </div>
              </div>

              {/* Status & Category Tabs */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {/* Category selector */}
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 8,
                    border: '1px solid #CBD5E1',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    outline: 'none',
                    background: '#fff'
                  }}
                >
                  <option value="ALL">Tất cả phân loại</option>
                  <option value="PERMIT">Giấy phép Sở VHTT</option>
                  <option value="TICKETING">Vé & Tốc độ bán</option>
                  <option value="WORKFORCE">Nhân sự & Ca kíp</option>
                  {!financials.isMaskedForSales && <option value="FINANCE">Chi phí & Ngân sách</option>}
                </select>

                {/* Status selector */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 8,
                    border: '1px solid #CBD5E1',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    outline: 'none',
                    background: '#fff'
                  }}
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="NEW">Mới (Chưa xem)</option>
                  <option value="VIEWED">Đã xem</option>
                  <option value="RESOLVED">Đã xử lý (Resolved)</option>
                  <option value="DISMISSED">Đã bỏ qua (Dismissed)</option>
                </select>
              </div>
            </div>

            {insights.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '48px 24px',
                background: '#F8FAFC',
                borderRadius: 12,
                border: '1px dashed #CBD5E1'
              }}>
                <Cpu size={40} color="#64748B" style={{ margin: '0 auto 12px auto' }} />
                <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '1rem' }}>
                  Chưa phát hiện rủi ro vượt ngưỡng cảnh báo
                </div>
                <div style={{ fontSize: '0.84rem', color: '#64748B', marginTop: 4, maxWidth: 520, margin: '6px auto 0 auto' }}>
                  Hệ thống Radar 2 tầng đang giám sát liên tục theo cấu hình ngưỡng hiện tại (Giấy phép: {thresholds?.permitDeadlineDays || 14} ngày, Tốc độ bán vé D-7: {thresholds?.ticketPaceD7Percent || 50}%, Làm thêm giờ: {thresholds?.shiftMaxOvertimeHours || 4}h).
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
                {insights.map((ins) => {
                  const isCritical = ins.severity === 'CRITICAL';
                  const isHigh = ins.severity === 'HIGH';
                  const isResolved = ins.status === 'RESOLVED';
                  const isDismissed = ins.status === 'DISMISSED';

                  return (
                    <div
                      key={ins.id}
                      style={{
                        borderRadius: 14,
                        border: isCritical ? '1px solid #FCA5A5' : isHigh ? '1px solid #FED7AA' : '1px solid #E2E8F0',
                        background: isResolved ? '#F8FAFC' : isDismissed ? '#F1F5F9' : '#fff',
                        padding: '20px 22px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                        opacity: isResolved || isDismissed ? 0.75 : 1,
                        transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
                      }}
                    >
                      {/* Top bar: Code, Severity, Category, Status */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            background: isCritical ? '#DC2626' : isHigh ? '#EA580C' : '#CA8A04',
                            color: '#fff',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: '0.7rem',
                            fontWeight: 600
                          }}>
                            {ins.severity}
                          </span>

                          <span style={{
                            background: '#EFF6FF',
                            color: '#1D4ED8',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: '0.72rem',
                            fontWeight: 600
                          }}>
                            {ins.category === 'PERMIT' ? 'Giấy Phép Sở VHTT' : ins.category === 'TICKETING' ? 'Vé & Doanh Thu' : ins.category === 'WORKFORCE' ? 'Nhân Sự Hiện Trường' : 'Tài Chính & Chi Phí'}
                          </span>

                          <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
                            Mã: {ins.insightCode}
                          </span>
                        </div>

                        {/* Status Badge */}
                        <div>
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: 6,
                            background: isResolved ? '#DCFCE7' : isDismissed ? '#E2E8F0' : ins.status === 'VIEWED' ? '#FEF3C7' : '#EFF6FF',
                            color: isResolved ? '#15803D' : isDismissed ? '#475569' : ins.status === 'VIEWED' ? '#B45309' : '#1D4ED8'
                          }}>
                            {isResolved ? '✓ ĐÃ XỬ LÝ' : isDismissed ? '✕ ĐÃ BỎ QUA' : ins.status === 'VIEWED' ? 'ĐÃ XEM' : 'MỚI'}
                          </span>
                        </div>
                      </div>

                      {/* Event Title */}
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#3B82F6', marginBottom: 4 }}>
                        {ins.eventTitle}
                      </div>

                      {/* Finding */}
                      <div style={{ fontSize: '1.02rem', fontWeight: 600, color: '#0F172A', marginBottom: 8, lineHeight: 1.4 }}>
                        {ins.finding}
                      </div>

                      {/* Evidence */}
                      <div style={{
                        background: '#F8FAFC',
                        borderRadius: 8,
                        padding: '10px 14px',
                        borderLeft: '3px solid #3B82F6',
                        fontSize: '0.82rem',
                        color: '#334155',
                        marginBottom: 14,
                        lineHeight: 1.5
                      }}>
                        <strong style={{ color: '#0F172A' }}>Bằng chứng & Số liệu:</strong> {ins.evidence}
                      </div>

                      {/* Action & Dismiss Details if resolved */}
                      {isDismissed && ins.dismissReason && (
                        <div style={{ fontSize: '0.75rem', color: '#64748B', fontStyle: 'italic', marginBottom: 12 }}>
                          Lý do bỏ qua: "{ins.dismissReason}" (bởi {ins.resolvedBy || 'Quản lý'})
                        </div>
                      )}

                      {/* Footer Action Buttons */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingTop: 10, borderTop: '1px solid #F1F5F9' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            onClick={() => handleNavigate(ins.actionRoute, ins.eventId)}
                            style={{
                              background: '#2563EB',
                              color: '#FFFFFF',
                              border: 'none',
                              padding: '8px 16px',
                              borderRadius: 8,
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              boxShadow: 'none',
                              transition: 'background 0.2s'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.background = '#1D4ED8'}
                            onMouseOut={(e) => e.currentTarget.style.background = '#2563EB'}
                          >
                            <span style={{ color: 'var(--text-headline)', fontWeight: 600 }}>Hành động: {ins.suggestedAction}</span>
                            <ArrowUpRight size={14} color="#FFFFFF" />
                          </button>

                          <button
                            onClick={() => setActiveWhyInsight(ins)}
                            style={{
                              background: '#F8FAFC',
                              color: '#3B82F6',
                              border: '1px solid #BFDBFE',
                              padding: '8px 12px',
                              borderRadius: 8,
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6
                            }}
                            onMouseOver={(e) => e.currentTarget.style.background = '#EFF6FF'}
                            onMouseOut={(e) => e.currentTarget.style.background = '#F8FAFC'}
                          >
                            <HelpCircle size={15} />
                            Vì sao có cảnh báo này?
                          </button>
                        </div>

                        {!isResolved && !isDismissed && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {ins.status === 'NEW' && (
                              <button
                                onClick={() => handleUpdateInsightStatus(ins.id, 'VIEWED')}
                                style={{
                                  background: 'transparent',
                                  color: '#64748B',
                                  border: '1px solid #CBD5E1',
                                  padding: '6px 10px',
                                  borderRadius: 6,
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                Đánh dấu đã xem
                              </button>
                            )}

                            <button
                              onClick={() => handleUpdateInsightStatus(ins.id, 'RESOLVED')}
                              style={{
                                background: '#10B981',
                                color: '#fff',
                                border: 'none',
                                padding: '6px 12px',
                                borderRadius: 6,
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 4
                              }}
                            >
                              <Check size={13} />
                              Đã xử lý xong
                            </button>

                            <button
                              onClick={() => setDismissingInsight(ins)}
                              style={{
                                background: 'transparent',
                                color: '#EF4444',
                                border: '1px solid #FCA5A5',
                                padding: '6px 10px',
                                borderRadius: 6,
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              Bỏ qua...
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL: "VÌ SAO CÓ CẢNH BÁO NÀY?"
          ══════════════════════════════════════════════════════════ */}
      {activeWhyInsight && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 16,
            maxWidth: 580,
            width: '100%',
            padding: '28px 30px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <button
              onClick={() => setActiveWhyInsight(null)}
              style={{
                position: 'absolute',
                top: 18,
                right: 18,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#64748B'
              }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HelpCircle size={22} color="#2563EB" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: '#0F172A' }}>
                  Cơ Chế Đánh Giá & Lý Do Kích Hoạt Cảnh Báo
                </h3>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                  Mã: {activeWhyInsight.insightCode} • Quy tắc Tầng 1: {activeWhyInsight.tier1RuleId}
                </div>
              </div>
            </div>

            <div style={{ background: '#F8FAFC', borderRadius: 10, padding: '14px 16px', marginBottom: 16, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0F172A', marginBottom: 4 }}>
                Phát hiện thực tế:
              </div>
              <div style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.45 }}>
                {activeWhyInsight.finding}
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0F172A', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={16} color="#64748B" />
                Giải thích căn cứ từ bảng ngưỡng cấu hình:
              </div>
              <p style={{ fontSize: '0.86rem', color: '#334155', lineHeight: 1.5, background: '#EFF6FF', padding: '12px 14px', borderRadius: 8, margin: 0 }}>
                {activeWhyInsight.whyExplanation}
              </p>
            </div>

            <div style={{ background: '#ECFDF5', borderRadius: 8, padding: '10px 14px', marginBottom: 20, borderLeft: '3px solid #10B981', fontSize: '0.78rem', color: '#065F46' }}>
              <strong>Nguyên tắc 2 Tầng:</strong> Toàn bộ số liệu trên được tính toán tự động từ cơ sở dữ liệu thật của Lumina EMS. AI chỉ giữ vai trò tổng hợp, phân tích mức độ ưu tiên và tuyệt đối không tự bịa đặt hay làm sai lệch con số.
            </div>

            <div style={{ textAlign: 'right' }}>
              <button
                onClick={() => setActiveWhyInsight(null)}
                style={{
                  background: 'var(--ground)',
                  color: '#fff',
                  border: 'none',
                  padding: '9px 20px',
                  borderRadius: 8,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL: "BỎ QUA CẢNH BÁO" (KÈM LÝ DO BẮT BUỘC)
          ══════════════════════════════════════════════════════════ */}
      {dismissingInsight && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 16,
            maxWidth: 480,
            width: '100%',
            padding: '24px 26px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <button
              onClick={() => setDismissingInsight(null)}
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#64748B'
              }}
            >
              <X size={18} />
            </button>

            <h3 style={{ margin: '0 0 10px 0', fontSize: '1.1rem', fontWeight: 600, color: '#0F172A' }}>
              Bỏ Qua Cảnh Báo Điều Hành
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '0 0 16px 0' }}>
              Để đảm bảo tính minh bạch kiểm toán (Audit Trail), vui lòng nhập lý do quyết định bỏ qua cảnh báo này:
            </p>

            <div style={{ marginBottom: 16 }}>
              <textarea
                rows={3}
                placeholder="Ví dụ: Đã có thỏa thuận phụ lục hợp đồng bằng văn bản riêng; đối tác xin nộp giấy phép trực tiếp tại Sở..."
                value={dismissReason}
                onChange={(e) => setDismissReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  fontSize: '0.85rem',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setDismissingInsight(null)}
                style={{
                  background: 'transparent',
                  border: '1px solid #CBD5E1',
                  color: '#475569',
                  padding: '8px 14px',
                  borderRadius: 8,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Hủy bỏ
              </button>
              <button
                disabled={!dismissReason.trim()}
                onClick={() => handleUpdateInsightStatus(dismissingInsight.id, 'DISMISSED', dismissReason)}
                style={{
                  background: dismissReason.trim() ? '#EF4444' : '#CBD5E1',
                  border: 'none',
                  color: '#fff',
                  padding: '8px 18px',
                  borderRadius: 8,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: dismissReason.trim() ? 'pointer' : 'not-allowed'
                }}
              >
                Xác nhận bỏ qua
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL: CẤU HÌNH NGƯỠNG RỦI RO TẦNG 1 (KHÔNG HARDCODE)
          ══════════════════════════════════════════════════════════ */}
      {showThresholdModal && thresholdForm && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15,23,42,0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}>
          <form
            onSubmit={handleSaveThresholds}
            style={{
              background: '#fff',
              borderRadius: 16,
              maxWidth: 560,
              width: '100%',
              padding: '28px 30px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
              position: 'relative',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <button
              type="button"
              onClick={() => setShowThresholdModal(false)}
              style={{
                position: 'absolute',
                top: 18,
                right: 18,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#64748B'
              }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Sliders size={20} color="#2563EB" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600, color: '#0F172A' }}>
                  Cấu Hình Ngưỡng Rủi Ro Tầng 1
                </h3>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                  Lưu trữ tập trung trong bảng CSDL • Backend dùng tính toán toán học xác định
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                  Hạn nộp giấy phép Sở VHTT (Số ngày trước D-Day):
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={thresholdForm.permitDeadlineDays}
                  onChange={(e) => setThresholdForm({ ...thresholdForm, permitDeadlineDays: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                  required
                />
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                  Mặc định: 14 ngày. Cảnh báo sẽ kích hoạt nếu còn dưới số ngày này mà giấy phép chưa được duyệt.
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                  Tỷ lệ bán vé tối thiểu tại mốc D-7 (%):
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={thresholdForm.ticketPaceD7Percent}
                  onChange={(e) => setThresholdForm({ ...thresholdForm, ticketPaceD7Percent: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                  required
                />
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                  Mặc định: 50%. Cảnh báo đỏ kích hoạt nếu tỷ lệ lấp đầy dưới mức này tại D-7.
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                  Tỷ lệ bán vé tối thiểu tại mốc D-14 (%):
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={thresholdForm.ticketPaceD14Percent}
                  onChange={(e) => setThresholdForm({ ...thresholdForm, ticketPaceD14Percent: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                  required
                />
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                  Mặc định: 30%. Cảnh báo vàng kích hoạt nếu tốc độ bán vé mốc 2 tuần chậm.
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                  Giới hạn số giờ làm thêm tối đa / ca trực (Giờ OT):
                </label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={thresholdForm.shiftMaxOvertimeHours}
                  onChange={(e) => setThresholdForm({ ...thresholdForm, shiftMaxOvertimeHours: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                  required
                />
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                  Mặc định: 4 giờ. Đảm bảo tuân thủ Luật Lao động và sức khỏe kỹ thuật viên/an ninh.
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                  Dung sai chi phí thực tế vượt dự toán ban đầu (%):
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={thresholdForm.costOverrunTolerancePercent}
                  onChange={(e) => setThresholdForm({ ...thresholdForm, costOverrunTolerancePercent: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                  required
                />
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                  Mặc định: 5%. Nếu chi phí thực tế vượt quá 5% dự toán, hệ thống kích hoạt cảnh báo vượt chi.
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                  Hạn chót thu cọc đối tác sau khi ký hợp đồng (Ngày):
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={thresholdForm.depositDeadlineDays}
                  onChange={(e) => setThresholdForm({ ...thresholdForm, depositDeadlineDays: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                  required
                />
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                  Mặc định: 3 ngày. Sau 3 ngày chưa nhận cọc, hệ thống kích hoạt rủi ro hợp đồng.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setShowThresholdModal(false)}
                style={{
                  background: 'transparent',
                  border: '1px solid #CBD5E1',
                  color: '#475569',
                  padding: '9px 16px',
                  borderRadius: 8,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Đóng
              </button>
              <button
                type="submit"
                style={{
                  background: '#2563EB',
                  border: 'none',
                  color: '#fff',
                  padding: '9px 20px',
                  borderRadius: 8,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: 'none'
                }}
              >
                Lưu cấu hình ngưỡng & Kích hoạt lại
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
