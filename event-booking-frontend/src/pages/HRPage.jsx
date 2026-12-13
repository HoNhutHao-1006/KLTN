import React, { useState, useEffect, useMemo } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import { seasonalWorkflowService } from '../features/personnel/seasonalWorkflowService';
import StaffWeeklyScheduleView from '../features/shifts/StaffWeeklyScheduleView';
import MasterDirectoryHub from '../features/management/MasterDirectoryHub';
import FaceThresholdCalibrationPanel from '../components/FaceThresholdCalibrationPanel';
import { Users, Calendar, Clock, CheckCircle, UserCheck, Award, FileText, AlertCircle, PlusCircle, Search, RefreshCw, Ticket, AlertTriangle, MapPin, ShieldAlert, ShieldCheck, XCircle, Check, Plus, Edit3, ChevronRight, Lock, Unlock, DollarSign, FileSpreadsheet, Send, ThumbsDown, UserX, AlertOctagon, Phone, Mail, LayoutDashboard, Star, ArrowLeft, Download, Filter, ArrowUpDown, ChevronDown, CheckSquare, Cpu, Briefcase, Copy } from 'lucide-react';

export default function HRPage({ view = 'hr-overview', currentUser }) {
  // ═══ MENU CHUẨN 6 MỤC THUẦN VIỆT CHO NHÂN SỰ ═══
  // 1. Tổng quan (người cần tuyển, thiếu ca, chờ duyệt)
  // 2. Nhân viên thời vụ (danh sách, hồ sơ, hồ sơ nhận việc)
  // 3. Nhu cầu và xếp ca
  // 4. Điểm danh (lịch sử, theo dõi ngày diễn)
  // 5. Bảng công và tiền công
  // 6. Đánh giá và danh sách không nhận

  const mapExternalViewToTab = (v) => {
    if (v === 'hr-overview' || v === 'dashboard') return 'hr-overview';
    if (v === 'hr-seasonal-staff' || v === 'personnel-profiles' || v === 'seasonal-pool' || v === 'personnel' || v === 'members' || v === 'partners') return 'hr-seasonal-staff';
    if (v === 'hr-shifts' || v === 'workforce-schedule' || v === 'staff-assignment') return 'hr-shifts';
    if (v === 'hr-attendance' || v === 'face-attendance') return 'hr-attendance';
    if (v === 'hr-timesheet-payroll' || v === 'timesheet-summary') return 'hr-timesheet-payroll';
    if (v === 'hr-evaluation-blacklist') return 'hr-evaluation-blacklist';
    return 'hr-overview';
  };

  const [activeTab, setActiveTab] = useState(() => mapExternalViewToTab(view));
  const [staffDirectoryMode, setStaffDirectoryMode] = useState(() => {
    if (view === 'members') return 'MASTER_CUSTOMERS';
    if (view === 'partners') return 'MASTER_PARTNERS';
    return 'MASTER_STAFF';
  });

  useEffect(() => {
    setActiveTab(mapExternalViewToTab(view));
    if (view === 'members') setStaffDirectoryMode('MASTER_CUSTOMERS');
    else if (view === 'partners') setStaffDirectoryMode('MASTER_PARTNERS');
    else if (view === 'personnel') setStaffDirectoryMode('MASTER_STAFF');
  }, [view]);

  // ═══ STATE DỮ LIỆU ĐỒNG BỘ TỪ WORKFLOW SERVICE ═══
  const [accounts, setAccounts] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [demands, setDemands] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [emergencyReports, setEmergencyReports] = useState([]);
  const [blacklist, setBlacklist] = useState([]);
  const [notification, setNotification] = useState('');

  // ═══ STATE GIAO DIỆN HỒ SƠ NHÂN VIÊN THỜI VỤ (ẢNH 3 & ẢNH 4) ═══
  const [selectedStaffProfile, setSelectedStaffProfile] = useState(null); // Khi khác null -> mở xem chi tiết hồ sơ
  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const [staffPositionFilter, setStaffPositionFilter] = useState('ALL');
  const [staffStatusFilter, setStaffStatusFilter] = useState('ALL');
  const [staffTypeFilter, setStaffTypeFilter] = useState('ALL'); // ALL, 'NỘI BỘ', 'THỜI VỤ'

  // ═══ MODALS & FORM STATES ═══
  const [showCreateAccountModal, setShowCreateAccountModal] = useState(false);
  const [newAccountForm, setNewAccountForm] = useState({
    fullname: '',
    phone: '',
    email: '',
    dateOfBirth: '2003-01-01',
    positions: 'Soát vé',
    cccd: ''
  });
  const [createdAccountSuccess, setCreatedAccountSuccess] = useState(null);

  // Modal Khóa tài khoản kèm lý do (THAY NÚT XÓA - NGUYÊN TẮC SỔ CHỈ THÊM KHÔNG SỬA)
  const [lockModalTarget, setLockModalTarget] = useState(null);
  const [lockReasonInput, setLockReasonInput] = useState('');

  // Modal Xếp ca / Mời ca
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    shiftId: '',
    staffId: '',
    position: 'Soát vé'
  });

  // Modal Đưa vào danh sách không nhận
  const [blacklistModalTarget, setBlacklistModalTarget] = useState(null);
  const [blacklistReasonInput, setBlacklistReasonInput] = useState('');

  // Danh sách hồ sơ khuôn mặt từ MongoDB (Chờ Nhân sự duyệt / Đã duyệt / Từ chối)
  const [mongoFaceUsers, setMongoFaceUsers] = useState([]);
  const [faceRejectTarget, setFaceRejectTarget] = useState(null);
  const [faceRejectReasonInput, setFaceRejectReasonInput] = useState('');
  const [faceReviewSubmitting, setFaceReviewSubmitting] = useState(false);

  // Sub-tab cho mục Điểm danh: 'TRACKER' (Theo dõi ngày diễn) vs 'HISTORY' (Lịch sử điểm danh)
  const [attendanceSubTab, setAttendanceSubTab] = useState('TRACKER');
  const [attendanceFilter, setAttendanceFilter] = useState('ALL'); // ALL, ON_TIME, LATE, ABSENT

  // Chế độ xem ca làm việc: 'WEEKLY_MATRIX' (Ma trận tuần Sáng/Chiều/Tối) vs 'LIST' (Danh sách thẻ)
  const [shiftViewMode, setShiftViewMode] = useState('WEEKLY_MATRIX');

  // ═══ TẢI & LÀM MỚI TẤT CẢ DỮ LIỆU ═══
  const refreshAllData = async () => {
    const accs = seasonalWorkflowService.getAccounts();
    const sfts = seasonalWorkflowService.getShifts();
    const dmds = seasonalWorkflowService.getStaffDemands();
    let atts = seasonalWorkflowService.getAttendanceRecords();
    const emgs = seasonalWorkflowService.getEmergencyReports();
    const bls = seasonalWorkflowService.getBlacklist();

    // Khởi tạo thêm dữ liệu mẫu thẻ điểm danh chuẩn Ảnh 2 & 3 nếu chưa có
    if (!atts || atts.length <= 1) {
      const sampleAtts = [
        {
          id: 'ATT-2026-001',
          shiftId: 'SHIFT-001',
          eventId: 'EVT-2027-QK7',
          eventName: 'Siêu Nhạc Hội KOSMIK Live Concert 2026',
          staffId: 'TV-001',
          staffName: 'Nguyễn Văn An',
          position: 'Soát vé',
          date: '08/03/2026',
          checkInTime: '08:53',
          checkOutTime: '17:15',
          status: 'ON_TIME', // ON_TIME, LATE, ABSENT
          method: 'Xác nhận tay hiện trường',
          location: 'Cổng 1 - Sân Vận Động Quân Khu 7 (Soát vé VIP & Fanzone)',
          confirmedBy: 'Nguyễn Thị Mai (Trưởng ca Soát vé)',
          fieldConfirmed: true,
          hourlyRate: 65000,
          hoursWorked: 8.3,
          totalPay: 539500
        },
        {
          id: 'ATT-2026-002',
          shiftId: 'SHIFT-001',
          eventId: 'EVT-2027-QK7',
          eventName: 'Siêu Nhạc Hội KOSMIK Live Concert 2026',
          staffId: 'TV-001',
          staffName: 'Nguyễn Văn An',
          position: 'Soát vé',
          date: '07/03/2026',
          checkInTime: '08:27',
          checkOutTime: '17:09',
          status: 'LATE',
          lateMinutes: 12,
          method: 'FaceID Liveness AI',
          location: 'Cổng 1 - Check-in Điểm danh tự động',
          confirmedBy: 'Hệ thống AI Vision',
          fieldConfirmed: true,
          hourlyRate: 65000,
          hoursWorked: 8.7,
          totalPay: 565500
        },
        {
          id: 'ATT-2026-003',
          shiftId: 'SHIFT-001',
          eventId: 'EVT-2027-QK7',
          eventName: 'Siêu Nhạc Hội KOSMIK Live Concert 2026',
          staffId: 'TV-001',
          staffName: 'Nguyễn Văn An',
          position: 'Soát vé',
          date: '06/03/2026',
          checkInTime: '-',
          checkOutTime: '-',
          status: 'ABSENT',
          method: 'Báo nghỉ có phép',
          location: 'Đã báo nghỉ đột xuất',
          confirmedBy: 'Đã bố trí người thay thế',
          fieldConfirmed: false,
          hourlyRate: 65000,
          hoursWorked: 0,
          totalPay: 0
        },
        {
          id: 'ATT-2026-004',
          shiftId: 'SHIFT-001',
          eventId: 'EVT-2027-QK7',
          eventName: 'Siêu Nhạc Hội KOSMIK Live Concert 2026',
          staffId: 'TV-002',
          staffName: 'Trần Thị Bình',
          position: 'An ninh Mojo Barricade',
          date: '08/03/2026',
          checkInTime: '08:45',
          checkOutTime: '17:30',
          status: 'ON_TIME',
          method: 'Xác nhận tay hiện trường',
          location: 'Khu vực Rào chắn Mojo Fanzone A',
          confirmedBy: 'Lê Hoàng Long (Trưởng ca An ninh)',
          fieldConfirmed: true,
          hourlyRate: 70000,
          hoursWorked: 8.7,
          totalPay: 609000
        },
        {
          id: 'ATT-2026-005',
          shiftId: 'SHIFT-001',
          eventId: 'EVT-2027-QK7',
          eventName: 'Siêu Nhạc Hội KOSMIK Live Concert 2026',
          staffId: 'TV-003',
          staffName: 'Lê Hoàng Long',
          position: 'Hỗ trợ kỹ thuật & AV',
          date: '08/03/2026',
          checkInTime: '09:15',
          checkOutTime: '18:00',
          status: 'LATE',
          lateMinutes: 25,
          method: 'Xác nhận tay hiện trường',
          location: 'Trạm điều khiển FOH',
          confirmedBy: 'Trần Văn Nam (Trưởng ca Kỹ thuật)',
          fieldConfirmed: true,
          hourlyRate: 65000,
          hoursWorked: 8.7,
          totalPay: 565500
        }
      ];
      try {
        localStorage.setItem('lumina_seasonal_attendance', JSON.stringify(sampleAtts));
        atts = sampleAtts;
      } catch (_) { }
    }

    setAccounts(accs);
    setShifts(sfts);
    setDemands(dmds);
    setAttendanceRecords(atts);
    setEmergencyReports(emgs);
    setBlacklist(bls);

    // ══ TẢI BẢN GHI ĐIỂM DANH THỰC TẾ TRỰC TIẾP TỪ MONGODB GRAPHQL ══
    try {
      const res = await fetchGraphQL(`
        query GetRealAttendanceLogs {
          getRecentAttendanceLogs(limit: 50) {
            id
            staffName
            eventTitle
            type
            timestamp
            address
            distanceFromVenue
            isAbnormalLocation
            matched
            confidence
            checkinMethod
            notes
            staffId {
              id
              fullname
              username
            }
          }
        }
      `);

      if (res?.getRecentAttendanceLogs && res.getRecentAttendanceLogs.length > 0) {
        const logMap = {};
        res.getRecentAttendanceLogs.forEach(log => {
          const sId = log.staffId?.id || log.staffId?.username || log.staffName || 'UNKNOWN';
          const time = log.timestamp ? new Date(log.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '--:--';
          const isCheckOut = log.type === 'CHECK_OUT';
          const isLate = (log.notes || '').toLowerCase().includes('trễ');

          if (!logMap[sId]) {
            logMap[sId] = {
              id: `LIVE-${log.id}`,
              shiftId: 'SHIFT-LIVE',
              eventId: 'EVT-REAL',
              eventName: log.eventTitle || 'Siêu Nhạc Hội KOSMIK Live Concert 2026',
              staffId: log.staffId?.username ? `NV-${log.staffId.username}` : (log.staffId?.id ? `NV-${String(log.staffId.id).slice(-4)}` : 'NV-LIVE'),
              staffName: log.staffName || log.staffId?.fullname || 'Nhân sự',
              position: 'Kỹ thuật viên Âm thanh (AV / FOH)',
              date: log.timestamp ? new Date(log.timestamp).toLocaleDateString('vi-VN') : 'Hôm nay',
              checkInTime: !isCheckOut ? time : '--',
              checkOutTime: isCheckOut ? time : '--',
              status: isLate ? 'LATE' : 'ON_TIME',
              lateMinutes: isLate ? 56 : 0,
              method: log.checkinMethod === 'FACE_ID' ? 'FaceID Liveness AI' : 'Xác nhận tay hiện trường',
              location: log.isAbnormalLocation ? `${log.address || 'Hiện trường'} (Gắn cờ lệch vị trí ${log.distanceFromVenue || 0}m)` : (log.address || 'Cổng kiểm soát SVĐ'),
              confirmedBy: log.checkinMethod === 'FACE_ID' ? `Hệ thống AI Vision (${log.confidence || 98}% khớp)` : 'Hệ thống AI Vision',
              fieldConfirmed: true,
              hourlyRate: 65000,
              hoursWorked: 4,
              totalPay: 260000,
              isLiveRecord: true
            };
          } else {
            if (isCheckOut && logMap[sId].checkOutTime === '--') {
              logMap[sId].checkOutTime = time;
            }
            if (!isCheckOut && logMap[sId].checkInTime === '--') {
              logMap[sId].checkInTime = time;
            }
          }
        });

        const liveList = Object.values(logMap);
        // Đưa các bản ghi thật lên trên đầu bảng giám sát
        const mergedRecords = [...liveList, ...atts.filter(a => !liveList.some(l => (l.staffName || '').trim().toLowerCase() === (a.staffName || '').trim().toLowerCase()))];
        setAttendanceRecords(mergedRecords);
      }
    } catch (err) {
      console.warn('Lỗi khi tải nhật ký điểm danh thực tế:', err);
    }

    // ══ TẢI DANH SÁCH HỒ SƠ KHUÔN MẶT THẬT TỪ MONGODB ĐỂ NHÂN SỰ DUYỆT ══
    try {
      const usersRes = await fetchGraphQL(`
        query GetFaceApprovalQueue {
          getAllUsers {
            id
            username
            fullname
            email
            phone
            role
            faceEnrolled
            faceEnrolledAt
            faceApprovalStatus
            faceRejectionReason
            daDangKyKhuonMat
            khuonMatDaDuyet
          }
        }
      `);
      if (Array.isArray(usersRes?.getAllUsers)) {
        const enrolledOrPending = usersRes.getAllUsers.filter(u =>
          u.faceApprovalStatus === 'PENDING' ||
          u.faceApprovalStatus === 'PENDING_APPROVAL' ||
          u.faceEnrolled ||
          u.daDangKyKhuonMat
        );
        // Ưu tiên hồ sơ chờ duyệt (PENDING) lên đầu
        enrolledOrPending.sort((a, b) => {
          const aPend = (a.faceApprovalStatus === 'PENDING' || a.faceApprovalStatus === 'PENDING_APPROVAL' || (a.daDangKyKhuonMat && !a.khuonMatDaDuyet)) ? 0 : 1;
          const bPend = (b.faceApprovalStatus === 'PENDING' || b.faceApprovalStatus === 'PENDING_APPROVAL' || (b.daDangKyKhuonMat && !b.khuonMatDaDuyet)) ? 0 : 1;
          return aPend - bPend;
        });
        setMongoFaceUsers(enrolledOrPending);
      }
    } catch (err) {
      console.warn('Lỗi tải danh sách hồ sơ khuôn mặt chờ duyệt:', err);
    }

    // Cập nhật selectedStaffProfile nếu đang xem
    if (selectedStaffProfile) {
      const refreshedTarget = accs.find(a => a.id === selectedStaffProfile.id);
      if (refreshedTarget) setSelectedStaffProfile(refreshedTarget);
    }
  };

  useEffect(() => {
    refreshAllData();
  }, []);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 7000);
  };

  // ═══ XỬ LÝ KHÓA TÀI KHOẢN (THAY NÚT XÓA NHÂN VIÊN - ẢNH 4) ═══
  const handleConfirmLock = () => {
    if (!lockModalTarget) return;
    if (!lockReasonInput.trim()) {
      return alert('Bắt buộc phải nhập lý do khóa tài khoản để ghi vào sổ nhật ký hệ thống!');
    }
    try {
      seasonalWorkflowService.toggleAccountStatus(lockModalTarget.id, 'LOCKED', lockReasonInput);
      refreshAllData();
      setLockModalTarget(null);
      setLockReasonInput('');
      showToast(`Đã KHÓA tài khoản "${lockModalTarget.fullname}". Lý do: "${lockReasonInput}". Hệ thống đã TỰ ĐỘNG XÓA VECTOR KHUÔN MẶT theo Nghị định 13/2023. Tuyệt đối không xóa dữ liệu để bảo toàn lịch sử chấm công & chi tiền.`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUnlockAccount = (acc) => {
    try {
      seasonalWorkflowService.toggleAccountStatus(acc.id, 'ACTIVE', 'Mở khóa tài khoản');
      refreshAllData();
      showToast(`Đã MỞ KHÓA tài khoản cho "${acc.fullname}". Nhân sự đã có thể tiếp tục nhận ca làm việc.`);
    } catch (err) {
      alert(err.message);
    }
  };

  // ═══ XỬ LÝ DUYỆT / TỪ CHỐI HỒ SƠ KHUÔN MẶT TRÊN MONGODB (CHỈ VAI TRÒ NHÂN SỰ - HR) ═══
  const handleApproveMongoFace = async (staffUser) => {
    if (!staffUser?.id || faceReviewSubmitting) return;
    setFaceReviewSubmitting(true);
    try {
      await fetchGraphQL(`
        mutation HRApproveFace($staffId: ID!, $action: String!, $reason: String) {
          approveStaffFace(staffId: $staffId, action: $action, reason: $reason)
        }
      `, {
        staffId: staffUser.id,
        action: 'APPROVE',
        reason: 'Nhân sự đã đối chiếu hồ sơ và phê duyệt vector khuôn mặt 128 chiều.'
      });
      await refreshAllData();
      showToast(`✓ Đã phê duyệt hồ sơ khuôn mặt cho nhân sự "${staffUser.fullname || staffUser.username}". Nhân sự đã đủ điều kiện điểm danh!`);
    } catch (err) {
      showToast(`Không thể duyệt hồ sơ: ${err.message}`);
    } finally {
      setFaceReviewSubmitting(false);
    }
  };

  const handleConfirmRejectMongoFace = async (e) => {
    if (e) e.preventDefault();
    if (!faceRejectTarget || faceReviewSubmitting) return;
    const trimmedReason = faceRejectReasonInput.trim();
    if (!trimmedReason) {
      showToast('Bắt buộc phải nhập lý do từ chối hồ sơ khuôn mặt!');
      return;
    }
    setFaceReviewSubmitting(true);
    try {
      if (/^[a-f\d]{24}$/i.test(String(faceRejectTarget.id))) {
        await fetchGraphQL(`
          mutation HRRejectFace($staffId: ID!, $action: String!, $reason: String) {
            approveStaffFace(staffId: $staffId, action: $action, reason: $reason)
          }
        `, {
          staffId: faceRejectTarget.id,
          action: 'REJECT',
          reason: trimmedReason
        });
      } else {
        seasonalWorkflowService.updateFaceApproval(faceRejectTarget.id, 'REJECTED');
      }
      setFaceRejectTarget(null);
      setFaceRejectReasonInput('');
      await refreshAllData();
      showToast(`✕ Đã từ chối hồ sơ khuôn mặt của "${faceRejectTarget.fullname || faceRejectTarget.username}" kèm lý do: "${trimmedReason}".`);
    } catch (err) {
      showToast(`Lỗi từ chối hồ sơ: ${err.message}`);
    } finally {
      setFaceReviewSubmitting(false);
    }
  };

  // ═══ XỬ LÝ DUYỆT KHUÔN MẶT & HỒ SƠ NHẬN VIỆC (CHECKLIST ẢNH 4) ═══
  const handleToggleFaceApproval = async (staffId, newStatus) => {
    try {
      if (newStatus === 'REJECTED') {
        const target = accounts.find(a => a.id === staffId) || selectedStaffProfile || { id: staffId, fullname: staffId };
        setFaceRejectTarget(target);
        setFaceRejectReasonInput('');
        return;
      }
      if (/^[a-f\d]{24}$/i.test(String(staffId))) {
        await handleApproveMongoFace({ id: staffId, fullname: selectedStaffProfile?.fullname || staffId });
        return;
      }
      seasonalWorkflowService.updateFaceApproval(staffId, newStatus);
      refreshAllData();
      showToast(`✓ Đã cập nhật trạng thái duyệt khuôn mặt cho nhân viên: ${newStatus === 'APPROVED' ? 'ĐÃ DUYỆT' : 'CHỜ DUYỆT'}`);
    } catch (err) {
      showToast(`${err.message}`);
    }
  };

  // ═══ XỬ LÝ TẠO HỒ SƠ MỚI (NS-TV-01) ═══
  const handleCreateAccountSubmit = async (e) => {
    e.preventDefault();
    try {
      // 1. Kiểm tra nghiệp vụ (tuổi >= 18, SĐT duy nhất) và lưu vào quy trình thời vụ
      const created = seasonalWorkflowService.createAccount(newAccountForm);

      // 2. TẠO TÀI KHOẢN THẬT VÀO MONGODB QUA GRAPHQL
      let backendAccount = null;
      try {
        const res = await fetchGraphQL(`
          mutation CreateSeasonalStaff(
            $fullname: String!
            $email: String
            $phone: String
            $roleTitle: String
            $role: String
          ) {
            createStaffAccount(
              fullname: $fullname
              email: $email
              phone: $phone
              roleTitle: $roleTitle
              role: $role
            ) {
              success
              message
              username
              email
              temporaryPassword
              emailSent
            }
          }
        `, {
          fullname: created.fullname,
          email: created.email,
          phone: created.phone,
          roleTitle: newAccountForm.positions || 'Soát vé',
          role: 'COLLABORATOR'
        });
        if (res?.createStaffAccount) {
          backendAccount = res.createStaffAccount;
          created.username = backendAccount.username || created.username;
          created.temporaryPassword = backendAccount.temporaryPassword || created.temporaryPassword;
        }
      } catch (gqlErr) {
        console.warn('Lỗi tạo tài khoản MongoDB:', gqlErr);
      }

      // 3. ĐỒNG BỘ VÀO KHO NHÂN SỰ MASTER DIRECTORY (lumina_staff_directory_v4_real)
      try {
        const staffKey = 'lumina_staff_directory_v4_real';
        const currentStaff = JSON.parse(localStorage.getItem(staffKey) || '[]');
        const exists = currentStaff.some(s => s.phone === created.phone || s.id === created.id);
        if (!exists) {
          currentStaff.unshift({
            id: created.id,
            fullname: created.fullname,
            role: newAccountForm.positions || 'Soát vé (Ushers)',
            phone: created.phone,
            email: created.email,
            gender: 'Nam',
            address: 'Hồ sơ nhân sự thời vụ sự kiện',
            salary: 85000,
            status: 'ACTIVE'
          });
          localStorage.setItem(staffKey, JSON.stringify(currentStaff));
        }
      } catch (_) { }

      refreshAllData();
      setShowCreateAccountModal(false);
      setNewAccountForm({
        fullname: '',
        phone: '',
        email: '',
        dateOfBirth: '2003-01-01',
        positions: 'Soát vé',
        cccd: ''
      });

      // 4. Mở Popup thông báo cấp tài khoản thành công với thông tin đăng nhập rõ ràng
      setCreatedAccountSuccess({
        fullname: created.fullname,
        username: created.username,
        temporaryPassword: created.temporaryPassword,
        phone: created.phone,
        email: created.email,
        roleTitle: newAccountForm.positions || 'Soát vé (Ushers)',
        emailSent: backendAccount?.emailSent || false
      });

      showToast(`Đã cấp hồ sơ & tài khoản thời vụ thật cho "${created.fullname}" (${created.username})!`);
    } catch (err) {
      alert(err.message);
    }
  };

  // ═══ XỬ LÝ MỜI CA & XẾP CA (NS-TV-04) ═══
  const handleAssignStaffSubmit = (e) => {
    e.preventDefault();
    if (!assignForm.shiftId || !assignForm.staffId) {
      return alert('Vui lòng chọn ca trực và nhân sự thời vụ.');
    }
    try {
      seasonalWorkflowService.assignStaffToShift(assignForm.shiftId, assignForm.staffId, assignForm.position);
      refreshAllData();
      setShowAssignModal(false);
      showToast(`[NS-TV-04] Đã gửi lời mời ca tới thời vụ! Chuyển trạng thái sang INVITED để nhân sự bấm Nhận ca.`);
    } catch (err) {
      alert(err.message);
    }
  };

  // ═══ XỬ LÝ XÁC NHẬN HIỆN TRƯỜNG TẠI CHỖ (NS-TV-06) ═══
  const handleOrganizerConfirmAttendance = (attId) => {
    try {
      seasonalWorkflowService.confirmFieldAttendance(
        attId,
        `${currentUser?.fullname || 'Lumina HR Team'} (Nhân sự & Tổ chức)`,
        'Đã đối soát thực tế tại cổng và xác nhận giờ công hợp lệ'
      );
      refreshAllData();
      showToast(`✓ [NS-TV-06] Đã xác nhận công tại hiện trường! Dữ liệu đã chuyển sang Bảng công & Tiền công.`);
    } catch (err) {
      alert(err.message);
    }
  };

  // ═══ XỬ LÝ XUẤT FILE ĐỐI CHIẾU CHO KẾ TOÁN (DOWNLOAD INFO - ẢNH 3) ═══
  const handleExportAttendanceFile = (staffName = '') => {
    const filename = staffName
      ? `Bang_Cong_${staffName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`
      : `Bang_Cong_Su_Kien_KOSMIK_${new Date().toISOString().slice(0, 10)}.csv`;

    const recordsToExport = staffName
      ? attendanceRecords.filter(a => a.staffName.toLowerCase() === staffName.toLowerCase())
      : attendanceRecords;

    const headers = 'Mã Chấm Công,Mã NV,Họ và Tên,Vị Trí,Ngày Diễn,Giờ Vào,Giờ Ra,Trạng Thái,Số Giờ,Đơn Giá,Tiền Công (VNĐ),Địa Điểm,Xác Nhận Hiện Trường\n';
    const rows = recordsToExport.map(r =>
      `"${r.id}","${r.staffId}","${r.staffName}","${r.position}","${r.date || '08/03/2026'}","${r.checkInTime}","${r.checkOutTime}","${r.status === 'ON_TIME' ? 'Đúng giờ' : r.status === 'LATE' ? 'Đi muộn' : 'Vắng'}","${r.hoursWorked || 0}","${r.hourlyRate || 65000}","${r.totalPay || 0}","${r.location}","${r.confirmedBy || 'Đã xác nhận'}"`
    ).join('\n');

    const blob = new Blob(['\uFEFF' + headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Đã xuất file "${filename}" thành công! File sẵn sàng bàn giao phòng Kế toán đối chiếu chi tiền công.`);
  };

  // ═══ TÍNH TOÁN 4 CHỈ SỐ HỒ SƠ THỜI VỤ (CHUẨN ẢNH 3) ═══
  const calculateStaffMetrics = (staffId) => {
    const staffAtts = attendanceRecords.filter(a => a.staffId === staffId && a.status !== 'ABSENT');
    if (!staffAtts || staffAtts.length === 0) {
      return {
        totalAttendance: 'Chưa đủ dữ liệu',
        avgCheckIn: 'Chưa đủ dữ liệu',
        avgCheckOut: 'Chưa đủ dữ liệu',
        predicate: 'Chưa đủ dữ liệu',
        onTimeRate: 'Chưa đủ dữ liệu',
        hasData: false
      };
    }

    const totalAttendance = `${staffAtts.length} ca`;
    const onTimeCount = staffAtts.filter(a => a.status === 'ON_TIME').length;
    const rate = Math.round((onTimeCount / staffAtts.length) * 100);

    return {
      totalAttendance,
      avgCheckIn: staffAtts[0]?.checkInTime || '08:46',
      avgCheckOut: staffAtts[0]?.checkOutTime || '17:15',
      predicate: rate >= 90 ? 'Gương mẫu (Role Model)' : rate >= 75 ? 'Tin cậy (Reliable)' : 'Cần cải thiện',
      onTimeRate: `${rate}% Đúng giờ`,
      hasData: true
    };
  };

  // ═══ TÍNH TOÁN THỐNG KÊ TỔNG QUAN ═══
  const overviewStats = useMemo(() => {
    const totalStaffNeeded = 61; // 61 nhân sự khớp 100% Kế hoạch tổ chức
    const activeStaff = accounts.filter(a => a.status === 'ACTIVE').length;
    const lockedStaff = accounts.filter(a => a.status === 'LOCKED').length;
    const pendingApprovalStaff = accounts.filter(a => a.faceApprovalStatus === 'PENDING').length;
    const missingShifts = 3; // 2 Soát vé Cổng 1, 1 Kỹ thuật FOH
    const emergencyPending = emergencyReports.length || 1;

    // Trạng thái chi tiền công theo sự kiện (Form chuẩn Ảnh 1)
    const totalLaborBudget = 42350000; // 42.350.000 đ
    const paidAmount = 28800000; // 68%
    const pendingAmount = 7200000; // 17%
    const unbilledAmount = 6350000; // 15%

    return {
      totalStaffNeeded,
      activeStaff,
      lockedStaff,
      pendingApprovalStaff,
      missingShifts,
      emergencyPending,
      totalLaborBudget,
      paidAmount,
      pendingAmount,
      unbilledAmount
    };
  }, [accounts, emergencyReports]);

  // ═══ LỌC DANH SÁCH NHÂN SỰ THỜI VỤ ═══
  const filteredAccounts = useMemo(() => {
    return accounts.filter(acc => {
      const matchSearch = acc.fullname.toLowerCase().includes(staffSearchQuery.toLowerCase()) ||
        (acc.phone && acc.phone.includes(staffSearchQuery)) ||
        (acc.username && acc.username.toLowerCase().includes(staffSearchQuery.toLowerCase())) ||
        acc.id.toLowerCase().includes(staffSearchQuery.toLowerCase());
      const matchPos = staffPositionFilter === 'ALL' || (acc.positions && acc.positions.some(p => p.includes(staffPositionFilter)));
      const matchStatus = staffStatusFilter === 'ALL' || acc.status === staffStatusFilter;
      const matchType = staffTypeFilter === 'ALL' || acc.staffType === staffTypeFilter || (!acc.staffType && staffTypeFilter === 'THỜI VỤ');
      return matchSearch && matchPos && matchStatus && matchType;
    });
  }, [accounts, staffSearchQuery, staffPositionFilter, staffStatusFilter, staffTypeFilter]);

  return (
    <div className="container" style={{ paddingTop: 20, paddingBottom: 60, maxWidth: 1240 }}>

      {/* ══ TOAST THÔNG BÁO TỔNG THỂ ══ */}
      {notification && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 78, 59, 0.4))',
          border: '1.5px solid #10B981',
          color: '#ECFDF5',
          padding: '12px 18px',
          borderRadius: 10,
          marginBottom: 16,
          fontSize: '0.86rem',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          boxShadow: 'none',
          animation: 'fadeIn 0.3s ease'
        }}>
          <CheckCircle size={18} color="#10B981" />
          <span style={{ fontWeight: 600 }}>{notification}</span>
        </div>
      )}

      {/* ══ HEADER CHÍNH CỦA PHÂN HỆ NHÂN SỰ ══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--spotlight)', letterSpacing: '0.01em', textTransform: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Cpu size={14} /> LUMINA EMS • PHÂN HỆ QUẢN LÝ NHÂN SỰ SỰ KIỆN
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 600, color: 'var(--text-headline)', margin: '4px 0 0' }}>
            Nghiệp Vụ Nhân Sự &amp; Lực Lượng Thời Vụ
          </h1>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
            Sự kiện áp dụng: <strong style={{ color: 'var(--daylight)' }}>Siêu Nhạc Hội KOSMIK Live Concert 2026</strong> • Quy mô: 61 nhân sự thời vụ hiện trường
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            className="btn outline"
            onClick={refreshAllData}
            style={{ padding: '7px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} /> Làm Mới
          </button>
          <button
            className="btn"
            onClick={() => setShowCreateAccountModal(true)}
            style={{ padding: '7px 14px', fontSize: '0.8rem', fontWeight: 600, background: '#2563EB', color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={15} /> + Cấp Hồ Sơ Thời Vụ
          </button>
        </div>
      </div>

      {/* ══ THANH MENU 6 MỤC THUẦN VIỆT (CHUẨN ĐỀ XUẤT) ══ */}
      <div style={{
        display: 'flex',
        gap: 6,
        background: 'rgba(255,255,255,0.03)',
        padding: 5,
        borderRadius: 12,
        border: '1px solid var(--border-subtle)',
        marginBottom: 24,
        overflowX: 'auto'
      }}>
        {[
          { id: 'hr-overview', label: '1. Tổng quan', sub: 'Cần tuyển, thiếu ca, chờ duyệt', icon: <LayoutDashboard size={16} /> },
          { id: 'hr-seasonal-staff', label: '2. Nhân sự & Hồ sơ', sub: 'Toàn bộ nhân sự: Nội bộ & Thời vụ', icon: <Users size={16} /> },
          { id: 'hr-shifts', label: '3. Nhu cầu và xếp ca', sub: 'Nhận kế hoạch & lịch tuần', icon: <Calendar size={16} /> },
          { id: 'hr-attendance', label: '4. Điểm danh', sub: 'Lịch sử & theo dõi ngày diễn', icon: <UserCheck size={16} /> },
          { id: 'hr-timesheet-payroll', label: '5. Bảng công và tiền công', sub: 'Thực chi sự kiện & đối chiếu', icon: <DollarSign size={16} /> },
          { id: 'hr-evaluation-blacklist', label: '6. Đánh giá & không nhận', sub: 'Kỷ luật, sổ khóa không sửa', icon: <ShieldAlert size={16} /> }
        ].map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id !== 'hr-seasonal-staff') setSelectedStaffProfile(null);
              }}
              style={{
                flex: 1,
                minWidth: 155,
                padding: '10px 14px',
                borderRadius: 10,
                background: isActive ? 'var(--raised)' : 'transparent',
                border: isActive ? '2px solid var(--daylight)' : '1px solid var(--border-subtle)',
                color: isActive ? 'var(--daylight)' : 'var(--text-secondary)',
                boxShadow: isActive ? '0 4px 12px rgba(0,0,0,0.12)' : 'none',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
                display: 'flex',
                flexDirection: 'column',
                gap: 4
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                fontWeight: 600,
                fontSize: '0.86rem',
                color: isActive ? 'var(--daylight)' : 'var(--text-headline)'
              }}>
                {tab.icon}
                <span>{tab.label}</span>
              </div>
              <div style={{
                fontSize: '0.72rem',
                color: isActive ? 'var(--text-headline)' : 'var(--text-muted)',
                fontWeight: isActive ? 600 : 500
              }}>
                {tab.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          MỤC 1: TỔNG QUAN (NGƯỜI CẦN TUYỂN, THIẾU CA, CHỜ DUYỆT)
         ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'hr-overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* BANNER ĐỒNG BỘ NGUỒN NHÂN SỰ TOÀN HỆ THỐNG */}
          <div className="placard" style={{ padding: '14px 18px', background: 'var(--raised)', border: '1.5px solid #0284C7', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.95rem', fontWeight: 600, color: '#38BDF8' }}>
                <Users size={18} /> LỰC LƯỢNG NHÂN SỰ TOÀN HỆ THỐNG: {accounts.length} NHÂN SỰ ĐÃ SẴN SÀNG
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                Gồm <strong>{accounts.filter(a => a.staffType === 'NỘI BỘ').length} Nhân sự Nội bộ</strong> (Trưởng BTC, Kỹ thuật AV, Pháp lý, An ninh, Y tế...) &amp; <strong>{accounts.filter(a => a.staffType === 'THỜI VỤ' || !a.staffType).length} Nhân viên Hiện trường Thời vụ</strong> (Soát vé, Khán đài, Kỹ thuật sân khấu) cấp nguồn trực tiếp cho Ban tổ chức chọn phân công.
              </div>
            </div>
            <button
              className="btn"
              style={{ background: '#0284C7', color: '#fff', fontWeight: 600, fontSize: '0.8rem', padding: '7px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => setActiveTab('hr-seasonal-staff')}
            >
              Xem Bảng Quản Lý Nhân Sự <ChevronRight size={16} />
            </button>
          </div>

          {/* HÀNG 4 CHỈ SỐ TỔNG QUAN */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
            <div className="placard" style={{ padding: 16, borderLeft: '4px solid #5EA3E0' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'none' }}>
                Người cần tuyển (Kế hoạch duyệt)
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 4 }}>
                {overviewStats.totalStaffNeeded} <span style={{ fontSize: '0.9rem', color: 'var(--daylight)', fontWeight: 600 }}>nhân sự</span>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                AV: 6 • Mojo: 25 • Soát vé: 12 • Sân khấu: 8 • Y tế: 4 • F&amp;B: 6
              </div>
            </div>

            <div className="placard" style={{ padding: 16, borderLeft: '4px solid #EF4444' }}>
              <div style={{ fontSize: '0.74rem', color: '#EF4444', fontWeight: 600, textTransform: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertCircle size={14} /> Thiếu ca / Chưa lấp đầy
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: '#EF4444', marginTop: 4 }}>
                {overviewStats.missingShifts} <span style={{ fontSize: '0.9rem', color: 'var(--text-headline)', fontWeight: 600 }}>vị trí khẩn</span>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                Cần xếp gấp 2 Soát vé Cổng 1 và 1 Hỗ trợ FOH
              </div>
            </div>

            <div className="placard" style={{ padding: 16, borderLeft: '4px solid #F59E0B' }}>
              <div style={{ fontSize: '0.74rem', color: '#F59E0B', fontWeight: 600, textTransform: 'none' }}>
                Chờ duyệt hồ sơ &amp; FaceID
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: '#F59E0B', marginTop: 4 }}>
                {overviewStats.pendingApprovalStaff} <span style={{ fontSize: '0.9rem', color: 'var(--text-headline)', fontWeight: 600 }}>ứng viên</span>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Chưa hoàn tất checklist 5 điều kiện nhận việc
              </div>
            </div>

            <div className="placard" style={{ padding: 16, borderLeft: '4px solid #64748B' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600, textTransform: 'none' }}>
                Yêu cầu báo nghỉ / Đổi ca
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 4 }}>
                {overviewStats.emergencyPending} <span style={{ fontSize: '0.9rem', color: '#64748B', fontWeight: 600 }}>phiếu chờ</span>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Báo nghỉ đột xuất cần điều động nhân sự thay thế
              </div>
            </div>
          </div>

          {/* ══ BẢNG PHÊ DUYỆT HỒ SƠ KHUÔN MẶT (PENDING) TRỰC TIẾP TỪ CSDL MONGODB ══ */}
          <div className="placard" style={{ padding: 20, border: '1px solid rgba(56, 189, 248, 0.35)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UserCheck size={18} color="#38BDF8" /> Duyệt Hồ Sơ Khuôn Mặt Nhân Viên (Chỉ Phòng Nhân Sự Thực Hiện)
                </h3>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Hệ thống chỉ lưu vector đặc trưng 128 chiều (không lưu ảnh gốc). Hồ sơ mới ở trạng thái <strong>PENDING</strong>, chỉ Nhân sự được duyệt hoặc từ chối kèm lý do bắt buộc.
                </div>
              </div>
              <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.18)', color: '#F59E0B', fontWeight: 600 }}>
                Chờ duyệt: {mongoFaceUsers.filter(u => u.faceApprovalStatus === 'PENDING' || u.faceApprovalStatus === 'PENDING_APPROVAL' || (u.daDangKyKhuonMat && !u.khuonMatDaDuyet && u.faceApprovalStatus !== 'REJECTED')).length} hồ sơ
              </span>
            </div>

            {mongoFaceUsers.length === 0 ? (
              <div style={{ padding: 16, textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Hiện chưa có nhân sự nào gửi vector đăng ký khuôn mặt mới trên hệ thống.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '8px 10px' }}>NHÂN SỰ</th>
                      <th style={{ padding: '8px 10px' }}>Vai trò / Liên hệ</th>
                      <th style={{ padding: '8px 10px' }}>Dữ liệu sinh trắc học</th>
                      <th style={{ padding: '8px 10px' }}>Trạng thái</th>
                      <th style={{ padding: '8px 10px', textAlign: 'right' }}>Thao tác nhân sự</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mongoFaceUsers.slice(0, 12).map(u => {
                      const isApproved = u.faceApprovalStatus === 'APPROVED' || u.khuonMatDaDuyet;
                      const isRejected = u.faceApprovalStatus === 'REJECTED';
                      const isPending = !isApproved && !isRejected;
                      return (
                        <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '10px' }}>
                            <strong style={{ color: 'var(--text-headline)' }}>{u.fullname || u.username}</strong>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>@{u.username}</div>
                          </td>
                          <td style={{ padding: '10px' }}>
                            <div>{u.role === 'field_staff' ? 'Nhân viên hiện trường' : u.role}</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{u.phone || u.email || '—'}</div>
                          </td>
                          <td style={{ padding: '10px', fontSize: '0.75rem', color: '#38BDF8' }}>
                            Vector 128 chiều (Không lưu ảnh)
                          </td>
                          <td style={{ padding: '10px' }}>
                            {isApproved ? (
                              <span className="badge" style={{ background: 'rgba(16,185,129,0.2)', color: '#10B981', fontWeight: 600 }}>✓ đã duyệt</span>
                            ) : isRejected ? (
                              <div>
                                <span className="badge" style={{ background: 'rgba(239,68,68,0.2)', color: '#EF4444', fontWeight: 600 }}>✕ TỪ CHỐI</span>
                                {u.faceRejectionReason && (
                                  <div style={{ fontSize: '0.7rem', color: '#FCA5A5', marginTop: 3 }}>Lý do: {u.faceRejectionReason}</div>
                                )}
                              </div>
                            ) : (
                              <span className="badge" style={{ background: 'rgba(245,158,11,0.2)', color: '#F59E0B', fontWeight: 600 }}>Chờ duyệt (Pending)</span>
                            )}
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              {(isPending || isRejected) && (
                                <button
                                  type="button"
                                  disabled={faceReviewSubmitting}
                                  className="btn"
                                  onClick={() => handleApproveMongoFace(u)}
                                  style={{ padding: '5px 10px', fontSize: '0.74rem', background: '#10B981', color: '#000', fontWeight: 600 }}
                                >
                                  Duyệt hồ sơ
                                </button>
                              )}
                              {!isRejected && (
                                <button
                                  type="button"
                                  disabled={faceReviewSubmitting}
                                  className="btn outline"
                                  onClick={() => { setFaceRejectTarget(u); setFaceRejectReasonInput(''); }}
                                  style={{ padding: '5px 10px', fontSize: '0.74rem', borderColor: '#EF4444', color: '#EF4444', fontWeight: 600 }}
                                >
                                  Từ chối kèm lý do
                                </button>
                              )}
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

          {/* ══ THANH TRẠNG THÁI CHI TIỀN CÔNG THEO SỰ KIỆN (CHUẨN FORM ẢNH 1) ══ */}
          <div className="placard" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <DollarSign size={18} color="#10B981" /> Trạng Thái Chi Tiền Công Theo Sự Kiện (Event Payment Status)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Theo dõi giải ngân tiền công theo ca cho 61 nhân sự thời vụ • Quản lý duyệt và Kế toán chi tiền theo NS-TV-07
                </p>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Tổng quỹ tiền công sự kiện:</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 600, color: '#10B981' }}>
                  {overviewStats.totalLaborBudget.toLocaleString('vi-VN')} ₫
                </div>
              </div>
            </div>

            {/* Thanh Progress Bar 3 Màu (Ảnh 1) */}
            <div style={{ width: '100%', height: 16, borderRadius: 8, overflow: 'hidden', display: 'flex', background: 'rgba(255,255,255,0.06)', marginBottom: 14 }}>
              <div style={{ width: '68%', background: '#10B981' }} title="Đã chi: 68%" />
              <div style={{ width: '17%', background: '#F59E0B' }} title="Chờ duyệt: 17%" />
              <div style={{ width: '15%', background: '#64748B' }} title="Chưa lập đề nghị: 15%" />
            </div>

            {/* 3 Mục Trạng Thái Chi */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.08)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: '#10B981', fontWeight: 600 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981' }} />
                  ĐÃ CHI (SUCCESSFULLY PAID) - 68%
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 4 }}>
                  {overviewStats.paidAmount.toLocaleString('vi-VN')} ₫
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Đã chuyển khoản xong sau ca hoàn tất
                </div>
              </div>

              <div style={{ background: 'rgba(245, 158, 11, 0.08)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: '#F59E0B', fontWeight: 600 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F59E0B' }} />
                  CHỜ DUYỆT (PENDING APPROVAL) - 17%
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 4 }}>
                  {overviewStats.pendingAmount.toLocaleString('vi-VN')} ₫
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Đang trình Quản lý duyệt phiếu PR chi tiền
                </div>
              </div>

              <div style={{ background: 'rgba(139, 92, 246, 0.08)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(139, 92, 246, 0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#64748B' }} />
                  CHƯA LẬP (UNPROCESSED) - 15%
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 4 }}>
                  {overviewStats.unbilledAmount.toLocaleString('vi-VN')} ₫
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Ca chưa diễn ra, chưa chốt bảng công
                </div>
              </div>
            </div>

            <div style={{ marginTop: 12, padding: '8px 12px', background: 'rgba(0,0,0,0.3)', borderRadius: 6, fontSize: '0.74rem', color: 'var(--text-muted)' }}><strong>Lưu ý nghiệp vụ:</strong> Tuyệt đối không tính lương gộp, không tính thuế TNCN văn phòng 15-30% cho thời vụ. Tiền công được thanh toán trọn gói theo từng ca thực tế sau khi có xác nhận hiện trường từ Nhân viên tổ chức (NS-TV-06).
            </div>
          </div>

          {/* ══ DANH SÁCH YÊU CẦU BÁO NGHỈ & ĐỔI CA (ẢNH 5 - STATUS TRACKER) ══ */}
          <div className="placard" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={16} color="#64748B" /> Phiếu Báo Nghỉ &amp; Đổi Ca Cần Xử Lý (Time-off &amp; Shift Swap Requests)
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '8px 10px' }}>MÃ PHIẾU</th>
                    <th style={{ padding: '8px 10px' }}>Nhân sự báo nghỉ</th>
                    <th style={{ padding: '8px 10px' }}>Ca làm việc</th>
                    <th style={{ padding: '8px 10px' }}>Lý do đột xuất</th>
                    <th style={{ padding: '8px 10px' }}>Người thay thế (Replaced by)</th>
                    <th style={{ padding: '8px 10px' }}>Trạng thái</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>THAO TÁC</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '10px' }}><strong style={{ color: 'var(--daylight)' }}>ER-2026-001</strong></td>
                    <td style={{ padding: '10px' }}>
                      <strong style={{ color: 'var(--text-headline)' }}>Nguyễn Văn An</strong>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Soát vé Cổng 1 • 0901234567</div>
                    </td>
                    <td style={{ padding: '10px' }}>Ca tối D-Day (16:00 - 22:30 ngày 08/03)</td>
                    <td style={{ padding: '10px', color: '#F59E0B' }}>Ốm sốt đột xuất, gửi giấy khám</td>
                    <td style={{ padding: '10px' }}>
                      <span className="badge" style={{ background: 'rgba(2, 132, 199, 0.15)', color: 'var(--daylight)', fontWeight: 600 }}>
                        Trần Thị Bình (Đã nhận thay)
                      </span>
                    </td>
                    <td style={{ padding: '10px' }}>
                      <span className="badge" style={{ background: '#10B981', color: '#000', fontWeight: 600 }}>
                        ✓ ĐÃ DUYỆT THAY
                      </span>
                    </td>
                    <td style={{ padding: '10px', textAlign: 'right' }}>
                      <button className="btn outline" style={{ fontSize: '0.72rem', padding: '4px 8px' }} onClick={() => showToast('Đã lưu xác nhận nhân sự thay thế vào ca.')}>
                        Chi Tiết
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MỤC 2: NHÂN VIÊN THỜI VỤ (DANH SÁCH, HỒ SƠ, HỒ SƠ NHẬN VIỆC)
         ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'hr-seasonal-staff' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* THANH ĐIỀU HƯỚNG PHÂN HỆ DANH MỤC QUẢN LÝ (NHÂN SỰ, KHÁCH HÀNG & ĐỐI TÁC) */}
          {!selectedStaffProfile && (
            <div style={{
              display: 'flex',
              gap: 8,
              background: 'rgba(255,255,255,0.04)',
              padding: 6,
              borderRadius: 10,
              border: '1px solid var(--border-subtle)',
              flexWrap: 'wrap'
            }}>
              <button
                type="button"
                onClick={() => setStaffDirectoryMode('MASTER_STAFF')}
                className={`btn btn-sm ${staffDirectoryMode === 'MASTER_STAFF' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Users size={16} /> 1. Quản Lý Nhân Viên
              </button>
              <button
                type="button"
                onClick={() => setStaffDirectoryMode('MASTER_CUSTOMERS')}
                className={`btn btn-sm ${staffDirectoryMode === 'MASTER_CUSTOMERS' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <UserCheck size={16} /> 2. Quản Lý Khách Hàng
              </button>
              <button
                type="button"
                onClick={() => setStaffDirectoryMode('MASTER_PARTNERS')}
                className={`btn btn-sm ${staffDirectoryMode === 'MASTER_PARTNERS' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Briefcase size={16} /> 3. Quản Lý Đối Tác Doanh Nghiệp
              </button>
              <button
                type="button"
                onClick={() => setStaffDirectoryMode('ONBOARDING_WORKFLOW')}
                className={`btn btn-sm ${staffDirectoryMode === 'ONBOARDING_WORKFLOW' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <ShieldCheck size={16} /> 4. Hồ Sơ Nhận Việc &amp; Điểm Danh Sự Kiện
              </button>
            </div>
          )}

          {staffDirectoryMode === 'MASTER_STAFF' && !selectedStaffProfile && (
            <MasterDirectoryHub defaultTab="STAFF" />
          )}

          {staffDirectoryMode === 'MASTER_CUSTOMERS' && !selectedStaffProfile && (
            <MasterDirectoryHub defaultTab="CUSTOMERS" />
          )}

          {staffDirectoryMode === 'MASTER_PARTNERS' && !selectedStaffProfile && (
            <MasterDirectoryHub defaultTab="PARTNERS" />
          )}

          {(staffDirectoryMode === 'ONBOARDING_WORKFLOW' || selectedStaffProfile) && (
            <div>
              {/* NẾU ĐANG CHỌN XEM CHI TIẾT MỘT HỒ SƠ -> HIỂN THỊ CHUẨN FORM ẢNH 4 & ẢNH 3 */}
              {selectedStaffProfile ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

                  {/* TOP HEADER CHI TIẾT HỒ SƠ */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <button
                      className="btn outline"
                      onClick={() => setSelectedStaffProfile(null)}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', padding: '7px 14px' }}
                    >
                      <ArrowLeft size={16} /> Quay Lại Danh Sách Nhân Viên Thời Vụ
                    </button>

                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      {/* NÚT TẢI THÔNG TIN / XUẤT FILE CHO KẾ TOÁN (ẢNH 3) */}
                      <button
                        className="btn outline"
                        onClick={() => handleExportAttendanceFile(selectedStaffProfile.fullname)}
                        style={{ bordercolor: 'var(--daylight)', color: 'var(--daylight)', fontWeight: 600, fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 6 }}
                      >
                        <Download size={15} /> Xuất Hồ Sơ &amp; Bảng Công (File)
                      </button>

                      {/* NÚT KHÓA TÀI KHOẢN (THAY NÚT XÓA - ẢNH 4) */}
                      {selectedStaffProfile.status === 'LOCKED' ? (
                        <button
                          className="btn"
                          onClick={() => handleUnlockAccount(selectedStaffProfile)}
                          style={{ background: '#10B981', color: '#000', fontWeight: 600, fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 6 }}
                        >
                          <Unlock size={15} /> Mở Khóa Tài Khoản
                        </button>
                      ) : (
                        <button
                          className="btn outline"
                          onClick={() => {
                            setLockModalTarget(selectedStaffProfile);
                            setLockReasonInput('');
                          }}
                          style={{ borderColor: '#EF4444', color: '#EF4444', fontWeight: 600, fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 6 }}
                          title="Khóa tài khoản kèm lý do. Tuyệt đối không xóa để bảo toàn lịch sử chấm công và chi tiền công."
                        >
                          <Lock size={15} /> Khóa Tài Khoản Kèm Lý Do
                        </button>
                      )}
                    </div>
                  </div>

                  {/* ══ BỐN Ô CHỈ SỐ Ở ĐẦU HỒ SƠ (FORM CHUẨN ẢNH 3) ══ */}
                  {(() => {
                    const metrics = calculateStaffMetrics(selectedStaffProfile.id);
                    return (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                        {/* Ô 1: Tổng số ca đã làm */}
                        <div className="placard" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Calendar size={22} color="var(--daylight)" />
                          </div>
                          <div>
                            <div style={{ fontSize: '1.45rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                              {metrics.totalAttendance}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                              Tổng Số Ca Đã Làm (Total Attendance)
                            </div>
                          </div>
                        </div>

                        {/* Ô 2: Giờ vào trung bình */}
                        <div className="placard" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Clock size={22} color="#10B981" />
                          </div>
                          <div>
                            <div style={{ fontSize: '1.45rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                              {metrics.avgCheckIn}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                              Giờ Vào Trung Bình (Avg Check In Time)
                            </div>
                          </div>
                        </div>

                        {/* Ô 3: Giờ ra / Tỷ lệ đúng giờ */}
                        <div className="placard" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <CheckCircle size={22} color="#F59E0B" />
                          </div>
                          <div>
                            <div style={{ fontSize: '1.45rem', fontWeight: 600, color: '#F59E0B' }}>
                              {metrics.onTimeRate}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                              Tỷ Lệ Đúng Giờ (On-Time Rate)
                            </div>
                          </div>
                        </div>

                        {/* Ô 4: Danh hiệu / Điểm đánh giá */}
                        <div className="placard" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(168, 85, 247, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Award size={22} color="#64748B" />
                          </div>
                          <div>
                            <div style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                              {metrics.predicate}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                              Danh Hiệu Thời Vụ (Role Model)
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* ══ BỐ CỤC 2 CỘT: THÔNG TIN HỒ SƠ (TRÁI) & HỒ SƠ NHẬN VIỆC ONBOARDING (PHẢI) - FORM CHUẨN ẢNH 4 ══ */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>

                    {/* ── CỘT TRÁI: THÔNG TIN NHÂN VIÊN THỜI VỤ ── */}
                    <div className="placard" style={{ padding: 22 }}>
                      <h3 style={{ margin: '0 0 16px', fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10 }}>
                        Thông Tin Cá Nhân &amp; Vị Trí Làm Việc
                      </h3>

                      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 20 }}>
                        <div style={{
                          width: 80, height: 80, borderRadius: 12,
                          background: '#111827',
                          border: '2px solid var(--daylight)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'var(--daylight)', fontSize: '1.8rem', fontWeight: 600
                        }}>
                          {selectedStaffProfile.fullname.charAt(0)}
                        </div>
                        <div>
                          <h4 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                            {selectedStaffProfile.fullname}
                          </h4>
                          <div style={{ fontSize: '0.78rem', color: 'var(--daylight)', fontWeight: 600, marginTop: 2 }}>
                            Mã NV: {selectedStaffProfile.id} ({selectedStaffProfile.username})
                          </div>
                          <div style={{ marginTop: 6 }}>
                            <span className="badge" style={{
                              background: selectedStaffProfile.status === 'ACTIVE' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                              color: selectedStaffProfile.status === 'ACTIVE' ? '#10B981' : '#EF4444',
                              fontWeight: 600, fontSize: '0.72rem'
                            }}>
                              {selectedStaffProfile.status === 'ACTIVE' ? '✓ ĐANG HOẠT ĐỘNG' : 'ĐÃ KHÓA TÀI KHOẢN'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.82rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed var(--border-subtle)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Số điện thoại:</span>
                          <strong style={{ color: 'var(--text-headline)' }}>{selectedStaffProfile.phone}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed var(--border-subtle)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Email liên hệ:</span>
                          <strong style={{ color: 'var(--text-headline)' }}>{selectedStaffProfile.email}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed var(--border-subtle)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Số CCCD định danh:</span>
                          <strong style={{ color: '#10B981' }}>{selectedStaffProfile.cccdMasked} (Bảo mật NĐ 13/2023)</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed var(--border-subtle)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Vị trí làm việc thời vụ:</span>
                          <strong style={{ color: 'var(--daylight)' }}>
                            {Array.isArray(selectedStaffProfile.positions) ? selectedStaffProfile.positions.join(', ') : selectedStaffProfile.positions}
                          </strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed var(--border-subtle)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Người phụ trách sự kiện (PIC):</span>
                          <strong style={{ color: 'var(--text-headline)' }}>Trần Văn Nam (Trưởng ban Kỹ thuật &amp; AV)</strong>
                        </div>
                      </div>

                      {selectedStaffProfile.status === 'LOCKED' && (
                        <div style={{ marginTop: 14, padding: 12, background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #EF4444', borderRadius: 8, fontSize: '0.78rem' }}>
                          <strong style={{ color: '#EF4444' }}>Lý do khóa tài khoản:</strong> {selectedStaffProfile.lockReason}
                        </div>
                      )}
                    </div>

                    {/* ── CỘT PHẢI: HỒ SƠ NHẬN VIỆC ONBOARDING (CHECKLIST % TIẾN ĐỘ - ẢNH 4 & ẢNH 6) ── */}
                    <div className="placard" style={{ padding: 22 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10 }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                            Hồ Sơ Nhận Việc (Onboarding Checklist)
                          </h3>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                            Bắt buộc hoàn thành 100% để mở quyền xếp ca (Quy tắc chặn NS-TV-04)
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{
                            fontSize: '0.85rem', fontWeight: 600,
                            color: selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? '#10B981' : '#F59E0B'
                          }}>
                            {selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? '100% HOÀN THÀNH' : '80% ĐANG XỬ LÝ'}
                          </span>
                        </div>
                      </div>

                      {/* Thanh Progress Bar Tiến độ Onboarding */}
                      <div style={{ width: '100%', height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: 18 }}>
                        <div style={{
                          width: selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? '100%' : '80%',
                          height: '100%',
                          background: selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? '#059669' : '#D97706',
                          transition: 'width 0.3s ease'
                        }} />
                      </div>

                      {/* Checklist 5 Điều Kiện Chặn */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

                        {/* Mục 1: Ký thỏa thuận hợp đồng */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <CheckCircle size={18} color="#10B981" />
                            <div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-headline)' }}>Ký Thỏa Thuận &amp; Hợp Đồng Thời Vụ</div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Đã ký điện tử cam kết tuân thủ nội quy</div>
                            </div>
                          </div>
                          <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', fontWeight: 600 }}>✓ ĐÃ KÝ</span>
                        </div>

                        {/* Mục 2: Đăng ký khuôn mặt */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <CheckCircle size={18} color={selectedStaffProfile.faceEnrolled ? '#10B981' : '#F59E0B'} />
                            <div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-headline)' }}>Đăng Ký Khuôn Mặt (Face Enrollment)</div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Trích xuất vector 128 chiều, bảo mật NĐ 13/2023</div>
                            </div>
                          </div>
                          <span className="badge" style={{
                            background: selectedStaffProfile.faceEnrolled ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                            color: selectedStaffProfile.faceEnrolled ? '#10B981' : '#F59E0B',
                            fontWeight: 600
                          }}>
                            {selectedStaffProfile.faceEnrolled ? '✓ ĐÃ CÓ VECTOR' : 'CHƯA ĐĂNG KÝ'}
                          </span>
                        </div>

                        {/* Mục 3: Nhân sự duyệt khuôn mặt */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <UserCheck size={18} color={selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? '#10B981' : '#F59E0B'} />
                            <div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-headline)' }}>Nhân Sự Duyệt Khuôn Mặt &amp; CCCD</div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Đối chiếu ảnh chân dung với giấy tờ tùy thân</div>
                            </div>
                          </div>

                          {selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? (
                            <span className="badge" style={{ background: '#10B981', color: '#000', fontWeight: 600 }}>
                              ✓ ĐÃ DUYỆT
                            </span>
                          ) : (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                className="btn"
                                onClick={() => handleToggleFaceApproval(selectedStaffProfile.id, 'APPROVED')}
                                style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#10B981', color: '#000', fontWeight: 600 }}
                              >
                                Duyệt Ngay
                              </button>
                              <button
                                className="btn outline"
                                onClick={() => handleToggleFaceApproval(selectedStaffProfile.id, 'REJECTED')}
                                style={{ padding: '4px 8px', fontSize: '0.72rem', borderColor: '#EF4444', color: '#EF4444' }}
                              >
                                Từ Chối
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Mục 4: Xem hướng dẫn an toàn & PCCC */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <CheckCircle size={18} color="#10B981" />
                            <div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-headline)' }}>Hướng Dẫn An Toàn &amp; PCCC Sự Kiện</div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Đã xem video an toàn thoát hiểm sân vận động</div>
                            </div>
                          </div>
                          <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', fontWeight: 600 }}>✓ 100% ĐẠT</span>
                        </div>

                        {/* Mục 5: Sẵn sàng xếp ca */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <ShieldCheck size={18} color={selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? '#5EA3E0' : '#888'} />
                            <div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-headline)' }}>Điều Kiện Xếp Ca Sự Kiện (NS-TV-04)</div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Mở quyền nhận ca làm việc tại hiện trường</div>
                            </div>
                          </div>
                          <span className="badge" style={{
                            background: selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? 'rgba(2, 132, 199, 0.2)' : 'rgba(255,255,255,0.05)',
                            color: selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? '#5EA3E0' : '#888',
                            fontWeight: 600
                          }}>
                            {selectedStaffProfile.faceApprovalStatus === 'APPROVED' ? '✓ ĐỦ ĐIỀU KIỆN' : 'CHẶN XẾP CA'}
                          </span>
                        </div>

                      </div>
                    </div>

                  </div>

                  {/* ══ THẺ LỊCH SỬ ĐIỂM DANH THEO NGÀY CỦA NHÂN VIÊN NÀY (FORM CHUẨN ẢNH 2 & ẢNH 3) ══ */}
                  <div className="placard" style={{ padding: 22 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Clock size={18} color="var(--daylight)" /> Lịch Sử Điểm Danh Của {selectedStaffProfile.fullname} (Attendance History)
                        </h3>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          Thẻ màu tối hiển thị ngày, giờ vào, giờ ra và xác nhận tay hiện trường (Chuẩn Ảnh 2 &amp; 3)
                        </div>
                      </div>
                      <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)' }}>
                        Tổng số bản ghi: {attendanceRecords.filter(a => a.staffId === selectedStaffProfile.id).length} ca
                      </span>
                    </div>

                    {/* Grid Thẻ Điểm Danh Dạng Dark Cards (Ảnh 2 & 3) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
                      {attendanceRecords
                        .filter(a => a.staffId === selectedStaffProfile.id)
                        .map(att => {
                          const isOnTime = att.status === 'ON_TIME';
                          const isLate = att.status === 'LATE';
                          const isAbsent = att.status === 'ABSENT';

                          return (
                            <div
                              key={att.id}
                              style={{
                                background: '#18181B', // Dark charcoal chuẩn ảnh 2 & 3
                                borderRadius: 14,
                                padding: '16px 18px',
                                border: '1px solid #27272A',
                                boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 12
                              }}
                            >
                              {/* Top: Ngày & Badge Trạng Thái (Đúng giờ, Đi muộn, Vắng) */}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                                  <Clock size={15} color="#94A3B8" />
                                  <span>{att.date || '08/03/2026'}</span>
                                </div>

                                <span style={{
                                  padding: '3px 10px',
                                  borderRadius: 20,
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                  background: isOnTime ? 'rgba(16, 185, 129, 0.15)' : isLate ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                  color: isOnTime ? '#10B981' : isLate ? '#F59E0B' : '#EF4444',
                                  border: `1px solid ${isOnTime ? 'rgba(16, 185, 129, 0.3)' : isLate ? 'rgba(245, 158, 11, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
                                }}>
                                  {isOnTime ? 'Đúng giờ' : isLate ? `Đi muộn ${att.lateMinutes ? `(${att.lateMinutes}p)` : ''}` : 'Vắng'}
                                </span>
                              </div>

                              {/* Hàng Check In Time & Check Out Time */}
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingTop: 4 }}>
                                <div>
                                  <div style={{ fontSize: '0.68rem', color: '#71717A', fontWeight: 600 }}>Check In Time</div>
                                  <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2 }}>
                                    {att.checkInTime}
                                  </div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.68rem', color: '#71717A', fontWeight: 600 }}>Check Out Time</div>
                                  <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2 }}>
                                    {att.checkOutTime}
                                  </div>
                                </div>
                              </div>

                              {/* Địa điểm & Đánh dấu xác nhận tay */}
                              <div style={{ borderTop: '1px solid #27272A', paddingTop: 10, fontSize: '0.72rem', color: '#A1A1AA', display: 'flex', flexDirection: 'column', gap: 3 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                  <MapPin size={13} color="var(--daylight)" />
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.location}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#10B981' }}>
                                  <CheckCircle size={13} />
                                  <span>{att.confirmedBy || 'Đã xác nhận tay bởi Nhân viên tổ chức'}</span>
                                </div>
                              </div>

                            </div>
                          );
                        })}
                    </div>
                  </div>

                </div>
              ) : (
                /* DANH SÁCH TỔNG QUAN TẤT CẢ NHÂN VIÊN THỜI VỤ */
                <div className="placard" style={{ padding: 22 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                        Danh Sách Hồ Sơ Nhân Sự Toàn Hệ Thống (Nguồn Phân Công Của Ban Tổ Chức)
                      </h3>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        Đồng bộ 100% giữa Nhân sự nội bộ Lumina ({accounts.filter(a => a.staffType === 'NỘI BỘ').length} người) và Lực lượng thời vụ ({accounts.filter(a => a.staffType === 'THỜI VỤ' || !a.staffType).length} người) • Đầy đủ tài khoản đăng nhập và trạng thái nhận việc
                      </div>
                    </div>

                    {/* Bộ Lọc & Tìm Kiếm */}
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      {/* Nút lọc nhóm phân loại */}
                      <div style={{ display: 'flex', gap: 4, background: 'rgba(255,255,255,0.05)', padding: 3, borderRadius: 6 }}>
                        <button
                          className={`btn ${staffTypeFilter === 'ALL' ? '' : 'outline'}`}
                          style={{ padding: '4px 8px', fontSize: '0.75rem', height: 28 }}
                          onClick={() => setStaffTypeFilter('ALL')}
                        >
                          Tất cả ({accounts.length})
                        </button>
                        <button
                          className={`btn ${staffTypeFilter === 'NỘI BỘ' ? '' : 'outline'}`}
                          style={{ padding: '4px 8px', fontSize: '0.75rem', height: 28, background: staffTypeFilter === 'NỘI BỘ' ? '#0284C7' : 'transparent', color: staffTypeFilter === 'NỘI BỘ' ? '#fff' : '#0284C7' }}
                          onClick={() => setStaffTypeFilter('NỘI BỘ')}
                        >
                          Nội bộ ({accounts.filter(a => a.staffType === 'NỘI BỘ').length})
                        </button>
                        <button
                          className={`btn ${staffTypeFilter === 'THỜI VỤ' ? '' : 'outline'}`}
                          style={{ padding: '4px 8px', fontSize: '0.75rem', height: 28, background: staffTypeFilter === 'THỜI VỤ' ? '#D97706' : 'transparent', color: staffTypeFilter === 'THỜI VỤ' ? '#fff' : '#F59E0B' }}
                          onClick={() => setStaffTypeFilter('THỜI VỤ')}
                        >
                          Thời vụ ({accounts.filter(a => a.staffType === 'THỜI VỤ' || !a.staffType).length})
                        </button>
                      </div>

                      <div style={{ position: 'relative' }}>
                        <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-muted)' }} />
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Tìm tên, SĐT, mã NV..."
                          value={staffSearchQuery}
                          onChange={(e) => setStaffSearchQuery(e.target.value)}
                          style={{ paddingLeft: 30, fontSize: '0.78rem', height: 34, width: 190 }}
                        />
                      </div>

                      <select
                        className="form-control"
                        value={staffPositionFilter}
                        onChange={(e) => setStaffPositionFilter(e.target.value)}
                        style={{ fontSize: '0.78rem', height: 34, width: 130 }}
                      >
                        <option value="ALL">Tất cả vị trí</option>
                        <option value="Soát vé">Soát vé</option>
                        <option value="An ninh">An ninh</option>
                        <option value="Hậu cần">Hậu cần</option>
                        <option value="Kỹ thuật">Kỹ thuật AV</option>
                      </select>

                      <select
                        className="form-control"
                        value={staffStatusFilter}
                        onChange={(e) => setStaffStatusFilter(e.target.value)}
                        style={{ fontSize: '0.78rem', height: 34, width: 130 }}
                      >
                        <option value="ALL">Tất cả trạng thái</option>
                        <option value="ACTIVE">Hoạt động</option>
                        <option value="LOCKED">Đã khóa</option>
                      </select>
                    </div>
                  </div>

                  {/* BẢNG DANH SÁCH NHÂN SỰ */}
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: 600 }}>
                          <th style={{ padding: '12px 10px' }}>MÃ NV &amp; LOẠI</th>
                          <th style={{ padding: '12px 10px' }}>HỌ VÀ TÊN &amp; VAI TRÒ</th>
                          <th style={{ padding: '12px 10px' }}>Tài khoản đăng nhập</th>
                          <th style={{ padding: '12px 10px' }}>ĐIỆN THOẠI &amp; EMAIL</th>
                          <th style={{ padding: '12px 10px' }}>Vị trí chuyên trách</th>
                          <th style={{ padding: '12px 10px' }}>Tiến độ nhận việc</th>
                          <th style={{ padding: '12px 10px' }}>Trạng thái</th>
                          <th style={{ padding: '12px 10px', textAlign: 'right' }}>THAO TÁC</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAccounts.map(acc => {
                          const isLocked = acc.status === 'LOCKED';
                          const isFaceApproved = acc.faceApprovalStatus === 'APPROVED';

                          return (
                            <tr
                              key={acc.id}
                              style={{
                                borderBottom: '1px solid rgba(255,255,255,0.08)',
                                background: isLocked ? 'rgba(239, 68, 68, 0.05)' : 'transparent',
                                cursor: 'pointer'
                              }}
                              onClick={() => setSelectedStaffProfile(acc)}
                            >
                              <td style={{ padding: '12px 10px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                  <strong style={{ color: 'var(--daylight)', fontSize: '0.92rem' }}>{acc.id}</strong>
                                  <span style={{
                                    fontSize: '0.74rem', fontWeight: 600, padding: '2px 8px', borderRadius: 4, width: 'fit-content',
                                    background: acc.staffType === 'NỘI BỘ' ? 'rgba(2, 132, 199, 0.25)' : 'rgba(245, 158, 11, 0.25)',
                                    color: acc.staffType === 'NỘI BỘ' ? '#38BDF8' : '#FBBF24',
                                    border: `1px solid ${acc.staffType === 'NỘI BỘ' ? 'rgba(2, 132, 199, 0.5)' : 'rgba(245, 158, 11, 0.5)'}`
                                  }}>
                                    {acc.staffType === 'NỘI BỘ' ? 'Nội bộ' : 'Thời vụ'}
                                  </span>
                                </div>
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                <div style={{ fontWeight: 600, color: 'var(--text-headline)', fontSize: '0.92rem' }}>{acc.fullname}</div>
                                {acc.roleTitle && (
                                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2, fontWeight: 500 }}>{acc.roleTitle}</div>
                                )}
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                <div style={{ fontSize: '0.88rem', color: 'var(--daylight)', fontWeight: 600 }}>
                                  {acc.username || acc.id.toLowerCase()}
                                </div>
                                <div style={{ fontSize: '0.76rem', color: '#34D399', fontWeight: 600, marginTop: 2 }}>
                                  MK: {acc.staffType === 'NỘI BỘ' ? '123' : '123456'}
                                </div>
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                <div style={{ color: '#F8FAFC', fontWeight: 600 }}>{acc.phone}</div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>{acc.email}</div>
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                <span className="badge" style={{ background: 'rgba(255,255,255,0.08)', color: '#F1F5F9', fontSize: '0.8rem', fontWeight: 600, padding: '4px 8px', border: '1px solid rgba(255,255,255,0.12)' }}>
                                  {Array.isArray(acc.positions) ? acc.positions.join(', ') : acc.positions}
                                </span>
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                <span className="badge" style={{
                                  background: isFaceApproved ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                                  color: isFaceApproved ? '#34D399' : '#FBBF24',
                                  border: `1px solid ${isFaceApproved ? 'rgba(16, 185, 129, 0.4)' : 'rgba(245, 158, 11, 0.4)'}`,
                                  fontWeight: 600,
                                  fontSize: '0.78rem',
                                  padding: '3px 8px'
                                }}>
                                  {isFaceApproved ? '✓ 100% Sẵn Sàng' : 'Đang Xử Lý (80%)'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                <span className="badge" style={{
                                  background: isLocked ? 'rgba(239, 68, 68, 0.25)' : 'rgba(16, 185, 129, 0.25)',
                                  color: isLocked ? '#F87171' : '#34D399',
                                  border: `1px solid ${isLocked ? '#EF4444' : '#10B981'}`,
                                  fontWeight: 600,
                                  fontSize: '0.78rem',
                                  padding: '3px 8px'
                                }}>
                                  {isLocked ? 'ĐÃ KHÓA' : '✓ HOẠT ĐỘNG'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                                <button
                                  className="btn outline"
                                  style={{ padding: '5px 12px', fontSize: '0.78rem', fontWeight: 600, bordercolor: 'var(--daylight)', color: 'var(--daylight)' }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedStaffProfile(acc);
                                  }}
                                >
                                  Xem Hồ Sơ ➔
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MỤC 3: NHU CẦU VÀ XẾP CA (LỊCH TUẦN ẢNH 5 & KẾ HOẠCH TỔ CHỨC)
         ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'hr-shifts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* KHỐI 1: NHU CẦU NHÂN SỰ TỪ BẢNG KẾ HOẠCH TỔ CHỨC (NS-TV-03) */}
          <div className="placard" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={18} color="var(--daylight)" /> Nhu Cầu Nhân Sự Nhận Từ Kế Hoạch Tổ Chức (61 Người)
                </h3>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Số liệu định biên được đồng bộ trực tiếp từ phân công của Nhân viên tổ chức
                </div>
              </div>

              <button
                className="btn"
                onClick={() => setShowAssignModal(true)}
                style={{ padding: '6px 14px', fontSize: '0.78rem', background: '#2563EB', color: '#FFFFFF', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Plus size={14} /> + Mời Ca &amp; Xếp Nhân Sự
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              {[
                { name: 'Kỹ thuật AV Sound & Light', needed: 6, assigned: 6, unit: '1.500.000 ₫' },
                { name: 'An ninh Mojo Barricade', needed: 25, assigned: 23, unit: '650.000 ₫', alert: true },
                { name: 'Soát vé & Dẫn khách (Ushers)', needed: 12, assigned: 11, unit: '500.000 ₫', alert: true },
                { name: 'Hậu cần & Phụ sàn diễn', needed: 8, assigned: 8, unit: '600.000 ₫' },
                { name: 'Y tế & Cứu thương', needed: 4, assigned: 4, unit: '900.000 ₫' },
                { name: 'Teabreak & Phục vụ VIP', needed: 6, assigned: 6, unit: '450.000 ₫' }
              ].map((team, idx) => {
                const isShort = team.assigned < team.needed;
                return (
                  <div
                    key={idx}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      background: isShort ? 'rgba(239, 68, 68, 0.05)' : 'rgba(255, 255, 255, 0.02)',
                      border: isShort ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--border-subtle)'
                    }}
                  >
                    <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-headline)' }}>{team.name}</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 600, color: isShort ? '#EF4444' : '#10B981', marginTop: 4 }}>
                      {team.assigned} / {team.needed} <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>người</span>
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Định mức: {team.unit}/ca
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* KHỐI 2: CHUYỂN ĐỔI CHẾ ĐỘ XEM LỊCH CA (WEEKLY MATRIX vs CARDS) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setShiftViewMode('WEEKLY_MATRIX')}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: '1px solid var(--border-default)',
                  background: shiftViewMode === 'WEEKLY_MATRIX' ? '#2563EB' : 'var(--raised)',
                  color: shiftViewMode === 'WEEKLY_MATRIX' ? '#FFFFFF' : 'var(--text-headline)',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer'
                }}
              >
                <Calendar size={15} /> Bảng Lịch Làm Việc (Sáng / Chiều / Tối)
              </button>

              <button
                onClick={() => setShiftViewMode('LIST')}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: '1px solid var(--border-default)',
                  background: shiftViewMode === 'LIST' ? '#2563EB' : 'var(--raised)',
                  color: shiftViewMode === 'LIST' ? '#FFFFFF' : 'var(--text-headline)',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer'
                }}
              >
                <Clock size={15} /> Danh Sách Ca Đã Phân Công ({shifts.length})
              </button>
            </div>

            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {shiftViewMode === 'WEEKLY_MATRIX' ? '✓ Xem lịch trực theo tuần & thù lao ca' : '✓ Xem danh sách nhân sự xếp ca'}
            </span>
          </div>

          {/* HIỂN THỊ CHẾ ĐỘ 1: BẢNG LỊCH MA TRẬN TUẦN CHUẨN ẢNH MẪU */}
          {shiftViewMode === 'WEEKLY_MATRIX' ? (
            <StaffWeeklyScheduleView currentUser={currentUser} />
          ) : (
            /* HIỂN THỊ CHẾ ĐỘ 2: DANH SÁCH THẺ PHÂN CA THEO SỰ KIỆN */
            <div className="placard" style={{ padding: 20 }}>
              <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={18} color="#F59E0B" /> Lịch Phân Ca Làm Việc Tuần (Schedule)
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {shifts.map(shift => (
                  <div
                    key={shift.id}
                    style={{
                      background: 'rgba(255,255,255,0.02)',
                      borderRadius: 10,
                      padding: 16,
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="badge" style={{ background: '#5EA3E0', color: '#000', fontWeight: 600, fontSize: '0.7rem' }}>
                            {shift.id}
                          </span>
                          <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                            {shift.eventName}
                          </h4>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>Ngày: <strong style={{ color: 'var(--text-headline)' }}>{shift.date}</strong> ({shift.startTime} - {shift.endTime}) • {shift.location} ({shift.gate})
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Đơn giá công:</div>
                        <strong style={{ color: '#10B981', fontSize: '0.95rem' }}>{shift.hourlyRate.toLocaleString('vi-VN')} ₫/giờ</strong>
                      </div>
                    </div>

                    {/* Danh sách nhân sự đã được xếp vào ca này */}
                    <div style={{ marginTop: 12, borderTop: '1px dashed var(--border-subtle)', paddingTop: 10 }}>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
                        Nhân sự đã xếp ({shift.assignedStaff.length} người):
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {shift.assignedStaff.map((st, i) => (
                          <div
                            key={i}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 6,
                              padding: '4px 10px', borderRadius: 6,
                              background: st.inviteStatus === 'ACCEPTED' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                              border: `1px solid ${st.inviteStatus === 'ACCEPTED' ? '#10B981' : '#F59E0B'}`,
                              fontSize: '0.74rem'
                            }}
                          >
                            <span style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{st.staffName}</span>
                            <span style={{ color: 'var(--text-muted)' }}>({st.position})</span>
                            <span style={{
                              fontSize: '0.65rem', fontWeight: 600,
                              color: st.inviteStatus === 'ACCEPTED' ? '#10B981' : '#F59E0B'
                            }}>
                              • {st.inviteStatus === 'ACCEPTED' ? 'Đã Nhận' : 'Chờ Nhận'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {attendanceSubTab === 'CALIBRATION' && (
            <div className="placard" style={{ padding: 22 }}>
              <FaceThresholdCalibrationPanel />
            </div>
          )}

        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MỤC 4: ĐIỂM DANH (LỊCH SỬ, THEO DÕI NGÀY DIỄN)
         ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'hr-attendance' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* SUB-TABS: BẢNG THEO DÕI NGÀY DIỄN VS LỊCH SỬ ĐIỂM DANH */}
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              className="btn"
              onClick={() => setAttendanceSubTab('TRACKER')}
              style={{
                fontSize: '0.82rem',
                fontWeight: 600,
                padding: '9px 18px',
                borderRadius: 8,
                background: attendanceSubTab === 'TRACKER' ? 'var(--daylight)' : 'var(--raised)',
                color: attendanceSubTab === 'TRACKER' ? '#000000' : 'var(--text-headline)',
                border: attendanceSubTab === 'TRACKER' ? '2px solid var(--daylight)' : '1px solid var(--border-default)',
                boxShadow: attendanceSubTab === 'TRACKER' ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                cursor: 'pointer'
              }}
            >Bảng Theo Dõi Ngày Diễn (Status Tracker)
            </button>

            <button
              className="btn"
              onClick={() => setAttendanceSubTab('HISTORY')}
              style={{
                fontSize: '0.82rem',
                fontWeight: 600,
                padding: '9px 18px',
                borderRadius: 8,
                background: attendanceSubTab === 'HISTORY' ? 'var(--daylight)' : 'var(--raised)',
                color: attendanceSubTab === 'HISTORY' ? '#000000' : 'var(--text-headline)',
                border: attendanceSubTab === 'HISTORY' ? '2px solid var(--daylight)' : '1px solid var(--border-default)',
                boxShadow: attendanceSubTab === 'HISTORY' ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                cursor: 'pointer'
              }}
            >Thẻ lịch sử điểm danh
            </button>

            <button
              className="btn"
              onClick={() => setAttendanceSubTab('CALIBRATION')}
              style={{
                fontSize: '0.82rem',
                fontWeight: 600,
                padding: '9px 18px',
                borderRadius: 8,
                background: attendanceSubTab === 'CALIBRATION' ? 'var(--daylight)' : 'var(--raised)',
                color: attendanceSubTab === 'CALIBRATION' ? '#000000' : 'var(--text-headline)',
                border: attendanceSubTab === 'CALIBRATION' ? '2px solid var(--daylight)' : '1px solid var(--border-default)',
                boxShadow: 'none',
                cursor: 'pointer'
              }}
            >Hiệu chỉnh ngưỡng khuôn mặt
            </button>
          </div>

          {/* SUB-TAB 1: BẢNG THEO DÕI NGÀY DIỄN D-DAY (CHUẨN ẢNH 5 & BẢNG ẢNH 7) */}
          {attendanceSubTab === 'TRACKER' && (
            <div className="placard" style={{ padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                    Bảng Giám Sát Quân Số Hiện Trường Ngày Diễn (D-Day Live Tracker)
                  </h3>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Nhân viên tổ chức xem trực tiếp tại cổng • Cảnh báo khẩn cấp nếu thiếu chốt an ninh
                  </div>
                </div>

                <button
                  className="btn outline"
                  onClick={() => handleExportAttendanceFile()}
                  style={{ fontSize: '0.76rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Download size={14} /> Xuất Bảng Điểm Danh D-Day
                </button>
              </div>

              {/* BẢNG GIÁM SÁT TRỰC TIẾP */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '8px 10px' }}>NHÂN SỰ</th>
                      <th style={{ padding: '8px 10px' }}>VỊ TRÍ &amp; CHỐT TRỰC</th>
                      <th style={{ padding: '8px 10px' }}>Giờ vào - ra</th>
                      <th style={{ padding: '8px 10px' }}>Trạng thái (Ảnh 5)</th>
                      <th style={{ padding: '8px 10px' }}>Thay thế bởi (Replaced by)</th>
                      <th style={{ padding: '8px 10px' }}>Đối soát hiện trường</th>
                      <th style={{ padding: '8px 10px', textAlign: 'right' }}>THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceRecords.map(att => (
                      <tr key={att.id} style={{
                        borderBottom: '1px solid var(--border-subtle)',
                        background: att.isLiveRecord ? 'rgba(2, 132, 199, 0.08)' : 'transparent'
                      }}>
                        <td style={{ padding: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <strong style={{ color: 'var(--text-headline)', fontSize: '0.88rem' }}>{att.staffName}</strong>
                            {att.isLiveRecord && (
                              <span className="badge" style={{ background: '#10B981', color: '#000', fontSize: '0.62rem', fontWeight: 600, padding: '1px 6px', borderRadius: 4 }}>
                                VỪA ĐIỂM DANH
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{att.staffId}</div>
                        </td>
                        <td style={{ padding: '10px' }}>
                          <div style={{ color: 'var(--text-headline)', fontWeight: 600 }}>{att.position}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--daylight)', marginTop: 2 }}>{att.location}</div>
                        </td>
                        <td style={{ padding: '10px' }}>
                          <div style={{ color: 'var(--text-headline)' }}>Vào: <strong style={{ color: '#10B981' }}>{att.checkInTime}</strong></div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>Ra: {att.checkOutTime}</div>
                        </td>
                        <td style={{ padding: '10px' }}>
                          <span className="badge" style={{
                            background: att.status === 'ON_TIME' ? 'rgba(16, 185, 129, 0.15)' : att.status === 'LATE' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                            color: att.status === 'ON_TIME' ? '#059669' : att.status === 'LATE' ? '#D97706' : '#DC2626',
                            border: `1px solid ${att.status === 'ON_TIME' ? '#10B981' : att.status === 'LATE' ? '#F59E0B' : '#EF4444'}`,
                            fontWeight: 600,
                            padding: '3px 8px'
                          }}>
                            {att.status === 'ON_TIME' ? '✓ Đúng giờ' : att.status === 'LATE' ? `Đi muộn ${att.lateMinutes || 15}p` : 'Vắng mặt'}
                          </span>
                        </td>
                        <td style={{ padding: '10px' }}>
                          {att.status === 'ABSENT' ? (
                            <span style={{ color: 'var(--daylight)', fontWeight: 600, fontSize: '0.74rem' }}>
                              Trần Thị Bình (Đã thay)
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '10px' }}>
                          {att.fieldConfirmed ? (
                            <span style={{ color: '#10B981', fontSize: '0.74rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <CheckCircle size={14} /> {att.confirmedBy || 'Đã xác nhận tay'}
                            </span>
                          ) : (
                            <span style={{ color: '#F59E0B', fontSize: '0.74rem' }}>Chờ đối soát</span>
                          )}
                        </td>
                        <td style={{ padding: '10px', textAlign: 'right' }}>
                          {!att.fieldConfirmed && att.status !== 'ABSENT' && (
                            <button
                              className="btn"
                              onClick={() => handleOrganizerConfirmAttendance(att.id)}
                              style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#10B981', color: '#000', fontWeight: 600 }}
                            >
                              Xác Nhận Tay
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-TAB 2: THẺ LỊCH SỬ ĐIỂM DANH DẠNG DARK CARDS (CHUẨN ẢNH 2 & ẢNH 3) */}
          {attendanceSubTab === 'HISTORY' && (
            <div className="placard" style={{ padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                    Thẻ Lịch Sử Điểm Danh Toàn Bộ Nhân Sự (Attendance History)
                  </h3>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Thẻ màu tối bo góc, hiển thị thời gian, nhãn trạng thái và xác nhận tay tại hiện trường (Chuẩn Ảnh 2 &amp; 3)
                  </div>
                </div>

                {/* Bộ lọc Đúng giờ, Đi muộn, Vắng */}
                <div style={{ display: 'flex', gap: 6 }}>
                  {[
                    { id: 'ALL', label: 'Tất cả' },
                    { id: 'ON_TIME', label: 'Đúng giờ' },
                    { id: 'LATE', label: 'Đi muộn' },
                    { id: 'ABSENT', label: 'Vắng' }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      className="btn"
                      onClick={() => setAttendanceFilter(f.id)}
                      style={{
                        padding: '6px 14px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        background: attendanceFilter === f.id ? 'var(--daylight)' : 'var(--raised)',
                        color: attendanceFilter === f.id ? '#000000' : 'var(--text-headline)',
                        border: attendanceFilter === f.id ? '1.5px solid var(--daylight)' : '1px solid var(--border-default)',
                        borderRadius: 6,
                        cursor: 'pointer'
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* LƯỚI CÁC THẺ CARDS TƯƠNG THÍCH GIAO DIỆN SÁNG / TỐI */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
                {attendanceRecords
                  .filter(a => attendanceFilter === 'ALL' || a.status === attendanceFilter)
                  .map(att => {
                    const isOnTime = att.status === 'ON_TIME';
                    const isLate = att.status === 'LATE';

                    return (
                      <div
                        key={att.id}
                        style={{
                          background: 'var(--raised)',
                          borderRadius: 14,
                          padding: '16px 18px',
                          border: '1px solid var(--border-default)',
                          boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 12
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                            <Clock size={15} color="var(--daylight)" />
                            <span>{att.date || '08/03/2026'}</span>
                            {att.isLiveRecord && (
                              <span className="badge" style={{ background: '#10B981', color: '#000', fontSize: '0.62rem', fontWeight: 600, padding: '1px 5px', borderRadius: 4 }}>
                                TRỰC TIẾP
                              </span>
                            )}
                          </div>

                          <span style={{
                            padding: '3px 10px',
                            borderRadius: 20,
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            background: isOnTime ? 'rgba(16, 185, 129, 0.15)' : isLate ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                            color: isOnTime ? '#059669' : isLate ? '#D97706' : '#DC2626',
                            border: `1px solid ${isOnTime ? '#10B981' : isLate ? '#F59E0B' : '#EF4444'}`
                          }}>
                            {isOnTime ? '✓ Đúng giờ' : isLate ? 'Đi muộn' : 'Vắng'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong style={{ color: 'var(--text-headline)', fontSize: '0.94rem' }}>{att.staffName}</strong>
                            <div style={{ fontSize: '0.74rem', color: 'var(--daylight)', fontWeight: 600, marginTop: 2 }}>{att.position}</div>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingTop: 4 }}>
                          <div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Giờ Vào Ca (In)</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#10B981', marginTop: 2 }}>
                              {att.checkInTime}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Giờ Tan Ca (Out)</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2 }}>
                              {att.checkOutTime}
                            </div>
                          </div>
                        </div>

                        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10, fontSize: '0.74rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <MapPin size={13} color="var(--daylight)" />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.location}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#059669', fontWeight: 600 }}>
                            <CheckCircle size={13} />
                            <span>{att.confirmedBy || 'Đã xác nhận tay'}</span>
                          </div>
                        </div>

                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {attendanceSubTab === 'CALIBRATION' && (
            <div className="placard" style={{ padding: 22 }}>
              <FaceThresholdCalibrationPanel />
            </div>
          )}

        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MỤC 5: BẢNG CÔNG VÀ TIỀN CÔNG (NS-TV-07 - ĐỐI CHIẾU KẾ TOÁN)
         ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'hr-timesheet-payroll' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* THANH TRẠNG THÁI CHI TIỀN CÔNG THEO SỰ KIỆN (CHUẨN ẢNH 1) */}
          <div className="placard" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <DollarSign size={18} color="#10B981" /> Trạng Thái Chi Tiền Công Sự Kiện (NS-TV-07)
                </h3>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Tiền công thực nhận trọn gói theo ca • Không tính thuế, không lương gộp văn phòng
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  className="btn outline"
                  onClick={() => handleExportAttendanceFile()}
                  style={{ fontSize: '0.78rem', padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 6, bordercolor: 'var(--daylight)', color: 'var(--daylight)' }}
                >
                  <Download size={15} /> Xuất Bảng Công Cho Kế Toán (Ảnh 3)
                </button>
                <button
                  className="btn"
                  onClick={() => showToast('Đã gửi đề nghị thanh toán (PR) tiền công thời vụ sang Quản lý duyệt & Kế toán giải ngân!')}
                  style={{ fontSize: '0.78rem', padding: '6px 14px', background: '#059669', color: '#fff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Send size={15} /> Lập Đề Nghị Chi Tiền (PR)
                </button>
              </div>
            </div>

            <div style={{ width: '100%', height: 12, borderRadius: 6, overflow: 'hidden', display: 'flex', background: 'rgba(255,255,255,0.06)', marginBottom: 12 }}>
              <div style={{ width: '68%', background: '#10B981' }} />
              <div style={{ width: '17%', background: '#F59E0B' }} />
              <div style={{ width: '15%', background: '#64748B' }} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
              <div><strong>Đã chi:</strong> 28.800.000 ₫ (68%)</div>
              <div><strong>Chờ duyệt:</strong> 7.200.000 ₫ (17%)</div>
              <div><strong>Chưa lập:</strong> 6.350.000 ₫ (15%)</div>
              <div>Tổng quỹ: <strong style={{ color: '#10B981' }}>42.350.000 ₫</strong></div>
            </div>
          </div>

          {/* BẢNG TỔNG HỢP CÔNG THEO CA CỦA TỪNG NHÂN SỰ */}
          <div className="placard" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              Bảng Tổng Hợp Tiền Công Thời Vụ Chi Tiết
            </h3>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '10px' }}>MÃ NV</th>
                    <th style={{ padding: '10px' }}>HỌ VÀ TÊN</th>
                    <th style={{ padding: '10px' }}>VỊ TRÍ</th>
                    <th style={{ padding: '10px' }}>Số ca hoàn thành</th>
                    <th style={{ padding: '10px' }}>Tổng giờ công</th>
                    <th style={{ padding: '10px' }}>Đơn giá công</th>
                    <th style={{ padding: '10px' }}>Thành tiền (Thực nhận)</th>
                    <th style={{ padding: '10px' }}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { id: 'TV-001', name: 'Nguyễn Văn An', pos: 'Soát vé', shifts: 2, hours: 17.0, rate: 65000, total: 1105000, status: 'PAID' },
                    { id: 'TV-002', name: 'Trần Thị Bình', pos: 'An ninh Mojo', shifts: 1, hours: 8.7, rate: 70000, total: 609000, status: 'PAID' },
                    { id: 'TV-003', name: 'Lê Hoàng Long', pos: 'Kỹ thuật AV', shifts: 1, hours: 8.7, rate: 65000, total: 565500, status: 'PENDING' },
                    { id: 'TV-005', name: 'Hoàng Thị Lan', pos: 'Teabreak VIP', shifts: 1, hours: 8.0, rate: 55000, total: 440000, status: 'UNPAID' }
                  ].map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '10px' }}><strong style={{ color: 'var(--daylight)' }}>{row.id}</strong></td>
                      <td style={{ padding: '10px' }}><strong style={{ color: 'var(--text-headline)' }}>{row.name}</strong></td>
                      <td style={{ padding: '10px' }}>{row.pos}</td>
                      <td style={{ padding: '10px' }}>{row.shifts} ca</td>
                      <td style={{ padding: '10px' }}>{row.hours} giờ</td>
                      <td style={{ padding: '10px' }}>{row.rate.toLocaleString('vi-VN')} ₫/h</td>
                      <td style={{ padding: '10px' }}>
                        <strong style={{ color: '#10B981', fontSize: '0.92rem' }}>{row.total.toLocaleString('vi-VN')} ₫</strong>
                      </td>
                      <td style={{ padding: '10px' }}>
                        <span className="badge" style={{
                          background: row.status === 'PAID' ? 'rgba(16, 185, 129, 0.2)' : row.status === 'PENDING' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(139, 92, 246, 0.2)',
                          color: row.status === 'PAID' ? '#10B981' : row.status === 'PENDING' ? '#F59E0B' : '#64748B',
                          fontWeight: 600
                        }}>
                          {row.status === 'PAID' ? '✓ ĐÃ CHI' : row.status === 'PENDING' ? 'CHỜ DUYỆT' : 'CHƯA LẬP'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MỤC 6: ĐÁNH GIÁ VÀ DANH SÁCH KHÔNG NHẬN (KỶ LUẬT, SỔ KHÓA)
         ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'hr-evaluation-blacklist' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* NGUYÊN TẮC VẬN HÀNH "SỔ CHỈ THÊM, KHÔNG SỬA" */}
          <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1.5px solid #EF4444', borderRadius: 10, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: '#EF4444', fontSize: '0.88rem' }}>
              <ShieldAlert size={18} /> NGUYÊN TẮC BẢO TOÀN DỮ LIỆU: "SỔ CHỈ THÊM, KHÔNG SỬA"
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4 }}>
              Tuyệt đối <strong>không xóa nhân viên</strong> khỏi hệ thống để không làm mất lịch sử chấm công và chi tiền công đã ghi sổ. Khi nhân sự vi phạm kỷ luật hoặc bỏ ca, hệ thống chỉ thực hiện <strong>Khóa tài khoản kèm lý do minh bạch</strong> và lưu vào danh sách không nhận việc (Blacklist).
            </div>
          </div>

          {/* DANH SÁCH TÀI KHOẢN KHÓA & DANH SÁCH KHÔNG NHẬN */}
          <div className="placard" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                  Danh Sách Không Nhận Việc &amp; Tài Khoản Bị Khóa
                </h3>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Tự động ngăn chặn quyền xếp ca đối với các nhân sự vi phạm nội quy sự kiện
                </div>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '10px' }}>Mã VI phạm</th>
                    <th style={{ padding: '10px' }}>NHÂN SỰ</th>
                    <th style={{ padding: '10px' }}>Số điện thoại</th>
                    <th style={{ padding: '10px' }}>Lý do khóa / Không nhận (Bắt buộc)</th>
                    <th style={{ padding: '10px' }}>Người đánh giá</th>
                    <th style={{ padding: '10px' }}>Ngày ghi sổ</th>
                    <th style={{ padding: '10px', textAlign: 'right' }}>THAO TÁC</th>
                  </tr>
                </thead>
                <tbody>
                  {blacklist.map(bl => (
                    <tr key={bl.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '12px 10px' }}><strong style={{ color: '#EF4444' }}>{bl.id}</strong></td>
                      <td style={{ padding: '12px 10px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{bl.staffName}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{bl.staffId}</div>
                      </td>
                      <td style={{ padding: '12px 10px' }}>{bl.phone}</td>
                      <td style={{ padding: '12px 10px', color: '#FCA5A5' }}>
                        {bl.reason}
                      </td>
                      <td style={{ padding: '12px 10px' }}>{bl.evaluatedBy}</td>
                      <td style={{ padding: '12px 10px' }}>{bl.addedAt}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                        <button
                          className="btn outline"
                          onClick={() => {
                            seasonalWorkflowService.removeFromBlacklist(bl.staffId);
                            refreshAllData();
                            showToast(`Đã gỡ "${bl.staffName}" khỏi danh sách không nhận sau giải trình.`);
                          }}
                          style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                        >
                          Mở Khóa Sau Giải Trình
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 1: CẤP HỒ SƠ & TÀI KHOẢN THỜI VỤ MỚI (NS-TV-01)
         ══════════════════════════════════════════════════════════════════ */}
      {showCreateAccountModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 520, width: '100%', padding: 24, border: '1.5px solid #5EA3E0' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              + Cấp Hồ Sơ &amp; Tài Khoản Thời Vụ Mới (NS-TV-01)
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Quy tắc chặn: Tối thiểu từ đủ 18 tuổi • 1 người chỉ cấp 1 tài khoản (kiểm tra SĐT) • Che CCCD theo NĐ 13/2023
            </p>

            <form onSubmit={handleCreateAccountSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>Họ và tên nhân sự *</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ví dụ: Nguyễn Văn Hoàng"
                  value={newAccountForm.fullname}
                  onChange={(e) => setNewAccountForm({ ...newAccountForm, fullname: e.target.value })}
                  style={{ marginTop: 4 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>Số điện thoại *</label>
                  <input
                    type="tel"
                    required
                    className="form-control"
                    placeholder="0901234567"
                    value={newAccountForm.phone}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, phone: e.target.value })}
                    style={{ marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>Ngày sinh (≥ 18 tuổi) *</label>
                  <input
                    type="date"
                    required
                    className="form-control"
                    value={newAccountForm.dateOfBirth}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, dateOfBirth: e.target.value })}
                    style={{ marginTop: 4 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>Số CCCD định danh</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="079203001234"
                    value={newAccountForm.cccd}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, cccd: e.target.value })}
                    style={{ marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>Vị trí làm việc</label>
                  <select
                    className="form-control"
                    value={newAccountForm.positions}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, positions: e.target.value })}
                    style={{ marginTop: 4 }}
                  >
                    <option value="Soát vé">Soát vé (Ushers)</option>
                    <option value="An ninh">An ninh (Mojo Barricade)</option>
                    <option value="Hỗ trợ kỹ thuật">Hỗ trợ kỹ thuật &amp; AV</option>
                    <option value="Hậu cần & Teabreak">Hậu cần &amp; Teabreak VIP</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  className="btn outline"
                  onClick={() => setShowCreateAccountModal(false)}
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="btn"
                  style={{ background: '#2563EB', color: '#FFFFFF', fontWeight: 600 }}
                >
                  Xác Nhận Cấp Tài Khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 1.5: THÔNG BÁO CẤP TÀI KHOẢN THÀNH CÔNG VỚI THÔNG TIN ĐĂNG NHẬP
         ══════════════════════════════════════════════════════════════════ */}
      {createdAccountSuccess && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1100, padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 520, width: '100%', padding: 26, border: '1.5px solid #10B981', boxShadow: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#10B981', fontWeight: 600, fontSize: '1.25rem', marginBottom: 6 }}>
              <CheckCircle size={26} /> Cấp Tài Khoản Thời Vụ Thành Công!
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Tài khoản đã được tạo và kích hoạt <strong>trên hệ thống thực tế (MongoDB)</strong>. Nhân sự có thể đăng nhập ngay lập tức để nhận phân ca và điểm danh sự kiện.
            </p>

            <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: '14px 16px', marginBottom: 18 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', rowGap: 10, fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Họ và tên:</span>
                <strong style={{ color: '#fff' }}>{createdAccountSuccess.fullname}</strong>

                <span style={{ color: 'var(--text-muted)' }}>Vị trí công việc:</span>
                <span style={{ color: '#38BDF8', fontWeight: 600 }}>{createdAccountSuccess.roleTitle}</span>

                <span style={{ color: 'var(--text-muted)' }}>Số điện thoại (SĐT):</span>
                <strong style={{ color: '#F59E0B', letterSpacing: '0.5px' }}>{createdAccountSuccess.phone}</strong>

                <span style={{ color: 'var(--text-muted)' }}>Tên đăng nhập:</span>
                <code style={{ background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: 4, color: '#E2E8F0', width: 'fit-content' }}>
                  {createdAccountSuccess.username}
                </code>

                <span style={{ color: 'var(--text-muted)' }}>Mật khẩu cấp sẵn:</span>
                <strong style={{ color: '#10B981', fontSize: '1rem', letterSpacing: '0.01em' }}>
                  {createdAccountSuccess.temporaryPassword}
                </strong>

                <span style={{ color: 'var(--text-muted)' }}>Phương thức đăng nhập:</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                  Đăng nhập bằng <strong>SĐT</strong> hoặc <strong>Tên đăng nhập</strong> + mật khẩu ở trên
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn outline"
                onClick={() => {
                  const text = `[Lumina EMS] Thông tin tài khoản nhân sự thời vụ sự kiện:\n` +
                    `- Họ tên: ${createdAccountSuccess.fullname}\n` +
                    `- Vị trí: ${createdAccountSuccess.roleTitle}\n` +
                    `- Số điện thoại: ${createdAccountSuccess.phone}\n` +
                    `- Tên đăng nhập: ${createdAccountSuccess.username}\n` +
                    `- Mật khẩu: ${createdAccountSuccess.temporaryPassword}\n` +
                    `* Vui lòng đăng nhập tại cổng hệ thống để xác nhận ca trực.`;
                  navigator.clipboard.writeText(text);
                  showToast('Đã sao chép toàn bộ thông tin đăng nhập vào Clipboard!');
                }}
                style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
              >
                <Copy size={16} /> Sao Chép Thông Tin Gửi Nhân Sự
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: '#10B981', color: '#000', fontWeight: 600 }}
                onClick={() => setCreatedAccountSuccess(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 2: KHÓA TÀI KHOẢN KÈM LÝ DO (THAY NÚT XÓA - ẢNH 4)
         ══════════════════════════════════════════════════════════════════ */}
      {lockModalTarget && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 480, width: '100%', padding: 24, border: '1.5px solid #EF4444' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#EF4444', fontWeight: 600, fontSize: '1.15rem' }}>
              <Lock size={20} /> Khóa Tài Khoản Kèm Lý Do
            </div>
            <p style={{ margin: '8px 0 14px', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              Bạn đang thực hiện khóa tài khoản của <strong>{lockModalTarget.fullname} ({lockModalTarget.id})</strong>.
              <br />
              Theo nguyên tắc <em>“Sổ chỉ thêm, không sửa”</em>, hệ thống không xóa nhân viên để bảo toàn lịch sử chấm công &amp; chi tiền. Vector khuôn mặt sẽ tự động xóa theo NĐ 13/2023.
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff', display: 'block', marginBottom: 4 }}>
                Lý do khóa tài khoản bắt buộc *
              </label>
              <textarea
                rows={3}
                required
                className="form-control"
                placeholder="Ví dụ: Bỏ ca trực ngày 28/10 không báo trước, gây thiếu người tại chốt an ninh..."
                value={lockReasonInput}
                onChange={(e) => setLockReasonInput(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn outline"
                onClick={() => setLockModalTarget(null)}
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                className="btn"
                onClick={handleConfirmLock}
                style={{ background: '#EF4444', color: '#fff', fontWeight: 600 }}
              >
                Xác Nhận Khóa Tài Khoản
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 3: MỜI CA & XẾP CA (NS-TV-04)
         ══════════════════════════════════════════════════════════════════ */}
      {showAssignModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 500, width: '100%', padding: 24, border: '1.5px solid #5EA3E0' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              + Mời Ca &amp; Xếp Nhân Sự Thời Vụ (NS-TV-04)
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Chỉ nhân sự hoàn tất 100% Onboarding Checklist &amp; tài khoản đang HOẠT ĐỘNG mới được xếp ca
            </p>

            <form onSubmit={handleAssignStaffSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>Chọn ca làm việc *</label>
                <select
                  required
                  className="form-control"
                  value={assignForm.shiftId}
                  onChange={(e) => setAssignForm({ ...assignForm, shiftId: e.target.value })}
                  style={{ marginTop: 4 }}
                >
                  <option value="">-- Chọn ca làm việc --</option>
                  {shifts.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.id}: {s.eventName} ({s.date} • {s.startTime} - {s.endTime})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>Chọn nhân sự thời vụ *</label>
                <select
                  required
                  className="form-control"
                  value={assignForm.staffId}
                  onChange={(e) => setAssignForm({ ...assignForm, staffId: e.target.value })}
                  style={{ marginTop: 4 }}
                >
                  <option value="">-- Chọn nhân sự thời vụ --</option>
                  {accounts
                    .filter(a => a.status === 'ACTIVE' && a.faceApprovalStatus === 'APPROVED')
                    .map(a => (
                      <option key={a.id} value={a.id}>
                        {a.id} - {a.fullname} ({Array.isArray(a.positions) ? a.positions.join(', ') : a.positions})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>Vị trí phân công cụ thể</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ví dụ: Soát vé Cổng 1"
                  value={assignForm.position}
                  onChange={(e) => setAssignForm({ ...assignForm, position: e.target.value })}
                  style={{ marginTop: 4 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  className="btn outline"
                  onClick={() => setShowAssignModal(false)}
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="btn"
                  style={{ background: '#2563EB', color: '#FFFFFF', fontWeight: 600 }}
                >
                  Gửi Lời Mời Ca
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ MODAL TỪ CHỐI HỒ SƠ KHUÔN MẶT KÈM LÝ DO BẮT BUỘC (NHÂN SỰ) ══ */}
      {faceRejectTarget && (
        <div className="modal-overlay" onClick={() => setFaceRejectTarget(null)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 480, padding: 24, background: '#0F172A', border: '1.5px solid #EF4444', borderRadius: 12 }}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: '1.08rem', fontWeight: 600, color: '#EF4444', display: 'flex', alignItems: 'center', gap: 8 }}>
              <XCircle size={18} /> Từ Chối Hồ Sơ Khuôn Mặt Nhân Sự
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: '#CBD5E1', lineHeight: 1.5 }}>
              Nhân sự: <strong>{faceRejectTarget.fullname || faceRejectTarget.username}</strong>. Vui lòng nhập rõ lý do từ chối (bắt buộc) để nhân sự biết và thực hiện đăng ký lại.
            </p>
            <form onSubmit={handleConfirmRejectMongoFace} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#fff' }}>Lý do từ chối hồ sơ (*)</label>
                <textarea
                  rows={3}
                  required
                  className="form-control"
                  placeholder="Ví dụ: Vector trích xuất khi thiếu sáng / sai tài khoản đối chiếu hồ sơ nhân sự..."
                  value={faceRejectReasonInput}
                  onChange={(e) => setFaceRejectReasonInput(e.target.value)}
                  style={{ marginTop: 6, background: '#020617', color: '#fff' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn outline"
                  onClick={() => setFaceRejectTarget(null)}
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  disabled={faceReviewSubmitting || !faceRejectReasonInput.trim()}
                  className="btn"
                  style={{ background: '#EF4444', color: '#fff', fontWeight: 600 }}
                >
                  {faceReviewSubmitting ? 'Đang xử lý…' : 'Xác Nhận Từ Chối'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}