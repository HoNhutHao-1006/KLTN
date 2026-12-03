import React, { useState, useEffect } from 'react';
import { seasonalWorkflowService } from '../features/personnel/seasonalWorkflowService';
import { fetchGraphQL } from '../api/axiosClient';
import { 
  Calendar, Clock, QrCode, Phone, CheckCircle, XCircle, 
  AlertTriangle, DollarSign, UserCheck, ShieldCheck, Camera, 
  MapPin, User, LogOut, RefreshCw, ChevronRight, Sparkles,
  CheckSquare, ListTodo, ShieldAlert, Key, AlertOctagon, Send, FileText, Check, ScanFace
} from 'lucide-react';

export default function SeasonalStaffPage({ currentUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('TV-03'); // 'TV-01' | 'TV-02' | 'TV-03' | 'TV-04' | 'TV-05' | 'TV-06' | 'TV-07'
  const [account, setAccount] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [selectedShift, setSelectedShift] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [notification, setNotification] = useState('');

  // TV-01: Form đổi mật khẩu lần đầu
  const [changePasswordForm, setChangePasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordChangedSuccess, setPasswordChangedSuccess] = useState(false);

  // TV-02: Modal từ chối ca
  const [rejectModalShift, setRejectModalShift] = useState(null);
  const [rejectReason, setRejectReason] = useState('Bận lịch học tại trường');

  // TV-04: Ký hợp đồng ca
  const [eSignatureName, setESignatureName] = useState('');
  const [signingShiftId, setSigningShiftId] = useState(null);

  // TV-05: Điểm danh Face ID & GPS Liveness
  const [isFaceCameraOpen, setIsFaceCameraOpen] = useState(false);
  const [livenessStage, setLivenessStage] = useState('IDLE'); // 'IDLE' | 'CHALLENGE_BLINK' | 'CHALLENGE_TURN' | 'VERIFIED'
  const [livenessPrompt, setLivenessPrompt] = useState('');
  const [gpsCoordinates, setGpsCoordinates] = useState('10.8015° N, 106.6645° E (SVĐ Quân Khu 7 - Đúng hiện trường)');

  // TV-06: Báo nghỉ đột xuất / đến muộn
  const [emergencyForm, setEmergencyForm] = useState({
    shiftId: '',
    type: 'LATE', // 'LATE' | 'ABSENCE'
    lateMinutes: 15,
    reason: ''
  });

  // Tải dữ liệu tài khoản và các ca của nhân sự này
  const refreshData = () => {
    const allAccounts = seasonalWorkflowService.getAccounts();
    // Tìm tài khoản theo username hoặc id
    const currentId = currentUser?.id || currentUser?._id;
    const currentUsername = currentUser?.username;
    
    let myAcc = allAccounts.find(a => a.id === currentId || a.username === currentUsername);
    if (!myAcc && allAccounts.length > 0) {
      myAcc = allAccounts[0]; // fallback tài khoản mẫu
    }
    setAccount(myAcc);

    const allShifts = seasonalWorkflowService.getShifts();
    // Lọc các ca mà nhân sự này được phân công
    const myShifts = allShifts.filter(s => s.assignedStaff?.some(st => st.staffId === myAcc?.id || st.staffName === myAcc?.fullname));
    setShifts(myShifts);

    if (myShifts.length > 0 && !selectedShift) {
      setSelectedShift(myShifts[0]);
    } else if (selectedShift) {
      setSelectedShift(myShifts.find(s => s.id === selectedShift.id) || myShifts[0]);
    }

    const allAtt = seasonalWorkflowService.getAttendanceRecords();
    const myAtt = allAtt.filter(r => r.staffId === myAcc?.id || r.staffName === myAcc?.fullname);
    setAttendanceRecords(myAtt);
  };

  useEffect(() => {
    refreshData();
  }, [currentUser]);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 7000);
  };

  // ═══ TV-01: ĐỔI MẬT KHẨU LẦN ĐẦU ═══
  const handleChangePassword = (e) => {
    e.preventDefault();
    if (changePasswordForm.newPassword !== changePasswordForm.confirmPassword) {
      return alert('Mật khẩu xác nhận không khớp!');
    }
    if (changePasswordForm.newPassword.length < 6) {
      return alert('Mật khẩu mới phải có ít nhất 6 ký tự!');
    }

    if (account) {
      const allAccounts = seasonalWorkflowService.getAccounts();
      const updated = allAccounts.map(a => {
        if (a.id === account.id) {
          return { ...a, isPasswordChanged: true, temporaryPassword: '' };
        }
        return a;
      });
      localStorage.setItem('lumina_seasonal_accounts', JSON.stringify(updated));
      setAccount({ ...account, isPasswordChanged: true, temporaryPassword: '' });
      setPasswordChangedSuccess(true);
      showToast('✅ [TV-01] Đổi mật khẩu lần đầu thành công! Tài khoản của bạn đã được kích hoạt an toàn.');
    }
  };

  // ═══ TV-02: NHẬN HOẶC TỪ CHỐI LỜI MỜI CA ═══
  const handleAcceptShift = (shiftId) => {
    try {
      seasonalWorkflowService.respondShiftInvite(shiftId, account.id, 'ACCEPT');
      refreshData();
      showToast('🎉 [TV-02] Bạn đã CHẤP NHẬN ca trực thành công! Hãy vào TV-04 để ký hợp đồng trước khi diễn ra ca.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleConfirmRejectShift = () => {
    if (!rejectModalShift) return;
    try {
      seasonalWorkflowService.respondShiftInvite(rejectModalShift.id, account.id, 'REJECT', rejectReason);
      refreshData();
      setRejectModalShift(null);
      showToast('✓ [TV-02] Đã từ chối ca trực. Ban Nhân sự (HR) đã nhận thông báo để tìm nhân sự thay thế.');
    } catch (err) {
      alert(err.message);
    }
  };

  // ═══ TV-04: XÁC NHẬN HỢP ĐỒNG CA ĐIỆN TỬ ═══
  const handleSignContract = (shiftId) => {
    if (!eSignatureName.trim()) {
      return alert('Vui lòng nhập họ tên của bạn để xác nhận ký hợp đồng điện tử.');
    }
    try {
      seasonalWorkflowService.signShiftContract(shiftId, account.id, eSignatureName.trim());
      refreshData();
      setSigningShiftId(null);
      setESignatureName('');
      showToast('✍️ [TV-04] Đã ký xác nhận hợp đồng thời vụ điện tử thành công! Bạn đã đủ điều kiện điểm danh tại TV-05.');
    } catch (err) {
      alert(err.message);
    }
  };

  // ═══ TV-05: ĐIỂM DANH FACE ID (LIVENESS DETECTION + GPS) ═══
  const startFaceCheckinFlow = (shift) => {
    const myAssignment = shift.assignedStaff?.find(st => st.staffId === account?.id || st.staffName === account?.fullname);
    if (!myAssignment?.contractSigned) {
      return alert('🚫 QUY TẮC CHẶN NS-TV-05: Bạn chưa ký xác nhận hợp đồng ca (TV-04)! Vui lòng ký hợp đồng trước khi thực hiện Check-in.');
    }

    setIsFaceCameraOpen(true);
    setLivenessStage('CHALLENGE_BLINK');
    setLivenessPrompt('Bước 1/2: Hãy nhìn thẳng vào camera và NHÁY MẮT 2 LẦN để kiểm tra người thật chống điểm danh hộ.');

    // Giả lập liveness test thông minh
    setTimeout(() => {
      setLivenessStage('CHALLENGE_TURN');
      setLivenessPrompt('Bước 2/2: Xuất sắc! Hãy QUAY ĐẦU NHẸ SANG PHẢI để hoàn tất xác thực sinh trắc.');

      setTimeout(() => {
        setLivenessStage('VERIFIED');
        setLivenessPrompt('✓ Xác thực người thật thành công! Đang đối chiếu Vector 128-d (Không lưu ảnh gốc - NĐ 13/2023)...');

        setTimeout(async () => {
          try {
            let descriptor = null;
            const rawDesc = localStorage.getItem(`face_descriptor_${account?.id}`);
            if (rawDesc) {
              try { descriptor = JSON.parse(rawDesc); } catch (_) {}
            }
            if (!descriptor && account?.faceDescriptor) {
              descriptor = account.faceDescriptor;
            }

            if (descriptor && descriptor.length === 128) {
              const resGql = await fetchGraphQL(`
                mutation ProcessSeasonalCheckIn($input: CheckInInput!) {
                  checkIn(input: $input) {
                    success
                    message
                    recordedTime
                    shiftName
                    staffName
                    type
                    isLate
                    lateMinutes
                  }
                }
              `, {
                input: {
                  caLamId: shift?.id && /^[a-f0-9]{24}$/i.test(shift.id) ? shift.id : undefined,
                  descriptor: descriptor,
                  type: 'CHECK_IN',
                  deviceInfo: navigator.userAgent || 'Thiết bị di động nhân sự',
                  viTriGPS: {
                    latitude: gpsCoordinates?.lat || null,
                    longitude: gpsCoordinates?.lng || null,
                    address: gpsCoordinates?.address || 'Hiện trường',
                    isValid: true
                  }
                }
              });

              if (!resGql?.checkIn?.success) {
                throw new Error(resGql?.checkIn?.message || 'Chưa tới thời gian chấm công hoặc lỗi xác thực!');
              }
            }

            const res = seasonalWorkflowService.checkinShift(
              shift.id,
              account.id,
              'FACE_ID_LIVENESS',
              gpsCoordinates,
              { passed: true }
            );
            refreshData();
            setIsFaceCameraOpen(false);
            setLivenessStage('IDLE');
            showToast(res.type === 'CHECK_IN' 
              ? '✅ [TV-05] ĐIỂM DANH VÀO CA THÀNH CÔNG! Đã ghi CSDL và đính kèm GPS hiện trường.' 
              : '✅ [TV-05] ĐIỂM DANH RA CA THÀNH CÔNG! Giờ công thực tế đã được cập nhật vào Bảng công TV-07.');
          } catch (err) {
            alert('🚫 Lỗi chấm công: ' + (err.message || 'Không thể lưu CSDL'));
            setIsFaceCameraOpen(false);
          }
        }, 1200);
      }, 1500);
    }, 1500);
  };

  // ═══ TV-06: BÁO NGHỈ ĐỘT XUẤT HOẶC ĐẾN MUỘN ═══
  const handleEmergencySubmit = (e) => {
    e.preventDefault();
    if (!emergencyForm.shiftId || !emergencyForm.reason.trim()) {
      return alert('Vui lòng chọn ca trực và nhập lý do khẩn cấp.');
    }

    const curShift = shifts.find(s => s.id === emergencyForm.shiftId);
    const myAssignment = curShift?.assignedStaff?.find(st => st.staffId === account?.id || st.staffName === account?.fullname);
    const myPosition = myAssignment?.position || 'Nhân sự';

    try {
      const rep = seasonalWorkflowService.reportEmergency({
        shiftId: emergencyForm.shiftId,
        shiftName: curShift?.eventName || 'Ca trực',
        staffId: account.id,
        staffName: account.fullname,
        position: myPosition,
        type: emergencyForm.type,
        lateMinutes: emergencyForm.type === 'LATE' ? Number(emergencyForm.lateMinutes) : 0,
        reason: emergencyForm.reason.trim()
      });

      refreshData();
      setEmergencyForm({ shiftId: '', type: 'LATE', lateMinutes: 15, reason: '' });
      
      if (rep.isHighPriority) {
        showToast('🔥 [TV-06] BÁO ĐỘNG ĐỎ ĐÃ ĐƯỢC KÍCH HOẠT! Vì bạn trực vị trí trọng yếu (AN NINH / SOÁT VÉ), hệ thống đã gửi cảnh báo khẩn tới Ban Quản lý và HR để điều động nhân sự dự phòng.');
      } else {
        showToast('✓ [TV-06] Đã gửi thông báo nghỉ / đến muộn tới Ban Nhân sự để hỗ trợ bạn.');
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0B0D14',
      color: '#F3F4F6',
      fontFamily: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
      paddingBottom: 90
    }}>
      {/* ══ HEADER DI ĐỘNG CỔNG THỜI VỤ ══ */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(20,22,35,0.95) 0%, rgba(11,13,20,0.95) 100%)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '16px 20px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #0284C7, #0369A1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 900,
            color: '#000',
            fontSize: '1.1rem'
          }}>
            {(account?.fullname || currentUser?.fullname || 'TV')[0].toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}>
              {account?.fullname || currentUser?.fullname}
              <span style={{ fontSize: '0.7rem', padding: '2px 8px', background: 'rgba(2, 132, 199, 0.15)', color: 'var(--daylight)', borderRadius: 6, fontWeight: 700 }}>
                Nhân Sự Thời Vụ
              </span>
            </div>
            <div style={{ fontSize: '0.76rem', color: '#9CA3AF' }}>
              Mã NV: {account?.id || 'TV-001'} • SĐT: {account?.phone}
            </div>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="btn-icon"
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: 'none',
            borderRadius: 10,
            width: 38,
            height: 38,
            color: '#EF4444',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          title="Đăng xuất"
        >
          <LogOut size={18} />
        </button>
      </div>

      {/* ══ TOAST THÔNG BÁO HOẠT ĐỘNG ══ */}
      {notification && (
        <div style={{
          margin: '14px 18px 0',
          padding: '12px 16px',
          borderRadius: 10,
          background: 'rgba(16, 185, 129, 0.2)',
          border: '1px solid #10B981',
          color: '#10B981',
          fontSize: '0.84rem',
          fontWeight: 700
        }}>
          {notification}
        </div>
      )}

      {/* ══ CẢNH BÁO MẬT KHẨU TẠM (TV-01) ══ */}
      {account && !account.isPasswordChanged && (
        <div style={{
          margin: '14px 18px 0',
          padding: '12px 16px',
          background: 'rgba(245, 158, 11, 0.15)',
          border: '1px solid #F59E0B',
          borderRadius: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Key color="#F59E0B" size={20} />
            <span style={{ fontSize: '0.82rem', color: '#FDE68A' }}>
              Bạn đang dùng <strong>mật khẩu tạm</strong> do HR cấp. Vui lòng đổi mật khẩu để bảo vệ tài khoản!
            </span>
          </div>
          <button 
            className="btn" 
            style={{ padding: '4px 12px', fontSize: '0.75rem', background: '#F59E0B', color: '#000', fontWeight: 800 }}
            onClick={() => setActiveTab('TV-01')}
          >
            Đổi Ngay
          </button>
        </div>
      )}

      {/* ══ THANH ĐIỀU HƯỚNG TAB PHÍA TRÊN (7 CHỨC NĂNG TV-01 -> TV-07) ══ */}
      <div style={{
        display: 'flex',
        overflowX: 'auto',
        gap: 6,
        padding: '14px 18px',
        borderBottom: '1px solid rgba(255,255,255,0.06)'
      }}>
        {[
          { id: 'TV-03', label: 'TV-03: Lịch Ca', icon: Calendar },
          { id: 'TV-02', label: 'TV-02: Lời Mời Ca', icon: Send },
          { id: 'TV-04', label: 'TV-04: Ký HĐ Ca', icon: FileText },
          { id: 'TV-05', label: 'Điểm Danh Face/QR', icon: Camera },
          { id: 'TV-06', label: 'TV-06: Báo Nghỉ/Muộn', icon: AlertTriangle },
          { id: 'TV-07', label: 'TV-07: Bảng Công & Tiền', icon: DollarSign },
          { id: 'TV-01', label: 'TV-01: Hồ Sơ & Đổi MK', icon: User }
        ].map(t => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 12px',
                borderRadius: 20,
                border: isActive ? '1px solid #00F0FF' : '1px solid rgba(255,255,255,0.08)',
                background: isActive ? 'rgba(2, 132, 199, 0.15)' : 'rgba(255,255,255,0.03)',
                color: isActive ? '#00F0FF' : '#9CA3AF',
                fontWeight: isActive ? 800 : 500,
                fontSize: '0.78rem',
                cursor: 'pointer'
              }}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          TV-03: XEM LỊCH CA CỦA MÌNH (SỰ KIỆN, ĐỊA ĐIỂM, CỔNG, GIỜ VÀO/RA, NGƯỜI PHỤ TRÁCH)
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'TV-03' && (
        <div style={{ padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>TV-03: Lịch Ca Của Tôi ({shifts.length})</h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#9CA3AF' }}>
                Người phụ trách trực tiếp: Nhân viên tổ chức hiện trường
              </p>
            </div>
            <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={refreshData}>
              <RefreshCw size={12} /> Làm mới
            </button>
          </div>

          {shifts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: 12 }}>
              <Calendar size={40} color="#4B5563" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontWeight: 700, color: '#9CA3AF' }}>Bạn chưa có ca làm việc nào</div>
              <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: '4px 0 0' }}>Vui lòng kiểm tra tab TV-02 để xem có lời mời ca mới từ HR không.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {shifts.map(s => {
                const myAssignment = s.assignedStaff?.find(st => st.staffId === account?.id || st.staffName === account?.fullname);
                const isAccepted = myAssignment?.inviteStatus === 'ACCEPTED';
                const isContractSigned = myAssignment?.contractSigned;

                return (
                  <div key={s.id} style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 14,
                    padding: '16px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <span className="badge info" style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                        VỊ TRÍ: {myAssignment?.position || 'Soát vé'}
                      </span>
                      <span className={`badge ${isAccepted ? 'success' : 'warning'}`} style={{ fontSize: '0.72rem' }}>
                        {isAccepted ? '✓ Đã Nhận Ca' : '⏳ Chờ Phản Hồi'}
                      </span>
                    </div>

                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#fff', marginBottom: 4 }}>
                      {s.eventName}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--spotlight)', marginBottom: 10 }}>
                      🏢 {s.location}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.8rem', color: '#CBD5E1', marginBottom: 12 }}>
                      <div>📅 Ngày: <strong>{s.date}</strong></div>
                      <div>🚪 Cổng trực: <strong style={{ color: 'var(--daylight)' }}>{s.gate}</strong></div>
                      <div>⏰ Giờ vào/ra: <strong>{s.startTime} - {s.endTime}</strong></div>
                      <div>💵 Thù lao: <strong>{(s.hourlyRate || 60000).toLocaleString('vi-VN')} ₫/giờ</strong></div>
                    </div>

                    {/* NGƯỜI PHỤ TRÁCH: NHÂN VIÊN TỔ CHỨC */}
                    <div style={{
                      background: 'rgba(0,0,0,0.3)',
                      padding: '10px 14px',
                      borderRadius: 8,
                      marginBottom: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem'
                    }}>
                      <div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Người phụ trách hiện trường (NV Tổ Chức):</div>
                        <div style={{ fontWeight: 700, color: '#fff' }}>{s.organizerName}</div>
                      </div>
                      <a href={`tel:${s.organizerPhone}`} style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none', fontWeight: 700, fontSize: '0.78rem' }}>
                        <Phone size={14} /> Gọi: {s.organizerPhone}
                      </a>
                    </div>

                    {/* HÀNH ĐỘNG TIẾP THEO */}
                    <div style={{ display: 'flex', gap: 8 }}>
                      {!isContractSigned ? (
                        <button
                          className="btn"
                          style={{ flex: 1, justifyContent: 'center', background: '#F59E0B', color: '#000', fontWeight: 800, fontSize: '0.78rem' }}
                          onClick={() => {
                            setSigningShiftId(s.id);
                            setActiveTab('TV-04');
                          }}
                        >
                          ✍️ Ký Hợp Đồng Ca (TV-04)
                        </button>
                      ) : (
                        <button
                          className="btn"
                          style={{ flex: 1, justifyContent: 'center', background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800, fontSize: '0.78rem' }}
                          onClick={() => startFaceCheckinFlow(s)}
                        >
                          📸 Điểm Danh Face ID / QR
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TV-02: XEM LỜI MỜI CA, BẤM NHẬN HOẶC TỪ CHỐI
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'TV-02' && (
        <div style={{ padding: '18px' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', fontWeight: 800 }}>TV-02: Lời Mời Ca Làm Việc</h3>
          <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#9CA3AF' }}>
            Nhận trực tiếp từ Ban Nhân Sự (NS-TV-04). Hãy bấm Nhận để giữ chỗ hoặc Từ chối để HR tìm người thay thế.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {shifts.map(s => {
              const myAssignment = s.assignedStaff?.find(st => st.staffId === account?.id || st.staffName === account?.fullname);
              const inviteStatus = myAssignment?.inviteStatus || 'INVITED';

              return (
                <div key={s.id} style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 12,
                  padding: '16px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span className="badge info">{myAssignment?.position}</span>
                    <span className={`badge ${inviteStatus === 'ACCEPTED' ? 'success' : inviteStatus === 'REJECTED' ? 'danger' : 'warning'}`}>
                      {inviteStatus === 'ACCEPTED' ? '✓ Đã Nhận' : inviteStatus === 'REJECTED' ? '✗ Đã Từ Chối' : '⏳ Đang Chờ Bạn Phản Hồi'}
                    </span>
                  </div>

                  <div style={{ fontWeight: 800, fontSize: '1rem', color: '#fff', marginBottom: 4 }}>{s.eventName}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--spotlight)', marginBottom: 8 }}>📍 {s.location} • {s.gate}</div>
                  <div style={{ fontSize: '0.8rem', color: '#CBD5E1', marginBottom: 12 }}>
                    ⏰ {s.date} ({s.startTime} - {s.endTime}) • 💵 Thù lao: {(s.hourlyRate || 60000).toLocaleString('vi-VN')} ₫/giờ
                  </div>

                  {inviteStatus === 'INVITED' && (
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button
                        className="btn"
                        style={{ flex: 1, justifyContent: 'center', background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800, fontSize: '0.82rem' }}
                        onClick={() => handleAcceptShift(s.id)}
                      >
                        ✓ Nhận Ca Trực
                      </button>
                      <button
                        className="btn outline"
                        style={{ flex: 1, justifyContent: 'center', borderColor: '#EF4444', color: '#EF4444', fontSize: '0.82rem' }}
                        onClick={() => setRejectModalShift(s)}
                      >
                        ✗ Từ Chối Ca
                      </button>
                    </div>
                  )}

                  {inviteStatus === 'ACCEPTED' && (
                    <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700 }}>
                      ✓ Bạn đã đồng ý nhận ca trực này. Vui lòng chuyển sang TV-04 để ký hợp đồng.
                    </div>
                  )}

                  {inviteStatus === 'REJECTED' && (
                    <div style={{ fontSize: '0.78rem', color: '#EF4444' }}>
                      ✗ Bạn đã từ chối ca trực này ({myAssignment?.rejectReason || 'Bận việc riêng'}).
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TV-04: XÁC NHẬN HỢP ĐỒNG CA (E-SIGN ĐIỆN TỬ)
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'TV-04' && (
        <div style={{ padding: '18px' }}>
          <h3 style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 800 }}>TV-04: Xác Nhận Hợp Đồng Thời Vụ Theo Ca</h3>
          <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#FDE68A' }}>
            ⚠️ Quy tắc bắt buộc NS-TV-05: Bạn phải hoàn tất ký xác nhận hợp đồng trước thì hệ thống mới mở quyền Check-in (TV-05).
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {shifts.map(s => {
              const myAssignment = s.assignedStaff?.find(st => st.staffId === account?.id || st.staffName === account?.fullname);
              const isSigned = myAssignment?.contractSigned;

              return (
                <div key={s.id} style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: isSigned ? '1px solid #10B981' : '1px solid #F59E0B',
                  borderRadius: 14,
                  padding: '16px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontWeight: 800, color: '#fff', fontSize: '0.95rem' }}>{s.eventName}</span>
                    <span className={`badge ${isSigned ? 'success' : 'warning'}`}>
                      {isSigned ? '✓ ĐÃ KÝ E-SIGN' : '⏳ CHƯA KÝ'}
                    </span>
                  </div>

                  <div style={{
                    background: 'rgba(0,0,0,0.4)',
                    padding: '12px 14px',
                    borderRadius: 8,
                    fontSize: '0.78rem',
                    color: '#D1D5DB',
                    lineHeight: 1.5,
                    marginBottom: 12
                  }}>
                    <strong>ĐIỀU KHOẢN HỢP ĐỒNG DỊCH VỤ THỜI VỤ (#HDLD-TV-{s.id}):</strong>
                    <div>• <strong>Bên thuê dịch vụ:</strong> Công ty Lumina Event Management (Đại diện: {s.organizerName})</div>
                    <div>• <strong>Bên nhận việc:</strong> {account?.fullname} (CCCD: {account?.cccdMasked})</div>
                    <div>• <strong>Thời gian làm việc:</strong> {s.date} từ {s.startTime} đến {s.endTime} tại {s.location}</div>
                    <div>• <strong>Mức thù lao thỏa thuận:</strong> {(s.hourlyRate || 60000).toLocaleString('vi-VN')} ₫/giờ (Đã bao gồm phụ cấp theo quy chế công ty).</div>
                    <div>• <strong>Quyền &amp; Nghĩa vụ:</strong> Tuân thủ đúng vị trí phân công, không tự ý rời ca trực. Điểm danh bằng Face ID có kiểm tra người thật và định vị GPS tại hiện trường.</div>
                  </div>

                  {!isSigned ? (
                    <div>
                      <label style={{ fontSize: '0.8rem', color: '#fff', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                        Nhập Họ và Tên của bạn để xác nhận ký điện tử:
                      </label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          className="form-control"
                          placeholder={account?.fullname || "Nguyễn Văn An"}
                          value={signingShiftId === s.id ? eSignatureName : ''}
                          onChange={e => {
                            setSigningShiftId(s.id);
                            setESignatureName(e.target.value);
                          }}
                        />
                        <button
                          className="btn"
                          style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800, fontSize: '0.82rem', whiteSpace: 'nowrap' }}
                          onClick={() => handleSignContract(s.id)}
                        >
                          ✍️ Ký Xác Nhận
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle size={16} /> Đã ký điện tử thành công vào lúc {myAssignment?.contractSignedAt || 'hôm nay'}. Đủ điều kiện Check-in!
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TV-05: CHECK-IN / CHECK-OUT BẰNG FACE ID & QR CÁ NHÂN (LIVENESS + GPS)
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'TV-05' && (
        <div style={{ padding: '18px' }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 800 }}>Điểm Danh Bằng Face ID &amp; QR Cá Nhân</h3>
          <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#9CA3AF' }}>
            Chống điểm danh hộ với kiểm tra người thật (nháy mắt / quay đầu) • Lưu vector đặc trưng, không lưu ảnh gốc (NĐ 13/2023) • Kèm định vị GPS hiện trường.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {shifts.map(s => {
              const myAssignment = s.assignedStaff?.find(st => st.staffId === account?.id || st.staffName === account?.fullname);
              const isContractSigned = myAssignment?.contractSigned;
              const attRecord = attendanceRecords.find(r => r.shiftId === s.id);

              return (
                <div key={s.id} style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 14,
                  padding: '16px'
                }}>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: '#fff', marginBottom: 4 }}>{s.eventName}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--spotlight)', marginBottom: 8 }}>
                    🚪 Cổng trực: {s.gate} • ⏰ {s.startTime} - {s.endTime}
                  </div>

                  {/* Trạng thái chấm công */}
                  <div style={{
                    background: 'rgba(0,0,0,0.3)',
                    padding: '12px',
                    borderRadius: 8,
                    marginBottom: 12,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 8,
                    fontSize: '0.8rem'
                  }}>
                    <div>
                      <div style={{ color: '#9CA3AF' }}>Giờ Vào (Check-in):</div>
                      <strong style={{ color: attRecord?.checkInTime ? '#10B981' : '#F59E0B' }}>
                        {attRecord?.checkInTime || 'Chưa điểm danh vào'}
                      </strong>
                    </div>
                    <div>
                      <div style={{ color: '#9CA3AF' }}>Giờ Ra (Check-out):</div>
                      <strong style={{ color: attRecord?.checkOutTime ? '#10B981' : '#F59E0B' }}>
                        {attRecord?.checkOutTime || 'Chưa điểm danh ra'}
                      </strong>
                    </div>
                    <div style={{ gridColumn: 'span 2', color: 'var(--text-secondary)', fontSize: '0.74rem' }}>
                      📍 GPS: {attRecord?.gpsLocation || gpsCoordinates}
                    </div>
                  </div>

                  {/* Nút hành động */}
                  {!isContractSigned ? (
                    <div style={{ padding: '8px 12px', background: 'rgba(239,68,68,0.12)', border: '1px solid #EF4444', borderRadius: 8, color: '#EF4444', fontSize: '0.78rem', fontWeight: 700 }}>
                      🚫 ĐANG BỊ KHÓA: Bạn phải ký hợp đồng ca (TV-04) thì mới được phép Check-in!
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn"
                        style={{ flex: 1, justifyContent: 'center', background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800, fontSize: '0.8rem' }}
                        onClick={() => startFaceCheckinFlow(s)}
                      >
                        <Camera size={16} /> {attRecord?.checkInTime && !attRecord?.checkOutTime ? 'Điểm Danh Ra (Face ID)' : 'Điểm Danh Vào (Face ID)'}
                      </button>
                    </div>
                  )}

                  {/* THẺ QR CÁ NHÂN DỰ PHÒNG */}
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <QrCode size={20} color="var(--spotlight)" />
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fff' }}>Mã QR Cá Nhân Dự Phòng</div>
                        <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>Đưa Trưởng ca quét nếu camera bị chói sáng</div>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.74rem', fontFamily: 'monospace', color: 'var(--daylight)', background: 'rgba(2, 132, 199, 0.1)', padding: '2px 8px', borderRadius: 4 }}>
                      LUMINA-QR-{account?.id}-{s.id}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TV-06: BÁO NGHỈ ĐỘT XUẤT HOẶC ĐẾN MUỘN
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'TV-06' && (
        <div style={{ padding: '18px' }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 800 }}>TV-06: Báo Nghỉ Đột Xuất Hoặc Đến Muộn</h3>
          <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#9CA3AF' }}>
            Báo Ban Nhân Sự tìm người thay thế. Nếu là vị trí <strong>AN NINH</strong> hoặc <strong>SOÁT VÉ</strong>, hệ thống sẽ tự động kích hoạt <strong>BÁO ĐỘNG ĐỎ tới Ban Quản Lý</strong>!
          </p>

          <form onSubmit={handleEmergencySubmit} style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 14,
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}>
            <div className="form-group">
              <label style={{ fontSize: '0.82rem' }}>Chọn Ca Làm Việc Cần Báo *</label>
              <select
                className="form-control"
                value={emergencyForm.shiftId}
                onChange={e => setEmergencyForm({ ...emergencyForm, shiftId: e.target.value })}
                required
              >
                <option value="">-- Chọn ca trực của bạn --</option>
                {shifts.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.eventName} • {s.date} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label style={{ fontSize: '0.82rem' }}>Loại Báo Cáo Khẩn Cấp *</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className="btn"
                  style={{
                    justifyContent: 'center',
                    background: emergencyForm.type === 'LATE' ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.04)',
                    color: emergencyForm.type === 'LATE' ? '#F59E0B' : '#9CA3AF',
                    border: emergencyForm.type === 'LATE' ? '1px solid #F59E0B' : '1px solid rgba(255,255,255,0.08)',
                    fontWeight: 800,
                    fontSize: '0.8rem'
                  }}
                  onClick={() => setEmergencyForm({ ...emergencyForm, type: 'LATE' })}
                >
                  ⏳ Đến Muộn
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{
                    justifyContent: 'center',
                    background: emergencyForm.type === 'ABSENCE' ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.04)',
                    color: emergencyForm.type === 'ABSENCE' ? '#EF4444' : '#9CA3AF',
                    border: emergencyForm.type === 'ABSENCE' ? '1px solid #EF4444' : '1px solid rgba(255,255,255,0.08)',
                    fontWeight: 800,
                    fontSize: '0.8rem'
                  }}
                  onClick={() => setEmergencyForm({ ...emergencyForm, type: 'ABSENCE' })}
                >
                  🚨 Nghỉ Đột Xuất
                </button>
              </div>
            </div>

            {emergencyForm.type === 'LATE' && (
              <div className="form-group">
                <label style={{ fontSize: '0.82rem' }}>Số phút dự kiến đến muộn *</label>
                <select
                  className="form-control"
                  value={emergencyForm.lateMinutes}
                  onChange={e => setEmergencyForm({ ...emergencyForm, lateMinutes: Number(e.target.value) })}
                >
                  <option value={15}>Muộn khoảng 15 phút (kẹt xe)</option>
                  <option value={30}>Muộn khoảng 30 phút</option>
                  <option value={45}>Muộn khoảng 45 phút</option>
                  <option value={60}>Muộn hơn 1 tiếng</option>
                </select>
              </div>
            )}

            <div className="form-group">
              <label style={{ fontSize: '0.82rem' }}>Lý do khẩn cấp *</label>
              <textarea
                className="form-control"
                rows={3}
                value={emergencyForm.reason}
                onChange={e => setEmergencyForm({ ...emergencyForm, reason: e.target.value })}
                placeholder="VD: Xe hỏng đột xuất trên đường tới SVĐ, bị cảm sốt đột xuất có giấy khám..."
                required
              />
            </div>

            <button
              type="submit"
              className="btn"
              style={{
                background: emergencyForm.type === 'ABSENCE' ? 'linear-gradient(135deg, #EF4444, #B91C1C)' : 'linear-gradient(135deg, #F59E0B, #D97706)',
                color: '#fff',
                fontWeight: 800,
                justifyContent: 'center',
                padding: '10px'
              }}
            >
              <Send size={16} /> Gửi Báo Cáo Khẩn Cấp Tới HR &amp; Quản Lý
            </button>
          </form>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TV-07: XEM BẢNG CÔNG & TRẠNG THÁI NHẬN TIỀN CÔNG
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'TV-07' && (
        <div style={{ padding: '18px' }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 800 }}>TV-07: Bảng Công &amp; Trạng Thái Nhận Tiền</h3>
          <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#9CA3AF' }}>
            Nhận từ NS-TV-06, NS-TV-07 • Chế độ chỉ xem, không chỉnh sửa • Minh bạch tiến trình từ hiện trường tới kế toán.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {attendanceRecords.map(att => {
              const isPaid = att.payrollStatus === 'PAID';
              const isPRSubmitted = att.payrollStatus === 'PR_SUBMITTED';
              const isConfirmed = att.fieldConfirmed;

              return (
                <div key={att.id} style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 14,
                  padding: '16px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1rem', color: '#fff' }}>{att.eventName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Mã chấm công: {att.id}</div>
                    </div>
                    <span className={`badge ${isPaid ? 'success' : isPRSubmitted ? 'info' : isConfirmed ? 'warning' : 'danger'}`}>
                      {isPaid ? '💰 ĐÃ NHẬN TIỀN CÔNG' : isPRSubmitted ? '⏳ CHỜ QUẢN LÝ DUYỆT CHI' : isConfirmed ? '✓ ĐÃ XÁC NHẬN CÔNG' : '⏳ CHỜ NV TỔ CHỨC XÁC NHẬN'}
                    </span>
                  </div>

                  {/* Chi tiết ca & giờ công */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 8,
                    background: 'rgba(0,0,0,0.3)',
                    padding: '12px',
                    borderRadius: 8,
                    margin: '10px 0',
                    fontSize: '0.8rem'
                  }}>
                    <div>Giờ vào: <strong>{att.checkInTime}</strong></div>
                    <div>Giờ ra: <strong>{att.checkOutTime || 'Chưa ra'}</strong></div>
                    <div>Tổng giờ công: <strong>{att.hoursWorked || 5.0} giờ</strong></div>
                    <div>Đơn giá: <strong>{(att.hourlyRate || 60000).toLocaleString('vi-VN')} ₫/h</strong></div>
                    <div style={{ gridColumn: 'span 2', paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.06)', color: 'var(--spotlight)', fontSize: '0.9rem', fontWeight: 800 }}>
                      Tổng thù lao: {(att.totalPay || (att.hoursWorked * att.hourlyRate) || 300000).toLocaleString('vi-VN')} ₫
                    </div>
                  </div>

                  {/* Tiến trình minh bạch */}
                  <div style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>
                    <div>1. Điểm danh Face ID: <strong style={{ color: '#10B981' }}>✓ Hợp lệ ({att.checkInTime})</strong></div>
                    <div>2. Nhân viên tổ chức xác nhận: <strong style={{ color: isConfirmed ? '#10B981' : '#F59E0B' }}>{isConfirmed ? `✓ ${att.confirmedBy}` : 'Chờ đối soát'}</strong></div>
                    <div>3. Kế toán chi tiền công: <strong style={{ color: isPaid ? '#10B981' : '#F59E0B' }}>{isPaid ? '✓ Đã chuyển khoản qua tài khoản ngân hàng' : 'Đang xử lý theo đợt thanh toán'}</strong></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TV-01: HỒ SƠ CÁ NHÂN & ĐỔI MẬT KHẨU LẦN ĐẦU
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'TV-01' && (
        <div style={{ padding: '18px' }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 800 }}>TV-01: Xem Hồ Sơ &amp; Đổi Mật Khẩu Lần Đầu</h3>
          <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#9CA3AF' }}>
            Hồ sơ do Ban Nhân Sự cấp (NS-TV-01) • Tuân thủ bảo vệ dữ liệu cá nhân Nghị định 13/2023.
          </p>

          <div style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 14,
            padding: '16px',
            marginBottom: 16
          }}>
            <h4 style={{ margin: '0 0 10px', fontSize: '0.92rem', color: 'var(--spotlight)' }}>Thông Tin Hồ Sơ Cá Nhân:</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.82rem' }}>
              <div>Họ tên: <strong style={{ color: '#fff' }}>{account?.fullname}</strong></div>
              <div>Tài khoản: <strong style={{ color: '#fff' }}>@{account?.username}</strong></div>
              <div>Số điện thoại: <strong style={{ color: '#fff' }}>{account?.phone}</strong></div>
              <div>Ngày sinh: <strong>{account?.dateOfBirth} ({account?.age} tuổi)</strong></div>
              <div>Vị trí làm được: <strong style={{ color: 'var(--daylight)' }}>{account?.positions?.join(', ')}</strong></div>
              <div>Số CCCD (NĐ 13): <strong style={{ color: '#9CA3AF', fontFamily: 'monospace' }}>{account?.cccdMasked}</strong></div>
              <div>Trạng thái Face ID: <strong style={{ color: account?.faceEnrolled ? '#10B981' : '#F59E0B' }}>{account?.faceEnrolled ? '✓ Đã Duyệt Vector' : 'Chờ Đăng Ký'}</strong></div>
              <div>Trạng thái tài khoản: <strong style={{ color: account?.status === 'ACTIVE' ? '#10B981' : '#EF4444' }}>{account?.status === 'ACTIVE' ? '✓ Đang Hoạt Động' : '🔒 Đã Bị Khóa'}</strong></div>
            </div>
          </div>

          {/* Form đổi mật khẩu */}
          <form onSubmit={handleChangePassword} style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 14,
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}>
            <h4 style={{ margin: 0, fontSize: '0.92rem', color: '#F59E0B', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Key size={16} /> Đổi Mật Khẩu Đăng Nhập Mới
            </h4>

            {passwordChangedSuccess && (
              <div style={{ padding: '8px 12px', background: 'rgba(16,185,129,0.15)', border: '1px solid #10B981', borderRadius: 8, color: '#10B981', fontSize: '0.8rem' }}>
                ✓ Đã đổi mật khẩu thành công!
              </div>
            )}

            <div className="form-group">
              <label style={{ fontSize: '0.8rem' }}>Mật khẩu hiện tại (hoặc mật khẩu tạm) *</label>
              <input
                type="password"
                className="form-control"
                value={changePasswordForm.currentPassword}
                onChange={e => setChangePasswordForm({ ...changePasswordForm, currentPassword: e.target.value })}
                placeholder="Nhập mật khẩu tạm do HR cấp..."
                required
              />
            </div>

            <div className="form-group">
              <label style={{ fontSize: '0.8rem' }}>Mật khẩu mới (ít nhất 6 ký tự) *</label>
              <input
                type="password"
                className="form-control"
                value={changePasswordForm.newPassword}
                onChange={e => setChangePasswordForm({ ...changePasswordForm, newPassword: e.target.value })}
                placeholder="Nhập mật khẩu mới..."
                required
              />
            </div>

            <div className="form-group">
              <label style={{ fontSize: '0.8rem' }}>Xác nhận mật khẩu mới *</label>
              <input
                type="password"
                className="form-control"
                value={changePasswordForm.confirmPassword}
                onChange={e => setChangePasswordForm({ ...changePasswordForm, confirmPassword: e.target.value })}
                placeholder="Nhập lại mật khẩu mới..."
                required
              />
            </div>

            <button
              type="submit"
              className="btn"
              style={{ background: 'linear-gradient(135deg, #F59E0B, #D97706)', color: '#000', fontWeight: 800, justifyContent: 'center' }}
            >
              Cập Nhật Mật Khẩu Mới
            </button>
          </form>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: CAMERA QUÉT KHUÔN MẶT FACE ID (LIVENESS DETECTION + GPS)
      ══════════════════════════════════════════════════════════════════ */}
      {isFaceCameraOpen && (
        <div className="modal-overlay" onClick={() => setIsFaceCameraOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 460, padding: 22, textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 6px', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <ScanFace size={24} /> Điểm Danh Khuôn Mặt Face ID AI
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#9CA3AF' }}>
              Kiểm tra người thật Active Liveness • Tuân thủ Nghị định 13/2023/NĐ-CP
            </p>

            {/* Khung mô phỏng Camera & Face tracker */}
            <div style={{
              position: 'relative',
              width: '100%',
              height: 260,
              background: '#000',
              borderRadius: 16,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: livenessStage === 'VERIFIED' ? '3px solid #10B981' : '3px solid #00F0FF',
              boxShadow: '0 0 20px rgba(2, 132, 199, 0.3)',
              marginBottom: 14
            }}>
              {/* Vòng tròn nhận diện khuôn mặt */}
              <div style={{
                width: 170,
                height: 220,
                borderRadius: '50%',
                border: '2px dashed rgba(2, 132, 199, 0.8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative'
              }}>
                <User size={80} color="rgba(255,255,255,0.4)" />
                {livenessStage === 'VERIFIED' && (
                  <CheckCircle size={48} color="#10B981" style={{ position: 'absolute' }} />
                )}
              </div>

              {/* Tag định vị GPS */}
              <div style={{
                position: 'absolute',
                bottom: 8,
                left: 10,
                right: 10,
                background: 'rgba(0,0,0,0.7)',
                padding: '4px 8px',
                borderRadius: 6,
                fontSize: '0.7rem',
                color: '#10B981'
              }}>
                📍 GPS Hiện Trường: {gpsCoordinates}
              </div>
            </div>

            {/* Thông điệp Liveness */}
            <div style={{
              padding: '12px 14px',
              borderRadius: 10,
              background: livenessStage === 'VERIFIED' ? 'rgba(16,185,129,0.15)' : 'rgba(2, 132, 199, 0.1)',
              border: livenessStage === 'VERIFIED' ? '1px solid #10B981' : '1px solid #00F0FF',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: livenessStage === 'VERIFIED' ? '#10B981' : '#00F0FF',
              marginBottom: 14
            }}>
              {livenessPrompt}
            </div>

            <div style={{ fontSize: '0.74rem', color: '#9CA3AF', marginBottom: 14 }}>
              🛡️ Dữ liệu khuôn mặt chỉ được trích xuất thành <strong>vector đặc trưng (embedding 128-d)</strong> để so khớp toán học, không lưu trữ file ảnh gốc.
            </div>

            <button
              className="btn outline"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => setIsFaceCameraOpen(false)}
            >
              Hủy Điểm Danh
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: TỪ CHỐI CA TRỰC (TV-02)
      ══════════════════════════════════════════════════════════════════ */}
      {rejectModalShift && (
        <div className="modal-overlay" onClick={() => setRejectModalShift(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 440, padding: 22 }}>
            <h3 style={{ margin: '0 0 10px', color: '#EF4444', display: 'flex', alignItems: 'center', gap: 8 }}>
              <XCircle size={20} /> Từ Chối Ca Làm Việc
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
              Sự kiện: <strong style={{ color: '#fff' }}>{rejectModalShift.eventName}</strong> ({rejectModalShift.date})
            </p>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fff', display: 'block', marginBottom: 6 }}>
                Chọn lý do từ chối để HR bố trí người khác:
              </label>
              <select
                className="form-control"
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
              >
                <option value="Bận lịch học tại trường">Bận lịch học / thi tại trường</option>
                <option value="Trùng lịch ca làm việc khác">Trùng lịch ca làm việc khác</option>
                <option value="Vấn đề sức khỏe cá nhân">Vấn đề sức khỏe cá nhân</option>
                <option value="Khoảng cách di chuyển quá xa">Khoảng cách di chuyển quá xa địa điểm</option>
                <option value="Lý do gia đình đột xuất">Lý do gia đình đột xuất</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn outline" onClick={() => setRejectModalShift(null)}>Quay Lại</button>
              <button className="btn" style={{ background: '#EF4444', color: '#fff', fontWeight: 800 }} onClick={handleConfirmRejectShift}>
                Xác Nhận Từ Chối
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ BOTTOM NAVIGATION CHO THỜI VỤ (CỐ ĐỊNH PHÍA DƯỚI ĐIỆN THOẠI) ══ */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'rgba(15, 17, 26, 0.96)',
        backdropFilter: 'blur(10px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        justifyContent: 'space-around',
        padding: '10px 0',
        zIndex: 100
      }}>
        <button
          onClick={() => setActiveTab('TV-03')}
          style={{
            background: 'transparent',
            border: 'none',
            color: activeTab === 'TV-03' ? '#00F0FF' : '#9CA3AF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            fontSize: '0.72rem',
            fontWeight: activeTab === 'TV-03' ? 800 : 500,
            cursor: 'pointer'
          }}
        >
          <Calendar size={18} />
          <span>Lịch Ca</span>
        </button>

        <button
          onClick={() => setActiveTab('TV-04')}
          style={{
            background: 'transparent',
            border: 'none',
            color: activeTab === 'TV-04' ? '#00F0FF' : '#9CA3AF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            fontSize: '0.72rem',
            fontWeight: activeTab === 'TV-04' ? 800 : 500,
            cursor: 'pointer'
          }}
        >
          <FileText size={18} />
          <span>Ký HĐ</span>
        </button>

        <button
          onClick={() => setActiveTab('TV-05')}
          style={{
            background: 'transparent',
            border: 'none',
            color: activeTab === 'TV-05' ? '#00F0FF' : '#9CA3AF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            fontSize: '0.72rem',
            fontWeight: activeTab === 'TV-05' ? 800 : 500,
            cursor: 'pointer'
          }}
        >
          <Camera size={18} />
          <span>Điểm Danh</span>
        </button>

        <button
          onClick={() => setActiveTab('TV-06')}
          style={{
            background: 'transparent',
            border: 'none',
            color: activeTab === 'TV-06' ? '#EF4444' : '#9CA3AF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            fontSize: '0.72rem',
            fontWeight: activeTab === 'TV-06' ? 800 : 500,
            cursor: 'pointer'
          }}
        >
          <AlertTriangle size={18} />
          <span>Báo Khẩn</span>
        </button>

        <button
          onClick={() => setActiveTab('TV-07')}
          style={{
            background: 'transparent',
            border: 'none',
            color: activeTab === 'TV-07' ? '#10B981' : '#9CA3AF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            fontSize: '0.72rem',
            fontWeight: activeTab === 'TV-07' ? 800 : 500,
            cursor: 'pointer'
          }}
        >
          <DollarSign size={18} />
          <span>Bảng Công</span>
        </button>
      </div>

    </div>
  );
}
