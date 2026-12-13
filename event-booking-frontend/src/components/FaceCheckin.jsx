import React, { useEffect, useRef, useState, useCallback } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import {
  FACE_MODEL_URI,
  loadFaceModels,
  areFaceModelsLoaded,
  getLoadedFaceApi,
  resetFaceModelsCache,
  analyzeSingleFaceFrame
} from '../utils/faceModelLoader';
import { Camera, CheckCircle, XCircle, RefreshCw, ShieldCheck, UserCheck, AlertTriangle, MapPin, ShieldAlert, LogIn, LogOut, Cpu, ScanFace, Eye, CheckSquare, Square, Wrench, FileText, Calendar, Clock, ChevronRight, Info, AlertOctagon, HelpCircle, Send, X } from 'lucide-react';

/**
 * Tính khoảng cách Haversine giữa 2 tọa độ GPS (mét)
 */
function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371e3;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

/**
 * Tính Eye Aspect Ratio (EAR) từ 6 điểm mắt để kiểm tra liveness (chớp mắt)
 */
function calculateEAR(eyeLandmarks) {
  if (!eyeLandmarks || eyeLandmarks.length < 6) return 0.3;
  const dist = (p1, p2) => Math.hypot(p1.x - p2.x, p1.y - p2.y);
  const v1 = dist(eyeLandmarks[1], eyeLandmarks[5]);
  const v2 = dist(eyeLandmarks[2], eyeLandmarks[4]);
  const h = dist(eyeLandmarks[0], eyeLandmarks[3]);
  return (v1 + v2) / (2.0 * (h || 1));
}

/**
 * Đo độ sáng trung bình vùng khuôn mặt (pixel luminance)
 */
function calculateFaceBrightness(video, box) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return 128;
    const sx = Math.max(0, box.x);
    const sy = Math.max(0, box.y);
    const sw = Math.min(box.width, (video.videoWidth || 640) - sx);
    const sh = Math.min(box.height, (video.videoHeight || 480) - sy);
    if (sw <= 0 || sh <= 0) return 128;

    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, 32, 32);
    const data = ctx.getImageData(0, 0, 32, 32).data;
    let sum = 0;
    const count = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    return Math.round(sum / count);
  } catch (e) {
    return 128;
  }
}

export default function FaceCheckin({ eventId = 'all' }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const faceapiRef = useRef(null);

  // ── TRẠNG THÁI TẢI MÔ HÌNH VÀ CAMERA ──
  const [modelLoadingStage, setModelLoadingStage] = useState('Đang tải mô hình…');
  const [loaded, setLoaded] = useState(() => areFaceModelsLoaded());
  const [loadingError, setLoadingError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  // ── THÔNG BÁO INLINE (THAY THẾ TOÀN BỘ ALERT()) ──
  const [uiNotice, setUiNotice] = useState(null); // { type: 'info'|'warning'|'error'|'success', text: string }

  // ── PHÂN HỆ HIỆN TẠI: 'ATTENDANCE' (Chấm công mặt) | 'MANUAL' (Dự phòng) | 'HISTORY' (Lịch sử) ──
  const [activeTab, setActiveTab] = useState('ATTENDANCE');

  // ── THÔNG TIN TÀI KHOẢN HIỆN TẠI ──
  const getLoggedInUser = () => {
    try {
      const raw = localStorage.getItem('currentUser');
      if (raw) return JSON.parse(raw);
    } catch (e) { }
    return null;
  };
  const loggedUser = getLoggedInUser();
  const currentUserId = loggedUser?.id || loggedUser?._id;
  const currentStaffName = loggedUser?.fullname || loggedUser?.username || 'Nhân sự';

  // ── B. ĐỒNG Ý DỮ LIỆU SINH TRẮC HỌC (Không tích sẵn) ──
  const [faceConsentAgreed, setFaceConsentAgreed] = useState(false);
  const [confirmRevokeModal, setConfirmRevokeModal] = useState(false);

  // ── TRẠNG THÁI ĐĂNG KÝ & DUYỆT KHUÔN MẶT ──
  const [faceApprovalStatus, setFaceApprovalStatus] = useState('NONE');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isEnrolled, setIsEnrolled] = useState(false);

  // ── THÔNG TIN CA LÀM VÀ TRẠNG THÁI VÀO/RA HÔM NAY ──
  const [todayShift, setTodayShift] = useState(null);
  const [hasCheckedIn, setHasCheckedIn] = useState(false);
  const [checkInTimeStr, setCheckInTimeStr] = useState(null);
  const [hasCheckedOut, setHasCheckedOut] = useState(false);
  const [checkOutTimeStr, setCheckOutTimeStr] = useState(null);
  const [canCheckIn, setCanCheckIn] = useState(false);
  const [canCheckOut, setCanCheckOut] = useState(false);

  // ── QUY TRÌNH CHẤM CÔNG ──
  const [attendanceType, setAttendanceType] = useState('CHECK_IN'); // 'CHECK_IN' | 'CHECK_OUT'
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [scanPrompt, setScanPrompt] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0); // Giới hạn 3 lần thử

  // ── ĐỘ KHỚP KHUÔN MẶT THỜI GIAN THỰC (CHỈ CHO BẤM XÁC NHẬN KHI ≥ NGƯỠNG, MẶC ĐỊNH 89%) ──
  const [matchPreview, setMatchPreview] = useState(null); // { similarity, minSimilarity, passed, distance, checking }
  const previewInflightRef = useRef(false);
  const lastPreviewAtRef = useRef(0);
  const latestSimilarityRef = useRef(null);
  const approvalStatusRef = useRef('NONE');

  // ── A. ĐĂNG KÝ KHUÔN MẶT (CHỤP 4 KHUNG HÌNH CHUẨN SSD MOBILENET V1 -> 68 LANDMARKS -> 128D) ──
  const [enrolling, setEnrolling] = useState(false);
  const [enrollStep, setEnrollStep] = useState(0); // 0: Chờ, 1..4: Khung hình 1..4, 5: Đang gửi
  const [enrollMsg, setEnrollMsg] = useState(null);
  const capturedFramesRef = useRef([]);
  const capturedDescriptorsRef = useRef({ straight: null, left: null, right: null });
  const slidingWindowRef = useRef([]);
  const stepStartTimeRef = useRef(0);
  const latestDetectionRef = useRef(null);
  const isCapturingFrameRef = useRef(false);

  // Đánh giá khung hình theo thời gian thực (Cửa sổ trượt & phản hồi trực quan)
  const [frameFeedback, setFrameFeedback] = useState({
    status: 'SEARCHING',
    reason: 'Đang tìm khuôn mặt...',
    boxColor: '#64748B',
    progress: 0,
    validCount: 0,
    metrics: { faceCount: 0, faceRatio: 0, yawRatio: 1, brightness: 128 }
  });
  const [manualCaptureReady, setManualCaptureReady] = useState(false);
  const [diagnosticMode, setDiagnosticMode] = useState(false);
  const [stepSecondsElapsed, setStepSecondsElapsed] = useState(0);

  // Chống giả mạo thụ động (Passive Liveness)
  const livenessHistoryRef = useRef([]);
  const [livenessChallenge, setLivenessChallenge] = useState(null); // 'BLINK' | 'TURN' | null

  // ── GPS HIỆN TRƯỜNG & ĐỐI CHIẾU SỰ KIỆN ──
  const [coords, setCoords] = useState(null);
  const [gpsDistance, setGpsDistance] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('locating'); // 'locating' | 'granted' | 'denied'
  const [venueCoords, setVenueCoords] = useState({ latitude: 10.7997, longitude: 106.6667 }); // Mặc định Sân Vận Động QK7

  // ── YÊU CẦU DUYỆT CHẤM CÔNG NGOÀI KHU VỰC ──
  const [outOfZoneModal, setOutOfZoneModal] = useState(false);
  const [outOfZoneForm, setOutOfZoneForm] = useState({
    reason: '',
    supervisorName: 'Trưởng ca kiểm soát hiện trường'
  });
  const [submittingOutOfZone, setSubmittingOutOfZone] = useState(false);
  const [myOutOfZoneRequests, setMyOutOfZoneRequests] = useState([]);

  // ── ĐIỂM DANH DỰ PHÒNG XÁC NHẬN TAY (CHỈ NHÂN VIÊN TỔ CHỨC XÁC NHẬN KHI FACE ID THẤT BẠI ĐỦ LẦN) ──
  const [manualForm, setManualForm] = useState({
    targetStaffId: '',
    reason: '',
    verifierName: currentStaffName || 'Nhân viên tổ chức hiện trường'
  });
  const [manualStaffList, setManualStaffList] = useState([]);
  const [manualSubmitting, setManualSubmitting] = useState(false);

  // ── LỊCH SỬ ĐIỂM DANH CÁ NHÂN & KHIẾU NẠI ──
  const [historyRecords, setHistoryRecords] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [complaintModal, setComplaintModal] = useState(null);
  const [complaintReason, setComplaintReason] = useState('');
  const [submittingComplaint, setSubmittingComplaint] = useState(false);

  // ── 1. KHỞI TẠO ĐỊNH VỊ GPS VÀ TÍNH KHOẢNG CÁCH SỰ KIỆN ──
  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ latitude: lat, longitude: lng });
        setGpsStatus('granted');

        const dist = calculateDistanceMeters(lat, lng, venueCoords.latitude, venueCoords.longitude);
        setGpsDistance(dist);
      },
      (err) => {
        console.warn('GPS permission warning:', err);
        setGpsStatus('denied');
        setCoords(null);
        setGpsDistance(null);
      },
      { timeout: 7000, enableHighAccuracy: true }
    );
  }, [venueCoords]);

  // ── 2. NẠP MÔ HÌNH NHẬN DIỆN DÙNG CHUNG MỘT LẦN TỪ "/models" ──
  const initFaceModels = useCallback(async () => {
    setLoadingError('');
    setModelLoadingStage('Đang tải mô hình…');
    try {
      const api = await loadFaceModels((stage) => {
        setModelLoadingStage(stage);
      });
      faceapiRef.current = api;
      setLoaded(true);
    } catch (err) {
      console.error('Face-api load error:', err);
      setLoadingError(
        err?.message ||
        `Không thể nạp mô hình nhận diện từ "${FACE_MODEL_URI}". Vui lòng kiểm tra kết nối mạng và tải lại trang.`
      );
      setLoaded(false);
    }
  }, []);

  useEffect(() => {
    initFaceModels();
  }, [initFaceModels]);

  // ── 3. ĐỒNG BỘ TRẠNG THÁI CA LÀM & ĐIỂM DANH HÔM NAY TỪ SERVER ──
  const refreshAttendanceStatus = useCallback(async () => {
    try {
      const res = await fetchGraphQL(`
        query GetTodayStatus {
          getTodayShiftAndAttendance {
            shift {
              id
              viTri
              gioVao
              gioRa
              eventTitle
              eventLocation
            }
            hasCheckedIn
            checkInTime
            hasCheckedOut
            checkOutTime
            canCheckIn
            canCheckOut
            faceApprovalStatus
            faceConsentGiven
            isEnrolled
          }
        }
      `);

      if (res?.getTodayShiftAndAttendance) {
        const data = res.getTodayShiftAndAttendance;
        setTodayShift(data.shift);
        setHasCheckedIn(Boolean(data.hasCheckedIn));
        setCheckInTimeStr(data.checkInTime);
        setHasCheckedOut(Boolean(data.hasCheckedOut));
        setCheckOutTimeStr(data.checkOutTime);
        setCanCheckIn(Boolean(data.canCheckIn));
        setCanCheckOut(Boolean(data.canCheckOut));
        setFaceApprovalStatus(data.faceApprovalStatus || 'NONE');
        setIsEnrolled(Boolean(data.isEnrolled));
        setFaceConsentAgreed(Boolean(data.faceConsentGiven || data.isEnrolled));
        if (data.shift?.venueCoordinates?.latitude && data.shift?.venueCoordinates?.longitude) {
          setVenueCoords({
            latitude: data.shift.venueCoordinates.latitude,
            longitude: data.shift.venueCoordinates.longitude
          });
        }

        if (data.hasCheckedIn && !data.hasCheckedOut) {
          setAttendanceType('CHECK_OUT');
        } else {
          setAttendanceType('CHECK_IN');
        }
        return;
      }
    } catch (e) {
      console.warn('Lỗi đồng bộ trạng thái ca làm:', e);
    }

    // Dự phòng: Nếu truy vấn ca trực gặp sự cố tạm thời, vẫn tải chính xác trạng thái đã đăng ký & duyệt khuôn mặt
    try {
      const fbRes = await fetchGraphQL(`
        query GetFallbackFaceStatus($staffId: ID) {
          getStaffFaceStatus(staffId: $staffId) {
            isEnrolled
            faceApprovalStatus
            faceConsentGiven
            faceRejectionReason
          }
        }
      `, { staffId: currentUserId || null });
      const fb = fbRes?.getStaffFaceStatus;
      if (fb) {
        setIsEnrolled(Boolean(fb.isEnrolled));
        setFaceApprovalStatus(fb.faceApprovalStatus || (fb.isEnrolled ? 'APPROVED' : 'NONE'));
        setFaceConsentAgreed(Boolean(fb.faceConsentGiven || fb.isEnrolled));
        if (fb.faceRejectionReason) setRejectionReason(fb.faceRejectionReason);
      }
    } catch (_) {}
  }, [currentUserId]);

  useEffect(() => {
    refreshAttendanceStatus();
  }, [refreshAttendanceStatus]);

  useEffect(() => {
    approvalStatusRef.current = faceApprovalStatus;
  }, [faceApprovalStatus]);

  // Gọi máy chủ tính % độ khớp với hồ sơ đã duyệt (không ghi nhận điểm danh), giới hạn ~1 lần/700ms
  const requestSimilarityPreview = async (descriptor) => {
    const now = Date.now();
    if (previewInflightRef.current || now - lastPreviewAtRef.current < 700) return;
    previewInflightRef.current = true;
    lastPreviewAtRef.current = now;
    try {
      const res = await fetchGraphQL(`
        query PreviewFaceSimilarity($descriptor: [Float!]!) {
          previewFaceSimilarity(descriptor: $descriptor) {
            similarity
            distance
            minSimilarity
            passed
            hasRegisteredFace
          }
        }
      `, { descriptor });
      const data = res?.previewFaceSimilarity;
      if (data) {
        latestSimilarityRef.current = data;
        setMatchPreview({ ...data, at: Date.now() });
      }
    } catch (e) {
      console.warn('Lỗi kiểm tra độ khớp khuôn mặt:', e?.message);
    } finally {
      previewInflightRef.current = false;
    }
  };

  // ── 4. TẢI LỊCH SỬ CHẤM CÔNG CỦA NHÂN VIÊN ──
  const loadMyHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await fetchGraphQL(`
        query GetMyRecords {
          getMyAttendanceRecords {
            id
            date
            time
            shiftName
            eventTitle
            type
            isLate
            lateMinutes
            location
            isWithinZone
            source
            isManual
            manualReason
            recordedAt
          }
        }
      `);
      if (res?.getMyAttendanceRecords) {
        setHistoryRecords(res.getMyAttendanceRecords);
      }
    } catch (e) {
      console.warn('Lỗi tải lịch sử:', e);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  // Tải danh sách yêu cầu ngoài khu vực
  const loadMyOutOfZoneRequests = useCallback(async () => {
    try {
      const res = await fetchGraphQL(`
        query GetMyOutOfZoneRequests {
          getMyOutOfZoneAttendanceRequests {
            id
            type
            requestedAt
            distanceMeters
            allowedRadiusMeters
            reason
            supervisorName
            status
            statusText
            reviewedByName
            reviewedAt
            reviewNote
          }
        }
      `);
      if (res?.getMyOutOfZoneAttendanceRequests) {
        setMyOutOfZoneRequests(res.getMyOutOfZoneAttendanceRequests);
      }
    } catch (e) {
      console.warn('Lỗi tải danh sách ngoài khu vực:', e);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'HISTORY') {
      loadMyHistory();
      loadMyOutOfZoneRequests();
    } else if (activeTab === 'MANUAL') {
      fetchGraphQL(`
        query LoadStaffForManualConfirm {
          getAllUsers {
            id
            username
            fullname
            role
          }
        }
      `).then(res => {
        if (Array.isArray(res?.getAllUsers)) {
          const filtered = res.getAllUsers.filter(u =>
            String(u.id) !== String(currentUserId) &&
            !['member', 'partner', 'supplier'].includes(String(u.role || '').toLowerCase())
          );
          setManualStaffList(filtered);
        }
      }).catch(() => {});
    }
  }, [activeTab, currentUserId, loadMyHistory, loadMyOutOfZoneRequests]);

  // ── 5. QUẢN LÝ WEBCAM (CHỈ CHO BẬT SAU KHI NẠP XONG MÔ HÌNH & HTTPS/LOCALHOST) ──
  const startCamera = async () => {
    if (!areFaceModelsLoaded()) {
      setUiNotice({
        type: 'warning',
        text: 'Mô hình nhận diện đang tải, vui lòng chờ nạp xong trước khi bật camera.'
      });
      return;
    }
    setLoadingError('');
    setVideoReady(false);
    try {
      if (!window.isSecureContext) {
        setLoadingError('Camera yêu cầu kết nối bảo mật HTTPS hoặc môi trường phát triển cục bộ hợp lệ.');
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setLoadingError('Trình duyệt không hỗ trợ truy cập Camera (getUserMedia).');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadeddata = () => {
          setVideoReady(true);
        };
        videoRef.current.play().catch(() => { });
      }
      setCameraActive(true);
    } catch (err) {
      console.warn('Camera error:', err);
      setCameraActive(false);
      setVideoReady(false);
      setLoadingError('Chưa thể mở Camera: Vui lòng cấp quyền truy cập Camera trên trình duyệt (kết nối HTTPS) rồi bấm "Thử lại".');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setVideoReady(false);
  };

  useEffect(() => {
    if (loaded && (activeTab === 'ATTENDANCE' || enrolling)) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [loaded, activeTab, enrolling]);

  // ── 6. LUỒNG PHÁT HIỆN CHUẨN SSD MOBILENET V1 (detectSingleFace -> withFaceLandmarks -> withFaceDescriptor) ──
  useEffect(() => {
    if (!cameraActive || !loaded || !areFaceModelsLoaded() || !videoReady || activeTab !== 'ATTENDANCE') return;
    let isAlive = true;
    let busy = false;

    const interval = setInterval(async () => {
      if (!isAlive || busy || !videoRef.current || !areFaceModelsLoaded()) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video.paused || video.ended || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
        return;
      }

      if (enrolling && stepStartTimeRef.current > 0) {
        const elapsed = Math.floor((Date.now() - stepStartTimeRef.current) / 1000);
        setStepSecondsElapsed(elapsed);
        if (elapsed >= 4) {
          setManualCaptureReady(true);
        }
      }

      busy = true;
      try {
        const faceapi = getLoadedFaceApi();
        if (!faceapi) return;
        faceapiRef.current = faceapi;

        const dims = {
          width: video.clientWidth || 480,
          height: video.clientHeight || 330
        };
        if (canvas && (canvas.width !== dims.width || canvas.height !== dims.height)) {
          canvas.width = dims.width;
          canvas.height = dims.height;
        }
        const ctx = canvas ? canvas.getContext('2d') : null;

        // Vẽ khung hướng dẫn đặt khuôn mặt ở giữa camera
        if (ctx) {
          ctx.clearRect(0, 0, dims.width, dims.height);
          const gW = dims.width * 0.52;
          const gH = dims.height * 0.72;
          const gX = (dims.width - gW) / 2;
          const gY = (dims.height - gH) / 2;

          ctx.save();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([7, 5]);
          ctx.strokeRect(gX, gY, gW, gH);
          ctx.restore();

          ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Khung hướng dẫn đặt khuôn mặt', dims.width / 2, Math.max(14, gY - 8));
        }

        // Phân tích khung hình bằng bộ nạp chuẩn (chặn thiếu sáng, 0 mặt, >1 mặt)
        const analysis = await analyzeSingleFaceFrame(video, 0.5);

        let frameValid = false;
        let frameReason = analysis.reason;
        let frameColor = '#64748B';
        let activeDescriptor = null;
        let faceRatio = analysis.faceRatio || 0;
        let yawRatio = 1.0;
        let brightness = analysis.brightness ?? 128;

        if (!analysis.ok) {
          latestDetectionRef.current = null;
          frameValid = false;
          frameColor = analysis.code === 'MULTIPLE_FACES' ? '#EF4444' : '#F59E0B';

          // Vẽ khung cảnh báo đỏ nếu có nhiều hơn 1 khuôn mặt trong khung hình
          if (analysis.code === 'MULTIPLE_FACES' && ctx && Array.isArray(analysis.boxes)) {
            const scaleX = dims.width / (video.videoWidth || 640);
            const scaleY = dims.height / (video.videoHeight || 480);
            analysis.boxes.forEach((b) => {
              const rW = b.width * scaleX;
              const rH = b.height * scaleY;
              const mirrorX = dims.width - b.x * scaleX - rW;
              ctx.strokeStyle = '#EF4444';
              ctx.lineWidth = 2.5;
              ctx.strokeRect(mirrorX, b.y * scaleY, rW, rH);
            });
          }
        } else {
          const det = analysis.detection;
          latestDetectionRef.current = det;
          activeDescriptor = analysis.descriptor;

          const landmarks = det.landmarks;
          const nose = landmarks.positions[30];
          const leftCheek = landmarks.positions[2];
          const rightCheek = landmarks.positions[14];
          const dLeft = Math.abs(nose.x - leftCheek.x);
          const dRight = Math.abs(rightCheek.x - nose.x);
          yawRatio = Number((dLeft / (dRight || 1)).toFixed(2));

          const leftEAR = calculateEAR(landmarks.getLeftEye());
          const rightEAR = calculateEAR(landmarks.getRightEye());
          const ear = Number(((leftEAR + rightEAR) / 2).toFixed(2));
          livenessHistoryRef.current.push({ ear, noseX: nose.x, noseY: nose.y });
          if (livenessHistoryRef.current.length > 10) livenessHistoryRef.current.shift();

          if (enrolling && enrollStep >= 1 && enrollStep <= 4) {
            const stepHints = {
              1: '✓ Khung 1/4 hợp lệ (Chính diện) — Giữ yên…',
              2: '✓ Khung 2/4 hợp lệ (Ổn định ánh sáng) — Giữ yên…',
              3: '✓ Khung 3/4 hợp lệ (Góc nghiêng nhẹ trái) — Giữ yên…',
              4: '✓ Khung 4/4 hợp lệ (Góc nghiêng nhẹ phải) — Giữ yên…'
            };
            frameReason = stepHints[enrollStep] || analysis.reason;
            frameColor = '#10B981';
            frameValid = true;
          } else {
            frameReason = '✓ Khuôn mặt hợp lệ — Sẵn sàng điểm danh';
            frameColor = '#10B981';
            frameValid = true;
          }

          if (ctx) {
            const resized = faceapi.resizeResults(det, dims);
            const rBox = resized.detection ? resized.detection.box : resized.box;
            const mirrorX = dims.width - rBox.x - rBox.width;

            ctx.strokeStyle = frameColor;
            ctx.lineWidth = 3;
            ctx.strokeRect(mirrorX, rBox.y, rBox.width, rBox.height);

            const simInfo = !enrolling ? latestSimilarityRef.current : null;
            const tagText = simInfo
              ? `${simInfo.passed ? '✓' : '✗'} ĐỘ KHỚP ${simInfo.similarity}%`
              : (frameValid ? '✓ ĐẠT CHUẨN 128D' : '! CẦN ĐIỀU CHỈNH');
            ctx.fillStyle = simInfo
              ? (simInfo.passed ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)')
              : (frameValid ? 'rgba(16, 185, 129, 0.95)' : 'rgba(245, 158, 11, 0.95)');
            ctx.fillRect(mirrorX, Math.max(0, rBox.y - 24), Math.min(rBox.width, 160), 22);
            ctx.fillStyle = '#000';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(tagText, mirrorX + 8, Math.max(15, rBox.y - 8));
          }
        }

        // CHỤP 4 KHUNG HÌNH KHI ĐĂNG KÝ (Mỗi khung là vector 128 chiều, không lưu ảnh)
        if (enrolling && enrollStep >= 1 && enrollStep <= 4 && !isCapturingFrameRef.current) {
          slidingWindowRef.current.push({
            valid: frameValid,
            descriptor: activeDescriptor,
            reason: frameReason,
            score: analysis.score || 0
          });
          if (slidingWindowRef.current.length > 5) {
            slidingWindowRef.current.shift();
          }

          const validFrames = slidingWindowRef.current.filter(f => f.valid && Array.isArray(f.descriptor) && f.descriptor.length === 128);
          const validCount = validFrames.length;
          const progress = Math.min(100, Math.round((validCount / 3) * 100));

          setFrameFeedback({
            status: frameValid ? 'VALID' : 'INVALID',
            reason: frameReason,
            boxColor: frameColor,
            progress,
            validCount,
            metrics: {
              faceCount: analysis.faceCount || 0,
              faceRatio: Math.round(faceRatio * 100),
              yawRatio,
              brightness
            }
          });

          // Đạt 3 lần xác nhận liên tiếp ổn định cho khung hình thứ enrollStep -> lưu khung này
          if (validCount >= 3) {
            isCapturingFrameRef.current = true;
            validFrames.sort((a, b) => b.score - a.score);
            const bestVector = validFrames[0].descriptor;
            capturedFramesRef.current.push(bestVector);

            if (enrollStep === 1) capturedDescriptorsRef.current.straight = bestVector;
            else if (enrollStep === 3) capturedDescriptorsRef.current.left = bestVector;
            else if (enrollStep === 4) capturedDescriptorsRef.current.right = bestVector;

            slidingWindowRef.current = [];
            stepStartTimeRef.current = Date.now();
            setManualCaptureReady(false);

            if (enrollStep < 4) {
              const nextStep = enrollStep + 1;
              setEnrollStep(nextStep);
              const prompts = {
                2: 'Khung 2/4: Giữ thẳng khuôn mặt trong khung hướng dẫn…',
                3: 'Khung 3/4: Hơi nghiêng nhẹ mặt sang TRÁI…',
                4: 'Khung 4/4: Hơi nghiêng nhẹ mặt sang PHẢI…'
              };
              setScanPrompt(prompts[nextStep]);
              setTimeout(() => { isCapturingFrameRef.current = false; }, 350);
            } else {
              setEnrollStep(5);
              setScanPrompt('Đang tổng hợp 4 vector 128 chiều và gửi hồ sơ chờ Nhân sự duyệt…');
              await submitFinalMultiAngleEnrollment();
              isCapturingFrameRef.current = false;
            }
          }
        } else if (!enrolling) {
          // So khớp % độ giống khuôn mặt với hồ sơ đã duyệt (chỉ khi khung hình hợp lệ)
          if (frameValid && Array.isArray(activeDescriptor) && activeDescriptor.length === 128 && approvalStatusRef.current === 'APPROVED') {
            requestSimilarityPreview(Array.from(activeDescriptor));
          } else if (!frameValid) {
            latestSimilarityRef.current = null;
            setMatchPreview(null);
          }
          setFrameFeedback({
            status: frameValid ? 'VALID' : 'INVALID',
            reason: frameReason,
            boxColor: frameColor,
            progress: frameValid ? 100 : 0,
            validCount: frameValid ? 1 : 0,
            metrics: {
              faceCount: analysis.faceCount || 0,
              faceRatio: Math.round(faceRatio * 100),
              yawRatio,
              brightness
            }
          });
        }
      } catch (err) {
        console.warn('Face detection frame error:', err);
      } finally {
        busy = false;
      }
    }, 220);

    return () => {
      isAlive = false;
      clearInterval(interval);
    };
  }, [cameraActive, loaded, videoReady, activeTab, enrolling, enrollStep]);

  // ── A. BẮT ĐẦU ĐĂNG KÝ KHUÔN MẶT (CHỤP 4 KHUNG HÌNH -> CHỜ NHÂN SỰ DUYỆT) ──
  const startMultiAngleEnrollment = () => {
    setUiNotice(null);
    if (!areFaceModelsLoaded()) {
      setUiNotice({
        type: 'error',
        text: 'Mô hình nhận diện chưa nạp xong. Vui lòng chờ trạng thái "Đang tải mô hình…" hoàn tất!'
      });
      return;
    }
    if (!faceConsentAgreed && !isEnrolled) {
      setUiNotice({
        type: 'warning',
        text: 'Vui lòng đọc kỹ và tích chọn ô đồng ý cam kết xử lý dữ liệu sinh trắc học trước khi đăng ký.'
      });
      return;
    }

    setEnrolling(true);
    setEnrollStep(1);
    setEnrollMsg(null);
    slidingWindowRef.current = [];
    capturedFramesRef.current = [];
    capturedDescriptorsRef.current = { straight: null, left: null, right: null };
    isCapturingFrameRef.current = false;
    stepStartTimeRef.current = Date.now();
    setStepSecondsElapsed(0);
    setManualCaptureReady(false);
    setScanPrompt('Khung 1/4: Hãy nhìn thẳng trực diện vào khung hướng dẫn…');
  };

  // Nút chụp thủ công từng khung (kiểm tra chặt bằng detectSingleFace -> withFaceLandmarks -> withFaceDescriptor)
  const handleManualCaptureStep = async () => {
    setUiNotice(null);
    if (!areFaceModelsLoaded() || !videoRef.current) {
      setUiNotice({
        type: 'error',
        text: 'Mô hình hoặc camera chưa sẵn sàng!'
      });
      return;
    }

    const analysis = await analyzeSingleFaceFrame(videoRef.current, 0.5);
    if (!analysis.ok) {
      setUiNotice({
        type: 'warning',
        text: `Từ chối khung hình: ${analysis.reason}`
      });
      return;
    }

    const vec = analysis.descriptor;
    capturedFramesRef.current.push(vec);
    if (enrollStep === 1) capturedDescriptorsRef.current.straight = vec;
    else if (enrollStep === 3) capturedDescriptorsRef.current.left = vec;
    else if (enrollStep === 4) capturedDescriptorsRef.current.right = vec;

    slidingWindowRef.current = [];
    stepStartTimeRef.current = Date.now();
    setManualCaptureReady(false);

    if (enrollStep < 4) {
      const nextStep = enrollStep + 1;
      setEnrollStep(nextStep);
      const prompts = {
        2: 'Khung 2/4: Giữ thẳng khuôn mặt trong khung hướng dẫn…',
        3: 'Khung 3/4: Hơi nghiêng nhẹ mặt sang TRÁI…',
        4: 'Khung 4/4: Hơi nghiêng nhẹ mặt sang PHẢI…'
      };
      setScanPrompt(prompts[nextStep]);
    } else {
      setEnrollStep(5);
      setScanPrompt('Đang gửi 4 vector 128 chiều (không lưu ảnh) sang Phòng Nhân sự…');
      await submitFinalMultiAngleEnrollment();
    }
  };

  // Chỉ gửi mảng vector 128 chiều (3-5 khung hình), TUYỆT ĐỐI KHÔNG GỬI ẢNH
  const submitFinalMultiAngleEnrollment = async () => {
    try {
      const frames = capturedFramesRef.current.filter(f => Array.isArray(f) && f.length === 128);
      if (frames.length < 3) {
        throw new Error('Cần chụp tối thiểu 3–5 khung hình khuôn mặt hợp lệ để đăng ký!');
      }

      const res = await fetchGraphQL(`
        mutation EnrollMultiAngle($input: EnrollFaceMultiAngleInput!) {
          enrollStaffFaceMultiAngle(input: $input) {
            success
            message
            faceApprovalStatus
          }
        }
      `, {
        input: {
          frames,
          straightDescriptor: frames[0],
          leftDescriptor: frames[2] || frames[1],
          rightDescriptor: frames[3] || frames[2],
          quality: 0.98,
          consentGiven: true,
          consentVersion: 'PDP-2025.01',
          consentPurpose: 'Xác thực chấm công và đảm bảo an ninh vận hành sự kiện'
        }
      });

      if (res?.enrollStaffFaceMultiAngle?.success) {
        setIsEnrolled(true);
        setFaceApprovalStatus(res.enrollStaffFaceMultiAngle.faceApprovalStatus || 'PENDING');
        setEnrollMsg({
          success: true,
          text: `Đã trích xuất và lưu vector 128 chiều từ ${frames.length} khung hình (không lưu ảnh gốc)! Hồ sơ của ${currentStaffName} đang ở trạng thái "Chờ Nhân sự duyệt (PENDING)".`
        });
        await refreshAttendanceStatus();
      } else {
        throw new Error(res?.enrollStaffFaceMultiAngle?.message || 'Lỗi gửi hồ sơ đăng ký khuôn mặt');
      }
    } catch (err) {
      console.error('Enrollment error:', err);
      setEnrollMsg({
        success: false,
        text: `Đăng ký chưa hoàn tất: ${err.message}`
      });
    } finally {
      setEnrolling(false);
      setEnrollStep(0);
      setScanPrompt('');
    }
  };

  // ── B. RÚT LẠI ĐỒNG Ý / XÓA DỮ LIỆU SINH TRẮC HỌC (KHÔNG DÙNG WINDOW.CONFIRM) ──
  const executeRevokeConsent = async () => {
    setConfirmRevokeModal(false);
    setUiNotice(null);
    try {
      const res = await fetchGraphQL(`
        mutation RevokeConsent($reason: String) {
          revokeStaffFaceConsent(reason: $reason) {
            success
            message
          }
        }
      `, { reason: 'Nhân viên chủ động rút lại sự đồng ý sinh trắc học.' });

      if (res?.revokeStaffFaceConsent?.success) {
        setUiNotice({
          type: 'success',
          text: 'Đã thu hồi sự đồng ý và xóa vĩnh viễn vector khuôn mặt thành công.'
        });
        setIsEnrolled(false);
        setFaceApprovalStatus('NONE');
        setFaceConsentAgreed(false);
        setResult(null);
        await refreshAttendanceStatus();
      }
    } catch (err) {
      setUiNotice({
        type: 'error',
        text: 'Lỗi khi rút lại đồng ý: ' + err.message
      });
    }
  };

  // ── C. CHẤM CÔNG NHẬN DIỆN KHUÔN MẶT (1:1 VECTOR ĐÃ DUYỆT, GPS HAVERSINE, CỜ OUT_OF_RANGE) ──
  const handleCheckInNow = async () => {
    if (scanning) return;
    setResult(null);
    setUiNotice(null);

    if (!areFaceModelsLoaded()) {
      setUiNotice({
        type: 'error',
        text: 'Mô hình nhận diện chưa nạp xong. Vui lòng chờ thông báo tải hoàn tất!'
      });
      return;
    }

    // 1. Kiểm tra trạng thái duyệt hồ sơ
    if (faceApprovalStatus === 'PENDING' || faceApprovalStatus === 'PENDING_APPROVAL') {
      setUiNotice({
        type: 'warning',
        text: 'Hồ sơ khuôn mặt của bạn đang ở trạng thái Chờ Nhân sự duyệt (PENDING). Chưa được duyệt thì không thể điểm danh!'
      });
      return;
    }
    if (faceApprovalStatus !== 'APPROVED') {
      setUiNotice({
        type: 'warning',
        text: 'Bạn chưa hoàn thành đăng ký hoặc chưa được Nhân sự duyệt khuôn mặt! Vui lòng đăng ký khuôn mặt trước.'
      });
      return;
    }

    // 1b. Bắt buộc độ khớp khuôn mặt đạt ngưỡng (mặc định 89%) trước khi xác nhận
    if (!matchPreview?.passed) {
      setUiNotice({
        type: 'warning',
        text: matchPreview
          ? `Độ khớp khuôn mặt hiện tại ${matchPreview.similarity}% < ${matchPreview.minSimilarity}%. Vui lòng nhìn thẳng, đủ sáng và giữ yên để đạt ngưỡng trước khi xác nhận.`
          : 'Đang chờ hệ thống đo độ khớp khuôn mặt… Vui lòng đưa khuôn mặt vào khung hướng dẫn.'
      });
      return;
    }

    // 2. Kiểm tra quy tắc ca làm: Chặn chấm trùng
    if (attendanceType === 'CHECK_IN' && hasCheckedIn) {
      setUiNotice({
        type: 'info',
        text: `Bạn đã chấm công VÀO CA lúc ${checkInTimeStr}! Đã vào ca thì không thể chấm vào lần nữa.`
      });
      return;
    }
    if (attendanceType === 'CHECK_OUT' && !hasCheckedIn) {
      setUiNotice({
        type: 'warning',
        text: 'Bạn chưa chấm công VÀO CA cho ca làm này! Phải có vào ca mới tính hết ca.'
      });
      return;
    }

    setScanning(true);
    setScanPrompt('Đang kiểm tra khung hình khuôn mặt và trích xuất vector 128 chiều…');

    try {
      await new Promise(r => setTimeout(r, 350));
      const analysis = await analyzeSingleFaceFrame(videoRef.current, 0.5);
      if (!analysis.ok) {
        throw new Error(analysis.reason);
      }

      setScanPrompt('Đang đối chiếu 1:1 trên máy chủ kèm vị trí GPS…');

      // GỬI CHỈ VECTOR 128 CHIỀU VÀ TỌA ĐỘ GPS LÊN SERVER (KHÔNG GỬI ẢNH GỐC)
      const res = await fetchGraphQL(`
        mutation CheckInAttendance($input: CheckInInput!) {
          checkIn(input: $input) {
            success
            message
            recordedTime
            shiftName
            staffName
            eventName
            type
            confidence
            isLate
            lateMinutes
            locationStatus
            isAbnormalLocation
            attendanceId
            faceDistance
            faceThreshold
            gpsDistanceMeters
            allowedRadiusMeters
            flags
            maxRetryAttempts
          }
        }
      `, {
        input: {
          descriptor: analysis.descriptor,
          type: attendanceType,
          deviceInfo: navigator.userAgent || 'Web Terminal',
          viTriGPS: coords ? {
            latitude: coords.latitude,
            longitude: coords.longitude,
            isValid: true
          } : null
        }
      });

      if (res?.checkIn?.success) {
        const data = res.checkIn;
        const recDate = new Date(data.recordedTime);
        const timeFormatted = recDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ', ' + recDate.toLocaleDateString('vi-VN');

        setResult({
          success: true,
          message: data.message,
          staffName: data.staffName,
          shiftName: data.shiftName,
          recordedTime: timeFormatted,
          isLate: data.isLate,
          lateMinutes: data.lateMinutes,
          locationStatus: data.locationStatus,
          isAbnormalLocation: data.isAbnormalLocation,
          faceDistance: data.faceDistance,
          similarity: data.confidence,
          faceThreshold: data.faceThreshold,
          gpsDistanceMeters: data.gpsDistanceMeters,
          flags: data.flags || [],
          type: data.type
        });
        setFailedAttempts(0);

        await refreshAttendanceStatus();
      } else {
        throw new Error(res?.checkIn?.message || 'So khớp khuôn mặt không thành công');
      }
    } catch (err) {
      console.error('Checkin error:', err);
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);

      setResult({
        success: false,
        isOutOfZone: false,
        message: err.message ? err.message.replace('FACE_MISMATCH:', '').trim() : 'Lỗi xử lý điểm danh máy chủ'
      });
    } finally {
      setScanning(false);
      setScanPrompt('');
      setLivenessChallenge(null);
    }
  };

  // ── GỬI YÊU CẦU DUYỆT CHẤM CÔNG NGOÀI KHU VỰC ──
  const handleSendOutOfZoneRequest = async (e) => {
    e.preventDefault();
    setUiNotice(null);
    if (!outOfZoneForm.reason.trim()) {
      setUiNotice({
        type: 'warning',
        text: 'Vui lòng nhập lý do cụ thể cần chấm công ngoài khu vực!'
      });
      return;
    }
    setSubmittingOutOfZone(true);
    try {
      const res = await fetchGraphQL(`
        mutation RequestOutOfZone($input: RequestOutOfZoneAttendanceInput!) {
          requestOutOfZoneAttendanceApproval(input: $input) {
            success
            message
            status
            statusText
            distanceMeters
            allowedRadiusMeters
          }
        }
      `, {
        input: {
          type: attendanceType,
          reason: outOfZoneForm.reason.trim(),
          supervisorName: outOfZoneForm.supervisorName.trim() || 'Trưởng ca kiểm soát hiện trường',
          latitude: coords ? coords.latitude : (venueCoords.latitude + 0.034),
          longitude: coords ? coords.longitude : (venueCoords.longitude + 0.02),
          accuracy: 15
        }
      });

      if (res?.requestOutOfZoneAttendanceApproval?.success) {
        setOutOfZoneModal(false);
        setOutOfZoneForm({ reason: '', supervisorName: 'Trưởng ca kiểm soát hiện trường' });
        setUiNotice({
          type: 'success',
          text: res.requestOutOfZoneAttendanceApproval.message
        });
        setResult({
          success: false,
          message: `Trạng thái: ${res.requestOutOfZoneAttendanceApproval.statusText} (Chờ Trưởng ca duyệt)`,
          isWaitingApproval: true
        });
        await loadMyOutOfZoneRequests();
      }
    } catch (err) {
      setUiNotice({
        type: 'error',
        text: 'Lỗi gửi yêu cầu ngoài khu vực: ' + err.message
      });
    } finally {
      setSubmittingOutOfZone(false);
    }
  };

  // ── XÁC NHẬN ĐIỂM DANH TAY BỞI NHÂN VIÊN TỔ CHỨC (BẮT BUỘC LÝ DO) ──
  const handleManualOverride = async (e) => {
    e.preventDefault();
    setUiNotice(null);
    if (!manualForm.reason.trim()) {
      setUiNotice({
        type: 'warning',
        text: 'Bắt buộc phải nhập lý do xác nhận điểm danh tay!'
      });
      return;
    }
    if (!manualForm.targetStaffId) {
      setUiNotice({
        type: 'warning',
        text: 'Vui lòng chọn nhân viên cần xác nhận điểm danh tay (Nhân viên tổ chức xác nhận cho nhân sự sau khi Face ID thất bại quá số lần cấu hình).'
      });
      return;
    }

    setManualSubmitting(true);
    setResult(null);

    try {
      const res = await fetchGraphQL(`
        mutation ManualAttendance($staffId: ID, $type: String!, $reason: String!, $verifierName: String) {
          manualOverrideAttendance(
            staffId: $staffId
            type: $type
            reason: $reason
            verifierName: $verifierName
            address: "Hiện trường sự kiện (Nhân viên tổ chức xác nhận tay)"
          ) {
            success
            message
            log {
              staffName
              type
              timestamp
              checkinMethod
              manualVerifiedBy
              manualReason
            }
          }
        }
      `, {
        staffId: manualForm.targetStaffId,
        type: attendanceType,
        reason: manualForm.reason.trim(),
        verifierName: manualForm.verifierName.trim() || currentStaffName
      });

      if (res?.manualOverrideAttendance?.success) {
        setUiNotice({
          type: 'success',
          text: res.manualOverrideAttendance.message
        });
        setManualForm({ targetStaffId: '', reason: '', verifierName: currentStaffName || 'Nhân viên tổ chức hiện trường' });
        setFailedAttempts(0);
        await refreshAttendanceStatus();
      }
    } catch (err) {
      setUiNotice({
        type: 'error',
        text: 'Lỗi xác nhận điểm danh tay: ' + err.message
      });
    } finally {
      setManualSubmitting(false);
    }
  };

  // ── GỬI KHIẾU NẠI ĐIỀU CHỈNH CHẤM CÔNG CỦA NHÂN VIÊN ──
  const handleSendComplaint = async (e) => {
    e.preventDefault();
    setUiNotice(null);
    if (!complaintReason.trim() || !complaintModal) {
      setUiNotice({
        type: 'warning',
        text: 'Vui lòng nhập nội dung khiếu nại.'
      });
      return;
    }
    setSubmittingComplaint(true);
    try {
      const res = await fetchGraphQL(`
        mutation SubmitComplaint($input: AttendanceComplaintInput!) {
          submitAttendanceComplaint(input: $input) {
            success
            message
          }
        }
      `, {
        input: {
          attendanceId: complaintModal.id,
          reason: complaintReason.trim()
        }
      });
      if (res?.submitAttendanceComplaint?.success) {
        setUiNotice({
          type: 'success',
          text: res.submitAttendanceComplaint.message
        });
        setComplaintModal(null);
        setComplaintReason('');
      }
    } catch (err) {
      setUiNotice({
        type: 'error',
        text: 'Lỗi gửi khiếu nại: ' + err.message
      });
    } finally {
      setSubmittingComplaint(false);
    }
  };

  return (
    <div className="aurora-panel" style={{ textAlign: 'center', padding: '24px 20px', maxWidth: 620, margin: '0 auto' }}>

      {/* ── BỘ ĐIỀU HƯỚNG 3 PHÂN HỆ CHẤM CÔNG CHUẨN ── */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 18 }}>
        <button
          className={`btn ${activeTab === 'ATTENDANCE' ? '' : 'outline'}`}
          style={{ padding: '8px 16px', fontSize: '0.84rem', fontWeight: 600 }}
          onClick={() => { setActiveTab('ATTENDANCE'); setResult(null); setUiNotice(null); }}
        >
          <ScanFace size={16} /> Chấm Công Khuôn Mặt
        </button>

        <button
          className={`btn ${activeTab === 'MANUAL' ? '' : 'outline'}`}
          style={{ padding: '8px 16px', fontSize: '0.84rem', fontWeight: 600, borderColor: activeTab === 'MANUAL' ? '#F59E0B' : undefined }}
          onClick={() => { setActiveTab('MANUAL'); setResult(null); setUiNotice(null); }}
        >
          <Wrench size={16} /> Điểm Danh Dự Phòng
        </button>

        <button
          className={`btn ${activeTab === 'HISTORY' ? '' : 'outline'}`}
          style={{ padding: '8px 16px', fontSize: '0.84rem', fontWeight: 600 }}
          onClick={() => { setActiveTab('HISTORY'); setResult(null); setUiNotice(null); }}
        >
          <Clock size={16} /> Lịch Sử Chấm Công
        </button>
      </div>

      {/* ── THÔNG BÁO INLINE TOÀN BỘ HỆ THỐNG (THAY CHO ALERT) ── */}
      {uiNotice && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 8,
          marginBottom: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          background: uiNotice.type === 'error' ? 'rgba(239, 68, 68, 0.15)' :
            uiNotice.type === 'success' ? 'rgba(16, 185, 129, 0.15)' :
              uiNotice.type === 'warning' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(56, 189, 248, 0.15)',
          border: `1px solid ${uiNotice.type === 'error' ? '#EF4444' : uiNotice.type === 'success' ? '#10B981' : uiNotice.type === 'warning' ? '#F59E0B' : '#38BDF8'}`,
          color: uiNotice.type === 'error' ? '#FCA5A5' : uiNotice.type === 'success' ? '#6EE7B7' : uiNotice.type === 'warning' ? '#FDE68A' : '#BAE6FD',
          fontSize: '0.82rem',
          fontWeight: 600,
          textAlign: 'left'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {uiNotice.type === 'error' && <XCircle size={16} />}
            {uiNotice.type === 'success' && <CheckCircle size={16} />}
            {uiNotice.type === 'warning' && <AlertTriangle size={16} />}
            {uiNotice.type === 'info' && <Info size={16} />}
            <span>{uiNotice.text}</span>
          </div>
          <button
            onClick={() => setUiNotice(null)}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 4, display: 'flex' }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: CHẤM CÔNG NHẬN DIỆN KHUÔN MẶT */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'ATTENDANCE' && (
        <>
          {/* ── THÔNG TIN CA LÀM VIỆC ĐƯỢC PHÂN CÔNG HÔM NAY ── */}
          <div style={{
            background: 'var(--ground)',
            border: '1px solid #334155',
            borderRadius: 12,
            padding: '12px 16px',
            marginBottom: 14,
            textAlign: 'left',
            color: '#e2e8f0'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '0.86rem', fontWeight: 600, color: '#38BDF8', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={15} /> CA LÀM HÔM NAY: {todayShift ? todayShift.viTri : 'Không có ca trực'}
              </span>
              <span style={{
                fontSize: '0.74rem',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: 6,
                background: faceApprovalStatus === 'APPROVED' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(234, 179, 8, 0.2)',
                color: faceApprovalStatus === 'APPROVED' ? '#34D399' : '#FCD34D'
              }}>
                Hồ sơ mặt: {
                  faceApprovalStatus === 'APPROVED' ? 'Đã duyệt' :
                    (faceApprovalStatus === 'PENDING' || faceApprovalStatus === 'PENDING_APPROVAL') ? 'Chờ Nhân sự duyệt' :
                      faceApprovalStatus === 'REJECTED' ? 'Bị từ chối' :
                        faceApprovalStatus === 'RE_ENROLL_REQUIRED' ? 'Cần đăng ký lại' : 'Chưa đăng ký'
                }
              </span>
            </div>

            {todayShift ? (
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.5 }}>
                • Sự kiện: <strong style={{ color: '#fff' }}>{todayShift.eventTitle}</strong> ({todayShift.eventLocation})<br />
                • Thời gian ca: {new Date(todayShift.gioVao).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} – {new Date(todayShift.gioRa).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}<br />
                • Trạng thái hiện tại: {
                  hasCheckedOut ? <strong style={{ color: '#34D399' }}>Đã hoàn thành ca (Ra lúc {checkOutTimeStr})</strong> :
                    hasCheckedIn ? <strong style={{ color: '#60A5FA' }}>Đang trong ca (Vào lúc {checkInTimeStr})</strong> :
                      <strong style={{ color: '#FCD34D' }}>Chưa vào ca</strong>
                }
              </div>
            ) : (
              <div style={{ fontSize: '0.78rem', color: '#f87171' }}>
                Hôm nay bạn chưa có ca làm việc nào được phân công trong hệ thống.
              </div>
            )}
          </div>

          {/* ── B. KHUNG CAM KẾT & ĐỒNG Ý DỮ LIỆU SINH TRẮC HỌC ── */}
          <div style={{
            background: 'var(--ground)',
            border: '1px solid var(--border-default)',
            borderRadius: 12,
            padding: '14px 16px',
            marginBottom: 14,
            textAlign: 'left',
            boxShadow: 'none'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: '#38BDF8', fontSize: '0.86rem' }}>
                <ShieldCheck size={17} /> Chính sách bảo vệ dữ liệu sinh trắc học
              </div>
              {isEnrolled && (
                <button
                  type="button"
                  onClick={() => setConfirmRevokeModal(true)}
                  style={{
                    background: 'none',
                    border: '1px solid #EF4444',
                    color: '#EF4444',
                    fontSize: '0.7rem',
                    padding: '2px 8px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                  title="Xóa vĩnh viễn vector khuôn mặt theo quy định pháp lý"
                >
                  Rút lại sự đồng ý &amp; Xóa vector
                </button>
              )}
            </div>

            <div style={{ fontSize: '0.78rem', color: '#F8FAFC', lineHeight: 1.6, marginBottom: 10 }}>
              • <strong>Căn cứ pháp lý:</strong> Tuân thủ Luật Bảo vệ dữ liệu cá nhân năm 2025 và Nghị định bảo vệ dữ liệu cá nhân.<br />
              • <strong>Nguyên tắc lưu trữ:</strong> Hệ thống <strong>chỉ lưu vector đặc trưng toán học 128 chiều</strong> đã được mã hóa bảo mật, <strong>tuyệt đối không lưu trữ ảnh khuôn mặt gốc</strong> trên máy chủ.<br />
              • <strong>Mục đích:</strong> Chỉ phục vụ xác thực chấm công vào/tan ca 1:1 và đảm bảo an ninh vận hành sự kiện.<br />
              • <strong>Quyền thu hồi:</strong> Nhân viên có quyền rút lại sự đồng ý bất kỳ lúc nào; dữ liệu vector sẽ tự động bị xóa vĩnh viễn khi nghỉ việc hoặc khi hết hợp đồng.
            </div>

            {!isEnrolled && (
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                cursor: 'pointer',
                background: 'var(--canvas)',
                color: 'var(--text-headline)',
                padding: '12px 14px',
                borderRadius: 8,
                border: '1px solid var(--border-default)',
                marginTop: 8
              }}>
                <input
                  type="checkbox"
                  checked={faceConsentAgreed}
                  onChange={e => setFaceConsentAgreed(e.target.checked)}
                  style={{ width: 20, height: 20, cursor: 'pointer', accentColor: '#0284C7' }}
                />
                <span style={{ fontSize: '0.84rem', color: '#FFFFFF', fontWeight: 600, lineHeight: 1.4 }}>
                  Tôi tự nguyện đồng ý cho Lumina EMS thu thập &amp; mã hóa vector khuôn mặt phục vụ chấm công ca làm việc.
                </span>
              </label>
            )}
          </div>

          {/* ── C. ĐỐI CHIẾU VỊ TRÍ HIỆN TRƯỜNG GPS & NÚT GỬI YÊU CẦU DUYỆT NGOÀI KHU VỰC ── */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            marginBottom: 12
          }}>
            <div style={{
              fontSize: '0.78rem',
              padding: '8px 14px',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: gpsDistance !== null && gpsDistance <= 500 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              border: `1px solid ${gpsDistance !== null && gpsDistance <= 500 ? '#10B981' : '#EF4444'}`,
              color: gpsDistance !== null && gpsDistance <= 500 ? '#10B981' : '#EF4444',
              fontWeight: 600
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={15} />
                {gpsDistance !== null ? (
                  gpsDistance <= 500
                    ? `Trong khu vực sự kiện hợp lệ (Cách hiện trường ${gpsDistance} m)`
                    : `Ngoài khu vực sự kiện (Cách hiện trường ${gpsDistance} m — Bán kính cho phép: 500 m)`
                ) : 'Đang xác định khoảng cách tới hiện trường sự kiện...'}
              </div>

              {gpsDistance !== null && gpsDistance > 500 && (
                <button
                  type="button"
                  onClick={() => setOutOfZoneModal(true)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 6,
                    background: '#EF4444',
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: 'none'
                  }}
                >
                  Gửi yêu cầu duyệt ngoài khu vực
                </button>
              )}
            </div>

            {gpsDistance !== null && gpsDistance > 500 && (
              <div style={{ fontSize: '0.74rem', color: '#FDE68A', textAlign: 'left', lineHeight: 1.4 }}>Vị trí ngoài bán kính sự kiện ({gpsDistance} m &gt; 500 m): Hệ thống <strong>vẫn ghi nhận điểm danh bình thường</strong> và gắn cờ <strong>OUT_OF_RANGE</strong> để người có quyền kiểm tra.
              </div>
            )}
          </div>

          {/* ── C. CHỌN LOẠI CHẤM CÔNG (VÀO CA / TAN CA) ── */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 12 }}>
            <button
              type="button"
              className="btn"
              disabled={hasCheckedIn}
              onClick={() => { setAttendanceType('CHECK_IN'); setResult(null); setUiNotice(null); }}
              style={{
                flex: 1,
                padding: '9px 12px',
                fontSize: '0.84rem',
                fontWeight: 600,
                justifyContent: 'center',
                background: attendanceType === 'CHECK_IN' && !hasCheckedIn ? '#059669' : '#334155',
                color: hasCheckedIn ? '#94a3b8' : '#fff',
                opacity: hasCheckedIn ? 0.6 : 1,
                cursor: hasCheckedIn ? 'not-allowed' : 'pointer'
              }}
            >
              <LogIn size={15} /> {hasCheckedIn ? `Đã Vào Ca (${checkInTimeStr})` : 'Vào Ca (Check-in)'}
            </button>

            <button
              type="button"
              className="btn"
              disabled={!hasCheckedIn || hasCheckedOut}
              onClick={() => { setAttendanceType('CHECK_OUT'); setResult(null); setUiNotice(null); }}
              style={{
                flex: 1,
                padding: '9px 12px',
                fontSize: '0.84rem',
                fontWeight: 600,
                justifyContent: 'center',
                background: attendanceType === 'CHECK_OUT' && hasCheckedIn && !hasCheckedOut ? '#D97706' : '#334155',
                color: (!hasCheckedIn || hasCheckedOut) ? '#94a3b8' : '#fff',
                opacity: (!hasCheckedIn || hasCheckedOut) ? 0.6 : 1,
                cursor: (!hasCheckedIn || hasCheckedOut) ? 'not-allowed' : 'pointer'
              }}
            >
              <LogOut size={15} /> {hasCheckedOut ? `Đã Tan Ca (${checkOutTimeStr})` : 'Tan Ca (Check-out)'}
            </button>
          </div>

          {/* ── KHUNG WEBCAM & HIỂN THỊ TIẾN TRÌNH CAMERA ── */}
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: 480,
            height: 330,
            margin: '0 auto',
            borderRadius: 14,
            overflow: 'hidden',
            background: '#09090b',
            border: `2px solid ${enrolling ? frameFeedback.boxColor : '#3b82f6'}`,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)'
          }}>
            {!loaded && (
              <div style={{
                position: 'absolute', inset: 0,
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                background: '#0F172A', color: '#94a3b8', gap: 10,
                zIndex: 30
              }}>
                <RefreshCw className="spin" size={28} color="#38BDF8" />
                <span style={{ fontSize: '0.86rem', fontWeight: 600, color: '#fff' }}>{modelLoadingStage}</span>
              </div>
            )}

            {loadingError && (
              <div style={{
                position: 'absolute', inset: 0,
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                background: '#0F172A', padding: 20, textAlign: 'center',
                zIndex: 30
              }}>
                <AlertTriangle size={32} color="#EF4444" style={{ marginBottom: 8 }} />
                <div style={{ color: '#F87171', fontSize: '0.82rem', marginBottom: 12 }}>{loadingError}</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {!loaded && (
                    <button
                      type="button"
                      className="btn outline"
                      onClick={() => { resetFaceModelsCache(); initFaceModels(); }}
                      style={{ fontSize: '0.8rem' }}
                    >
                      Tải Lại Mô Hình
                    </button>
                  )}
                  <button type="button" className="btn outline" onClick={startCamera} style={{ fontSize: '0.8rem' }}>
                    Thử Lại Camera
                  </button>
                </div>
              </div>
            )}

            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%', height: '100%', objectFit: 'cover',
                transform: 'scaleX(-1)' // Gương phản chiếu tự nhiên
              }}
            />
            <canvas
              ref={canvasRef}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
            />

            {/* HUD HƯỚNG DẪN THỜI GIAN THỰC KHI ĐĂNG KÝ KHUÔN MẶT (4 KHUNG HÌNH) */}
            {enrolling && enrollStep >= 1 && enrollStep <= 4 && (
              <div style={{
                position: 'absolute', top: 10, left: 10, right: 10,
                display: 'flex', flexDirection: 'column', gap: 6,
                zIndex: 20
              }}>
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  background: 'rgba(15, 23, 42, 0.88)', padding: '6px 12px',
                  borderRadius: 8, border: `1px solid ${frameFeedback.boxColor}`
                }}>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                    {[
                      { s: 1, label: 'Khung 1' },
                      { s: 2, label: 'Khung 2' },
                      { s: 3, label: 'Khung 3' },
                      { s: 4, label: 'Khung 4' }
                    ].map(item => (
                      <span key={item.s} style={{
                        padding: '2px 7px', borderRadius: 4,
                        background: enrollStep > item.s ? '#059669' : enrollStep === item.s ? '#38BDF8' : '#334155',
                        color: '#fff', fontSize: '0.7rem', fontWeight: 600
                      }}>
                        {enrollStep > item.s ? `✓ ${item.label}` : item.label}
                      </span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.74rem', color: frameFeedback.boxColor, fontWeight: 600 }}>
                      {frameFeedback.progress}% ({frameFeedback.validCount}/3)
                    </span>
                    <div style={{ width: 38, height: 6, background: '#334155', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ width: `${frameFeedback.progress}%`, height: '100%', background: frameFeedback.boxColor, transition: 'width 0.15s ease' }} />
                    </div>
                  </div>
                </div>

                <div style={{
                  background: 'rgba(0, 0, 0, 0.85)',
                  padding: '7px 12px',
                  borderRadius: 8,
                  borderLeft: `4px solid ${frameFeedback.boxColor}`,
                  color: '#FFFFFF',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8
                }}>
                  <span>{frameFeedback.reason}</span>
                  {manualCaptureReady && (
                    <button
                      type="button"
                      onClick={handleManualCaptureStep}
                      style={{
                        padding: '4px 10px',
                        background: '#10B981',
                        border: 'none',
                        borderRadius: 6,
                        color: '#fff',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >Chụp khung {enrollStep}/4
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Overlay hoàn tất / gửi server */}
            {enrollStep === 5 && (
              <div style={{
                position: 'absolute', inset: 0,
                background: 'rgba(15, 23, 42, 0.9)',
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                padding: 20, gap: 12, zIndex: 25
              }}>
                <RefreshCw className="spin" size={36} color="#38BDF8" />
                <span style={{ color: '#fff', fontWeight: 600, fontSize: '0.94rem', textAlign: 'center' }}>
                  {scanPrompt || 'Đang mã hóa vector 128 chiều và gửi hồ sơ...'}
                </span>
              </div>
            )}

            {/* Overlay quét chấm công */}
            {scanning && (
              <div style={{
                position: 'absolute', inset: 0,
                background: 'rgba(15, 23, 42, 0.88)',
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                padding: 20, gap: 12, zIndex: 25
              }}>
                <RefreshCw className="spin" size={36} color="var(--daylight)" />
                <span style={{ color: '#fff', fontWeight: 600, fontSize: '0.94rem', textAlign: 'center' }}>
                  {scanPrompt || 'Đang nhận diện khuôn mặt và kiểm tra ca...'}
                </span>
              </div>
            )}

            {/* Hướng dẫn thời gian thực khi không đăng ký / không quét */}
            {!enrolling && !scanning && (
              <div style={{
                position: 'absolute', bottom: 10, left: 10, right: 10,
                background: 'rgba(0, 0, 0, 0.75)', padding: '6px 10px',
                borderRadius: 8, fontSize: '0.74rem', color: frameFeedback.boxColor === '#10B981' ? '#34D399' : '#e2e8f0',
                textAlign: 'center', fontWeight: 600
              }}>
                {frameFeedback.reason || 'Hướng dẫn: Đứng thẳng trước camera, đủ sáng, không đeo khẩu trang/kính râm.'}
              </div>
            )}
          </div>

          {/* ── THANH ĐỘ KHỚP KHUÔN MẶT THỜI GIAN THỰC ── */}
          {!enrolling && isEnrolled && faceApprovalStatus === 'APPROVED' && (
            <div style={{
              maxWidth: 480, margin: '10px auto 0', padding: '10px 14px', borderRadius: 10,
              background: matchPreview ? (matchPreview.passed ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)') : 'rgba(100, 116, 139, 0.12)',
              border: `1px solid ${matchPreview ? (matchPreview.passed ? '#10B981' : '#EF4444') : '#475569'}`,
              textAlign: 'left'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', fontWeight: 600, marginBottom: 6 }}>
                <span style={{ color: '#e2e8f0' }}>Độ khớp với hồ sơ đã duyệt</span>
                <span style={{ color: matchPreview ? (matchPreview.passed ? '#34D399' : '#F87171') : '#94a3b8' }}>
                  {matchPreview ? `${matchPreview.similarity}%` : '—'} <span style={{ color: '#94a3b8', fontWeight: 600 }}>(yêu cầu ≥ {matchPreview?.minSimilarity ?? 89}%)</span>
                </span>
              </div>
              <div style={{ position: 'relative', height: 8, background: '#334155', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  width: `${Math.min(100, Math.max(0, matchPreview?.similarity || 0))}%`, height: '100%',
                  background: matchPreview?.passed ? '#10B981' : '#EF4444', transition: 'width 0.25s ease'
                }} />
                <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${matchPreview?.minSimilarity ?? 89}%`, width: 2, background: '#FCD34D' }} />
              </div>
              <div style={{ fontSize: '0.74rem', marginTop: 6, color: matchPreview?.passed ? '#6EE7B7' : '#FCA5A5' }}>
                {!matchPreview
                  ? 'Đưa khuôn mặt vào khung hướng dẫn để hệ thống đo độ khớp…'
                  : matchPreview.passed
                    ? '✓ Đạt ngưỡng — Bạn có thể bấm nút xác nhận điểm danh.'
                    : '✗ Chưa đạt ngưỡng — Nút xác nhận bị khóa. Hãy nhìn thẳng, đủ sáng, bỏ kính/khẩu trang và giữ yên.'}
              </div>
            </div>
          )}

          {/* Nút bật/tắt chế độ chẩn đoán khi đăng ký */}
          {enrolling && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, padding: '0 4px' }}>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                {manualCaptureReady ? 'Đã qua 10s: Bạn có thể bấm "Chụp thủ công góc này".' : `Đang tự động quét (${stepSecondsElapsed}s)...`}
              </span>
              <button
                type="button"
                onClick={() => setDiagnosticMode(!diagnosticMode)}
                style={{
                  background: 'none', border: 'none',
                  color: diagnosticMode ? '#38BDF8' : '#64748B',
                  fontSize: '0.72rem', cursor: 'pointer', textDecoration: 'underline'
                }}
              >
                {diagnosticMode ? '✕ Tắt chẩn đoán' : 'Bật chẩn đoán'}
              </button>
            </div>
          )}

          {/* Bảng chẩn đoán chi tiết */}
          {enrolling && diagnosticMode && (
            <div style={{
              marginTop: 6, padding: '8px 12px', borderRadius: 8,
              background: '#0F172A', border: '1px dashed #38BDF8',
              fontSize: '0.72rem', color: '#94A3B8', textAlign: 'left'
            }}>
              <div>• Số mặt phát hiện: <strong style={{ color: '#fff' }}>{frameFeedback.metrics.faceCount}</strong></div>
              <div>• Tỷ lệ kích thước: <strong style={{ color: '#fff' }}>{frameFeedback.metrics.faceRatio}%</strong> (Chuẩn: 18% - 75%)</div>
              <div>• Độ sáng trung bình: <strong style={{ color: '#fff' }}>{frameFeedback.metrics.brightness}/255</strong> (Chuẩn: 35 - 240)</div>
              <div>• Tỷ lệ góc quay Yaw: <strong style={{ color: '#fff' }}>{frameFeedback.metrics.yawRatio}</strong></div>
              <div>• Lý do đánh giá: <strong style={{ color: frameFeedback.boxColor }}>{frameFeedback.reason}</strong></div>
              <div>• Khung hợp lệ: <strong style={{ color: '#10B981' }}>{frameFeedback.validCount}/5</strong> (cửa sổ trượt 8 khung)</div>
            </div>
          )}

          {/* ── THÔNG BÁO KẾT QUẢ ĐĂNG KÝ MẪU KHUÔN MẶT ── */}
          {enrollMsg && (
            <div style={{
              marginTop: 12, padding: '10px 14px', borderRadius: 8,
              background: enrollMsg.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              border: `1px solid ${enrollMsg.success ? '#10B981' : '#EF4444'}`,
              color: enrollMsg.success ? '#34D399' : '#F87171',
              fontSize: '0.82rem', textAlign: 'left'
            }}>
              {enrollMsg.text}
            </div>
          )}

          {/* ── KẾT QUẢ CHẤM CÔNG (HIỂN THỊ RÕ RÀNG THÂN THIỆN) ── */}
          {result && (
            <div style={{
              marginTop: 14,
              padding: '14px 16px',
              borderRadius: 10,
              background: result.success ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
              border: `1px solid ${result.success ? '#10B981' : '#EF4444'}`,
              textAlign: 'left'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.94rem', fontWeight: 600, color: result.success ? '#10B981' : '#EF4444', marginBottom: 6 }}>
                {result.success ? <CheckCircle size={20} /> : <XCircle size={20} />}
                {result.message}
              </div>

              {result.isOutOfZone && (
                <div style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    onClick={() => setOutOfZoneModal(true)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 6,
                      background: '#EF4444',
                      color: '#FFFFFF',
                      border: 'none',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      boxShadow: 'none'
                    }}
                  >
                    <AlertOctagon size={14} /> Gửi yêu cầu duyệt chấm công ngoài khu vực
                  </button>
                </div>
              )}

              {result.success && (
                <div style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                  <div>• Nhân sự: <strong style={{ color: '#fff' }}>{result.staffName || currentStaffName}</strong> ({result.type === 'CHECK_IN' ? 'Vào ca' : 'Tan ca'})</div>
                  <div>• Ca trực: <strong style={{ color: '#60A5FA' }}>{result.shiftName || 'Ca theo lịch phân công'}</strong></div>
                  <div>• Giờ máy chủ: <strong style={{ color: '#FCD34D' }}>{result.recordedTime}</strong></div>
                  <div>• Khoảng cách GPS: <strong style={{ color: result.isAbnormalLocation ? '#F59E0B' : '#38BDF8' }}>{result.gpsDistanceMeters != null ? `${result.gpsDistanceMeters} m` : 'Không có tọa độ'} ({result.locationStatus || 'Trong khu vực sự kiện'})</strong></div>
                  {result.similarity != null && (
                    <div>• Độ khớp khuôn mặt: <strong style={{ color: '#34D399' }}>{result.similarity}%</strong></div>
                  )}
                  <div>• Khoảng cách khuôn mặt (1:1 Euclid): <strong style={{ color: '#34D399' }}>{result.faceDistance != null ? `${result.faceDistance} (ngưỡng ≤ ${result.faceThreshold ?? 0.5})` : 'Đạt chuẩn 1:1'}</strong></div>
                  {Array.isArray(result.flags) && result.flags.length > 0 && (
                    <div>• Cờ kiểm toán: <strong style={{ color: '#F59E0B' }}>{result.flags.join(', ')}</strong></div>
                  )}
                  {result.isAbnormalLocation && (
                    <div style={{ color: '#FCD34D', fontSize: '0.82rem', marginTop: 3 }}>Ghi nhận: Lệch vị trí hoặc thiếu GPS — hệ thống vẫn lưu điểm danh và gắn cờ <strong>OUT_OF_RANGE</strong> để người có quyền đối soát.
                    </div>
                  )}
                  {result.isLate && (
                    <div style={{ color: '#EF4444', fontWeight: 600 }}>
                      • Trạng thái: <strong>Đi trễ {result.lateMinutes} phút</strong> (Đã cập nhật Bảng công)
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── CẢNH BÁO KHI THỬ CHẤM CÔNG THẤT BẠI 3 LẦN ── */}
          {failedAttempts >= 3 && (
            <div style={{
              marginTop: 12, padding: '12px 14px', borderRadius: 8,
              background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #EF4444',
              textAlign: 'left', color: '#FCA5A5', fontSize: '0.82rem'
            }}>
              <div style={{ fontWeight: 600, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertOctagon size={16} color="#EF4444" /> Đã vượt quá 3 lần quét khuôn mặt không thành công!
              </div>
              <div>Hệ thống khuyến nghị bạn sử dụng phương thức <strong>Điểm danh dự phòng có Trưởng ca xác nhận</strong> để không ảnh hưởng đến giờ vào ca.</div>
              <button
                type="button"
                className="btn"
                onClick={() => { setActiveTab('MANUAL'); setUiNotice(null); }}
                style={{
                  marginTop: 10, padding: '6px 12px', fontSize: '0.78rem',
                  background: '#F59E0B', color: '#000', fontWeight: 600
                }}
              >
                <Wrench size={14} /> Chuyển sang Điểm Danh Dự Phòng Ngay
              </button>
            </div>
          )}

          {/* ── NÚT HÀNH ĐỘNG CHÍNH ── */}
          <div style={{ marginTop: 16 }}>
            {!isEnrolled ? (
              <button
                className="btn"
                onClick={startMultiAngleEnrollment}
                disabled={!loaded || enrolling || !faceConsentAgreed}
                style={{
                  width: '100%',
                  padding: '12px 20px',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                  justifyContent: 'center',
                  background: (loaded && faceConsentAgreed) ? '#2563EB' : '#475569',
                  color: '#fff',
                  cursor: (loaded && faceConsentAgreed) ? 'pointer' : 'not-allowed'
                }}
              >
                {enrolling ? <RefreshCw className="spin" size={18} /> : <ScanFace size={18} />}
                {!loaded ? 'Đang tải mô hình…' : 'Đăng Ký Khuôn Mặt (Chụp 4 Khung Hình)'}
              </button>
            ) : (faceApprovalStatus === 'PENDING' || faceApprovalStatus === 'PENDING_APPROVAL') ? (
              <div style={{
                background: 'rgba(234, 179, 8, 0.1)',
                border: '1px solid #EAB308',
                color: '#FEF08A',
                padding: '12px 16px',
                borderRadius: 8,
                fontSize: '0.84rem',
                fontWeight: 600
              }}>Hồ sơ khuôn mặt đang ở trạng thái Chờ duyệt (PENDING) bởi Phòng Nhân sự. Vui lòng chờ Nhân sự duyệt trước khi điểm danh.
              </div>
            ) : faceApprovalStatus === 'REJECTED' || faceApprovalStatus === 'RE_ENROLL_REQUIRED' ? (
              <button
                className="btn"
                onClick={startMultiAngleEnrollment}
                disabled={!loaded || enrolling}
                style={{
                  width: '100%',
                  padding: '12px 20px',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                  justifyContent: 'center',
                  background: '#DC2626',
                  color: '#fff'
                }}
              >
                <RefreshCw size={18} /> Đăng Ký Lại Khuôn Mặt (Chụp 4 Khung Hình)
              </button>
            ) : (
              <button
                className="btn"
                onClick={handleCheckInNow}
                disabled={!loaded || scanning || (!canCheckIn && !canCheckOut) || !matchPreview?.passed}
                style={{
                  width: '100%',
                  padding: '13px 24px',
                  fontSize: '0.94rem',
                  fontWeight: 600,
                  justifyContent: 'center',
                  background: ((!canCheckIn && !canCheckOut) || !matchPreview?.passed)
                    ? '#475569'
                    : attendanceType === 'CHECK_IN'
                      ? '#059669'
                      : '#D97706',
                  color: '#fff',
                  cursor: ((!canCheckIn && !canCheckOut) || !matchPreview?.passed) ? 'not-allowed' : 'pointer',
                  boxShadow: ((!canCheckIn && !canCheckOut) || !matchPreview?.passed) ? 'none' : '0 4px 16px rgba(16, 185, 129, 0.3)'
                }}
              >
                {scanning ? <RefreshCw className="spin" size={18} /> : <ScanFace size={18} />}
                {hasCheckedOut
                  ? 'Đã Hoàn Thành Ca Trực Hôm Nay'
                  : (!canCheckIn && !canCheckOut)
                    ? (todayShift ? 'Chưa thể điểm danh cho ca này' : 'Hôm nay chưa có ca trực được phân công')
                    : !matchPreview?.passed
                      ? `Độ khớp chưa đạt ${matchPreview?.minSimilarity ?? 89}% — Chưa thể xác nhận`
                      : attendanceType === 'CHECK_IN'
                        ? `Xác Nhận Điểm Danh Vào Ca (Khớp ${matchPreview.similarity}%)`
                        : `Xác Nhận Điểm Danh Tan Ca (Khớp ${matchPreview.similarity}%)`}
              </button>
            )}
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: ĐIỂM DANH DỰ PHÒNG XÁC NHẬN TAY (TRƯỞNG CA XÁC NHẬN) */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'MANUAL' && (
        <div style={{ textAlign: 'left', padding: '18px 20px', borderRadius: 12, background: 'rgba(245, 158, 11, 0.08)', border: '1px solid #F59E0B' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#F59E0B', fontWeight: 600, fontSize: '0.94rem', marginBottom: 6 }}>
            <Wrench size={18} /> ĐIỂM DANH DỰ PHÒNG TẠI HIỆN TRƯỜNG
          </div>
          <p style={{ fontSize: '0.8rem', color: '#cbd5e1', margin: '0 0 14px', lineHeight: 1.5 }}>
            Áp dụng khi điện thoại nhân sự bị hỏng camera, lỗi nhận diện hoặc sự cố kỹ thuật tại hiện trường. Bắt buộc có lý do minh bạch và người xác nhận để ghi nhận vào Bảng công với nhãn <strong>"Chấm thủ công"</strong> báo cho HR.
          </p>

          <form onSubmit={handleManualOverride}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: 4 }}>
                Chọn nhân sự cần Nhân viên tổ chức xác nhận tay (*):
              </label>
              <select
                className="form-control"
                value={manualForm.targetStaffId}
                onChange={e => setManualForm({ ...manualForm, targetStaffId: e.target.value })}
                required
                style={{ background: '#1e293b', color: '#fff', fontSize: '0.84rem' }}
              >
                <option value="">-- Chọn nhân sự bị lỗi nhận diện khuôn mặt --</option>
                {manualStaffList.map(st => (
                  <option key={st.id} value={st.id}>
                    {st.fullname || st.username} (@{st.username} • {st.role})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
              <button
                type="button"
                className="btn"
                onClick={() => setAttendanceType('CHECK_IN')}
                style={{
                  flex: 1,
                  background: attendanceType === 'CHECK_IN' ? '#10B981' : '#334155',
                  color: '#fff', fontSize: '0.8rem', fontWeight: 600
                }}
              >
                Vào Ca
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setAttendanceType('CHECK_OUT')}
                style={{
                  flex: 1,
                  background: attendanceType === 'CHECK_OUT' ? '#F59E0B' : '#334155',
                  color: '#fff', fontSize: '0.8rem', fontWeight: 600
                }}
              >
                Tan Ca
              </button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: 4 }}>
                Trưởng ca / Người xác nhận tại hiện trường (*):
              </label>
              <input
                className="form-control"
                value={manualForm.verifierName}
                onChange={e => setManualForm({ ...manualForm, verifierName: e.target.value })}
                placeholder="Nhập họ tên Trưởng ca / Giám sát hiện trường"
                required
                style={{ background: '#0f172a', color: '#fff', fontSize: '0.84rem' }}
              />
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: 4 }}>
                Lý do điểm danh dự phòng (*):
              </label>
              <textarea
                className="form-control"
                rows={3}
                value={manualForm.reason}
                onChange={e => setManualForm({ ...manualForm, reason: e.target.value })}
                placeholder="Ví dụ: Camera điện thoại nhân sự bị hỏng; Trưởng ca đã đối chiếu thẻ nhân sự thực tế tại cổng."
                required
                style={{ background: '#0f172a', color: '#fff', fontSize: '0.84rem' }}
              />
            </div>

            <button
              type="submit"
              className="btn"
              disabled={manualSubmitting}
              style={{
                width: '100%',
                padding: '11px 16px',
                background: '#D97706',
                color: '#fff',
                fontWeight: 600,
                fontSize: '0.88rem',
                justifyContent: 'center'
              }}
            >
              {manualSubmitting ? <RefreshCw className="spin" size={16} /> : <CheckCircle size={16} />}
              Xác Nhận Điểm Danh Dự Phòng
            </button>
          </form>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: LỊCH SỬ ĐIỂM DANH CÁ NHÂN & GỬI KHIẾU NẠI */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'HISTORY' && (
        <div style={{ textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#fff' }}>LỊCH SỬ CHẤM CÔNG CỦA BẠN
            </span>
            <button className="btn outline" onClick={loadMyHistory} style={{ fontSize: '0.74rem', padding: '4px 10px' }}>
              <RefreshCw size={12} /> Làm mới
            </button>
          </div>

          {loadingHistory ? (
            <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}>
              <RefreshCw className="spin" size={24} style={{ marginBottom: 6 }} />
              <div>Đang tải bảng công...</div>
            </div>
          ) : historyRecords.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8', background: 'rgba(30, 41, 59, 0.5)', borderRadius: 10 }}>
              Chưa có bản ghi chấm công nào.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 420, overflowY: 'auto' }}>
              {historyRecords.map((rec) => (
                <div
                  key={rec.id}
                  style={{
                    background: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: 10,
                    padding: '10px 14px',
                    fontSize: '0.8rem',
                    color: '#e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: rec.type === 'CHECK_IN' ? '#10B981' : '#F59E0B' }}>
                      {rec.type === 'CHECK_IN' ? '▶ VÀO CA' : '■ TAN CA'}: {rec.time} ({rec.date})
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                      • Ca: <strong>{rec.shiftName}</strong> — {rec.eventTitle}<br />
                      • Nguồn: <strong style={{ color: rec.isManual ? '#F59E0B' : '#38BDF8' }}>{rec.source}</strong><br />
                      • Vị trí: {rec.location}
                    </div>
                    {rec.isLate && (
                      <span style={{ color: '#EF4444', fontSize: '0.72rem', fontWeight: 600 }}>
                        • Đi trễ {rec.lateMinutes} phút
                      </span>
                    )}
                  </div>

                  <button
                    className="btn outline"
                    onClick={() => { setComplaintModal(rec); setComplaintReason(''); }}
                    style={{ fontSize: '0.72rem', padding: '4px 8px', color: '#38BDF8', borderColor: '#38BDF8' }}
                  >
                    Khiếu nại / Điều chỉnh
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Modal Khiếu Nại Điều Chỉnh */}
          {complaintModal && (
            <div style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.7)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: 9999, padding: 20
            }}>
              <div style={{ background: '#0F172A', border: '1px solid #38BDF8', borderRadius: 12, padding: 20, maxWidth: 440, width: '100%', textAlign: 'left' }}>
                <div style={{ fontWeight: 600, color: '#38BDF8', fontSize: '0.94rem', marginBottom: 8 }}>GỬI KHIẾU NẠI ĐIỀU CHỈNH CHẤM CÔNG
                </div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: 12 }}>
                  Bản ghi: <strong>{complaintModal.type}</strong> lúc {complaintModal.time} ({complaintModal.date}) - Ca: {complaintModal.shiftName}
                </div>

                <form onSubmit={handleSendComplaint}>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', marginBottom: 4 }}>
                    Lý do khiếu nại và giờ đề xuất (*):
                  </label>
                  <textarea
                    className="form-control"
                    rows={4}
                    value={complaintReason}
                    onChange={e => setComplaintReason(e.target.value)}
                    placeholder="Ví dụ: Thiết bị mạng tại hiện trường chập chờn khiến chấm công bị chậm 5 phút. Kính nhờ HR điều chỉnh lại giờ vào đúng thực tế lúc 08:00."
                    required
                    style={{ background: '#1e293b', color: '#fff', fontSize: '0.84rem', marginBottom: 12 }}
                  />

                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn outline"
                      onClick={() => setComplaintModal(null)}
                      style={{ fontSize: '0.8rem' }}
                    >
                      Hủy Bỏ
                    </button>
                    <button
                      type="submit"
                      className="btn"
                      disabled={submittingComplaint}
                      style={{ fontSize: '0.8rem', background: '#38BDF8', color: '#000', fontWeight: 600 }}
                    >
                      {submittingComplaint ? <RefreshCw className="spin" size={14} /> : <Send size={14} />}
                      Gửi Lên HR
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ── YÊU CẦU CHẤM CÔNG NGOÀI KHU VỰC CỦA TÔI ── */}
          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#F59E0B', display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertOctagon size={16} /> YÊU CẦU CHẤM CÔNG NGOÀI KHU VỰC ĐÃ GỬI
              </span>
              <button className="btn outline" onClick={loadMyOutOfZoneRequests} style={{ fontSize: '0.72rem', padding: '3px 8px' }}>
                <RefreshCw size={11} /> Cập nhật
              </button>
            </div>

            {myOutOfZoneRequests.length === 0 ? (
              <div style={{ fontSize: '0.76rem', color: '#64748B', fontStyle: 'italic', padding: '8px 12px', background: 'rgba(30, 41, 59, 0.4)', borderRadius: 8 }}>
                Chưa có yêu cầu duyệt chấm công ngoài khu vực nào.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {myOutOfZoneRequests.map(req => (
                  <div
                    key={req.id}
                    style={{
                      background: '#0F172A',
                      border: req.status === 'APPROVED' ? '1px solid #10B981' : req.status === 'REJECTED' ? '1px solid #EF4444' : '1px solid #F59E0B',
                      borderRadius: 8,
                      padding: '10px 14px',
                      fontSize: '0.78rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: '#fff' }}>
                        {req.type === 'CHECK_IN' ? '▶ Vào ca' : '■ Tan ca'} — {new Date(req.requestedAt).toLocaleTimeString('vi-VN')} {new Date(req.requestedAt).toLocaleDateString('vi-VN')}
                      </span>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: req.status === 'APPROVED' ? 'rgba(16, 185, 129, 0.2)' : req.status === 'REJECTED' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                          color: req.status === 'APPROVED' ? '#34D399' : req.status === 'REJECTED' ? '#F87171' : '#FBBF24'
                        }}
                      >
                        {req.status === 'APPROVED' ? '✓ Đã duyệt (Đã tính công)' : req.status === 'REJECTED' ? '✕ Từ chối' : 'Ngoài khu vực – chờ duyệt'}
                      </span>
                    </div>
                    <div style={{ color: '#94A3B8', fontSize: '0.74rem', lineHeight: 1.5 }}>
                      <div>• Khoảng cách: <strong style={{ color: '#EF4444' }}>{req.distanceMeters}m</strong> (Bán kính cho phép: {req.allowedRadiusMeters}m)</div>
                      <div>• Lý do: "{req.reason}"</div>
                      <div>• Gửi đến: <strong>{req.supervisorName}</strong></div>
                      {req.reviewedByName && (
                        <div style={{ marginTop: 4, color: req.status === 'APPROVED' ? '#34D399' : '#F87171' }}>
                          • Người duyệt: <strong>{req.reviewedByName}</strong> lúc {new Date(req.reviewedAt).toLocaleTimeString('vi-VN')} {new Date(req.reviewedAt).toLocaleDateString('vi-VN')}
                          {req.reviewNote && <span> — Ghi chú: {req.reviewNote}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL XÁC NHẬN RÚT LẠI ĐỒNG Ý & XÓA VECTOR (KHÔNG DÙNG WINDOW.CONFIRM) ── */}
      {confirmRevokeModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: 16
        }}>
          <div style={{
            background: '#0F172A',
            border: '1px solid #EF4444',
            borderRadius: 12,
            padding: 22,
            maxWidth: 440,
            width: '100%',
            textAlign: 'left',
            boxShadow: 'none'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#EF4444', fontWeight: 600, fontSize: '1rem', marginBottom: 10 }}>
              <ShieldAlert size={22} /> XÁC NHẬN XÓA VECTOR KHUÔN MẶT
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.6, marginBottom: 18 }}>
              Bạn có chắc chắn muốn <strong>rút lại sự đồng ý</strong> và <strong>xóa vĩnh viễn vector khuôn mặt 128 chiều</strong> khỏi hệ thống?
              <br /><br />
              Sau khi xóa, bạn sẽ không thể chấm công bằng khuôn mặt cho đến khi hoàn tất đăng ký lại và được HR phê duyệt.
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn outline"
                onClick={() => setConfirmRevokeModal(false)}
                style={{ fontSize: '0.84rem' }}
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                className="btn"
                onClick={executeRevokeConsent}
                style={{
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  background: '#EF4444',
                  color: '#fff'
                }}
              >
                Xác Nhận Xóa Vĩnh Viễn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL GỬI YÊU CẦU DUYỆT CHẤM CÔNG NGOÀI KHU VỰC ── */}
      {outOfZoneModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.75)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: 16
        }}>
          <div style={{
            background: '#0F172A',
            border: '1px solid #EF4444',
            borderRadius: 12,
            padding: 22,
            maxWidth: 480,
            width: '100%',
            textAlign: 'left',
            boxShadow: 'none'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#EF4444', fontWeight: 600, fontSize: '1rem', marginBottom: 8 }}>
              <AlertOctagon size={20} /> GỬI YÊU CẦU DUYỆT CHẤM CÔNG NGOÀI KHU VỰC
            </div>
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px dashed #EF4444',
              borderRadius: 8,
              padding: '10px 12px',
              fontSize: '0.8rem',
              color: '#FCA5A5',
              marginBottom: 14,
              lineHeight: 1.5
            }}>Vị trí của bạn đang ở xa hiện trường sự kiện (<strong>Cách {gpsDistance ? `${gpsDistance} m` : 'ngoài bán kính'}</strong> — Giới hạn cho phép: 500 m).
              <br />
              Theo quy định, hệ thống <strong>KHÔNG tự động ghi nhận công</strong>. Vui lòng nêu rõ lý do hợp lệ để Trưởng ca kiểm tra và phê duyệt.
            </div>

            <form onSubmit={handleSendOutOfZoneRequest}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: 4 }}>
                  Trưởng ca / Giám sát hiện trường tiếp nhận (*):
                </label>
                <input
                  className="form-control"
                  value={outOfZoneForm.supervisorName}
                  onChange={e => setOutOfZoneForm({ ...outOfZoneForm, supervisorName: e.target.value })}
                  placeholder="Ví dụ: Trưởng ca kiểm soát hiện trường"
                  required
                  style={{ background: '#1E293B', color: '#fff', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: 4 }}>
                  Lý do chấm công ngoài khu vực (* bắt buộc):
                </label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={outOfZoneForm.reason}
                  onChange={e => setOutOfZoneForm({ ...outOfZoneForm, reason: e.target.value })}
                  placeholder="Ví dụ: Đang trên đường vận chuyển thiết bị từ kho về sự kiện; hoặc GPS bị sai lệch vị trí do nhà bạt che sóng."
                  required
                  style={{ background: '#1E293B', color: '#fff', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn outline"
                  onClick={() => setOutOfZoneModal(false)}
                  style={{ fontSize: '0.84rem', borderColor: '#64748B', color: '#94A3B8' }}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="btn"
                  disabled={submittingOutOfZone}
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    background: '#EF4444',
                    color: '#fff',
                    boxShadow: 'none'
                  }}
                >
                  {submittingOutOfZone ? <RefreshCw className="spin" size={14} /> : <Send size={14} />}
                  Gửi Yêu Cầu Duyệt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
