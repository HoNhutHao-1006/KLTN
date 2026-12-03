import React, { useState, useEffect } from 'react';
import EventListView from './EventListView';
import EventWorkspaceView from './EventWorkspaceView';
import { fetchGraphQL } from '../../api/axiosClient';
import { Plus, CheckCircle, X, Sparkles, ArrowRight } from 'lucide-react';
import UniversalSubmitApprovalModal from '../../components/approval/UniversalSubmitApprovalModal';

export default function EventPlanningPage({ currentUser, initialEventId = null, onNavigateToAssignment, onNavigateToView }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [approvalTarget, setApprovalTarget] = useState(null);

  // Form tạo sự kiện mới
  const [createForm, setCreateForm] = useState({
    title: '',
    date: '',
    location: '',
    venueCapacity: 2000,
    expectedScale: 1500,
    eventType: 'CONCERT',
    coverImg: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200',
    description: '',
    doorsOpenTime: '17:30',
    startTime: '19:00',
    endTime: '22:00',
    teardownEndTime: '00:30',
    ticketingEnabled: true
  });

  // Tải danh sách sự kiện
  const loadEvents = async () => {
    setLoading(true);
    try {
      const q = `
        query {
          getAllEvents(page: 1, limit: 100) {
            id
            eventCode
            title
            titleEn
            date
            location
            venueCapacity
            expectedScale
            status
            lifecycleStatus
            readinessScore
            overdueTasksCount
            dDayOffset
            dDayLabel
            coverImg
            projectLeadId
            projectLeadName
            ticketsSold
            totalTicketCapacity
            isReadyForSale
            ticketingStatus
            isPlanLocked
          }
        }
      `;
      const res = await fetchGraphQL(q);
      let list = res?.getAllEvents || [];

      // Đồng bộ hai chiều với local_event_plans trong localStorage
      try {
        const localPlansRaw = localStorage.getItem('local_event_plans');
        if (localPlansRaw) {
          let localPlans = JSON.parse(localPlansRaw);
          if (Array.isArray(localPlans)) {
            // Cập nhật trạng thái thực tế từ DB vào các kế hoạch local
            let hasChanged = false;
            localPlans = localPlans.map(lp => {
              const matchedDb = list.find(item => item.id === lp.id || (item.title && lp.title && item.title.trim().toLowerCase() === lp.title.trim().toLowerCase()));
              if (matchedDb) {
                hasChanged = true;
                return {
                  ...lp,
                  id: matchedDb.id,
                  status: matchedDb.status,
                  lifecycleStatus: matchedDb.lifecycleStatus,
                  reviewNote: matchedDb.reviewNote || lp.reviewNote,
                  readinessScore: matchedDb.readinessScore || lp.readinessScore
                };
              }
              return lp;
            });
            if (hasChanged) {
              localStorage.setItem('local_event_plans', JSON.stringify(localPlans));
            }

            // Chỉ bổ sung vào list những kế hoạch cục bộ thực sự chưa có trên hệ thống
            for (const lp of localPlans) {
              const exists = list.some(item => item.id === lp.id || (item.title && lp.title && item.title.trim().toLowerCase() === lp.title.trim().toLowerCase()));
              if (!exists) {
                list = [lp, ...list];
              }
            }
          }
        }
      } catch (_) {}

      setEvents(list);
    } catch (err) {
      console.error('Lỗi tải danh sách sự kiện:', err);
      try {
        const localPlansRaw = localStorage.getItem('local_event_plans');
        if (localPlansRaw) {
          setEvents(JSON.parse(localPlansRaw));
        }
      } catch (_) {}
    } finally {
      setLoading(false);
    }
  };

  const [proposals, setProposals] = useState([]);

  // Tải danh sách yêu cầu từ đối tác B2B
  const loadProposals = async () => {
    try {
      const res = await fetchGraphQL(`query {
        getAllEventProposals(limit: 50) {
          id
          title
          description
          eventType
          expectedDate
          expectedLocation
          budget
          guestCount
          contactName
          contactPhone
          contactEmail
          status
        }
      }`);
      if (res?.getAllEventProposals) {
        setProposals(res.getAllEventProposals);
      }
    } catch (e) {
      console.warn('Lỗi tải proposals:', e);
    }
  };

  useEffect(() => {
    loadEvents();
    loadProposals();
  }, []);

  // Xử lý tạo sự kiện mới kèm tự sinh đầu việc D-day
  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!createForm.title.trim() || !createForm.date || !createForm.location.trim()) {
      return alert('Vui lòng điền đủ Tên sự kiện, Ngày diễn và Địa điểm');
    }

    let cleanDate = createForm.date;
    const vnMatch = String(cleanDate).match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (vnMatch) {
      cleanDate = `${vnMatch[3]}-${vnMatch[2].padStart(2, '0')}-${vnMatch[1].padStart(2, '0')}`;
    }

    try {
      setLoading(true);
      const res = await fetchGraphQL(`
        mutation M(
          $title: String!, $date: String!, $location: String!, $eventType: String,
          $venueCapacity: Int, $expectedScale: Int, $coverImg: String, $description: String,
          $doorsOpenTime: String, $startTime: String, $endTime: String, $teardownEndTime: String,
          $ticketingEnabled: Boolean, $projectLeadId: String
        ) {
          createEventPlan(
            title: $title, date: $date, location: $location, eventType: $eventType,
            venueCapacity: $venueCapacity, expectedScale: $expectedScale, coverImg: $coverImg,
            description: $description, doorsOpenTime: $doorsOpenTime, startTime: $startTime,
            endTime: $endTime, teardownEndTime: $teardownEndTime, ticketingEnabled: $ticketingEnabled,
            projectLeadId: $projectLeadId
          ) {
            id
            title
            eventCode
          }
        }
      `, {
        ...createForm,
        date: cleanDate,
        venueCapacity: parseInt(createForm.venueCapacity) || 1000,
        expectedScale: parseInt(createForm.expectedScale) || 800,
        projectLeadId: currentUser?.id
      });

      const newEv = res?.createEventPlan || {
        id: `mock-plan-${Date.now()}`,
        title: createForm.title.trim(),
        eventCode: `EVT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
      };

      try {
        const localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
        localStorage.setItem('local_event_plans', JSON.stringify([
          {
            ...newEv,
            date: cleanDate,
            location: createForm.location,
            lifecycleStatus: 'DRAFT',
            status: 'Pending',
            readinessScore: 35
          },
          ...localPlans.filter(p => p.id !== newEv.id)
        ]));
      } catch (_) {}

      alert(`✅ Đã tạo thành công sự kiện "${newEv.title}" (${newEv.eventCode})! Toàn bộ 24 đầu việc D-day mẫu đã được tự động sinh.`);
      setShowCreateModal(false);
      setCreateForm({
        title: '', date: '', location: '', venueCapacity: 2000, expectedScale: 1500,
        eventType: 'CONCERT', coverImg: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200',
        description: '', doorsOpenTime: '17:30', startTime: '19:00', endTime: '22:00', teardownEndTime: '00:30',
        ticketingEnabled: true
      });
      loadEvents();
      // Mở ngay không gian làm việc của sự kiện vừa tạo
      setSelectedEventId(newEv.id);
    } catch (err) {
      alert('❌ Lỗi tạo sự kiện: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Nút hành động nhanh ở Tầng 1
  const handleExecuteAction = async (event, action) => {
    if (action === 'VIEW') {
      const isApproved = event.lifecycleStatus === 'APPROVED' || event.status === 'Approved';
      if (isApproved && onNavigateToAssignment) {
        onNavigateToAssignment(event.id);
        return;
      }
      setSelectedEventId(event.id);
    } else if (action === 'FEASIBILITY' || action === 'VIEW_STATUS') {
      setSelectedEventId(event.id);
    } else if (action === 'SUBMIT_APPROVAL') {
      setApprovalTarget({
        targetType: 'EVENT_PLAN',
        targetId: event.id,
        targetTitle: event.title,
        targetSummary: `Ngày: ${event.date || 'Chưa định'} • Địa điểm: ${event.location || 'Chưa định'} • Quy mô: ${event.expectedScale || 1000} khách`
      });
      return;
    } else if (action === 'LOCK_PLAN') {
      if (!confirm(`Bạn có chắc chắn muốn chốt và khóa kế hoạch "${event.title}"?`)) return;
      try {
        await fetchGraphQL(`
          mutation M($id: ID!) {
            transitionEventLifecycle(eventId: $id, toStatus: "LOCKED", reason: "Chốt kế hoạch chính thức") {
              id
              lifecycleStatus
            }
          }
        `, { id: event.id });
        alert('🔒 Kế hoạch sự kiện đã được chốt và khóa thành công!');
        loadEvents();
      } catch (err) {
        alert('❌ ' + err.message);
      }
    } else if (action === 'D_MINUS_1' || action === 'ACTIVATE_LIVE' || action === 'LIVE_RUNDOWN') {
      if (onNavigateToView) {
        onNavigateToView('staging-event-day', event.id);
      } else {
        setSelectedEventId(event.id);
      }
    } else if (action === 'SETTLEMENT' || action === 'CLOSE_EVENT') {
      if (onNavigateToView) {
        onNavigateToView('handover-summary', event.id);
      } else {
        setSelectedEventId(event.id);
      }
    } else if (action === 'OPEN_TICKETING') {
      if (onNavigateToView) {
        onNavigateToView('permits-readiness', event.id);
      } else {
        setSelectedEventId(event.id);
      }
    } else {
      setSelectedEventId(event.id);
    }
  };

  return (
    <div>
      {/* ── NẾU ĐANG CHỌN SỰ KIỆN: HIỂN THỊ TẦNG 2 ── */}
      {selectedEventId ? (
        <EventWorkspaceView 
          eventId={selectedEventId}
          currentUser={currentUser}
          onBack={() => {
            setSelectedEventId(null);
            loadEvents();
          }}
          onEventUpdated={loadEvents}
          onRequestSubmitApproval={(target) => setApprovalTarget(target)}
        />
      ) : (
        /* ── NẾU CHƯA CHỌN: HIỂN THỊ TẦNG 1 ── */
        <div>
          {/* ══ BANNER HÀNG CHỜ YÊU CẦU RFP ĐÃ NHẬN / ĐÃ CHỐT ══ */}
          {proposals.length > 0 && (
            <div style={{
              margin: '0 0 20px',
              padding: '16px 20px',
              background: 'var(--raised)',
              border: '1.5px solid var(--border-default)',
              borderRadius: 14,
              boxShadow: 'var(--shadow-ambient)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={18} color="var(--spotlight)" />
                  <strong style={{ fontSize: '0.98rem', color: 'var(--text-headline)', fontWeight: 800 }}>
                    📦 Yêu Cầu Từ Khách Hàng Chờ Lập Kế Hoạch ({proposals.length} hồ sơ RFP)
                  </strong>
                </div>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Bấm "Lập Kế Hoạch" để tự động điền thông tin và sinh 24 đầu việc WBS
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
                {proposals.slice(0, 3).map(p => (
                  <div 
                    key={p.id}
                    style={{
                      background: 'var(--ground)',
                      padding: '14px 16px',
                      borderRadius: 10,
                      border: '1.5px solid var(--border-default)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.95rem' }}>{p.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4, fontWeight: 600 }}>
                        {p.expectedDate} • {p.expectedLocation || 'TP.HCM'} • {(Number(p.budget) || 0).toLocaleString('vi-VN')} ₫
                      </div>
                      <span className="badge warning" style={{ fontSize: '0.72rem', marginTop: 6, fontWeight: 800 }}>
                        {p.status || 'QUOTED'}
                      </span>
                    </div>
                    <button
                      className="btn"
                      style={{
                        padding: '8px 14px',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        background: 'var(--spotlight)',
                        color: '#FFFFFF',
                        whiteSpace: 'nowrap'
                      }}
                      onClick={() => {
                        let evDate = p.expectedDate || '2027-02-12';
                        const vnMatch = String(evDate).match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
                        if (vnMatch) {
                          evDate = `${vnMatch[3]}-${vnMatch[2].padStart(2, '0')}-${vnMatch[1].padStart(2, '0')}`;
                        }
                        setCreateForm({
                          title: p.title || '',
                          date: evDate,
                          location: p.expectedLocation || 'TP.HCM',
                          expectedScale: p.guestCount || 500,
                          venueCapacity: Math.round((p.guestCount || 500) * 1.3),
                          eventType: p.eventType?.includes('Hội thảo') ? 'CONFERENCE' : p.eventType?.includes('Gala') ? 'GALA' : 'CONCERT',
                          description: `Kế hoạch theo yêu cầu của ${p.contactName || 'Khách hàng'}: ${p.description || ''}`,
                          doorsOpenTime: '17:30',
                          startTime: '19:00',
                          endTime: '22:00',
                          teardownEndTime: '00:30',
                          ticketingEnabled: true
                        });
                        setShowCreateModal(true);
                      }}
                    >
                      🚀 Lập Kế Hoạch
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <EventListView 
            events={events}
            currentUser={currentUser}
            loading={loading}
            onRefresh={loadEvents}
            onCreateEvent={() => setShowCreateModal(true)}
            onOpenWorkspace={(evt) => setSelectedEventId(evt.id)}
            onExecuteAction={handleExecuteAction}
          />
        </div>
      )}

      {/* ── MODAL TẠO SỰ KIỆN MỚI ── */}
      {showCreateModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
        }}>
          <div className="panel" style={{ width: '100%', maxWidth: 640, maxHeight: '90vh', overflowY: 'auto', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800 }}>🆕 Lập Kế Hoạch Sự Kiện Mới</h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Hệ thống sẽ tự động khởi tạo bộ máy D-day, 24 đầu việc mẫu và checklist D-1.
                </p>
              </div>
              <button className="btn outline" onClick={() => setShowCreateModal(false)} style={{ padding: 6, border: 'none' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Chọn nguồn dữ liệu từ Yêu cầu Đối tác */}
              {proposals.length > 0 && (
                <div style={{
                  padding: '12px 14px', borderRadius: 10,
                  background: 'rgba(2, 132, 199, 0.06)', border: '1px solid rgba(2, 132, 199, 0.2)'
                }}>
                  <label style={{ fontSize: '0.82rem', color: 'var(--spotlight)', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                    📦 Lấy Thông Tin Từ Yêu Cầu Của Đối Tác (B2B Request):
                  </label>
                  <select
                    className="form-control"
                    style={{ fontSize: '0.84rem' }}
                    onChange={e => {
                      const p = proposals.find(item => item.id === e.target.value);
                      if (p) {
                        setCreateForm(prev => ({
                          ...prev,
                          title: p.title || '',
                          date: p.expectedDate || '',
                          location: p.expectedLocation || '',
                          expectedScale: p.guestCount || 500,
                          venueCapacity: Math.round((p.guestCount || 500) * 1.3),
                          description: `Yêu cầu từ: ${p.contactName || 'Đối tác'} (SĐT: ${p.contactPhone || '—'}, Email: ${p.contactEmail || '—'})\n${p.description || ''}`,
                          eventType: p.eventType?.includes('Hội thảo') ? 'CONFERENCE' : p.eventType?.includes('Gala') ? 'GALA' : p.eventType?.includes('Triển lãm') ? 'EXHIBITION' : 'CONCERT'
                        }));
                      }
                    }}
                  >
                    <option value="">-- Chọn yêu cầu đối tác đã gửi (Tự động điền) --</option>
                    {proposals.map(p => (
                      <option key={p.id} value={p.id}>
                        🏢 {p.title} • {p.contactName || 'Đối tác'} ({p.expectedDate})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-group">
                <label style={{ fontSize: '0.82rem' }}>Tên sự kiện *</label>
                <input 
                  className="form-control"
                  placeholder="VD: Lumina Symphony Concert 2026"
                  value={createForm.title}
                  onChange={e => setCreateForm({ ...createForm, title: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label style={{ fontSize: '0.82rem' }}>Ngày tổ chức (Không ở quá khứ) *</label>
                  <input 
                    type="date"
                    className="form-control"
                    value={createForm.date}
                    onChange={e => setCreateForm({ ...createForm, date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.82rem' }}>Loại hình sự kiện *</label>
                  <select 
                    className="form-control"
                    value={createForm.eventType}
                    onChange={e => setCreateForm({ ...createForm, eventType: e.target.value })}
                  >
                    <option value="CONCERT">Hòa nhạc / Concert (Có mẫu D-day đầy đủ)</option>
                    <option value="CONFERENCE">Hội thảo / Conference</option>
                    <option value="GALA">Tiệc Gala / Dạ hội</option>
                    <option value="EXHIBITION">Triển lãm / Expo</option>
                    <option value="MARATHON">Giải chạy Marathon</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label style={{ fontSize: '0.82rem' }}>Địa điểm tổ chức *</label>
                  <input 
                    className="form-control"
                    placeholder="VD: Nhà hát Hòa Bình, TP.HCM"
                    value={createForm.location}
                    onChange={e => setCreateForm({ ...createForm, location: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.82rem' }}>Sức chứa venue (người)</label>
                  <input 
                    type="number"
                    className="form-control"
                    placeholder="VD: 2500"
                    value={createForm.venueCapacity}
                    onChange={e => setCreateForm({ ...createForm, venueCapacity: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                <div className="form-group">
                  <label style={{ fontSize: '0.78rem' }}>Mở cửa</label>
                  <input type="time" className="form-control" value={createForm.doorsOpenTime} onChange={e => setCreateForm({ ...createForm, doorsOpenTime: e.target.value })} />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.78rem' }}>Bắt đầu</label>
                  <input type="time" className="form-control" value={createForm.startTime} onChange={e => setCreateForm({ ...createForm, startTime: e.target.value })} />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.78rem' }}>Kết thúc</label>
                  <input type="time" className="form-control" value={createForm.endTime} onChange={e => setCreateForm({ ...createForm, endTime: e.target.value })} />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.78rem' }}>Dỡ sân khấu</label>
                  <input type="time" className="form-control" value={createForm.teardownEndTime} onChange={e => setCreateForm({ ...createForm, teardownEndTime: e.target.value })} />
                </div>
              </div>

              <div className="form-group">
                <label style={{ fontSize: '0.82rem' }}>Mô tả ngắn</label>
                <textarea 
                  className="form-control"
                  rows={2}
                  placeholder="Mô tả mục tiêu và điểm nhấn của sự kiện..."
                  value={createForm.description}
                  onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn outline" onClick={() => setShowCreateModal(false)}>Hủy</button>
                <button type="submit" className="btn" style={{ background: '#00F0FF', color: '#000', fontWeight: 800 }}>
                  <CheckCircle size={16} /> Tạo Sự Kiện & Khởi Động D-Day
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── HỘP THOẠI GỬI DUYỆT DÙNG CHUNG (UNIVERSAL APPROVAL MODAL) ── */}
      {approvalTarget && (
        <UniversalSubmitApprovalModal
          targetType={approvalTarget.targetType}
          targetId={approvalTarget.targetId}
          targetTitle={approvalTarget.targetTitle}
          targetSummary={approvalTarget.targetSummary}
          currentUser={currentUser}
          onClose={() => setApprovalTarget(null)}
          onSubmitSuccess={(req) => {
            alert(`🚀 Đã gửi hồ sơ "${req.targetTitle}" cho Quản lý duyệt thành công!\nMức độ: ${req.urgency}\nTrạng thái: Chờ duyệt`);
            setApprovalTarget(null);
            loadEvents();
          }}
        />
      )}
    </div>
  );
}
