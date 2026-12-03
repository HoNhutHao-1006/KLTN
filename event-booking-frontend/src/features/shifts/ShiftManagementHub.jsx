import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  Users, Calendar, Clock, CheckCircle, XCircle, AlertTriangle, 
  QrCode, UserCheck, ShieldAlert, Award, FileSpreadsheet, 
  Plus, Search, Edit3, Trash2, Camera, ShieldCheck, ChevronDown, Check,
  UserPlus, UserMinus, Phone, AlertCircle
} from 'lucide-react';

export default function ShiftManagementHub({ eventId, eventTitle, currentUser }) {
  const [shifts, setShifts] = useState([]);
  const [selectedShift, setSelectedShift] = useState(null);
  const [loading, setLoading] = useState(false);
  const [staffPool, setStaffPool] = useState([]);
  const [activeTab, setActiveTab] = useState('shifts'); // 'shifts' | 'attendance' | 'review' | 'report'

  // Modal tạo / sửa ca
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [editingShiftId, setEditingShiftId] = useState(null);
  const [shiftForm, setShiftForm] = useState({
    shiftName: '',
    position: 'Soát vé & Hướng dẫn',
    zone: 'Cổng chính (Gate A)',
    shiftDate: new Date().toISOString().split('T')[0],
    startTime: '08:00',
    endTime: '12:00',
    requiredHeadcount: 5,
    standbyRatio: 20, // 20% dự phòng
    hourlyRate: 35000,
    leaderName: currentUser?.name || 'Trưởng ca hiện trường',
    leaderPhone: currentUser?.phone || '0901234567',
    notes: ''
  });

  // Modal Phân công nhân sự
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignSearch, setAssignSearch] = useState('');

  // Điểm danh Scanner / Tick tay / Face
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [qrInput, setQrInput] = useState('');
  const [qrScanMode, setQrScanMode] = useState('CHECK_IN'); // 'CHECK_IN' | 'CHECK_OUT'
  const [manualModal, setManualModal] = useState(null); // { staffId, staffName, type: 'IN' | 'OUT' }
  const [manualReason, setManualReason] = useState('');
  const [actionMessage, setActionMessage] = useState(null);

  // Điều chỉnh bản ghi điểm danh (audit)
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ actualCheckIn: '', actualCheckOut: '', reason: '' });

  // Đánh giá sau ca
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({ punctuality: 5, attitude: 5, performance: 5, note: '' });

  // Load danh sách ca & kho nhân sự
  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Tải các ca của sự kiện
      const q = eventId ? `
        query GetShifts($eid: ID!) {
          getShiftsByEvent(eventId: $eid) {
            id eventId eventTitle shiftName position zone shiftDate startTime endTime
            requiredHeadcount standbyRatio standbyHeadcount leaderName leaderPhone hourlyRate
            status notes
            assignedStaff {
              staffId staffName assignedRole isStandby status
            }
          }
        }
      ` : `
        query GetAllShifts {
          getAllShifts {
            id eventId eventTitle shiftName position zone shiftDate startTime endTime
            requiredHeadcount standbyRatio standbyHeadcount leaderName leaderPhone hourlyRate
            status notes
            assignedStaff {
              staffId staffName assignedRole isStandby status
            }
          }
        }
      `;
      const res = await fetchGraphQL(q, eventId ? { eid: eventId } : {});
      const shiftList = res?.getShiftsByEvent || res?.getAllShifts || [];
      setShifts(shiftList);
      if (shiftList.length > 0) {
        setSelectedShift(prev => shiftList.find(s => s.id === prev?.id) || shiftList[0]);
      }

      // 2. Tải kho nhân sự thời vụ có sẵn
      const poolRes = await fetchGraphQL(`
        query GetStaffPool {
          getSeasonalStaffProfiles {
            id
            userId
            fullName
            phone
            status
            age
            underageWarning
            contractLimitWarning
            faceCheckinConsent
            cumulativeWorkDays
            activeContractsCount
          }
        }
      `);
      setStaffPool(poolRes?.getSeasonalStaffProfiles || []);
    } catch (err) {
      console.error('Lỗi khi tải ca làm:', err);
    } finally {
      setLoading(false);
    }
  };

  // Tải bản ghi điểm danh của ca đang chọn
  const loadAttendance = async (shiftId) => {
    if (!shiftId) return;
    try {
      const res = await fetchGraphQL(`
        query GetAttendance($sid: ID!) {
          getAttendanceByShift(shiftId: $sid) {
            id
            shiftId
            staffId
            staffName
            checkInTime
            checkOutTime
            checkInMethod
            checkOutMethod
            manualReason
            lateMinutes
            earlyLeaveMinutes
            actualWorkHours
            grossPay
            withholdingTax
            netPay
            isApproved
            approvedBy
            approvedAt
            rating {
              punctuality
              attitude
              performance
              totalScore
              evaluatedBy
              evaluatedAt
              note
            }
            adjustments {
              field
              oldValue
              newValue
              reason
              adjustedBy
              adjustedAt
            }
          }
        }
      `, { sid: shiftId });
      setAttendanceRecords(res?.getAttendanceByShift || []);
    } catch (err) {
      console.error('Lỗi tải điểm danh:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, [eventId]);

  useEffect(() => {
    if (selectedShift) {
      loadAttendance(selectedShift.id);
    }
  }, [selectedShift]);

  // Xử lý tạo / sửa ca
  const handleSaveShift = async (e) => {
    e.preventDefault();
    try {
      const standbyCount = Math.ceil(Number(shiftForm.requiredHeadcount) * (Number(shiftForm.standbyRatio) / 100));
      if (editingShiftId) {
        await fetchGraphQL(`
          mutation UpdateShift($id: ID!, $input: ShiftInput!) {
            updateShift(id: $id, input: $input) { id }
          }
        `, {
          id: editingShiftId,
          input: {
            ...shiftForm,
            eventId: eventId || 'GLOBAL_EVENT',
            eventTitle: eventTitle || 'Sự kiện vận hành',
            requiredHeadcount: Number(shiftForm.requiredHeadcount),
            standbyRatio: Number(shiftForm.standbyRatio),
            standbyHeadcount: standbyCount,
            hourlyRate: Number(shiftForm.hourlyRate)
          }
        });
      } else {
        await fetchGraphQL(`
          mutation CreateShift($input: ShiftInput!) {
            createShift(input: $input) { id }
          }
        `, {
          input: {
            ...shiftForm,
            eventId: eventId || 'GLOBAL_EVENT',
            eventTitle: eventTitle || 'Sự kiện vận hành',
            requiredHeadcount: Number(shiftForm.requiredHeadcount),
            standbyRatio: Number(shiftForm.standbyRatio),
            standbyHeadcount: standbyCount,
            hourlyRate: Number(shiftForm.hourlyRate)
          }
        });
      }
      setShowShiftModal(false);
      setEditingShiftId(null);
      loadData();
      setActionMessage({ type: 'success', text: 'Đã lưu thông tin ca làm việc thành công!' });
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message || 'Lỗi lưu ca làm' });
    }
  };

  // Phân công nhân sự vào ca
  const handleAssignStaff = async (staff, isStandby = false) => {
    if (!selectedShift) return;
    try {
      const updatedList = [
        ...(selectedShift.assignedStaff || []),
        {
          staffId: staff.userId || staff.id,
          staffName: staff.fullName,
          assignedRole: selectedShift.position,
          isStandby: isStandby,
          status: 'PENDING'
        }
      ];

      await fetchGraphQL(`
        mutation UpdateStaff($id: ID!, $staff: [AssignedStaffInput!]!) {
          assignStaffToShift(shiftId: $id, staffList: $staff) {
            id
            assignedStaff {
              staffId staffName assignedRole isStandby status
            }
          }
        }
      `, {
        id: selectedShift.id,
        staff: updatedList.map(s => ({
          staffId: s.staffId,
          staffName: s.staffName,
          assignedRole: s.assignedRole,
          isStandby: s.isStandby,
          status: s.status
        }))
      });

      loadData();
      setActionMessage({ 
        type: 'success', 
        text: `Đã phân công ${staff.fullName} vào danh sách ${isStandby ? 'DỰ BỊ' : 'CHÍNH THỨC'}!` 
      });
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message || 'Lỗi phân công' });
    }
  };

  // Xóa nhân sự khỏi ca
  const handleRemoveStaff = async (staffId) => {
    if (!selectedShift) return;
    try {
      const updatedList = (selectedShift.assignedStaff || []).filter(s => s.staffId !== staffId);
      await fetchGraphQL(`
        mutation UpdateStaff($id: ID!, $staff: [AssignedStaffInput!]!) {
          assignStaffToShift(shiftId: $id, staffList: $staff) { id }
        }
      `, {
        id: selectedShift.id,
        staff: updatedList.map(s => ({
          staffId: s.staffId,
          staffName: s.staffName,
          assignedRole: s.assignedRole,
          isStandby: s.isStandby,
          status: s.status
        }))
      });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Xử lý quét mã QR điểm danh (Trưởng ca quét trên điện thoại)
  const handleScanQr = async (e) => {
    e?.preventDefault();
    if (!qrInput.trim() || !selectedShift) return;

    try {
      const res = await fetchGraphQL(`
        mutation CheckInByQr($shiftId: ID!, $qr: String!, $mode: String!) {
          recordAttendanceByQr(shiftId: $shiftId, qrPayload: $qr, scanType: $mode) {
            id
            staffName
            checkInTime
            checkOutTime
            lateMinutes
            earlyLeaveMinutes
          }
        }
      `, {
        shiftId: selectedShift.id,
        qr: qrInput.trim(),
        mode: qrScanMode
      });

      const rec = res?.recordAttendanceByQr;
      setActionMessage({
        type: 'success',
        text: `Điểm danh ${qrScanMode === 'CHECK_IN' ? 'VÀO' : 'RA'} thành công cho: ${rec.staffName}!`
      });
      setQrInput('');
      loadAttendance(selectedShift.id);
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err.message || 'Lỗi quét QR điểm danh'
      });
    }
  };

  // Xử lý tick tay dự phòng (bắt buộc lý do)
  const handleManualCheckIn = async () => {
    if (!manualModal || !manualReason.trim() || !selectedShift) {
      alert('Bắt buộc phải nhập lý do khi tick tay điểm danh!');
      return;
    }

    try {
      await fetchGraphQL(`
        mutation ManualAttendance($input: ManualAttendanceInput!) {
          manualAttendanceOverride(input: $input) {
            id
            staffName
            checkInTime
            checkOutTime
          }
        }
      `, {
        input: {
          shiftId: selectedShift.id,
          staffId: manualModal.staffId,
          type: manualModal.type,
          reason: manualReason.trim(),
          verifierName: currentUser?.name || 'Trưởng ca hiện trường'
        }
      });

      setActionMessage({
        type: 'success',
        text: `Đã tick tay ${manualModal.type === 'IN' ? 'VÀO' : 'RA'} thành công cho ${manualModal.staffName}!`
      });
      setManualModal(null);
      setManualReason('');
      loadAttendance(selectedShift.id);
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message || 'Lỗi tick tay' });
    }
  };

  // Trưởng ca duyệt công cuối ca
  const handleApproveAttendance = async (attendanceId) => {
    try {
      await fetchGraphQL(`
        mutation ApproveWork($id: ID!, $approver: String!) {
          approveShiftAttendance(attendanceId: $id, approverName: $approver) {
            id
            isApproved
            approvedBy
          }
        }
      `, {
        id: attendanceId,
        approver: currentUser?.name || 'Trưởng ca kiểm duyệt'
      });
      loadAttendance(selectedShift.id);
      setActionMessage({ type: 'success', text: 'Đã duyệt công thành công!' });
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    }
  };

  // Điều chỉnh bản ghi điểm danh (Audit trail)
  const handleSaveAdjustment = async () => {
    if (!adjustModal || !adjustForm.reason.trim()) {
      alert('Vui lòng nhập lý do điều chỉnh công!');
      return;
    }
    try {
      await fetchGraphQL(`
        mutation AdjustRec($id: ID!, $input: AdjustAttendanceInput!) {
          adjustAttendanceRecord(attendanceId: $id, input: $input) {
            id
            checkInTime
            checkOutTime
            adjustments {
              field
              oldValue
              newValue
              reason
              adjustedBy
            }
          }
        }
      `, {
        id: adjustModal.id,
        input: {
          actualCheckIn: adjustForm.actualCheckIn || undefined,
          actualCheckOut: adjustForm.actualCheckOut || undefined,
          reason: adjustForm.reason,
          adjustedBy: currentUser?.name || 'Quản lý vận hành'
        }
      });
      setAdjustModal(null);
      loadAttendance(selectedShift.id);
      setActionMessage({ type: 'success', text: 'Đã lưu bản ghi điều chỉnh kiểm toán thành công!' });
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    }
  };

  // Chấm điểm sau ca
  const handleSaveRating = async () => {
    if (!reviewModal) return;
    try {
      await fetchGraphQL(`
        mutation RateStaff($id: ID!, $input: RatingInput!) {
          rateStaffAfterShift(attendanceId: $id, input: $input) {
            id
            rating {
              totalScore
              evaluatedBy
            }
          }
        }
      `, {
        id: reviewModal.id,
        input: {
          punctuality: Number(reviewForm.punctuality),
          attitude: Number(reviewForm.attitude),
          performance: Number(reviewForm.performance),
          note: reviewForm.note,
          evaluatedBy: currentUser?.name || 'Trưởng ca'
        }
      });
      setReviewModal(null);
      loadAttendance(selectedShift.id);
      setActionMessage({ type: 'success', text: 'Đã chấm điểm đánh giá năng lực thành công!' });
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    }
  };

  // Xuất bảng công ra Excel (CSV UTF-8)
  const exportToExcel = () => {
    if (!attendanceRecords || attendanceRecords.length === 0) {
      alert('Chưa có dữ liệu điểm danh để xuất bảng công!');
      return;
    }

    const headers = [
      'Mã Điểm Danh',
      'Họ và Tên',
      'Ca Làm',
      'Vị Trí',
      'Giờ Vào Thực Tế',
      'Phương Thức Vào',
      'Giờ Ra Thực Tế',
      'Phương Thức Ra',
      'Trễ (Phút)',
      'Về Sớm (Phút)',
      'Số Giờ Công',
      'Thù Lao Gộp (VNĐ)',
      'Khấu Trừ Thuế 10% (VNĐ)',
      'Thực Nhận NET (VNĐ)',
      'Trạng Thái Duyệt',
      'Người Duyệt',
      'Điểm Đánh Giá'
    ];

    const rows = attendanceRecords.map(r => [
      `"${r.id}"`,
      `"${r.staffName || ''}"`,
      `"${selectedShift?.shiftName || ''}"`,
      `"${selectedShift?.position || ''}"`,
      `"${r.checkInTime ? new Date(r.checkInTime).toLocaleTimeString('vi-VN') : 'Chưa vào'}"`,
      `"${r.checkInMethod || '-'}"`,
      `"${r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString('vi-VN') : 'Chưa ra'}"`,
      `"${r.checkOutMethod || '-'}"`,
      r.lateMinutes || 0,
      r.earlyLeaveMinutes || 0,
      r.actualWorkHours || 0,
      r.grossPay || 0,
      r.withholdingTax || 0,
      r.netPay || 0,
      r.isApproved ? '"Đã duyệt công"' : '"Chờ duyệt"',
      `"${r.approvedBy || '-'}"`,
      r.rating?.totalScore ? `${r.rating.totalScore}/5 Sao` : '"Chưa chấm"'
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `BangCong_${selectedShift?.shiftName || 'CaLam'}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Banner & Quick Stats */}
      <div style={{
        background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)',
        borderRadius: 16,
        padding: '24px 28px',
        color: '#fff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 10px 25px -5px rgba(49, 46, 129, 0.3)',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span style={{ 
              background: '#4F46E5', color: '#EEF2FF', 
              padding: '4px 10px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700 
            }}>
              QUẢN LÝ CA & ĐIỂM DANH HIỆN TRƯỜNG
            </span>
            <span style={{ color: '#A5B4FC', fontSize: '0.85rem' }}>
              Múi giờ Asia/Ho_Chi_Minh (Server Time)
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>
            {eventTitle || 'Điều Phối Ca Làm & Điểm Danh Trưởng Ca'}
          </h2>
          <p style={{ margin: '6px 0 0', color: '#C7D2FE', fontSize: '0.9rem' }}>
            Quét mã QR di động, FaceID, tick tay dự phòng có lý do, tự động tính trễ/về sớm và xuất bảng công Excel.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button
            onClick={() => {
              setEditingShiftId(null);
              setShiftForm({
                shiftName: '',
                position: 'Soát vé & Hướng dẫn',
                zone: 'Cổng chính (Gate A)',
                shiftDate: new Date().toISOString().split('T')[0],
                startTime: '08:00',
                endTime: '12:00',
                requiredHeadcount: 5,
                standbyRatio: 20,
                hourlyRate: 35000,
                leaderName: currentUser?.name || 'Trưởng ca hiện trường',
                leaderPhone: currentUser?.phone || '0901234567',
                notes: ''
              });
              setShowShiftModal(true);
            }}
            style={{
              background: '#10B981',
              color: '#fff',
              border: 'none',
              padding: '10px 18px',
              borderRadius: 10,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 12px rgba(16,185,129,0.3)'
            }}
          >
            <Plus size={18} /> Thêm Ca Làm Mới
          </button>
        </div>
      </div>

      {/* Thông báo thao tác */}
      {actionMessage && (
        <div style={{
          padding: '12px 18px',
          borderRadius: 10,
          background: actionMessage.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          border: `1px solid ${actionMessage.type === 'success' ? '#10B981' : '#EF4444'}`,
          color: actionMessage.type === 'success' ? '#065F46' : '#991B1B',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {actionMessage.type === 'success' ? <CheckCircle size={20} color="#10B981" /> : <AlertTriangle size={20} color="#EF4444" />}
            <span style={{ fontWeight: 600 }}>{actionMessage.text}</span>
          </div>
          <button 
            onClick={() => setActionMessage(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Layout chia 2 cột: Danh sách ca bên trái, Chi tiết & Thao tác bên phải */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20, alignItems: 'start' }}>
        
        {/* CỘT TRÁI: DANH SÁCH CÁC CA LÀM */}
        <div style={{
          background: 'var(--surface-color, #fff)',
          borderRadius: 16,
          border: '1px solid var(--border-color, #E2E8F0)',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 12
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottom: '1px solid #F1F5F9' }}>
            <span style={{ fontWeight: 800, fontSize: '0.95rem', color: '#1E293B' }}>
              DANH SÁCH CA ({shifts.length})
            </span>
            <span style={{ fontSize: '0.75rem', background: '#F1F5F9', padding: '3px 8px', borderRadius: 12, fontWeight: 600 }}>
              {eventId ? 'Sự kiện này' : 'Tất cả'}
            </span>
          </div>

          {loading ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#64748B' }}>Đang tải ca làm...</div>
          ) : shifts.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
              Chưa có ca làm việc nào. Hãy bấm "Thêm Ca Làm Mới" ở trên.
            </div>
          ) : (
            shifts.map(shift => {
              const isSelected = selectedShift?.id === shift.id;
              const assignedCount = (shift.assignedStaff || []).filter(s => !s.isStandby).length;
              const standbyCount = (shift.assignedStaff || []).filter(s => s.isStandby).length;
              const isFull = assignedCount >= shift.requiredHeadcount;

              return (
                <div
                  key={shift.id}
                  onClick={() => setSelectedShift(shift)}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: `2px solid ${isSelected ? '#4F46E5' : '#F1F5F9'}`,
                    background: isSelected ? 'rgba(79, 70, 229, 0.04)' : '#fff',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: isSelected ? '0 4px 12px rgba(79, 70, 229, 0.1)' : 'none'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ 
                      fontWeight: 800, 
                      color: isSelected ? '#4F46E5' : '#0F172A',
                      fontSize: '0.95rem'
                    }}>
                      {shift.shiftName}
                    </span>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 10,
                      background: isFull ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                      color: isFull ? '#059669' : '#D97706'
                    }}>
                      {assignedCount}/{shift.requiredHeadcount} người
                    </span>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: '#64748B', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={13} color="#4F46E5" /> {shift.shiftDate} ({shift.startTime} - {shift.endTime})
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Users size={13} color="#10B981" /> {shift.position} • {shift.zone}
                    </div>
                    {standbyCount > 0 && (
                      <div style={{ fontSize: '0.75rem', color: '#8B5CF6', fontWeight: 600 }}>
                        + {standbyCount} nhân sự dự bị ({shift.standbyRatio}%)
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* CỘT PHẢI: CHI TIẾT CA, BÀN ĐIỂM DANH & BẢNG CÔNG */}
        {selectedShift ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Header chi tiết ca */}
            <div style={{
              background: 'var(--surface-color, #fff)',
              borderRadius: 16,
              border: '1px solid var(--border-color, #E2E8F0)',
              padding: 20
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#1E293B' }}>
                      {selectedShift.shiftName}
                    </h3>
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: 12,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      background: '#EEF2FF',
                      color: '#4F46E5'
                    }}>
                      {selectedShift.position}
                    </span>
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.85rem', color: '#475569' }}>
                    <span>📍 <strong>Khu vực:</strong> {selectedShift.zone}</span>
                    <span>🕒 <strong>Khung giờ:</strong> {selectedShift.startTime} - {selectedShift.endTime}</span>
                    <span>💰 <strong>Đơn giá:</strong> {selectedShift.hourlyRate?.toLocaleString('vi-VN')} đ/giờ</span>
                    <span>👤 <strong>Trưởng ca:</strong> {selectedShift.leaderName} ({selectedShift.leaderPhone})</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={() => {
                      setEditingShiftId(selectedShift.id);
                      setShiftForm({
                        shiftName: selectedShift.shiftName,
                        position: selectedShift.position,
                        zone: selectedShift.zone,
                        shiftDate: selectedShift.shiftDate,
                        startTime: selectedShift.startTime,
                        endTime: selectedShift.endTime,
                        requiredHeadcount: selectedShift.requiredHeadcount,
                        standbyRatio: selectedShift.standbyRatio || 20,
                        hourlyRate: selectedShift.hourlyRate || 35000,
                        leaderName: selectedShift.leaderName,
                        leaderPhone: selectedShift.leaderPhone,
                        notes: selectedShift.notes || ''
                      });
                      setShowShiftModal(true);
                    }}
                    style={{
                      background: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      padding: '6px 12px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <Edit3 size={14} /> Chỉnh sửa
                  </button>
                  <button
                    onClick={() => setShowAssignModal(true)}
                    style={{
                      background: '#4F46E5',
                      color: '#fff',
                      border: 'none',
                      padding: '6px 14px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <UserPlus size={14} /> Phân công nhân sự
                  </button>
                  <button
                    onClick={exportToExcel}
                    style={{
                      background: '#059669',
                      color: '#fff',
                      border: 'none',
                      padding: '6px 14px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <FileSpreadsheet size={14} /> Xuất Excel Bảng Công
                  </button>
                </div>
              </div>

              {/* Danh sách nhân sự đã phân công: Chính thức & Dự bị */}
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #F1F5F9' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>
                    NHÂN SỰ ĐÃ PHÂN CÔNG (Chính thức: {(selectedShift.assignedStaff || []).filter(s => !s.isStandby).length}/{selectedShift.requiredHeadcount} • Dự bị: {(selectedShift.assignedStaff || []).filter(s => s.isStandby).length}/{selectedShift.standbyHeadcount || 0})
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {(selectedShift.assignedStaff || []).map(staff => (
                    <div
                      key={staff.staffId}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 20,
                        background: staff.isStandby ? 'rgba(139, 92, 246, 0.1)' : 'rgba(79, 70, 229, 0.08)',
                        border: `1px solid ${staff.isStandby ? '#8B5CF6' : '#818CF8'}`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: '0.82rem'
                      }}
                    >
                      <span style={{ fontWeight: 700, color: staff.isStandby ? '#6D28D9' : '#3730A3' }}>
                        {staff.staffName}
                      </span>
                      <span style={{
                        fontSize: '0.7rem',
                        padding: '1px 6px',
                        borderRadius: 8,
                        background: staff.isStandby ? '#8B5CF6' : '#4F46E5',
                        color: '#fff',
                        fontWeight: 600
                      }}>
                        {staff.isStandby ? 'Dự bị' : 'Chính thức'}
                      </span>
                      <button
                        onClick={() => handleRemoveStaff(staff.staffId)}
                        title="Xóa khỏi ca"
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#EF4444',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        <XCircle size={14} />
                      </button>
                    </div>
                  ))}
                  {(selectedShift.assignedStaff || []).length === 0 && (
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      Chưa có nhân sự nào được phân công. Bấm "Phân công nhân sự" để thêm.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* BÀN ĐIỂM DANH TRƯỞNG CA (QR Scanner, Tick tay, Danh sách công) */}
            <div style={{
              background: 'var(--surface-color, #fff)',
              borderRadius: 16,
              border: '1px solid var(--border-color, #E2E8F0)',
              padding: 20
            }}>
              {/* Thanh điều hướng quét QR và chế độ */}
              <div style={{
                background: '#F8FAFC',
                borderRadius: 12,
                padding: 16,
                border: '1px dashed #CBD5E1',
                marginBottom: 20
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <QrCode size={18} color="#4F46E5" /> BÀN ĐIỂM DANH HIỆN TRƯỜNG CỦA TRƯỞNG CA
                    </h4>
                    <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#64748B' }}>
                      Quét mã QR từ điện thoại của nhân sự hoặc nhập chuỗi QR. Kiểm tra giờ ca và chống trùng ca trên máy chủ.
                    </p>
                  </div>

                  {/* Toggle chế độ Vào / Ra */}
                  <div style={{ display: 'flex', gap: 6, background: '#E2E8F0', padding: 3, borderRadius: 10 }}>
                    <button
                      onClick={() => setQrScanMode('CHECK_IN')}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 8,
                        border: 'none',
                        background: qrScanMode === 'CHECK_IN' ? '#10B981' : 'transparent',
                        color: qrScanMode === 'CHECK_IN' ? '#fff' : '#475569',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer'
                      }}
                    >
                      Điểm Danh VÀO (Check-In)
                    </button>
                    <button
                      onClick={() => setQrScanMode('CHECK_OUT')}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 8,
                        border: 'none',
                        background: qrScanMode === 'CHECK_OUT' ? '#EF4444' : 'transparent',
                        color: qrScanMode === 'CHECK_OUT' ? '#fff' : '#475569',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer'
                      }}
                    >
                      Điểm Danh RA (Check-Out)
                    </button>
                  </div>
                </div>

                {/* Form quét QR */}
                <form onSubmit={handleScanQr} style={{ marginTop: 12, display: 'flex', gap: 10 }}>
                  <input
                    type="text"
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    placeholder="Quét mã QR bằng máy quét camera điện thoại hoặc dán chuỗi LUMINA-ATTENDANCE:..."
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid #CBD5E1',
                      fontSize: '0.85rem'
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      background: qrScanMode === 'CHECK_IN' ? '#10B981' : '#EF4444',
                      color: '#fff',
                      border: 'none',
                      padding: '10px 20px',
                      borderRadius: 10,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    Xác Nhận Quét
                  </button>
                </form>
              </div>

              {/* BẢNG ĐIỂM DANH & QUẢN TRỊ CÔNG CỦA CA NÀY */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#475569', textAlign: 'left' }}>
                      <th style={{ padding: '10px 12px' }}>Nhân sự</th>
                      <th style={{ padding: '10px 12px' }}>Vào ca</th>
                      <th style={{ padding: '10px 12px' }}>Ra ca</th>
                      <th style={{ padding: '10px 12px' }}>Trễ / Về sớm</th>
                      <th style={{ padding: '10px 12px' }}>Công (Giờ)</th>
                      <th style={{ padding: '10px 12px' }}>Tạm tính (VNĐ)</th>
                      <th style={{ padding: '10px 12px' }}>Trạng thái</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao tác Trưởng ca</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedShift.assignedStaff || []).map(staff => {
                      const rec = attendanceRecords.find(r => r.staffId === staff.staffId);
                      return (
                        <tr key={staff.staffId} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          {/* Tên & vai trò */}
                          <td style={{ padding: '12px' }}>
                            <div style={{ fontWeight: 700, color: '#1E293B' }}>{staff.staffName}</div>
                            <div style={{ fontSize: '0.75rem', color: staff.isStandby ? '#8B5CF6' : '#64748B' }}>
                              {staff.isStandby ? 'Dự bị' : 'Chính thức'} • {staff.assignedRole}
                            </div>
                          </td>

                          {/* Check in */}
                          <td style={{ padding: '12px' }}>
                            {rec?.checkInTime ? (
                              <div>
                                <span style={{ fontWeight: 700, color: '#059669' }}>
                                  {new Date(rec.checkInTime).toLocaleTimeString('vi-VN')}
                                </span>
                                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                                  {rec.checkInMethod === 'FACE' ? '📷 FaceID' : rec.checkInMethod === 'QR' ? '📱 QR Code' : '✍️ Tick tay'}
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => setManualModal({ staffId: staff.staffId, staffName: staff.staffName, type: 'IN' })}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: 6,
                                  background: '#FEF3C7',
                                  border: '1px solid #F59E0B',
                                  color: '#B45309',
                                  fontSize: '0.75rem',
                                  cursor: 'pointer',
                                  fontWeight: 600
                                }}
                              >
                                Tick vào tay
                              </button>
                            )}
                          </td>

                          {/* Check out */}
                          <td style={{ padding: '12px' }}>
                            {rec?.checkOutTime ? (
                              <div>
                                <span style={{ fontWeight: 700, color: '#4F46E5' }}>
                                  {new Date(rec.checkOutTime).toLocaleTimeString('vi-VN')}
                                </span>
                                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                                  {rec.checkOutMethod === 'FACE' ? '📷 FaceID' : rec.checkOutMethod === 'QR' ? '📱 QR Code' : '✍️ Tick tay'}
                                </div>
                              </div>
                            ) : rec?.checkInTime ? (
                              <button
                                onClick={() => setManualModal({ staffId: staff.staffId, staffName: staff.staffName, type: 'OUT' })}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: 6,
                                  background: '#FEE2E2',
                                  border: '1px solid #EF4444',
                                  color: '#B91C1C',
                                  fontSize: '0.75rem',
                                  cursor: 'pointer',
                                  fontWeight: 600
                                }}
                              >
                                Tick ra tay
                              </button>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>-</span>
                            )}
                          </td>

                          {/* Trễ / Về sớm */}
                          <td style={{ padding: '12px' }}>
                            {rec ? (
                              <div style={{ fontSize: '0.78rem' }}>
                                {rec.lateMinutes > 0 && (
                                  <div style={{ color: '#DC2626', fontWeight: 600 }}>
                                    Trễ {rec.lateMinutes} phút
                                  </div>
                                )}
                                {rec.earlyLeaveMinutes > 0 && (
                                  <div style={{ color: '#D97706', fontWeight: 600 }}>
                                    Về sớm {rec.earlyLeaveMinutes} phút
                                  </div>
                                )}
                                {rec.lateMinutes === 0 && rec.earlyLeaveMinutes === 0 && rec.checkInTime && (
                                  <span style={{ color: '#059669', fontWeight: 600 }}>Đúng giờ</span>
                                )}
                              </div>
                            ) : '-'}
                          </td>

                          {/* Số giờ công */}
                          <td style={{ padding: '12px', fontWeight: 700, color: '#1E293B' }}>
                            {rec?.actualWorkHours ? `${rec.actualWorkHours}h` : '-'}
                          </td>

                          {/* Tiền công tạm tính */}
                          <td style={{ padding: '12px' }}>
                            {rec?.grossPay ? (
                              <div>
                                <div style={{ fontWeight: 700, color: '#0F172A' }}>
                                  {rec.netPay?.toLocaleString('vi-VN')} đ
                                </div>
                                {rec.withholdingTax > 0 && (
                                  <div style={{ fontSize: '0.7rem', color: '#DC2626' }}>
                                    Thuế: -{rec.withholdingTax?.toLocaleString('vi-VN')} đ
                                  </div>
                                )}
                              </div>
                            ) : '-'}
                          </td>

                          {/* Trạng thái duyệt */}
                          <td style={{ padding: '12px' }}>
                            {rec?.isApproved ? (
                              <span style={{
                                padding: '3px 8px',
                                borderRadius: 8,
                                background: 'rgba(16, 185, 129, 0.1)',
                                color: '#059669',
                                fontWeight: 700,
                                fontSize: '0.75rem'
                              }}>
                                Đã duyệt công
                              </span>
                            ) : rec?.checkOutTime ? (
                              <span style={{
                                padding: '3px 8px',
                                borderRadius: 8,
                                background: 'rgba(245, 158, 11, 0.1)',
                                color: '#D97706',
                                fontWeight: 700,
                                fontSize: '0.75rem'
                              }}>
                                Chờ duyệt
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Đang làm</span>
                            )}
                          </td>

                          {/* Thao tác */}
                          <td style={{ padding: '12px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              {rec && !rec.isApproved && rec.checkOutTime && (
                                <button
                                  onClick={() => handleApproveAttendance(rec.id)}
                                  title="Duyệt công cuối ca"
                                  style={{
                                    background: '#10B981',
                                    color: '#fff',
                                    border: 'none',
                                    padding: '4px 8px',
                                    borderRadius: 6,
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  Duyệt
                                </button>
                              )}

                              {rec && (
                                <>
                                  <button
                                    onClick={() => {
                                      setAdjustModal(rec);
                                      setAdjustForm({
                                        actualCheckIn: rec.checkInTime ? new Date(rec.checkInTime).toISOString().slice(0, 16) : '',
                                        actualCheckOut: rec.checkOutTime ? new Date(rec.checkOutTime).toISOString().slice(0, 16) : '',
                                        reason: ''
                                      });
                                    }}
                                    title="Điều chỉnh công (Tạo bản ghi kiểm toán)"
                                    style={{
                                      background: '#F1F5F9',
                                      border: '1px solid #CBD5E1',
                                      padding: '4px 8px',
                                      borderRadius: 6,
                                      fontSize: '0.75rem',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Sửa
                                  </button>

                                  <button
                                    onClick={() => {
                                      setReviewModal(rec);
                                      setReviewForm({
                                        punctuality: rec.rating?.punctuality || 5,
                                        attitude: rec.rating?.attitude || 5,
                                        performance: rec.rating?.performance || 5,
                                        note: rec.rating?.note || ''
                                      });
                                    }}
                                    title="Chấm điểm sau ca"
                                    style={{
                                      background: rec.rating?.totalScore ? '#FEF3C7' : '#F1F5F9',
                                      border: '1px solid #CBD5E1',
                                      color: rec.rating?.totalScore ? '#B45309' : '#475569',
                                      padding: '4px 8px',
                                      borderRadius: 6,
                                      fontSize: '0.75rem',
                                      cursor: 'pointer',
                                      fontWeight: 600
                                    }}
                                  >
                                    ⭐ {rec.rating?.totalScore ? `${rec.rating.totalScore}đ` : 'Chấm'}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div style={{
            background: 'var(--surface-color, #fff)',
            borderRadius: 16,
            border: '1px solid var(--border-color, #E2E8F0)',
            padding: 40,
            textAlign: 'center',
            color: '#64748B'
          }}>
            Vui lòng chọn một ca làm việc từ danh sách bên trái để xem chi tiết và điểm danh.
          </div>
        )}
      </div>

      {/* MODAL TẠO / SỬA CA LÀM VIỆC */}
      {showShiftModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 540,
            maxHeight: '90vh', overflowY: 'auto'
          }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.2rem', fontWeight: 800 }}>
              {editingShiftId ? 'Cập Nhật Ca Làm Việc' : 'Tạo Ca Làm Mới Cho Sự Kiện'}
            </h3>
            <form onSubmit={handleSaveShift} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Tên ca làm việc *</label>
                <input
                  type="text"
                  required
                  value={shiftForm.shiftName}
                  onChange={e => setShiftForm({ ...shiftForm, shiftName: e.target.value })}
                  placeholder="Ví dụ: Ca sáng - Soát vé & Hướng dẫn VIP"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Vị trí chuyên môn *</label>
                  <select
                    value={shiftForm.position}
                    onChange={e => setShiftForm({ ...shiftForm, position: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  >
                    <option value="Soát vé & Hướng dẫn">Soát vé & Hướng dẫn</option>
                    <option value="Hỗ trợ VIP & Lễ tân">Hỗ trợ VIP & Lễ tân</option>
                    <option value="Hậu cần & Setup">Hậu cần & Setup</option>
                    <option value="Điều phối sân khấu">Điều phối sân khấu</option>
                    <option value="An ninh & Trật tự">An ninh & Trật tự</option>
                    <option value="Kỹ thuật & Âm thanh">Kỹ thuật & Âm thanh</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Khu vực làm việc *</label>
                  <input
                    type="text"
                    required
                    value={shiftForm.zone}
                    onChange={e => setShiftForm({ ...shiftForm, zone: e.target.value })}
                    placeholder="Ví dụ: Cổng A, Khán đài B..."
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Ngày làm *</label>
                  <input
                    type="date"
                    required
                    value={shiftForm.shiftDate}
                    onChange={e => setShiftForm({ ...shiftForm, shiftDate: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Giờ bắt đầu *</label>
                  <input
                    type="time"
                    required
                    value={shiftForm.startTime}
                    onChange={e => setShiftForm({ ...shiftForm, startTime: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Giờ kết thúc *</label>
                  <input
                    type="time"
                    required
                    value={shiftForm.endTime}
                    onChange={e => setShiftForm({ ...shiftForm, endTime: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Số người cần *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={shiftForm.requiredHeadcount}
                    onChange={e => setShiftForm({ ...shiftForm, requiredHeadcount: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>% Dự phòng *</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={shiftForm.standbyRatio}
                    onChange={e => setShiftForm({ ...shiftForm, standbyRatio: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Đơn giá (đ/giờ) *</label>
                  <input
                    type="number"
                    min="10000"
                    step="1000"
                    required
                    value={shiftForm.hourlyRate}
                    onChange={e => setShiftForm({ ...shiftForm, hourlyRate: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Họ tên Trưởng ca *</label>
                  <input
                    type="text"
                    required
                    value={shiftForm.leaderName}
                    onChange={e => setShiftForm({ ...shiftForm, leaderName: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>SĐT Trưởng ca *</label>
                  <input
                    type="text"
                    required
                    value={shiftForm.leaderPhone}
                    onChange={e => setShiftForm({ ...shiftForm, leaderPhone: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowShiftModal(false)}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#4F46E5', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Lưu Ca Làm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PHÂN CÔNG NHÂN SỰ TỪ KHO */}
      {showAssignModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 640,
            maxHeight: '90vh', overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                Phân Công Nhân Sự Vào Ca: {selectedShift?.shiftName}
              </h3>
              <button onClick={() => setShowAssignModal(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <input
                type="text"
                value={assignSearch}
                onChange={e => setAssignSearch(e.target.value)}
                placeholder="Tìm theo họ tên, số điện thoại..."
                style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1' }}
              />
            </div>

            <div style={{ maxHeight: 380, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {staffPool
                .filter(s => s.status !== 'TERMINATED')
                .filter(s => !assignSearch || s.fullName.toLowerCase().includes(assignSearch.toLowerCase()) || s.phone?.includes(assignSearch))
                .map(staff => {
                  const isAssigned = (selectedShift?.assignedStaff || []).some(a => a.staffId === staff.userId || a.staffId === staff.id);
                  return (
                    <div
                      key={staff.id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        border: '1px solid #E2E8F0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: isAssigned ? '#F8FAFC' : '#fff'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: '#1E293B', display: 'flex', alignItems: 'center', gap: 8 }}>
                          {staff.fullName}
                          {staff.underageWarning && (
                            <span style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: 6, background: '#FEF3C7', color: '#B45309', fontWeight: 700 }}>
                              15-17 tuổi (Cảnh báo)
                            </span>
                          )}
                          {staff.contractLimitWarning && (
                            <span style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: 6, background: '#FEE2E2', color: '#B91C1C', fontWeight: 700 }}>
                              ≥2 HĐ (Cần chuyển không xác định TH)
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                          SĐT: {staff.phone || 'Chưa cập nhật'} • Tích lũy: {staff.cumulativeWorkDays || 0} ngày làm • {staff.faceCheckinConsent ? '📷 Đã đồng ý FaceID' : 'Chưa FaceID'}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 6 }}>
                        {isAssigned ? (
                          <span style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 700, padding: '4px 8px' }}>
                            ✓ Đã gán vào ca
                          </span>
                        ) : (
                          <>
                            <button
                              onClick={() => handleAssignStaff(staff, false)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 6,
                                background: '#4F46E5',
                                color: '#fff',
                                border: 'none',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              + Chính thức
                            </button>
                            <button
                              onClick={() => handleAssignStaff(staff, true)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 6,
                                background: '#8B5CF6',
                                color: '#fff',
                                border: 'none',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              + Dự bị
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL TICK TAY DỰ PHÒNG CỦA TRƯỞNG CA (BẮT BUỘC LÝ DO) */}
      {manualModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 440 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.15rem', fontWeight: 800, color: '#B45309' }}>
              ✍️ Điểm Danh Tick Tay Dự Phòng ({manualModal.type === 'IN' ? 'VÀO CA' : 'RA CA'})
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.85rem', color: '#475569' }}>
              Nhân sự: <strong>{manualModal.staffName}</strong>. Theo quy định, trưởng ca <strong>bắt buộc phải ghi rõ lý do</strong> tick tay dự phòng thay cho quét QR.
            </p>

            <textarea
              required
              rows={3}
              value={manualReason}
              onChange={e => setManualReason(e.target.value)}
              placeholder="Ví dụ: Điện thoại nhân sự hết pin; Màn hình điện thoại vỡ không hiển thị QR; Camera máy quét bị mờ..."
              style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
              <button
                type="button"
                onClick={() => setManualModal(null)}
                style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleManualCheckIn}
                style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#D97706', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                Xác Nhận Tick Tay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ĐIỀU CHỈNH BẢN GHI ĐIỂM DANH (AUDIT TRAIL KHÔNG SỬA ĐÈ) */}
      {adjustModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem', fontWeight: 800 }}>
              🛡️ Điều Chỉnh Công (Tạo Bản Ghi Kiểm Toán)
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: '#64748B' }}>
              Nhân sự: <strong>{adjustModal.staffName}</strong>. Mọi thay đổi sẽ tạo một bản ghi điều chỉnh lịch sử bất biến và lưu danh tính người duyệt.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Giờ vào thực tế mới</label>
                <input
                  type="datetime-local"
                  value={adjustForm.actualCheckIn}
                  onChange={e => setAdjustForm({ ...adjustForm, actualCheckIn: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Giờ ra thực tế mới</label>
                <input
                  type="datetime-local"
                  value={adjustForm.actualCheckOut}
                  onChange={e => setAdjustForm({ ...adjustForm, actualCheckOut: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Lý do điều chỉnh *</label>
                <textarea
                  rows={2}
                  required
                  value={adjustForm.reason}
                  onChange={e => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                  placeholder="Bắt buộc ghi rõ lý do điều chỉnh..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              {/* Lịch sử điều chỉnh trước đó */}
              {adjustModal.adjustments?.length > 0 && (
                <div style={{ background: '#F8FAFC', padding: 10, borderRadius: 8, fontSize: '0.75rem', maxHeight: 120, overflowY: 'auto' }}>
                  <strong style={{ color: '#475569' }}>Lịch sử điều chỉnh trước đó:</strong>
                  {adjustModal.adjustments.map((a, i) => (
                    <div key={i} style={{ marginTop: 4, color: '#64748B' }}>
                      • {a.field}: {a.oldValue} ➔ {a.newValue} ({a.reason} - bởi {a.adjustedBy})
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setAdjustModal(null)}
                  style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSaveAdjustment}
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#4F46E5', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Lưu Điều Chỉnh
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHẤM ĐIỂM ĐÁNH GIÁ NĂNG LỰC SAU CA */}
      {reviewModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 460 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.2rem', fontWeight: 800 }}>
              ⭐ Chấm Điểm Sau Ca: {reviewModal.staffName}
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: '#64748B' }}>
              Trưởng ca đánh giá chuyên cần, thái độ và hiệu quả công việc theo thang điểm 1-5 sao.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
                  <span>Chuyên cần & Đúng giờ:</span>
                  <span style={{ color: '#D97706' }}>{reviewForm.punctuality} / 5 Sao</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={reviewForm.punctuality}
                  onChange={e => setReviewForm({ ...reviewForm, punctuality: e.target.value })}
                  style={{ width: '100%', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
                  <span>Thái độ & Tác phong làm việc:</span>
                  <span style={{ color: '#D97706' }}>{reviewForm.attitude} / 5 Sao</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={reviewForm.attitude}
                  onChange={e => setReviewForm({ ...reviewForm, attitude: e.target.value })}
                  style={{ width: '100%', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
                  <span>Hiệu quả hoàn thành nhiệm vụ:</span>
                  <span style={{ color: '#D97706' }}>{reviewForm.performance} / 5 Sao</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={reviewForm.performance}
                  onChange={e => setReviewForm({ ...reviewForm, performance: e.target.value })}
                  style={{ width: '100%', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Nhận xét thêm của trưởng ca:</label>
                <textarea
                  rows={2}
                  value={reviewForm.note}
                  onChange={e => setReviewForm({ ...reviewForm, note: e.target.value })}
                  placeholder="Ghi nhận tích cực hoặc điểm cần cải thiện..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setReviewModal(null)}
                  style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleSaveRating}
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#F59E0B', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Lưu Đánh Giá
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
