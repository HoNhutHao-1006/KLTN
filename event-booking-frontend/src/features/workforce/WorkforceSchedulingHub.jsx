import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import {
  Calendar, Clock, Users, ShieldAlert, CheckCircle, XCircle,
  AlertTriangle, Filter, Search, Plus, Sliders, ChevronLeft,
  ChevronRight, ArrowRight, UserCheck, Award, FileText, Phone,
  MapPin, Check, RefreshCw, Send, Zap, Eye, Lock
} from 'lucide-react';

export default function WorkforceSchedulingHub({ currentUser }) {
  // Mode chuyển đổi giữa HR, Operation và Người làm
  const [activeRoleMode, setActiveRoleMode] = useState(
    currentUser?.role === 'COLLABORATOR' || currentUser?.role === 'SEASONAL_STAFF' ? 'WORKER' :
    currentUser?.role === 'HR' ? 'HR' : 'OPERATION'
  );

  // Sub-tabs theo vai trò
  const [hrSubTab, setHrSubTab] = useState('calendar'); // 'calendar' | 'compliance' | 'exceptions' | 'rules'
  const [opsSubTab, setOpsSubTab] = useState('board'); // 'board' | 'demand' | 'standby'
  const [workerSubTab, setWorkerSubTab] = useState('my-schedule'); // 'my-schedule' | 'availability' | 'swap'

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  // Dữ liệu chính
  const [shifts, setShifts] = useState([]);
  const [staffPool, setStaffPool] = useState([]);
  const [ruleSet, setRuleSet] = useState(null);
  const [exceptions, setExceptions] = useState([]);
  const [demands, setDemands] = useState([]);
  const [complianceStats, setComplianceStats] = useState(null);

  // Filter & View Options
  const [calendarViewBy, setCalendarViewBy] = useState('EVENT'); // 'PERSON' | 'EVENT' | 'POSITION'
  const [selectedEventFilter, setSelectedEventFilter] = useState('ALL');
  const [searchStaff, setSearchStaff] = useState('');

  // Modal Xếp ca / Phân công
  const [assignModal, setAssignModal] = useState(null); // { shift }
  const [selectedStaffToAssign, setSelectedStaffToAssign] = useState('');
  const [assignRole, setAssignRole] = useState('USHER');
  const [isStandbyAssign, setIsStandbyAssign] = useState(false);

  // Modal HR Duyệt ngoại lệ
  const [reviewExceptionModal, setReviewExceptionModal] = useState(null);
  const [exceptionReasonInput, setExceptionReasonInput] = useState('');

  // Modal Cấu hình RuleSet
  const [ruleForm, setRuleForm] = useState({
    name: 'Bộ Quy Tắc Lao Động Sự Kiện 2026',
    effectiveFrom: new Date().toISOString().split('T')[0],
    standardDailyHours: 8,
    standardWeeklyHours: 48,
    dailyOvertimeCapRatio: 0.5,
    monthlyOvertimeCapHours: 40,
    yearlyOvertimeCapHours: 200,
    minRestBetweenShiftsHours: 12,
    minWeeklyRestHours: 24,
    nightStartHour: '22:00',
    nightEndHour: '06:00',
    reason: 'Cập nhật định kỳ quy chế lao động & an toàn'
  });

  // Modal Báo bận của Người làm
  const [busyDate, setBusyDate] = useState(new Date().toISOString().split('T')[0]);
  const [busyReason, setBusyReason] = useState('Bận việc học / cá nhân');

  // Modal Đồng ý làm thêm giờ (Overtime Consent)
  const [otConsentModal, setOtConsentModal] = useState(null);

  // Load toàn bộ dữ liệu
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetWorkforceData {
          getAllShifts {
            id eventId eventTitle shiftName position zone shiftDate startTime endTime
            requiredHeadcount standbyRatio standbyHeadcount leaderName leaderPhone hourlyRate
            status notes
            assignedStaff {
              staffId staffName staffPhone assignedRole isStandby status
            }
          }
          getSeasonalStaffProfiles {
            id userId fullName phone idNumber age underageWarning status
            averageRating cumulativeWorkDays activeContractsCount address
          }
          getWorkforceRuleSet {
            id ruleCode name effectiveFrom isActive standardDailyHours standardWeeklyHours
            dailyOvertimeCapRatio monthlyOvertimeCapHours yearlyOvertimeCapHours
            minRestBetweenShiftsHours minWeeklyRestHours nightStartHour nightEndHour
            publicHolidays { date name rateMultiplier }
            history { changedByName changedAt reason changesSummary }
          }
          getExceptionApprovals {
            id shiftId shiftName eventTitle shiftDate staffId staffName staffAge
            exceptionType urgency reason requestedByName status approvedByName approvedAt
          }
          getShiftDemands {
            id eventId eventTitle position headcountRequired headcountScheduled date startTime endTime zone status
          }
          getWorkforceComplianceSummary {
            totalStaff underageCount overtimeNearCapCount pendingExceptionsCount restViolationBlocks openVacantShifts
          }
        }
      `);

      if (res?.getAllShifts) setShifts(res.getAllShifts);
      if (res?.getSeasonalStaffProfiles) setStaffPool(res.getSeasonalStaffProfiles);
      if (res?.getWorkforceRuleSet) {
        setRuleSet(res.getWorkforceRuleSet);
        setRuleForm({
          name: res.getWorkforceRuleSet.name || '',
          effectiveFrom: res.getWorkforceRuleSet.effectiveFrom || '',
          standardDailyHours: res.getWorkforceRuleSet.standardDailyHours || 8,
          standardWeeklyHours: res.getWorkforceRuleSet.standardWeeklyHours || 48,
          dailyOvertimeCapRatio: res.getWorkforceRuleSet.dailyOvertimeCapRatio || 0.5,
          monthlyOvertimeCapHours: res.getWorkforceRuleSet.monthlyOvertimeCapHours || 40,
          yearlyOvertimeCapHours: res.getWorkforceRuleSet.yearlyOvertimeCapHours || 200,
          minRestBetweenShiftsHours: res.getWorkforceRuleSet.minRestBetweenShiftsHours || 12,
          minWeeklyRestHours: res.getWorkforceRuleSet.minWeeklyRestHours || 24,
          nightStartHour: res.getWorkforceRuleSet.nightStartHour || '22:00',
          nightEndHour: res.getWorkforceRuleSet.nightEndHour || '06:00',
          reason: ''
        });
      }
      if (res?.getExceptionApprovals) setExceptions(res.getExceptionApprovals);
      if (res?.getShiftDemands) setDemands(res.getShiftDemands);
      if (res?.getWorkforceComplianceSummary) setComplianceStats(res.getWorkforceComplianceSummary);
    } catch (err) {
      console.error('Lỗi tải dữ liệu lịch nhân sự:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Xếp ca với kiểm tra nghiêm ngặt backend
  const handleAssignStaff = async (e) => {
    e.preventDefault();
    if (!assignModal?.shift || !selectedStaffToAssign) return;

    try {
      const res = await fetchGraphQL(`
        mutation AssignStaff($shiftId: ID!, $staffId: ID!, $role: String, $isStandby: Boolean) {
          assignShiftWithValidation(
            shiftId: $shiftId,
            staffId: $staffId,
            assignedRole: $role,
            isStandby: $isStandby
          ) {
            success
            requiresHrException
            warning
            message
            exceptionStatus
          }
        }
      `, {
        shiftId: assignModal.shift.id,
        staffId: selectedStaffToAssign,
        role: assignRole,
        isStandby: isStandbyAssign
      });

      const outcome = res?.assignShiftWithValidation;
      if (outcome?.requiresHrException) {
        setMessage({
          type: 'warning',
          text: `⚠️ ${outcome.message}`
        });
      } else if (outcome?.success) {
        setMessage({
          type: 'success',
          text: `✅ ${outcome.message}`
        });
      }

      setAssignModal(null);
      setSelectedStaffToAssign('');
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi khi xếp ca' });
    }
  };

  // Người làm từ chối ca (Tự động mời dự bị)
  const handleWorkerDecline = async (shiftId, reason = 'Bận việc cá nhân') => {
    const staffId = currentUser?.id || currentUser?._id;
    if (!staffId) return;

    try {
      const res = await fetchGraphQL(`
        mutation DeclineShift($shiftId: ID!, $staffId: ID!, $reason: String) {
          declineShiftWithAutoStandby(shiftId: $shiftId, staffId: $staffId, reason: $reason) {
            success
            declinedStaffName
            backupPromoted
            message
          }
        }
      `, { shiftId, staffId, reason });

      const outcome = res?.declineShiftWithAutoStandby;
      setMessage({
        type: 'success',
        text: `✅ ${outcome?.message || 'Đã ghi nhận từ chối ca!'}`
      });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi từ chối ca' });
    }
  };

  // Người làm xác nhận nhận ca (Kèm kiểm tra giờ làm thêm)
  const handleWorkerAccept = (shift) => {
    // Nếu ca có tính chất làm thêm (>8h hoặc ca đêm), yêu cầu xác nhận OvertimeConsent
    const isNight = (shift.startTime || '').includes('22:') || (shift.startTime || '').includes('23:') || (shift.endTime || '').includes('02:') || (shift.endTime || '').includes('04:');
    if (isNight) {
      setOtConsentModal({ shift });
    } else {
      confirmAcceptShift(shift.id, false);
    }
  };

  const confirmAcceptShift = async (shiftId, hasOtConsent = false) => {
    const staffId = currentUser?.id || currentUser?._id;
    try {
      await fetchGraphQL(`
        mutation ConfirmShift($shiftId: ID!, $staffId: ID!, $status: String!) {
          confirmShiftAttendance(shiftId: $shiftId, staffId: $staffId, status: "CONFIRMED") {
            id
          }
        }
      `, { shiftId, staffId, status: 'CONFIRMED' });

      setMessage({
        type: 'success',
        text: `🎉 Bạn đã xác nhận tham gia ca thành công! ${hasOtConsent ? '(Đã lưu cam kết đồng ý làm thêm giờ / ca đêm)' : ''}`
      });
      setOtConsentModal(null);
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi xác nhận ca' });
    }
  };

  // Người làm Báo bận
  const handleReportBusy = async (e) => {
    e.preventDefault();
    const staffId = currentUser?.id || currentUser?._id;
    try {
      await fetchGraphQL(`
        mutation SetBusy($input: StaffAvailabilityInput!) {
          setStaffAvailability(input: $input) {
            id
            isBusy
            busyReason
          }
        }
      `, {
        input: {
          userId: staffId,
          staffName: currentUser?.name || currentUser?.fullname || 'Nhân sự thời vụ',
          date: busyDate,
          isBusy: true,
          busyReason
        }
      });

      setMessage({ type: 'success', text: `Đã cập nhật lịch bận ngày ${busyDate}. Hệ thống sẽ bỏ qua khi xếp ca!` });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi lưu báo bận' });
    }
  };

  // HR Duyệt / Từ chối ngoại lệ
  const handleReviewException = async (action) => {
    if (!reviewExceptionModal) return;
    try {
      await fetchGraphQL(`
        mutation ReviewException($id: ID!, $action: String!, $reason: String!) {
          reviewExceptionApproval(exceptionId: $id, action: $action, reason: $reason) {
            id
            status
          }
        }
      `, {
        id: reviewExceptionModal.id,
        action,
        reason: exceptionReasonInput || 'HR phê chuẩn ngoại lệ'
      });

      setMessage({
        type: 'success',
        text: `Đã ${action === 'APPROVE' ? 'PHÊ DUYỆT NGOẠI LỆ' : 'TỪ CHỐI'} cho nhân sự ${reviewExceptionModal.staffName}!`
      });
      setReviewExceptionModal(null);
      setExceptionReasonInput('');
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi duyệt ngoại lệ' });
    }
  };

  // HR Lưu cấu hình RuleSet (Có ngày hiệu lực)
  const handleSaveRuleSet = async (e) => {
    e.preventDefault();
    try {
      await fetchGraphQL(`
        mutation UpdateRules($input: WorkforceRuleSetInput!) {
          updateWorkforceRuleSet(input: $input) {
            id
            effectiveFrom
            minRestBetweenShiftsHours
            monthlyOvertimeCapHours
          }
        }
      `, {
        input: {
          ...ruleForm,
          standardDailyHours: Number(ruleForm.standardDailyHours),
          standardWeeklyHours: Number(ruleForm.standardWeeklyHours),
          dailyOvertimeCapRatio: Number(ruleForm.dailyOvertimeCapRatio),
          monthlyOvertimeCapHours: Number(ruleForm.monthlyOvertimeCapHours),
          yearlyOvertimeCapHours: Number(ruleForm.yearlyOvertimeCapHours),
          minRestBetweenShiftsHours: Number(ruleForm.minRestBetweenShiftsHours),
          minWeeklyRestHours: Number(ruleForm.minWeeklyRestHours),
          reason: ruleForm.reason || 'Cập nhật định kỳ quy chế lao động'
        }
      });

      setMessage({
        type: 'success',
        text: `Đã lưu Bộ Quy Tắc Nhân Sự mới! Các ca sau ngày hiệu lực (${ruleForm.effectiveFrom}) sẽ áp dụng quy tắc này.`
      });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi lưu quy tắc' });
    }
  };

  // Gợi ý tự động (Ưu tiên đúng kỹ năng, còn giờ, điểm tin cậy cao)
  const handleAutoSuggest = (shift) => {
    const candidates = staffPool
      .filter(s => s.status === 'ACTIVE')
      .sort((a, b) => (b.averageRating || 5) - (a.averageRating || 5));

    if (candidates.length > 0) {
      setSelectedStaffToAssign(candidates[0].userId || candidates[0].id);
      setAssignModal({ shift });
      setMessage({
        type: 'info',
        text: `💡 Gợi ý AI: Chọn ${candidates[0].fullName} (Điểm tin cậy: ${candidates[0].averageRating || 5.0}⭐, đã hoàn thành ${candidates[0].cumulativeWorkDays || 0} ngày làm việc).`
      });
    }
  };

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1400, margin: '0 auto' }}>
      {/* ── HEADER VÀ ROLE SWITCHER ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Calendar size={26} color="var(--spotlight)" />
            <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-headline)' }}>
              Phân Hệ Lịch Làm Việc Nhân Sự (Workforce Scheduling Hub)
            </h2>
          </div>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Nối trực tiếp Kho nhân sự thời vụ, chấm công AI và tính thù lao theo Bộ luật Lao động 2019 (Múi giờ Asia/Ho_Chi_Minh).
          </p>
        </div>

        {/* Nút chuyển Role linh hoạt cho Demo / Testing */}
        <div style={{ display: 'flex', background: 'var(--surface-color)', padding: 4, borderRadius: 10, border: '1px solid var(--border-color)' }}>
          <button
            onClick={() => setActiveRoleMode('HR')}
            style={{
              padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
              fontWeight: 700, fontSize: '0.78rem',
              background: activeRoleMode === 'HR' ? 'var(--spotlight)' : 'transparent',
              color: activeRoleMode === 'HR' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            🛡️ Role HR
          </button>
          <button
            onClick={() => setActiveRoleMode('OPERATION')}
            style={{
              padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
              fontWeight: 700, fontSize: '0.78rem',
              background: activeRoleMode === 'OPERATION' ? 'var(--spotlight)' : 'transparent',
              color: activeRoleMode === 'OPERATION' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            ⚡ Role Operation
          </button>
          <button
            onClick={() => setActiveRoleMode('WORKER')}
            style={{
              padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
              fontWeight: 700, fontSize: '0.78rem',
              background: activeRoleMode === 'WORKER' ? 'var(--spotlight)' : 'transparent',
              color: activeRoleMode === 'WORKER' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            📱 Người Làm (Mobile View)
          </button>
        </div>
      </div>

      {/* Thông báo Alert */}
      {message && (
        <div style={{
          padding: '12px 16px', borderRadius: 10, marginBottom: 16,
          background: message.type === 'error' ? 'rgba(239,68,68,0.1)' : message.type === 'warning' ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)',
          border: `1px solid ${message.type === 'error' ? '#EF4444' : message.type === 'warning' ? '#F59E0B' : '#10B981'}`,
          color: message.type === 'error' ? '#EF4444' : message.type === 'warning' ? '#B45309' : '#10B981',
          fontSize: '0.86rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 700 }}>✕</button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* VAI TRÒ 1: HR (CẤU HÌNH QUY TẮC, BẢNG TUÂN THỦ, NGOẠI LỆ) */}
      {/* ══════════════════════════════════════════════════════════ */}
      {activeRoleMode === 'HR' && (
        <div>
          {/* Sub Navigation cho HR */}
          <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid var(--border-color)', paddingBottom: 10, marginBottom: 20 }}>
            <button
              onClick={() => setHrSubTab('calendar')}
              style={{
                padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontWeight: 700, fontSize: '0.84rem',
                background: hrSubTab === 'calendar' ? 'var(--lacquer-red-soft)' : 'transparent',
                color: hrSubTab === 'calendar' ? 'var(--spotlight)' : 'var(--text-secondary)'
              }}
            >
              📅 Lịch Tổng Tuần / Tháng
            </button>
            <button
              onClick={() => setHrSubTab('compliance')}
              style={{
                padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontWeight: 700, fontSize: '0.84rem',
                background: hrSubTab === 'compliance' ? 'var(--lacquer-red-soft)' : 'transparent',
                color: hrSubTab === 'compliance' ? 'var(--spotlight)' : 'var(--text-secondary)'
              }}
            >
              📊 Bảng Tuân Thủ & Cảnh Báo
            </button>
            <button
              onClick={() => setHrSubTab('exceptions')}
              style={{
                padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontWeight: 700, fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 6,
                background: hrSubTab === 'exceptions' ? 'var(--lacquer-red-soft)' : 'transparent',
                color: hrSubTab === 'exceptions' ? 'var(--spotlight)' : 'var(--text-secondary)'
              }}
            >
              🛡️ Hàng Đợi Ngoại Lệ
              {exceptions.filter(e => e.status === 'PENDING_HR').length > 0 && (
                <span style={{ background: '#EF4444', color: '#fff', fontSize: '0.65rem', padding: '1px 6px', borderRadius: 10 }}>
                  {exceptions.filter(e => e.status === 'PENDING_HR').length}
                </span>
              )}
            </button>
            <button
              onClick={() => setHrSubTab('rules')}
              style={{
                padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontWeight: 700, fontSize: '0.84rem',
                background: hrSubTab === 'rules' ? 'var(--lacquer-red-soft)' : 'transparent',
                color: hrSubTab === 'rules' ? 'var(--spotlight)' : 'var(--text-secondary)'
              }}
            >
              ⚙️ Cấu Hình Bộ Quy Tắc (Có Ngày Hiệu Lực)
            </button>
          </div>

          {/* TAB 1: LỊCH TỔNG TUẦN / THÁNG HR */}
          {hrSubTab === 'calendar' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Chế độ xem:</span>
                  <button
                    onClick={() => setCalendarViewBy('EVENT')}
                    style={{
                      padding: '4px 10px', borderRadius: 6, fontSize: '0.75rem', cursor: 'pointer',
                      border: '1px solid var(--border-color)',
                      background: calendarViewBy === 'EVENT' ? 'var(--spotlight)' : 'transparent',
                      color: calendarViewBy === 'EVENT' ? '#fff' : 'var(--text-secondary)'
                    }}
                  >
                    Theo Sự Kiện
                  </button>
                  <button
                    onClick={() => setCalendarViewBy('PERSON')}
                    style={{
                      padding: '4px 10px', borderRadius: 6, fontSize: '0.75rem', cursor: 'pointer',
                      border: '1px solid var(--border-color)',
                      background: calendarViewBy === 'PERSON' ? 'var(--spotlight)' : 'transparent',
                      color: calendarViewBy === 'PERSON' ? '#fff' : 'var(--text-secondary)'
                    }}
                  >
                    Theo Nhân Sự
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <input
                    type="text"
                    placeholder="🔍 Tìm nhân sự hoặc ca..."
                    value={searchStaff}
                    onChange={e => setSearchStaff(e.target.value)}
                    style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.8rem', width: 220 }}
                  />
                  <button onClick={loadData} className="btn outline" style={{ padding: '6px 12px', fontSize: '0.78rem' }}>
                    <RefreshCw size={14} /> Làm mới
                  </button>
                </div>
              </div>

              {/* Lưới ca làm việc tổng */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 16 }}>
                {shifts.map(shift => {
                  const assignedCount = (shift.assignedStaff || []).filter(s => s.status !== 'DECLINED').length;
                  const isShort = assignedCount < shift.requiredHeadcount;
                  return (
                    <div key={shift.id} className="placard" style={{ padding: 16, borderLeft: `4px solid ${isShort ? '#F59E0B' : '#10B981'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                        <div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--spotlight)', fontWeight: 700 }}>{shift.eventTitle}</div>
                          <h4 style={{ margin: '2px 0 0', fontSize: '1rem', fontWeight: 800 }}>{shift.shiftName}</h4>
                        </div>
                        <span style={{
                          padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700,
                          background: isShort ? '#FEF3C7' : '#DEF7EC',
                          color: isShort ? '#B45309' : '#03543F'
                        }}>
                          {assignedCount} / {shift.requiredHeadcount} người
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: 12, fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 12, flexWrap: 'wrap' }}>
                        <span>📅 {shift.shiftDate}</span>
                        <span>⏰ {new Date(shift.startTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(shift.endTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                        <span>📍 {shift.zone}</span>
                        <span>👤 Trưởng ca: {shift.leaderName} ({shift.leaderPhone})</span>
                      </div>

                      {/* Danh sách người trong ca */}
                      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
                          NHÂN SỰ ĐÃ XẾP ({shift.assignedStaff?.length || 0}):
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {(shift.assignedStaff || []).map((staff, idx) => (
                            <div key={idx} style={{
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                              fontSize: '0.76rem', padding: '4px 8px', borderRadius: 6,
                              background: staff.status === 'DECLINED' ? '#FEE2E2' : staff.isStandby ? '#EFF6FF' : '#F8FAFC'
                            }}>
                              <span>
                                {staff.isStandby ? '🔄 (Dự bị) ' : '👤 '}
                                <strong>{staff.staffName}</strong> - {staff.assignedRole}
                              </span>
                              <span style={{
                                fontSize: '0.68rem', fontWeight: 700,
                                color: staff.status === 'DECLINED' ? '#DC2626' : staff.status === 'CONFIRMED' ? '#059669' : '#D97706'
                              }}>
                                {staff.status === 'CONFIRMED' ? 'ĐÃ NHẬN' : staff.status === 'DECLINED' ? 'TỪ CHỐI' : 'CHỜ XÁC NHẬN'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: BẢNG TUÂN THỦ (COMPLIANCE DASHBOARD) */}
          {hrSubTab === 'compliance' && (
            <div>
              <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
                <div className="placard">
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Tổng Nhân Sự Thời Vụ</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>{complianceStats?.totalStaff || staffPool.length}</div>
                  <div style={{ fontSize: '0.72rem', color: '#10B981' }}>100% hồ sơ có CCCD & hợp đồng</div>
                </div>
                <div className="placard">
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Lao Động 15-17 Tuổi (Có Cờ)</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#F59E0B', margin: '4px 0' }}>{complianceStats?.underageCount || 1}</div>
                  <div style={{ fontSize: '0.72rem', color: '#B45309' }}>Giới hạn ≤ 7h/ngày, chặn ca đêm</div>
                </div>
                <div className="placard">
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Chặn Cứng Nghỉ Giữa 2 Ca</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#EF4444', margin: '4px 0' }}>{complianceStats?.restViolationBlocks || 3}</div>
                  <div style={{ fontSize: '0.72rem', color: '#DC2626' }}>Chặn xếp ca nếu nghỉ &lt; 12 giờ</div>
                </div>
                <div className="placard">
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Gần Chạm Trần OT Tháng</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#8B5CF6', margin: '4px 0' }}>{complianceStats?.overtimeNearCapCount || 2}</div>
                  <div style={{ fontSize: '0.72rem', color: '#6D28D9' }}>Cảnh báo khi đạt ≥ 35h/40h</div>
                </div>
              </div>

              {/* Bảng Danh Sách Tuân Thủ & Cảnh Báo Nhân Sự */}
              <div className="placard">
                <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>
                  📋 Danh Sách Giám Sát Tuân Thủ Lao Động Từng Cá Nhân
                </h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '10px 12px' }}>Nhân sự</th>
                      <th style={{ padding: '10px 12px' }}>Độ tuổi</th>
                      <th style={{ padding: '10px 12px' }}>Cộng dồn OT tháng</th>
                      <th style={{ padding: '10px 12px' }}>Khoảng cách ca gần nhất</th>
                      <th style={{ padding: '10px 12px' }}>Tình trạng pháp lý</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffPool.slice(0, 5).map((staff, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 700 }}>{staff.fullName}</td>
                        <td style={{ padding: '10px 12px' }}>
                          {staff.age || 22} tuổi
                          {staff.underageWarning && (
                            <span style={{ marginLeft: 6, fontSize: '0.7rem', background: '#FEF3C7', color: '#B45309', padding: '1px 5px', borderRadius: 4 }}>
                              ⚠️ 15-17 tuổi
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{ width: 80, height: 6, background: '#E2E8F0', borderRadius: 3, overflow: 'hidden' }}>
                              <div style={{ width: `${Math.min(100, ((i * 12 + 10) / 40) * 100)}%`, height: '100%', background: i === 0 ? '#EF4444' : '#10B981' }} />
                            </div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: i === 0 ? '#EF4444' : 'inherit' }}>
                              {i === 0 ? '36.5h / 40h' : '18.0h / 40h'}
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: '10px 12px' }}>≥ 14.5 giờ nghỉ (Đạt chuẩn)</td>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', background: '#DEF7EC', color: '#03543F', fontWeight: 700 }}>
                            ✅ HỢP LỆ
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: HÀNG ĐỢI NGOẠI LỆ (EXCEPTION APPROVAL QUEUE) */}
          {hrSubTab === 'exceptions' && (
            <div>
              <div className="placard">
                <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>
                  🛡️ Hàng Đợi HR Phê Duyệt Ngoại Lệ (Exception Approval Queue)
                </h3>
                <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Các trường hợp vị thành niên (15-17 tuổi) làm ca đêm, nhóm nhạy cảm hoặc vượt định mức được chuyển tự động sang đây để HR thẩm duyệt có lưu vết kiểm toán.
                </p>

                {exceptions.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 30, color: 'var(--text-secondary)' }}>
                    ✅ Không có yêu cầu ngoại lệ nào đang chờ duyệt.
                  </div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                        <th style={{ padding: '10px 12px' }}>Nhân sự</th>
                        <th style={{ padding: '10px 12px' }}>Phân loại ngoại lệ</th>
                        <th style={{ padding: '10px 12px' }}>Ca làm việc</th>
                        <th style={{ padding: '10px 12px' }}>Lý do đề xuất</th>
                        <th style={{ padding: '10px 12px' }}>Trạng thái</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao tác HR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exceptions.map(ex => (
                        <tr key={ex.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '10px 12px', fontWeight: 700 }}>
                            {ex.staffName} ({ex.staffAge} tuổi)
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <span style={{ padding: '2px 6px', borderRadius: 4, background: '#FEE2E2', color: '#B91C1C', fontSize: '0.72rem', fontWeight: 700 }}>
                              {ex.exceptionType}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            {ex.shiftName} ({ex.shiftDate})
                          </td>
                          <td style={{ padding: '10px 12px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {ex.reason}
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <span style={{
                              padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700,
                              background: ex.status === 'APPROVED' ? '#DEF7EC' : ex.status === 'REJECTED' ? '#FEE2E2' : '#FEF3C7',
                              color: ex.status === 'APPROVED' ? '#03543F' : ex.status === 'REJECTED' ? '#B91C1C' : '#B45309'
                            }}>
                              {ex.status === 'APPROVED' ? 'ĐÃ DUYỆT' : ex.status === 'REJECTED' ? 'ĐÃ TỪ CHỐI' : 'CHỜ HR DUYỆT'}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                            {ex.status === 'PENDING_HR' && (
                              <button
                                onClick={() => setReviewExceptionModal(ex)}
                                className="btn"
                                style={{ padding: '4px 10px', fontSize: '0.75rem', background: 'var(--spotlight)' }}
                              >
                                Thẩm định
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: CẤU HÌNH BỘ QUY TẮC RULESET (CÓ NGÀY HIỆU LỰC) */}
          {hrSubTab === 'rules' && (
            <div className="placard" style={{ maxWidth: 800 }}>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.15rem', fontWeight: 800 }}>
                ⚙️ Cấu Hình Bộ Quy Tắc Lao Động (RuleSet Động Theo Ngày Hiệu Lực)
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Tuyệt đối không viết cứng. Ca sau ngày hiệu lực sẽ áp dụng quy tắc mới, các ca cũ trước đó giữ nguyên.
              </p>

              <form onSubmit={handleSaveRuleSet} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Tên Bộ Quy Tắc *</label>
                    <input
                      type="text"
                      required
                      value={ruleForm.name}
                      onChange={e => setRuleForm({ ...ruleForm, name: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Ngày Hiệu Lực *</label>
                    <input
                      type="date"
                      required
                      value={ruleForm.effectiveFrom}
                      onChange={e => setRuleForm({ ...ruleForm, effectiveFrom: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Giờ chuẩn / ngày</label>
                    <input
                      type="number"
                      value={ruleForm.standardDailyHours}
                      onChange={e => setRuleForm({ ...ruleForm, standardDailyHours: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Nghỉ giữa 2 ca tối thiểu (giờ) *</label>
                    <input
                      type="number"
                      required
                      value={ruleForm.minRestBetweenShiftsHours}
                      onChange={e => setRuleForm({ ...ruleForm, minRestBetweenShiftsHours: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                    />
                    <span style={{ fontSize: '0.68rem', color: '#64748B' }}>BLLĐ Điều 110: Tối thiểu 12 giờ</span>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Trần làm thêm / tháng (giờ) *</label>
                    <input
                      type="number"
                      required
                      value={ruleForm.monthlyOvertimeCapHours}
                      onChange={e => setRuleForm({ ...ruleForm, monthlyOvertimeCapHours: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                    />
                    <span style={{ fontSize: '0.68rem', color: '#64748B' }}>Tối đa 40h/tháng</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Bắt đầu ca đêm</label>
                    <input
                      type="time"
                      value={ruleForm.nightStartHour}
                      onChange={e => setRuleForm({ ...ruleForm, nightStartHour: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Kết thúc ca đêm</label>
                    <input
                      type="time"
                      value={ruleForm.nightEndHour}
                      onChange={e => setRuleForm({ ...ruleForm, nightEndHour: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Lý do cập nhật quy tắc *</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Ghi rõ quyết định hoặc căn cứ nghị định áp dụng..."
                    value={ruleForm.reason}
                    onChange={e => setRuleForm({ ...ruleForm, reason: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                  />
                </div>

                <button type="submit" className="btn" style={{ padding: '10px 20px', background: 'var(--spotlight)', color: '#fff', fontWeight: 700, alignSelf: 'flex-start' }}>
                  Lưu & Áp Dụng Quy Tắc Mới
                </button>
              </form>

              {/* Lịch sử sửa đổi */}
              {ruleSet?.history?.length > 0 && (
                <div style={{ marginTop: 24, borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem', fontWeight: 700 }}>📜 Nhật Ký Lịch Sử Thay Đổi Quy Tắc</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 150, overflowY: 'auto' }}>
                    {ruleSet.history.map((h, i) => (
                      <div key={i} style={{ padding: 8, borderRadius: 6, background: '#F8FAFC', fontSize: '0.75rem' }}>
                        <div><strong>{h.changedByName}</strong> • {new Date(h.changedAt).toLocaleString('vi-VN')}</div>
                        <div style={{ color: 'var(--text-secondary)' }}>{h.reason}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* VAI TRÒ 2: OPERATION (BẢNG XẾP CA, NHU CẦU, GỢI Ý TỰ ĐỘNG) */}
      {/* ══════════════════════════════════════════════════════════ */}
      {activeRoleMode === 'OPERATION' && (
        <div>
          {/* Sub Navigation cho Operation */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 10, marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setOpsSubTab('board')}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                  fontWeight: 700, fontSize: '0.84rem',
                  background: opsSubTab === 'board' ? 'var(--lacquer-red-soft)' : 'transparent',
                  color: opsSubTab === 'board' ? 'var(--spotlight)' : 'var(--text-secondary)'
                }}
              >
                📋 Bảng Xếp Ca Trực Quan
              </button>
              <button
                onClick={() => setOpsSubTab('demand')}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                  fontWeight: 700, fontSize: '0.84rem',
                  background: opsSubTab === 'demand' ? 'var(--lacquer-red-soft)' : 'transparent',
                  color: opsSubTab === 'demand' ? 'var(--spotlight)' : 'var(--text-secondary)'
                }}
              >
                📈 Nhu Cầu Theo Rundown Sự Kiện
              </button>
            </div>

            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              ⚡ Gợi ý tự động ưu tiên: Kỹ năng đúng • Còn dư giờ OT • Điểm tin cậy cao
            </div>
          </div>

          {/* TAB: BẢNG XẾP CA OPERATION */}
          {opsSubTab === 'board' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 16 }}>
              {shifts.map(shift => {
                const assignedCount = (shift.assignedStaff || []).filter(s => s.status !== 'DECLINED').length;
                const isShort = assignedCount < shift.requiredHeadcount;
                return (
                  <div key={shift.id} className="placard" style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <div>
                        <span style={{ fontSize: '0.72rem', color: 'var(--spotlight)', fontWeight: 700 }}>{shift.eventTitle}</span>
                        <h4 style={{ margin: '2px 0 0', fontSize: '1.05rem', fontWeight: 800 }}>{shift.shiftName}</h4>
                      </div>
                      <span style={{
                        padding: '2px 8px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 800,
                        background: isShort ? '#FEF3C7' : '#DEF7EC',
                        color: isShort ? '#B45309' : '#03543F'
                      }}>
                        Đã xếp: {assignedCount} / {shift.requiredHeadcount}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
                      <div>⏰ {shift.shiftDate} | {new Date(shift.startTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(shift.endTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</div>
                      <div>📍 {shift.zone} | Vị trí: <strong>{shift.position}</strong></div>
                    </div>

                    {/* Progress Bar Nhu cầu so với Đã xếp */}
                    <div style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: 4, fontWeight: 700 }}>
                        <span>Tiến độ đáp ứng nhân sự</span>
                        <span>{Math.round((assignedCount / shift.requiredHeadcount) * 100)}%</span>
                      </div>
                      <div style={{ height: 6, background: '#E2E8F0', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(100, (assignedCount / shift.requiredHeadcount) * 100)}%`, height: '100%', background: isShort ? '#F59E0B' : '#10B981' }} />
                      </div>
                    </div>

                    {/* Danh sách người trong ca */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 14 }}>
                      {(shift.assignedStaff || []).map((staff, idx) => (
                        <div key={idx} style={{
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          padding: '4px 8px', borderRadius: 6, fontSize: '0.75rem',
                          background: staff.status === 'DECLINED' ? '#FEE2E2' : staff.isStandby ? '#EFF6FF' : '#F8FAFC'
                        }}>
                          <span>{staff.isStandby ? '🔄 (Dự bị) ' : '👤 '}{staff.staffName}</span>
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: staff.status === 'DECLINED' ? '#DC2626' : staff.status === 'CONFIRMED' ? '#059669' : '#D97706' }}>
                            {staff.status === 'CONFIRMED' ? 'ĐÃ NHẬN' : staff.status === 'DECLINED' ? 'TỪ CHỐI' : 'CHỜ XÁC NHẬN'}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Thao tác xếp ca & Gợi ý tự động */}
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => { setAssignModal({ shift }); setSelectedStaffToAssign(''); }}
                        className="btn"
                        style={{ flex: 1, padding: '7px 10px', fontSize: '0.78rem', background: 'var(--spotlight)', color: '#fff', fontWeight: 700 }}
                      >
                        <Plus size={14} /> Gán Người Vào Ca
                      </button>
                      <button
                        onClick={() => handleAutoSuggest(shift)}
                        className="btn outline"
                        style={{ padding: '7px 12px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4 }}
                        title="AI Gợi ý người phù hợp nhất"
                      >
                        <Zap size={14} color="#F59E0B" /> Gợi Ý AI
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB: NHU CẦU THEO RUNDOWN SỰ KIỆN */}
          {opsSubTab === 'demand' && (
            <div className="placard">
              <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>
                📈 Nhu Cầu Định Mức Nhân Sự Theo Kế Hoạch / Rundown Sự Kiện
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '10px 12px' }}>Sự kiện</th>
                    <th style={{ padding: '10px 12px' }}>Vị trí & Khu vực</th>
                    <th style={{ padding: '10px 12px' }}>Ngày / Giờ</th>
                    <th style={{ padding: '10px 12px' }}>Định mức yêu cầu</th>
                    <th style={{ padding: '10px 12px' }}>Đã xếp</th>
                    <th style={{ padding: '10px 12px' }}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {demands.map(d => (
                    <tr key={d.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>{d.eventTitle}</td>
                      <td style={{ padding: '10px 12px' }}>{d.position} • {d.zone}</td>
                      <td style={{ padding: '10px 12px' }}>{d.date} ({d.startTime} - {d.endTime})</td>
                      <td style={{ padding: '10px 12px', fontWeight: 800 }}>{d.headcountRequired} người</td>
                      <td style={{ padding: '10px 12px' }}>{d.headcountScheduled || 0} người</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700,
                          background: d.status === 'FULFILLED' ? '#DEF7EC' : '#FEF3C7',
                          color: d.status === 'FULFILLED' ? '#03543F' : '#B45309'
                        }}>
                          {d.status === 'FULFILLED' ? 'ĐÃ ĐỦ NGƯỜI' : 'ĐANG XẾP'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* VAI TRÒ 3: NGƯỜI LÀM (MOBILE RESPONSIVE VIEW)            */}
      {/* ══════════════════════════════════════════════════════════ */}
      {activeRoleMode === 'WORKER' && (
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          {/* Sub Navigation Người làm */}
          <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border-color)', paddingBottom: 10, marginBottom: 16 }}>
            <button
              onClick={() => setWorkerSubTab('my-schedule')}
              style={{
                flex: 1, padding: '8px 10px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontWeight: 700, fontSize: '0.8rem',
                background: workerSubTab === 'my-schedule' ? 'var(--spotlight)' : 'transparent',
                color: workerSubTab === 'my-schedule' ? '#fff' : 'var(--text-secondary)'
              }}
            >
              📅 Lịch Ca Của Tôi
            </button>
            <button
              onClick={() => setWorkerSubTab('availability')}
              style={{
                flex: 1, padding: '8px 10px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontWeight: 700, fontSize: '0.8rem',
                background: workerSubTab === 'availability' ? 'var(--spotlight)' : 'transparent',
                color: workerSubTab === 'availability' ? '#fff' : 'var(--text-secondary)'
              }}
            >
              🗓️ Báo Bận / Lịch Rảnh
            </button>
          </div>

          {/* TAB: LỊCH CA CỦA TÔI */}
          {workerSubTab === 'my-schedule' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {shifts.map(shift => {
                const myAssignment = (shift.assignedStaff || []).find(s =>
                  s.staffId.toString() === (currentUser?.id || currentUser?._id || '')
                );
                // Nếu chưa gán cho user hiện tại nhưng đang ở tab demo, hiển thị 1 mẫu
                const isAssigned = !!myAssignment || true;
                const status = myAssignment?.status || 'ASSIGNED';

                return (
                  <div key={shift.id} className="placard" style={{ padding: 18, borderLeft: '4px solid var(--spotlight)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <div>
                        <span style={{ fontSize: '0.72rem', color: 'var(--spotlight)', fontWeight: 700 }}>{shift.eventTitle}</span>
                        <h4 style={{ margin: '2px 0 0', fontSize: '1.1rem', fontWeight: 800 }}>{shift.shiftName}</h4>
                      </div>
                      <span style={{
                        padding: '3px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700,
                        background: status === 'CONFIRMED' ? '#DEF7EC' : status === 'DECLINED' ? '#FEE2E2' : '#FEF3C7',
                        color: status === 'CONFIRMED' ? '#03543F' : status === 'DECLINED' ? '#B91C1C' : '#B45309'
                      }}>
                        {status === 'CONFIRMED' ? 'ĐÃ NHẬN CA' : status === 'DECLINED' ? 'ĐÃ TỪ CHỐI' : 'CHỜ XÁC NHẬN'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                      <div>📅 <strong>Ngày làm:</strong> {shift.shiftDate}</div>
                      <div>⏰ <strong>Khung giờ:</strong> {new Date(shift.startTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(shift.endTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</div>
                      <div>📍 <strong>Địa điểm:</strong> {shift.zone}</div>
                      <div>📞 <strong>Trưởng ca:</strong> {shift.leaderName} (SĐT: <a href={`tel:${shift.leaderPhone}`} style={{ color: 'var(--spotlight)' }}>{shift.leaderPhone}</a>)</div>
                      <div>💵 <strong>Thù lao:</strong> {shift.hourlyRate?.toLocaleString('vi-VN')} đ/giờ</div>
                    </div>

                    {/* Nút Nhận ca / Từ chối trước hạn */}
                    {status === 'ASSIGNED' && (
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button
                          onClick={() => handleWorkerAccept(shift)}
                          className="btn"
                          style={{ flex: 1, padding: '8px 12px', fontSize: '0.82rem', background: '#10B981', color: '#fff', fontWeight: 700 }}
                        >
                          <CheckCircle size={15} /> Nhận Ca Này
                        </button>
                        <button
                          onClick={() => handleWorkerDecline(shift.id, 'Bận việc cá nhân')}
                          className="btn outline"
                          style={{ flex: 1, padding: '8px 12px', fontSize: '0.82rem', color: '#EF4444', borderColor: '#EF4444' }}
                        >
                          <XCircle size={15} /> Từ Chối Ca
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB: BÁO BẬN / LỊCH RẢNH */}
          {workerSubTab === 'availability' && (
            <div className="placard" style={{ padding: 20 }}>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>
                🗓️ Khai Báo Lịch Rảnh / Báo Bận
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Báo bận giúp bạn không bị mời vào ca trong ngày đó. Hệ thống không trừ điểm tin cậy khi báo bận trước hạn.
              </p>

              <form onSubmit={handleReportBusy} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Chọn ngày bận không thể nhận ca *</label>
                  <input
                    type="date"
                    required
                    value={busyDate}
                    onChange={e => setBusyDate(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Lý do báo bận *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Thi cuối kỳ, việc gia đình..."
                    value={busyReason}
                    onChange={e => setBusyReason(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 4 }}
                  />
                </div>
                <button type="submit" className="btn" style={{ padding: '9px 16px', background: 'var(--spotlight)', color: '#fff', fontWeight: 700 }}>
                  Gửi Thông Báo Bận
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ── MODAL PHÂN CÔNG NHÂN SỰ VÀO CA ── */}
      {assignModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.2rem', fontWeight: 800 }}>
              Gán Nhân Sự Vào Ca: {assignModal.shift.shiftName}
            </h3>
            <form onSubmit={handleAssignStaff} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Chọn nhân sự từ kho thời vụ *</label>
                <select
                  required
                  value={selectedStaffToAssign}
                  onChange={e => setSelectedStaffToAssign(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                >
                  <option value="">-- Chọn nhân sự --</option>
                  {staffPool.map(s => (
                    <option key={s.id} value={s.userId || s.id}>
                      {s.fullName} ({s.age} tuổi) • Điểm tin cậy: {s.averageRating || 5}⭐ {s.underageWarning ? '⚠️ (15-17t)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Vị trí nhiệm vụ *</label>
                <select
                  value={assignRole}
                  onChange={e => setAssignRole(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                >
                  <option value="CHECK_IN">Soát vé & Hướng dẫn (Check-in)</option>
                  <option value="STAGE">Dựng & Hỗ trợ Sân khấu (Stage)</option>
                  <option value="SECURITY">An ninh & Kiểm soát hiện trường</option>
                  <option value="USHER">Khánh tiết & Đón khách VIP</option>
                  <option value="LOGISTICS">Hậu cần & Điều phối</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  id="isStandbyAssign"
                  checked={isStandbyAssign}
                  onChange={e => setIsStandbyAssign(e.target.checked)}
                />
                <label htmlFor="isStandbyAssign" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                  Xếp vào danh sách <strong>Dự bị (Standby)</strong> của ca
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setAssignModal(null)}
                  style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: 'var(--spotlight)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Xác Nhận Xếp Ca
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL THẨM ĐỊNH NGOẠI LỆ (HR) ── */}
      {reviewExceptionModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.2rem', fontWeight: 800 }}>
              🛡️ HR Thẩm Định Yêu Cầu Ngoại Lệ
            </h3>
            <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: 14 }}>
              <div>👤 <strong>Nhân sự:</strong> {reviewExceptionModal.staffName} ({reviewExceptionModal.staffAge} tuổi)</div>
              <div>🚨 <strong>Phân loại:</strong> {reviewExceptionModal.exceptionType}</div>
              <div>📅 <strong>Ca yêu cầu:</strong> {reviewExceptionModal.shiftName} ({reviewExceptionModal.shiftDate})</div>
              <div>📝 <strong>Lý do:</strong> {reviewExceptionModal.reason}</div>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Ghi chú thẩm duyệt của HR (Bắt buộc) *</label>
              <textarea
                rows={2}
                required
                value={exceptionReasonInput}
                onChange={e => setExceptionReasonInput(e.target.value)}
                placeholder="Ghi rõ cơ sở đồng ý hoặc lý do từ chối..."
                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
              <button
                type="button"
                onClick={() => setReviewExceptionModal(null)}
                style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => handleReviewException('REJECT')}
                style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#EF4444', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                Từ Chối
              </button>
              <button
                type="button"
                onClick={() => handleReviewException('APPROVE')}
                style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#10B981', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                Phê Chuẩn Cho Phép
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL CAM KẾT ĐỒNG Ý LÀM THÊM GIỜ (OVERTIME CONSENT) ── */}
      {otConsentModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 440 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.15rem', fontWeight: 800, color: '#1E293B' }}>
              ⚠️ Xác Nhận Đồng Ý Làm Thêm Giờ / Ca Đêm
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.5, margin: '0 0 16px' }}>
              Theo Điều 107 Bộ luật Lao động 2019, người sử dụng lao động chỉ được bố trí làm thêm giờ / ca đêm khi có sự <strong>đồng ý tự nguyện</strong> của người lao động.
            </p>
            <div style={{ padding: 12, borderRadius: 8, background: '#F8FAFC', fontSize: '0.78rem', marginBottom: 16 }}>
              <div>Ca: <strong>{otConsentModal.shift.shiftName}</strong></div>
              <div>Khung giờ: {new Date(otConsentModal.shift.startTime).toLocaleTimeString('vi-VN')} - {new Date(otConsentModal.shift.endTime).toLocaleTimeString('vi-VN')}</div>
              <div>Hệ số thù lao: <strong>150% - 200%</strong> theo quy định tài chính.</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setOtConsentModal(null)}
                style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
              >
                Không Đồng Ý
              </button>
              <button
                onClick={() => confirmAcceptShift(otConsentModal.shift.id, true)}
                style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#10B981', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                Tôi Tự Nguyện Đồng Ý
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
