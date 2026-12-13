import React, { useState, useEffect, useRef, useCallback } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import {
  loadFaceModels,
  areFaceModelsLoaded,
  analyzeSingleFaceFrame
} from '../utils/faceModelLoader';
import {
  similarityPercent,
  maxDistanceForThreshold,
  DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT,
  DEFAULT_FACE_SIMILARITY_FORMULA
} from '../utils/faceSimilarity';
import { Sliders, Camera, Download, RefreshCw, CheckCircle, AlertTriangle, Save, UserCheck, Users } from 'lucide-react';

const FORMULA_OPTIONS = [
  { value: 'FACE_API_CALIBRATED', label: 'Mặc định hiệu chuẩn Face-API (128D): exp(-d² / (2 × 0.65²)) × 100' },
  { value: 'LINEAR_1_MINUS_D', label: 'Tuyến tính cơ bản: max(0, 1 - d) × 100' },
  { value: 'LINEAR_HALF_D', label: 'Tuyến tính mặt cầu L2: max(0, 1 - d/2) × 100' },
  { value: 'GAUSSIAN_EXP', label: 'Hàm mũ Gaussian hẹp: exp(-d² / (2 × 0.35²)) × 100' }
];

export default function FaceThresholdCalibrationPanel({ onConfigUpdated }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [recordingSample, setRecordingSample] = useState(false);
  const [notice, setNotice] = useState(null);

  const [report, setReport] = useState(null);
  const [enrolledStaff, setEnrolledStaff] = useState([]);

  // Cấu hình ngưỡng & công thức
  const [configForm, setConfigForm] = useState({
    faceSimilarityThresholdPercent: DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT,
    faceSimilarityFormula: DEFAULT_FACE_SIMILARITY_FORMULA,
    maxFaceRetryAttempts: 3,
    reason: ''
  });

  // Tham số ghi mẫu thử nghiệm (Người thật / Người khác)
  const [trialForm, setTrialForm] = useState({
    targetStaffId: '',
    sampleType: 'GENUINE',
    lightingCondition: 'Đủ sáng tiêu chuẩn',
    note: ''
  });

  const [cameraOpen, setCameraOpen] = useState(false);
  const [modelsReady, setModelsReady] = useState(() => areFaceModelsLoaded());

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const loadCalibrationData = useCallback(async () => {
    setLoading(true);
    try {
      const [repRes, usersRes] = await Promise.all([
        fetchGraphQL(`
          query LoadFaceCalibrationReport {
            getFaceCalibrationReport {
              currentThresholdPercent
              evaluatedThresholdPercent
              formula
              recommendedThresholdPercent
              totalSamples
              genuineStats {
                count
                minDistance
                maxDistance
                meanDistance
                medianDistance
                p95Distance
                meanSimilarity
              }
              impostorStats {
                count
                minDistance
                maxDistance
                meanDistance
                medianDistance
                p95Distance
                meanSimilarity
              }
              falseRejectRatePercent
              falseAcceptRatePercent
              accuracyPercent
              thresholdSweep {
                thresholdPercent
                maxDistance
                falseRejectRatePercent
                falseAcceptRatePercent
                accuracyPercent
              }
              recentSamples {
                id
                targetStaffId
                targetStaffName
                sampleType
                distance
                similarityPercent
                lightingCondition
                note
                recordedByName
                createdAt
              }
            }
            getFaceAttendanceConfig {
              thresholdPercent
              formula
              maxEuclideanDistance
              maxRetryAttempts
              maxGpsDistanceMeters
            }
          }
        `),
        fetchGraphQL(`
          query LoadEnrolledStaffForCalibration {
            getAllUsers {
              id
              username
              fullname
              role
              faceEnrolled
              faceApprovalStatus
            }
          }
        `)
      ]);

      if (repRes?.getFaceCalibrationReport) {
        setReport(repRes.getFaceCalibrationReport);
      }
      if (repRes?.getFaceAttendanceConfig) {
        const cfg = repRes.getFaceAttendanceConfig;
        setConfigForm(prev => ({
          ...prev,
          faceSimilarityThresholdPercent: cfg.thresholdPercent ?? DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT,
          faceSimilarityFormula: cfg.formula ?? DEFAULT_FACE_SIMILARITY_FORMULA,
          maxFaceRetryAttempts: cfg.maxRetryAttempts ?? 3
        }));
      }
      if (Array.isArray(usersRes?.getAllUsers)) {
        const approved = usersRes.getAllUsers.filter(
          u => u.faceEnrolled || u.faceApprovalStatus === 'APPROVED'
        );
        setEnrolledStaff(approved);
        if (approved.length > 0) {
          setTrialForm(prev => (prev.targetStaffId ? prev : { ...prev, targetStaffId: approved[0].id }));
        }
      }
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Không thể tải dữ liệu hiệu chỉnh ngưỡng.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCalibrationData();
  }, [loadCalibrationData]);

  const handleOpenTrialCamera = async () => {
    setNotice(null);
    try {
      if (!areFaceModelsLoaded()) {
        await loadFaceModels();
      }
      setModelsReady(true);
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Không thể bật camera hiệu chỉnh.' });
    }
  };

  const handleCaptureTrialSample = async () => {
    if (!trialForm.targetStaffId) {
      setNotice({ type: 'warning', text: 'Vui lòng chọn hồ sơ nhân sự gốc đã duyệt khuôn mặt để đo khoảng cách.' });
      return;
    }
    if (!cameraOpen || !videoRef.current) {
      setNotice({ type: 'warning', text: 'Vui lòng mở camera trước khi ghi mẫu thử.' });
      return;
    }

    setRecordingSample(true);
    setNotice(null);
    try {
      const analysis = await analyzeSingleFaceFrame(videoRef.current, 0.5);
      if (!analysis.ok || !Array.isArray(analysis.descriptor)) {
        throw new Error(analysis.reason || 'Không phát hiện được khuôn mặt hợp lệ trong khung hình.');
      }

      const res = await fetchGraphQL(`
        mutation RecordCalibrationTrial($input: RecordFaceCalibrationTrialInput!) {
          recordFaceCalibrationTrial(input: $input) {
            id
            targetStaffName
            sampleType
            distance
            similarityPercent
          }
        }
      `, {
        input: {
          targetStaffId: trialForm.targetStaffId,
          sampleType: trialForm.sampleType,
          descriptor: analysis.descriptor,
          lightingCondition: trialForm.lightingCondition,
          note: trialForm.note
        }
      });

      const saved = res?.recordFaceCalibrationTrial;
      if (saved) {
        const clientVerifySim = similarityPercent(saved.distance, { formula: configForm.faceSimilarityFormula });
        setNotice({
          type: 'success',
          text: `Đã ghi mẫu ${saved.sampleType === 'GENUINE' ? 'Người thật' : 'Người khác'} đối chiếu với ${saved.targetStaffName}: khoảng cách Euclid d = ${saved.distance}, độ giống = ${clientVerifySim}%.`
        });
        await loadCalibrationData();
      }
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Lỗi ghi mẫu hiệu chỉnh.' });
    } finally {
      setRecordingSample(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    setNotice(null);
    try {
      const res = await fetchGraphQL(`
        mutation SaveFaceConfig($input: UpdateFaceAttendanceConfigInput!) {
          updateFaceAttendanceConfig(input: $input) {
            thresholdPercent
            formula
            maxRetryAttempts
            maxEuclideanDistance
          }
        }
      `, {
        input: {
          thresholdPercent: Number(configForm.faceSimilarityThresholdPercent),
          formula: configForm.faceSimilarityFormula,
          maxRetryAttempts: Number(configForm.maxFaceRetryAttempts),
          reason: configForm.reason || 'Hiệu chỉnh ngưỡng độ giống khuôn mặt từ bảng thống kê'
        }
      });

      if (res?.updateFaceAttendanceConfig) {
        setNotice({
          type: 'success',
          text: `Đã áp dụng cấu hình mới ngay lập tức (không cần sửa mã): Ngưỡng ≥ ${res.updateFaceAttendanceConfig.thresholdPercent}%, công thức ${res.updateFaceAttendanceConfig.formula}, số lần thử tối đa ${res.updateFaceAttendanceConfig.maxRetryAttempts}.`
        });
        await loadCalibrationData();
        if (typeof onConfigUpdated === 'function') {
          onConfigUpdated();
        }
      }
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Không thể lưu cấu hình ngưỡng.' });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleExportCsv = () => {
    if (!report) return;
    const lines = [
      'Bang thong ke hieu chinh nguong khuon mat Lumina EMS',
      `Nguong hien tai (%),${report.currentThresholdPercent}`,
      `Cong thuc hien tai,${report.formula}`,
      `Nguong de xuat (%),${report.recommendedThresholdPercent}`,
      `Tong so mau,${report.totalSamples}`,
      `FRR hien tai (%),${report.falseRejectRatePercent}`,
      `FAR hien tai (%),${report.falseAcceptRatePercent}`,
      '',
      'Nhom mau,So mau,Min d,Max d,Trung binh d,Trung vi d,P95 d,Do giong TB (%)',
      `Nguoi that (GENUINE),${report.genuineStats.count},${report.genuineStats.minDistance ?? ''},${report.genuineStats.maxDistance ?? ''},${report.genuineStats.meanDistance ?? ''},${report.genuineStats.medianDistance ?? ''},${report.genuineStats.p95Distance ?? ''},${report.genuineStats.meanSimilarity ?? ''}`,
      `Nguoi khac (IMPOSTOR),${report.impostorStats.count},${report.impostorStats.minDistance ?? ''},${report.impostorStats.maxDistance ?? ''},${report.impostorStats.meanDistance ?? ''},${report.impostorStats.medianDistance ?? ''},${report.impostorStats.p95Distance ?? ''},${report.impostorStats.meanSimilarity ?? ''}`,
      '',
      'Quet nguong (%),Khoang cach d toi da,FRR - Tu choi nham nguoi that (%),FAR - Chap nhan nham nguoi khac (%),Do chinh xac (%)',
      ...(report.thresholdSweep || []).map(row =>
        `${row.thresholdPercent},${row.maxDistance},${row.falseRejectRatePercent},${row.falseAcceptRatePercent},${row.accuracyPercent}`
      ),
      '',
      'Chi tiet cac lan thu,Ho so goc,Loai mau,Khoang cach Euclid,Do giong (%),Anh sang,Ghi chu,Nguoi do,Thoi gian',
      ...(report.recentSamples || []).map(s =>
        `${s.id},"${(s.targetStaffName || '').replace(/"/g, '""')}",${s.sampleType},${s.distance},${s.similarityPercent},"${(s.lightingCondition || '').replace(/"/g, '""')}","${(s.note || '').replace(/"/g, '""')}","${(s.recordedByName || '').replace(/"/g, '""')}",${s.createdAt || ''}`
      )
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thong-ke-hieu-chinh-nguong-khuon-mat-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const equivDistance = maxDistanceForThreshold(
    Number(configForm.faceSimilarityThresholdPercent),
    { formula: configForm.faceSimilarityFormula }
  );

  return (
    <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{
        padding: '14px 16px',
        borderRadius: 12,
        background: 'var(--ground)',
        border: '1px solid var(--border-default)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.96rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              <Sliders size={18} color="#0284C7" /> Công cụ hiệu chỉnh ngưỡng nhận diện khuôn mặt (Nhân sự / Quản lý)
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              Ghi nhận khoảng cách Euclid của các lần thử (người thật, người khác), xuất bảng thống kê FAR/FRR và cập nhật ngưỡng trực tiếp từ cấu hình.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn outline" onClick={loadCalibrationData} style={{ fontSize: '0.76rem', padding: '6px 10px' }}>
              <RefreshCw size={13} /> Làm mới
            </button>
            <button type="button" className="btn outline" onClick={handleExportCsv} disabled={!report} style={{ fontSize: '0.76rem', padding: '6px 10px' }}>
              <Download size={13} /> Xuất bảng thống kê CSV
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 8,
          background: notice.type === 'error' ? 'rgba(220,38,38,0.12)' : notice.type === 'warning' ? 'rgba(217,119,6,0.12)' : 'rgba(5,150,105,0.12)',
          border: `1px solid ${notice.type === 'error' ? '#DC2626' : notice.type === 'warning' ? '#D97706' : '#059669'}`,
          color: notice.type === 'error' ? '#DC2626' : notice.type === 'warning' ? '#B45309' : '#059669',
          fontSize: '0.82rem',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          {notice.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* 1. CẤU HÌNH THAM SỐ NGƯỠNG & CÔNG THỨC (ÁP DỤNG NGAY KHÔNG SỬA MÃ) */}
      <form
        onSubmit={handleSaveConfig}
        style={{
          padding: '16px',
          borderRadius: 12,
          background: 'var(--ground)',
          border: '1px solid var(--border-default)'
        }}
      >
        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 12 }}>
          1. Cấu hình công thức độ giống &amp; ngưỡng xác nhận điểm danh
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>
              Ngưỡng độ giống tối thiểu (%)
            </label>
            <input
              type="number"
              min={50}
              max={99}
              step={0.5}
              className="form-control"
              value={configForm.faceSimilarityThresholdPercent}
              onChange={e => setConfigForm({ ...configForm, faceSimilarityThresholdPercent: e.target.value })}
              style={{ background: 'var(--canvas)', color: 'var(--text-headline)', border: '1px solid var(--border-default)', fontSize: '0.84rem' }}
            />
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 3 }}>
              Mặc định 75% (tương đương d ≤ {equivDistance})
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>
              Công thức tính độ giống
            </label>
            <select
              className="form-control"
              value={configForm.faceSimilarityFormula}
              onChange={e => setConfigForm({ ...configForm, faceSimilarityFormula: e.target.value })}
              style={{ background: 'var(--canvas)', color: 'var(--text-headline)', border: '1px solid var(--border-default)', fontSize: '0.84rem' }}
            >
              {FORMULA_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>
              Số lần thất bại kích hoạt dự phòng
            </label>
            <input
              type="number"
              min={1}
              max={10}
              step={1}
              className="form-control"
              value={configForm.maxFaceRetryAttempts}
              onChange={e => setConfigForm({ ...configForm, maxFaceRetryAttempts: e.target.value })}
              style={{ background: 'var(--canvas)', color: 'var(--text-headline)', border: '1px solid var(--border-default)', fontSize: '0.84rem' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            className="form-control"
            placeholder="Ghi chú kiểm toán lý do điều chỉnh ngưỡng..."
            value={configForm.reason}
            onChange={e => setConfigForm({ ...configForm, reason: e.target.value })}
            style={{ flex: 1, minWidth: 220, background: 'var(--canvas)', color: 'var(--text-headline)', border: '1px solid var(--border-default)', fontSize: '0.82rem' }}
          />
          <button
            type="submit"
            className="btn"
            disabled={savingConfig}
            style={{ background: '#0284C7', color: '#FFFFFF', fontWeight: 600, fontSize: '0.82rem', padding: '8px 16px' }}
          >
            {savingConfig ? <RefreshCw className="spin" size={14} /> : <Save size={14} />}
            Lưu cấu hình ngưỡng
          </button>
        </div>
      </form>

      {/* 2. GHI MẪU THỬ KHOẢNG CÁCH (NGƯỜI THẬT / NGƯỜI KHÁC) */}
      <div style={{
        padding: '16px',
        borderRadius: 12,
        background: 'var(--ground)',
        border: '1px solid var(--border-default)'
      }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 10 }}>
          2. Đo &amp; ghi nhận khoảng cách thử nghiệm (Người thật vs Người khác)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10, marginBottom: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>
              Hồ sơ nhân sự gốc đã đăng ký
            </label>
            <select
              className="form-control"
              value={trialForm.targetStaffId}
              onChange={e => setTrialForm({ ...trialForm, targetStaffId: e.target.value })}
              style={{ background: 'var(--canvas)', color: 'var(--text-headline)', border: '1px solid var(--border-default)', fontSize: '0.82rem' }}
            >
              <option value="">-- Chọn nhân sự có vector gốc --</option>
              {enrolledStaff.map(u => (
                <option key={u.id} value={u.id}>
                  {u.fullname || u.username} (@{u.username})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>
              Nhãn người đứng trước camera
            </label>
            <select
              className="form-control"
              value={trialForm.sampleType}
              onChange={e => setTrialForm({ ...trialForm, sampleType: e.target.value })}
              style={{ background: 'var(--canvas)', color: 'var(--text-headline)', border: '1px solid var(--border-default)', fontSize: '0.82rem' }}
            >
              <option value="GENUINE">Người thật (Đúng chủ hồ sơ)</option>
              <option value="IMPOSTOR">Người khác (Đo khả năng từ chối)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>
              Điều kiện ánh sáng
            </label>
            <input
              className="form-control"
              value={trialForm.lightingCondition}
              onChange={e => setTrialForm({ ...trialForm, lightingCondition: e.target.value })}
              placeholder="Đủ sáng / Ngược sáng / Đèn sân khấu..."
              style={{ background: 'var(--canvas)', color: 'var(--text-headline)', border: '1px solid var(--border-default)', fontSize: '0.82rem' }}
            />
          </div>
        </div>

        {cameraOpen && (
          <div style={{
            width: '100%',
            maxWidth: 360,
            height: 230,
            margin: '0 auto 12px',
            borderRadius: 10,
            overflow: 'hidden',
            background: '#09090b',
            border: '2px solid #0284C7',
            position: 'relative'
          }}>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
            />
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {!cameraOpen ? (
            <button type="button" className="btn outline" onClick={handleOpenTrialCamera} style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              <Camera size={15} /> Mở camera đo mẫu thử
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn"
                disabled={recordingSample || !modelsReady}
                onClick={handleCaptureTrialSample}
                style={{
                  background: trialForm.sampleType === 'GENUINE' ? '#059669' : '#D97706',
                  color: '#FFFFFF',
                  fontSize: '0.82rem',
                  fontWeight: 600
                }}
              >
                {recordingSample ? <RefreshCw className="spin" size={14} /> : (trialForm.sampleType === 'GENUINE' ? <UserCheck size={14} /> : <Users size={14} />)}
                Ghi mẫu {trialForm.sampleType === 'GENUINE' ? 'Người thật' : 'Người khác'}
              </button>
              <button type="button" className="btn outline" onClick={stopCamera} style={{ fontSize: '0.82rem' }}>
                Đóng camera
              </button>
            </>
          )}
        </div>
      </div>

      {/* 3. BẢNG THỐNG KÊ KHOẢNG CÁCH & ĐỀ XUẤT NGƯỠNG */}
      <div style={{
        padding: '16px',
        borderRadius: 12,
        background: 'var(--ground)',
        border: '1px solid var(--border-default)'
      }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 8 }}>
          3. Bảng thống kê phân phối khoảng cách Euclid &amp; đánh giá ngưỡng
        </div>

        {loading ? (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
            Đang tổng hợp bảng thống kê hiệu chỉnh...
          </div>
        ) : !report ? (
          <div style={{ padding: 16, color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
            Chưa có dữ liệu báo cáo hiệu chỉnh.
          </div>
        ) : (
          <>
            <div style={{
              padding: '10px 12px',
              borderRadius: 8,
              background: 'var(--canvas)',
              border: '1px solid var(--border-default)',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
              marginBottom: 12,
              lineHeight: 1.55
            }}>
              <div>
                • Ngưỡng đang áp dụng: <strong style={{ color: '#0284C7', fontWeight: 600 }}>{report.currentThresholdPercent}%</strong> ({report.formula}) •
                FRR (từ chối nhầm người thật): <strong style={{ color: '#D97706', fontWeight: 600 }}>{report.falseRejectRatePercent}%</strong> •
                FAR (chấp nhận nhầm người khác): <strong style={{ color: '#DC2626', fontWeight: 600 }}>{report.falseAcceptRatePercent}%</strong>
              </div>
              <div>
                • Gợi ý tối ưu từ dữ liệu ({report.totalSamples} mẫu): <strong style={{ color: '#059669', fontWeight: 600 }}>Ngưỡng {report.recommendedThresholdPercent}%</strong> (ưu tiên FAR = 0% và độ chính xác {report.accuracyPercent}%).
              </div>
            </div>

            <div style={{ overflowX: 'auto', marginBottom: 14 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                    <th style={{ padding: '8px' }}>Nhóm mẫu thử</th>
                    <th style={{ padding: '8px' }}>Số mẫu</th>
                    <th style={{ padding: '8px' }}>Min d</th>
                    <th style={{ padding: '8px' }}>Trung bình d</th>
                    <th style={{ padding: '8px' }}>Trung vị d</th>
                    <th style={{ padding: '8px' }}>P95 d</th>
                    <th style={{ padding: '8px' }}>Max d</th>
                    <th style={{ padding: '8px' }}>Độ giống TB</th>
                  </tr>
                </thead>
                <tbody style={{ color: 'var(--text-headline)' }}>
                  <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                    <td style={{ padding: '8px', fontWeight: 600, color: '#059669' }}>Người thật (GENUINE)</td>
                    <td style={{ padding: '8px' }}>{report.genuineStats.count}</td>
                    <td style={{ padding: '8px' }}>{report.genuineStats.minDistance ?? '—'}</td>
                    <td style={{ padding: '8px' }}>{report.genuineStats.meanDistance ?? '—'}</td>
                    <td style={{ padding: '8px' }}>{report.genuineStats.medianDistance ?? '—'}</td>
                    <td style={{ padding: '8px' }}>{report.genuineStats.p95Distance ?? '—'}</td>
                    <td style={{ padding: '8px' }}>{report.genuineStats.maxDistance ?? '—'}</td>
                    <td style={{ padding: '8px', fontWeight: 600 }}>{report.genuineStats.meanSimilarity != null ? `${report.genuineStats.meanSimilarity}%` : '—'}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '8px', fontWeight: 600, color: '#DC2626' }}>Người khác (IMPOSTOR)</td>
                    <td style={{ padding: '8px' }}>{report.impostorStats.count}</td>
                    <td style={{ padding: '8px' }}>{report.impostorStats.minDistance ?? '—'}</td>
                    <td style={{ padding: '8px' }}>{report.impostorStats.meanDistance ?? '—'}</td>
                    <td style={{ padding: '8px' }}>{report.impostorStats.medianDistance ?? '—'}</td>
                    <td style={{ padding: '8px' }}>{report.impostorStats.p95Distance ?? '—'}</td>
                    <td style={{ padding: '8px' }}>{report.impostorStats.maxDistance ?? '—'}</td>
                    <td style={{ padding: '8px', fontWeight: 600 }}>{report.impostorStats.meanSimilarity != null ? `${report.impostorStats.meanSimilarity}%` : '—'}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* BẢNG QUÉT NGƯỠNG ỨNG VIÊN */}
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 6 }}>
              Bảng so sánh các mức ngưỡng ứng viên
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-default)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                    <th style={{ padding: '6px 8px' }}>Ngưỡng (%)</th>
                    <th style={{ padding: '6px 8px' }}>Khoảng cách d tối đa</th>
                    <th style={{ padding: '6px 8px' }}>FRR — Từ chối nhầm (%)</th>
                    <th style={{ padding: '6px 8px' }}>FAR — Chấp nhận nhầm (%)</th>
                    <th style={{ padding: '6px 8px' }}>Độ chính xác cân bằng (%)</th>
                  </tr>
                </thead>
                <tbody style={{ color: 'var(--text-headline)' }}>
                  {(report.thresholdSweep || []).map(row => {
                    const isActive = Number(row.thresholdPercent) === Number(report.currentThresholdPercent);
                    return (
                      <tr
                        key={row.thresholdPercent}
                        style={{
                          borderBottom: '1px solid var(--border-default)',
                          background: isActive ? 'rgba(2, 132, 199, 0.10)' : 'transparent'
                        }}
                      >
                        <td style={{ padding: '6px 8px', fontWeight: 600 }}>
                          {row.thresholdPercent}% {isActive ? '(Đang dùng)' : ''}
                        </td>
                        <td style={{ padding: '6px 8px' }}>≤ {row.maxDistance}</td>
                        <td style={{ padding: '6px 8px' }}>{row.falseRejectRatePercent}%</td>
                        <td style={{ padding: '6px 8px', color: row.falseAcceptRatePercent > 0 ? '#DC2626' : '#059669', fontWeight: 600 }}>
                          {row.falseAcceptRatePercent}%
                        </td>
                        <td style={{ padding: '6px 8px', fontWeight: 600 }}>{row.accuracyPercent}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
