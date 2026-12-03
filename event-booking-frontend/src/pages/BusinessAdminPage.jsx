import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import { resolveFileUrl } from '../api/config';
import GenericCRUD from '../features/dashboard/GenericCRUD';
import ContractDetailModal from '../features/dashboard/ContractDetailModal';
import AdvancedDashboard from '../features/dashboard/AdvancedDashboard';
import EventDetail from '../features/ticketing/EventDetail';
import ProcurementWorkflow from '../components/ProcurementWorkflow';
import IncidentManagement from '../components/IncidentManagement';
import AIPlanFeasibilityHub from '../features/dashboard/AIPlanFeasibilityHub';
import AdminRFQApprovals from '../features/dashboard/AdminRFQApprovals';
import AttendanceTracker from '../features/dashboard/AttendanceTracker';
import EventFeasibilityModal from '../features/dashboard/EventFeasibilityModal';
import EventPlanDossierModal from '../features/dashboard/EventPlanDossierModal';
import UniversalApprovalHub from '../features/approval/UniversalApprovalHub';
import SeasonalStaffHRReportView from '../features/personnel/SeasonalStaffHRReportView';
import EventWorkspaceView from '../features/event-planning/EventWorkspaceView';
import MasterDirectoryHub from '../features/management/MasterDirectoryHub';
import { EventClosureManagementView } from './DepartmentManagerPage';
import { MapPin, Server, Monitor, Users, FileText, Calendar, TrendingUp, Activity, CheckCircle, ClipboardList, Eye, Building2, Sparkles, CheckSquare, RefreshCw, DollarSign, ArrowUpRight } from 'lucide-react';

// ══════════════════════════════════════════════════════════
// SVG ILLUSTRATIONS
// ══════════════════════════════════════════════════════════
const IllustrationLocation = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="10" r="3" stroke="var(--daylight)" strokeWidth="2"/>
    <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 12 8 12s8-6.75 8-12c0-4.42-3.58-8-8-8z" stroke="#FF00E5" strokeWidth="1.5" fill="rgba(255,0,229,0.1)"/>
  </svg>
);

const IllustrationService = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="6" width="18" height="12" rx="3" stroke="var(--daylight)" strokeWidth="1.5" fill="rgba(2, 132, 199, 0.08)"/>
    <path d="M8 10h8M8 14h5" stroke="#FF00E5" strokeWidth="1.5" strokeLinecap="round"/>
    <circle cx="18" cy="4" r="2" fill="#FFD700" stroke="#FFD700" strokeWidth="0.5"/>
  </svg>
);

const IllustrationDevice = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <rect x="2" y="3" width="20" height="14" rx="2" stroke="var(--daylight)" strokeWidth="1.5" fill="rgba(2, 132, 199, 0.05)"/>
    <path d="M8 21h8M12 17v4" stroke="#FF00E5" strokeWidth="1.5" strokeLinecap="round"/>
    <path d="M6 8l3 3-3 3M11 14h5" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const IllustrationPersonnel = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <circle cx="9" cy="7" r="4" stroke="var(--daylight)" strokeWidth="1.5" fill="rgba(2, 132, 199, 0.1)"/>
    <path d="M2 21v-2a4 4 0 014-4h6a4 4 0 014 4v2" stroke="var(--daylight)" strokeWidth="1.5" strokeLinecap="round"/>
    <circle cx="19" cy="7" r="2.5" stroke="#FF00E5" strokeWidth="1.5"/>
    <path d="M19 12a3 3 0 013 3v1" stroke="#FF00E5" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

const IllustrationContract = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <rect x="4" y="2" width="16" height="20" rx="2" stroke="var(--daylight)" strokeWidth="1.5" fill="rgba(2, 132, 199, 0.05)"/>
    <path d="M8 7h8M8 11h8M8 15h5" stroke="#FF00E5" strokeWidth="1.3" strokeLinecap="round"/>
    <path d="M14 16l2 2 4-4" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const IllustrationEvent = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="4" width="18" height="16" rx="2" stroke="var(--daylight)" strokeWidth="1.5" fill="rgba(2, 132, 199, 0.05)"/>
    <path d="M3 10h18" stroke="#FF00E5" strokeWidth="1.5"/>
    <path d="M8 2v4M16 2v4" stroke="#FFD700" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="8" cy="15" r="1.5" fill="#10B981"/>
    <circle cx="12" cy="15" r="1.5" fill="#F59E0B"/>
    <circle cx="16" cy="15" r="1.5" fill="#FF00E5"/>
  </svg>
);

const IllustrationMember = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" stroke="var(--daylight)" strokeWidth="1.5"/>
    <circle cx="9" cy="7" r="4" stroke="var(--daylight)" strokeWidth="1.5" fill="rgba(2, 132, 199, 0.1)"/>
    <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" stroke="#FF00E5" strokeWidth="1.5"/>
  </svg>
);

const IllustrationProposal = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="3" width="18" height="18" rx="3" stroke="#FF00E5" strokeWidth="1.5" fill="rgba(255,0,229,0.08)"/>
    <path d="M9 12l2 2 4-4" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7 7h10" stroke="var(--daylight)" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

// ══════════════════════════════════════════════════════════
// BUSINESS ADMINISTRATOR PAGE
// Quản trị nghiệp vụ & vận hành: Venues, Services, Equipment,
// Suppliers, Employees, Contracts, Events, Reports, AI Insights
// KHÔNG có quyền Account Management / RBAC
// ══════════════════════════════════════════════════════════
export default function BusinessAdminPage({ view, currentUser, setView, onSelectEvent }) {
  const [selectedContract, setSelectedContract] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [selectedWorkspaceEventId, setSelectedWorkspaceEventId] = useState(null);
  const [selectedFeasibilityEvent, setSelectedFeasibilityEvent] = useState(null);
  const [dossierEvent, setDossierEvent] = useState(null);
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [approvalFilter, setApprovalFilter] = useState('ALL');

  const loadEvents = async () => {
    setEventsLoading(true);
    try {
      const res = await fetchGraphQL(`
        query {
          getAllEvents(page: 1, limit: 100) {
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
          }
        }
      `);
      if (res?.getAllEvents) setEvents(res.getAllEvents);
    } catch (err) {
      console.error('Lỗi tải danh sách sự kiện:', err);
    } finally {
      setEventsLoading(false);
    }
  };

  const [proposals, setProposals] = useState([]);
  const [quotations, setQuotations] = useState(() => {
    try {
      const saved = localStorage.getItem('lumina_sales_quotations');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [];
  });

  const formatMoney = (v) => v != null ? Number(v).toLocaleString('vi-VN') + ' ₫' : '0 ₫';

  const loadProposals = async () => {
    try {
      const res = await fetchGraphQL(`
        query {
          getAllEventProposals(page: 1, limit: 50) {
            id
            memberName
            title
            expectedDate
            expectedLocation
            budget
            status
            reviewNote
            createdAt
          }
        }
      `);
      if (res?.getAllEventProposals) setProposals(res.getAllEventProposals);
    } catch (err) {
      console.error(err);
    }
  };

  const handleApproveProposal = async (p) => {
    try {
      await fetchGraphQL(`mutation { approveEventProposal(proposalId: "${p.id}", reviewNote: "Đã được phê duyệt bởi Quản Lý") { id } }`);
      alert(`✅ Đã duyệt yêu cầu B2B: "${p.title}"!`);
      loadProposals();
    } catch (err) {
      alert('❌ Lỗi duyệt: ' + err.message);
    }
  };

  const handleRejectProposal = async (p) => {
    const reason = prompt('Nhập lý do từ chối yêu cầu:');
    if (!reason) return;
    try {
      await fetchGraphQL(`mutation { rejectEventProposal(proposalId: "${p.id}", reviewNote: "${reason}") { id } }`);
      alert('Đã từ chối yêu cầu.');
      loadProposals();
    } catch (err) {
      alert('❌ Lỗi từ chối: ' + err.message);
    }
  };

  const handleApproveQuotation = (q) => {
    if (q.totalAmount >= 100000000) {
      alert(`⚠️ Báo giá có giá trị ${formatMoney(q.totalAmount)} (≥ 100M VNĐ) vượt thẩm quyền duyệt của Quản Lý. Hệ thống sẽ tự động LEO THANG lên Ban Giám Đốc (Executive)!`);
      setQuotations(quotations.map(item => item.id === q.id ? { ...item, status: 'Escalated' } : item));
      return;
    }
    setQuotations(quotations.map(item => item.id === q.id ? { ...item, status: 'Approved' } : item));
    alert(`✅ Quản Lý đã duyệt báo giá & biên lợi nhuận cho khách hàng ${q.clientName}!`);
  };

  const handleEscalateToExecutive = (q) => {
    setQuotations(quotations.map(item => item.id === q.id ? { ...item, status: 'Escalated' } : item));
    alert(`🚀 ĐÃ LEO THANG LÊN TỔNG GIÁM ĐỐC (EXECUTIVE)!\n\nHợp đồng: ${q.clientName} (${formatMoney(q.totalAmount)}) đã được chuyển vào hàng đợi phê duyệt của Executive.`);
  };

  useEffect(() => {
    if (view === 'approvals' || view === 'dashboard' || view === 'event-closure') {
      loadEvents();
    }
    if (view === 'event-proposals') {
      loadProposals();
    }
  }, [view]);

  if (selectedWorkspaceEventId) {
    return (
      <div style={{ padding: '16px 24px' }}>
        <EventWorkspaceView
          eventId={selectedWorkspaceEventId}
          currentUser={currentUser}
          onBack={() => setSelectedWorkspaceEventId(null)}
          onEventUpdated={() => loadEvents()}
        />
      </div>
    );
  }

  if (selectedEventId) {
    return <EventDetail eventId={selectedEventId} onBack={() => setSelectedEventId(null)} currentUser={currentUser} />;
  }

  const handleToggleUser = async (u, loadData) => {
    let newSt = u.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED';
    await fetchGraphQL(`mutation { updateUserStatus(userId: "${u.id}", status: "${newSt}") { id } }`);
    loadData();
  };

  const handleUpdateContract = async (id, status, loadData) => {
    await fetchGraphQL(`mutation { updateContractStatus(contractId: "${id}", status: "${status}") { id } }`);
    loadData();
  };

  // ═══ PHÊ DUYỆT THỐNG NHẤT TOÀN DIỆN (UNIVERSAL APPROVAL QUEUE & WORKFLOW) ═══
  if (view === 'approvals') {
    return (
      <div className="curtain-reveal">
        <UniversalApprovalHub 
          currentUser={currentUser} 
          onOpenDossier={(eventId, tab) => {
            const ev = events.find(e => e.id === eventId) || { id: eventId, title: 'Hồ sơ sự kiện' };
            setDossierEvent({ ...ev, defaultTab: tab || 'feasibility' });
          }} 
        />

        {/* Modal Hồ Sơ Chi Tiết Sự Kiện & Quyết Định Phê Duyệt */}
        {dossierEvent && (
          <EventPlanDossierModal
            eventId={dossierEvent.id}
            initialEvent={dossierEvent}
            initialTab={dossierEvent.defaultTab || 'feasibility'}
            onClose={() => setDossierEvent(null)}
            onApproved={() => { setDossierEvent(null); loadEvents(); }}
            onRejected={() => { setDossierEvent(null); loadEvents(); }}
            onRevisionRequested={() => { setDossierEvent(null); loadEvents(); }}
          />
        )}
      </div>
    );
  }

  // ═══ 2. PHÊ DUYỆT YÊU CẦU / PROPOSAL B2B ═══
  if (view === 'event-proposals') {
    return (
      <div className="curtain-reveal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
              <ClipboardList color="var(--spotlight)" size={28} /> Phê Duyệt Yêu Cầu Tổ Chức Sự Kiện B2B (Proposals)
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
              Duyệt các yêu cầu đề xuất tổ chức sự kiện từ đối tác & doanh nghiệp gửi lên hệ thống.
            </p>
          </div>
          <button className="btn outline" onClick={loadProposals}><RefreshCw size={16} /> Làm mới</button>
        </div>

        <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: 'rgba(0,0,0,0.3)', borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)', textAlign: 'left' }}>
                <th style={{ padding: '14px 18px' }}>Khách Hàng B2B</th>
                <th style={{ padding: '14px 18px' }}>Tên Đề Xuất Sự Kiện</th>
                <th style={{ padding: '14px 18px' }}>Thời Gian Dự Kiến</th>
                <th style={{ padding: '14px 18px' }}>Ngân Sách Dự Kiến</th>
                <th style={{ padding: '14px 18px' }}>Trạng Thái</th>
                <th style={{ padding: '14px 18px', textAlign: 'right' }}>Thao Tác Duyệt</th>
              </tr>
            </thead>
            <tbody>
              {proposals.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chưa có yêu cầu sự kiện B2B nào.</td>
                </tr>
              ) : (
                proposals.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '14px 18px', fontWeight: 600 }}>🏢 {p.memberName || 'Đối tác B2B'}</td>
                    <td style={{ padding: '14px 18px', fontWeight: 700, color: 'var(--spotlight)' }}>{p.title}</td>
                    <td style={{ padding: '14px 18px' }}>📅 {p.expectedDate || '—'}</td>
                    <td style={{ padding: '14px 18px', fontWeight: 800 }} className="mono-amount">{formatMoney(p.budget)}</td>
                    <td style={{ padding: '14px 18px' }}>
                      <span className={`badge ${p.status === 'Approved' ? 'success' : p.status === 'Rejected' ? 'error' : 'warning'}`}>
                        {p.status === 'Approved' ? '✅ Đã Duyệt' : p.status === 'Rejected' ? '❌ Từ Chối' : '⏳ Chờ Duyệt'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      {p.status === 'Pending' ? (
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button className="btn" style={{ padding: '6px 14px', fontSize: '0.8rem', background: '#10B981', color: '#000', fontWeight: 800 }} onClick={() => handleApproveProposal(p)}>
                            ✅ Duyệt
                          </button>
                          <button className="btn outline" style={{ padding: '6px 14px', fontSize: '0.8rem', color: '#EF4444', borderColor: '#EF4444' }} onClick={() => handleRejectProposal(p)}>
                            ❌ Từ Chối
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{p.reviewNote || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ═══ 3. PHÊ DUYỆT BÁO GIÁ & BIÊN LỢI NHUẬN (QUOTATION & MARGIN) ═══
  if (view === 'quotations-margin') {
    return (
      <div className="curtain-reveal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
              <DollarSign color="#10B981" size={28} /> Phê Duyệt Báo Giá & Biên Lợi Nhuận (Quotation & Margin)
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
              Quy tắc thẩm quyền: Quản Lý duyệt các báo giá B2B &lt; 100M VNĐ. Các gói &ge; 100M VNĐ hoặc biên lợi nhuận thấp sẽ tự động leo thang lên Executive.
            </p>
          </div>
        </div>

        <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: 'rgba(0,0,0,0.3)', borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)', textAlign: 'left' }}>
                <th style={{ padding: '14px 18px' }}>Khách Hàng B2B</th>
                <th style={{ padding: '14px 18px' }}>Dự Án Sự Kiện</th>
                <th style={{ padding: '14px 18px' }}>Giá Trị Báo Giá</th>
                <th style={{ padding: '14px 18px' }}>Biên Lợi Nhuận</th>
                <th style={{ padding: '14px 18px' }}>Chiết Khấu</th>
                <th style={{ padding: '14px 18px' }}>Trạng Thái</th>
                <th style={{ padding: '14px 18px', textAlign: 'right' }}>Quyết Định Phê Duyệt</th>
              </tr>
            </thead>
            <tbody>
              {quotations.map(q => (
                <tr key={q.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '14px 18px', fontWeight: 700 }}>🏢 {q.clientName}</td>
                  <td style={{ padding: '14px 18px', color: 'var(--spotlight)' }}>{q.eventTitle}</td>
                  <td style={{ padding: '14px 18px', fontWeight: 800 }} className="mono-amount">{formatMoney(q.totalAmount)}</td>
                  <td style={{ padding: '14px 18px', fontWeight: 700, color: q.margin >= 25 ? '#10B981' : '#EF4444' }}>{q.margin}%</td>
                  <td style={{ padding: '14px 18px' }}>{q.discount}%</td>
                  <td style={{ padding: '14px 18px' }}>
                    <span className={`badge ${q.status === 'Approved' ? 'success' : q.status === 'Escalated' ? 'warning' : 'blue'}`}>
                      {q.status === 'Approved' ? '✅ Đã Duyệt' : q.status === 'Escalated' ? '🚀 Đã Leo Thang Executive' : '⏳ Chờ Quản Lý Duyệt'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      {q.status === 'Pending' && (
                        <>
                          <button 
                            className="btn" 
                            style={{ padding: '6px 14px', fontSize: '0.8rem', background: '#10B981', color: '#000', fontWeight: 800 }}
                            onClick={() => handleApproveQuotation(q)}
                          >
                            ✅ Duyệt Báo Giá
                          </button>
                          <button 
                            className="btn outline" 
                            style={{ padding: '6px 14px', fontSize: '0.8rem', color: '#F59E0B', borderColor: '#F59E0B' }}
                            onClick={() => handleEscalateToExecutive(q)}
                            title="Leo thang lên Ban Giám Đốc"
                          >
                            <ArrowUpRight size={14} /> Leo Thang
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ═══ 0. QUYẾT TOÁN & ĐÓNG SỰ KIỆN (QL-11 / READ-ONLY IMMUTABLE LOCK) ═══
  if (view === 'event-closure') {
    return <EventClosureManagementView events={events} onRefresh={loadEvents} currentUser={currentUser} formatMoney={formatMoney} />;
  }

  // ═══ 4. PHÊ DUYỆT RFQ ĐƠN MUA HÀNG NGOẠI LỆ ═══
  if (view === 'rfq-approvals') {
    return <AdminRFQApprovals />;
  }

  // ═══ BUSINESS DASHBOARD ═══
  if (view === 'dashboard') {
    return (
      <AdvancedDashboard 
        currentUser={currentUser} 
        setView={setView} 
        onSelectEvent={(eid) => { 
          setSelectedEventId(eid); 
          if (onSelectEvent) onSelectEvent(eid); 
        }} 
        onOpenWorkspace={(eid) => setSelectedWorkspaceEventId(eid)}
      />
    );
  }

  // ═══ TRỢ LÝ AI ASSISTANT: ĐÁNH GIÁ TÍNH KHẢ THI KẾ HOẠCH (FEASIBILITY CHECK) ═══
  if (view === 'ai-chat') return <AIPlanFeasibilityHub currentUser={currentUser} />;

  // ═══ VENUE MANAGEMENT ═══
  if (view === 'locations') return <GenericCRUD key={view} 
    title="Quản Lý Địa Điểm" 
    headerIllustration={<IllustrationLocation />}
    dataQuery="query L($page: Int, $limit: Int) { getAllLocations(page: $page, limit: $limit) { id name address capacity } }" dataKey="getAllLocations" 
    createMutation="mutation M($name: String!, $address: String, $capacity: Int) { createLocation(name: $name, address: $address, capacity: $capacity) { id } }" 
    formFields={[{ name: 'name', label: 'Tên Địa Điểm' }, { name: 'address', label: 'Địa chỉ' }, { name: 'capacity', label: 'Sức chứa', type: 'number' }]} 
    columns={[{ key: 'name', label: 'Địa Điểm' }, { key: 'address', label: 'Địa chỉ' }, { key: 'capacity', label: 'Sức chứa' }]} 
  />;

  // ═══ SERVICE MANAGEMENT ═══
  if (view === 'services') return <GenericCRUD key={view} 
    title="Quản Lý Dịch Vụ Vendor" 
    headerIllustration={<IllustrationService />}
    dataQuery="query S($page: Int, $limit: Int) { getAllServices(page: $page, limit: $limit) { id name description price } }" dataKey="getAllServices" 
    createMutation="mutation M($name: String!, $description: String, $price: Float) { createService(name: $name, description: $description, price: $price) { id } }" 
    formFields={[{ name: 'name', label: 'Tên Dịch Vụ' }, { name: 'description', label: 'Mô tả', type: 'textarea' }, { name: 'price', label: 'Giá tiền', type: 'number' }]} 
    columns={[{ key: 'name', label: 'Tên Dịch Vụ' }, { key: 'description', label: 'Mô tả' }, { key: 'price', label: 'Báo giá', render: r => `${r.price?.toLocaleString()}đ` }]} 
  />;

  // ═══ EQUIPMENT MANAGEMENT ═══
  if (view === 'devices') return <GenericCRUD key={view} 
    title="Quản Lý Thiết Bị Kỹ Thuật" 
    headerIllustration={<IllustrationDevice />}
    dataQuery="query D($page: Int, $limit: Int) { getAllDevices(page: $page, limit: $limit) { id name quantity price image } }" dataKey="getAllDevices" 
    createMutation="mutation M($name: String!, $quantity: Int, $price: Float, $image: String) { createDevice(name: $name, quantity: $quantity, price: $price, image: $image) { id } }" 
    formFields={[{ name: 'name', label: 'Tên Thiết Bị' }, { name: 'quantity', label: 'Số lượng', type: 'number' }, { name: 'price', label: 'Giá thuê/Cái', type: 'number' }, { name: 'image', label: 'URL Ảnh minh họa' }]} 
    columns={[
      { key: 'image', label: 'Ảnh', render: r => r.image ? <img src={r.image} alt={r.name} style={{ width: 60, height: 45, objectFit: 'cover', borderRadius: 8, border: '1px solid #333' }} onError={e => { e.target.style.display='none'; e.target.nextSibling && (e.target.nextSibling.style.display='flex'); }} /> : <div style={{ width: 60, height: 45, background: '#222', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>📷</div> },
      { key: 'name', label: 'Thiết bị' }, 
      { key: 'quantity', label: 'Tồn kho' }, 
      { key: 'price', label: 'Đơn giá', render: r => `${r.price?.toLocaleString()}đ` }
    ]} 
  />;
  
  // ═══ BÁO CÁO NHÂN SỰ THỜI VỤ DO HR GỬI (BUSADMIN CHỈ XEM BÁO CÁO) ═══
  if (view === 'seasonal-pool') return <SeasonalStaffHRReportView currentUser={currentUser} />;

  // ═══ PERSONNEL MANAGEMENT (QUẢN LÝ NHÂN VIÊN SỰ KIỆN) ═══
  if (view === 'personnel') return <MasterDirectoryHub defaultTab="STAFF" key={view} />;

  // ═══ PARTNER MANAGEMENT (QUẢN LÝ ĐỐI TÁC DOANH NGHIỆP) ═══
  if (view === 'partners') return <MasterDirectoryHub defaultTab="PARTNERS" key={view} />;

  // ═══ CONTRACT MANAGEMENT (THEO DÕI HỒ SƠ HỢP ĐỒNG B2B — READ-ONLY / KHÔNG PHÊ DUYỆT) ═══
  if (view === 'contracts') return (<>
    <GenericCRUD key={view} 
        title="Quản Lý & Lưu Trữ Hồ Sơ Hợp Đồng B2B" 
        headerIllustration={<IllustrationContract />}
        dataQuery="query C($page: Int, $limit: Int) { getAllContracts(page: $page, limit: $limit) { id details totalAmount status createdAt memberId fileUrl fileName proposalTitle } }" dataKey="getAllContracts" 
        enableDateFilter={true}
        dateFilterKey="createdAt"
        columns={[
          { key: 'createdAt', label: 'Ngày Tạo', render: r => { try { const d = r.createdAt; if (!d) return '—'; const date = new Date(isNaN(d) ? d : parseInt(d)); return isNaN(date) ? '—' : <span style={{ whiteSpace: 'nowrap' }}>{date.toLocaleDateString('vi-VN')}</span>; } catch { return '—'; }}},
          { key: 'proposalTitle', label: 'Dự Án', render: r => r.proposalTitle || '—' },
          { key: 'details', label: 'Chi Tiết', render: r => <span style={{maxWidth:160,display:'inline-block',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.details?.slice(0,50)}</span> },
          { key: 'totalAmount', label: 'Giá Trị', render: r => <span style={{ whiteSpace: 'nowrap', fontWeight: 700 }}>{`${r.totalAmount?.toLocaleString()}đ`}</span> },
          { key: 'status', label: 'Trạng Thái', render: r => <span className={`badge ${r.status === 'Paid' ? 'success' : r.status === 'Approved' ? 'blue' : r.status === 'Pending' ? 'warning' : 'error'}`}>{r.status}</span> },
          { label: 'Thao Tác', render: (r) => (
            <button className="btn outline" style={{padding:'6px 14px',fontSize:'0.8rem',whiteSpace:'nowrap'}} onClick={() => setSelectedContract(r)}>
              <Eye size={14} style={{marginRight:4}}/> Xem Hồ Sơ HĐ
            </button>
          )}
        ]} 
    />
    {selectedContract && <ContractDetailModal contract={selectedContract} onClose={() => setSelectedContract(null)} />}
  </>);

  // ═══ MEMBER MANAGEMENT (QUẢN LÝ KHÁCH HÀNG) ═══
  if (view === 'members') return <MasterDirectoryHub defaultTab="CUSTOMERS" key={view} />;

  // ═══ MAILBOX ═══
  if (view === 'mailbox') return <BusinessMailbox />;

  // ═══ BẢNG THEO DÕI NGÀY GIỜ LÀM VIỆC & LỊCH SỬ ĐIỂM DANH (PHẦN 1, 2, 3) ═══
  if (view === 'timesheet-tracker' || view === 'attendance-tracker') return <AttendanceTracker currentUser={currentUser} />;

  // ═══ PROCUREMENT P2P ═══
  if (view === 'p2p-workflow') return <ProcurementWorkflow role="BUSINESS_ADMINISTRATOR" currentUser={currentUser} />;

  // ═══ INCIDENT MANAGEMENT ═══
  if (view === 'incidents') return <IncidentManagement currentUser={currentUser} />;

  // ═══ SUPPLIER EVALUATION & MASTER DATA ═══
  if (view === 'supplier-eval') return <ProcurementWorkflow role="BUSINESS_ADMINISTRATOR" mode="MASTER_SUPPLIERS" currentUser={currentUser} />;

  // ═══ QT-03: BẢNG GIÁ KỸ THUẬT TECHPRICELIST ═══
  if (view === 'tech-pricing') {
    const techPriceItems = [
      { id: 'TP-01', category: 'Âm thanh', item: 'Hệ thống Loa Line Array L-Acoustics K2 (12 loa/cụm)', unit: 'Bộ/ngày', standardPrice: 45000000, source: 'Báo giá Tân Triều & ProSound 2026', updatedAt: '15/10/2026', isOutdated: false },
      { id: 'TP-02', category: 'Âm thanh', item: 'Bàn mixer số Yamaha Rivage PM7 (144 kênh)', unit: 'Chiếc/ngày', standardPrice: 18000000, source: 'Báo giá Hãng Yamaha VN', updatedAt: '20/09/2026', isOutdated: false },
      { id: 'TP-03', category: 'Ánh sáng', item: 'Đèn Moving Beam 450W Waterproof IP65', unit: 'Cây/ngày', standardPrice: 850000, source: 'Nhà cung cấp Ánh Sáng Việt', updatedAt: '10/05/2026', isOutdated: true },
      { id: 'TP-04', category: 'Màn hình LED', item: 'Màn hình LED Indoor P3.91 Cabinet đúc', unit: 'm²/ngày', standardPrice: 650000, source: 'Lumina Media Hub', updatedAt: '01/11/2026', isOutdated: false },
      { id: 'TP-05', category: 'Sân khấu & Truss', item: 'Giàn khung Truss nhôm không gian hợp kim 400x400', unit: 'Mét/sự kiện', standardPrice: 220000, source: 'Xưởng cơ khí sân khấu miền Nam', updatedAt: '18/04/2026', isOutdated: true },
    ];

    return (
      <div className="curtain-reveal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
              <Monitor color="var(--spotlight)" size={26} /> Quản Lý Bảng Giá Kỹ Thuật (TechPriceList)
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '4px 0 0' }}>
              Bảng giá định mức chuẩn theo thị trường có ghi rõ nguồn và ngày cập nhật. Bảng giá quá 90 ngày sẽ được cảnh báo rà soát.
            </p>
          </div>
          <button className="btn" style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800 }}>
            + Thêm Đơn Giá Thiết Bị Mới
          </button>
        </div>

        <div className="placard">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 14px' }}>Mã & Phân Loại</th>
                <th style={{ padding: '12px 14px' }}>Hạng Mục Thiết Bị Chuẩn</th>
                <th style={{ padding: '12px 14px' }}>ĐVT</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>Đơn Giá Tham Chiếu</th>
                <th style={{ padding: '12px 14px' }}>Nguồn Báo Giá</th>
                <th style={{ padding: '12px 14px' }}>Ngày Cập Nhật</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>Trạng Thái Bảng Giá</th>
              </tr>
            </thead>
            <tbody>
              {techPriceItems.map(tp => (
                <tr key={tp.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700, color: 'var(--spotlight)' }}>{tp.id}</div>
                    <span className="badge info" style={{ fontSize: '0.7rem' }}>{tp.category}</span>
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 600 }}>{tp.item}</td>
                  <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>{tp.unit}</td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 800, color: '#10B981' }}>
                    {tp.standardPrice.toLocaleString('vi-VN')} ₫
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{tp.source}</td>
                  <td style={{ padding: '12px 14px', fontSize: '0.82rem' }}>{tp.updatedAt}</td>
                  <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                    <span className={`badge ${tp.isOutdated ? 'danger' : 'success'}`}>
                      {tp.isOutdated ? '⚠️ Quá Hạn (>90 ngày)' : '✓ Đang Hiệu Lực'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ═══ QT-06: DANH SÁCH NGÀY LỄ VIỆT NAM VÀ CẤU HÌNH THAM SỐ ═══
  if (view === 'holiday-params') {
    const vnHolidayList = [
      { name: 'Tết Dương Lịch 2026', date: '01/01/2026', daysOff: '1 ngày', note: 'Phụ thu nhân sự 150%' },
      { name: 'Tết Nguyên Đán Bính Ngọ 2026', date: '15/02/2026 - 22/02/2026', daysOff: '7 ngày', note: 'Mùa cao điểm lễ hội & countdown' },
      { name: 'Giỗ Tổ Hùng Vương (10/3 AL)', date: '26/04/2026', daysOff: '1 ngày', note: 'Sự kiện văn hóa truyền thống' },
      { name: 'Giải phóng miền Nam & Quốc tế Lao động', date: '30/04/2026 - 01/05/2026', daysOff: '2 ngày', note: 'Cao điểm concert & music festival' },
      { name: 'Quốc Khánh 2/9', date: '01/09/2026 - 02/09/2026', daysOff: '2 ngày', note: 'Đại nhạc hội cộng đồng' }
    ];

    return (
      <div className="curtain-reveal">
        <div style={{ marginBottom: 20 }}>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
            <Calendar color="var(--spotlight)" size={26} /> Ngày Lễ Việt Nam & Cấu Hình Tham Số
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '4px 0 0' }}>
            Quy tắc: Ngày lễ dùng để ghi chú tiến độ và tính phụ phí ca trực, hệ thống không tự chặn tổ chức sự kiện.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20 }}>
          {/* Bảng 1: Danh sách ngày lễ */}
          <div className="placard">
            <h3 style={{ margin: '0 0 14px', fontSize: '1rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
              🇻🇳 Lịch Ngày Lễ Việt Nam Trong Năm
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: 10 }}>Dịp Lễ</th>
                  <th style={{ padding: 10 }}>Thời Gian</th>
                  <th style={{ padding: 10 }}>Ghi Chú Vận Hành</th>
                </tr>
              </thead>
              <tbody>
                {vnHolidayList.map((h, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 10, fontWeight: 700, color: 'var(--spotlight)' }}>{h.name}</td>
                    <td style={{ padding: 10, whiteSpace: 'nowrap' }}>{h.date}</td>
                    <td style={{ padding: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{h.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bảng 2: Cấu hình tham số vận hành */}
          <div className="placard">
            <h3 style={{ margin: '0 0 14px', fontSize: '1rem', color: '#10B981', display: 'flex', alignItems: 'center', gap: 8 }}>
              ⚙️ Tham Số Vận Hành Tự Động
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Số ngày tự động nhắc Nhà Cung Cấp giao hàng:
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="number" defaultValue={3} className="form-control" style={{ width: 90 }} />
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>ngày trước giờ setup</span>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Ngưỡng cảnh báo tốc độ bán vé chậm:
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="number" defaultValue={35} className="form-control" style={{ width: 90 }} />
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>% lấp đầy sau 7 ngày mở bán</span>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Hạn mức tạm ứng quỹ khẩn cấp tối đa mỗi sự kiện:
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="text" defaultValue="200.000.000 ₫" className="form-control" style={{ width: 160 }} />
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>(Cần QL duyệt QL-09)</span>
                </div>
              </div>

              <div style={{ marginTop: 10 }}>
                <button className="btn" style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 700 }}>
                  Lưu Tham Số Cấu Hình
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ═══ EMPLOYEE PERFORMANCE ═══
  if (view === 'performance') return (
    <div className="curtain-reveal">
      <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>📊 Đánh Giá Hiệu Suất Nhân Viên</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 20 }}>
        Theo dõi KPI, đánh giá hiệu suất và xếp hạng nhân viên theo bộ phận.
      </p>
      <div className="placard">
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              <th style={{ padding: '12px 16px' }}>Nhân Viên</th>
              <th style={{ padding: '12px 16px' }}>Bộ Phận</th>
              <th style={{ padding: '12px 16px' }}>SK Tham Gia</th>
              <th style={{ padding: '12px 16px' }}>Đánh Giá KPI</th>
              <th style={{ padding: '12px 16px' }}>Xếp Loại</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            {[
              { name: 'Nguyễn Văn A', dept: 'Tổ Chức', events: 8, kpi: 9.5, rank: 'Xuất sắc' },
              { name: 'Trần Thị B', dept: 'Kinh Doanh', events: 12, kpi: 9.2, rank: 'Xuất sắc' },
              { name: 'Lê Văn C', dept: 'Kỹ Thuật', events: 6, kpi: 8.0, rank: 'Khá' },
              { name: 'Phạm Thị D', dept: 'Nhân Sự', events: 4, kpi: 7.5, rank: 'Khá' },
              { name: 'Hoàng Văn E', dept: 'Kế Toán', events: 3, kpi: 8.8, rank: 'Giỏi' },
            ].map((e, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '14px 16px', fontWeight: 600 }}>{e.name}</td>
                <td style={{ padding: '14px 16px' }}><span className="tag tag-info">{e.dept}</span></td>
                <td style={{ padding: '14px 16px' }}>{e.events}</td>
                <td style={{ padding: '14px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 80, height: 8, borderRadius: 4, background: 'var(--border-subtle)', overflow: 'hidden' }}>
                      <div style={{ width: `${e.kpi * 10}%`, height: '100%', borderRadius: 4, background: e.kpi >= 9 ? 'var(--limelight)' : e.kpi >= 8 ? 'var(--spotlight)' : 'var(--warmlight)' }} />
                    </div>
                    <span style={{ fontWeight: 700, color: e.kpi >= 9 ? 'var(--limelight)' : 'var(--spotlight)' }}>{e.kpi}/10</span>
                  </div>
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <span className={`badge ${e.rank === 'Xuất sắc' ? 'success' : e.rank === 'Giỏi' ? 'blue' : 'warning'}`}>{e.rank}</span>
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                  <button className="btn outline" style={{ padding: '5px 12px', fontSize: '0.78rem' }} onClick={() => alert(`Xem chi tiết hiệu suất: ${e.name}`)}>📋 Chi tiết</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <Building2 size={28} color="var(--spotlight)" />
        <div>
          <h2 className="page-title" style={{ margin: 0 }}>Business Administrator Dashboard</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '4px 0 0' }}>
            Quản trị nghiệp vụ: Địa điểm, Dịch vụ, Thiết bị, NCC, Nhân sự, Hợp đồng, Sự kiện & AI Insights
          </p>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// BUSINESS MAILBOX (extracted from AdminPage)
// ══════════════════════════════════════════════════════════
function BusinessMailbox() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('all');
  const load = () => {
    fetchGraphQL(`query { getAllAdminRequests { id memberId memberName type subject content status adminNote createdAt resolvedAt } }`)
      .then(r => setRequests(r.getAllAdminRequests || [])).catch(() => {});
  };
  useEffect(load, []);

  const handleResolve = async (id, status, note) => {
    const adminNote = note || prompt('Ghi chú xử lý:') || '';
    await fetchGraphQL(`mutation M($requestId: ID!, $adminNote: String, $status: String!) { resolveAdminRequest(requestId: $requestId, adminNote: $adminNote, status: $status) { id } }`,
      { requestId: id, adminNote, status });
    load();
  };

  const typeLabels = { location_request: '📍 Yêu cầu địa điểm', complaint: '⚠️ Khiếu nại', review: '⭐ Đánh giá', other: '📋 Khác' };
  const typeColors = { location_request: '#00F0FF', complaint: '#EF4444', review: '#F59E0B', other: '#888' };
  const filtered = filter === 'all' ? requests : requests.filter(r => r.type === filter || r.status === filter);
  const pending = requests.filter(r => r.status === 'Pending').length;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.2), rgba(255,0,229,0.15))', border: '1px solid rgba(2, 132, 199, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>📬</div>
          <div>
            <h2 className="page-title" style={{ marginBottom: 0 }}>Hộp Thư Yêu Cầu</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>Quản lý yêu cầu, khiếu nại và đánh giá từ khách hàng</p>
          </div>
        </div>
        {pending > 0 && <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10, padding: '8px 16px', fontWeight: 700, color: '#EF4444', fontFamily: 'Outfit' }}>🔴 {pending} chờ xử lý</div>}
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {[{v:'all',l:'Tất cả'},{v:'Pending',l:'⏳ Chờ xử lý'},{v:'location_request',l:'📍 Địa điểm'},{v:'complaint',l:'⚠️ Khiếu nại'},{v:'review',l:'⭐ Đánh giá'}].map(f => (
          <button key={f.v} onClick={() => setFilter(f.v)} className={`btn ${filter === f.v ? '' : 'outline'}`} style={{ padding: '6px 14px', fontSize: '0.82rem' }}>{f.l}</button>
        ))}
      </div>

      <div className="panel">
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 50, color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '3rem', marginBottom: 10 }}>📭</div>
            <div style={{ fontFamily: 'Outfit', fontWeight: 600 }}>Không có yêu cầu nào</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filtered.map(r => (
              <div key={r.id} style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${r.status === 'Pending' ? 'rgba(245,158,11,0.3)' : 'var(--border-color)'}`, borderRadius: 12, padding: '16px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                      <span style={{ color: typeColors[r.type] || '#888', fontWeight: 700, fontSize: '0.82rem' }}>{typeLabels[r.type] || r.type}</span>
                      <span className={`badge ${r.status === 'Resolved' ? 'success' : r.status === 'Reviewed' ? 'blue' : 'warning'}`} style={{ fontSize: '0.72rem' }}>{r.status}</span>
                    </div>
                    <div style={{ fontWeight: 800, fontFamily: 'Outfit', marginBottom: 4 }}>{r.subject}</div>
                    <div style={{ fontSize: '0.85rem', color: '#ccc', whiteSpace: 'pre-line', marginBottom: 6 }}>{r.content}</div>
                    <div style={{ fontSize: '0.78rem', color: '#666' }}>👤 {r.memberName || 'N/A'} • {r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : ''}</div>
                    {r.adminNote && <div style={{ marginTop: 8, padding: '8px 12px', background: 'rgba(2, 132, 199, 0.05)', border: '1px solid rgba(2, 132, 199, 0.15)', borderRadius: 8, fontSize: '0.82rem' }}>💬 Business Admin: {r.adminNote}</div>}
                  </div>
                  {r.status === 'Pending' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
                      <button className="btn" style={{ padding: '6px 14px', fontSize: '0.8rem' }} onClick={() => handleResolve(r.id, 'Resolved', null)}>✅ Xử lý</button>
                      <button className="btn outline" style={{ padding: '6px 14px', fontSize: '0.8rem' }} onClick={() => handleResolve(r.id, 'Reviewed', null)}>👁️ Đã xem</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// PERSONNEL MANAGER (for BUSINESS_ADMINISTRATOR)
// ══════════════════════════════════════════════════════════
function PersonnelManager() {
  const [organizations, setOrganizations] = useState([]);
  
  useEffect(() => {
    fetchGraphQL(`query { getAllOrganizations { id name } }`)
      .then(res => setOrganizations(res.getAllOrganizations || []))
      .catch(console.error);
  }, []);

  const handleToggleUser = async (u, loadData) => {
    let newSt = u.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED';
    await fetchGraphQL(`mutation { updateUserStatus(userId: "${u.id}", status: "${newSt}") { id } }`);
    loadData();
  };

  const orgOptions = organizations.map(o => ({ value: o.id, label: o.name }));

  return <GenericCRUD 
        title="Quản Lý Nhân Sự (Nội Bộ)" 
        headerIllustration={<IllustrationPersonnel />}
        dataQuery="query U($page: Int, $limit: Int) { getAllUsers(page: $page, limit: $limit) { id username fullname role status email avatar organizationName } }" 
        dataKey="getAllUsers" 
        dataFilter={u => u.role !== 'MEMBER' && u.role !== 'ADMIN' && u.role !== 'BUSINESS_ADMINISTRATOR' && u.role !== 'PARTNER'}
        createMutation={`mutation M($username: String!, $role: String!, $fullname: String, $organizationId: String) { registerAuth(username: $username, password: "123456", role: $role, fullname: $fullname, organizationId: $organizationId) { id } }`} 
        formFields={[
          { name: 'username', label: 'Username' }, 
          { name: 'fullname', label: 'Họ tên' }, 
          { name: 'role', label: 'Vai trò', type: 'select', options: [{ value: 'ORGANIZER', label: 'ORGANIZER (NV Tổ Chức)' }, { value: 'EMPLOYEE', label: 'EMPLOYEE (Nhân Viên)' }] },
          { name: 'organizationId', label: 'Chi nhánh (Tổ chức)', type: 'select', options: orgOptions }
        ]} 
        columns={[
          { key: 'avatar', label: '', render: r => { const initials = (r.fullname || r.username || '?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase(); const src = r.avatar ? resolveFileUrl(r.avatar) : null; return src ? <img src={src} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} onError={e => e.target.style.display='none'} /> : <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, #4ECDC4, #45B7D1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', color: '#fff' }}>{initials}</div>; } },
          { key: 'username', label: 'Username' }, 
          { key: 'fullname', label: 'Tên' }, 
          { key: 'role', label: 'Vai trò', render: r => <span className={`badge ${r.role === 'ORGANIZER' ? 'blue' : 'warning'}`}>{r.role}</span> }, 
          { key: 'organizationName', label: 'Chi nhánh', render: r => <span style={{fontSize: '0.85rem', color: '#ccc'}}>{r.organizationName || 'Chưa phân công'}</span> },
          { key: 'status', label: 'Trạng thái', render: r => <span className={`badge ${r.status === 'ACTIVE' ? 'success' : 'error'}`}>{r.status}</span> }, 
          { label: 'Thao tác', render: (r, load) => <button className="btn outline" style={{padding:'6px 12px',fontSize:'0.8rem',whiteSpace:'nowrap'}} onClick={() => handleToggleUser(r, load)}>{r.status === 'LOCKED' ? 'Mở khóa' : 'Khóa'}</button> }
        ]} 
  />;
}
