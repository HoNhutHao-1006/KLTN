import React, { useState, useEffect, useMemo } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import EventDetail from '../features/ticketing/EventDetail';
import FaceCheckin from '../components/FaceCheckin';
import TicketScannerHub from '../components/TicketScannerHub';
import StaffWeeklyScheduleView from '../features/shifts/StaffWeeklyScheduleView';
import { 
  CheckSquare, Calendar, Award, ClipboardList, Clock, CheckCircle2, 
  AlertTriangle, RefreshCw, Send, Star, FileText, ArrowRight, 
  Search, UserCheck, Ticket, Sparkles, MessageSquare, ShieldCheck, Zap
} from 'lucide-react';
import { TASK_STATUS_DICT, formatTaskDateVN } from '../features/organizer/TaskAssignmentBoard';

// Bản đồ chức danh chuyên trách chuẩn theo tài khoản nội bộ
const SPECIALIST_TITLES = {
  nam_tran: 'Trưởng ca Kỹ thuật & AV Sound/Light',
  lan_pham: 'Chuyên viên Pháp lý & Bản quyền',
  tuan_nguyen: 'Kỹ sư Điện & Hạ tầng sân khấu',
  long_le: 'Trưởng ban An ninh & Kiểm soát đám đông',
  mai_nguyen: 'Điều phối viên Soát vé & Lễ tân đón khách',
  duc_pham: 'Điều phối Nghệ sĩ & Hậu cần cánh gà',
  quan_vu: 'Trưởng trạm Y tế & An toàn sự kiện',
  lan_hoang: 'Điều phối F&B & Teabreak VIP'
};

export default function EmployeePage({ view = 'my-tasks', setView, currentUser, onUserUpdate }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [scheduleViewMode, setScheduleViewMode] = useState('WEEKLY_MATRIX'); // 'WEEKLY_MATRIX' | 'TASK_LIST'

  // Modal Nộp Báo Cáo Hoàn Thành
  const [reportingTask, setReportingTask] = useState(null);
  const [reportForm, setReportForm] = useState({
    ketQua: '',
    ghiChuSuCo: '',
    tepDinhKem: '',
    soLuongSoatVe: ''
  });

  // Modal Xem Đánh Giá / Nghiệm Thu Từ Ban Tổ Chức
  const [reviewingTask, setReviewingTask] = useState(null);

  // Tải danh sách sự kiện từ backend
  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`query { getAllEvents(page: 1, limit: 100) { id title date location status eventType coverImg } }`);
      let evts = res?.getAllEvents || [];
      try {
        const localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
        if (Array.isArray(localPlans)) {
          localPlans.forEach(lp => {
            if (lp?.id && !evts.some(e => e.id === lp.id)) {
              evts = [lp, ...evts];
            }
          });
        }
      } catch (_) {}
      if (evts.length === 0) {
        setEvents([
          { id: 'EVT-01', title: 'Siêu Nhạc Hội SpaceSpeakers Mega Concert 2026', location: 'Sân vận động Quân Khu 7, TP.HCM', date: '25/11/2026', status: 'Approved' }
        ]);
      } else {
        setEvents(evts);
      }
    } catch (err) {
      console.warn('Lỗi tải sự kiện, dùng fallback:', err);
      setEvents([
        { id: 'EVT-01', title: 'Siêu Nhạc Hội SpaceSpeakers Mega Concert 2026', location: 'Sân vận động Quân Khu 7, TP.HCM', date: '25/11/2026', status: 'Approved' }
      ]);
    }
    setLoading(false);
  };

  // Xác định tên hiển thị và bí danh của nhân viên đang đăng nhập
  const myName = currentUser?.fullname || currentUser?.username || 'Nhân viên';
  const myUsername = (currentUser?.username || '').toLowerCase();
  const myTitle = currentUser?.roleTitle || SPECIALIST_TITLES[myUsername] || 'Chuyên viên nghiệp vụ nội bộ';

  // Quét toàn bộ objectives trong localStorage của mọi sự kiện để lọc ra công việc ĐƯỢC GIAO CHO CHÍNH NHÂN VIÊN NÀY
  const myTasks = useMemo(() => {
    const tasks = [];
    const cleanMyName = myName.replace(/\s*\(.*\)/, '').trim().toLowerCase();

    // 1. Quét các sự kiện trong danh sách
    const eventList = events.length > 0 ? events : [{ id: 'EVT-01', title: 'Siêu Nhạc Hội SpaceSpeakers Mega Concert 2026' }];

    eventList.forEach(evt => {
      const evtId = evt.id;
      const storageKey = `lumina_event_objectives_${evtId}`;
      let objs = [];
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored) {
          objs = JSON.parse(stored);
        }
      } catch (_) {}

      // Nếu chưa có trong localStorage thì thử lấy từ fallback mặc định của event
      if (!objs || objs.length === 0) {
        try {
          const defaultStored = localStorage.getItem('lumina_event_objectives_default');
          if (defaultStored) objs = JSON.parse(defaultStored);
        } catch (_) {}
      }

      if (Array.isArray(objs)) {
        objs.forEach(obj => {
          (obj.activities || []).forEach(act => {
            const pic = (act.pic || '').toLowerCase();
            // So khớp xem công việc này có được giao cho nhân viên hiện tại không
            const isAssignedToMe = 
              pic.includes(cleanMyName) || 
              (myUsername && pic.includes(myUsername)) ||
              (myUsername === 'nam_tran' && (pic.includes('trần văn nam') || pic.includes('kỹ thuật av'))) ||
              (myUsername === 'lan_pham' && (pic.includes('phạm thị lan') || pic.includes('pháp lý'))) ||
              (myUsername === 'tuan_nguyen' && (pic.includes('nguyễn văn tuấn') || pic.includes('kỹ sư điện'))) ||
              (myUsername === 'long_le' && (pic.includes('lê hoàng long') || pic.includes('an ninh'))) ||
              (myUsername === 'mai_nguyen' && (pic.includes('nguyễn thị mai') || pic.includes('soát vé'))) ||
              (myUsername === 'duc_pham' && (pic.includes('phạm văn đức') || pic.includes('nghệ sĩ'))) ||
              (myUsername === 'quan_vu' && (pic.includes('vũ minh quân') || pic.includes('y tế'))) ||
              (myUsername === 'lan_hoang' && (pic.includes('hoàng thị lan') || pic.includes('f&b')));

            if (isAssignedToMe) {
              tasks.push({
                ...act,
                eventId: evtId,
                eventTitle: evt.title,
                eventLocation: evt.location || 'Địa điểm chính',
                objectiveId: obj.id,
                objectiveTitle: obj.title
              });
            }
          });
        });
      }
    });

    return tasks;
  }, [events, myName, myUsername, refreshTrigger]);

  // Thống kê tiến độ nhiệm vụ cá nhân
  const stats = useMemo(() => {
    const total = myTasks.length;
    const chuaBatDau = myTasks.filter(t => (t.taskStatus || 'chua_bat_dau') === 'chua_bat_dau').length;
    const dangLam = myTasks.filter(t => t.taskStatus === 'dang_lam').length;
    const choXacNhan = myTasks.filter(t => t.taskStatus === 'cho_xac_nhan').length;
    const hoanThanh = myTasks.filter(t => t.taskStatus === 'hoan_thanh').length;
    const canLamLai = myTasks.filter(t => t.taskStatus === 'can_lam_lai').length;
    return { total, chuaBatDau, dangLam, choXacNhan, hoanThanh, canLamLai };
  }, [myTasks]);

  // Cập nhật trạng thái công việc trong localStorage
  const updateTaskStatusInStorage = (task, newStatus, additionalData = {}) => {
    const storageKey = `lumina_event_objectives_${task.eventId}`;
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) return;
      const objs = JSON.parse(stored);
      const updated = objs.map(obj => {
        if (obj.id === task.objectiveId) {
          return {
            ...obj,
            activities: obj.activities.map(act => {
              if (act.id === task.id) {
                return {
                  ...act,
                  taskStatus: newStatus,
                  status: newStatus === 'hoan_thanh' ? 'DONE' : newStatus === 'dang_lam' ? 'IN_PROGRESS' : act.status,
                  progress: newStatus === 'hoan_thanh' ? 100 : newStatus === 'dang_lam' ? 50 : act.progress,
                  ...additionalData
                };
              }
              return act;
            })
          };
        }
        return obj;
      });
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setRefreshTrigger(prev => prev + 1);
    } catch (e) {
      console.error('Lỗi cập nhật tiến độ công việc:', e);
    }
  };

  // Hành động: Người được giao bấm "Bắt đầu làm" -> chuyển sang "Đang làm"
  const handleStartWork = (task) => {
    updateTaskStatusInStorage(task, 'dang_lam');
  };

  // Hành động: Mở popup nộp báo cáo hoàn thành
  const handleOpenReportModal = (task) => {
    setReportingTask(task);
    setReportForm({
      ketQua: task.baoCaoHoanThanh?.ketQua || task.baoCaoHoanThanh?.noiDung || '',
      ghiChuSuCo: task.baoCaoHoanThanh?.ghiChuSuCo || '',
      tepDinhKem: Array.isArray(task.baoCaoHoanThanh?.tepDinhKem) ? task.baoCaoHoanThanh.tepDinhKem.join(', ') : (task.baoCaoHoanThanh?.tepDinhKem || ''),
      soLuongSoatVe: task.baoCaoHoanThanh?.soLuongSoatVe || ''
    });
  };

  // Hành động: Nộp báo cáo hoàn thành -> Hệ thống chuyển sang "Chờ xác nhận"
  const handleSubmitReport = (e) => {
    e.preventDefault();
    if (!reportForm.ketQua.trim()) {
      alert('Vui lòng nhập tóm tắt kết quả thực hiện công việc!');
      return;
    }

    const baoCaoHoanThanh = {
      noiDung: reportForm.ketQua.trim(),
      ketQua: reportForm.ketQua.trim(),
      ghiChuSuCo: reportForm.ghiChuSuCo.trim() || 'Không có sự cố phát sinh',
      tepDinhKem: reportForm.tepDinhKem.trim() ? [reportForm.tepDinhKem.trim()] : ['bien_ban_hien_truong.pdf'],
      soLuongSoatVe: reportForm.soLuongSoatVe.trim() || null,
      gioNop: new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      nguoiNop: myName
    };

    updateTaskStatusInStorage(reportingTask, 'cho_xac_nhan', {
      baoCaoHoanThanh,
      assignmentStatus: 'da_nhan'
    });

    setReportingTask(null);
  };

  // Huy hiệu hiển thị trạng thái chuẩn
  const renderStatusBadge = (statusKey) => {
    const s = TASK_STATUS_DICT[statusKey] || TASK_STATUS_DICT.chua_bat_dau;
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '5px 12px', borderRadius: 8,
        background: s.bg, color: s.color, border: `1.5px solid ${s.border}`,
        fontWeight: 700, fontSize: '0.84rem'
      }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }}></span>
        {s.label}
      </span>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════
  // 1. TAB: VIỆC CỦA TÔI (ĐƯỢC GIAO) - my-tasks
  // ═══════════════════════════════════════════════════════════════════════
  if (view === 'my-tasks' || view === 'dashboard') {
    return (
      <div className="curtain-reveal" style={{ paddingBottom: 60 }}>
        {/* Banner giới thiệu & Hồ sơ nhân viên */}
        <div className="panel" style={{
          marginBottom: 24, padding: '22px 28px',
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.98))',
          borderRadius: 16, border: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#000', fontWeight: 900, fontSize: '1.2rem'
              }}>
                {myName.charAt(0)}
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#FFFFFF' }}>
                  {myName}
                </h2>
                <div style={{ fontSize: '0.88rem', color: 'var(--daylight)', fontWeight: 600 }}>
                  💼 {myTitle} • <span style={{ color: '#10B981' }}>🟢 Sẵn sàng làm việc</span>
                </div>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#94A3B8' }}>
              Không gian quản lý nhiệm vụ chuyên môn cá nhân. Dữ liệu công việc được cập nhật trực tiếp theo thời gian thực từ Ban Tổ Chức.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn outline" onClick={() => setRefreshTrigger(prev => prev + 1)} style={{ padding: '8px 16px', fontSize: '0.86rem' }}>
              <RefreshCw size={15} /> Làm mới việc
            </button>
            <button className="btn" onClick={() => setView && setView('face-checkin')} style={{ padding: '8px 18px', fontSize: '0.86rem', background: '#10B981', color: '#000', fontWeight: 700 }}>
              <UserCheck size={16} /> Điểm danh ca trực
            </button>
          </div>
        </div>

        {/* 4 Thẻ KPI Tóm tắt nhiệm vụ */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          <div className="panel" style={{ padding: 18, borderLeft: '4px solid #3B82F6', background: 'var(--panel-bg)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>TỔNG VIỆC ĐƯỢC GIAO</div>
            <div style={{ fontSize: '1.9rem', fontWeight: 900, color: '#3B82F6', marginTop: 4 }}>{stats.total}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 2 }}>Toàn bộ sự kiện đang tham gia</div>
          </div>

          <div className="panel" style={{ padding: 18, borderLeft: '4px solid #F59E0B', background: 'var(--panel-bg)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>ĐANG THỰC HIỆN</div>
            <div style={{ fontSize: '1.9rem', fontWeight: 900, color: '#F59E0B', marginTop: 4 }}>{stats.dangLam}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 2 }}>Cần nộp báo cáo khi xong việc</div>
          </div>

          <div className="panel" style={{ padding: 18, borderLeft: '4px solid #0284C7', background: 'var(--panel-bg)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>CHỜ BTC NGHIỆM THU</div>
            <div style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0284C7', marginTop: 4 }}>{stats.choXacNhan}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 2 }}>Đã gửi báo cáo hoàn thành</div>
          </div>

          <div className="panel" style={{ padding: 18, borderLeft: '4px solid #10B981', background: 'var(--panel-bg)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>ĐÃ HOÀN THÀNH</div>
            <div style={{ fontSize: '1.9rem', fontWeight: 900, color: '#10B981', marginTop: 4 }}>{stats.hoanThanh}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 2 }}>Được Ban tổ chức nghiệm thu đạt</div>
          </div>
        </div>

        {/* Cảnh báo nếu có việc bị BTC trả lại */}
        {stats.canLamLai > 0 && (
          <div style={{
            padding: '14px 18px', borderRadius: 12, marginBottom: 20,
            background: 'rgba(239, 68, 68, 0.12)', border: '1.5px solid #EF4444',
            display: 'flex', alignItems: 'center', gap: 12, color: '#FCA5A5'
          }}>
            <AlertTriangle size={24} color="#EF4444" />
            <div style={{ flex: 1, fontSize: '0.88rem' }}>
              <strong>Chú ý:</strong> Bạn có <strong>{stats.canLamLai}</strong> đầu việc bị Ban Tổ Chức yêu cầu làm lại do báo cáo chưa đạt chuẩn. Vui lòng kiểm tra lý do và gửi lại báo cáo hoàn thiện.
            </div>
          </div>
        )}

        {/* Danh sách công việc chi tiết */}
        <div className="panel" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckSquare size={20} color="var(--daylight)" /> Danh Sách Công Việc Được Phân Công ({myTasks.length})
            </h3>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Theo đúng quy chuẩn phân công & kiểm soát tiến độ
            </span>
          </div>

          {myTasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>📋</div>
              <h4 style={{ margin: '0 0 6px', fontWeight: 700, color: 'var(--text-color)' }}>Hiện chưa có công việc nào được phân công</h4>
              <p style={{ margin: 0, fontSize: '0.88rem' }}>Ban Tổ Chức sẽ giao nhiệm vụ cho bạn trong mục Kế hoạch tổ chức & Phân công tiến độ.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 900 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', background: 'rgba(255, 255, 255, 0.03)' }}>
                    <th style={{ padding: '12px 14px', fontSize: '0.86rem', color: 'var(--text-muted)', width: '30%' }}>Nhiệm Vụ & Sự Kiện</th>
                    <th style={{ padding: '12px 14px', fontSize: '0.86rem', color: 'var(--text-muted)', textAlign: 'center', width: '12%' }}>Thời Hạn</th>
                    <th style={{ padding: '12px 14px', fontSize: '0.86rem', color: 'var(--text-muted)', textAlign: 'center', width: '10%' }}>Ưu Tiên</th>
                    <th style={{ padding: '12px 14px', fontSize: '0.86rem', color: 'var(--text-muted)', textAlign: 'center', width: '16%' }}>Tình Trạng</th>
                    <th style={{ padding: '12px 14px', fontSize: '0.86rem', color: 'var(--text-muted)', width: '16%' }}>Báo Cáo / Đánh Giá</th>
                    <th style={{ padding: '12px 14px', fontSize: '0.86rem', color: 'var(--text-muted)', textAlign: 'center', width: '16%' }}>Hành Động</th>
                  </tr>
                </thead>
                <tbody>
                  {myTasks.map((task) => {
                    const taskStatus = task.taskStatus || 'chua_bat_dau';
                    return (
                      <tr key={`${task.eventId}_${task.id}`} style={{ borderBottom: '1px solid var(--border-color)', verticalAlign: 'middle' }}>
                        {/* Cột 1: Tên việc */}
                        <td style={{ padding: '14px' }}>
                          <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#FFFFFF', marginBottom: 4 }}>
                            {task.name}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
                            🎪 <strong style={{ color: 'var(--daylight)' }}>{task.eventTitle}</strong>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: 2 }}>
                            📌 {task.objectiveTitle}
                          </div>
                          {task.note && (
                            <div style={{ fontSize: '0.76rem', color: '#CBD5E1', marginTop: 4, fontStyle: 'italic', background: 'rgba(0,0,0,0.2)', padding: '2px 6px', borderRadius: 4, display: 'inline-block' }}>
                              Ghi chú: {task.note}
                            </div>
                          )}
                        </td>

                        {/* Cột 2: Thời hạn */}
                        <td style={{ padding: '14px', textAlign: 'center' }}>
                          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-color)' }}>
                            {formatTaskDateVN(task.startDate, task.deadline)} ➔ {formatTaskDateVN(task.deadline, task.startDate)}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#94A3B8', marginTop: 2 }}>
                            {task.durationDays ? `${task.durationDays} ngày` : 'Theo ca'}
                          </div>
                        </td>

                        {/* Cột 3: Ưu tiên */}
                        <td style={{ padding: '14px', textAlign: 'center' }}>
                          <span style={{
                            padding: '3px 8px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 800,
                            background: task.priority === 1 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                            color: task.priority === 1 ? '#EF4444' : '#F59E0B',
                            border: `1px solid ${task.priority === 1 ? '#EF4444' : '#F59E0B'}`
                          }}>
                            {task.priority === 1 ? '1 [Cao]' : '2 [Vừa]'}
                          </span>
                        </td>

                        {/* Cột 4: Trạng thái chuẩn */}
                        <td style={{ padding: '14px', textAlign: 'center' }}>
                          {renderStatusBadge(taskStatus)}
                          {taskStatus === 'can_lam_lai' && task.lyDoTraLai && (
                            <div style={{ fontSize: '0.75rem', color: '#F87171', marginTop: 4, textAlign: 'left', background: 'rgba(239,68,68,0.1)', padding: '4px 6px', borderRadius: 4 }}>
                              <strong>Lý do trả lại:</strong> {task.lyDoTraLai}
                            </div>
                          )}
                        </td>

                        {/* Cột 5: Tóm tắt báo cáo & Đánh giá */}
                        <td style={{ padding: '14px' }}>
                          {task.baoCaoHoanThanh ? (
                            <div>
                              <div style={{ fontSize: '0.82rem', color: '#E2E8F0', fontWeight: 600, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                📄 {task.baoCaoHoanThanh.ketQua || task.baoCaoHoanThanh.noiDung}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: 2 }}>
                                Gửi lúc: {task.baoCaoHoanThanh.gioNop || 'Đã nộp'}
                              </div>
                              {task.xacNhanBaoCao && (
                                <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <span style={{ color: '#FBBF24', fontSize: '0.82rem' }}>
                                    {'⭐'.repeat(task.xacNhanBaoCao.danhGia || 5)}
                                  </span>
                                  <button 
                                    className="btn outline" 
                                    onClick={() => setReviewingTask(task)}
                                    style={{ padding: '1px 6px', fontSize: '0.72rem', height: 'auto' }}
                                  >
                                    Xem nhận xét
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: '#64748B', fontStyle: 'italic' }}>
                              Chưa có báo cáo
                            </span>
                          )}
                        </td>

                        {/* Cột 6: Hành động */}
                        <td style={{ padding: '14px', textAlign: 'center' }}>
                          {taskStatus === 'chua_bat_dau' && (
                            <button 
                              className="btn" 
                              onClick={() => handleStartWork(task)}
                              style={{ padding: '6px 14px', fontSize: '0.82rem', background: '#F59E0B', color: '#000', fontWeight: 800, borderRadius: 8 }}
                            >
                              ▶️ Bắt đầu làm
                            </button>
                          )}

                          {taskStatus === 'dang_lam' && (
                            <button 
                              className="btn" 
                              onClick={() => handleOpenReportModal(task)}
                              style={{ padding: '6px 14px', fontSize: '0.82rem', background: '#0284C7', color: '#FFF', fontWeight: 800, borderRadius: 8 }}
                            >
                              📝 Nộp báo cáo
                            </button>
                          )}

                          {taskStatus === 'cho_xac_nhan' && (
                            <button 
                              className="btn outline" 
                              onClick={() => handleOpenReportModal(task)}
                              style={{ padding: '6px 12px', fontSize: '0.78rem', borderRadius: 8 }}
                            >
                              ✏️ Sửa báo cáo
                            </button>
                          )}

                          {taskStatus === 'can_lam_lai' && (
                            <button 
                              className="btn" 
                              onClick={() => handleOpenReportModal(task)}
                              style={{ padding: '6px 14px', fontSize: '0.82rem', background: '#EF4444', color: '#FFF', fontWeight: 800, borderRadius: 8 }}
                            >
                              🔄 Nộp lại báo cáo
                            </button>
                          )}

                          {taskStatus === 'hoan_thanh' && (
                            <button 
                              className="btn outline" 
                              onClick={() => setReviewingTask(task)}
                              style={{ padding: '6px 12px', fontSize: '0.78rem', color: '#10B981', borderColor: '#10B981', borderRadius: 8 }}
                            >
                              👁️ Xem kết quả
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ══ POPUP MODAL NỘP BÁO CÁO HOÀN THÀNH ══ */}
        {reportingTask && (
          <div className="modal-overlay" onClick={() => setReportingTask(null)}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 620, width: '95%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                  📝 Báo Cáo Hoàn Thành Công Việc
                </h3>
                <button className="btn outline" onClick={() => setReportingTask(null)} style={{ padding: '4px 10px' }}>✕</button>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: 14, borderRadius: 10, marginBottom: 16 }}>
                <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--daylight)' }}>
                  {reportingTask.name}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Sự kiện: <strong>{reportingTask.eventTitle}</strong> • Thời hạn: {reportingTask.startDate} - {reportingTask.deadline}
                </div>
              </div>

              <form onSubmit={handleSubmitReport}>
                <div className="form-group" style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', marginBottom: 6 }}>
                    1. Kết quả làm được (đối chiếu với mô tả việc) <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <textarea 
                    className="form-control" 
                    rows={4}
                    required
                    placeholder="Mô tả cụ thể khối lượng công việc đã hoàn thành, thông số kỹ thuật đạt chuẩn, kết quả nghiệm thu..."
                    value={reportForm.ketQua}
                    onChange={e => setReportForm({ ...reportForm, ketQua: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', marginBottom: 6 }}>
                    2. Ghi chú, sự cố gặp phải & giải pháp xử lý (nếu có)
                  </label>
                  <textarea 
                    className="form-control" 
                    rows={2}
                    placeholder="Ghi nhận sự cố phát sinh trong quá trình thi công / vận hành và cách khắc phục tại chỗ..."
                    value={reportForm.ghiChuSuCo}
                    onChange={e => setReportForm({ ...reportForm, ghiChuSuCo: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', marginBottom: 6 }}>
                    3. Ảnh / Tệp đính kèm minh chứng nghiệm thu
                  </label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Ví dụ: bien_ban_nghiem_thu_am_thanh.pdf hoặc link ảnh drive..."
                    value={reportForm.tepDinhKem}
                    onChange={e => setReportForm({ ...reportForm, tepDinhKem: e.target.value })}
                  />
                </div>

                {/* Nếu vị trí là soát vé / lễ tân thì cho nhập số lượt */}
                {(reportingTask.name.toLowerCase().includes('vé') || reportingTask.name.toLowerCase().includes('soát')) && (
                  <div className="form-group" style={{ marginBottom: 14 }}>
                    <label style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', marginBottom: 6 }}>
                      4. Số lượt soát vé hoàn thành tại ca trực
                    </label>
                    <input 
                      type="number" 
                      className="form-control" 
                      placeholder="Ví dụ: 850 lượt"
                      value={reportForm.soLuongSoatVe}
                      onChange={e => setReportForm({ ...reportForm, soLuongSoatVe: e.target.value })}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                  <button type="button" className="btn outline" onClick={() => setReportingTask(null)}>
                    Hủy bỏ
                  </button>
                  <button type="submit" className="btn" style={{ background: '#10B981', color: '#000', fontWeight: 800 }}>
                    <Send size={15} /> Gửi Báo Cáo Nghiệm Thu
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ══ POPUP MODAL XEM ĐÁNH GIÁ TỪ BAN TỔ CHỨC ══ */}
        {reviewingTask && (
          <div className="modal-overlay" onClick={() => setReviewingTask(null)}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540, width: '95%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                  ⭐ Kết Quả Nghiệm Thu Từ Ban Tổ Chức
                </h3>
                <button className="btn outline" onClick={() => setReviewingTask(null)} style={{ padding: '4px 10px' }}>✕</button>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: 14, borderRadius: 10, marginBottom: 16 }}>
                <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--daylight)' }}>
                  {reviewingTask.name}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Người thực hiện: <strong>{myName}</strong> ({myTitle})
                </div>
              </div>

              {reviewingTask.xacNhanBaoCao ? (
                <div>
                  <div style={{ textAlign: 'center', padding: '16px 0', background: 'rgba(16, 185, 129, 0.08)', borderRadius: 12, marginBottom: 16, border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                    <div style={{ fontSize: '2.4rem', marginBottom: 4 }}>
                      {'⭐'.repeat(reviewingTask.xacNhanBaoCao.danhGia || 5)}
                    </div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#10B981' }}>
                      ĐẠT CHUẨN NGHIỆM THU
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Xác nhận bởi: <strong>{reviewingTask.xacNhanBaoCao.nguoiXacNhan}</strong> lúc {reviewingTask.xacNhanBaoCao.gioXacNhan}
                    </div>
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <label style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-muted)' }}>Nhận xét từ Ban Tổ Chức:</label>
                    <div style={{ marginTop: 4, padding: 12, borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', fontSize: '0.9rem', color: '#FFFFFF', fontStyle: 'italic' }}>
                      "{reviewingTask.xacNhanBaoCao.nhanXet || 'Thực hiện xuất sắc, đúng tiến độ và an toàn.'}"
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                  Báo cáo đang trong quá trình chờ Ban Tổ Chức kiểm tra và nghiệm thu thực địa.
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
                <button className="btn" onClick={() => setReviewingTask(null)}>Đóng</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 2. TAB: LỊCH CA & SỰ KIỆN THAM GIA - my-schedule
  // ═══════════════════════════════════════════════════════════════════════
  if (view === 'my-schedule') {
    return (
      <div className="curtain-reveal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
            <Calendar size={26} color="var(--spotlight)" /> Lịch Trình Ca Làm & Sự Kiện Tham Gia
          </h2>
          <div style={{ display: 'flex', gap: 8, background: 'rgba(255,255,255,0.06)', padding: 4, borderRadius: 8, border: '1px solid var(--border-color)' }}>
            <button
              onClick={() => setScheduleViewMode('WEEKLY_MATRIX')}
              className={`btn btn-sm ${scheduleViewMode === 'WEEKLY_MATRIX' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ fontSize: '0.82rem', fontWeight: 700 }}
            >
              📅 Ma Trận Tuần (Lịch làm việc)
            </button>
            <button
              onClick={() => setScheduleViewMode('TASK_LIST')}
              className={`btn btn-sm ${scheduleViewMode === 'TASK_LIST' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ fontSize: '0.82rem', fontWeight: 700 }}
            >
              📋 Danh Sách Nhiệm Vụ ({myTasks.length})
            </button>
          </div>
        </div>

        {scheduleViewMode === 'WEEKLY_MATRIX' ? (
          <StaffWeeklyScheduleView currentUser={currentUser} events={events} onUserUpdate={onUserUpdate} />
        ) : (
          <div className="panel" style={{ padding: 24 }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 20 }}>
              Lịch làm việc chi tiết theo từng mốc thời gian của bạn trong các dự án sự kiện.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {myTasks.map((t, idx) => (
                <div key={idx} style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  padding: '16px 20px', borderRadius: 12,
                  background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)'
                }}>
                  <div style={{
                    padding: '10px 16px', borderRadius: 10, textAlign: 'center',
                    background: 'rgba(2, 132, 199, 0.1)', border: '1px solid rgba(2, 132, 199, 0.3)'
                  }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--daylight)', fontWeight: 800 }}>THỜI HẠN</div>
                    <div style={{ fontSize: '1rem', fontWeight: 900, color: '#FFF' }}>
                      {formatTaskDateVN(t.startDate, t.deadline)} - {formatTaskDateVN(t.deadline, t.startDate)}
                    </div>
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: '#FFF' }}>{t.name}</div>
                    <div style={{ fontSize: '0.84rem', color: '#94A3B8', marginTop: 4 }}>
                      🎪 {t.eventTitle} • 📍 {t.eventLocation}
                    </div>
                  </div>

                  <div>
                    {renderStatusBadge(t.taskStatus || 'chua_bat_dau')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 3. TAB: BÁO CÁO TIẾN ĐỘ & NGHIỆM THU - my-reports
  // ═══════════════════════════════════════════════════════════════════════
  if (view === 'my-reports') {
    const reportedTasks = myTasks.filter(t => t.baoCaoHoanThanh);
    return (
      <div className="curtain-reveal">
        <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Award size={26} color="var(--daylight)" /> Báo Cáo Tiến Độ & Kết Quả Nghiệm Thu
        </h2>
        <div className="panel" style={{ padding: 24 }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 20 }}>
            Lịch sử toàn bộ các báo cáo hoàn thành nhiệm vụ bạn đã nộp và đánh giá nghiệm thu từ Ban Tổ Chức.
          </p>

          {reportedTasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              Chưa có báo cáo nào được nộp. Khi hoàn thành công việc ở tab "Việc của tôi", hãy bấm Nộp báo cáo.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {reportedTasks.map((t, idx) => (
                <div key={idx} style={{
                  padding: 18, borderRadius: 12,
                  background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--daylight)' }}>{t.name}</div>
                      <div style={{ fontSize: '0.82rem', color: '#94A3B8' }}>{t.eventTitle} • Nộp lúc: {t.baoCaoHoanThanh?.gioNop}</div>
                    </div>
                    {renderStatusBadge(t.taskStatus || 'chua_bat_dau')}
                  </div>

                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: 12, borderRadius: 8, fontSize: '0.88rem', color: '#E2E8F0', marginBottom: 10 }}>
                    <strong>Nội dung báo cáo:</strong> {t.baoCaoHoanThanh?.ketQua || t.baoCaoHoanThanh?.noiDung}
                  </div>

                  {t.xacNhanBaoCao && (
                    <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: '0.86rem', color: '#10B981' }}>
                        ⭐ Đánh giá: <strong>{'⭐'.repeat(t.xacNhanBaoCao.danhGia || 5)}</strong> • Nhận xét: "{t.xacNhanBaoCao.nhanXet}"
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Nghiệm thu: {t.xacNhanBaoCao.nguoiXacNhan} ({t.xacNhanBaoCao.gioXacNhan})
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 4. TAB: ĐIỂM DANH HIỆN TRƯỜNG - face-checkin
  // ═══════════════════════════════════════════════════════════════════════
  if (view === 'face-checkin') {
    return (
      <div className="curtain-reveal">
        <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <UserCheck size={26} color="var(--daylight)" /> Điểm Danh Ca Trực Hiện Trường
        </h2>
        <div className="panel" style={{ maxWidth: 640, margin: '0 auto', padding: 24 }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', textAlign: 'center', marginBottom: 20 }}>
            Điểm danh sinh trắc học Face ID khi vào và ra ca trực tại sự kiện theo đúng quy định.
          </p>
          <FaceCheckin eventId={events[0]?.id || 'EVT-01'} mode="A" />
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 5. TAB: GỬI YÊU CẦU NỘI BỘ - requests
  // ═══════════════════════════════════════════════════════════════════════
  if (view === 'requests') {
    return (
      <InternalRequestsSection currentUser={currentUser} />
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 6. TAB: SOÁT VÉ QR & CHECK-IN CỔNG - scanner
  // ═══════════════════════════════════════════════════════════════════════
  if (view === 'scanner') {
    return (
      <TicketScannerHub currentUser={currentUser} />
    );
  }

  // Mặc định fallback về việc của tôi
  return null;
}

// ═══════════════════════════════════════════════════════════════════════
// COMPONENT PHỤ TRỢ: GỬI YÊU CẦU NỘI BỘ
// ═══════════════════════════════════════════════════════════════════════
function InternalRequestsSection({ currentUser }) {
  const userId = currentUser?.id || currentUser?._id || currentUser?.username || 'user';
  const storageKey = `lumina_internal_requests_${userId}`;

  const [requests, setRequests] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return []; // Mặc định tài khoản mới không có đơn nghỉ phép nào
  });
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ type: 'Leave', subject: '', content: '', amount: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    const newReq = {
      id: `REQ-${Date.now().toString().slice(-4)}`,
      ...formData,
      amount: formData.amount ? Number(formData.amount) : null,
      status: 'Pending',
      createdAt: Date.now(),
      managerNote: ''
    };
    const nextList = [newReq, ...requests];
    setRequests(nextList);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextList));
    } catch (_) {}
    setShowModal(false);
    setFormData({ type: 'Leave', subject: '', content: '', amount: '' });
  };

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          <ClipboardList size={26} color="var(--daylight)" /> Yêu Cầu & Đề Xuất Nội Bộ
        </h2>
        <button className="btn" onClick={() => setShowModal(true)}>+ Tạo Đề Xuất Mới</button>
      </div>

      <div className="panel" style={{ padding: 22 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
              <th style={{ padding: 12, color: 'var(--text-muted)', fontSize: '0.86rem' }}>Ngày gửi</th>
              <th style={{ padding: 12, color: 'var(--text-muted)', fontSize: '0.86rem' }}>Loại đề xuất</th>
              <th style={{ padding: 12, color: 'var(--text-muted)', fontSize: '0.86rem' }}>Tiêu đề</th>
              <th style={{ padding: 12, color: 'var(--text-muted)', fontSize: '0.86rem' }}>Trạng thái</th>
              <th style={{ padding: 12, color: 'var(--text-muted)', fontSize: '0.86rem' }}>Ghi chú quản lý</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '2.4rem', marginBottom: 10 }}>📝</div>
                  <strong style={{ display: 'block', fontSize: '1rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                    Bạn chưa gửi yêu cầu hay đơn xin nghỉ phép nào
                  </strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Tài khoản mới tạo chưa có lịch sử đề xuất. Khi bạn cần xin nghỉ phép, nghỉ bù, tạm ứng hoặc đề xuất chi phí, hãy bấm <strong>"+ Tạo Đề Xuất Mới"</strong> ở góc trên bên phải.
                  </span>
                </td>
              </tr>
            ) : (
              requests.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: 12, fontSize: '0.86rem' }}>{new Date(r.createdAt).toLocaleDateString('vi-VN')}</td>
                  <td style={{ padding: 12, fontSize: '0.86rem', fontWeight: 600 }}>{r.type === 'Leave' ? 'Nghỉ phép / Nghỉ bù' : r.type === 'Advance' ? 'Tạm ứng' : 'Chi phí'}</td>
                  <td style={{ padding: 12, fontSize: '0.88rem', fontWeight: 700 }}>{r.subject}</td>
                  <td style={{ padding: 12 }}>
                    <span style={{
                      padding: '3px 10px', borderRadius: 6, fontSize: '0.78rem', fontWeight: 700,
                      background: r.status === 'Approved' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                      color: r.status === 'Approved' ? '#10B981' : '#F59E0B'
                    }}>
                      {r.status === 'Approved' ? '✅ Đã duyệt' : '⏳ Chờ duyệt'}
                    </span>
                  </td>
                  <td style={{ padding: 12, fontSize: '0.84rem', color: 'var(--text-muted)' }}>{r.managerNote || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <h3 style={{ margin: '0 0 16px' }}>Tạo Đề Xuất Mới</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Loại đề xuất</label>
                <select className="form-control" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                  <option value="Leave">Nghỉ phép / Nghỉ bù</option>
                  <option value="Advance">Tạm ứng công tác phí</option>
                  <option value="Expense">Thanh toán chi phí phát sinh</option>
                  <option value="Other">Đề xuất khác</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Tiêu đề</label>
                <input className="form-control" required value={formData.subject} onChange={e => setFormData({ ...formData, subject: e.target.value })} />
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Nội dung chi tiết</label>
                <textarea className="form-control" rows={3} required value={formData.content} onChange={e => setFormData({ ...formData, content: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn outline" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn">Gửi Đề Xuất</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// COMPONENT PHỤ TRỢ: SOÁT VÉ QR
// ═══════════════════════════════════════════════════════════════════════
function TicketScannerSection() {
  const [ticketId, setTicketId] = useState('');
  const [scanResult, setScanResult] = useState(null);

  const handleScan = (e) => {
    e.preventDefault();
    if (!ticketId.trim()) return;
    setScanResult({
      success: true,
      message: `Vé VIP # ${ticketId.trim().toUpperCase()} - Hợp lệ! Cổng số 2. Chào mừng quý khách!`
    });
  };

  return (
    <div className="curtain-reveal">
      <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Ticket size={26} color="var(--daylight)" /> Soát Vé Hiện Trường
      </h2>
      <div className="panel" style={{ maxWidth: 500, margin: '0 auto', textAlign: 'center', padding: 30 }}>
        <div style={{ width: 64, height: 64, borderRadius: 16, background: 'rgba(2, 132, 199, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <Ticket size={32} color="var(--daylight)" />
        </div>
        <h3 style={{ margin: '0 0 12px' }}>Nhập Mã Vé Hoặc Quét QR</h3>
        <form onSubmit={handleScan} style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <input className="form-control" placeholder="Nhập Ticket ID (ví dụ: VIP-001)..." value={ticketId} onChange={e => setTicketId(e.target.value)} required />
          <button type="submit" className="btn" style={{ padding: '10px 20px' }}>Soát vé</button>
        </form>

        {scanResult && (
          <div style={{ marginTop: 20, padding: 18, borderRadius: 12, background: 'rgba(16,185,129,0.15)', border: '1.5px solid #10B981', color: '#10B981' }}>
            <div style={{ fontSize: '2rem', marginBottom: 4 }}>✅</div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>VÉ HỢP LỆ</div>
            <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: '#FFF' }}>{scanResult.message}</p>
          </div>
        )}
      </div>
    </div>
  );
}
