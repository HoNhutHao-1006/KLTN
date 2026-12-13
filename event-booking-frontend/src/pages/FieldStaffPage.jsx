import React, { useState, useEffect, useRef } from 'react';
import StaffWeeklyScheduleView from '../features/shifts/StaffWeeklyScheduleView';
import TicketScannerHub from '../components/TicketScannerHub';
import { GRAPHQL_URL } from '../api/config';
import {
  loadFaceModels,
  areFaceModelsLoaded,
  resetFaceModelsCache,
  analyzeSingleFaceFrame
} from '../utils/faceModelLoader';
import {
  similarityPercent,
  DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT,
  DEFAULT_FACE_SIMILARITY_FORMULA
} from '../utils/faceSimilarity';
import { 
  Calendar, Clock, ShieldCheck, CheckCircle, XCircle, 
  AlertTriangle, DollarSign, UserCheck, Camera, QrCode,
  MapPin, LogOut, RefreshCw, Key, FileText, Check, ScanFace, 
  AlertOctagon, Send, ChevronRight, User, Info, Lock
} from 'lucide-react';

const GRAPHQL_ENDPOINT = GRAPHQL_URL;

async function fetchGraphQL(query, variables = {}, token = '') {
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables })
    });
    return await res.json();
  } catch (err) {
    console.error('GraphQL Fetch Error:', err);
    return { errors: [{ message: err.message || 'Lỗi kết nối máy chủ' }] };
  }
}

export default function FieldStaffPage({ currentUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('onboarding'); // 'onboarding' | 'shifts' | 'attendance' | 'timesheet'
  const [profile, setProfile] = useState(currentUser || {});
  const [myShifts, setMyShifts] = useState([]);
  const [myTimesheets, setMyTimesheets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [shiftViewMode, setShiftViewMode] = useState('WEEKLY_MATRIX'); // 'WEEKLY_MATRIX' | 'LIST'
  const [message, setMessage] = useState({ text: '', type: '' });

  const token = currentUser?.token || localStorage.getItem('token') || '';

  // Form Đổi mật khẩu
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Form Sinh trắc học & Face ID (Camera thật + loadFaceModels)
  const [biometricConsent, setBiometricConsent] = useState(false);
  const [isCapturingFace, setIsCapturingFace] = useState(false);
  const [faceCaptureSuccess, setFaceCaptureSuccess] = useState(false);
  const [faceModelsLoaded, setFaceModelsLoaded] = useState(() => areFaceModelsLoaded());
  const [faceModelStatus, setFaceModelStatus] = useState('Đang tải mô hình…');
  const [faceModelError, setFaceModelError] = useState('');
  const [enrollCameraOpen, setEnrollCameraOpen] = useState(false);
  const [enrollFrames, setEnrollFrames] = useState([]);
  const [enrollFeedback, setEnrollFeedback] = useState('Hãy đưa khuôn mặt vào giữa khung hướng dẫn.');
  const enrollVideoRef = useRef(null);
  const enrollStreamRef = useRef(null);

  // Form Từ chối ca
  const [rejectingShiftId, setRejectingShiftId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Form Báo nghỉ đột xuất
  const [emergencyShiftId, setEmergencyShiftId] = useState(null);
  const [emergencyReason, setEmergencyReason] = useState('');

  // Form Điểm danh bằng camera thật + GPS thực tế
  const [selectedShiftForCheckIn, setSelectedShiftForCheckIn] = useState(null);
  const [attendanceType, setAttendanceType] = useState('CHECK_IN');
  const [checkInCameraOpen, setCheckInCameraOpen] = useState(false);
  const [checkInCoords, setCheckInCoords] = useState(null);
  const [checkInGpsNote, setCheckInGpsNote] = useState('Đang lấy tọa độ GPS thiết bị…');
  const [lastCheckInResult, setLastCheckInResult] = useState(null);
  const checkInVideoRef = useRef(null);
  const checkInStreamRef = useRef(null);

  // Form Báo cáo hoàn thành (Quy tắc tiến độ & nghiệm thu)
  const [scannedCount, setScannedCount] = useState(0);
  const [reportingShift, setReportingShift] = useState(null);
  const [viewingReportShift, setViewingReportShift] = useState(null);
  const [reportForm, setReportForm] = useState({
    noiDung: '',
    ketQua: '',
    ghiChuSuCo: '',
    soLuongSoatVe: '',
    tepDinhKem: ''
  });

  const showNotice = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  // Tải dữ liệu từ backend
  const loadData = async () => {
    setLoading(true);
    // 0. Đồng bộ thông tin hồ sơ người dùng
    const meRes = await fetchGraphQL(`
      query {
        me {
          id
          username
          fullname
          email
          phone
          role
          trangThai
          daDoiMatKhau
          daDangKyKhuonMat
          khuonMatDaDuyet
          faceApprovalStatus
          faceRejectionReason
          tenNguoiDuyetKhuonMat
          daKyHopDongKhung
          daXemHuongDanAnToan
          loaiHopDong
          viTri
        }
      }
    `, {}, token);
    if (meRes.data?.me) {
      setProfile(prev => ({ ...prev, ...meRes.data.me }));
    }

    // 1. Tải ca làm của tôi
    const shiftsRes = await fetchGraphQL(`
      query {
        getMyCaLam {
          id
          viTri
          viTriLabel
          gioVao
          gioRa
          khuVuc
          cong
          donGia
          trangThai
          trangThaiLabel
          assignmentStatus
          taskStatus
          hanTraLoi
          lyDoTuChoi
          lyDoTraLai
          gioTraLai
          baoCaoHoanThanh {
            noiDung
            ketQua
            ghiChuSuCo
            tepDinhKem
            gioNop
            soLuongSoatVe
          }
          xacNhanBaoCao {
            nguoiXacNhan {
              id
              fullname
              username
            }
            gioXacNhan
            danhGia
            nhanXet
          }
          suKien {
            id
            title
            location
          }
        }
      }
    `, {}, token);

    if (shiftsRes.data?.getMyCaLam) {
      setMyShifts(shiftsRes.data.getMyCaLam);
    }

    // 2. Tải bảng công của tôi
    const timesheetRes = await fetchGraphQL(`
      query {
        getMyBangCong {
          viTri
          viTriLabel
          soGioLam
          donGiaTheoGio
          thanhTien
          soCaHoanThanh
          ghiChu
        }
      }
    `, {}, token);

    if (timesheetRes.data?.getMyBangCong) {
      setMyTimesheets(timesheetRes.data.getMyBangCong);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [token]);

  // Nạp 3 mô hình nhận diện khuôn mặt dùng chung 1 lần duy nhất từ "/models"
  const initSharedFaceModels = async () => {
    setFaceModelError('');
    setFaceModelStatus('Đang tải mô hình…');
    try {
      await loadFaceModels((stage) => setFaceModelStatus(stage));
      setFaceModelsLoaded(true);
    } catch (err) {
      setFaceModelsLoaded(false);
      setFaceModelError(err?.message || 'Không thể tải mô hình nhận diện khuôn mặt từ "/models".');
    }
  };

  useEffect(() => {
    initSharedFaceModels();
    return () => {
      if (enrollStreamRef.current) {
        enrollStreamRef.current.getTracks().forEach(t => t.stop());
        enrollStreamRef.current = null;
      }
    };
  }, []);

  const stopEnrollCamera = () => {
    if (enrollStreamRef.current) {
      enrollStreamRef.current.getTracks().forEach(t => t.stop());
      enrollStreamRef.current = null;
    }
    if (enrollVideoRef.current) {
      enrollVideoRef.current.srcObject = null;
    }
    setEnrollCameraOpen(false);
  };

  // Tiến độ nhận việc (5 mục bắt buộc)
  const onboardingSteps = [
    { key: 'daDoiMatKhau', label: '1. Đổi mật khẩu lần đầu', done: !!profile.daDoiMatKhau },
    { key: 'daDangKyKhuonMat', label: '2. Đăng ký nhận diện Face ID', done: !!profile.daDangKyKhuonMat },
    { key: 'khuonMatDaDuyet', label: '3. Nhân sự phê duyệt khuôn mặt', done: !!profile.khuonMatDaDuyet },
    { key: 'daKyHopDongKhung', label: '4. Ký thỏa thuận & Hợp đồng khung', done: !!profile.daKyHopDongKhung },
    { key: 'daXemHuongDanAnToan', label: '5. Xem phổ biến an toàn hiện trường', done: !!profile.daXemHuongDanAnToan }
  ];

  const completedStepsCount = onboardingSteps.filter(s => s.done).length;
  const isReady = profile.trangThai === 'san_sang';

  // 1. Xử lý đổi mật khẩu
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      showNotice('Mật khẩu mới phải có ít nhất 6 ký tự!', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showNotice('Mật khẩu xác nhận không khớp!', 'error');
      return;
    }

    const res = await fetchGraphQL(`
      mutation($input: CapNhatHoSoNhanViecInput!) {
        capNhatHoSoNhanViec(input: $input) {
          id
          daDoiMatKhau
          trangThai
        }
      }
    `, { input: { doiMatKhau: newPassword } }, token);

    if (res.errors) {
      showNotice(res.errors[0].message, 'error');
    } else {
      setProfile(prev => ({ ...prev, daDoiMatKhau: true, trangThai: res.data.capNhatHoSoNhanViec.trangThai }));
      setNewPassword('');
      setConfirmPassword('');
      showNotice('Đổi mật khẩu thành công!');
    }
  };

  // 2. Xử lý đăng ký khuôn mặt bằng camera thật (chụp 4 khung hình, chỉ lưu vector 128 chiều)
  const handleOpenEnrollCamera = async () => {
    if (!biometricConsent && !profile.daDangKyKhuonMat) {
      showNotice('Vui lòng tích đồng ý điều khoản sử dụng dữ liệu sinh trắc học!', 'error');
      return;
    }
    if (!areFaceModelsLoaded()) {
      showNotice('Mô hình nhận diện đang tải, vui lòng chờ nạp xong trước khi bật camera!', 'error');
      return;
    }
    if (!window.isSecureContext) {
      showNotice('Camera yêu cầu kết nối bảo mật HTTPS hoặc môi trường phát triển an toàn của trình duyệt.', 'error');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showNotice('Trình duyệt không hỗ trợ truy cập camera (getUserMedia).', 'error');
      return;
    }
    try {
      setEnrollFrames([]);
      setEnrollFeedback('Khung 1/4: Hãy đưa mặt vào giữa khung hướng dẫn, đủ sáng và chỉ 01 người.');
      setEnrollCameraOpen(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      });
      enrollStreamRef.current = stream;
      setTimeout(() => {
        if (enrollVideoRef.current) {
          enrollVideoRef.current.srcObject = stream;
          enrollVideoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch (err) {
      setEnrollCameraOpen(false);
      showNotice('Không thể mở camera: Vui lòng cấp quyền truy cập Camera trên trình duyệt.', 'error');
    }
  };

  const handleCaptureEnrollFrame = async () => {
    if (!enrollVideoRef.current || isCapturingFace) return;
    setIsCapturingFace(true);
    try {
      const analysis = await analyzeSingleFaceFrame(enrollVideoRef.current, 0.5);
      if (!analysis.ok) {
        setEnrollFeedback(`${analysis.reason}`);
        showNotice(analysis.reason, 'error');
        setIsCapturingFace(false);
        return;
      }

      const nextFrames = [...enrollFrames, analysis.descriptor];
      setEnrollFrames(nextFrames);

      if (nextFrames.length < 4) {
        const stepTips = {
          1: '✓ Đã lưu khung 1/4. Khung 2/4: Giữ thẳng khuôn mặt ổn định…',
          2: '✓ Đã lưu khung 2/4. Khung 3/4: Hơi nghiêng nhẹ mặt sang trái…',
          3: '✓ Đã lưu khung 3/4. Khung 4/4: Hơi nghiêng nhẹ mặt sang phải…'
        };
        setEnrollFeedback(stepTips[nextFrames.length] || `✓ Đã chụp ${nextFrames.length}/4 khung hình.`);
        setIsCapturingFace(false);
        return;
      }

      // Đủ 4 khung hình -> tính trung bình cộng thành vector 128 chiều chuẩn (không lưu ảnh)
      setEnrollFeedback('Đang tổng hợp vector 128 chiều từ 4 khung hình và gửi chờ Nhân sự duyệt…');
      const avgDescriptor = new Array(128).fill(0);
      for (let i = 0; i < 128; i++) {
        let sum = 0;
        for (const f of nextFrames) sum += f[i];
        avgDescriptor[i] = Number((sum / nextFrames.length).toFixed(6));
      }

      const res = await fetchGraphQL(`
        mutation($input: CapNhatHoSoNhanViecInput!) {
          capNhatHoSoNhanViec(input: $input) {
            id
            daDangKyKhuonMat
            khuonMatDaDuyet
            faceApprovalStatus
            trangThai
          }
        }
      `, {
        input: {
          faceDescriptor: avgDescriptor,
          daDongYSuDung: true
        }
      }, token);

      if (res.errors) {
        showNotice(res.errors[0].message, 'error');
      } else {
        stopEnrollCamera();
        setProfile(prev => ({
          ...prev,
          daDangKyKhuonMat: true,
          khuonMatDaDuyet: false,
          faceApprovalStatus: 'PENDING',
          faceRejectionReason: '',
          trangThai: res.data.capNhatHoSoNhanViec.trangThai
        }));
        setFaceCaptureSuccess(true);
        showNotice('Đã trích xuất vector 128 chiều từ 4 khung hình (không lưu ảnh) và chuyển sang trạng thái Chờ Nhân sự duyệt (PENDING)!');
      }
    } catch (err) {
      showNotice(err?.message || 'Lỗi trích xuất khuôn mặt', 'error');
    } finally {
      setIsCapturingFace(false);
    }
  };

  // 3. Ký hợp đồng khung
  const handleSignContract = async () => {
    const res = await fetchGraphQL(`
      mutation($input: CapNhatHoSoNhanViecInput!) {
        capNhatHoSoNhanViec(input: $input) {
          id
          daKyHopDongKhung
          trangThai
        }
      }
    `, { input: { kyHopDongKhung: true } }, token);

    if (res.errors) {
      showNotice(res.errors[0].message, 'error');
    } else {
      setProfile(prev => ({ ...prev, daKyHopDongKhung: true, trangThai: res.data.capNhatHoSoNhanViec.trangThai }));
      showNotice('Đã ký xác nhận thỏa thuận & hợp đồng khung!');
    }
  };

  // 4. Xác nhận xem an toàn
  const handleConfirmSafety = async () => {
    const res = await fetchGraphQL(`
      mutation($input: CapNhatHoSoNhanViecInput!) {
        capNhatHoSoNhanViec(input: $input) {
          id
          daXemHuongDanAnToan
          trangThai
        }
      }
    `, { input: { xemHuongDanAnToan: true } }, token);

    if (res.errors) {
      showNotice(res.errors[0].message, 'error');
    } else {
      setProfile(prev => ({ ...prev, daXemHuongDanAnToan: true, trangThai: res.data.capNhatHoSoNhanViec.trangThai }));
      showNotice('Đã hoàn thành nội dung phổ biến an toàn hiện trường!');
    }
  };

  // 5. Phản hồi nhận / từ chối ca
  const handleResponseShift = async (shiftId, accept) => {
    const res = await fetchGraphQL(`
      mutation($caLamId: ID!, $dongY: Boolean!, $lyDoTuChoi: String) {
        traLoiCaLam(caLamId: $caLamId, dongY: $dongY, lyDoTuChoi: $lyDoTuChoi) {
          id
          trangThai
          trangThaiLabel
        }
      }
    `, {
      caLamId: shiftId,
      dongY: accept,
      lyDoTuChoi: accept ? undefined : (rejectReason || 'Bận việc gia đình')
    }, token);

    if (res.errors) {
      showNotice(res.errors[0].message, 'error');
    } else {
      showNotice(accept ? 'Đã nhận ca làm việc thành công!' : 'Đã từ chối ca làm việc.');
      setRejectingShiftId(null);
      setRejectReason('');
      loadData();
    }
  };

  // 6. Báo nghỉ đột xuất
  const handleEmergencyAbsence = async (shiftId) => {
    if (!emergencyReason.trim()) {
      showNotice('Bắt buộc phải nhập lý do báo nghỉ đột xuất!', 'error');
      return;
    }

    const res = await fetchGraphQL(`
      mutation($caLamId: ID!, $lyDo: String!) {
        baoNghiDotXuat(caLamId: $caLamId, lyDo: $lyDo) {
          id
          trangThai
          lyDoTuChoi
        }
      }
    `, {
      caLamId: shiftId,
      lyDo: emergencyReason.trim()
    }, token);

    if (res.errors) {
      showNotice(res.errors[0].message, 'error');
    } else {
      showNotice('Đã gửi thông báo báo nghỉ đột xuất tới Ban tổ chức và Quản lý!');
      setEmergencyShiftId(null);
      setEmergencyReason('');
      loadData();
    }
  };

  // 6.1. Bắt đầu làm việc (Chuyển taskStatus sang 'dang_lam')
  const handleStartTask = async (shiftId) => {
    setLoading(true);
    const res = await fetchGraphQL(`
      mutation($caLamId: ID!) {
        batDauLamViec(caLamId: $caLamId) {
          id
          taskStatus
          trangThai
          trangThaiLabel
        }
      }
    `, { caLamId: shiftId }, token);
    setLoading(false);

    if (res.errors) {
      showNotice(res.errors[0].message, 'error');
    } else {
      showNotice('Đã bắt đầu làm việc! Trạng thái chuyển sang Đang làm.');
      loadData();
    }
  };

  // 6.2. Nộp báo cáo hoàn thành nhiệm vụ (Chuyển sang 'cho_xac_nhan')
  const handleSubmitCompletionReport = async (e) => {
    e.preventDefault();
    if (!reportingShift) return;

    if (!reportForm.ketQua.trim()) {
      showNotice('Bắt buộc phải nhập kết quả công việc đạt được!', 'error');
      return;
    }

    setLoading(true);
    const res = await fetchGraphQL(`
      mutation($caLamId: ID!, $input: BaoCaoHoanThanhInput!) {
        nopBaoCaoHoanThanh(caLamId: $caLamId, input: $input) {
          id
          taskStatus
          trangThai
          baoCaoHoanThanh {
            noiDung
            ketQua
            gioNop
          }
        }
      }
    `, {
      caLamId: reportingShift.id,
      input: {
        noiDung: reportForm.noiDung.trim() || reportForm.ketQua.trim(),
        ketQua: reportForm.ketQua.trim(),
        ghiChuSuCo: reportForm.ghiChuSuCo.trim(),
        soLuongSoatVe: reportForm.soLuongSoatVe ? parseInt(reportForm.soLuongSoatVe, 10) : undefined,
        tepDinhKem: reportForm.tepDinhKem.trim() ? [reportForm.tepDinhKem.trim()] : []
      }
    }, token);
    setLoading(false);

    if (res.errors) {
      showNotice(res.errors[0].message, 'error');
    } else {
      showNotice('Đã nộp báo cáo hoàn thành! Trạng thái chuyển sang Chờ xác nhận.');
      setReportingShift(null);
      setReportForm({ noiDung: '', ketQua: '', ghiChuSuCo: '', soLuongSoatVe: '', tepDinhKem: '' });
      loadData();
    }
  };

  // 7. Điểm danh Face ID bằng camera thật + GPS thiết bị thực tế + kiểm tra độ giống thời gian thực (Bước 1 & Bước 2)
  const [liveSimilarityPreview, setLiveSimilarityPreview] = useState(null);
  const previewBusyRef = useRef(false);

  useEffect(() => {
    if (!checkInCameraOpen || !faceModelsLoaded) {
      setLiveSimilarityPreview(null);
      return;
    }
    let active = true;
    const timer = setInterval(async () => {
      if (!active || previewBusyRef.current || !checkInVideoRef.current || !areFaceModelsLoaded()) return;
      const vid = checkInVideoRef.current;
      if (vid.paused || vid.ended || vid.readyState < 2 || !vid.videoWidth) return;
      previewBusyRef.current = true;
      try {
        const analysis = await analyzeSingleFaceFrame(vid, 0.5);
        if (!analysis.ok || !Array.isArray(analysis.descriptor)) {
          if (active) setLiveSimilarityPreview(null);
          return;
        }
        const res = await fetchGraphQL(`
          query PreviewSimilarity($descriptor: [Float!]!) {
            previewFaceSimilarity(descriptor: $descriptor) {
              similarity
              distance
              minSimilarity
              formula
              passed
              hasRegisteredFace
            }
          }
        `, { descriptor: analysis.descriptor }, token);
        const data = res?.data?.previewFaceSimilarity;
        if (active && data) {
          const formula = data.formula || DEFAULT_FACE_SIMILARITY_FORMULA;
          const threshold = Number.isFinite(Number(data.minSimilarity))
            ? Number(data.minSimilarity)
            : DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT;
          const computedSim = data.hasRegisteredFace && Number.isFinite(Number(data.distance))
            ? similarityPercent(Number(data.distance), { formula })
            : 0;
          setLiveSimilarityPreview({
            similarity: computedSim,
            distance: data.distance,
            minSimilarity: threshold,
            formula,
            passed: Boolean(data.hasRegisteredFace && computedSim >= threshold)
          });
        }
      } catch (_) {
      } finally {
        previewBusyRef.current = false;
      }
    }, 850);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [checkInCameraOpen, faceModelsLoaded, token]);

  const stopCheckInCamera = () => {
    if (checkInStreamRef.current) {
      checkInStreamRef.current.getTracks().forEach(t => t.stop());
      checkInStreamRef.current = null;
    }
    if (checkInVideoRef.current) {
      checkInVideoRef.current.srcObject = null;
    }
    setCheckInCameraOpen(false);
    setLiveSimilarityPreview(null);
  };

  const handleSelectShiftForCheckIn = async (shift) => {
    setSelectedShiftForCheckIn(shift);
    setLastCheckInResult(null);

    if (navigator.geolocation) {
      setCheckInGpsNote('Đang lấy tọa độ GPS thiết bị…');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const c = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
          setCheckInCoords(c);
          setCheckInGpsNote(`Đã lấy tọa độ GPS (${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)})`);
        },
        () => {
          setCheckInCoords(null);
          setCheckInGpsNote('Không lấy được GPS — Hệ thống vẫn cho điểm danh và gắn cờ OUT_OF_RANGE.');
        },
        { timeout: 6000, enableHighAccuracy: true }
      );
    } else {
      setCheckInCoords(null);
      setCheckInGpsNote('Thiết bị không hỗ trợ GPS — Sẽ gắn cờ OUT_OF_RANGE khi điểm danh.');
    }

    if (!areFaceModelsLoaded()) {
      showNotice('Mô hình nhận diện chưa nạp xong, vui lòng chờ giây lát!', 'error');
      return;
    }

    try {
      stopCheckInCamera();
      setCheckInCameraOpen(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      });
      checkInStreamRef.current = stream;
      setTimeout(() => {
        if (checkInVideoRef.current) {
          checkInVideoRef.current.srcObject = stream;
          checkInVideoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch (_) {
      setCheckInCameraOpen(false);
      showNotice('Chưa thể mở camera: Vui lòng cấp quyền truy cập Camera trên trình duyệt.', 'error');
    }
  };

  const handleFaceCheckIn = async (shift) => {
    if (!areFaceModelsLoaded()) {
      showNotice('Mô hình nhận diện đang tải, chưa thể bật nhận diện!', 'error');
      return;
    }
    if (!profile.khuonMatDaDuyet && profile.faceApprovalStatus !== 'APPROVED') {
      showNotice('Hồ sơ khuôn mặt chưa được Nhân sự duyệt, không thể điểm danh!', 'error');
      return;
    }
    if (!checkInVideoRef.current || !checkInCameraOpen) {
      await handleSelectShiftForCheckIn(shift);
      return;
    }
    if (!liveSimilarityPreview?.passed) {
      showNotice('Chưa đủ độ chính xác, vui lòng thử lại', 'error');
      return;
    }

    setLoading(true);
    try {
      const analysis = await analyzeSingleFaceFrame(checkInVideoRef.current, 0.5);
      if (!analysis.ok) {
        showNotice(analysis.reason, 'error');
        setLoading(false);
        return;
      }

      const gpsStr = checkInCoords ? `${checkInCoords.latitude},${checkInCoords.longitude}` : null;
      const res = await fetchGraphQL(`
        mutation($input: DiemDanhFaceIDInput!) {
          diemDanhFaceID(input: $input) {
            id
            loai
            thoiGian
            khuonMatKhop
            khoangCachKhuonMat
            khoangCachGPS
            flags
            doTinCay
            viTriDiemDanh
          }
        }
      `, {
        input: {
          caLamId: shift.id,
          loai: attendanceType,
          faceDescriptor: analysis.descriptor,
          viTriDiemDanh: `${shift.suKien?.location || 'Hiện trường'} - ${shift.cong || 'Cổng chính'}`,
          viTriGPS: gpsStr
        }
      }, token);

      if (res.errors) {
        showNotice(res.errors[0].message.replace('FACE_MISMATCH:', '').trim(), 'error');
      } else {
        const rec = res.data.diemDanhFaceID;
        setLastCheckInResult(rec);
        stopCheckInCamera();
        const flagMsg = Array.isArray(rec.flags) && rec.flags.includes('OUT_OF_RANGE')
          ? ' (Đã ghi nhận kèm cờ OUT_OF_RANGE do lệch vị trí)'
          : '';
        showNotice(`Điểm danh ${attendanceType === 'CHECK_IN' ? 'VÀO CA' : 'RA CA'} thành công theo giờ máy chủ! Khoảng cách khuôn mặt: ${rec.khoangCachKhuonMat ?? '—'}${flagMsg}`);
        loadData();
      }
    } catch (err) {
      showNotice(err?.message || 'Lỗi điểm danh khuôn mặt', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="field-staff-shell" style={{ minHeight: '100vh', background: 'var(--bg-canvas, #0A0D14)', color: 'var(--text-main, #FFF)' }}>
      {/* HEADER DI ĐỘNG & BẢO ĐẬM DANH TÍNH */}
      <header className="field-staff-header" style={{
        background: 'var(--bg-card, #111520)',
        borderBottom: '1px solid var(--border-color, #222938)',
        padding: '16px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 42,
            height: 42,
            borderRadius: 10,
            background: '#2563EB',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            fontWeight: 600
          }}>
            <User size={22} />
          </div>
          <div>
            <div style={{ fontSize: '1.05rem', fontWeight: 600 }}>{profile.name || profile.username}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #8B949E)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>Nhân viên hiện trường</span>
              <span>•</span>
              <span style={{
                color: isReady ? '#10B981' : (profile.trangThai === 'bi_khoa' ? '#EF4444' : '#F59E0B'),
                fontWeight: 600
              }}>
                {isReady ? '● Sẵn sàng làm việc' : (profile.trangThai === 'bi_khoa' ? '● Đang bị khóa' : '○ Chờ nhận việc')}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button 
            onClick={loadData} 
            className="btn outline" 
            style={{ padding: '8px 14px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Làm mới</span>
          </button>
          <button 
            onClick={onLogout} 
            className="btn outline" 
            style={{ padding: '8px 14px', fontSize: '0.82rem', color: '#EF4444', borderColor: '#EF4444' }}
          >
            <LogOut size={14} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </header>

      {/* THÔNG BÁO TIẾNG VIỆT TOÀN CỤC */}
      {message.text && (
        <div style={{
          padding: '12px 24px',
          background: message.type === 'error' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
          borderBottom: `1px solid ${message.type === 'error' ? '#EF4444' : '#10B981'}`,
          color: message.type === 'error' ? '#EF4444' : '#10B981',
          fontSize: '0.88rem',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          {message.type === 'error' ? <AlertTriangle size={18} /> : <CheckCircle size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* THANH ĐIỀU HƯỚNG TABS (TIẾNG VIỆT THUẦN) */}
      <nav className="field-staff-nav" style={{
        display: 'flex',
        borderBottom: '1px solid var(--border-color, #222938)',
        background: 'var(--bg-card, #111520)',
        padding: '0 24px',
        overflowX: 'auto',
        WebkitOverflowScrolling: 'touch'
      }}>
        {[
          { id: 'onboarding', label: 'Hồ sơ nhận việc & Face ID', icon: UserCheck, badge: `${completedStepsCount}/5` },
          { id: 'shifts', label: 'Lịch ca của tôi', icon: Calendar, badge: myShifts.length || null },
          { id: 'scanner', label: 'Soát vé QR tại cổng', icon: QrCode, badge: scannedCount || null },
          { id: 'attendance', label: 'Điểm danh hiện trường', icon: ScanFace },
          { id: 'timesheet', label: 'Bảng công & Tiền công', icon: DollarSign }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '14px 18px',
                background: 'transparent',
                border: 'none',
                borderBottom: isActive ? '3px solid #5EA3E0' : '3px solid transparent',
                color: isActive ? '#5EA3E0' : 'var(--text-muted, #8B949E)',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.88rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span style={{
                  background: isActive ? 'rgba(2, 132, 199, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                  color: isActive ? '#5EA3E0' : 'inherit',
                  padding: '2px 8px',
                  borderRadius: 12,
                  fontSize: '0.72rem',
                  fontWeight: 600
                }}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* NỘI DUNG CHÍNH */}
      <main className="field-staff-main" style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
        
        {/* ═══ TAB 1: HỒ SƠ NHẬN VIỆC (5 MỤC BẮT BUỘC) ═══ */}
        {activeTab === 'onboarding' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* TIẾN ĐỘ 5 MỤC */}
            <div className="placard" style={{ padding: 20, background: 'var(--bg-card, #111520)', borderRadius: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>Tiến độ tiếp nhận nhân viên</h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Hoàn thành đủ 5 mục để hệ thống tự động đưa bạn vào danh sách "Sẵn sàng" phân công ca làm.
                  </p>
                </div>
                <div style={{
                  padding: '6px 14px',
                  borderRadius: 20,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  background: isReady ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                  color: isReady ? '#10B981' : '#F59E0B'
                }}>
                  {completedStepsCount}/5 mục hoàn tất
                </div>
              </div>

              {/* Progress bar */}
              <div style={{ height: 8, background: 'rgba(255, 255, 255, 0.08)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${(completedStepsCount / 5) * 100}%`,
                  background: isReady ? '#059669' : '#F59E0B',
                  transition: 'width 0.4s ease'
                }} />
              </div>
            </div>

            {/* DANH SÁCH 5 MỤC FORM NHẬN VIỆC */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
              {/* Mục 1: Đổi mật khẩu lần đầu */}
              <div className="placard" style={{ padding: 18, background: 'var(--bg-card, #111520)', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                    <Key size={18} color="var(--daylight)" />
                    <span>1. Đổi mật khẩu lần đầu</span>
                  </div>
                  {profile.daDoiMatKhau ? (
                    <span style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                      <Check size={16} /> Đã đổi
                    </span>
                  ) : (
                    <span style={{ color: '#F59E0B', fontSize: '0.82rem', fontWeight: 600 }}>Chưa đổi</span>
                  )}
                </div>

                {!profile.daDoiMatKhau ? (
                  <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <input 
                      type="password"
                      placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(0,0,0,0.3)', border: '1px solid #333', color: '#FFF' }}
                    />
                    <input 
                      type="password"
                      placeholder="Nhập lại mật khẩu mới"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(0,0,0,0.3)', border: '1px solid #333', color: '#FFF' }}
                    />
                    <button type="submit" className="btn" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
                      Cập nhật mật khẩu mới
                    </button>
                  </form>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Mật khẩu đã được cập nhật an toàn. Bạn có thể đăng nhập bằng mật khẩu mới này.
                  </p>
                )}
              </div>

              {/* Mục 2 & 3: Đăng ký khuôn mặt & Duyệt */}
              <div className="placard" style={{ padding: 18, background: 'var(--bg-card, #111520)', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                    <ScanFace size={18} color="var(--daylight)" />
                    <span>2 &amp; 3. Đăng ký &amp; Duyệt Face ID</span>
                  </div>
                  {profile.khuonMatDaDuyet || profile.faceApprovalStatus === 'APPROVED' ? (
                    <span style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                      <Check size={16} /> Đã duyệt
                    </span>
                  ) : profile.faceApprovalStatus === 'REJECTED' ? (
                    <span style={{ color: '#EF4444', fontSize: '0.82rem', fontWeight: 600 }}>Bị từ chối</span>
                  ) : profile.daDangKyKhuonMat ? (
                    <span style={{ color: '#3B82F6', fontSize: '0.82rem', fontWeight: 600 }}>Chờ Nhân sự duyệt (PENDING)</span>
                  ) : (
                    <span style={{ color: '#F59E0B', fontSize: '0.82rem', fontWeight: 600 }}>Chưa đăng ký</span>
                  )}
                </div>

                {faceModelError && (
                  <div style={{ padding: 10, marginBottom: 10, borderRadius: 8, background: 'rgba(239,68,68,0.12)', border: '1px solid #EF4444', fontSize: '0.78rem', color: '#FCA5A5' }}>
                    <div>{faceModelError}</div>
                    <button
                      type="button"
                      onClick={() => { resetFaceModelsCache(); initSharedFaceModels(); }}
                      className="btn outline"
                      style={{ marginTop: 6, padding: '4px 10px', fontSize: '0.75rem' }}
                    >
                      Thử tải lại mô hình
                    </button>
                  </div>
                )}

                {profile.faceApprovalStatus === 'REJECTED' && profile.faceRejectionReason && (
                  <div style={{ padding: 10, marginBottom: 10, borderRadius: 8, background: 'rgba(239,68,68,0.12)', border: '1px solid #EF4444', fontSize: '0.78rem', color: '#FCA5A5' }}>
                    <strong>Lý do Nhân sự từ chối:</strong> {profile.faceRejectionReason}
                  </div>
                )}

                {(!profile.daDangKyKhuonMat || profile.faceApprovalStatus === 'REJECTED') ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {!profile.daDangKyKhuonMat && (
                      <div style={{
                        padding: 10,
                        background: 'rgba(2, 132, 199, 0.05)',
                        border: '1px dashed rgba(2, 132, 199, 0.3)',
                        borderRadius: 8,
                        fontSize: '0.78rem',
                        color: 'var(--text-muted)'
                      }}>
                        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer' }}>
                          <input 
                            type="checkbox"
                            checked={biometricConsent}
                            onChange={e => setBiometricConsent(e.target.checked)}
                            style={{ marginTop: 2 }}
                          />
                          <span>
                            Tôi đồng ý cho hệ thống trích xuất và lưu trữ <strong>vector đặc trưng khuôn mặt (128 chiều)</strong> để phục vụ điểm danh hiện trường. Hệ thống tuyệt đối không lưu ảnh gốc.
                          </span>
                        </label>
                      </div>
                    )}

                    {enrollCameraOpen ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ position: 'relative', width: '100%', height: 220, background: '#000', borderRadius: 10, overflow: 'hidden', border: '2px solid #5EA3E0' }}>
                          <video
                            ref={enrollVideoRef}
                            autoPlay
                            playsInline
                            muted
                            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                          />
                          {/* Khung hướng dẫn đặt khuôn mặt */}
                          <div style={{
                            position: 'absolute',
                            top: '14%',
                            left: '24%',
                            width: '52%',
                            height: '72%',
                            border: '2px dashed #38BDF8',
                            borderRadius: 14,
                            pointerEvents: 'none',
                            display: 'flex',
                            alignItems: 'flex-start',
                            justifyContent: 'center'
                          }}>
                            <span style={{ marginTop: -18, fontSize: '0.68rem', background: 'rgba(15,23,42,0.85)', color: '#E2E8F0', padding: '1px 6px', borderRadius: 4 }}>
                              Khung hướng dẫn ({enrollFrames.length}/4 khung)
                            </span>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#E2E8F0', fontWeight: 600 }}>
                          {enrollFeedback}
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            onClick={handleCaptureEnrollFrame}
                            disabled={isCapturingFace || !faceModelsLoaded}
                            className="btn"
                            style={{ flex: 1, padding: '8px 12px', fontSize: '0.82rem', fontWeight: 600 }}
                          >
                            {isCapturingFace ? 'Đang kiểm tra mặt…' : `Chụp khung ${enrollFrames.length + 1}/4`}
                          </button>
                          <button
                            type="button"
                            onClick={stopEnrollCamera}
                            className="btn outline"
                            style={{ padding: '8px 12px', fontSize: '0.82rem' }}
                          >
                            Đóng
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button 
                        type="button"
                        onClick={handleOpenEnrollCamera}
                        disabled={!faceModelsLoaded || isCapturingFace}
                        className="btn"
                        style={{ padding: '8px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                      >
                        <Camera size={16} />
                        <span>{!faceModelsLoaded ? faceModelStatus : (profile.faceApprovalStatus === 'REJECTED' ? 'Đăng ký lại khuôn mặt (4 khung)' : 'Bật camera đăng ký khuôn mặt (4 khung)')}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {profile.khuonMatDaDuyet || profile.faceApprovalStatus === 'APPROVED'
                      ? `Đã được duyệt bởi Nhân sự (${profile.tenNguoiDuyetKhuonMat || 'Phòng Nhân sự'}). Sẵn sàng điểm danh!`
                      : 'Đã gửi vector 128 chiều (không lưu ảnh). Hồ sơ đang ở trạng thái Chờ Nhân sự phê duyệt (PENDING).'}
                  </p>
                )}
              </div>

              {/* Mục 4: Ký hợp đồng khung */}
              <div className="placard" style={{ padding: 18, background: 'var(--bg-card, #111520)', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                    <FileText size={18} color="var(--daylight)" />
                    <span>4. Thỏa thuận & Hợp đồng khung</span>
                  </div>
                  {profile.daKyHopDongKhung ? (
                    <span style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                      <Check size={16} /> Đã ký
                    </span>
                  ) : (
                    <span style={{ color: '#F59E0B', fontSize: '0.82rem', fontWeight: 600 }}>Chưa ký</span>
                  )}
                </div>

                {!profile.daKyHopDongKhung ? (
                  <div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                      Cam kết tuân thủ quy tắc ứng xử, thời gian làm việc và bảo mật thông tin sự kiện.
                    </p>
                    <button 
                      onClick={handleSignContract}
                      className="btn"
                      style={{ width: '100%', padding: '8px 14px', fontSize: '0.85rem' }}
                    >
                      Ký xác nhận điện tử
                    </button>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Đã ký kết hợp đồng khung điện tử với Công ty Cổ phần Lumina EMS.
                  </p>
                )}
              </div>

              {/* Mục 5: Xem hướng dẫn an toàn */}
              <div className="placard" style={{ padding: 18, background: 'var(--bg-card, #111520)', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                    <ShieldCheck size={18} color="var(--daylight)" />
                    <span>5. Hướng dẫn an toàn hiện trường</span>
                  </div>
                  {profile.daXemHuongDanAnToan ? (
                    <span style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                      <Check size={16} /> Đã hoàn thành
                    </span>
                  ) : (
                    <span style={{ color: '#F59E0B', fontSize: '0.82rem', fontWeight: 600 }}>Chưa xem</span>
                  )}
                </div>

                {!profile.daXemHuongDanAnToan ? (
                  <div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                      Quy chuẩn PCCC, mũ bảo hộ, di chuyển cánh gà và quy trình sơ tán khẩn cấp.
                    </p>
                    <button 
                      onClick={handleConfirmSafety}
                      className="btn"
                      style={{ width: '100%', padding: '8px 14px', fontSize: '0.85rem' }}
                    >
                      Tôi đã xem và cam kết thực hiện
                    </button>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Đã xem và cam kết tuân thủ 100% quy chuẩn an toàn lao động hiện trường.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ═══ TAB 2: LỊCH CA CỦA TÔI (NHẬN / TỪ CHỐI / BÁO NGHỈ) ═══ */}
        {activeTab === 'shifts' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>Lịch ca làm việc được phân công</h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {myShifts.length > 0 ? `Tổng cộng ${myShifts.length} ca làm` : 'Chưa đủ dữ liệu'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, background: 'rgba(255,255,255,0.06)', padding: 4, borderRadius: 8, border: '1px solid var(--border-color)' }}>
                <button
                  type="button"
                  onClick={() => setShiftViewMode('WEEKLY_MATRIX')}
                  className={`btn btn-sm ${shiftViewMode === 'WEEKLY_MATRIX' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ fontSize: '0.82rem', fontWeight: 600 }}
                >Ma Trận Tuần (Lịch làm việc)
                </button>
                <button
                  type="button"
                  onClick={() => setShiftViewMode('LIST')}
                  className={`btn btn-sm ${shiftViewMode === 'LIST' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ fontSize: '0.82rem', fontWeight: 600 }}
                >Danh Sách Thẻ Nhận Ca ({myShifts.length})
                </button>
              </div>
            </div>

            {shiftViewMode === 'WEEKLY_MATRIX' ? (
              <StaffWeeklyScheduleView currentUser={profile} shifts={myShifts} />
            ) : (
              myShifts.length === 0 ? (
                <div className="placard" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                  Chưa đủ dữ liệu ca làm việc. Khi Nhân viên tổ chức phân công, ca làm sẽ xuất hiện tại đây.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 14 }}>
                  {myShifts.map(shift => {
                    const isInvited = shift.trangThai === 'da_moi' || shift.trangThai === 'cho_phan_hoi' || shift.assignmentStatus === 'cho_phan_hoi';
                    const isAccepted = shift.trangThai === 'da_nhan' || shift.assignmentStatus === 'da_nhan' || shift.trangThai === 'dang_lam' || shift.trangThai === 'cho_xac_nhan' || shift.trangThai === 'hoan_thanh';
                    const isCompleted = shift.trangThai === 'hoan_thanh' || shift.taskStatus === 'hoan_thanh';
                    const isRejected = shift.trangThai === 'tu_choi' || shift.assignmentStatus === 'tu_choi';
                    const taskStatus = shift.taskStatus || (isCompleted ? 'hoan_thanh' : shift.trangThai === 'dang_lam' ? 'dang_lam' : 'chua_bat_dau');

                    return (
                    <div 
                      key={shift.id} 
                      className="placard"
                      style={{
                        padding: 18,
                        background: 'var(--bg-card, #111520)',
                        borderRadius: 12,
                        borderLeft: `4px solid ${
                          isCompleted ? '#10B981' : (taskStatus === 'can_lam_lai' ? '#EF4444' : (taskStatus === 'dang_lam' ? '#F59E0B' : (isAccepted ? '#3B82F6' : (isInvited ? '#5EA3E0' : '#6B7280'))))
                        }`
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                        <div>
                          <div style={{ fontSize: '1rem', fontWeight: 600 }}>
                            {shift.suKien?.title || 'Sự kiện chưa xác định'}
                          </div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--daylight)', fontWeight: 600, marginTop: 4 }}>
                            {shift.viTriLabel || shift.viTri} {shift.cong ? `• Cổng ${shift.cong}` : ''} {shift.khuVuc ? `• Khu vực ${shift.khuVuc}` : ''}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                            Địa điểm: {shift.suKien?.location || 'Chưa đủ dữ liệu'}
                          </div>
                          {shift.hanTraLoi && isInvited && (
                            <div style={{ fontSize: '0.78rem', color: '#F59E0B', fontWeight: 600, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Clock size={13} /> Hạn phản hồi: {shift.hanTraLoi}
                            </div>
                          )}
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                            <span style={{
                              padding: '4px 10px',
                              borderRadius: 12,
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              background: isAccepted ? 'rgba(16, 185, 129, 0.15)' : (isInvited ? 'rgba(2, 132, 199, 0.15)' : 'rgba(239, 68, 68, 0.15)'),
                              color: isAccepted ? '#10B981' : (isInvited ? '#5EA3E0' : '#EF4444')
                            }}>
                              {shift.trangThaiLabel || shift.trangThai}
                            </span>

                            {isAccepted && (
                              <span style={{
                                padding: '4px 10px',
                                borderRadius: 12,
                                fontSize: '0.78rem',
                                fontWeight: 600,
                                background: taskStatus === 'hoan_thanh' ? 'rgba(16, 185, 129, 0.2)' :
                                            taskStatus === 'dang_lam' ? 'rgba(245, 158, 11, 0.2)' :
                                            taskStatus === 'cho_xac_nhan' ? 'rgba(2, 132, 199, 0.2)' :
                                            taskStatus === 'can_lam_lai' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(100, 116, 139, 0.2)',
                                color: taskStatus === 'hoan_thanh' ? '#10B981' :
                                       taskStatus === 'dang_lam' ? '#F59E0B' :
                                       taskStatus === 'cho_xac_nhan' ? '#38BDF8' :
                                       taskStatus === 'can_lam_lai' ? '#EF4444' : '#94A3B8'
                              }}>
                                {taskStatus === 'hoan_thanh' ? '✔ Đã hoàn thành' :
                                 taskStatus === 'dang_lam' ? 'Đang làm' :
                                 taskStatus === 'cho_xac_nhan' ? 'Chờ xác nhận' :
                                 taskStatus === 'can_lam_lai' ? 'Cần làm lại' : 'Chưa bắt đầu'}
                              </span>
                            )}
                          </div>

                          <div style={{ fontSize: '0.92rem', fontWeight: 600, marginTop: 6, color: '#F59E0B' }}>
                            {shift.donGia ? `${shift.donGia.toLocaleString('vi-VN')} đ` : 'Theo thỏa thuận'}
                          </div>
                        </div>
                      </div>

                      {/* THÔNG BÁO BỊ TRẢ LẠI BÁO CÁO */}
                      {taskStatus === 'can_lam_lai' && (
                        <div style={{ marginTop: 12, padding: 10, background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 8, fontSize: '0.82rem', color: '#FCA5A5' }}>
                          <strong>Ban tổ chức yêu cầu làm lại:</strong> "{shift.lyDoTraLai || 'Vui lòng bổ sung kết quả và hình ảnh hiện trường.'}"
                        </div>
                      )}

                      {/* THÔNG BÁO CHỜ XÁC NHẬN */}
                      {taskStatus === 'cho_xac_nhan' && (
                        <div style={{ marginTop: 12, padding: 10, background: 'rgba(2, 132, 199, 0.1)', border: '1px solid rgba(2, 132, 199, 0.3)', borderRadius: 8, fontSize: '0.82rem', color: '#7DD3FC' }}>
                          <strong>Đã nộp báo cáo lúc {shift.baoCaoHoanThanh?.gioNop || 'vừa xong'}.</strong> Đang chờ Ban tổ chức / Quản lý nghiệm thu và xác nhận.
                        </div>
                      )}

                      {/* THÔNG BÁO ĐÃ NGHIỆM THU HOÀN THÀNH */}
                      {taskStatus === 'hoan_thanh' && shift.xacNhanBaoCao && (
                        <div style={{ marginTop: 12, padding: 10, background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 8, fontSize: '0.82rem', color: '#86EFAC' }}>
                          <strong>✔ Nghiệm thu bởi:</strong> {shift.xacNhanBaoCao.nguoiXacNhan?.fullname || 'Ban Tổ Chức'} ({shift.xacNhanBaoCao.gioXacNhan || 'Gần đây'})
                          {shift.xacNhanBaoCao.danhGia && <span> • Đánh giá: <strong>{shift.xacNhanBaoCao.danhGia} </strong></span>}
                          {shift.xacNhanBaoCao.nhanXet && <span> • <em>"{shift.xacNhanBaoCao.nhanXet}"</em></span>}
                        </div>
                      )}

                      <div style={{
                        marginTop: 14,
                        paddingTop: 12,
                        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10
                      }}>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Clock size={15} />
                          <span>
                            {new Date(shift.gioVao).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(shift.gioRa).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                            {' '} ({new Date(shift.gioVao).toLocaleDateString('vi-VN')})
                          </span>
                        </div>

                        {/* CÁC THAO TÁC CỦA NHÂN VIÊN */}
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {isInvited && (
                            <>
                              <button 
                                onClick={() => handleResponseShift(shift.id, true)}
                                className="btn" 
                                style={{ padding: '6px 14px', fontSize: '0.82rem', background: '#10B981', borderColor: '#10B981' }}
                              >
                                Nhận ca này
                              </button>
                              <button 
                                onClick={() => setRejectingShiftId(shift.id)}
                                className="btn outline" 
                                style={{ padding: '6px 14px', fontSize: '0.82rem', color: '#EF4444', borderColor: '#EF4444' }}
                              >
                                Từ chối
                              </button>
                            </>
                          )}

                          {isAccepted && (
                            <>
                              {/* 1. BẮT ĐẦU LÀM VIỆC (NẾU CHƯA BẮT ĐẦU) */}
                              {taskStatus === 'chua_bat_dau' && (
                                <button
                                  onClick={() => handleStartTask(shift.id)}
                                  className="btn"
                                  style={{ padding: '6px 14px', fontSize: '0.82rem', background: '#0284C7', borderColor: '#0284C7', color: '#fff', fontWeight: 600 }}
                                >
                                  ▶ Bắt đầu làm việc
                                </button>
                              )}

                              {/* 2. NỘP BÁO CÁO HOÀN THÀNH (NẾU ĐANG LÀM HOẶC CẦN LÀM LẠI) */}
                              {(taskStatus === 'dang_lam' || taskStatus === 'can_lam_lai') && (
                                <button
                                  onClick={() => {
                                    setReportingShift(shift);
                                    setReportForm({
                                      noiDung: shift.baoCaoHoanThanh?.noiDung || '',
                                      ketQua: shift.baoCaoHoanThanh?.ketQua || '',
                                      ghiChuSuCo: shift.baoCaoHoanThanh?.ghiChuSuCo || '',
                                      soLuongSoatVe: shift.baoCaoHoanThanh?.soLuongSoatVe ? String(shift.baoCaoHoanThanh.soLuongSoatVe) : (scannedCount > 0 ? String(scannedCount) : ''),
                                      tepDinhKem: shift.baoCaoHoanThanh?.tepDinhKem?.[0] || ''
                                    });
                                  }}
                                  className="btn"
                                  style={{ padding: '6px 14px', fontSize: '0.82rem', background: '#10B981', borderColor: '#10B981', color: '#000', fontWeight: 600 }}
                                >
                                  {taskStatus === 'can_lam_lai' ? '✏ Nộp lại báo cáo' : 'Nộp báo cáo hoàn thành'}
                                </button>
                              )}

                              {/* 3. XEM BÁO CÁO ĐÃ NỘP */}
                              {shift.baoCaoHoanThanh && (
                                <button
                                  onClick={() => setViewingReportShift(shift)}
                                  className="btn outline"
                                  style={{ padding: '6px 14px', fontSize: '0.82rem', color: 'var(--daylight)', bordercolor: 'var(--daylight)' }}
                                >Xem báo cáo
                                </button>
                              )}

                              <button 
                                onClick={() => setEmergencyShiftId(shift.id)}
                                className="btn outline" 
                                style={{ padding: '6px 14px', fontSize: '0.82rem', color: '#F59E0B', borderColor: '#F59E0B' }}
                              >
                                Báo nghỉ đột xuất
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* MODAL TỪ CHỐI CA */}
                      {rejectingShiftId === shift.id && (
                        <div style={{ marginTop: 12, padding: 12, background: 'rgba(239, 68, 68, 0.08)', borderRadius: 8 }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#EF4444', marginBottom: 6 }}>
                            Lý do từ chối ca (Gửi cho Nhân viên tổ chức):
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <input 
                              type="text"
                              placeholder="Nhập lý do bận, trùng lịch học..."
                              value={rejectReason}
                              onChange={e => setRejectReason(e.target.value)}
                              style={{ flex: 1, padding: '6px 10px', borderRadius: 6, background: '#000', border: '1px solid #444', color: '#FFF', fontSize: '0.82rem' }}
                            />
                            <button 
                              onClick={() => handleResponseShift(shift.id, false)}
                              className="btn" 
                              style={{ padding: '6px 12px', fontSize: '0.82rem', background: '#EF4444' }}
                            >
                              Xác nhận từ chối
                            </button>
                            <button 
                              onClick={() => setRejectingShiftId(null)}
                              className="btn outline" 
                              style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      )}

                      {/* MODAL BÁO NGHỈ ĐỘT XUẤT */}
                      {emergencyShiftId === shift.id && (
                        <div style={{ marginTop: 12, padding: 12, background: 'rgba(245, 158, 11, 0.08)', borderRadius: 8 }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#F59E0B', marginBottom: 6 }}>
                            Báo nghỉ đột xuất (Thông báo ngay cho BTC; nếu an ninh/soát vé thì báo Quản lý):
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <input 
                              type="text"
                              placeholder="Bắt buộc ghi rõ lý do sự cố khẩn cấp..."
                              value={emergencyReason}
                              onChange={e => setEmergencyReason(e.target.value)}
                              style={{ flex: 1, padding: '6px 10px', borderRadius: 6, background: '#000', border: '1px solid #444', color: '#FFF', fontSize: '0.82rem' }}
                            />
                            <button 
                              onClick={() => handleEmergencyAbsence(shift.id)}
                              className="btn" 
                              style={{ padding: '6px 12px', fontSize: '0.82rem', background: '#F59E0B', color: '#000' }}
                            >
                              Gửi báo nghỉ
                            </button>
                            <button 
                              onClick={() => setEmergencyShiftId(null)}
                              className="btn outline" 
                              style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* ═══ TAB QUÉT MÃ QR SOÁT VÉ TẠI CỔNG ═══ */}
        {activeTab === 'scanner' && (
          <TicketScannerHub
            currentUser={profile}
            onCheckinComplete={(res) => {
              if (res?.success) setScannedCount(prev => prev + 1);
            }}
          />
        )}

        {/* ═══ TAB 3: ĐIỂM DANH FACE ID HIỆN TRƯỜNG ═══ */}
        {activeTab === 'attendance' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="placard" style={{ padding: 20, background: 'var(--bg-card, #111520)', borderRadius: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>Điểm danh Face ID trực tuyến</h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Quy tắc: Chỉ điểm danh được trong khung giờ ca và đúng địa điểm sự kiện. Nhận diện khuôn mặt khớp với vector đăng ký ban đầu.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
              {/* Chọn ca làm việc để điểm danh */}
              <div className="placard" style={{ padding: 18, background: 'var(--bg-card, #111520)', borderRadius: 12 }}>
                <h4 style={{ margin: '0 0 12px', fontSize: '0.92rem', fontWeight: 600 }}>Chọn ca làm cần điểm danh</h4>
                {myShifts.filter(s => s.trangThai === 'da_nhan' || s.trangThai === 'hoan_thanh').length === 0 ? (
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: 14, textAlign: 'center' }}>
                    Chưa có ca làm nào ở trạng thái "Đã nhận". Vui lòng nhận ca trước khi điểm danh.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {myShifts.filter(s => ['da_nhan', 'chua_bat_dau', 'dang_lam', 'cho_xac_nhan', 'hoan_thanh'].includes(s.trangThai)).map(shift => {
                      const isSelected = selectedShiftForCheckIn?.id === shift.id;
                      return (
                        <div 
                          key={shift.id}
                          onClick={() => handleSelectShiftForCheckIn(shift)}
                          style={{
                            padding: 12,
                            borderRadius: 8,
                            background: isSelected ? 'rgba(2, 132, 199, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                            border: `1px solid ${isSelected ? '#5EA3E0' : 'rgba(255, 255, 255, 0.1)'}`,
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{shift.suKien?.title}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--daylight)', marginTop: 2 }}>
                            {shift.viTriLabel} • {new Date(shift.gioVao).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(shift.gioRa).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bảng quét Face ID */}
              <div className="placard" style={{ padding: 18, background: 'var(--bg-card, #111520)', borderRadius: 12 }}>
                <h4 style={{ margin: '0 0 12px', fontSize: '0.92rem', fontWeight: 600 }}>Xác thực khuôn mặt 1:1 &amp; GPS</h4>
                
                {selectedShiftForCheckIn ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button 
                        type="button"
                        onClick={() => setAttendanceType('CHECK_IN')}
                        className={`btn ${attendanceType === 'CHECK_IN' ? '' : 'outline'}`}
                        style={{ flex: 1, padding: '8px 12px', fontSize: '0.85rem' }}
                      >
                        VÀO CA (Check-in)
                      </button>
                      <button 
                        type="button"
                        onClick={() => setAttendanceType('CHECK_OUT')}
                        className={`btn ${attendanceType === 'CHECK_OUT' ? '' : 'outline'}`}
                        style={{ flex: 1, padding: '8px 12px', fontSize: '0.85rem' }}
                      >
                        RA CA (Check-out)
                      </button>
                    </div>

                    <div style={{
                      height: 220,
                      background: '#000',
                      borderRadius: 10,
                      border: '2px solid #5EA3E0',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      position: 'relative',
                      overflow: 'hidden'
                    }}>
                      {!faceModelsLoaded ? (
                        <span style={{ fontSize: '0.82rem', color: '#38BDF8', fontWeight: 600 }}>{faceModelStatus}</span>
                      ) : checkInCameraOpen ? (
                        <>
                          <video
                            ref={checkInVideoRef}
                            autoPlay
                            playsInline
                            muted
                            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                          />
                          <div style={{
                            position: 'absolute', top: '14%', left: '24%', width: '52%', height: '72%',
                            border: '2px dashed #38BDF8', borderRadius: 14, pointerEvents: 'none'
                          }} />
                        </>
                      ) : (
                        <>
                          <Camera size={36} color="var(--daylight)" />
                          <span style={{ fontSize: '0.82rem', color: '#8B949E' }}>Bấm xác nhận để bật camera điểm danh</span>
                        </>
                      )}
                    </div>

                    <div style={{ fontSize: '0.76rem', color: '#059669', fontWeight: 600 }}>{checkInGpsNote}
                    </div>

                    {checkInCameraOpen && (
                      <div style={{
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: liveSimilarityPreview
                          ? (liveSimilarityPreview.passed ? 'rgba(5, 150, 105, 0.10)' : 'rgba(220, 38, 38, 0.10)')
                          : 'var(--ground)',
                        border: `1px solid ${liveSimilarityPreview ? (liveSimilarityPreview.passed ? '#059669' : '#DC2626') : 'var(--border-default)'}`,
                        fontSize: '0.78rem'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginBottom: 4 }}>
                          <span style={{ color: 'var(--text-headline)' }}>Độ giống khuôn mặt</span>
                          <span style={{ color: liveSimilarityPreview?.passed ? '#059669' : '#DC2626' }}>
                            {liveSimilarityPreview ? `${liveSimilarityPreview.similarity}%` : '—'} (ngưỡng ≥ {liveSimilarityPreview?.minSimilarity ?? DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT}%)
                          </span>
                        </div>
                        <div style={{ color: liveSimilarityPreview?.passed ? '#059669' : '#DC2626', fontWeight: 600 }}>
                          {liveSimilarityPreview?.passed
                            ? 'Đạt ngưỡng — Nút "Xác nhận điểm danh" đã mở.'
                            : 'Chưa đủ độ chính xác, vui lòng thử lại'}
                        </div>
                      </div>
                    )}

                    {lastCheckInResult && (
                      <div style={{ padding: 10, borderRadius: 8, background: 'rgba(5,150,105,0.10)', border: '1px solid #059669', fontSize: '0.78rem' }}>
                        <div>Giờ máy chủ: <strong style={{ fontWeight: 600 }}>{new Date(lastCheckInResult.thoiGian).toLocaleString('vi-VN')}</strong></div>
                        <div>• Độ giống: <strong style={{ fontWeight: 600 }}>{lastCheckInResult.doTinCay ?? '—'}%</strong> • Khoảng cách Euclid: <strong style={{ fontWeight: 600 }}>{lastCheckInResult.khoangCachKhuonMat ?? '—'}</strong> • GPS: <strong style={{ fontWeight: 600 }}>{lastCheckInResult.khoangCachGPS != null ? `${lastCheckInResult.khoangCachGPS} m` : 'Không có GPS'}</strong></div>
                        {Array.isArray(lastCheckInResult.flags) && lastCheckInResult.flags.length > 0 && (
                          <div style={{ color: '#D97706', fontWeight: 600 }}>• Cờ kiểm toán: {lastCheckInResult.flags.join(', ')}</div>
                        )}
                      </div>
                    )}

                    <button 
                      type="button"
                      onClick={() => handleFaceCheckIn(selectedShiftForCheckIn)}
                      disabled={loading || !faceModelsLoaded || (checkInCameraOpen && !liveSimilarityPreview?.passed)}
                      className="btn"
                      style={{
                        width: '100%',
                        padding: '10px 16px',
                        fontWeight: 600,
                        fontSize: '0.9rem',
                        background: (checkInCameraOpen && !liveSimilarityPreview?.passed) ? 'var(--raised)' : '#059669',
                        color: (checkInCameraOpen && !liveSimilarityPreview?.passed) ? 'var(--text-muted)' : '#FFFFFF',
                        cursor: (checkInCameraOpen && !liveSimilarityPreview?.passed) ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {!faceModelsLoaded
                        ? faceModelStatus
                        : !checkInCameraOpen
                          ? 'Mở camera điểm danh'
                          : loading
                            ? 'Đang so khớp vector 1:1 trên máy chủ…'
                            : 'Xác nhận điểm danh'}
                    </button>
                  </div>
                ) : (
                  <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                    Vui lòng chọn một ca làm ở danh sách bên trái để mở camera điểm danh.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ═══ TAB 4: BẢNG CÔNG & TIỀN CÔNG CỦA TÔI ═══ */}
        {activeTab === 'timesheet' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>Bảng công & Quyết toán tiền công cá nhân</h3>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Sổ chỉ thêm, không sửa • Dữ liệu đối soát minh bạch
              </span>
            </div>

            {myTimesheets.length === 0 ? (
              <div className="placard" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                Chưa đủ dữ liệu bảng công. Bảng công sẽ được cập nhật sau khi Nhân sự và Nhân viên tổ chức hoàn tất đối soát sau sự kiện.
              </div>
            ) : (
              <div className="placard" style={{ padding: 20, background: 'var(--bg-card, #111520)', borderRadius: 12 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '10px 8px' }}>Vị trí làm việc</th>
                      <th style={{ padding: '10px 8px' }}>Số ca hoàn thành</th>
                      <th style={{ padding: '10px 8px' }}>Số giờ công</th>
                      <th style={{ padding: '10px 8px' }}>Đơn giá / giờ</th>
                      <th style={{ padding: '10px 8px', textAlign: 'right' }}>Thành tiền thực nhận</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myTimesheets.map((item, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '12px 8px', fontWeight: 600 }}>{item.viTriLabel || item.viTri}</td>
                        <td style={{ padding: '12px 8px' }}>{item.soCaHoanThanh || 1} ca</td>
                        <td style={{ padding: '12px 8px' }}>{item.soGioLam} giờ</td>
                        <td style={{ padding: '12px 8px' }}>{item.donGiaTheoGio?.toLocaleString('vi-VN')} đ</td>
                        <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 600, color: '#10B981' }}>
                          {item.thanhTien?.toLocaleString('vi-VN')} đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ═══ MODAL NỘP BÁO CÁO HOÀN THÀNH NHIỆM VỤ ═══ */}
        {reportingShift && (
          <div className="modal-overlay" onClick={() => setReportingShift(null)}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540, padding: 24, background: '#111520', border: '1px solid var(--daylight)', borderRadius: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: 'var(--daylight)' }}>Nộp Báo Cáo Hoàn Thành Nhiệm Vụ
                  </h3>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Ca: {reportingShift.viTriLabel} • {reportingShift.suKien?.title}
                  </div>
                </div>
                <button className="btn outline" style={{ padding: '4px 8px' }} onClick={() => setReportingShift(null)}>
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmitCompletionReport} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4, color: '#FFF' }}>
                    1. Kết quả thực hiện (Đối chiếu mô tả công việc) <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <textarea 
                    rows={3}
                    placeholder="VD: Đã trực đủ 6 tiếng tại cổng A, kiểm soát 100% khán giả vào khán đài an toàn..."
                    value={reportForm.ketQua}
                    onChange={e => setReportForm(prev => ({ ...prev, ketQua: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: '#000', border: '1px solid #333', color: '#FFF', fontSize: '0.85rem' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4, color: '#FFF' }}>
                    2. Ghi chú &amp; Sự cố phát sinh (Nếu có)
                  </label>
                  <textarea 
                    rows={2}
                    placeholder="Ghi rõ sự cố, hư hỏng thiết bị, khách chen lấn (nếu có) hoặc ghi 'Không có'..."
                    value={reportForm.ghiChuSuCo}
                    onChange={e => setReportForm(prev => ({ ...prev, ghiChuSuCo: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: '#000', border: '1px solid #333', color: '#FFF', fontSize: '0.85rem' }}
                  />
                </div>

                {(reportingShift.viTri?.includes('soat_ve') || reportingShift.viTriLabel?.toLowerCase().includes('soát vé')) && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4, color: 'var(--daylight)' }}>
                      3. Số lượt vé đã soát (Bắt buộc cho ca Soát vé)
                    </label>
                    <input 
                      type="number"
                      placeholder="VD: 350 lượt"
                      value={reportForm.soLuongSoatVe}
                      onChange={e => setReportForm(prev => ({ ...prev, soLuongSoatVe: e.target.value }))}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: '#000', border: '1px solid #333', color: '#FFF', fontSize: '0.85rem' }}
                    />
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4, color: '#FFF' }}>
                    {reportingShift.viTri?.includes('soat_ve') ? '4' : '3'}. Ảnh chụp hiện trường / Tệp đính kèm (URL)
                  </label>
                  <input 
                    type="text"
                    placeholder="Dán link ảnh chụp hoặc biên bản nghiệm thu (nếu có)..."
                    value={reportForm.tepDinhKem}
                    onChange={e => setReportForm(prev => ({ ...prev, tepDinhKem: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: '#000', border: '1px solid #333', color: '#FFF', fontSize: '0.85rem' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                  <button type="button" className="btn outline" onClick={() => setReportingShift(null)}>
                    Hủy bỏ
                  </button>
                  <button 
                    type="submit" 
                    className="btn" 
                    disabled={loading}
                    style={{ background: '#10B981', color: '#000', fontWeight: 600, padding: '8px 20px' }}
                  >
                    {loading ? 'Đang gửi...' : 'Nộp báo cáo'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ═══ MODAL XEM CHI TIẾT BÁO CÁO ĐÃ NỘP ═══ */}
        {viewingReportShift && (
          <div className="modal-overlay" onClick={() => setViewingReportShift(null)}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 500, padding: 22, background: '#111520', border: '1px solid #38BDF8', borderRadius: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#38BDF8' }}>Chi Tiết Báo Cáo Hoàn Thành
                </h3>
                <button className="btn outline" style={{ padding: '3px 8px' }} onClick={() => setViewingReportShift(null)}>
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.84rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Thời gian nộp: </span>
                  <strong>{viewingReportShift.baoCaoHoanThanh?.gioNop || 'Chưa đủ dữ liệu'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Kết quả thực hiện: </span>
                  <div style={{ marginTop: 4, padding: 10, background: '#000', borderRadius: 6, border: '1px solid #222' }}>
                    {viewingReportShift.baoCaoHoanThanh?.ketQua || viewingReportShift.baoCaoHoanThanh?.noiDung || 'Đã hoàn thành'}
                  </div>
                </div>
                {viewingReportShift.baoCaoHoanThanh?.ghiChuSuCo && (
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Ghi chú / sự cố: </span>
                    <div style={{ marginTop: 4, padding: 8, background: '#000', borderRadius: 6, color: '#F87171' }}>
                      {viewingReportShift.baoCaoHoanThanh.ghiChuSuCo}
                    </div>
                  </div>
                )}
                {viewingReportShift.baoCaoHoanThanh?.soLuongSoatVe != null && (
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Số lượt vé đã soát: </span>
                    <strong style={{ color: 'var(--daylight)' }}>{viewingReportShift.baoCaoHoanThanh.soLuongSoatVe} lượt</strong>
                  </div>
                )}
                {viewingReportShift.xacNhanBaoCao && (
                  <div style={{ marginTop: 8, padding: 10, background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 8 }}>
                    <div style={{ fontWeight: 600, color: '#10B981', marginBottom: 4 }}>✔ Xác nhận bởi Ban tổ chức:</div>
                    <div>Người xác nhận: <strong>{viewingReportShift.xacNhanBaoCao.nguoiXacNhan?.fullname || 'Quản lý'}</strong></div>
                    <div>Thời gian: {viewingReportShift.xacNhanBaoCao.gioXacNhan}</div>
                    {viewingReportShift.xacNhanBaoCao.danhGia && <div>Đánh giá: <strong>{viewingReportShift.xacNhanBaoCao.danhGia} </strong></div>}
                    {viewingReportShift.xacNhanBaoCao.nhanXet && <div>Nhận xét: <em>"{viewingReportShift.xacNhanBaoCao.nhanXet}"</em></div>}
                  </div>
                )}
              </div>

              <div style={{ marginTop: 16, textAlign: 'right' }}>
                <button className="btn outline" onClick={() => setViewingReportShift(null)}>
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

