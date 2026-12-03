import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import FaceCheckin from '../components/FaceCheckin';
import TicketScannerHub from '../components/TicketScannerHub';
import AttendanceTracker from '../features/dashboard/AttendanceTracker';
import { seasonalWorkflowService } from '../features/personnel/seasonalWorkflowService';
import { Calendar, UserCheck, Clock, CheckCircle, MapPin, Award, Ticket, Search, AlertTriangle } from 'lucide-react';

export default function CollaboratorPage({ view, currentUser }) {
  const [shifts, setShifts] = useState(() => {
    try {
      const swShifts = seasonalWorkflowService.getShifts();
      if (Array.isArray(swShifts)) {
        const myAssigned = swShifts.filter(s =>
          s.assignedStaff?.some(st =>
            st.staffId === currentUser?.id ||
            st.staffId === currentUser?.username ||
            (currentUser?.fullname && st.staffName?.toLowerCase() === currentUser?.fullname?.toLowerCase())
          )
        );
        if (myAssigned.length > 0) {
          return myAssigned.map((s, idx) => ({
            id: s.id || `shift-${idx}`,
            eventTitle: s.eventName || 'Sự kiện vận hành Lumina',
            role: s.location || 'Nhân viên trực ca',
            date: s.date || '2025-12-02',
            time: `${s.startTime || '08:00'} - ${s.endTime || '12:00'}`,
            location: s.location || 'Sân Vận Động Quân Khu 7',
            status: s.status || 'Pending'
          }));
        }
      }
    } catch (_) {}
    return [];
  });
  const [scanResult, setScanResult] = useState(null);
  const [ticketId, setTicketId] = useState('');

  const handleConfirmShift = (id) => {
    setShifts(shifts.map(s => s.id === id ? { ...s, status: 'Confirmed' } : s));
    alert('✅ Đã xác nhận tham gia ca làm việc!');
  };

  const handleCheckinShift = (id) => {
    setShifts(shifts.map(s => s.id === id ? { ...s, status: 'CheckedIn' } : s));
    alert('⏱️ Điểm danh ca làm việc thành công!');
  };

  const handleScan = async (e) => {
    e.preventDefault();
    try {
      const res = await fetchGraphQL(`mutation { verifyTicketCheckin(ticketId: "${ticketId}", otp: "dummy") { success message } }`);
      setScanResult(res.verifyTicketCheckin);
    } catch (err) {
      setScanResult({ success: false, message: err.message });
    }
  };

  if (view === 'timesheet-tracker' || view === 'attendance-tracker') {
    return <AttendanceTracker defaultStaffId={currentUser?.id || currentUser?._id} currentUser={currentUser} />;
  }

  // ═══ FACE CHECKIN ═══
  if (view === 'face-checkin') return (
    <div className="curtain-reveal">
      <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <UserCheck color="var(--spotlight)" size={28} /> Điểm Danh Ca Làm Việc (Nhận Diện Khuôn Mặt)
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 20 }}>
        Sử dụng camera AI để nhận diện khuôn mặt điểm danh tự động. Hệ thống ghi nhận thời gian vào/ra chính xác.
      </p>
      <div className="panel" style={{ maxWidth: 560, margin: '0 auto', padding: '24px' }}>
        <FaceCheckin eventId="all" mode="A" />
      </div>
    </div>
  );

  // ═══ QR SOÁT VÉ HIỆN TRƯỜNG ═══
  if (view === 'scanner') return (
    <TicketScannerHub currentUser={currentUser} />
  );

  // ═══ XÁC NHẬN CA LÀM ═══
  if (view === 'shift-confirm') return (
    <div className="curtain-reveal">
      <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <CheckCircle color="var(--spotlight)" size={28} /> Xác Nhận Tham Gia Ca Làm Việc
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {shifts.filter(s => s.status === 'Pending').length === 0 ? (
          <div className="panel" style={{ textAlign: 'center', padding: 50, color: 'var(--text-muted)' }}>
            <CheckCircle size={48} style={{ marginBottom: 12, opacity: 0.5 }} />
            <div style={{ fontFamily: 'Outfit', fontWeight: 600 }}>Tất cả ca làm việc đã được xác nhận</div>
          </div>
        ) : shifts.filter(s => s.status === 'Pending').map(s => (
          <div key={s.id} className="cue-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-headline)', marginBottom: 4 }}>{s.eventTitle}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--spotlight)', fontWeight: 600, marginBottom: 8 }}>Nhiệm vụ: {s.role}</div>
              <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <span>📅 {s.date} ({s.time})</span>
                <span><MapPin size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> {s.location}</span>
              </div>
            </div>
            <button className="btn" style={{ padding: '7px 14px', fontSize: '0.78rem' }} onClick={() => handleConfirmShift(s.id)}>
              <CheckCircle size={14} /> Xác Nhận Tham Gia
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  // ═══ DASHBOARD - LỊCH LÀM VIỆC ═══
  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h2 className="page-title" style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
            <UserCheck color="var(--spotlight)" size={28} /> Phân Hệ Cộng Tác Viên & Nhân Sự (Collaborator / HR)
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Xem lịch ca sự kiện được phân công, xác nhận tham gia & điểm danh check-in ca làm việc thực địa.
          </p>
        </div>
        <span className="actor-badge" style={{ borderColor: 'var(--daylight)', color: 'var(--daylight)', background: 'var(--daylight-soft)' }}>
          Collaborator Actor
        </span>
      </div>

      <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 24 }}>
        <div className="placard">
          <div className="placard-phase-bar" style={{ background: 'var(--spotlight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Tổng Ca Làm Việc</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>{shifts.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--spotlight)' }}>Kỳ làm việc hiện tại</div>
        </div>

        <div className="placard">
          <div className="placard-phase-bar" style={{ background: 'var(--limelight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Ca Đã Xác Nhận</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>
            {shifts.filter(s => s.status === 'Confirmed' || s.status === 'CheckedIn' || s.status === 'Completed').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--limelight)' }}>Sẵn sàng nhận nhiệm vụ</div>
        </div>

        <div className="placard">
          <div className="placard-phase-bar" style={{ background: 'var(--daylight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Điểm Đánh Giá Hiệu Suất</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>
            {shifts.filter(s => s.status === 'Completed').length > 0 ? '9.5 / 10' : '-- / 10'}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--daylight)' }}>
            {shifts.filter(s => s.status === 'Completed').length > 0 ? 'Xếp loại CTV Xuất Sắc' : 'Chưa có ca hoàn thành'}
          </div>
        </div>
      </div>

      {/* Shifts List */}
      <div className="placard">
        <h3 style={{ fontSize: '1.1rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={20} color="var(--spotlight)" /> Danh Sách Ca Làm Việc & Phân Công Nhiệm Vụ
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {shifts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
              <Calendar size={36} color="var(--spotlight)" style={{ marginBottom: 12, opacity: 0.6 }} />
              <h4 style={{ margin: '0 0 6px', color: 'var(--text-primary)', fontWeight: 700 }}>Hiện chưa có ca làm việc nào được phân công</h4>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Ban Tổ Chức hoặc Quản lý Nhân sự sẽ gửi lời mời và phân bổ ca làm việc cho bạn khi sự kiện bắt đầu.
              </p>
            </div>
          ) : (
            shifts.map(s => (
              <div key={s.id} className="cue-card" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-headline)', marginBottom: 4 }}>{s.eventTitle}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--spotlight)', fontWeight: 600, marginBottom: 8 }}>Nhiệm vụ: {s.role}</div>
                  <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <span>📅 {s.date} ({s.time})</span>
                    <span><MapPin size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> {s.location}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className={`badge ${s.status === 'Confirmed' || s.status === 'Completed' ? 'success' : s.status === 'CheckedIn' ? 'info' : 'warning'}`}>
                    {s.status === 'Confirmed' ? 'Đã Xác Nhận' : s.status === 'CheckedIn' ? 'Đang Trong Ca' : s.status === 'Completed' ? 'Hoàn Thành' : 'Chờ Xác Nhận'}
                  </span>

                  {s.status === 'Pending' && (
                    <button className="btn" style={{ padding: '7px 14px', fontSize: '0.78rem' }} onClick={() => handleConfirmShift(s.id)}>
                      <CheckCircle size={14} /> Xác Nhận Tham Gia
                    </button>
                  )}

                  {s.status === 'Confirmed' && (
                    <button className="btn outline" style={{ padding: '7px 14px', fontSize: '0.78rem' }} onClick={() => handleCheckinShift(s.id)}>
                      <Clock size={14} /> Điểm Danh Check-in Ca
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
