import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Ticket, Camera, CameraOff, QrCode, Search, CheckCircle2, XCircle,
  AlertTriangle, RefreshCw, Volume2, VolumeX, Clock, Upload, SwitchCamera, User, MapPin
} from 'lucide-react';
import { fetchGraphQL } from '../api/axiosClient';

// Tạo âm thanh beep khi quét thành công / thất bại bằng Web Audio API
const playBeep = (type = 'success') => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'success') {
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.16, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.16);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.16);
    } else {
      osc.frequency.setValueAtTime(280, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.32);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.32);
    }
  } catch (_) {}
};

// Trích xuất mã vé sạch từ URL hoặc chuỗi QR
function extractCleanTicketCode(raw) {
  let clean = String(raw || '').trim();
  if (!clean) return '';
  try {
    if (clean.startsWith('{') && clean.endsWith('}')) {
      const parsed = JSON.parse(clean);
      clean = String(parsed.qrCode || parsed.ticketId || parsed.code || parsed.id || clean).trim();
    }
  } catch (_) {}
  try {
    for (let i = 0; i < 2; i++) {
      if (clean.includes('ticket=')) {
        const m = clean.match(/ticket=([^&#\s]+)/i);
        if (m && m[1]) clean = decodeURIComponent(m[1]).trim();
      } else if (clean.includes('%3Fticket%3D') || clean.includes('%26ticket%3D')) {
        clean = decodeURIComponent(clean);
      }
    }
  } catch (_) {}
  return clean.replace(/^#+/, '').trim();
}

// Chuyển Canvas thành File PNG để Html5Qrcode đọc lại khi ảnh chụp màn hình có viền tối lớn
function canvasToFile(canvas, name = 'qr-crop.png') {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) return resolve(null);
      resolve(new File([blob], name, { type: 'image/png' }));
    }, 'image/png');
  });
}

// Tải File ảnh thành HTMLImageElement
function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export default function TicketScannerHub({ currentUser, onCheckinComplete }) {
  const [activeMode, setActiveMode] = useState('CAMERA'); // 'CAMERA' | 'MANUAL' | 'UPLOAD'
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [cameraError, setCameraError] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [manualTicketId, setManualTicketId] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [stats, setStats] = useState({ total: 0, valid: 0, invalid: 0 });
  const [scanHistory, setScanHistory] = useState([]);

  const html5QrCodeRef = useRef(null);
  const fileScannerRef = useRef(null);
  const isScanningRef = useRef(false);
  const isPausedRef = useRef(false);
  const verifyingLockRef = useRef(false);
  const lastScannedRef = useRef({ code: '', time: 0 });
  const soundEnabledRef = useRef(soundEnabled);
  const nativeDetectorTimerRef = useRef(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // ═══ XÁC THỰC MÃ VÉ VỚI BACKEND GRAPHQL ═══
  const verifyTicket = useCallback(async (rawInput, source = 'qr') => {
    const cleanCode = extractCleanTicketCode(rawInput);
    if (!cleanCode) {
      verifyingLockRef.current = false;
      return;
    }

    verifyingLockRef.current = true;
    setIsVerifying(true);
    setUploadError('');

    try {
      // Lấy thông tin chi tiết vé song song để hiển thị tên khách, ghế, sự kiện
      const infoPromise = fetchGraphQL(`
        query GetTicketInfo($code: String!) {
          getTicketByCode(code: $code) {
            id
            status
            qrCode
            eventTitle
            eventDate
            eventLocation
            customerName
            zoneName
            seatLabel
            quantity
          }
        }
      `, { code: cleanCode }).catch(() => null);

      const verifyRes = await fetchGraphQL(`
        mutation VerifyCheckin($tId: ID!, $otp: String!) {
          verifyTicketCheckin(ticketId: $tId, otp: $otp) {
            success
            message
          }
        }
      `, {
        tId: cleanCode,
        otp: source === 'manual' ? 'manual' : 'onsite'
      });

      const ticketInfoRes = await infoPromise;
      const ticketInfo = ticketInfoRes?.getTicketByCode || null;
      const checkResult = verifyRes?.verifyTicketCheckin;
      const isValid = Boolean(checkResult?.success);
      const message = checkResult?.message || (isValid
        ? `Vé ${cleanCode} hợp lệ! Đã xác nhận vào cổng.`
        : `Vé ${cleanCode} không hợp lệ hoặc đã được sử dụng.`);

      if (soundEnabledRef.current) {
        playBeep(isValid ? 'success' : 'error');
      }

      const resultObj = {
        code: ticketInfo?.qrCode || cleanCode,
        success: isValid,
        message,
        ticketInfo,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };

      setScanResult(resultObj);
      setStats(prev => ({
        total: prev.total + 1,
        valid: prev.valid + (isValid ? 1 : 0),
        invalid: prev.invalid + (isValid ? 0 : 1)
      }));
      setScanHistory(prev => [resultObj, ...prev.slice(0, 14)]);

      if (onCheckinComplete) {
        onCheckinComplete(resultObj);
      }
    } catch (err) {
      if (soundEnabledRef.current) playBeep('error');
      const errObj = {
        code: cleanCode,
        success: false,
        message: err?.message || 'Không thể kết nối máy chủ xác thực vé.',
        ticketInfo: null,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };
      setScanResult(errObj);
      setStats(prev => ({
        total: prev.total + 1,
        valid: prev.valid,
        invalid: prev.invalid + 1
      }));
      setScanHistory(prev => [errObj, ...prev.slice(0, 14)]);
    } finally {
      setIsVerifying(false);
    }
  }, [onCheckinComplete]);

  // ═══ XỬ LÝ KHI PHÁT HIỆN MÃ QR TỪ CAMERA (KHÓA ĐỒNG BỘ CHỐNG QUÉT LẶP 2 FRAME) ═══
  const handleDetectedFromStream = useCallback(async (rawText) => {
    if (verifyingLockRef.current) return;
    const clean = extractCleanTicketCode(rawText);
    if (!clean) return;

    const now = Date.now();
    if (lastScannedRef.current.code === clean && now - lastScannedRef.current.time < 3500) {
      return;
    }

    verifyingLockRef.current = true;
    lastScannedRef.current = { code: clean, time: now };

    // Tạm dừng luồng giải mã ngay lập tức để không bắn frame thứ 2 gây báo lỗi "Vé đã sử dụng"
    if (html5QrCodeRef.current && isScanningRef.current && !isPausedRef.current) {
      try {
        html5QrCodeRef.current.pause(true);
        isPausedRef.current = true;
      } catch (_) {}
    }

    await verifyTicket(clean, 'camera');
  }, [verifyTicket]);

  // ═══ DỪNG CAMERA AN TOÀN ═══
  const stopCamera = useCallback(async () => {
    if (nativeDetectorTimerRef.current) {
      clearInterval(nativeDetectorTimerRef.current);
      nativeDetectorTimerRef.current = null;
    }
    if (html5QrCodeRef.current && isScanningRef.current) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current.clear();
      } catch (_) {}
      isScanningRef.current = false;
      isPausedRef.current = false;
    }
    setIsCameraActive(false);
  }, []);

  // ═══ BẬT CAMERA THÔNG MINH (HỖ TRỢ CẢ WEBCAM LAPTOP & CAMERA SAU ĐIỆN THOẠI + BARCODEDETECTOR TĂNG TỐC) ═══
  const startCamera = useCallback(async (preferredDeviceId = '') => {
    setCameraError(null);
    setScanResult(null);
    verifyingLockRef.current = false;

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setCameraError('Trình duyệt chặn Camera trên kết nối HTTP không bảo mật. Vui lòng truy cập qua HTTPS hoặc dùng tab "Tải Ảnh Mã QR" / "Nhập Mã Vé Thủ Công".');
      setIsCameraActive(false);
      return;
    }

    const readerElement = document.getElementById('qr-camera-stream');
    if (!readerElement) {
      setTimeout(() => startCamera(preferredDeviceId), 150);
      return;
    }

    await stopCamera();

    try {
      let availableCameras = cameras;
      if (!availableCameras || availableCameras.length === 0) {
        try {
          const devices = await Html5Qrcode.getCameras();
          if (Array.isArray(devices) && devices.length > 0) {
            availableCameras = devices;
            setCameras(devices);
          }
        } catch (_) {}
      }

      let cameraTarget = { facingMode: 'environment' };
      const chosenId = preferredDeviceId || selectedCameraId;

      if (chosenId) {
        cameraTarget = chosenId;
      } else if (availableCameras && availableCameras.length > 0) {
        const backCam = availableCameras.find(d => /back|rear|environment|sau/i.test(d.label || ''));
        const picked = backCam || availableCameras[0];
        cameraTarget = picked.id;
        setSelectedCameraId(picked.id);
      }

      const html5QrCode = new Html5Qrcode('qr-camera-stream');
      html5QrCodeRef.current = html5QrCode;

      const scanConfig = {
        fps: 15,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const minEdge = Math.min(viewfinderWidth || 300, viewfinderHeight || 300);
          const boxSize = Math.max(180, Math.floor(minEdge * 0.72));
          return { width: boxSize, height: boxSize };
        }
      };

      try {
        await html5QrCode.start(
          cameraTarget,
          scanConfig,
          (decodedText) => handleDetectedFromStream(decodedText),
          () => {}
        );
      } catch (firstErr) {
        // Fallback sang camera trước / webcam mặc định nếu thiết bị không có camera sau
        await html5QrCode.start(
          { facingMode: 'user' },
          scanConfig,
          (decodedText) => handleDetectedFromStream(decodedText),
          () => {}
        );
      }

      isScanningRef.current = true;
      isPausedRef.current = false;
      setIsCameraActive(true);

      // Tăng tốc nhận diện bằng BarcodeDetector phần cứng (Chrome / Edge / Android)
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          nativeDetectorTimerRef.current = setInterval(async () => {
            if (verifyingLockRef.current || isPausedRef.current) return;
            const videoEl = document.querySelector('#qr-camera-stream video');
            if (!videoEl || videoEl.readyState < 2) return;
            try {
              const codes = await detector.detect(videoEl);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                handleDetectedFromStream(codes[0].rawValue);
              }
            } catch (_) {}
          }, 220);
        } catch (_) {}
      }
    } catch (err) {
      console.error('Lỗi bật camera:', err);
      const msg = String(err?.message || err || '');
      setCameraError(
        msg.includes('Permission') || err?.name === 'NotAllowedError'
          ? 'Trình duyệt chưa được cấp quyền Camera. Vui lòng bấm biểu tượng ổ khóa trên thanh địa chỉ để Cho phép Camera, hoặc chuyển sang tab "Tải Ảnh Mã QR".'
          : `Không thể mở Camera (${msg || 'Thiết bị không có camera hoặc đang bận'}). Bạn có thể chuyển sang "Tải Ảnh Mã QR" hoặc "Nhập Mã Vé Thủ Công".`
      );
      setIsCameraActive(false);
    }
  }, [cameras, selectedCameraId, stopCamera, handleDetectedFromStream]);

  useEffect(() => {
    if (activeMode === 'CAMERA') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [activeMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // ═══ GIẢI MÃ ẢNH QR ĐA TẦNG (CHỤP MÀN HÌNH ĐIỆN THOẠI / ẢNH TẢI VỀ / DÁN CLIPBOARD) ═══
  const decodeQrFromImageFile = useCallback(async (file) => {
    if (!file) return;
    setIsVerifying(true);
    setUploadError('');
    setScanResult(null);
    verifyingLockRef.current = true;

    try {
      // Tầng 1: Native BarcodeDetector (nhận diện cực nhạy cả ảnh chụp toàn màn hình điện thoại)
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          const bitmap = await createImageBitmap(file);
          const barcodes = await detector.detect(bitmap);
          if (bitmap.close) bitmap.close();
          if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
            await verifyTicket(barcodes[0].rawValue, 'upload');
            return;
          }
        } catch (_) {}
      }

      // Khởi tạo bộ quét file độc lập gắn vào thẻ ẩn cố định (luôn tồn tại trong DOM)
      if (!fileScannerRef.current) {
        fileScannerRef.current = new Html5Qrcode('qr-file-scanner-hidden');
      }

      // Tầng 2: Quét trực tiếp tệp gốc qua Html5Qrcode
      try {
        const decoded = await fileScannerRef.current.scanFile(file, false);
        if (decoded) {
          await verifyTicket(decoded, 'upload');
          return;
        }
      } catch (_) {}

      // Tầng 3: Tự động cắt vùng trung tâm + thêm viền trắng chuẩn Quiet Zone cho ảnh chụp màn hình tối
      const img = await loadImageFromFile(file);
      const regions = [
        // Toàn ảnh có thêm viền trắng và phóng nét
        { sx: 0, sy: 0, sw: img.width, sh: img.height, scale: 1.5 },
        // Vùng trung tâm 65% (nơi đặt QR trong modal vé điện tử)
        { sx: img.width * 0.175, sy: img.height * 0.15, sw: img.width * 0.65, sh: img.height * 0.65, scale: 1.8 },
        // Vùng trung tâm 45%
        { sx: img.width * 0.275, sy: img.height * 0.22, sw: img.width * 0.45, sh: img.height * 0.5, scale: 2.2 },
        // Nửa bên phải (thẻ vé ngang trên máy tính)
        { sx: img.width * 0.5, sy: 0, sw: img.width * 0.5, sh: img.height, scale: 1.8 }
      ];

      for (const r of regions) {
        const canvas = document.createElement('canvas');
        const pad = 36;
        const targetW = Math.max(260, Math.min(1200, Math.round(r.sw * r.scale)));
        const targetH = Math.max(260, Math.min(1200, Math.round(r.sh * r.scale)));
        canvas.width = targetW + pad * 2;
        canvas.height = targetH + pad * 2;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, pad, pad, targetW, targetH);

        if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
          try {
            const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
            const found = await detector.detect(canvas);
            if (found && found.length > 0 && found[0].rawValue) {
              await verifyTicket(found[0].rawValue, 'upload');
              return;
            }
          } catch (_) {}
        }

        const croppedFile = await canvasToFile(canvas);
        if (croppedFile) {
          try {
            const decodedCrop = await fileScannerRef.current.scanFile(croppedFile, false);
            if (decodedCrop) {
              await verifyTicket(decodedCrop, 'upload');
              return;
            }
          } catch (_) {}
        }
      }

      if (soundEnabledRef.current) playBeep('error');
      setUploadError('Không tìm thấy mã QR hợp lệ trong bức ảnh này. Vui lòng chọn ảnh rõ nét phần ô vuông QR hoặc nhập mã vé (VD: EMS-...) ở tab bên cạnh.');
    } catch (err) {
      setUploadError('Không thể đọc tệp hình ảnh: ' + (err?.message || 'Định dạng không hợp lệ.'));
    } finally {
      verifyingLockRef.current = false;
      setIsVerifying(false);
    }
  }, [verifyTicket]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // Cho phép chọn lại cùng 1 ảnh nhiều lần
    if (!file) return;
    await decodeQrFromImageFile(file);
  };

  // Cho phép dán ảnh trực tiếp bằng Ctrl+V ở chế độ Tải Ảnh QR
  useEffect(() => {
    const onPaste = (e) => {
      if (activeMode !== 'UPLOAD') return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) decodeQrFromImageFile(blob);
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [activeMode, decodeQrFromImageFile]);

  // ═══ TIẾP TỤC QUÉT KHÁN GIẢ TIẾP THEO ═══
  const handleContinueScan = () => {
    setScanResult(null);
    setManualTicketId('');
    setUploadError('');
    verifyingLockRef.current = false;
    lastScannedRef.current = { code: '', time: 0 };

    if (activeMode === 'CAMERA') {
      if (html5QrCodeRef.current && isScanningRef.current && isPausedRef.current) {
        try {
          html5QrCodeRef.current.resume();
          isPausedRef.current = false;
          return;
        } catch (_) {}
      }
      if (!isCameraActive) {
        startCamera(selectedCameraId);
      }
    }
  };

  const handleSwitchCamera = async (newCamId) => {
    setSelectedCameraId(newCamId);
    if (activeMode === 'CAMERA') {
      await startCamera(newCamId);
    }
  };

  return (
    <div className="curtain-reveal" style={{ maxWidth: 900, margin: '0 auto', paddingBottom: 60 }}>
      {/* Vùng ẩn cố định để giải mã file ảnh QR mọi lúc mà không phụ thuộc trạng thái Camera */}
      <div
        id="qr-file-scanner-hidden"
        aria-hidden="true"
        style={{ position: 'fixed', left: -9999, top: -9999, width: 300, height: 300, opacity: 0, pointerEvents: 'none' }}
      />

      {/* ── TIÊU ĐỀ CHÍNH ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
            <Ticket size={28} color="var(--daylight)" /> Soát Vé Hiện Trường &amp; Kiểm Soát Vào Cổng
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '4px 0 0' }}>
            Quét mã QR vé điện tử bằng Camera trực tiếp, tải/dán ảnh chụp màn hình vé hoặc nhập mã vé tức thì.
          </p>
        </div>

        <button
          type="button"
          className="btn outline"
          onClick={() => setSoundEnabled(!soundEnabled)}
          style={{ fontSize: '0.78rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6 }}
        >
          {soundEnabled ? <Volume2 size={16} color="#10B981" /> : <VolumeX size={16} color="var(--text-muted)" />}
          {soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}
        </button>
      </div>

      {/* ── THỐNG KÊ REAL-TIME TẠI CỔNG HIỆN TRƯỜNG ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
        <div className="placard" style={{ padding: '14px 18px', borderLeft: '4px solid var(--daylight)' }}>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 800 }}>TỔNG LƯỢT SOÁT VÉ</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text-headline)', marginTop: 2 }}>{stats.total}</div>
        </div>
        <div className="placard" style={{ padding: '14px 18px', borderLeft: '4px solid #10B981' }}>
          <div style={{ fontSize: '0.74rem', color: '#10B981', fontWeight: 800 }}>VÉ HỢP LỆ (VÀO CỔNG)</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#10B981', marginTop: 2 }}>{stats.valid}</div>
        </div>
        <div className="placard" style={{ padding: '14px 18px', borderLeft: '4px solid #EF4444' }}>
          <div style={{ fontSize: '0.74rem', color: '#EF4444', fontWeight: 800 }}>TỪ CHỐI / KHÔNG HỢP LỆ</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#EF4444', marginTop: 2 }}>{stats.invalid}</div>
        </div>
      </div>

      {/* ── CHUYỂN ĐỔI CHẾ ĐỘ QUÉT ── */}
      <div style={{
        display: 'flex',
        gap: 8,
        background: 'var(--surface-panel)',
        padding: 6,
        borderRadius: 12,
        marginBottom: 20,
        border: '1px solid var(--border-subtle)',
        flexWrap: 'wrap'
      }}>
        <button
          type="button"
          onClick={() => { setScanResult(null); setActiveMode('CAMERA'); }}
          className={`btn btn-sm ${activeMode === 'CAMERA' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ flex: 1, minWidth: 180, fontSize: '0.84rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <Camera size={18} /> Quét QR Bằng Camera
        </button>

        <button
          type="button"
          onClick={() => { setScanResult(null); setActiveMode('UPLOAD'); }}
          className={`btn btn-sm ${activeMode === 'UPLOAD' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ flex: 1, minWidth: 180, fontSize: '0.84rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <Upload size={18} /> Tải / Dán Ảnh Mã QR
        </button>

        <button
          type="button"
          onClick={() => { setScanResult(null); setActiveMode('MANUAL'); }}
          className={`btn btn-sm ${activeMode === 'MANUAL' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ flex: 1, minWidth: 180, fontSize: '0.84rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <Search size={18} /> Nhập Mã Vé Thủ Công
        </button>
      </div>

      {/* ── VÙNG QUÉT CAMERA ── */}
      {activeMode === 'CAMERA' && (
        <div className="panel" style={{ padding: 24, textAlign: 'center', position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: isCameraActive ? '#10B981' : '#EF4444',
                boxShadow: isCameraActive ? '0 0 8px #10B981' : 'none'
              }} />
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-headline)' }}>
                {isCameraActive
                  ? (scanResult ? 'Đã bắt được mã QR — Nhấn "Quét Tiếp" để mở lại khung ngắm' : 'Camera Đang Hoạt Động — Đưa mã QR vé vào khung ngắm')
                  : 'Camera Đang Tắt'}
              </strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {cameras.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <SwitchCamera size={15} color="var(--daylight)" />
                  <select
                    className="form-control"
                    value={selectedCameraId}
                    onChange={(e) => handleSwitchCamera(e.target.value)}
                    style={{ fontSize: '0.78rem', padding: '5px 10px', width: 'auto', maxWidth: 220 }}
                  >
                    {cameras.map((cam, idx) => (
                      <option key={cam.id} value={cam.id}>
                        {cam.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                className="btn outline"
                onClick={() => (isCameraActive ? stopCamera() : startCamera(selectedCameraId))}
                style={{ fontSize: '0.78rem', padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {isCameraActive ? <CameraOff size={16} /> : <Camera size={16} />}
                {isCameraActive ? 'Tạm Dừng Camera' : 'Kích Hoạt Camera'}
              </button>
            </div>
          </div>

          {cameraError && (
            <div style={{
              padding: '12px 16px',
              borderRadius: 10,
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid #EF4444',
              color: '#EF4444',
              fontSize: '0.84rem',
              marginBottom: 16,
              textAlign: 'left',
              lineHeight: 1.5
            }}>
              ⚠️ {cameraError}
            </div>
          )}

          {/* Khung Camera Viewfinder */}
          <div style={{
            maxWidth: 440,
            margin: '0 auto',
            borderRadius: 16,
            overflow: 'hidden',
            border: '2px solid var(--daylight)',
            boxShadow: '0 8px 32px rgba(2, 132, 199, 0.2)',
            position: 'relative',
            background: '#0B0F19',
            minHeight: 320
          }}>
            <div id="qr-camera-stream" style={{ width: '100%', minHeight: 320 }} />

            {isCameraActive && !scanResult && (
              <div style={{
                position: 'absolute',
                top: 0,
                left: '10%',
                right: '10%',
                height: '2px',
                background: 'linear-gradient(90deg, transparent, #38BDF8, transparent)',
                boxShadow: '0 0 12px #38BDF8',
                animation: 'scanLaser 2s infinite linear',
                pointerEvents: 'none'
              }} />
            )}
          </div>

          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 12 }}>
            💡 Hỗ trợ cả mã QR trong Tủ Vé, mã QR trong Email xác nhận và mã Vé mời RSVP. Tự động khóa chống quét trùng 2 lần liên tiếp.
          </p>
        </div>
      )}

      {/* ── VÙNG TẢI / KÉO THẢ / DÁN ẢNH MÃ QR ── */}
      {activeMode === 'UPLOAD' && (
        <div
          className="panel"
          onDragOver={(e) => { e.preventDefault(); setIsDraggingFile(true); }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            const file = e.dataTransfer?.files?.[0];
            if (file) decodeQrFromImageFile(file);
          }}
          style={{
            maxWidth: 560,
            margin: '0 auto',
            padding: 32,
            textAlign: 'center',
            border: isDraggingFile ? '2px dashed #10B981' : undefined
          }}
        >
          <div style={{ width: 64, height: 64, borderRadius: 16, background: 'rgba(16, 185, 129, 0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Upload size={30} color="#10B981" />
          </div>
          <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem', color: 'var(--text-headline)' }}>
            Tải Lên Hoặc Dán Ảnh Chụp Mã QR Vé
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', margin: '0 0 20px', lineHeight: 1.5 }}>
            Chọn tệp ảnh PNG/JPG, kéo-thả ảnh vào khung này, hoặc nhấn <strong>Ctrl + V</strong> để dán trực tiếp ảnh chụp màn hình vé.
          </p>

          <input
            type="file"
            accept="image/*"
            id="qr-file-input"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
          <label
            htmlFor="qr-file-input"
            className="btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 24px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 800, color: '#FFFFFF', background: 'linear-gradient(135deg, #059669, #10B981)' }}
          >
            {isVerifying ? <RefreshCw className="spin" size={18} /> : <Upload size={18} />}
            {isVerifying ? 'Đang giải mã QR...' : 'Chọn Ảnh Vé Từ Thiết Bị'}
          </label>

          {uploadError && (
            <div style={{
              marginTop: 16,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid #EF4444',
              color: '#EF4444',
              fontSize: '0.82rem',
              fontWeight: 600
            }}>
              ⚠️ {uploadError}
            </div>
          )}
        </div>
      )}

      {/* ── VÙNG NHẬP MÃ THỦ CÔNG ── */}
      {activeMode === 'MANUAL' && (
        <div className="panel" style={{ maxWidth: 560, margin: '0 auto', padding: 30, textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: 'rgba(2, 132, 199, 0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Search size={30} color="var(--daylight)" />
          </div>
          <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem', color: 'var(--text-headline)' }}>Nhập Mã Số Vé Để Soát</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', margin: '0 0 20px' }}>
            Nhập mã QR đầy đủ (<code>EMS-...</code>, <code>LUMINA_...</code>, <code>INV-...</code>), đường dẫn vé, hoặc 6–8 ký tự cuối mã đơn vé.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (manualTicketId.trim()) verifyTicket(manualTicketId.trim(), 'manual');
            }}
            style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
          >
            <input
              type="text"
              className="form-control"
              placeholder="VD: EMS-6b0e37f85b564676dbce3711-... hoặc #CE3711"
              value={manualTicketId}
              onChange={(e) => setManualTicketId(e.target.value)}
              style={{ flex: 1, minWidth: 220, fontSize: '0.9rem', padding: '10px 14px' }}
              required
            />
            <button
              type="submit"
              className="btn"
              disabled={isVerifying || !manualTicketId.trim()}
              style={{ padding: '10px 22px', fontSize: '0.88rem', fontWeight: 800 }}
            >
              {isVerifying ? <RefreshCw className="spin" size={16} /> : 'Xác Thực Vé'}
            </button>
          </form>
        </div>
      )}

      {/* ── CARD HIỂN THỊ KẾT QUẢ SOÁT VÉ ── */}
      {scanResult && (
        <div style={{
          marginTop: 24,
          padding: 24,
          borderRadius: 16,
          background: scanResult.success ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
          border: `2px solid ${scanResult.success ? '#10B981' : '#EF4444'}`,
          textAlign: 'center',
          boxShadow: 'var(--shadow-ambient)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
            {scanResult.success
              ? <CheckCircle2 size={52} color="#10B981" />
              : <XCircle size={52} color="#EF4444" />}
          </div>

          <h2 style={{
            color: scanResult.success ? '#10B981' : '#EF4444',
            margin: '0 0 8px',
            fontSize: '1.35rem',
            fontWeight: 900,
            textTransform: 'uppercase'
          }}>
            {scanResult.success ? 'VÉ HỢP LỆ — MỜI KHÁCH VÀO CỔNG' : 'TỪ CHỐI CHECK-IN (VÉ KHÔNG HỢP LỆ)'}
          </h2>

          <div style={{ fontSize: '0.94rem', color: 'var(--text-headline)', marginBottom: 14, fontWeight: 700 }}>
            {scanResult.message}
          </div>

          {scanResult.ticketInfo && (
            <div style={{
              maxWidth: 480,
              margin: '0 auto 16px',
              padding: '12px 16px',
              borderRadius: 12,
              background: 'var(--surface-card)',
              border: '1px solid var(--border-subtle)',
              textAlign: 'left',
              fontSize: '0.84rem',
              display: 'grid',
              gap: 6
            }}>
              <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.92rem' }}>
                🎵 {scanResult.ticketInfo.eventTitle}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <User size={13} /> Khán giả:
                </span>
                <strong style={{ color: 'var(--text-headline)' }}>{scanResult.ticketInfo.customerName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Hạng vé / Ghế:</span>
                <strong style={{ color: 'var(--spotlight)' }}>
                  {scanResult.ticketInfo.zoneName} • {scanResult.ticketInfo.seatLabel} ({scanResult.ticketInfo.quantity} vé)
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <MapPin size={13} /> Địa điểm:
                </span>
                <span style={{ color: 'var(--text-body)', fontWeight: 600 }}>{scanResult.ticketInfo.eventLocation}</span>
              </div>
            </div>
          )}

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
            justifyContent: 'center',
            background: 'var(--surface-panel)',
            border: '1px solid var(--border-subtle)',
            padding: '6px 16px',
            borderRadius: 20,
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            marginBottom: 16
          }}>
            <span>Mã vé: <strong style={{ color: 'var(--daylight)', fontFamily: 'monospace' }}>{scanResult.code}</strong></span>
            <span>Thời gian: <strong style={{ color: 'var(--text-headline)' }}>{scanResult.time}</strong></span>
          </div>

          <div>
            <button
              type="button"
              className="btn"
              onClick={handleContinueScan}
              style={{
                background: scanResult.success ? '#10B981' : 'var(--daylight)',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: '0.92rem',
                padding: '10px 24px'
              }}
            >
              Quét Tiếp Khán Giả Tiếp Theo ➔
            </button>
          </div>
        </div>
      )}

      {/* ── BẢNG LỊCH SỬ SOÁT VÉ GẦN NHẤT TẠI CỔNG ── */}
      {scanHistory.length > 0 && (
        <div className="panel" style={{ marginTop: 24, padding: 20 }}>
          <h3 style={{ fontSize: '0.96rem', fontWeight: 800, margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={16} color="var(--daylight)" /> Danh Sách Soát Vé Gần Nhất Tại Cổng Này
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                  <th style={{ padding: '8px 10px' }}>THỜI GIAN</th>
                  <th style={{ padding: '8px 10px' }}>MÃ VÉ ĐIỆN TỬ</th>
                  <th style={{ padding: '8px 10px' }}>KẾT QUẢ</th>
                  <th style={{ padding: '8px 10px' }}>CHI TIẾT PHẢN HỒI</th>
                </tr>
              </thead>
              <tbody>
                {scanHistory.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{item.time}</td>
                    <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--daylight)', fontFamily: 'monospace' }}>{item.code}</td>
                    <td style={{ padding: '8px 10px' }}>
                      <span className="badge" style={{
                        background: item.success ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                        color: item.success ? '#10B981' : '#EF4444',
                        fontWeight: 800,
                        fontSize: '0.72rem'
                      }}>
                        {item.success ? '✓ HỢP LỆ' : '✕ TỪ CHỐI'}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px', color: 'var(--text-body)' }}>{item.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <style>{`
        @keyframes scanLaser {
          0% { top: 0%; opacity: 0.25; }
          50% { top: 96%; opacity: 1; }
          100% { top: 0%; opacity: 0.25; }
        }
        #qr-camera-stream video {
          width: 100% !important;
          height: auto !important;
          object-fit: cover !important;
          border-radius: 12px;
        }
      `}</style>
    </div>
  );
}
