import React, { useState, useEffect } from 'react';
import { 
  RefreshCw, Plus, PlusCircle, Calendar, FileText, CheckCircle, Clock, 
  AlertTriangle, Users, MapPin, Sparkles, Eye, Edit, Trash2, ClipboardList, 
  XCircle, DollarSign, Package, Wrench, UserCheck, Tag, Ticket, Search 
} from 'lucide-react';
import { fetchGraphQL } from '../api/axiosClient';
import { resolveFileUrl } from '../api/config';
import SettingsPage from './SettingsPage';
import EmployeeSetupModal from '../features/dashboard/EmployeeSetupModal';
import ContractDetailModal from '../features/dashboard/ContractDetailModal';
import EventBrainDashboard from '../components/EventBrainDashboard';
import { CustomerRequestsView } from '../features/organizer/OrganizerViews';
import EventPlanningPage from '../features/event-planning/EventPlanningPage';
import {
  MyTasksDashboardView,
  QuotationsAndContractsView,
  PermitsAndReadinessView,
  AssignmentAndProgressView,
  ProcurementSuppliersView,
  StagingAndEventDayView,
  HandoverAndSummaryView
} from '../features/organizer/OrganizerWorkflowHub';

export default function OrganizerPage({ view, setView, currentUser }) {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [brainEventId, setBrainEventId] = useState(null);

  const [setupModal, setSetupModal] = useState(null);
  const [selectedContract, setSelectedContract] = useState(null);
  const [aiPlanModal, setAiPlanModal] = useState(null);

  // ═══ CÁC HÀM TẢI DỮ LIỆU ĐƯỢC KHAI BÁO TRƯỚC USEEFFECT & RENDER ═══
  const loadEvents = async () => {
    setLoading(true);
    try {
      const orgId = currentUser?.id || currentUser?._id;
      const [orgRes, allRes] = await Promise.all([
        fetchGraphQL(`query { getOrganizerEvents(organizerId: "${orgId}") { id eventCode title date location status lifecycleStatus eventType coverImg ticketingEnabled categoryName reviewNote targetGoals projectLeadId projectLeadName ticketTiers { id tierName price availableQuantity totalQuantity } } }`).catch(() => null),
        fetchGraphQL(`query { getAllEvents(page: 1, limit: 100) { id eventCode title date location status lifecycleStatus eventType coverImg ticketingEnabled categoryName reviewNote targetGoals projectLeadId projectLeadName ticketTiers { id tierName price availableQuantity totalQuantity } } }`).catch(() => null)
      ]);

      const eventMap = new Map();
      const mergeList = (arr) => {
        if (!Array.isArray(arr)) return;
        arr.forEach(item => {
          if (!item?.id) return;
          const prev = eventMap.get(item.id) || {};
          eventMap.set(item.id, { ...prev, ...item });
        });
      };

      // Ưu tiên nạp đủ toàn bộ sự kiện trên hệ thống (kể cả sự kiện chưa gán phụ trách hoặc mới lập kế hoạch)
      mergeList(allRes?.getAllEvents);
      mergeList(orgRes?.getOrganizerEvents);

      // Đồng bộ thêm các kế hoạch cục bộ (nếu có sự kiện chưa đồng bộ hoặc mở rộng thông tin từ local_event_plans)
      try {
        const localPlansRaw = localStorage.getItem('local_event_plans');
        if (localPlansRaw) {
          const localPlans = JSON.parse(localPlansRaw);
          if (Array.isArray(localPlans)) {
            localPlans.forEach(lp => {
              const matchedEntry = Array.from(eventMap.values()).find(
                ev => ev.id === lp.id || (ev.title && lp.title && ev.title.trim().toLowerCase() === lp.title.trim().toLowerCase())
              );
              if (!matchedEntry && lp.id) {
                eventMap.set(lp.id, lp);
              }
            });
          }
        }
      } catch (_) {}

      setEvents(Array.from(eventMap.values()));
    } catch (err) {
      console.error('Lỗi tải sự kiện:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMyContracts = async () => {
    setLoading(true);
    try {
      const orgId = currentUser?.id || currentUser?._id;
      const res = await fetchGraphQL(`query { getEmployeeContracts(employeeId: "${orgId}") { id memberId eventId details totalAmount status createdAt fileUrl fileName proposalTitle } }`);
      setContracts(res?.getEmployeeContracts || []);
    } catch (err) {
      console.error('Lỗi tải hợp đồng:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await fetchGraphQL(`query { getAllCategories { id name } }`);
      setCategories(res?.getAllCategories || []);
    } catch (err) {
      console.error('Lỗi tải loại hình:', err);
    }
  };

  const loadStaffList = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`query { getAllUsers(page: 1, limit: 500) { id username fullname email phone role roleTitle status } }`);
      const staffRoles = new Set([
        'ORGANIZER',
        'EMPLOYEE',
        'EVENT_COORDINATOR',
        'COLLABORATOR',
        'FIELD_STAFF',
        'SEASONAL_STAFF',
        'TICKET_STAFF',
        'DEPARTMENT_MANAGER',
        'HR',
        'ACCOUNTANT',
        'STAFF'
      ]);
      setStaffList((res?.getAllUsers || []).filter(u => {
        const normalizedRole = String(u.role || '').trim().toUpperCase();
        return staffRoles.has(normalizedRole) && u.status !== 'LOCKED';
      }));
    } catch (err) {
      console.error('Lỗi tải danh sách nhân sự:', err);
    } finally {
      setLoading(false);
    }
  };

  // ═══ USEEFFECT TỰ ĐỘNG NẠP DỮ LIỆU THEO VIEW ═══
  useEffect(() => {
    if (currentUser) {
      loadEvents();
      loadCategories();
      loadStaffList();
      loadMyContracts();
    }
  }, [view, currentUser]);

  // ══════════════════════════════════════════════════════════════════════════════
  // ĐIỀU HƯỚNG CHUẨN 9 MỤC CHO NHÂN VIÊN TỔ CHỨC (THEO CHU TRÌNH CONCERT)
  // ══════════════════════════════════════════════════════════════════════════════

  // 1. Việc của tôi (Sự kiện phụ trách, to-do hôm nay, chứng từ chờ duyệt, cảnh báo)
  if (view === 'dashboard' || view === 'my-tasks') {
    return <MyTasksDashboardView currentUser={currentUser} events={events} setView={setView} />;
  }

  // 2. Yêu cầu khách hàng (NT-01 Hàng chờ yêu cầu mới; NT-02 Tiếp nhận và sàng lọc)
  if (view === 'customer-requests') {
    return (
      <CustomerRequestsView 
        currentUser={currentUser} 
        onNavigateToPlans={(createdEventId) => {
          if (createdEventId) setSelectedEventId(createdEventId);
          if (setView) setView('event-plans');
          loadEvents();
        }}
        onCreatePlanFromRequest={(createdEvent) => {
          if (createdEvent?.id) setSelectedEventId(createdEvent.id);
          if (setView) setView('event-plans');
          loadEvents();
        }} 
      />
    );
  }

  // 3. Kế hoạch tổ chức (NT-03 Khảo sát địa điểm; NT-04 Lập WBS & dự toán; NT-05 Gửi duyệt nội bộ; NT-06 Gửi khách duyệt)
  if (view === 'event-plans' || view === 'events') {
    return (
      <EventPlanningPage 
        currentUser={currentUser} 
        initialEventId={selectedEventId} 
        onNavigateToAssignment={(evtId) => {
          setSelectedEventId(evtId);
          setView('assignment-progress');
          loadEvents();
        }}
        onNavigateToView={(targetView, evtId) => {
          if (evtId) setSelectedEventId(evtId);
          setView(targetView);
        }}
      />
    );
  }

  // 4. Báo giá và hợp đồng (NT-07 Tạo Quotation từ kế hoạch, soạn Hợp đồng, chốt mô hình bán vé, Kế toán xác nhận cọc)
  if (view === 'quotations-contracts' || view === 'contracts' || view === 'quotations') {
    return (
      <>
        <QuotationsAndContractsView
          currentUser={currentUser}
          contracts={contracts}
          events={events}
          onLoadContracts={loadMyContracts}
          onOpenAiPlan={(c) => setAiPlanModal(c)}
          onSelectContract={(c) => setSelectedContract(c)}
          onSetupModal={(c) => setSetupModal(c)}
          onNavigateToRequests={() => setView('customer-requests')}
          onNavigateToPlans={() => setView('event-plans')}
        />
        {setupModal && (
          <EmployeeSetupModal
            contract={setupModal}
            onClose={() => setSetupModal(null)}
            onConfirmed={() => { setSetupModal(null); loadMyContracts(); }}
          />
        )}
        {selectedContract && (
          <ContractDetailModal
            contract={selectedContract}
            onClose={() => setSelectedContract(null)}
          />
        )}
        {aiPlanModal && (
          <AIPlanModal
            contract={aiPlanModal}
            onClose={() => setAiPlanModal(null)}
          />
        )}
      </>
    );
  }

  // 5. Giấy phép và điều kiện mở bán (NT-16 Tải văn bản pháp lý; NT-17 Xác nhận đủ điều kiện mở bán)
  if (view === 'permits-readiness') {
    return <PermitsAndReadinessView currentUser={currentUser} events={events} />;
  }

  // 6. Phân công và tiến độ (NT-08 Phân công triển khai: Task board, Rundown timeline, Sơ đồ xếp chỗ, Lịch ca trực)
  if (view === 'assignment-progress' || view === 'task-assign' || view === 'timeline' || view === 'smart-seating' || view === 'work-schedule' || view === 'personnel') {
    return (
      <AssignmentAndProgressView
        currentUser={currentUser}
        events={events}
        staffList={staffList}
        onRefreshEvents={loadEvents}
        selectedEventId={selectedEventId}
        onSelectEventId={setSelectedEventId}
      />
    );
  }

  // 7. Mua sắm và nhà cung cấp (NT-09 đến NT-15: Yêu cầu mua, hỏi giá, nhập hộ, nhắc, so sánh, PO, nhận hàng, thiết bị)
  if (view === 'procurement-suppliers' || view === 'p2p-workflow' || view === 'purchase-requests' || view === 'rfq-list' || view === 'purchase-orders' || view === 'equipment') {
    return <ProcurementSuppliersView currentUser={currentUser} />;
  }

  // 8. Lắp dựng và ngày diễn (NT-18 Checklist D-7/D-1; NT-19 Điểm danh khuôn mặt AI, QR soát vé hiện trường, sự cố onsite, quỹ khẩn cấp)
  if (view === 'staging-event-day' || view === 'face-checkin' || view === 'scanner' || view === 'incidents') {
    return <StagingAndEventDayView currentUser={currentUser} events={events} selectedEventId={selectedEventId} />;
  }

  // 9. Nghiệm thu và tổng kết (NT-20 Bàn giao mặt bằng, nghiệm thu với khách, báo cáo, bài học kinh nghiệm AI)
  if (view === 'handover-summary' || view === 'handover' || view === 'settlement' || view === 'surveys' || view === 'lessons-learned') {
    return <HandoverAndSummaryView currentUser={currentUser} events={events} selectedEventId={selectedEventId} />;
  }

  // Trung tâm Event Brain (EOS)
  if (view === 'event-brain' || brainEventId) {
    const currentBrainId = brainEventId || selectedEventId || events[0]?.id;
    return (
      <div className="curtain-reveal">
        {events.length > 0 && (
          <div style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Chọn sự kiện (EOS):</span>
            <select 
              className="form-control" 
              style={{ maxWidth: 320 }}
              value={currentBrainId || ''} 
              onChange={e => { setBrainEventId(e.target.value); setSelectedEventId(e.target.value); }}
            >
              {events.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
          </div>
        )}
        {currentBrainId ? (
          <EventBrainDashboard 
            eventId={currentBrainId} 
            currentUser={currentUser} 
            onBack={() => setBrainEventId(null)} 
          />
        ) : (
          <div className="panel" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            Chưa có sự kiện nào để xem.
          </div>
        )}
      </div>
    );
  }

  // Cài đặt cá nhân
  if (view === 'settings') {
    return (
      <div>
        <h2 className="page-title">⚙️ Thông Tin Cá Nhân</h2>
        <SettingsPage currentUser={currentUser} />
      </div>
    );
  }

  // Mặc định an toàn: hiển thị Việc của tôi (không bao giờ bị đen màn hình)
  return <MyTasksDashboardView currentUser={currentUser} events={events} setView={setView} />;
}

// ══════════════════════════════════════════════════════════════════════════════
// MODAL AI TẠO KẾ HOẠCH DỰ TOÁN TỰ ĐỘNG
// ══════════════════════════════════════════════════════════════════════════════
function AIPlanModal({ contract, onClose }) {
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState('');

  const generatePlan = async () => {
    setLoading(true);
    setError('');
    try {
      const proposalId = contract.proposalId || contract.id;
      const res = await fetchGraphQL(`
        query GenerateEventPlan($proposalId: ID!) {
          generateEventPlan(proposalId: $proposalId) {
            timeline
            budget
            totalEstimate
            confidence
            missingInfo
            warnings
          }
        }
      `, { proposalId });

      if (res?.generateEventPlan) {
        const data = res.generateEventPlan;
        setPlan({
          timeline: JSON.parse(data.timeline || '[]'),
          budget: JSON.parse(data.budget || '[]'),
          totalEstimate: data.totalEstimate,
          confidence: data.confidence,
          missingInfo: data.missingInfo || [],
          warnings: data.warnings || []
        });
      } else {
        throw new Error('Không nhận được dữ liệu kế hoạch từ AI');
      }
    } catch (err) {
      console.error('AI Plan Error:', err);
      setError(err.message || 'Lỗi kết nối API AI');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generatePlan();
  }, [contract]);

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 840, width: '90%', maxHeight: '90vh', overflowY: 'auto', padding: 28, background: '#0F172A', border: '1px solid rgba(2, 132, 199, 0.3)', borderRadius: 20, color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: '1px solid rgba(2, 132, 199, 0.15)', paddingBottom: 12 }}>
          <h3 style={{ margin: 0, fontFamily: 'Outfit', color: 'var(--daylight)', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            🤖 AI Planning Agent — {contract.proposalTitle || `Kế hoạch HĐ #${contract.id?.slice(-6)}`}
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 800 }}>✕</button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div className="spin" style={{ width: 40, height: 40, border: '4px solid rgba(2, 132, 199, 0.2)', borderTopcolor: 'var(--daylight)', borderRadius: '50%', margin: '0 auto 16px' }}></div>
            <p style={{ color: 'var(--daylight)', fontWeight: 700, fontSize: '0.95rem' }}>✨ Google Gemini 1.5 Flash đang tự động sinh Timeline &amp; Báo giá từ DB thực...</p>
          </div>
        ) : error ? (
          <div style={{ padding: 20, background: 'rgba(239, 68, 68, 0.15)', borderRadius: 12, border: '1px solid #EF4444', color: '#EF4444', textAlign: 'center' }}>
            <div style={{ fontWeight: 700, marginBottom: 8, fontSize: '1rem' }}>⚠️ Không thể tạo kế hoạch tự động</div>
            <div style={{ fontSize: '0.85rem', color: '#ccc', marginBottom: 16 }}>{error}</div>
            <button className="btn" style={{ padding: '8px 20px' }} onClick={generatePlan}>🔄 Thử lại</button>
          </div>
        ) : plan ? (
          <div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
              <div style={{ background: 'rgba(2, 132, 199, 0.1)', border: '1px solid var(--daylight)', borderRadius: 8, padding: '6px 14px', fontSize: '0.85rem' }}>
                🎯 Độ tin cậy AI: <strong style={{ color: 'var(--daylight)' }}>{plan.confidence}</strong>
              </div>
              <div style={{ background: 'rgba(34, 197, 94, 0.1)', border: '1px solid #22C55E', borderRadius: 8, padding: '6px 14px', fontSize: '0.85rem' }}>
                💰 Dự toán chi phí thực tế: <strong style={{ color: '#22C55E' }}>{plan.totalEstimate?.toLocaleString()} đ</strong>
              </div>
            </div>

            {/* Timeline */}
            <h4 style={{ color: 'var(--daylight)', marginTop: 20, marginBottom: 10 }}>🕒 Kịch Bản Lịch Trình (Timeline)</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24, fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.05)', textAlign: 'left', borderBottom: '1px solid rgba(2, 132, 199, 0.2)' }}>
                  <th style={{ padding: 10 }}>Thời gian</th>
                  <th style={{ padding: 10 }}>Hoạt động</th>
                  <th style={{ padding: 10 }}>Phụ trách</th>
                  <th style={{ padding: 10 }}>Thời lượng</th>
                </tr>
              </thead>
              <tbody>
                {plan.timeline.map((t, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                    <td style={{ padding: 10, color: 'var(--daylight)', fontWeight: 700 }}>{t.time}</td>
                    <td style={{ padding: 10 }}>{t.activity}</td>
                    <td style={{ padding: 10, color: '#aaa' }}>{t.responsible}</td>
                    <td style={{ padding: 10, color: '#FF00E5' }}>{t.duration} phút</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Budget */}
            <h4 style={{ color: '#22C55E', marginTop: 20, marginBottom: 10 }}>💵 Dự Toán Chi Phí Chi Tiết (Khớp Giá DB)</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.05)', textAlign: 'left', borderBottom: '1px solid rgba(34,197,94,0.2)' }}>
                  <th style={{ padding: 10 }}>Danh mục</th>
                  <th style={{ padding: 10 }}>Hạng mục / Dịch vụ</th>
                  <th style={{ padding: 10 }}>Đơn vị</th>
                  <th style={{ padding: 10 }}>Chi phí</th>
                </tr>
              </thead>
              <tbody>
                {plan.budget.map((b, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                    <td style={{ padding: 10, color: '#aaa' }}>{b.category}</td>
                    <td style={{ padding: 10, fontWeight: 700 }}>{b.item}</td>
                    <td style={{ padding: 10, color: '#888' }}>{b.unit}</td>
                    <td style={{ padding: 10, color: '#22C55E', fontWeight: 700 }}>{b.estimatedCost?.toLocaleString()} đ</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
}
