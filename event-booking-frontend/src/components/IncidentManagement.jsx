import React, { useState } from 'react';
import { AlertTriangle, ShieldAlert, CheckCircle2, Clock, PlusCircle, Sparkles, Filter, AlertOctagon, Wrench, HeartPulse, Shield, User } from 'lucide-react';

export default function IncidentManagement({ currentUser }) {
  const [incidents, setIncidents] = useState(() => {
    try {
      const saved = localStorage.getItem('lumina_event_incidents');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [];
  });

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'TECHNICAL',
    priority: 'MEDIUM',
    location: '',
    reporter: currentUser?.fullname || 'Event Staff',
    assignee: 'Đội kỹ thuật hiện trường'
  });

  const handleCreate = (e) => {
    e.preventDefault();
    const newInc = {
      id: `INC-00${incidents.length + 1}`,
      ...form,
      status: 'OPEN',
      reportedAt: new Date().toLocaleString('vi-VN'),
      aiRecommendation: form.category === 'TECHNICAL' ? '⚡ AI Khuyên dùng: Kiểm tra nguồn điện dự phòng & chuyển thiết bị thay thế khẩn cấp.' :
                        form.category === 'MEDICAL' ? '🚑 AI Khuyên dùng: Điều động y tế hiện trường & mở lối thoát hiểm khẩn cấp.' :
                        '🛡️ AI Khuyên dùng: Điều động lực lượng an ninh phân luồng crowd control.'
    };
    const nextIncidents = [newInc, ...incidents];
    setIncidents(nextIncidents);
    try { localStorage.setItem('lumina_event_incidents', JSON.stringify(nextIncidents)); } catch (_) {}
    setShowModal(false);
    setForm({ title: '', category: 'TECHNICAL', priority: 'MEDIUM', location: '', reporter: currentUser?.fullname || 'Event Staff', assignee: 'Đội kỹ thuật hiện trường' });
    alert('✅ Đã báo cáo sự cố hiện trường! AI đã gợi ý phương án xử lý khẩn cấp.');
  };

  const updateStatus = (id, newStatus) => {
    const updated = incidents.map(i => i.id === id ? { ...i, status: newStatus } : i);
    setIncidents(updated);
    try { localStorage.setItem('lumina_event_incidents', JSON.stringify(updated)); } catch (_) {}
  };

  const categoryBadge = (cat) => {
    const map = {
      'TECHNICAL': { icon: <Wrench size={14} />, label: 'Kỹ Thuật / TB', color: '#3B82F6', bg: 'rgba(59,130,246,0.15)' },
      'MEDICAL': { icon: <HeartPulse size={14} />, label: 'Y Tế Khẩn Cấp', color: '#EF4444', bg: 'rgba(239,68,68,0.15)' },
      'SECURITY': { icon: <Shield size={14} />, label: 'An Ninh / Đám Đông', color: '#F59E0B', bg: 'rgba(245,158,11,0.15)' }
    };
    const c = map[cat] || map['TECHNICAL'];
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 8, background: c.bg, color: c.color, fontSize: '0.78rem', fontWeight: 700 }}>
        {c.icon} {c.label}
      </span>
    );
  };

  const priorityBadge = (p) => {
    const map = {
      'CRITICAL': { label: '🔥 KHẨN CẤP', bg: '#EF4444', color: '#fff' },
      'HIGH': { label: '⚠️ CAO', bg: '#F59E0B', color: '#000' },
      'MEDIUM': { label: '🟡 TRUNG BÌNH', bg: '#3B82F6', color: '#fff' },
      'LOW': { label: '🟢 THẤP', bg: '#10B981', color: '#fff' }
    };
    const b = map[p] || map['MEDIUM'];
    return (
      <span style={{ padding: '3px 8px', borderRadius: 6, background: b.bg, color: b.color, fontSize: '0.72rem', fontWeight: 800 }}>
        {b.label}
      </span>
    );
  };

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle color="var(--spotlight)" size={28} /> Quản Lý & Xử Lý Sự Cố Hiện Trường (Event Incident Management)
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Tạo, phân loại, phân công và xử lý sự cố trực tiếp trong ngày diễn ra sự kiện có sự hỗ trợ của **AI Incident Assistant**.
          </p>
        </div>
        <button className="btn" onClick={() => setShowModal(true)} style={{ background: 'linear-gradient(135deg, #EF4444, #F59E0B)' }}>
          <PlusCircle size={16} /> + Báo Cáo Sự Cố Mới
        </button>
      </div>

      {/* Incident Status Columns */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { title: '🔴 Cần Xử Lý (Open)', key: 'OPEN', color: '#EF4444' },
          { title: '🟡 Đang Xử Lý (In Progress)', key: 'IN_PROGRESS', color: '#F59E0B' },
          { title: '🟢 Đã Khắc Phục (Resolved)', key: 'RESOLVED', color: '#10B981' }
        ].map(col => (
          <div key={col.key} className="panel" style={{ padding: 16, borderTop: `4px solid ${col.color}` }}>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: col.color, marginBottom: 14, display: 'flex', justifyContent: 'space-between' }}>
              <span>{col.title}</span>
              <span className="badge" style={{ background: 'rgba(255,255,255,0.05)' }}>
                {incidents.filter(i => i.status === col.key).length}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {incidents.filter(i => i.status === col.key).map(inc => (
                <div key={inc.id} style={{ background: 'rgba(255,255,255,0.03)', padding: 14, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    {categoryBadge(inc.category)}
                    {priorityBadge(inc.priority)}
                  </div>
                  <h4 style={{ margin: '0 0 6px', fontSize: '0.9rem', color: 'var(--text-headline)', fontWeight: 700 }}>
                    {inc.title}
                  </h4>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                    📍 {inc.location} • 👤 {inc.assignee}
                  </div>

                  {/* AI Recommendation Box */}
                  <div style={{ background: 'rgba(2, 132, 199, 0.06)', border: '1px solid rgba(2, 132, 199, 0.2)', padding: '8px 10px', borderRadius: 8, fontSize: '0.78rem', color: 'var(--spotlight)', marginBottom: 10, display: 'flex', gap: 6 }}>
                    <Sparkles size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>{inc.aiRecommendation}</div>
                  </div>

                  {/* Status Actions */}
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    {inc.status === 'OPEN' && (
                      <button className="btn outline" style={{ padding: '4px 8px', fontSize: '0.72rem' }} onClick={() => updateStatus(inc.id, 'IN_PROGRESS')}>
                        ⏳ Tiến hành xử lý
                      </button>
                    )}
                    {inc.status === 'IN_PROGRESS' && (
                      <button className="btn" style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#10B981' }} onClick={() => updateStatus(inc.id, 'RESOLVED')}>
                        ✅ Đã khắc phục xong
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {incidents.filter(i => i.status === col.key).length === 0 && (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)', fontSize: '0.82rem' }}>Không có sự cố nào.</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal báo cáo sự cố mới */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 500 }}>
            <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldAlert color="#EF4444" /> Báo Cáo Sự Cố Khẩn Cấp Tại Sự Kiện
            </h3>
            <form onSubmit={handleCreate}>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label>Tên / Mô Tả Sự Cố Khẩn Cấp *</label>
                <input className="form-control" required placeholder="Ví dụ: Mất nguồn điện hệ thống đèn chiếu sáng chính..." value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label>Phân Loại Sự Cố *</label>
                <select className="form-control" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  <option value="TECHNICAL">Kỹ Thuật / Âm Thanh / Ánh Sáng / Điện</option>
                  <option value="MEDICAL">Y Tế Khẩn Cấp / Sức Khỏe</option>
                  <option value="SECURITY">An Ninh / Đám Đông / Check-in</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label>Mức Độ Ưu Tiên Khẩn Cấp *</label>
                <select className="form-control" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                  <option value="CRITICAL">🔥 KHẨN CẤP (Critical)</option>
                  <option value="HIGH">⚠️ CAO (High)</option>
                  <option value="MEDIUM">🟡 TRUNG BÌNH (Medium)</option>
                  <option value="LOW">🟢 THẤP (Low)</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label>Vị Trí Xảy Ra Sự Cố *</label>
                <input className="form-control" required placeholder="Ví dụ: Khái vực Sân Khấu Chính, Cổng C, VIP..." value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label>Người / Đội Phụ Trách Xử Lý</label>
                <input className="form-control" value={form.assignee} onChange={e => setForm({ ...form, assignee: e.target.value })} />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn" style={{ flex: 1, background: '#EF4444' }}>🚨 Báo Cáo Ngay</button>
                <button type="button" className="btn outline" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
