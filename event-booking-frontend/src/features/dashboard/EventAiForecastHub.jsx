import React, { useState, useEffect, useCallback } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import {
  Cpu, TrendingUp, Ticket, Users, Wallet, ShieldAlert, CheckCircle2,
  RefreshCw, ArrowUpRight, MapPin, Calendar, Activity, Lock, AlertTriangle, Scale, Layers
} from 'lucide-react';

const formatVND = (num) => {
  if (num === null || num === undefined) return '0 ₫';
  return Number(num).toLocaleString('vi-VN') + ' ₫';
};

const EVENT_FORECAST_QUERY = `
  query GetEventAiForecast($eventId: ID!, $role: String, $refreshAi: Boolean) {
    getEventAiForecastAndEvaluation(eventId: $eventId, role: $role, refreshAi: $refreshAi) {
      generatedAt
      eventSummary {
        eventId
        eventCode
        title
        date
        daysToDDay
        isPastEvent
        location
        lifecyclePhase
        pricingModelLabel
        readinessScore
        readinessBreakdown {
          permitsScore
          contractsScore
          ticketsScore
          venueScore
          tasksScore
        }
        totalCapacity
        ticketsSold
        occupancyPercent
        ordersCount
        ticketRevenue
        contractValue
        depositConfirmed
        estimatedCostBudget
        currentGrossRevenue
        currentGrossProfit
        currentMarginPercent
        permitsApproved
        tasksCompletedCount
        tasksTotalCount
        overdueTasksCount
        assignedShiftsCount
        isMaskedForSales
      }
      ticketSalesForecast {
        dailyVelocity
        surgeMultiplier
        remainingDays
        projectedSoldConservative
        projectedSoldBase
        projectedSoldOptimistic
        projectedOccupancyConservativePercent
        projectedOccupancyBasePercent
        projectedOccupancyOptimisticPercent
        projectedRevenueConservative
        projectedRevenueBase
        projectedRevenueOptimistic
        sellOutProbabilityPercent
        estimatedDaysToSellOut
        demandMomentumLabel
        tierForecasts {
          tierName
          price
          sold
          total
          occupancyPercent
          projectedSold
          projectedOccupancyPercent
          tierStatus
        }
      }
      attendanceAndGateForecast {
        predictedNoShowRatePercent
        expectedActualAttendance
        checkedInActual
        peakArrivalWindow
        peakCheckinPerMinute
        recommendedQrLanes
        recommendedCateringUnits
      }
      financialAndBreakEvenForecast {
        weightedAvgTicketPrice
        breakEvenTickets
        currentBreakEvenPercent
        breakEvenProgressPercent
        willReachBreakEven
        projectedTotalGrossRevenue
        projectedFinalCost
        projectedGrossProfit
        projectedMarginPercent
        costOverrunRiskPercent
      }
      workforceAndRiskForecast {
        recommendedCheckinStaff
        recommendedSecurityStaff
        recommendedTechnicalStaff
        totalRecommendedStaff
        assignedShiftsCount
        staffingGap
        operationalRiskScore
        riskLevelLabel
      }
      aiEvaluation {
        overallHealthScore
        ratingLabel
        aiEngineSource
        executiveSummary
        ticketOutlookNarrative
        strengths
        risksAndBottlenecks
        recommendedActions {
          priority
          title
          detail
          targetRoute
          actionLabel
        }
      }
    }
  }
`;

export default function EventAiForecastHub({
  events = [],
  role = 'BUSINESS_ADMINISTRATOR',
  focusedEventId,
  onChangeFocusedEvent,
  scopedDashboardEventId,
  onToggleScopeDashboard,
  onNavigate,
  onOpenWorkspace
}) {
  const activeEventId = focusedEventId || events[0]?.id || '';
  const [forecastData, setForecastData] = useState(null);
  const [loadingForecast, setLoadingForecast] = useState(false);
  const [refreshingAi, setRefreshingAi] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchForecast = useCallback(async (targetId, forceRefreshAi = false) => {
    if (!targetId) return;
    if (forceRefreshAi) setRefreshingAi(true);
    else setLoadingForecast(true);
    setErrorMsg('');

    try {
      const res = await fetchGraphQL(EVENT_FORECAST_QUERY, {
        eventId: targetId,
        role,
        refreshAi: forceRefreshAi
      });
      if (res?.getEventAiForecastAndEvaluation) {
        setForecastData(res.getEventAiForecastAndEvaluation);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Không thể tải dữ liệu đánh giá và dự báo AI cho sự kiện này.');
    } finally {
      setLoadingForecast(false);
      setRefreshingAi(false);
    }
  }, [role]);

  useEffect(() => {
    if (activeEventId) {
      fetchForecast(activeEventId, false);
    }
  }, [activeEventId, fetchForecast]);

  if (!events || events.length === 0) {
    return null;
  }

  const summary = forecastData?.eventSummary;
  const ticketFc = forecastData?.ticketSalesForecast;
  const gateFc = forecastData?.attendanceAndGateForecast;
  const finFc = forecastData?.financialAndBreakEvenForecast;
  const wfFc = forecastData?.workforceAndRiskForecast;
  const aiEval = forecastData?.aiEvaluation;

  const isDashboardScopedToThis = Boolean(scopedDashboardEventId && scopedDashboardEventId === activeEventId);

  const healthColor = (score) =>
    score >= 76 ? '#10B981' : score >= 52 ? '#F59E0B' : '#EF4444';

  const riskColor = (score) =>
    score >= 65 ? '#EF4444' : score >= 38 ? '#F59E0B' : '#10B981';

  return (
    <div
      id="per-event-ai-forecast-hub"
      style={{
        background: 'var(--ground)',
        border: '1px solid var(--border-default)',
        borderRadius: 14,
        padding: '24px 28px',
        marginBottom: 28,
        color: 'var(--text-headline)'
      }}
    >
      {/* ── THANH TIÊU ĐỀ & BỘ CHỌN SỰ KIỆN ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 18 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              background: 'var(--raised)',
              border: '1px solid var(--border-default)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Cpu size={19} color="var(--spotlight)" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.18rem', fontWeight: 600, margin: 0, color: 'var(--text-headline)' }}>
                Tổng quan chuyên sâu, đánh giá & dự báo AI theo từng sự kiện
              </h2>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                Chọn từng sự kiện để xem bức tranh tài chính – vận hành riêng, nhận định từ AI cùng 4 mô hình dự báo định lượng
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {onToggleScopeDashboard && (
            <button
              type="button"
              onClick={() => onToggleScopeDashboard(isDashboardScopedToThis ? 'ALL' : activeEventId)}
              style={{
                background: isDashboardScopedToThis ? 'rgba(16, 185, 129, 0.14)' : 'var(--raised)',
                color: isDashboardScopedToThis ? '#10B981' : 'var(--text-headline)',
                border: isDashboardScopedToThis ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid var(--border-default)',
                padding: '8px 14px',
                borderRadius: 8,
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Layers size={14} />
              {isDashboardScopedToThis ? 'Đang lọc toàn trang theo sự kiện này (Bấm về Toàn hệ thống)' : 'Lọc toàn bộ biểu đồ trang theo sự kiện này'}
            </button>
          )}

          <button
            type="button"
            disabled={refreshingAi || loadingForecast || !activeEventId}
            onClick={() => fetchForecast(activeEventId, true)}
            style={{
              background: '#2563EB',
              color: '#FFFFFF',
              border: 'none',
              padding: '8px 14px',
              borderRadius: 8,
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: (refreshingAi || loadingForecast) ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <RefreshCw size={14} style={{ animation: refreshingAi ? 'spin 1s linear infinite' : 'none' }} />
            {refreshingAi ? 'AI đang phân tích...' : 'Phân tích lại với AI'}
          </button>
        </div>
      </div>

      {/* ── DẢI THẺ CHỌN NHANH TỪNG SỰ KIỆN ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        overflowX: 'auto',
        paddingBottom: 10,
        marginBottom: 20,
        borderBottom: '1px solid var(--border-subtle)'
      }}>
        {events.map((ev) => {
          const isSelected = ev.id === activeEventId;
          const fillPct = ev.venueCapacity > 0 ? Math.min(100, Math.round((ev.ticketsSold / ev.venueCapacity) * 100)) : 0;
          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => onChangeFocusedEvent && onChangeFocusedEvent(ev.id)}
              style={{
                flexShrink: 0,
                textAlign: 'left',
                padding: '10px 14px',
                borderRadius: 10,
                border: isSelected ? '1.5px solid #3B82F6' : '1px solid var(--border-default)',
                background: isSelected ? 'rgba(59, 130, 246, 0.12)' : 'var(--canvas)',
                color: 'var(--text-headline)',
                cursor: 'pointer',
                minWidth: 230,
                maxWidth: 290,
                transition: 'border-color 150ms ease, background-color 150ms ease'
              }}
            >
              <div style={{
                fontSize: '0.84rem',
                fontWeight: 600,
                color: isSelected ? '#60A5FA' : 'var(--text-headline)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {ev.title}
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginTop: 5,
                fontSize: '0.73rem',
                color: 'var(--text-secondary)'
              }}>
                <span>{ev.date}</span>
                <span>•</span>
                <span>Vé: {ev.ticketsSold}/{ev.venueCapacity || 0} ({fillPct}%)</span>
                <span>•</span>
                <span style={{
                  color: ev.readinessScore >= 80 ? '#10B981' : ev.readinessScore >= 50 ? '#F59E0B' : '#EF4444',
                  fontWeight: 600
                }}>
                  {ev.readinessScore}đ
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── TRẠNG THÁI ĐANG TẢI / LỖI ── */}
      {loadingForecast ? (
        <div style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <RefreshCw size={28} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 12px', display: 'block' }} color="var(--spotlight)" />
          <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-headline)' }}>
            Đang chạy mô hình dự báo bán vé, hòa vốn và tổng hợp nhận định AI cho sự kiện...
          </div>
        </div>
      ) : errorMsg ? (
        <div style={{
          padding: '20px',
          borderRadius: 10,
          border: '1px solid rgba(239, 68, 68, 0.4)',
          background: 'rgba(239, 68, 68, 0.08)',
          color: '#EF4444',
          fontSize: '0.86rem'
        }}>
          {errorMsg}
        </div>
      ) : summary && ticketFc && gateFc && finFc && wfFc && aiEval ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* ══════════════════════════════════════════════════════════
              KHỐI A: TỔNG QUAN SỰ KIỆN & ĐÁNH GIÁ CHIẾN LƯỢC TỪ AI
              ══════════════════════════════════════════════════════════ */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
            gap: 18
          }}>
            {/* Cột trái: Bức tranh tổng quan sự kiện */}
            <div style={{
              background: 'var(--canvas)',
              border: '1px solid var(--border-default)',
              borderRadius: 12,
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16
            }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: '0.72rem',
                      fontFamily: 'var(--font-mono)',
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: 'var(--raised)',
                      border: '1px solid var(--border-default)',
                      color: 'var(--text-secondary)'
                    }}>
                      {summary.eventCode}
                    </span>
                    <span style={{
                      fontSize: '0.72rem',
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: 'rgba(59, 130, 246, 0.12)',
                      color: '#60A5FA',
                      fontWeight: 600
                    }}>
                      {summary.lifecyclePhase}
                    </span>
                    <span style={{
                      fontSize: '0.72rem',
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: summary.isPastEvent ? 'var(--raised)' : 'rgba(245, 158, 11, 0.14)',
                      color: summary.isPastEvent ? 'var(--text-secondary)' : '#F59E0B',
                      fontWeight: 600
                    }}>
                      {summary.daysToDDay === 0
                        ? 'Hôm nay D-Day'
                        : summary.daysToDDay > 0
                          ? `Còn ${summary.daysToDDay} ngày đến giờ diễn`
                          : `Đã diễn ra (${Math.abs(summary.daysToDDay)} ngày trước)`}
                    </span>
                  </div>
                </div>

                <h3 style={{ fontSize: '1.16rem', fontWeight: 600, margin: '10px 0 6px', color: 'var(--text-headline)', lineHeight: 1.35 }}>
                  {summary.title}
                </h3>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={13} color="var(--spotlight)" /> {summary.date}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={13} color="#EF4444" /> {summary.location}
                  </span>
                </div>

                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                  Cơ chế vận hành: <strong style={{ color: 'var(--text-headline)', fontWeight: 600 }}>{summary.pricingModelLabel}</strong>
                </div>
              </div>

              {/* Điểm sức khỏe AI & Điểm sẵn sàng 5 trụ cột */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 12,
                padding: '14px',
                borderRadius: 10,
                background: 'var(--ground)',
                border: '1px solid var(--border-subtle)'
              }}>
                <div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>Điểm sức khỏe sự kiện (AI)</div>
                  <div style={{ fontSize: '1.55rem', fontWeight: 600, color: healthColor(aiEval.overallHealthScore), fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                    {aiEval.overallHealthScore}/100
                  </div>
                  <div style={{ fontSize: '0.73rem', color: healthColor(aiEval.overallHealthScore), fontWeight: 600, marginTop: 2 }}>
                    {aiEval.ratingLabel}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>Điểm sẵn sàng (Readiness)</div>
                  <div style={{ fontSize: '1.55rem', fontWeight: 600, color: healthColor(summary.readinessScore), fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                    {summary.readinessScore}/100
                  </div>
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                    GP:{summary.readinessBreakdown.permitsScore} · HĐ:{summary.readinessBreakdown.contractsScore} · Vé:{summary.readinessBreakdown.ticketsScore} · ĐĐ:{summary.readinessBreakdown.venueScore} · CL:{summary.readinessBreakdown.tasksScore}
                  </div>
                </div>
              </div>

              {/* 4 chỉ số thực tế hiện tại của riêng sự kiện này */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 10
              }}>
                <div style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Sản lượng vé hiện tại</div>
                  <div style={{ fontSize: '1rem', fontWeight: 600, color: '#3B82F6', marginTop: 2 }}>
                    {summary.ticketsSold.toLocaleString('vi-VN')} / {summary.totalCapacity.toLocaleString('vi-VN')} vé ({summary.occupancyPercent}%)
                  </div>
                </div>

                <div style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Doanh thu bán vé thực tế</div>
                  <div style={{ fontSize: '1rem', fontWeight: 600, color: '#10B981', marginTop: 2 }}>
                    {summary.isMaskedForSales ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <Lock size={12} /> Ẩn theo phân quyền
                      </span>
                    ) : formatVND(summary.ticketRevenue)}
                  </div>
                </div>

                <div style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Giá trị hợp đồng B2B</div>
                  <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2 }}>
                    {summary.isMaskedForSales ? 'Bảo mật RBAC' : formatVND(summary.contractValue)}
                  </div>
                </div>

                <div style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Tiến độ checklist & ca trực</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: summary.overdueTasksCount > 0 ? '#EF4444' : 'var(--text-headline)', marginTop: 2 }}>
                    {summary.tasksCompletedCount}/{summary.tasksTotalCount} việc · {summary.assignedShiftsCount} ca
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                  Nguồn phân tích: {aiEval.aiEngineSource}
                </span>
                <button
                  type="button"
                  className="btn outline"
                  onClick={() => {
                    if (onOpenWorkspace) onOpenWorkspace(summary.eventId);
                    else if (onNavigate) onNavigate('event-plans', summary.eventId);
                  }}
                  style={{ padding: '6px 12px', fontSize: '0.78rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  Mở không gian sự kiện <ArrowUpRight size={13} />
                </button>
              </div>
            </div>

            {/* Cột phải: Nhận định & Đánh giá chuyên sâu từ AI */}
            <div style={{
              background: 'var(--canvas)',
              border: '1px solid var(--border-default)',
              borderRadius: 12,
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              gap: 14
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Cpu size={17} color="#F59E0B" />
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, color: 'var(--text-headline)' }}>
                    Đánh giá điều hành & nhận định chiến lược từ AI
                  </h3>
                </div>
                <span style={{
                  fontSize: '0.72rem',
                  padding: '2px 9px',
                  borderRadius: 999,
                  background: 'rgba(16, 185, 129, 0.12)',
                  color: '#10B981',
                  fontWeight: 600
                }}>
                  Số liệu xác thực từ CSDL
                </span>
              </div>

              <div style={{
                padding: '13px 15px',
                borderRadius: 10,
                background: 'var(--ground)',
                borderLeft: '3px solid #3B82F6',
                fontSize: '0.85rem',
                color: 'var(--text-headline)',
                lineHeight: 1.6
              }}>
                {aiEval.executiveSummary}
              </div>

              <div style={{
                padding: '11px 14px',
                borderRadius: 10,
                background: 'var(--ground)',
                borderLeft: '3px solid #10B981',
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.55
              }}>
                <strong style={{ color: 'var(--text-headline)', fontWeight: 600 }}>Triển vọng tiêu thụ vé: </strong>
                {aiEval.ticketOutlookNarrative}
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 12
              }}>
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'rgba(16, 185, 129, 0.06)',
                  border: '1px solid rgba(16, 185, 129, 0.22)'
                }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#10B981', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={14} /> Điểm tựa thuận lợi
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.79rem', color: 'var(--text-headline)', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {aiEval.strengths.map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ul>
                </div>

                <div style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'rgba(245, 158, 11, 0.06)',
                  border: '1px solid rgba(245, 158, 11, 0.25)'
                }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#F59E0B', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={14} /> Điểm nghẽn & rủi ro cần lưu ý
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.79rem', color: 'var(--text-headline)', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {aiEval.risksAndBottlenecks.map((rk, idx) => (
                      <li key={idx}>{rk}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════
              KHỐI B: 4 MÔ HÌNH DỰ BÁO ĐA CHIỀU THEO SỰ KIỆN (2x2 GRID)
              ══════════════════════════════════════════════════════════ */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))',
            gap: 18
          }}>
            {/* DỰ BÁO 1: KHẢ NĂNG BÁN VÉ & XÁC SUẤT LẤP ĐẦY */}
            <div style={{
              background: 'var(--canvas)',
              border: '1px solid var(--border-default)',
              borderRadius: 12,
              padding: '20px 22px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Ticket size={18} color="#3B82F6" />
                  <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                    1. Dự báo khả năng bán vé & kịch bản lấp đầy (S-Curve)
                  </h4>
                </div>
                <span style={{
                  fontSize: '0.73rem',
                  padding: '2px 9px',
                  borderRadius: 6,
                  background: 'rgba(59, 130, 246, 0.14)',
                  color: '#60A5FA',
                  fontWeight: 600
                }}>
                  {ticketFc.demandMomentumLabel}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
                <div style={{ padding: '10px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)' }}>Tốc độ tiêu thụ</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                    {ticketFc.dailyVelocity} vé/ngày
                  </div>
                </div>
                <div style={{ padding: '10px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)' }}>Hệ số nước rút D-Day</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#F59E0B', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                    {ticketFc.surgeMultiplier}x
                  </div>
                </div>
                <div style={{ padding: '10px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)' }}>Xác suất bán hết kho</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#10B981', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                    {ticketFc.sellOutProbabilityPercent}%
                  </div>
                </div>
              </div>

              {/* 3 Kịch bản bán vé */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                {[
                  {
                    label: 'Kịch bản thận trọng',
                    sold: ticketFc.projectedSoldConservative,
                    pct: ticketFc.projectedOccupancyConservativePercent,
                    rev: ticketFc.projectedRevenueConservative,
                    barColor: '#64748B'
                  },
                  {
                    label: 'Kịch bản cơ sở (Khả năng cao nhất)',
                    sold: ticketFc.projectedSoldBase,
                    pct: ticketFc.projectedOccupancyBasePercent,
                    rev: ticketFc.projectedRevenueBase,
                    barColor: '#3B82F6'
                  },
                  {
                    label: 'Kịch bản tích cực (Đẩy kích cầu)',
                    sold: ticketFc.projectedSoldOptimistic,
                    pct: ticketFc.projectedOccupancyOptimisticPercent,
                    rev: ticketFc.projectedRevenueOptimistic,
                    barColor: '#10B981'
                  }
                ].map((sc, idx) => (
                  <div key={idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4, gap: 8 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{sc.label}</span>
                      <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                        <strong style={{ color: sc.barColor }}>{sc.sold.toLocaleString('vi-VN')}</strong>/{summary.totalCapacity.toLocaleString('vi-VN')} vé ({sc.pct}%)
                        {!summary.isMaskedForSales && ` · ${formatVND(sc.rev)}`}
                      </span>
                    </div>
                    <div style={{ width: '100%', height: 7, background: 'var(--raised)', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, sc.pct)}%`, height: '100%', background: sc.barColor, borderRadius: 999 }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Dự báo chi tiết hạng vé */}
              {ticketFc.tierForecasts && ticketFc.tierForecasts.length > 0 && (
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                    Dự báo lấp đầy theo từng hạng vé:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {ticketFc.tierForecasts.slice(0, 4).map((tf, i) => (
                      <div key={i} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.77rem',
                        padding: '6px 10px',
                        borderRadius: 6,
                        background: 'var(--ground)'
                      }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{tf.tierName}</span>
                        <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                          Hiện tại {tf.sold}/{tf.total} → Dự báo <strong style={{ color: '#60A5FA' }}>{tf.projectedSold}/{tf.total} ({tf.projectedOccupancyPercent}%)</strong> · {tf.tierStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* DỰ BÁO 2: KHÁN GIẢ THAM DỰ THỰC TẾ, NO-SHOW & TẢI CỔNG CHECK-IN */}
            <div style={{
              background: 'var(--canvas)',
              border: '1px solid var(--border-default)',
              borderRadius: 12,
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14
            }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Users size={18} color="#10B981" />
                    <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                      2. Dự báo khán giả thực tế, tỷ lệ No-Show & tải cổng
                    </h4>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 14 }}>
                  <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>Khán giả dự kiến có mặt thực tế</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 600, color: '#10B981', fontFamily: 'var(--font-mono)', marginTop: 4 }}>
                      {gateFc.expectedActualAttendance.toLocaleString('vi-VN')} khách
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Đã trừ hao hụt khách vắng mặt
                    </div>
                  </div>

                  <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>Tỷ lệ vắng mặt (No-Show) dự báo</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 600, color: '#F59E0B', fontFamily: 'var(--font-mono)', marginTop: 4 }}>
                      {gateFc.predictedNoShowRatePercent}%
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Tính theo cơ cấu giá & phân khúc vé
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.8rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 8, background: 'var(--ground)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Khung giờ cao điểm đổ về cổng:</span>
                    <strong style={{ color: 'var(--text-headline)', fontWeight: 600 }}>{gateFc.peakArrivalWindow}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 8, background: 'var(--ground)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Lưu lượng soát vé đỉnh dự báo:</span>
                    <strong style={{ color: '#60A5FA', fontWeight: 600 }}>{gateFc.peakCheckinPerMinute} khách/phút</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 8, background: 'var(--ground)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Số làn quét QR / sinh trắc học khuyến nghị:</span>
                    <strong style={{ color: '#10B981', fontWeight: 600 }}>Tối thiểu {gateFc.recommendedQrLanes} làn độc lập</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 8, background: 'var(--ground)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Định mức hậu cần / nước uống khuyến nghị:</span>
                    <strong style={{ color: 'var(--text-headline)', fontWeight: 600 }}>{gateFc.recommendedCateringUnits.toLocaleString('vi-VN')} suất (+3% dự phòng)</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* DỰ BÁO 3: ĐIỂM HÒA VỐN, DÒNG TIỀN & LỢI NHUẬN CUỐI KỲ */}
            <div style={{
              background: 'var(--canvas)',
              border: '1px solid var(--border-default)',
              borderRadius: 12,
              padding: '20px 22px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Scale size={18} color="#F59E0B" />
                  <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                    3. Dự báo điểm hòa vốn, dòng tiền & biên lợi nhuận cuối kỳ
                  </h4>
                </div>
                {!summary.isMaskedForSales && (
                  <span style={{
                    fontSize: '0.72rem',
                    padding: '2px 9px',
                    borderRadius: 6,
                    background: finFc.willReachBreakEven ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                    color: finFc.willReachBreakEven ? '#10B981' : '#EF4444',
                    fontWeight: 600
                  }}>
                    {finFc.willReachBreakEven ? 'Dự báo vượt điểm hòa vốn' : 'Cảnh báo chưa chạm hòa vốn'}
                  </span>
                )}
              </div>

              {summary.isMaskedForSales ? (
                <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                  <Lock size={16} /> Số liệu dự báo biên lợi nhuận và chi phí sản xuất được bảo mật với vai trò Bán vé.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                    <div style={{ padding: '11px 12px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Doanh thu gộp dự phóng cuối kỳ</div>
                      <div style={{ fontSize: '1.12rem', fontWeight: 600, color: '#10B981', marginTop: 3 }}>
                        {formatVND(finFc.projectedTotalGrossRevenue)}
                      </div>
                    </div>
                    <div style={{ padding: '11px 12px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Lợi nhuận gộp dự phóng (Biên {finFc.projectedMarginPercent}%)</div>
                      <div style={{ fontSize: '1.12rem', fontWeight: 600, color: finFc.projectedGrossProfit >= 0 ? '#3B82F6' : '#EF4444', marginTop: 3 }}>
                        {formatVND(finFc.projectedGrossProfit)}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 5 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        Sản lượng vé hòa vốn cần đạt: <strong style={{ color: 'var(--text-headline)' }}>{finFc.breakEvenTickets.toLocaleString('vi-VN')} vé</strong>
                      </span>
                      <span style={{ fontWeight: 600, color: finFc.willReachBreakEven ? '#10B981' : '#F59E0B' }}>
                        Dự phóng đạt {finFc.breakEvenProgressPercent}% mốc hòa vốn
                      </span>
                    </div>
                    <div style={{ width: '100%', height: 8, background: 'var(--raised)', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{
                        width: `${Math.min(100, finFc.breakEvenProgressPercent)}%`,
                        height: '100%',
                        background: finFc.willReachBreakEven ? '#10B981' : '#F59E0B',
                        borderRadius: 999
                      }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', padding: '8px 12px', borderRadius: 8, background: 'var(--ground)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Chi phí sản xuất dự phóng cuối kỳ (Rủi ro trượt chi +{finFc.costOverrunRiskPercent}%):</span>
                    <strong style={{ color: 'var(--text-headline)', fontWeight: 600 }}>{formatVND(finFc.projectedFinalCost)}</strong>
                  </div>
                </div>
              )}
            </div>

            {/* DỰ BÁO 4: NHÂN SỰ HIỆN TRƯỜNG, AN NINH & RỦI RO VẬN HÀNH */}
            <div style={{
              background: 'var(--canvas)',
              border: '1px solid var(--border-default)',
              borderRadius: 12,
              padding: '20px 22px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Activity size={18} color={riskColor(wfFc.operationalRiskScore)} />
                  <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                    4. Dự báo định mức nhân sự hiện trường & chỉ số rủi ro
                  </h4>
                </div>
                <span style={{
                  fontSize: '0.72rem',
                  padding: '2px 9px',
                  borderRadius: 6,
                  background: 'var(--raised)',
                  color: riskColor(wfFc.operationalRiskScore),
                  border: `1px solid ${riskColor(wfFc.operationalRiskScore)}`,
                  fontWeight: 600
                }}>
                  Điểm rủi ro: {wfFc.operationalRiskScore}/100
                </span>
              </div>

              <div style={{ fontSize: '0.78rem', color: riskColor(wfFc.operationalRiskScore), fontWeight: 600, marginBottom: 12 }}>
                {wfFc.riskLevelLabel}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 12 }}>
                <div style={{ padding: '10px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)' }}>Cổng Check-in</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2 }}>
                    {wfFc.recommendedCheckinStaff} nhân sự
                  </div>
                </div>
                <div style={{ padding: '10px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)' }}>An ninh & điều tiết</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2 }}>
                    {wfFc.recommendedSecurityStaff} nhân sự
                  </div>
                </div>
                <div style={{ padding: '10px', borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)' }}>Kỹ thuật & hậu cần</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2 }}>
                    {wfFc.recommendedTechnicalStaff} nhân sự
                  </div>
                </div>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px',
                borderRadius: 8,
                background: 'var(--ground)',
                fontSize: '0.8rem'
              }}>
                <span style={{ color: 'var(--text-secondary)' }}>
                  Tổng định mức khuyến nghị: <strong style={{ color: 'var(--text-headline)' }}>{wfFc.totalRecommendedStaff} ca</strong> · Đã xếp lịch: <strong style={{ color: 'var(--text-headline)' }}>{wfFc.assignedShiftsCount} ca</strong>
                </span>
                <span style={{ fontWeight: 600, color: wfFc.staffingGap > 0 ? '#F59E0B' : '#10B981' }}>
                  {wfFc.staffingGap > 0 ? `Cần bổ sung ${wfFc.staffingGap} vị trí` : 'Đủ định mức nhân sự'}
                </span>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════
              KHỐI C: KHUYẾN NGHỊ HÀNH ĐỘNG ĐIỀU HÀNH TỪ AI CHO SỰ KIỆN NÀY
              ══════════════════════════════════════════════════════════ */}
          {aiEval.recommendedActions && aiEval.recommendedActions.length > 0 && (
            <div style={{
              background: 'var(--canvas)',
              border: '1px solid var(--border-default)',
              borderRadius: 12,
              padding: '18px 22px'
            }}>
              <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={17} color="var(--spotlight)" />
                Khuyến nghị điều hành ưu tiên từ AI cho "{summary.title}"
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
                {aiEval.recommendedActions.map((act, idx) => {
                  const isCrit = act.priority === 'CRITICAL';
                  const isHigh = act.priority === 'HIGH';
                  const badgeColor = isCrit ? '#EF4444' : isHigh ? '#F59E0B' : '#3B82F6';

                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 10,
                        background: 'var(--ground)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 5,
                            background: `${badgeColor}22`,
                            color: badgeColor
                          }}>
                            {isCrit ? 'Khẩn cấp' : isHigh ? 'Ưu tiên cao' : 'Tối ưu vận hành'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 4 }}>
                          {act.title}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                          {act.detail}
                        </div>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => onNavigate && onNavigate(act.targetRoute, summary.eventId)}
                          style={{
                            background: 'var(--raised)',
                            color: 'var(--text-headline)',
                            border: '1px solid var(--border-default)',
                            padding: '6px 12px',
                            borderRadius: 7,
                            fontSize: '0.77rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                        >
                          {act.actionLabel} <ArrowUpRight size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
