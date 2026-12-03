import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import AdminRFQApprovals from '../features/dashboard/AdminRFQApprovals';
import EventFeasibilityModal from '../features/dashboard/EventFeasibilityModal';
import EventPlanDossierModal from '../features/dashboard/EventPlanDossierModal';
import EventDetail from '../features/ticketing/EventDetail';
import { 
  CheckCircle, CheckCircle2, ClipboardList, ShieldCheck, DollarSign, 
  BarChart3, TrendingUp, AlertTriangle, Shield, MapPin, 
  Server, Monitor, RefreshCw, Eye, Check, X, ArrowUpRight, 
  Sparkles, Building2, FileText, Lock, ShieldAlert
} from 'lucide-react';

export default function DepartmentManagerPage({ view, currentUser }) {
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [selectedFeasibilityEvent, setSelectedFeasibilityEvent] = useState(null);
  const [dossierEvent, setDossierEvent] = useState(null);

  // States cho các mục duyệt
  const [events, setEvents] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [quotations, setQuotations] = useState(() => {
    try {
      const saved = localStorage.getItem('lumina_sales_quotations');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [];
  });
  const [locations, setLocations] = useState([]);
  const [services, setServices] = useState([]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);

  const formatMoney = (v) => v != null ? Number(v).toLocaleString('vi-VN') + ' ₫' : '0 ₫';

  useEffect(() => {
    if (view === 'approvals' || view === 'dashboard' || view === 'event-closure' || !view) loadEvents();
    if (view === 'event-proposals') loadProposals();
    if (view === 'locations') loadLocations();
    if (view === 'services') loadServices();
    if (view === 'devices') loadDevices();
  }, [view]);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query {
          getAllEvents(page: 1, limit: 50) {
            id
            title
            date
            location
            status
            lifecycleStatus
            isClosedReadOnly
            closedAt
            closedBy
            eventType
            coverImg
            reviewNote
          }
        }
      `);
      if (res?.getAllEvents) setEvents(res.getAllEvents);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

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

  const loadLocations = async () => {
    try {
      const res = await fetchGraphQL(`query { getAllLocations { id name address capacity } }`);
      if (res?.getAllLocations) setLocations(res.getAllLocations);
    } catch (err) {}
  };

  const loadServices = async () => {
    try {
      const res = await fetchGraphQL(`query { getAllServices { id name description price } }`);
      if (res?.getAllServices) setServices(res.getAllServices);
    } catch (err) {}
  };

  const loadDevices = async () => {
    try {
      const res = await fetchGraphQL(`query { getAllDevices { id name quantity price image } }`);
      if (res?.getAllDevices) setDevices(res.getAllDevices);
    } catch (err) {}
  };

  const handleApproveEvent = async (e) => {
    try {
      await fetchGraphQL(`mutation { approveEvent(eventId: "${e.id}") { id } }`);
      alert(`✅ Quản lý đã phê duyệt kế hoạch sự kiện: "${e.title}".`);
      loadEvents();
    } catch (err) {
      alert('❌ Lỗi phê duyệt: ' + err.message);
    }
  };

  const handleRequestRevisionEvent = async (e) => {
    const reason = prompt(`Nhập lý do yêu cầu chỉnh sửa cho kế hoạch "${e.title}" (bắt buộc):`);
    if (!reason || !reason.trim()) {
      alert('⚠️ Bắt buộc phải ghi rõ lý do khi yêu cầu chỉnh sửa kế hoạch!');
      return;
    }
    try {
      await fetchGraphQL(`mutation { requestEventRevision(eventId: "${e.id}", reason: "${reason.trim().replace(/"/g, '\\"')}") { id } }`);
      alert(`⚠️ Đã gửi yêu cầu chỉnh sửa kế hoạch về Nhân viên tổ chức kèm lý do: "${reason.trim()}"`);
      loadEvents();
    } catch (err) {
      alert('❌ Lỗi gửi yêu cầu chỉnh sửa: ' + err.message);
    }
  };

  const handleRejectEvent = async (e) => {
    const reason = prompt(`Nhập lý do từ chối kế hoạch "${e.title}" (bắt buộc):`);
    if (!reason || !reason.trim()) {
      alert('⚠️ Bắt buộc phải ghi rõ lý do khi từ chối kế hoạch!');
      return;
    }
    try {
      await fetchGraphQL(`mutation { rejectEvent(eventId: "${e.id}", reason: "${reason.trim().replace(/"/g, '\\"')}") { id } }`);
      alert(`❌ Đã từ chối kế hoạch sự kiện kèm lý do: "${reason.trim()}"`);
      loadEvents();
    } catch (err) {
      alert('❌ Lỗi từ chối kế hoạch: ' + err.message);
    }
  };

  const handleApproveProposal = async (p) => {
    try {
      await fetchGraphQL(`mutation { approveEventProposal(proposalId: "${p.id}", reviewNote: "Đã được phê duyệt bởi Quản Lý Phòng Ban") { id } }`);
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
      const updated = quotations.map(item => item.id === q.id ? { ...item, status: 'Escalated' } : item);
      setQuotations(updated);
      try { localStorage.setItem('lumina_sales_quotations', JSON.stringify(updated)); } catch (_) {}
      return;
    }
    const updated = quotations.map(item => item.id === q.id ? { ...item, status: 'Approved' } : item);
    setQuotations(updated);
    try { localStorage.setItem('lumina_sales_quotations', JSON.stringify(updated)); } catch (_) {}
    alert(`✅ Quản Lý đã duyệt báo giá & biên lợi nhuận cho khách hàng ${q.clientName}!`);
  };

  const handleEscalateToExecutive = (q) => {
    const updated = quotations.map(item => item.id === q.id ? { ...item, status: 'Escalated' } : item);
    setQuotations(updated);
    try { localStorage.setItem('lumina_sales_quotations', JSON.stringify(updated)); } catch (_) {}
    alert(`🚀 ĐÃ LEO THANG LÊN TỔNG GIÁM ĐỐC (EXECUTIVE)!\n\nHợp đồng: ${q.clientName} (${formatMoney(q.totalAmount)}) đã được chuyển vào hàng đợi phê duyệt của Executive.`);
  };

  if (selectedEventId) {
    return <EventDetail eventId={selectedEventId} onBack={() => setSelectedEventId(null)} currentUser={currentUser} />;
  }

  // ═══ 0. QUYẾT TOÁN & ĐÓNG SỰ KIỆN (QL-11 / READ-ONLY IMMUTABLE LOCK) ═══
  if (view === 'event-closure') {
    return <EventClosureManagementView events={events} onRefresh={loadEvents} currentUser={currentUser} formatMoney={formatMoney} />;
  }

  // ═══ 1. PHÊ DUYỆT KẾ HOẠCH SỰ KIỆN ═══
  if (view === 'approvals') {
    return (
      <div className="curtain-reveal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle color="var(--spotlight)" size={28} /> Phê Duyệt Kế Hoạch Sự Kiện (Event Approval)
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
              Thẩm định kế hoạch tổ chức, địa điểm và tính khả thi (Feasibility) trước khi cấp phép mở bán hoặc triển khai.
            </p>
          </div>
          <button className="btn outline" onClick={loadEvents}><RefreshCw size={16} /> Làm mới</button>
        </div>

        <div className="placard">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                <th style={{ padding: '12px 16px' }}>Sự Kiện</th>
                <th style={{ padding: '12px 16px' }}>Thời Gian</th>
                <th style={{ padding: '12px 16px' }}>Địa Điểm</th>
                <th style={{ padding: '12px 16px' }}>Trạng Thái</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao Tác Phê Duyệt</th>
              </tr>
            </thead>
            <tbody>
              {events.map(e => (
                <tr key={e.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-headline)' }}>{e.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Loại hình: {e.eventType}</div>
                  </td>
                  <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>{e.date || '—'}</td>
                  <td style={{ padding: '14px 16px' }}>{e.location || '—'}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <span className={`badge ${
                      e.status === 'Approved' ? 'success' : 
                      e.status === 'Locked' ? 'info' : 
                      e.status === 'Rejected' ? 'error' : 
                      e.status === 'RevisionRequested' ? 'warning' : 'warning'
                    }`}>
                      {e.status === 'Approved' ? '✅ Đã Duyệt' : 
                       e.status === 'Locked' ? '🔒 Đã Chốt' : 
                       e.status === 'Rejected' ? '❌ Đã Từ Chối' : 
                       e.status === 'RevisionRequested' ? '⚠️ Cần Chỉnh Sửa' : '⏳ Chờ Quản Lý Duyệt'}
                    </span>
                    {e.reviewNote && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        💬 {e.reviewNote}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <button 
                        className="btn outline" 
                        style={{ padding: '6px 10px', fontSize: '0.8rem', color: 'var(--daylight)', bordercolor: 'var(--daylight)' }}
                        onClick={() => setSelectedFeasibilityEvent(e)}
                      >
                        🎯 Khả Thi (AI)
                      </button>
                      <button 
                        className="btn outline" 
                        style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}
                        onClick={() => setDossierEvent(e)}
                      >
                        <FileText size={14} /> Xem Hồ Sơ Chi Tiết
                      </button>
                      {e.status !== 'Approved' && e.status !== 'Locked' && (
                        <>
                          <button 
                            className="btn" 
                            style={{ padding: '6px 12px', fontSize: '0.8rem', background: 'var(--limelight)', color: '#000', fontWeight: 800 }}
                            onClick={() => handleApproveEvent(e)}
                          >
                            ✅ Duyệt
                          </button>
                          <button 
                            className="btn outline" 
                            style={{ padding: '6px 10px', fontSize: '0.8rem', borderColor: '#F59E0B', color: '#F59E0B' }}
                            onClick={() => handleRequestRevisionEvent(e)}
                            title="Yêu cầu nhân viên tổ chức chỉnh sửa kèm lý do"
                          >
                            📝 Sửa
                          </button>
                          <button 
                            className="btn outline" 
                            style={{ padding: '6px 10px', fontSize: '0.8rem', borderColor: '#EF4444', color: '#EF4444' }}
                            onClick={() => handleRejectEvent(e)}
                            title="Từ chối kế hoạch kèm lý do"
                          >
                            ❌ Từ Chối
                          </button>
                        </>
                      )}
                      {(e.status === 'Approved' || e.status === 'Locked') && (
                        <span style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 700, padding: '6px 8px' }}>
                          ✓ Đã xong
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedFeasibilityEvent && (
          <EventFeasibilityModal 
            event={selectedFeasibilityEvent} 
            onClose={() => setSelectedFeasibilityEvent(null)}
            onApproved={() => { setSelectedFeasibilityEvent(null); loadEvents(); }}
          />
        )}

        {dossierEvent && (
          <EventPlanDossierModal
            eventId={dossierEvent.id}
            initialEvent={dossierEvent}
            onClose={() => setDossierEvent(null)}
            onApproved={() => { setDossierEvent(null); loadEvents(); }}
            onRejected={() => { setDossierEvent(null); loadEvents(); }}
            onRevisionRequested={() => { setDossierEvent(null); loadEvents(); }}
          />
        )}
      </div>
    );
  }

  // ═══ 2. DUYỆT BÁO GIÁ & BIÊN LỢI NHUẬN (QUOTATION & MARGIN) ═══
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

        <div className="placard">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                <th style={{ padding: '12px 16px' }}>Khách Hàng B2B</th>
                <th style={{ padding: '12px 16px' }}>Dự Án Sự Kiện</th>
                <th style={{ padding: '12px 16px' }}>Giá Trị Báo Giá</th>
                <th style={{ padding: '12px 16px' }}>Biên Lợi Nhuận</th>
                <th style={{ padding: '12px 16px' }}>Chiết Khấu</th>
                <th style={{ padding: '12px 16px' }}>Trạng Thái</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Quyết Định Phê Duyệt</th>
              </tr>
            </thead>
            <tbody>
              {quotations.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>💼</div>
                    <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: 2 }}>
                      Chưa có báo giá B2B nào cần duyệt margin
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Khi bộ phận Sales gửi báo giá hoặc đề xuất chiết khấu, các mục sẽ hiển thị tại đây.
                    </span>
                  </td>
                </tr>
              ) : (
                quotations.map(q => (
                <tr key={q.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '14px 16px', fontWeight: 700 }}>{q.clientName}</td>
                  <td style={{ padding: '14px 16px', color: 'var(--spotlight)' }}>{q.eventTitle}</td>
                  <td style={{ padding: '14px 16px', fontWeight: 800 }} className="mono-amount">{formatMoney(q.totalAmount)}</td>
                  <td style={{ padding: '14px 16px', fontWeight: 700, color: q.margin >= 25 ? '#10B981' : '#EF4444' }}>{q.margin}%</td>
                  <td style={{ padding: '14px 16px' }}>{q.discount}%</td>
                  <td style={{ padding: '14px 16px' }}>
                    <span className={`badge ${q.status === 'Approved' ? 'success' : q.status === 'Escalated' ? 'warning' : 'blue'}`}>
                      {q.status === 'Approved' ? '✅ Đã Duyệt' : q.status === 'Escalated' ? '🚀 Đã Leo Thang Executive' : '⏳ Chờ Quản Lý Duyệt'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      {q.status === 'Pending' && (
                        <>
                          <button 
                            className="btn" 
                            style={{ padding: '6px 12px', fontSize: '0.78rem', background: '#10B981', color: '#000', fontWeight: 800 }}
                            onClick={() => handleApproveQuotation(q)}
                          >
                            ✅ Duyệt Báo Giá
                          </button>
                          <button 
                            className="btn outline" 
                            style={{ padding: '6px 12px', fontSize: '0.78rem', color: '#F59E0B', borderColor: '#F59E0B' }}
                            onClick={() => handleEscalateToExecutive(q)}
                            title="Leo thang lên Tổng Giám Đốc"
                          >
                            <ArrowUpRight size={14} /> Leo Thang
                          </button>
                        </>
                      )}
                    </div>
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

  // ═══ 3. DUYỆT YÊU CẦU / PROPOSAL B2B ═══
  if (view === 'event-proposals') {
    return (
      <div className="curtain-reveal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
              <ClipboardList color="var(--spotlight)" size={28} /> Phê Duyệt Yêu Cầu Tổ Chức Sự Kiện B2B (Proposals)
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
              Duyệt các yêu cầu đề xuất tổ chức sự kiện từ khách hàng doanh nghiệp (ngân sách &lt; 100M VNĐ).
            </p>
          </div>
        </div>

        <div className="placard">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                <th style={{ padding: '12px 16px' }}>Khách Hàng</th>
                <th style={{ padding: '12px 16px' }}>Tên Dự Án</th>
                <th style={{ padding: '12px 16px' }}>Thời Gian</th>
                <th style={{ padding: '12px 16px' }}>Ngân Sách</th>
                <th style={{ padding: '12px 16px' }}>Trạng Thái</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao Tác Duyệt</th>
              </tr>
            </thead>
            <tbody>
              {proposals.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>📋</div>
                    <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: 2 }}>
                      Chưa có yêu cầu sự kiện B2B nào cần duyệt
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Khi khách hàng doanh nghiệp gửi yêu cầu đề xuất tổ chức, danh sách sẽ hiển thị tại đây.
                    </span>
                  </td>
                </tr>
              ) : (
                proposals.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '14px 16px', fontWeight: 600 }}>{p.memberName || 'Khách B2B'}</td>
                    <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--spotlight)' }}>{p.title}</td>
                    <td style={{ padding: '14px 16px' }}>{p.expectedDate || '—'}</td>
                    <td style={{ padding: '14px 16px', fontWeight: 800 }} className="mono-amount">{formatMoney(p.budget)}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className={`badge ${p.status === 'Approved' ? 'success' : p.status === 'Rejected' ? 'error' : 'warning'}`}>
                        {p.status === 'Approved' ? '✅ Đã Duyệt' : p.status === 'Rejected' ? '❌ Từ Chối' : '⏳ Chờ Quản Lý'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      {p.status === 'Pending' ? (
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button className="btn" style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#10B981', color: '#000', fontWeight: 800 }} onClick={() => handleApproveProposal(p)}>
                            ✅ Duyệt
                          </button>
                          <button className="btn outline" style={{ padding: '5px 12px', fontSize: '0.78rem', color: '#EF4444', borderColor: '#EF4444' }} onClick={() => handleRejectProposal(p)}>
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

  // ═══ 4. PHÊ DUYỆT RFQ & ĐƠN HÀNG NGOẠI LỆ ═══
  if (view === 'rfq-approvals') {
    return <AdminRFQApprovals />;
  }

  // ═══ 5. TRA CỨU TÀI NGUYÊN (READ-ONLY — KHÔNG CRUD) ═══
  if (view === 'locations' || view === 'services' || view === 'devices') {
    return (
      <div className="curtain-reveal">
        <div style={{ marginBottom: 20 }}>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            {view === 'locations' && <MapPin color="var(--spotlight)" size={28} />}
            {view === 'services' && <Server color="var(--spotlight)" size={28} />}
            {view === 'devices' && <Monitor color="var(--spotlight)" size={28} />}
            Tra Cứu {view === 'locations' ? 'Địa Điểm' : view === 'services' ? 'Dịch Vụ' : 'Thiết Bị'} (Chế Độ Xem Quản Lý)
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            🔒 Dữ liệu do Quản Trị Nghiệp Vụ (Business Admin) thiết lập. Quản Lý phòng ban tra cứu thông số phục vụ công tác phê duyệt (Read-only, không sửa dữ liệu).
          </p>
        </div>

        <div className="placard">
          {view === 'locations' && (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                  <th style={{ padding: 12 }}>Tên Địa Điểm</th>
                  <th style={{ padding: 12 }}>Địa Chỉ</th>
                  <th style={{ padding: 12 }}>Sức Chứa Tối Đa</th>
                </tr>
              </thead>
              <tbody>
                {locations.map(l => (
                  <tr key={l.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 12, fontWeight: 700 }}>{l.name}</td>
                    <td style={{ padding: 12 }}>{l.address}</td>
                    <td style={{ padding: 12, fontWeight: 700, color: 'var(--spotlight)' }}>{l.capacity} khách</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {view === 'services' && (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                  <th style={{ padding: 12 }}>Tên Dịch Vụ</th>
                  <th style={{ padding: 12 }}>Mô Tả Tiêu Chuẩn</th>
                  <th style={{ padding: 12, textAlign: 'right' }}>Đơn Giá Tham Khảo</th>
                </tr>
              </thead>
              <tbody>
                {services.map(s => (
                  <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 12, fontWeight: 700 }}>{s.name}</td>
                    <td style={{ padding: 12 }}>{s.description}</td>
                    <td style={{ padding: 12, textAlign: 'right', fontWeight: 800 }} className="mono-amount">{formatMoney(s.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {view === 'devices' && (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                  <th style={{ padding: 12 }}>Tên Thiết Bị</th>
                  <th style={{ padding: 12 }}>Số Lượng Sẵn Sàng</th>
                  <th style={{ padding: 12, textAlign: 'right' }}>Giá Thuê Định Mức</th>
                </tr>
              </thead>
              <tbody>
                {devices.map(d => (
                  <tr key={d.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 12, fontWeight: 700 }}>{d.name}</td>
                    <td style={{ padding: 12, fontWeight: 700, color: '#10B981' }}>{d.quantity} chiếc</td>
                    <td style={{ padding: 12, textAlign: 'right', fontWeight: 800 }} className="mono-amount">{formatMoney(d.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // ═══ 6. DASHBOARD & GIÁM SÁT HIỆU SUẤT PHÒNG BAN ═══
  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <BarChart3 color="var(--spotlight)" size={28} /> Department Manager Dashboard — Quản Lý Phòng Ban
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Trung tâm điều hành và phê duyệt: Phê duyệt kế hoạch sự kiện, báo giá/margin kinh doanh, kiểm soát RFQ mua sắm & KPI nhân viên.
          </p>
        </div>
        <span className="actor-badge" style={{ borderColor: '#10B981', color: '#10B981' }}>
          DEPARTMENT MANAGER
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
        <div className="placard">
          <div className="placard-phase-bar" style={{ background: 'var(--spotlight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Sự Kiện Chờ Quản Lý Duyệt</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>
            {events.filter(e => e.status !== 'Approved').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cần thẩm định kế hoạch</div>
        </div>

        <div className="placard">
          <div className="placard-phase-bar" style={{ background: '#10B981' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Báo Giá B2B Chờ Duyệt Margin</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {quotations.filter(q => q.status === 'Pending').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Hạn mức &lt; 100M VNĐ</div>
        </div>

        <div className="placard">
          <div className="placard-phase-bar" style={{ background: '#F59E0B' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Hợp Đồng Cần Leo Thang</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#F59E0B', margin: '4px 0' }}>
            {quotations.filter(q => q.status === 'Escalated').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Chuyển tiếp lên Executive</div>
        </div>

        <div className="placard">
          <div className="placard-phase-bar" style={{ background: '#9333EA' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Hiệu Suất Nhân Sự TB</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>8.8/10</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Đạt chỉ tiêu KPI tháng</div>
        </div>
      </div>

      <div className="placard">
        <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem' }}>⚡ Hành Động Nhanh Cần Xử Lý</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 8, borderLeft: '4px solid var(--spotlight)' }}>
            <div style={{ fontWeight: 700 }}>Phê Duyệt Kế Hoạch Sự Kiện</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 10px' }}>
              Kiểm tra tính khả thi và sơ đồ tổ chức do Event Staff chuẩn bị.
            </div>
            <button className="btn outline" style={{ padding: '5px 12px', fontSize: '0.8rem' }} onClick={() => window.location.hash = '#approvals'}>
              Vào Thẩm Định ➔
            </button>
          </div>

          <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 8, borderLeft: '4px solid #10B981' }}>
            <div style={{ fontWeight: 700 }}>Kiểm Soát Báo Giá B2B</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 10px' }}>
              Duyệt tỷ lệ chiết khấu và biên lợi nhuận của Sales.
            </div>
            <button className="btn outline" style={{ padding: '5px 12px', fontSize: '0.8rem' }} onClick={() => window.location.hash = '#quotations-margin'}>
              Vào Duyệt Giá ➔
            </button>
          </div>

          <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 8, borderLeft: '4px solid #F59E0B' }}>
            <div style={{ fontWeight: 700 }}>Duyệt Đơn Hàng Mua Sắm NCC</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 10px' }}>
              Thẩm định đơn hàng từ bảng so sánh báo giá RFQ vượt ngân sách.
            </div>
            <button className="btn outline" style={{ padding: '5px 12px', fontSize: '0.8rem' }} onClick={() => window.location.hash = '#rfq-approvals'}>
              Vào Duyệt RFQ ➔
            </button>
          </div>

          <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 8, borderLeft: '4px solid #EF4444' }}>
            <div style={{ fontWeight: 700, color: '#EF4444', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Lock size={16} /> Quyết Toán &amp; Đóng Sự Kiện (QL-11)
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 10px' }}>
              Phê duyệt chốt sổ P&amp;L và khóa vĩnh viễn sự kiện sang chế độ Read-only.
            </div>
            <button className="btn outline" style={{ padding: '5px 12px', fontSize: '0.8rem', color: '#EF4444', borderColor: '#EF4444' }} onClick={() => window.location.hash = '#event-closure'}>
              Vào Đóng Sự Kiện ➔
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 0. VIEW QUẢN LÝ PHÊ DUYỆT QUYẾT TOÁN & ĐÓNG SỰ KIỆN (QL-11 / READ-ONLY IMMUTABLE LOCK)
// ══════════════════════════════════════════════════════════════════════════════
export function EventClosureManagementView({ events = [], onRefresh, currentUser, formatMoney }) {
  const fmtMoney = typeof formatMoney === 'function' ? formatMoney : (v => v != null ? Number(v).toLocaleString('vi-VN') + ' ₫' : '0 ₫');
  
  const formatDateSafe = (d) => {
    if (!d) return '—';
    try {
      const dt = new Date(d);
      return isNaN(dt.getTime()) ? String(d) : dt.toLocaleDateString('vi-VN');
    } catch (_) {
      return String(d);
    }
  };

  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '');
  const [settlementData, setSettlementData] = useState(null);
  const [loadingSettlement, setLoadingSettlement] = useState(false);
  const [closingEvent, setClosingEvent] = useState(null);
  const [closeReason, setCloseReason] = useState('Quản lý thẩm định và phê duyệt toàn bộ báo cáo quyết toán tài chính P&L và biên bản bàn giao, chính thức đóng sự kiện và chuyển sang chế độ Chỉ xem (Read-only).');
  const [filterType, setFilterType] = useState('ALL'); // 'ACTION_NEEDED' | 'CLOSED' | 'ALL'
  const [closureReadiness, setClosureReadiness] = useState(null);
  const [loadingReadiness, setLoadingReadiness] = useState(false);

  const actionEvents = events.filter(e => ['SETTLEMENT', 'COMPLETED'].includes(e.lifecycleStatus) || (['SETTLEMENT', 'COMPLETED'].includes(e.status) && !e.isClosedReadOnly));
  const closedEvents = events.filter(e => e.isClosedReadOnly || e.status === 'CLOSED' || e.lifecycleStatus === 'CLOSED');
  
  const displayEvents = filterType === 'ACTION_NEEDED' ? actionEvents : (filterType === 'CLOSED' ? closedEvents : events);
  const currentEvent = events.find(e => String(e.id) === String(selectedEventId)) || displayEvents[0] || events[0];

  useEffect(() => {
    if (currentEvent?.id) {
      loadSettlement(currentEvent.id);
      loadReadiness(currentEvent.id);
    }
  }, [currentEvent?.id]);

  const loadReadiness = async (eventId) => {
    setLoadingReadiness(true);
    try {
      const res = await fetchGraphQL(`
        query CheckReadiness($eventId: ID!) {
          getEventClosureReadiness(eventId: $eventId) {
            canClose
            errorSummary
            conditions {
              code
              title
              passed
              summary
              unpaidAmount
              unsettledCount
            }
          }
        }
      `, { eventId });
      if (res?.getEventClosureReadiness) {
        setClosureReadiness(res.getEventClosureReadiness);
      }
    } catch (_) {
      setClosureReadiness(null);
    }
    setLoadingReadiness(false);
  };

  const loadSettlement = async (eventId) => {
    setLoadingSettlement(true);
    try {
      const res = await fetchGraphQL(`
        query GetSettlement($eventId: ID!) {
          getEventSettlement(eventId: $eventId) {
            id
            salesModel
            grossTicketRevenue
            refundDeductions
            luminaRevenue
            contractRevenue
            totalVendorPayments
            totalStaffCosts
            otherExpenses
            totalActualCost
            platformCommission
            commissionRate
            netPayableToPartner
            taxAmount
            grossProfit
            netProfit
            grossMargin
            status
            notes
          }
        }
      `, { eventId });
      if (res?.getEventSettlement) {
        setSettlementData(res.getEventSettlement);
      } else {
        setSettlementData(null);
      }
    } catch (e) {
      console.error(e);
      setSettlementData(null);
    }
    setLoadingSettlement(false);
  };

  const handleConfirmClose = async () => {
    if (!closingEvent) return;
    try {
      const res = await fetchGraphQL(`
        mutation CloseEvent($eventId: ID!, $reason: String!) {
          closeEvent(eventId: $eventId, reason: $reason) {
            id
            title
            status
            isClosedReadOnly
            closedAt
          }
        }
      `, {
        eventId: closingEvent.id,
        reason: closeReason.trim()
      });

      if (res?.closeEvent) {
        alert(`🔒 THÀNH CÔNG!\n\nQuản lý đã chính thức ĐÓNG SỰ KIỆN: "${closingEvent.title}".\n• Trạng thái: CLOSED\n• Chế độ: Chỉ xem (Read-only) vĩnh viễn.\n• Từ thời điểm này không ai có quyền sửa số liệu của sự kiện này nữa.`);
        setClosingEvent(null);
        onRefresh();
      }
    } catch (err) {
      alert('❌ Lỗi khi đóng sự kiện: ' + err.message);
    }
  };

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Lock color="#EF4444" size={28} /> Quyết Toán &amp; Đóng Sự Kiện (QL-11 • Điểm Kết Thúc Duy Nhất)
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Thẩm định bảng quyết toán tài chính P&amp;L từ Kế toán, biên bản bàn giao mặt bằng và ra quyết định Đóng sự kiện vĩnh viễn (Read-only).
          </p>
        </div>
        <button className="btn outline" onClick={onRefresh}><RefreshCw size={16} /> Làm mới dữ liệu</button>
      </div>

      {/* Banner quy tắc bất biến */}
      <div style={{ padding: '14px 18px', borderRadius: 12, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.35)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
        <ShieldAlert size={24} color="#EF4444" style={{ flexShrink: 0 }} />
        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          <strong style={{ color: '#EF4444' }}>Quy tắc Điểm kết thúc duy nhất (QL-11):</strong> Sự kiện chỉ kết thúc khi Quản lý thẩm định xong bảng quyết toán P&amp;L và bấm <strong>"Đóng sự kiện"</strong>. Khi đã đóng, toàn bộ cơ sở dữ liệu chuyển sang chế độ <strong>Read-Only</strong>, không ai có thể can thiệp hay sửa đổi số liệu nữa.
        </div>
      </div>

      {/* Tabs lọc sự kiện */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10 }}>
        <button 
          className={`btn ${filterType === 'ACTION_NEEDED' ? '' : 'outline'}`} 
          style={{ padding: '7px 16px', fontSize: '0.85rem' }} 
          onClick={() => setFilterType('ACTION_NEEDED')}
        >
          ⏳ Chờ Đóng Sự Kiện ({actionEvents.length})
        </button>
        <button 
          className={`btn ${filterType === 'CLOSED' ? '' : 'outline'}`} 
          style={{ padding: '7px 16px', fontSize: '0.85rem' }} 
          onClick={() => setFilterType('CLOSED')}
        >
          🔒 Đã Đóng Vĩnh Viễn ({closedEvents.length})
        </button>
        <button 
          className={`btn ${filterType === 'ALL' ? '' : 'outline'}`} 
          style={{ padding: '7px 16px', fontSize: '0.85rem' }} 
          onClick={() => setFilterType('ALL')}
        >
          Tất Cả Sự Kiện ({events.length})
        </button>
      </div>

      {/* Bảng danh sách sự kiện */}
      <div className="placard" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
              <th style={{ padding: '14px 18px' }}>Tên Sự Kiện</th>
              <th style={{ padding: '14px 18px' }}>Ngày Diễn &amp; Địa Điểm</th>
              <th style={{ padding: '14px 18px' }}>Trạng Thái Vận Hành</th>
              <th style={{ padding: '14px 18px' }}>Quyết Toán P&amp;L</th>
              <th style={{ padding: '14px 18px', textAlign: 'right' }}>Thao Tác Quản Lý (QL-11)</th>
            </tr>
          </thead>
          <tbody>
            {displayEvents.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
                  Không có sự kiện nào thuộc danh mục này.
                </td>
              </tr>
            ) : (
              displayEvents.map(e => {
                const isClosed = e.isClosedReadOnly || e.status === 'CLOSED' || e.lifecycleStatus === 'CLOSED';
                const isReadyToClose = ['SETTLEMENT', 'COMPLETED'].includes(e.lifecycleStatus) || ['SETTLEMENT', 'COMPLETED'].includes(e.status);

                return (
                  <tr key={e.id} style={{ borderBottom: '1px solid var(--border-subtle)', background: isClosed ? 'rgba(0,0,0,0.02)' : 'transparent' }}>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.92rem' }}>{e.title}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>Mã ID: {e.id}</div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <div>📅 {e.date || '—'}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--spotlight)', marginTop: 2 }}>📍 {e.location || '—'}</div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      {isClosed ? (
                        <span className="badge" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', fontWeight: 800, padding: '5px 12px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Lock size={13} /> ĐÃ ĐÓNG (READ-ONLY)
                        </span>
                      ) : e.lifecycleStatus === 'SETTLEMENT' || e.status === 'SETTLEMENT' ? (
                        <span className="badge" style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B', fontWeight: 800, padding: '5px 12px', borderRadius: 6 }}>
                          💰 Đang Quyết Toán P&amp;L
                        </span>
                      ) : (
                        <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', fontWeight: 700, padding: '5px 12px', borderRadius: 6 }}>
                          {e.status}
                        </span>
                      )}
                      {e.closedAt && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          Đóng lúc: {formatDateSafe(e.closedAt)}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <button
                        type="button"
                        className="btn outline"
                        style={{ padding: '4px 10px', fontSize: '0.78rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                        onClick={() => { setSelectedEventId(e.id); loadSettlement(e.id); }}
                      >
                        <BarChart3 size={13} /> Xem Bảng P&amp;L
                      </button>
                    </td>

                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      {isClosed ? (
                        <div style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <ShieldCheck size={16} /> Dữ liệu đã khóa an toàn
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn"
                          style={{
                            padding: '8px 16px',
                            fontSize: '0.82rem',
                            fontWeight: 800,
                            background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                            color: '#FFFFFF',
                            borderRadius: 8,
                            boxShadow: '0 4px 14px rgba(239, 68, 68, 0.25)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6
                          }}
                          onClick={() => { setClosingEvent(e); setSelectedEventId(e.id); loadSettlement(e.id); }}
                        >
                          <Lock size={15} /> Phê Duyệt &amp; Đóng Sự Kiện (QL-11)
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── BẢNG CHI TIẾT QUYẾT TOÁN TÀI CHÍNH CỦA SỰ KIỆN ĐANG CHỌN ── */}
      {currentEvent && (
        <div className="placard" style={{ padding: 24, borderTop: '4px solid var(--spotlight)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 10 }}>
                📊 Báo Cáo Quyết Toán Tài Chính P&amp;L: {currentEvent.title}
              </h3>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                Địa điểm: {currentEvent.location} • Ngày: {currentEvent.date} • Trạng thái: <strong>{currentEvent.status}</strong>
              </div>
            </div>

            {currentEvent.isClosedReadOnly || currentEvent.status === 'CLOSED' ? (
              <span className="badge" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', fontWeight: 800, padding: '6px 14px', borderRadius: 8 }}>
                🔒 ĐÃ ĐÓNG SỰ KIỆN (READ-ONLY)
              </span>
            ) : (
              <button
                type="button"
                className="btn"
                style={{ padding: '8px 18px', background: '#EF4444', color: '#fff', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => setClosingEvent(currentEvent)}
              >
                <Lock size={16} /> Đóng Sự Kiện Này (QL-11)
              </button>
            )}
          </div>

          {loadingSettlement ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải báo cáo quyết toán...</div>
          ) : settlementData ? (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
                <div style={{ background: 'var(--raised)', padding: 14, borderRadius: 10 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Doanh Thu Bán Vé Thực Tế</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>
                    {fmtMoney(settlementData.grossTicketRevenue)}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Ghi nhận từ Sổ cái vé</div>
                </div>

                <div style={{ background: 'var(--raised)', padding: 14, borderRadius: 10 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Hoa Hồng Lumina ({settlementData.commissionRate || 10}%)</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--daylight)', margin: '4px 0' }}>
                    {fmtMoney(settlementData.platformCommission || settlementData.luminaRevenue)}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Mô hình {settlementData.salesModel || 'B'}</div>
                </div>

                <div style={{ background: 'var(--raised)', padding: 14, borderRadius: 10 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Chi Phí Nhân Sự Quét Mặt AI</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#F59E0B', margin: '4px 0' }}>
                    {fmtMoney(settlementData.totalStaffCosts)}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Tính theo giờ công thực tế</div>
                </div>

                <div style={{ background: 'var(--raised)', padding: 14, borderRadius: 10 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Chi Phí Nhà Cung Cấp Thiết Bị</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#EF4444', margin: '4px 0' }}>
                    {fmtMoney(settlementData.totalVendorPayments)}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Theo hóa đơn nghiệm thu</div>
                </div>

                <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid #10B981', padding: 14, borderRadius: 10 }}>
                  <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700 }}>LỢI NHUẬN RÒNG SỰ KIỆN</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#10B981', margin: '4px 0' }}>
                    {fmtMoney(settlementData.netProfit)}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#10B981' }}>Biên lợi nhuận: {settlementData.grossMargin || 100}%</div>
                </div>
              </div>

              {settlementData.notes && (
                <div style={{ padding: '10px 14px', background: 'var(--raised)', borderRadius: 8, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  📝 <strong>Ghi chú kế toán:</strong> {settlementData.notes}
                </div>
              )}

              {/* BƯỚC 15: QUẢN LÝ PHÊ DUYỆT BÁO CÁO QUYẾT TOÁN P&L */}
              <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 14, background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.9rem' }}>
                    Trạng Thái Phê Duyệt Quyết Toán (Bước 15):
                  </div>
                  <div style={{ fontSize: '0.8rem', color: settlementData.status === 'APPROVED' ? '#10B981' : '#F59E0B', fontWeight: 700, marginTop: 2 }}>
                    {settlementData.status === 'APPROVED' 
                      ? `✓ Quản lý đã phê duyệt quyết toán (Ngày ${new Date(settlementData.approvedAt || Date.now()).toLocaleDateString('vi-VN')})` 
                      : '⏳ Đang chờ Quản lý phê duyệt báo cáo tài chính P&L'}
                  </div>
                </div>

                {settlementData.status !== 'APPROVED' && !currentEvent.isClosedReadOnly && (
                  <button
                    type="button"
                    className="btn"
                    style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#FFFFFF', fontWeight: 800, fontSize: '0.82rem', padding: '8px 18px', display: 'flex', alignItems: 'center', gap: 6 }}
                    onClick={async () => {
                      const reason = window.prompt('Nhập ý kiến phê duyệt quyết toán tài chính P&L (bắt buộc):', 'Quản lý thẩm định và đồng ý thông qua báo cáo quyết toán P&L');
                      if (reason === null) return;
                      if (!reason.trim()) return alert('Bắt buộc phải nhập ý kiến khi duyệt quyết toán!');
                      try {
                        await fetchGraphQL(`mutation M($eventId: ID!, $reason: String) {
                          managerApproveSettlement(eventId: $eventId, reason: $reason) { id status }
                        }`, { eventId: currentEvent.id, reason: reason.trim() });
                        alert('✅ Đã phê duyệt báo cáo quyết toán tài chính P&L thành công (Bước 15)! Bây giờ có thể tiến hành đóng sự kiện.');
                        loadSettlement(currentEvent.id);
                        onRefresh();
                      } catch (err) {
                        alert('❌ Lỗi phê duyệt quyết toán: ' + err.message);
                      }
                    }}
                  >
                    <CheckCircle2 size={16} /> Phê Duyệt Quyết Toán P&amp;L (Bước 15)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--raised)', borderRadius: 8 }}>
              Kế toán chưa chốt bảng quyết toán P&amp;L cho sự kiện này.
            </div>
          )}
        </div>
      )}

      {/* ── MODAL XÁC NHẬN ĐÓNG SỰ KIỆN VĨNH VIỄN ── */}
      {closingEvent && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
        }}>
          <div className="placard" style={{ width: '90%', maxWidth: 540, padding: 24, borderRadius: 16, border: '2px solid #EF4444' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#EF4444', marginBottom: 14 }}>
              <ShieldAlert size={28} />
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900 }}>
                Xác Nhận Đóng Sự Kiện (QL-11)
              </h3>
            </div>

            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 16px' }}>
              Bạn đang thực hiện thao tác đóng sự kiện: <strong>"{closingEvent.title}"</strong>.
              <br />
              <strong style={{ color: '#EF4444' }}>Cảnh báo:</strong> Sau khi đóng, toàn bộ số liệu doanh thu, ca làm, chi phí và báo cáo sẽ được chuyển sang chế độ <strong>Chỉ xem (Read-only)</strong> vĩnh viễn. Không ai có quyền chỉnh sửa số liệu nữa.
            </p>

            {/* S3: Bảng đối soát 4 điều kiện nghiệp vụ độc lập bắt buộc để Đóng sự kiện */}
            <div style={{ marginBottom: 18, background: 'rgba(255,255,255,0.03)', padding: 14, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-headline)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={16} color={closureReadiness?.canClose ? '#10B981' : '#F59E0B'} />
                Kiểm Tra 4 Điều Kiện Nghiệp Vụ Bắt Buộc (S3 - Bước 23):
              </div>

              {loadingReadiness ? (
                <div style={{ fontSize: '0.8rem', color: '#888' }}>Đang đối soát 4 điều kiện...</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(closureReadiness?.conditions || [
                    { code: '1', title: '1. Tiền công nhân sự hiện trường', passed: false, summary: 'Đang rà soát ca công...' },
                    { code: '2', title: '2. Thanh toán nhà cung cấp', passed: false, summary: 'Đang rà soát đơn NCC...' },
                    { code: '3', title: '3. Sổ cái bán vé đối soát', passed: false, summary: 'Đang so khớp sổ cái vé...' },
                    { code: '4', title: '4. Công nợ đối tác B2B', passed: false, summary: 'Đang đối soát công nợ...' }
                  ]).map(c => (
                    <div 
                      key={c.code} 
                      style={{ 
                        padding: '8px 12px', 
                        borderRadius: 6, 
                        background: c.passed ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.12)',
                        border: `1px solid ${c.passed ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.4)'}`,
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        fontSize: '0.8rem'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: c.passed ? '#10B981' : '#FCA5A5' }}>
                          {c.passed ? '✓' : '✗'} {c.title}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                          {c.summary}
                        </div>
                      </div>
                      <span className={`badge ${c.passed ? 'success' : 'danger'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                        {c.passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {closureReadiness && !closureReadiness.canClose && (
                <div style={{ marginTop: 10, padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', borderRadius: 6, border: '1px solid #ef4444', fontSize: '0.78rem', color: '#fca5a5' }}>
                  ⚠️ <strong>Cổng chặn:</strong> Sự kiện chưa thỏa mãn đủ 4 điều kiện tài chính và công nợ độc lập. Nút đóng sự kiện bị khóa theo đúng quy chế an toàn!
                </div>
              )}
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-headline)', marginBottom: 6 }}>
                Lý do đóng sự kiện (Bắt buộc theo quy tắc AuditLog):
              </label>
              <textarea
                className="form-control"
                rows={3}
                value={closeReason}
                onChange={e => setCloseReason(e.target.value)}
                style={{ width: '100%', fontSize: '0.85rem' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button 
                type="button" 
                className="btn outline"
                onClick={() => setClosingEvent(null)}
              >
                Hủy Bỏ
              </button>
              <button 
                type="button" 
                className="btn"
                style={{ 
                  background: closureReadiness && !closureReadiness.canClose ? '#6b7280' : '#EF4444', 
                  color: '#fff', 
                  fontWeight: 800, 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: 6,
                  cursor: closureReadiness && !closureReadiness.canClose ? 'not-allowed' : 'pointer'
                }}
                disabled={Boolean(closureReadiness && !closureReadiness.canClose)}
                onClick={handleConfirmClose}
              >
                <Lock size={15} /> {closureReadiness && !closureReadiness.canClose ? 'Chưa Đủ 4 Điều Kiện (Bị Khóa)' : 'Xác Nhận Đóng Sự Kiện Vĩnh Viễn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
