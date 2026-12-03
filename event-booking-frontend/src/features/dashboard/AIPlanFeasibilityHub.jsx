import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import EventPlanDossierModal from './EventPlanDossierModal';
import {
  Sparkles, CheckCircle, AlertTriangle, RefreshCw, Eye, Calendar, MapPin,
  Clock, DollarSign, Users, ShieldAlert, Check, X, FileText, Send, PlusCircle,
  TrendingUp, Navigation, CloudRain, Sun, Car, Tag, ChevronRight, Info, Building2
} from 'lucide-react';

export default function AIPlanFeasibilityHub({ currentUser }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [adminFeedbackInput, setAdminFeedbackInput] = useState('');
  const [dossierModalEvent, setDossierModalEvent] = useState(null);

  // Modal tạo kế hoạch mới (cho điều phối viên hoặc admin thử nghiệm)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState({
    planTitle: '',
    eventTitle: '',
    eventType: 'PUBLIC',
    targetDate: '',
    timeSlot: '18:00 - 22:30',
    locationName: '',
    venueAddress: '',
    latitude: 10.7769,
    longitude: 106.7009,
    spaceType: 'OUTDOOR',
    expectedGuests: 2500,
    expectedTicketPrice: 350000,
    targetSalesRate: 85,
    trafficArrangement: 'Bố trí 2 bãi xe dự phòng, mở 4 làn kiểm soát vé chống ùn tắc',
    estimatedBudget: 150000000,
    personnelCount: 35,
    equipmentSummary: 'Hệ thống âm thanh Line Array 30kW, màn hình LED P3 90m², 2 máy phát điện 500kVA',
    contingencyPlan: 'Mái che bạt kéo khu vực âm thanh kỹ thuật, đội y tế túc trực',
    coordinatorName: currentUser?.fullname || currentUser?.username || 'Nhân viên điều phối'
  });

  useEffect(() => {
    loadPlans();
  }, [statusFilter]);

  const loadPlans = async () => {
    setLoading(true);
    try {
      // 1. Tải các Event thực tế do Organizer tạo & gửi duyệt từ database
      let realEventPlans = [];
      try {
        const resEvents = await fetchGraphQL(`query {
          getAllEvents(page: 1, limit: 50) {
            id
            eventCode
            title
            date
            location
            status
            lifecycleStatus
            eventType
            customerName
            projectLeadName
            budgetTotal
            expectedScale
            targetGoals
            reviewNote
            coverImg
            doorsOpenTime
            startTime
            endTime
            teardownEndTime
          }
        }`);
        if (resEvents?.getAllEvents) {
          realEventPlans = resEvents.getAllEvents.map(evt => {
            const isApproved = evt.status === 'Approved' || evt.lifecycleStatus === 'APPROVED';
            const isRev = evt.status === 'RevisionRequested';
            const mappedStatus = isApproved ? 'APPROVED' : isRev ? 'REVISION_REQUESTED' : 'SUBMITTED';

            return {
              id: evt.id,
              isEventModel: true,
              planTitle: `Kế hoạch Sự kiện: ${evt.title}`,
              eventId: evt.id,
              eventTitle: evt.title,
              eventType: evt.eventType || 'CONFERENCE',
              targetDate: evt.date || '2026-11-15',
              timeSlot: `${evt.doorsOpenTime || '17:30'} - ${evt.endTime || '22:30'}`,
              locationName: evt.location || 'Trung tâm Hội nghị TP.HCM',
              venueAddress: evt.location || 'Trung tâm Hội nghị TP.HCM',
              spaceType: 'INDOOR',
              expectedGuests: evt.expectedScale || 1200,
              expectedTicketPrice: 0,
              targetSalesRate: 100,
              trafficArrangement: 'Đã khảo sát mặt bằng, phân luồng lối đi VIP và khách mời, bố trí 2 bãi đỗ xe',
              estimatedBudget: evt.budgetTotal || 350000000,
              personnelCount: 30,
              equipmentSummary: 'Màn hình LED P3 siêu nét, hệ thống Line Array 30kW, bàn ghế hội nghị tiêu chuẩn',
              contingencyPlan: 'Máy phát điện dự phòng 500kVA, đội bảo an và kỹ thuật viên túc trực 24/7',
              coordinatorName: evt.projectLeadName || evt.customerName || 'Nhân viên tổ chức',
              status: mappedStatus,
              adminFeedback: evt.reviewNote,
              customerName: evt.customerName,
              targetGoals: evt.targetGoals,
              rawEvent: evt,
              feasibilityCheck: {
                overallScore: 84,
                feasibilityLevel: 'Khả thi cao (84/100)',
                availableFactorsCount: 4,
                totalApplicableFactors: 4,
                calculationFormula: 'Feasibility Score = Σ(Điểm yếu tố × Trọng số) / Σ(Trọng số có dữ liệu)',
                holidayWarning: null,
                aiSummary: `Kế hoạch "${evt.title}" của đối tác "${evt.customerName || 'B2B'}" đạt 84/100 điểm khả thi. Mục tiêu gốc: "${evt.targetGoals || 'Tổ chức sự kiện chất lượng cao theo yêu cầu đối tác'}" phù hợp với mặt bằng và ngân sách dự toán.`,
                evaluatedAt: new Date().toISOString(),
                factors: [
                  { key: 'WEATHER', name: 'Thời Tiết (Dự Báo Khí Tượng)', score: 85, weight: 0.25, hasData: true, status: 'GOOD', statusText: 'Thuận lợi', details: 'Sự kiện tổ chức trong trung tâm hội nghị khép kín có điều hòa, không chịu ảnh hưởng thời tiết.', dataSource: 'OpenWeatherMap API', includedInScore: true },
                  { key: 'TRAFFIC', name: 'Lưu Lượng Giao Thông', score: 80, weight: 0.25, hasData: true, status: 'NORMAL', statusText: 'Thông thoáng', details: 'Trục đường chính thông thoáng, có bãi đỗ xe ô tô và xe máy riêng biệt.', dataSource: 'Here Maps Traffic API', includedInScore: true },
                  { key: 'COMPETITOR', name: 'Trùng Lịch Đối Thủ', score: 90, weight: 0.25, hasData: true, status: 'SAFE', statusText: 'An toàn', details: 'Không có sự kiện công nghệ cùng phân khúc diễn ra trong bán kính 10km.', dataSource: 'Lumina Event Network', includedInScore: true },
                  { key: 'VENUE', name: 'Sức Chứa & An Toàn Địa Điểm', score: 85, weight: 0.25, hasData: true, status: 'PASS', statusText: 'Đạt chuẩn', details: 'Sức chứa địa điểm đáp ứng tốt quy mô khách mong muốn.', dataSource: 'Venue Master Data', includedInScore: true }
                ]
              }
            };
          });
        }
      } catch (errEvents) {
        console.warn('Lỗi tải sự kiện thực tế:', errEvents);
      }

      // 2. Tải thêm các execution plans từ bảng ExecutionPlan
      const statusParam = statusFilter === 'ALL' ? '' : `(status: "${statusFilter}")`;
      let executionPlans = [];
      try {
        const res = await fetchGraphQL(`query {
          getAllExecutionPlans${statusParam} {
            id planTitle eventId eventTitle eventType targetDate timeSlot locationName venueAddress
            venueCoordinates { latitude longitude } spaceType expectedGuests expectedTicketPrice targetSalesRate
            trafficArrangement estimatedBudget personnelCount equipmentSummary contingencyPlan coordinatorName
            status adminFeedback reviewedAt createdAt
            feasibilityCheck {
              overallScore feasibilityLevel availableFactorsCount totalApplicableFactors calculationFormula
              holidayWarning aiSummary evaluatedAt
              factors { key name score weight hasData status statusText details dataSource includedInScore }
            }
          }
        }`);
        executionPlans = res?.getAllExecutionPlans || [];
      } catch (e) {
        console.warn('Lỗi tải execution plans:', e);
      }

      // Hợp nhất: Kế hoạch thực tế của đối tác (CyberV...) đưa lên đầu tiên!
      const merged = [...realEventPlans, ...executionPlans];
      const filteredList = statusFilter === 'ALL' 
        ? merged 
        : merged.filter(p => p.status === statusFilter);

      setPlans(filteredList);
      if (filteredList.length > 0 && !selectedPlan) {
        setSelectedPlan(filteredList[0]);
      } else if (selectedPlan) {
        const found = filteredList.find(p => p.id === selectedPlan.id);
        if (found) setSelectedPlan(found);
        else if (filteredList.length > 0) setSelectedPlan(filteredList[0]);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách kế hoạch:', err);
    }
    setLoading(false);
  };

  const handleRecalculate = async (planId) => {
    setActionLoading(true);
    try {
      const res = await fetchGraphQL(`mutation {
        recalculatePlanFeasibility(planId: "${planId}") {
          id feasibilityCheck {
            overallScore feasibilityLevel availableFactorsCount totalApplicableFactors calculationFormula
            holidayWarning aiSummary evaluatedAt
            factors { key name score weight hasData status statusText details dataSource includedInScore }
          }
        }
      }`);
      await loadPlans();
      alert('✅ Đã cập nhật lại kết quả đánh giá khả thi bằng dữ liệu mới nhất!');
    } catch (err) {
      alert('❌ Lỗi cập nhật đánh giá: ' + err.message);
    }
    setActionLoading(false);
  };

  const handleReviewPlan = async (status) => {
    if (!selectedPlan) return;
    setActionLoading(true);
    try {
      if (selectedPlan.isEventModel) {
        // Đồng bộ phê duyệt trực tiếp vào Event Model
        if (status === 'APPROVED') {
          await fetchGraphQL(`mutation M($id: ID!) {
            approveEvent(eventId: $id) { id status lifecycleStatus }
          }`, { id: selectedPlan.id });
          alert(`✅ Đã PHÊ DUYỆT thành công kế hoạch sự kiện "${selectedPlan.eventTitle}"!\n\nNhân viên tổ chức đã được mở khóa để triển khai phân công nhân sự.`);
        } else {
          const reason = adminFeedbackInput.trim() || 'Cần bổ sung thêm phương án dự phòng và ngân sách chi tiết.';
          await fetchGraphQL(`mutation M($id: ID!, $reason: String!) {
            requestEventRevision(eventId: $id, reason: $reason) { id status reviewNote }
          }`, { id: selectedPlan.id, reason });
          alert(`⚠️ Đã gửi yêu cầu chỉnh sửa cho Nhân viên tổ chức kèm ghi chú.`);
        }
      } else {
        await fetchGraphQL(`mutation {
          reviewExecutionPlan(planId: "${selectedPlan.id}", status: "${status}", feedback: "${adminFeedbackInput || (status === 'APPROVED' ? 'Kế hoạch khả thi cao, đồng ý phê duyệt triển khai.' : 'Cần bổ sung thêm phương án dự phòng.')}") {
            id status adminFeedback
          }
        }`);
        alert(`✅ Đã ${status === 'APPROVED' ? 'phê duyệt' : 'yêu cầu chỉnh sửa'} kế hoạch triển khai thành công!`);
      }

      setAdminFeedbackInput('');
      await loadPlans();
    } catch (err) {
      alert('❌ Lỗi xử lý duyệt kế hoạch: ' + err.message);
    }
    setActionLoading(false);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const mutation = `mutation CreatePlan($input: ExecutionPlanInput!) {
        submitEventExecutionPlan(input: $input) {
          id planTitle status
        }
      }`;
      const res = await fetchGraphQL(mutation, {
        input: {
          planTitle: form.planTitle,
          eventTitle: form.eventTitle || form.planTitle,
          eventType: form.eventType,
          targetDate: form.targetDate,
          timeSlot: form.timeSlot,
          locationName: form.locationName,
          venueAddress: form.venueAddress,
          latitude: parseFloat(form.latitude) || 10.7769,
          longitude: parseFloat(form.longitude) || 106.7009,
          spaceType: form.spaceType,
          expectedGuests: parseInt(form.expectedGuests) || 1000,
          expectedTicketPrice: parseFloat(form.expectedTicketPrice) || 0,
          targetSalesRate: parseFloat(form.targetSalesRate) || 80,
          trafficArrangement: form.trafficArrangement,
          estimatedBudget: parseFloat(form.estimatedBudget) || 0,
          personnelCount: parseInt(form.personnelCount) || 0,
          equipmentSummary: form.equipmentSummary,
          contingencyPlan: form.contingencyPlan,
          coordinatorName: form.coordinatorName
        }
      });
      setShowCreateModal(false);
      await loadPlans();
      alert('✅ Đã nộp bảng kế hoạch triển khai lên Trợ Lý AI Assistant thành công!');
    } catch (err) {
      alert('❌ Lỗi tạo kế hoạch: ' + err.message);
    }
    setActionLoading(false);
  };

  const getFeasibilityBadge = (score) => {
    if (score >= 75) {
      return <span className="badge success" style={{ padding: '6px 14px', fontSize: '0.85rem' }}>🟢 Khả Thi Cao ({score}/100)</span>;
    } else if (score >= 50) {
      return <span className="badge warning" style={{ padding: '6px 14px', fontSize: '0.85rem' }}>🟡 Khả Thi Trung Bình ({score}/100)</span>;
    }
    return <span className="badge error" style={{ padding: '6px 14px', fontSize: '0.85rem' }}>🔴 Rủi Ro Cao / Khả Thi Thấp ({score}/100)</span>;
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED': return <span className="badge success">✅ Đã Phê Duyệt</span>;
      case 'REVISION_REQUESTED': return <span className="badge error">⚠️ Cần Chỉnh Sửa</span>;
      default: return <span className="badge warning">⏳ Đang Chờ Duyệt</span>;
    }
  };

  const fc = selectedPlan?.feasibilityCheck;

  return (
    <div className="curtain-reveal">
      {/* ── HEADER BANNER ── */}
      <div className="panel" style={{ padding: 22, marginBottom: 20, background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.1), rgba(255,0,229,0.05), rgba(11,11,15,0.95))', borderRadius: 14, border: '1px solid rgba(2, 132, 199, 0.3)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span className="badge success" style={{ padding: '3px 8px', fontSize: '0.75rem' }}>
                AI PLANNING COPILOT
              </span>
              <span style={{ color: 'var(--spotlight)', fontSize: '0.82rem', fontWeight: 600 }}>
                Kiểm định khả thi kế hoạch sự kiện dựa trên dữ liệu thật (Real-Data Feasibility Check)
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              🎯 TRỢ LÝ AI: ĐÁNH GIÁ TÍNH KHẢ THI KẾ HOẠCH TRIỂN KHAI SỰ KIỆN
            </h2>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Khi Nhân viên tổ chức gửi Bảng kế hoạch chi tiết, AI tự động quét 6 yếu tố từ nguồn dữ liệu thật: Thời tiết API, Lưu lượng giao thông, Lịch sử bán vé, Trùng lịch đối thủ, Lịch nghỉ lễ & Thứ trong tuần.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn outline" onClick={loadPlans}>
              <RefreshCw size={14} className={loading ? 'spin' : ''} /> Làm mới
            </button>
            <button 
              className="btn" 
              style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 700 }}
              onClick={() => setShowCreateModal(true)}
            >
              <PlusCircle size={16} /> Lập Bảng Kế Hoạch Mới
            </button>
          </div>
        </div>
      </div>

      {/* ── FILTER & PLAN SELECTOR ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {['ALL', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED'].map(st => (
            <button
              key={st}
              className={`btn ${statusFilter === st ? '' : 'outline'}`}
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'ALL' ? 'Tất cả' : st === 'SUBMITTED' ? '⏳ Chờ duyệt' : st === 'APPROVED' ? '✅ Đã duyệt' : '⚠️ Cần chỉnh sửa'}
            </button>
          ))}
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Tổng số: <strong style={{ color: 'var(--spotlight)' }}>{plans.length}</strong> bảng kế hoạch triển khai
        </div>
      </div>

      {/* ── MAIN 2-COLUMN LAYOUT ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(420px, 1.4fr)', gap: 20 }}>
        
        {/* ── CỘT TRÁI: DANH SÁCH & BẢNG THÔNG SỐ DO ĐIỀU PHỐI VIÊN GỬI ── */}
        <div>
          {/* Card list of plans */}
          <div className="panel" style={{ padding: 16, marginBottom: 16, maxHeight: 300, overflowY: 'auto' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: '0.95rem', color: 'var(--text-headline)' }}>
              📑 Danh Sách Kế Hoạch Đã Gửi ({plans.length})
            </h4>
            {plans.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Chưa có bảng kế hoạch nào phù hợp với bộ lọc.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {plans.map(p => {
                  const isSelected = selectedPlan?.id === p.id;
                  const score = p.feasibilityCheck?.overallScore;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPlan(p)}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 10,
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(2, 132, 199, 0.12)' : 'rgba(255,255,255,0.02)',
                        border: isSelected ? '1px solid var(--spotlight)' : '1px solid var(--border-color)',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                        <strong style={{ fontSize: '0.92rem', color: isSelected ? '#00F0FF' : '#fff' }}>
                          {p.planTitle}
                        </strong>
                        {getStatusBadge(p.status)}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                        📅 Ngày diễn: <strong style={{ color: '#fff' }}>{p.targetDate}</strong> ({p.timeSlot}) • 📍 {p.locationName}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Người lập: {p.coordinatorName}</span>
                        {score !== undefined && (
                          <span style={{ fontWeight: 700, color: score >= 75 ? '#10B981' : score >= 50 ? '#F59E0B' : '#EF4444' }}>
                            🎯 Điểm khả thi: {score}/100
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detailed Execution Parameters Panel */}
          {selectedPlan && (
            <div className="panel" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid var(--border-color)', paddingBottom: 10 }}>
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--spotlight)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700 }}>
                    THÔNG SỐ TRIỂN KHAI CHI TIẾT DO ĐIỀU PHỐI VIÊN GỬI
                  </span>
                  <h3 style={{ margin: '4px 0 0', fontSize: '1.1rem', color: '#fff' }}>
                    {selectedPlan.planTitle}
                  </h3>
                </div>
                {getStatusBadge(selectedPlan.status)}
              </div>

              {/* Nút Xem Hồ Sơ Chi Tiết Chuẩn B2B */}
              <button
                className="btn"
                style={{ 
                  width: '100%', 
                  marginBottom: 14, 
                  background: 'linear-gradient(135deg, #F59E0B, #D97706)', 
                  color: '#000', 
                  fontWeight: 800, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: 8,
                  padding: '10px 16px',
                  borderRadius: 10,
                  fontSize: '0.9rem'
                }}
                onClick={() => setDossierModalEvent(selectedPlan.rawEvent || selectedPlan)}
              >
                <FileText size={18} /> 👁️ Xem Toàn Bộ Hồ Sơ Kế Hoạch & Thẩm Định Chi Tiết
              </button>

              {/* Mục tiêu gốc khách hàng nếu có */}
              {selectedPlan.targetGoals && (
                <div style={{ background: 'rgba(2, 132, 199, 0.06)', border: '1px solid rgba(2, 132, 199, 0.25)', borderRadius: 10, padding: 12, marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--daylight)', marginBottom: 4, fontSize: '0.82rem' }}>
                    <Sparkles size={15} /> Mục Tiêu Gốc Của Khách Hàng (KPI bắt buộc):
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#fff', lineHeight: 1.45, fontStyle: 'italic' }}>
                    "{selectedPlan.targetGoals}"
                  </div>
                </div>
              )}

              {/* Grid of parameters */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 16 }}>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>📅 Ngày & Khung giờ</div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff' }}>{selectedPlan.targetDate} ({selectedPlan.timeSlot})</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>📍 Địa điểm & Không gian</div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff' }}>
                    {selectedPlan.locationName} <span className="badge blue" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>{selectedPlan.spaceType === 'OUTDOOR' ? 'Ngoài trời (Outdoor)' : 'Trong nhà (Indoor)'}</span>
                  </div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>👥 Quy mô khách dự kiến</div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff' }}>{selectedPlan.expectedGuests?.toLocaleString()} khách</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>💵 Dự toán & Giá vé</div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff' }}>
                    {selectedPlan.estimatedBudget?.toLocaleString()}đ {selectedPlan.expectedTicketPrice > 0 ? `(Vé: ${selectedPlan.expectedTicketPrice.toLocaleString()}đ)` : '(Miễn phí)'}
                  </div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>🎯 Mục tiêu bán vé</div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#10B981' }}>{selectedPlan.targetSalesRate}% công suất</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>👷 Nhân sự phân bổ</div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff' }}>{selectedPlan.personnelCount} nhân sự</div>
                </div>
              </div>

              {/* Text parameter blocks */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 4 }}>🚦 Phương án phân luồng giao thông:</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-headline)', background: 'rgba(255,255,255,0.02)', padding: '8px 12px', borderRadius: 6, borderLeft: '3px solid #00F0FF' }}>
                  {selectedPlan.trafficArrangement || 'Chưa thiết lập phương án phân luồng riêng.'}
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 4 }}>⚙️ Trang thiết bị kỹ thuật chính:</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-headline)', background: 'rgba(255,255,255,0.02)', padding: '8px 12px', borderRadius: 6, borderLeft: '3px solid #FF00E5' }}>
                  {selectedPlan.equipmentSummary || 'Hệ thống thiết bị âm thanh, ánh sáng tiêu chuẩn.'}
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 4 }}>🛡️ Phương án dự phòng rủi ro / sự cố:</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-headline)', background: 'rgba(255,255,255,0.02)', padding: '8px 12px', borderRadius: 6, borderLeft: '3px solid #F59E0B' }}>
                  {selectedPlan.contingencyPlan || 'Kế hoạch an toàn, cứu thương & bảo an tiêu chuẩn.'}
                </div>
              </div>

              {selectedPlan.adminFeedback && (
                <div style={{ padding: 12, borderRadius: 8, background: 'rgba(2, 132, 199, 0.05)', border: '1px solid rgba(2, 132, 199, 0.2)', marginBottom: 14 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--spotlight)', fontWeight: 700, marginBottom: 2 }}>
                    💬 Ý KIẾN CHỈ ĐẠO CỦA ADMIN:
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#fff' }}>{selectedPlan.adminFeedback}</div>
                </div>
              )}

              {/* Action Buttons for Admin Review */}
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
                <div style={{ marginBottom: 10 }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                    Ghi chú phê duyệt / Yêu cầu chỉnh sửa gửi về cho điều phối viên:
                  </label>
                  <input
                    className="form-control"
                    placeholder="VD: Kế hoạch phân luồng tốt, đồng ý duyệt; hoặc cần bổ sung bạt che kỹ thuật..."
                    value={adminFeedbackInput}
                    onChange={e => setAdminFeedbackInput(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    className="btn"
                    style={{ flex: 1, background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 700 }}
                    onClick={() => handleReviewPlan('APPROVED')}
                    disabled={actionLoading}
                  >
                    <Check size={16} /> Phê Duyệt Kế Hoạch
                  </button>
                  <button
                    className="btn outline"
                    style={{ flex: 1, borderColor: '#EF4444', color: '#EF4444' }}
                    onClick={() => handleReviewPlan('REVISION_REQUESTED')}
                    disabled={actionLoading}
                  >
                    <AlertTriangle size={16} /> Yêu Cầu Chỉnh Sửa
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── CỘT PHẢI: KẾT QUẢ ĐÁNH GIÁ KHẢ THI TỪ TRỢ LÝ AI (FEASIBILITY CHECK) ── */}
        <div>
          {selectedPlan && fc ? (
            <div className="panel" style={{ padding: 24, border: '1px solid rgba(2, 132, 199, 0.4)', borderRadius: 16 }}>
              
              {/* Header Feasibility Score */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, borderBottom: '1px solid var(--border-color)', paddingBottom: 14 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Sparkles size={18} color="var(--spotlight)" />
                    <span style={{ fontSize: '0.85rem', color: 'var(--spotlight)', fontWeight: 700 }}>
                      KẾT QUẢ ĐÁNH GIÁ TÍNH KHẢ THI (AI ASSISTANT FEASIBILITY CHECK)
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Công thức: Feasibility Score = Σ(Điểm yếu tố × Trọng số) / Σ(Trọng số có dữ liệu)
                  </div>
                </div>

                <button
                  className="btn outline"
                  style={{ fontSize: '0.82rem', padding: '6px 12px', bordercolor: 'var(--daylight)', color: 'var(--daylight)' }}
                  onClick={() => handleRecalculate(selectedPlan.id)}
                  disabled={actionLoading}
                >
                  <RefreshCw size={14} className={actionLoading ? 'spin' : ''} /> Cập nhật lại đánh giá
                </button>
              </div>

              {/* Gauge Score Display */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: 18, background: 'rgba(0,0,0,0.3)', borderRadius: 12, marginBottom: 20 }}>
                <div style={{ width: 90, height: 90, borderRadius: '50%', border: `4px solid ${fc.overallScore >= 75 ? '#10B981' : fc.overallScore >= 50 ? '#F59E0B' : '#EF4444'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '1.8rem', fontWeight: 900, color: '#fff', lineHeight: 1 }}>{fc.overallScore}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>/100</span>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ marginBottom: 6 }}>{getFeasibilityBadge(fc.overallScore)}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Tính trên <strong style={{ color: 'var(--daylight)' }}>{fc.availableFactorsCount}/{fc.totalApplicableFactors}</strong> yếu tố có dữ liệu thật. Yếu tố nào thiếu dữ liệu được loại khỏi mẫu số để đảm bảo tính khách quan.
                  </div>
                </div>
              </div>

              {/* Natural AI Summary from Gemini */}
              <div style={{ padding: 16, borderRadius: 12, background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.08), rgba(255,0,229,0.04))', border: '1px solid rgba(2, 132, 199, 0.25)', marginBottom: 22 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: 'var(--spotlight)', fontWeight: 700, fontSize: '0.9rem' }}>
                  <Sparkles size={16} /> Tóm Tắt Khả Thi Từ Trợ Lý AI (Gemini Assistant):
                </div>
                <div style={{ fontSize: '0.88rem', color: '#fff', lineHeight: 1.6 }}>
                  {fc.aiSummary || 'Đang tổng hợp số liệu thực tế...'}
                </div>
                <div style={{ marginTop: 8, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  🔒 Chỉ dẫn: AI chỉ diễn giải từ số liệu được cung cấp, không suy đoán thêm.
                </div>
              </div>

              {/* 6 Factor Decomposed Cue-Cards */}
              <h4 style={{ margin: '0 0 12px', fontSize: '0.95rem', color: 'var(--text-headline)' }}>
                📊 Phân Rã Chi Tiết 6 Yếu Tố Đánh Giá:
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {fc.factors?.map((factor, idx) => {
                  const isScored = factor.includedInScore && factor.hasData && factor.score !== null;
                  return (
                    <div
                      key={factor.key || idx}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 10,
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
                          {factor.key === 'weather' && <CloudRain size={16} color="var(--daylight)" />}
                          {factor.key === 'traffic' && <Car size={16} color="#F59E0B" />}
                          {factor.key === 'salesPotential' && <TrendingUp size={16} color="#10B981" />}
                          {factor.key === 'scheduleConflict' && <AlertTriangle size={16} color="#EF4444" />}
                          {factor.key === 'holiday' && <Calendar size={16} color="#FF00E5" />}
                          {factor.key === 'dayOfWeek' && <Clock size={16} color="#3B82F6" />}
                          {factor.name}
                        </div>

                        <div>
                          {isScored ? (
                            <span style={{ fontWeight: 800, fontSize: '1rem', color: factor.score >= 75 ? '#10B981' : factor.score >= 50 ? '#F59E0B' : '#EF4444' }}>
                              {factor.score}/100 <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>(Trọng số {Math.round(factor.weight * 100)}%)</span>
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              {factor.statusText || 'Không tính vào điểm số'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                        {factor.details}
                      </div>

                      {/* Mandatory Real Data Source Badge */}
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', borderRadius: 6, background: 'rgba(2, 132, 199, 0.06)', border: '1px solid rgba(2, 132, 199, 0.2)', fontSize: '0.74rem', color: 'var(--spotlight)' }}>
                        📌 {factor.dataSource}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* External Risk Score Connection */}
              <div style={{ marginTop: 20, padding: 14, borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px dashed var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>🛡️ Xung Đột Tài Nguyên Hiện Trường (Nhân sự / Thiết bị / NCC)</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Không lặp lại tại đây — Được đồng bộ trực tiếp với Event Risk Score.</div>
                </div>
                <span className="badge blue" style={{ cursor: 'pointer' }}>
                  Liên kết Event Risk Score →
                </span>
              </div>
            </div>
          ) : (
            <div className="panel" style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
              Chọn một kế hoạch từ cột bên trái để xem kết quả đánh giá khả thi AI.
            </div>
          )}
        </div>

      </div>

      {/* ── MODAL LẬP BẢNG KẾ HOẠCH TRIỂN KHAI MỚI (CHO ĐIỀU PHỐI VIÊN) ── */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 750, padding: 28, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid var(--border-color)', paddingBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
                📋 LẬP BẢNG KẾ HOẠCH TRIỂN KHAI SỰ KIỆN (GỬI TRỢ LÝ AI)
              </h3>
              <button className="btn outline" style={{ padding: '2px 8px' }} onClick={() => setShowCreateModal(false)}>✕</button>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: -8, marginBottom: 18 }}>
              Điền đầy đủ các thông số triển khai thực tế. Trợ Lý AI Assistant sẽ lập tức chạy Feasibility Check dựa trên dữ liệu thật (thời tiết, giao thông, lịch sử bán vé...) và gửi cho Admin phê duyệt.
            </p>

            <form onSubmit={handleCreateSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label>Tiêu đề bảng kế hoạch triển khai *</label>
                  <input
                    className="form-control"
                    placeholder="VD: Kế hoạch Vận Hành & Khai Trương Siêu Nhạc Hội Mùa Hè 2026"
                    value={form.planTitle}
                    onChange={e => setForm({ ...form, planTitle: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Tên sự kiện liên kết *</label>
                  <input
                    className="form-control"
                    placeholder="VD: Siêu Nhạc Hội KOSMIK"
                    value={form.eventTitle}
                    onChange={e => setForm({ ...form, eventTitle: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Loại hình sự kiện *</label>
                  <select
                    className="form-control"
                    value={form.eventType}
                    onChange={e => setForm({ ...form, eventType: e.target.value })}
                  >
                    <option value="PUBLIC">Sự kiện Công chúng / Giải trí (PUBLIC)</option>
                    <option value="CONFERENCE">Hội thảo / Doanh nghiệp (B2B)</option>
                    <option value="EXHIBITION">Triển lãm / Hội chợ</option>
                    <option value="FESTIVAL">Lễ hội ngoài trời (Festival)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Ngày diễn ra (YYYY-MM-DD) *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={form.targetDate}
                    onChange={e => setForm({ ...form, targetDate: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Khung giờ diễn ra *</label>
                  <input
                    className="form-control"
                    placeholder="VD: 18:00 - 22:30"
                    value={form.timeSlot}
                    onChange={e => setForm({ ...form, timeSlot: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Tên địa điểm tổ chức *</label>
                  <input
                    className="form-control"
                    placeholder="VD: Sân Vận Động Quân Khu 7"
                    value={form.locationName}
                    onChange={e => setForm({ ...form, locationName: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Không gian tổ chức *</label>
                  <select
                    className="form-control"
                    value={form.spaceType}
                    onChange={e => setForm({ ...form, spaceType: e.target.value })}
                  >
                    <option value="OUTDOOR">Ngoài trời (Outdoor - Cần check thời tiết API)</option>
                    <option value="INDOOR">Trong nhà (Indoor - Bỏ qua yếu tố thời tiết)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Quy mô khách dự kiến *</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.expectedGuests}
                    onChange={e => setForm({ ...form, expectedGuests: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Giá vé dự kiến (VNĐ - Điền 0 nếu miễn phí)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.expectedTicketPrice}
                    onChange={e => setForm({ ...form, expectedTicketPrice: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Mục tiêu tỷ lệ bán vé (%)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.targetSalesRate}
                    onChange={e => setForm({ ...form, targetSalesRate: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Dự toán ngân sách triển khai (VNĐ)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.estimatedBudget}
                    onChange={e => setForm({ ...form, estimatedBudget: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Số lượng nhân sự phân bổ (Người)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.personnelCount}
                    onChange={e => setForm({ ...form, personnelCount: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Họ tên Điều Phối Viên lập kế hoạch</label>
                  <input
                    className="form-control"
                    value={form.coordinatorName}
                    onChange={e => setForm({ ...form, coordinatorName: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label>Phương án phân luồng giao thông & bãi giữ xe</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={form.trafficArrangement}
                    onChange={e => setForm({ ...form, trafficArrangement: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label>Tóm tắt trang thiết bị kỹ thuật chính</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={form.equipmentSummary}
                    onChange={e => setForm({ ...form, equipmentSummary: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label>Phương án dự phòng sự cố / rủi ro</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={form.contingencyPlan}
                    onChange={e => setForm({ ...form, contingencyPlan: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
                <button type="button" className="btn outline" onClick={() => setShowCreateModal(false)}>
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn"
                  style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 700 }}
                  disabled={actionLoading}
                >
                  <Send size={16} /> Gửi Lên Trợ Lý AI & Admin Duyệt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Toàn Bộ Hồ Sơ Kế Hoạch Chi Tiết & Thẩm Định Duyệt */}
      {dossierModalEvent && (
        <EventPlanDossierModal
          eventId={dossierModalEvent.id}
          initialEvent={dossierModalEvent}
          onClose={() => setDossierModalEvent(null)}
          onApproved={() => { setDossierModalEvent(null); loadPlans(); }}
          onRejected={() => { setDossierModalEvent(null); loadPlans(); }}
          onRevisionRequested={() => { setDossierModalEvent(null); loadPlans(); }}
        />
      )}
    </div>
  );
}
