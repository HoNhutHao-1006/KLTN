import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import {
  Award, TrendingUp, Users, CheckCircle, AlertTriangle,
  Sliders, Star, Edit3, Plus, Search, RefreshCw, BarChart2,
  Calendar, ShieldAlert, Sparkles, Filter
} from 'lucide-react';

export default function KpiPerformanceHub({ currentUser }) {
  const [activeTab, setActiveTab] = useState('internal'); // 'internal' | 'seasonal' | 'calibration'
  const [evaluations, setEvaluations] = useState([]);
  const [staffPool, setStaffPool] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  // Modal tạo đánh giá nội bộ
  const [showInternalModal, setShowInternalModal] = useState(false);
  const [internalForm, setInternalForm] = useState({
    targetUserId: '',
    targetUserName: '',
    department: 'Vận Hành Sự Kiện',
    period: '2026-Q2',
    selfReviewNote: 'Đạt và vượt chỉ tiêu sự kiện trong quý',
    managerReviewNote: 'Chủ động, giải quyết sự cố hiện trường xuất sắc',
    quantitativeKpis: [
      { name: 'Tỷ lệ hoàn thành nhiệm vụ sự kiện đúng hạn', unit: '%', target: 95, actual: 98, weight: 30, score: 100 },
      { name: 'Điểm hài lòng khách hàng CSAT', unit: 'Điểm', target: 4.5, actual: 4.8, weight: 30, score: 96 },
      { name: 'Kiểm soát ngân sách vận hành không bội chi', unit: '%', target: 100, actual: 95, weight: 40, score: 95 }
    ],
    qualitativeCriteria: [
      { criterion: 'Tiến độ & Tác phong làm việc', weight: 25, selfScore: 5, managerScore: 4, comment: 'Đúng giờ, kỷ luật' },
      { criterion: 'Chuyên môn & Kỹ thuật sự kiện', weight: 25, selfScore: 4, managerScore: 4, comment: 'Xử lý âm thanh ánh sáng chuẩn' },
      { criterion: 'Kỹ năng mềm & Giao tiếp', weight: 25, selfScore: 4, managerScore: 5, comment: 'Hỗ trợ khách hàng chu đáo' },
      { criterion: 'Thái độ & Tinh thần đồng đội', weight: 25, selfScore: 5, managerScore: 5, comment: 'Nhiệt huyết, hỗ trợ đồng nghiệp' }
    ]
  });

  // Modal phiếu ngắn sau ca cho nhân sự thời vụ (do Trưởng ca chấm)
  const [showSeasonalModal, setShowSeasonalModal] = useState(false);
  const [seasonalForm, setSeasonalForm] = useState({
    targetUserId: '',
    targetUserName: '',
    shiftId: '',
    shiftName: 'Ca Sáng Lễ Hội Lumina Wave',
    shiftDate: new Date().toISOString().split('T')[0],
    punctuality: 5,
    uniformAttire: 5,
    attitude: 5,
    procedureCompliance: 5,
    incidentHandling: 4,
    leaderNote: 'Tác phong rất tốt, chủ động đón tiếp khách',
    hrRecommendation: 'NONE', // 'NONE' | 'UPGRADE_PREFERRED' | 'MONITOR' | 'PROPOSE_SUSPEND'
    hrRecommendationReason: ''
  });

  // Modal Hiệu chuẩn HR (Calibration Meeting)
  const [calibrationModal, setCalibrationModal] = useState(null);
  const [calibratedScore, setCalibratedScore] = useState(85);
  const [anomalyFlag, setAnomalyFlag] = useState(false);
  const [calibrationNote, setCalibrationNote] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetKpiData {
          getKpiEvaluations {
            id evaluationType targetUserId targetUserName department period evaluatorName
            quantitativeKpis { name unit target actual weight score }
            qualitativeCriteria { criterion weight selfScore managerScore comment }
            selfReviewNote managerReviewNote calibrationStatus finalScore ratingRank calibrationAnomalyFlag
            shiftName shiftDate seasonalCriteria { punctuality uniformAttire attitude procedureCompliance incidentHandling }
            seasonalScore trustScoreContribution leaderNote hrRecommendation hrRecommendationReason
          }
          getSeasonalStaffProfiles {
            id userId fullName phone age averageRating cumulativeWorkDays
          }
        }
      `);

      if (res?.getKpiEvaluations) setEvaluations(res.getKpiEvaluations);
      if (res?.getSeasonalStaffProfiles) setStaffPool(res.getSeasonalStaffProfiles);
    } catch (err) {
      console.error('Lỗi tải dữ liệu KPI:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Lưu đánh giá nội bộ
  const handleSaveInternal = async (e) => {
    e.preventDefault();
    try {
      await fetchGraphQL(`
        mutation SubmitKpi($input: KpiEvaluationInput!) {
          submitKpiEvaluation(input: $input) {
            id
            finalScore
            ratingRank
          }
        }
      `, {
        input: {
          evaluationType: 'INTERNAL_STAFF',
          targetUserId: internalForm.targetUserId || staffPool[0]?.userId || 'usr-1',
          targetUserName: internalForm.targetUserName || staffPool[0]?.fullName || 'Nguyễn Văn A',
          department: internalForm.department,
          period: internalForm.period,
          evaluatorId: currentUser?.id || currentUser?._id,
          evaluatorName: currentUser?.name || currentUser?.fullname || 'Trưởng phòng Nhân sự',
          selfReviewNote: internalForm.selfReviewNote,
          managerReviewNote: internalForm.managerReviewNote,
          quantitativeKpisJson: JSON.stringify(internalForm.quantitativeKpis),
          qualitativeCriteriaJson: JSON.stringify(internalForm.qualitativeCriteria)
        }
      });

      setShowInternalModal(false);
      setMessage({ type: 'success', text: 'Đã hoàn thành đánh giá KPI nhân viên nội bộ!' });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi lưu KPI' });
    }
  };

  // Lưu phiếu ngắn thời vụ
  const handleSaveSeasonal = async (e) => {
    e.preventDefault();
    try {
      await fetchGraphQL(`
        mutation SubmitSeasonalKpi($input: KpiEvaluationInput!) {
          submitKpiEvaluation(input: $input) {
            id
            seasonalScore
            trustScoreContribution
          }
        }
      `, {
        input: {
          evaluationType: 'SEASONAL_POST_SHIFT',
          targetUserId: seasonalForm.targetUserId || staffPool[0]?.userId || 'usr-1',
          targetUserName: seasonalForm.targetUserName || staffPool[0]?.fullName || 'Nhân sự thời vụ',
          shiftName: seasonalForm.shiftName,
          shiftDate: seasonalForm.shiftDate,
          evaluatorId: currentUser?.id || currentUser?._id,
          evaluatorName: currentUser?.name || currentUser?.fullname || 'Trưởng ca hiện trường',
          punctuality: Number(seasonalForm.punctuality),
          uniformAttire: Number(seasonalForm.uniformAttire),
          attitude: Number(seasonalForm.attitude),
          procedureCompliance: Number(seasonalForm.procedureCompliance),
          incidentHandling: Number(seasonalForm.incidentHandling),
          leaderNote: seasonalForm.leaderNote,
          hrRecommendation: seasonalForm.hrRecommendation,
          hrRecommendationReason: seasonalForm.hrRecommendationReason
        }
      });

      setShowSeasonalModal(false);
      setMessage({
        type: 'success',
        text: 'Đã ghi nhận phiếu đánh giá ca làm việc và tự động cộng dồn vào Điểm Tin Cậy!'
      });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi lưu đánh giá thời vụ' });
    }
  };

  // Lưu hiệu chuẩn điểm HR
  const handleSaveCalibration = async () => {
    if (!calibrationModal) return;
    try {
      let rank = 'A';
      if (calibratedScore >= 95) rank = 'A+';
      else if (calibratedScore >= 80) rank = 'A';
      else if (calibratedScore >= 70) rank = 'B';
      else rank = 'C';

      await fetchGraphQL(`
        mutation Calibrate($id: ID!, $score: Float!, $rank: String, $flag: Boolean, $note: String) {
          calibrateKpiEvaluation(kpiId: $id, finalScore: $score, ratingRank: $rank, anomalyFlag: $flag, note: $note) {
            id
            calibrationStatus
            finalScore
          }
        }
      `, {
        id: calibrationModal.id,
        score: Number(calibratedScore),
        rank,
        flag: anomalyFlag,
        note: calibrationNote
      });

      setCalibrationModal(null);
      setMessage({ type: 'success', text: 'Đã cập nhật hiệu chuẩn phân bố điểm thành công!' });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi hiệu chuẩn điểm' });
    }
  };

  const internalEvals = evaluations.filter(e => e.evaluationType === 'INTERNAL_STAFF');
  const seasonalEvals = evaluations.filter(e => e.evaluationType === 'SEASONAL_POST_SHIFT');

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1300, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Award size={26} color="var(--spotlight)" />
            <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>
              Đánh Giá KPI Nhân Viên & Điểm Tin Cậy 360° (HR Performance Hub)
            </h2>
          </div>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Hai luồng chuẩn hóa: Nhân viên nội bộ (Định kỳ, hiệu chuẩn HR) & Nhân sự thời vụ (Phiếu ngắn sau ca, tích lũy điểm tin cậy).
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => setShowInternalModal(true)}
            className="btn"
            style={{ padding: '8px 14px', fontSize: '0.8rem', background: 'var(--spotlight)', color: '#fff', fontWeight: 700 }}
          >
            <Plus size={15} /> Tạo Phiếu KPI Nội Bộ
          </button>
          <button
            onClick={() => setShowSeasonalModal(true)}
            className="btn outline"
            style={{ padding: '8px 14px', fontSize: '0.8rem', fontWeight: 700 }}
          >
            <Star size={15} color="#F59E0B" /> Trưởng Ca Đánh Giá Sau Ca
          </button>
        </div>
      </div>

      {message && (
        <div style={{
          padding: '10px 16px', borderRadius: 8, marginBottom: 16,
          background: message.type === 'error' ? '#FEE2E2' : '#DEF7EC',
          color: message.type === 'error' ? '#B91C1C' : '#03543F',
          fontSize: '0.85rem'
        }}>
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid var(--border-color)', paddingBottom: 10, marginBottom: 20 }}>
        <button
          onClick={() => setActiveTab('internal')}
          style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: '0.84rem',
            background: activeTab === 'internal' ? 'var(--lacquer-red-soft)' : 'transparent',
            color: activeTab === 'internal' ? 'var(--spotlight)' : 'var(--text-secondary)'
          }}
        >
          🏢 1. Nhân Viên Nội Bộ (Tháng / Quý & 360°)
        </button>
        <button
          onClick={() => setActiveTab('seasonal')}
          style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: '0.84rem',
            background: activeTab === 'seasonal' ? 'var(--lacquer-red-soft)' : 'transparent',
            color: activeTab === 'seasonal' ? 'var(--spotlight)' : 'var(--text-secondary)'
          }}
        >
          ⏱️ 2. Nhân Sự Thời Vụ (Phiếu Sau Ca & Điểm Tin Cậy)
        </button>
        <button
          onClick={() => setActiveTab('calibration')}
          style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: '0.84rem',
            background: activeTab === 'calibration' ? 'var(--lacquer-red-soft)' : 'transparent',
            color: activeTab === 'calibration' ? 'var(--spotlight)' : 'var(--text-secondary)'
          }}
        >
          ⚖️ 3. Họp Hiệu Chuẩn HR (Calibration & Chống Lệch Điểm)
        </button>
      </div>

      {/* ── TAB 1: NHÂN VIÊN NỘI BỘ ── */}
      {activeTab === 'internal' && (
        <div className="placard">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 14px' }}>Nhân viên</th>
                <th style={{ padding: '12px 14px' }}>Bộ phận</th>
                <th style={{ padding: '12px 14px' }}>Kỳ đánh giá</th>
                <th style={{ padding: '12px 14px' }}>Người đánh giá</th>
                <th style={{ padding: '12px 14px' }}>Điểm tổng</th>
                <th style={{ padding: '12px 14px' }}>Xếp loại</th>
                <th style={{ padding: '12px 14px' }}>Hiệu chuẩn HR</th>
              </tr>
            </thead>
            <tbody>
              {internalEvals.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                    Chưa có phiếu đánh giá nội bộ nào. Nhấn "Tạo Phiếu KPI Nội Bộ" để tạo phiếu mới.
                  </td>
                </tr>
              ) : (
                internalEvals.map(item => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700 }}>{item.targetUserName}</td>
                    <td style={{ padding: '12px 14px' }}>{item.department}</td>
                    <td style={{ padding: '12px 14px' }}>{item.period}</td>
                    <td style={{ padding: '12px 14px' }}>{item.evaluatorName || 'Quản lý'}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 800, color: 'var(--spotlight)' }}>
                      {item.finalScore} / 100
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700, background: '#DEF7EC', color: '#03543F' }}>
                        {item.ratingRank || 'A'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {item.calibrationAnomalyFlag ? (
                        <span style={{ fontSize: '0.72rem', background: '#FEE2E2', color: '#B91C1C', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                          ⚠️ Cờ lệch điểm
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 700 }}>
                          ✓ Bình thường
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 2: NHÂN SỰ THỜI VỤ ── */}
      {activeTab === 'seasonal' && (
        <div className="placard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
              ⏱️ Phiếu Chấm Nhanh Sau Ca & Bảng Tích Lũy Điểm Tin Cậy
            </h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Quy tắc: Điểm thấp KHÔNG tự động phạt/chặn, chỉ tạo đề xuất cho HR xem xét có lý do.
            </span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 14px' }}>Nhân sự</th>
                <th style={{ padding: '12px 14px' }}>Ca làm việc</th>
                <th style={{ padding: '12px 14px' }}>Điểm phiếu (1-5⭐)</th>
                <th style={{ padding: '12px 14px' }}>Đóng góp tin cậy</th>
                <th style={{ padding: '12px 14px' }}>Ghi chú của Trưởng ca</th>
                <th style={{ padding: '12px 14px' }}>Đề xuất cho HR</th>
              </tr>
            </thead>
            <tbody>
              {seasonalEvals.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                    Chưa có phiếu đánh giá thời vụ nào. Nhấn "Trưởng Ca Đánh Giá Sau Ca" để thử nghiệm.
                  </td>
                </tr>
              ) : (
                seasonalEvals.map(item => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700 }}>{item.targetUserName}</td>
                    <td style={{ padding: '12px 14px' }}>{item.shiftName} ({item.shiftDate})</td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ fontWeight: 800, color: '#D97706' }}>⭐ {item.seasonalScore || 5.0}</span>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#10B981', fontWeight: 700 }}>
                      +{item.trustScoreContribution || 0.1}
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {item.leaderNote || 'Tác phong chuẩn mực'}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {item.hrRecommendation === 'PROPOSE_SUSPEND' ? (
                        <span style={{ fontSize: '0.72rem', background: '#FEE2E2', color: '#B91C1C', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                          🚨 Đề xuất HR thẩm tra
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.72rem', background: '#DEF7EC', color: '#03543F', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                          Ưu tiên mời ca
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 3: HIỆU CHUẨN HR ── */}
      {activeTab === 'calibration' && (
        <div className="placard">
          <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem', fontWeight: 800 }}>
            ⚖️ Họp Hiệu Chuẩn HR (Calibration Meeting & Anomaly Detection)
          </h3>
          <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Giúp HR xem phân bố điểm giữa các Trưởng ca / Quản lý để phát hiện quản lý chấm quá khắt khe hoặc quá nới tay.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
            <div style={{ padding: 14, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Điểm Trung Bình Toàn Công Ty</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1E293B', marginTop: 4 }}>84.5 / 100</div>
            </div>
            <div style={{ padding: 14, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Tỷ Lệ Xếp Loại A+ / A</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#10B981', marginTop: 4 }}>62.0%</div>
            </div>
            <div style={{ padding: 14, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Cờ Cảnh Báo Lệch Bất Thường</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#EF4444', marginTop: 4 }}>
                {internalEvals.filter(e => e.calibrationAnomalyFlag).length} ca
              </div>
            </div>
            <div style={{ padding: 14, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Trạng Thái Hiệu Chuẩn</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#6366F1', marginTop: 4 }}>Đang Mở</div>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '10px 12px' }}>Nhân viên</th>
                <th style={{ padding: '10px 12px' }}>Điểm Quản lý</th>
                <th style={{ padding: '10px 12px' }}>Điểm Hiệu chuẩn HR</th>
                <th style={{ padding: '10px 12px' }}>Xếp loại sau hiệu chuẩn</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {internalEvals.map(e => (
                <tr key={e.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 700 }}>{e.targetUserName}</td>
                  <td style={{ padding: '10px 12px' }}>{e.finalScore} điểm</td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--spotlight)' }}>{e.finalScore} điểm</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700, background: '#DEF7EC', color: '#03543F' }}>
                      {e.ratingRank || 'A'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                    <button
                      onClick={() => {
                        setCalibrationModal(e);
                        setCalibratedScore(e.finalScore);
                        setAnomalyFlag(!!e.calibrationAnomalyFlag);
                      }}
                      className="btn outline"
                      style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                    >
                      <Sliders size={13} /> Điều Chỉnh
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── MODAL TẠO PHIẾU KPI NỘI BỘ ── */}
      {showInternalModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.25rem', fontWeight: 800 }}>
              Tạo Phiếu Đánh Giá KPI Nhân Viên Nội Bộ (360°)
            </h3>
            <form onSubmit={handleSaveInternal} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Chọn nhân viên *</label>
                  <select
                    required
                    onChange={e => {
                      const staff = staffPool.find(s => (s.userId || s.id) === e.target.value);
                      setInternalForm({
                        ...internalForm,
                        targetUserId: e.target.value,
                        targetUserName: staff?.fullName || ''
                      });
                    }}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  >
                    <option value="">-- Chọn nhân viên --</option>
                    {staffPool.map(s => (
                      <option key={s.id} value={s.userId || s.id}>{s.fullName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Kỳ đánh giá *</label>
                  <select
                    value={internalForm.period}
                    onChange={e => setInternalForm({ ...internalForm, period: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  >
                    <option value="2026-Q1">Quý 1 / 2026</option>
                    <option value="2026-Q2">Quý 2 / 2026</option>
                    <option value="2026-Tháng 6">Tháng 6 / 2026</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Nhận xét của nhân viên tự đánh giá</label>
                <textarea
                  rows={2}
                  value={internalForm.selfReviewNote}
                  onChange={e => setInternalForm({ ...internalForm, selfReviewNote: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Nhận xét & đánh giá của Quản lý trực tiếp *</label>
                <textarea
                  rows={2}
                  required
                  value={internalForm.managerReviewNote}
                  onChange={e => setInternalForm({ ...internalForm, managerReviewNote: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowInternalModal(false)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC' }}>
                  Hủy
                </button>
                <button type="submit" style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: 'var(--spotlight)', color: '#fff', fontWeight: 700 }}>
                  Lưu Phiếu KPI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL PHIẾU NGẮN THỜI VỤ ── */}
      {showSeasonalModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.2rem', fontWeight: 800 }}>
              ⏱️ Phiếu Chấm Nhanh Sau Ca (Trưởng Ca Chấm)
            </h3>
            <form onSubmit={handleSaveSeasonal} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Nhân sự thời vụ *</label>
                <select
                  required
                  onChange={e => {
                    const staff = staffPool.find(s => (s.userId || s.id) === e.target.value);
                    setSeasonalForm({
                      ...seasonalForm,
                      targetUserId: e.target.value,
                      targetUserName: staff?.fullName || ''
                    });
                  }}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                >
                  <option value="">-- Chọn nhân sự --</option>
                  {staffPool.map(s => (
                    <option key={s.id} value={s.userId || s.id}>{s.fullName} ({s.averageRating || 5}⭐)</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, textAlign: 'center' }}>
                <div>
                  <label style={{ fontSize: '0.68rem', fontWeight: 700 }}>Đúng giờ</label>
                  <input
                    type="number" min="1" max="5"
                    value={seasonalForm.punctuality}
                    onChange={e => setSeasonalForm({ ...seasonalForm, punctuality: e.target.value })}
                    style={{ width: '100%', textAlign: 'center', padding: '6px 4px', borderRadius: 6, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.68rem', fontWeight: 700 }}>Trang phục</label>
                  <input
                    type="number" min="1" max="5"
                    value={seasonalForm.uniformAttire}
                    onChange={e => setSeasonalForm({ ...seasonalForm, uniformAttire: e.target.value })}
                    style={{ width: '100%', textAlign: 'center', padding: '6px 4px', borderRadius: 6, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.68rem', fontWeight: 700 }}>Thái độ</label>
                  <input
                    type="number" min="1" max="5"
                    value={seasonalForm.attitude}
                    onChange={e => setSeasonalForm({ ...seasonalForm, attitude: e.target.value })}
                    style={{ width: '100%', textAlign: 'center', padding: '6px 4px', borderRadius: 6, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.68rem', fontWeight: 700 }}>Tuân thủ</label>
                  <input
                    type="number" min="1" max="5"
                    value={seasonalForm.procedureCompliance}
                    onChange={e => setSeasonalForm({ ...seasonalForm, procedureCompliance: e.target.value })}
                    style={{ width: '100%', textAlign: 'center', padding: '6px 4px', borderRadius: 6, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.68rem', fontWeight: 700 }}>Sự cố</label>
                  <input
                    type="number" min="1" max="5"
                    value={seasonalForm.incidentHandling}
                    onChange={e => setSeasonalForm({ ...seasonalForm, incidentHandling: e.target.value })}
                    style={{ width: '100%', textAlign: 'center', padding: '6px 4px', borderRadius: 6, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Nhận xét sau ca</label>
                <textarea
                  rows={2}
                  value={seasonalForm.leaderNote}
                  onChange={e => setSeasonalForm({ ...seasonalForm, leaderNote: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Đề xuất cho HR xem xét (Không tự chặn)</label>
                <select
                  value={seasonalForm.hrRecommendation}
                  onChange={e => setSeasonalForm({ ...seasonalForm, hrRecommendation: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                >
                  <option value="NONE">Bình thường (Tiếp tục cộng dồn tin cậy)</option>
                  <option value="UPGRADE_PREFERRED">Khen thưởng / Ưu tiên xếp ca VIP</option>
                  <option value="PROPOSE_SUSPEND">Đề xuất HR xem xét tạm ngưng (Bắt buộc nêu lý do)</option>
                </select>
              </div>

              {seasonalForm.hrRecommendation === 'PROPOSE_SUSPEND' && (
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#B91C1C' }}>Lý do đề xuất HR xem xét *</label>
                  <textarea
                    rows={2}
                    required
                    value={seasonalForm.hrRecommendationReason}
                    onChange={e => setSeasonalForm({ ...seasonalForm, hrRecommendationReason: e.target.value })}
                    placeholder="Nêu rõ lý do vi phạm hoặc thái độ không phù hợp..."
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #EF4444', marginTop: 4 }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowSeasonalModal(false)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC' }}>
                  Hủy
                </button>
                <button type="submit" style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: 'var(--spotlight)', color: '#fff', fontWeight: 700 }}>
                  Gửi Đánh Giá Ca
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL HIỆU CHUẨN ĐIỂM ── */}
      {calibrationModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 440 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.2rem', fontWeight: 800 }}>
              Hiệu Chuẩn Điểm: {calibrationModal.targetUserName}
            </h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Điểm sau hiệu chuẩn (0 - 100)</label>
              <input
                type="number"
                min="0" max="100"
                value={calibratedScore}
                onChange={e => setCalibratedScore(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <input
                type="checkbox"
                id="anomalyCheck"
                checked={anomalyFlag}
                onChange={e => setAnomalyFlag(e.target.checked)}
              />
              <label htmlFor="anomalyCheck" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
                Đánh dấu cờ lệch bất thường (Cần giải trình)
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setCalibrationModal(null)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC' }}>
                Đóng
              </button>
              <button type="button" onClick={handleSaveCalibration} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: 'var(--spotlight)', color: '#fff', fontWeight: 700 }}>
                Lưu Hiệu Chuẩn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
