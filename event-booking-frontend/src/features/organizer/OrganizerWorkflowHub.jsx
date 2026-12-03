import React, { useState, useEffect } from 'react';
import {
  Calendar, CheckCircle, Clock, AlertTriangle, Users, MapPin, Sparkles,
  FileText, CheckSquare, Building2, ShoppingBag, ArrowRight, ShieldCheck,
  RefreshCw, XCircle, Tag, Eye, Lock, CheckCircle2, DollarSign, Package,
  Wrench, UserCheck, Ticket, Search, AlertCircle, TrendingUp, Layers,
  ChevronRight, Award, Plus, Upload, Camera, HelpCircle, ShieldAlert,
  Printer, Send, FileDown
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import { resolveFileUrl } from '../../api/config';
import { notify } from '../../utils/luminaNotification';
import TaskAssignmentBoard from './TaskAssignmentBoard';
import LiveRundownAndChecklist from '../b2b/LiveRundownAndChecklist';
import SmartSeatingStudio from '../b2b/SmartSeatingStudio';
import ShiftManagementHub from '../shifts/ShiftManagementHub';
import StaffShiftStatusMonitor from './StaffShiftStatusMonitor';
import ProcurementWorkflow from '../../components/ProcurementWorkflow';
import FaceCheckin from '../../components/FaceCheckin';
import TicketScannerHub from '../../components/TicketScannerHub';
import IncidentManagement from '../../components/IncidentManagement';

// ══════════════════════════════════════════════════════════════════════════════
// 1. MỤC 1: VIỆC CỦA TÔI (MY TASKS & DASHBOARD)
// ══════════════════════════════════════════════════════════════════════════════
export function MyTasksDashboardView({ currentUser, events = [], setView }) {
  const [tasks, setTasks] = useState([
    { id: 'T-101', title: 'Khảo sát thực địa mặt bằng Sân Vận Động QK7', eventTitle: 'Siêu Nhạc Hội KOSMIK 2026', deadline: 'Hôm nay 15:00', priority: 'Cao', status: 'In_Progress' },
    { id: 'T-102', title: 'Hoàn thiện hồ sơ xin cấp phép biểu diễn Sở VHTT', eventTitle: 'Siêu Nhạc Hội KOSMIK 2026', deadline: 'Hôm nay 17:30', priority: 'Khẩn', status: 'Pending' },
    { id: 'T-103', title: 'Đối chiếu báo giá LED P3 từ 3 nhà cung cấp', eventTitle: 'Tech Innovation Summit 2026', deadline: 'Ngày mai', priority: 'Trung bình', status: 'Pending' },
    { id: 'T-104', title: 'Gửi bản vẽ mặt bằng khán phòng cho khách hàng duyệt', eventTitle: 'Tech Innovation Summit 2026', deadline: '10/11/2026', priority: 'Cao', status: 'Completed' }
  ]);

  const [pendingApprovals] = useState([
    { id: 'APP-01', type: 'Kế hoạch tổ chức', title: 'Kế hoạch KOSMIK 2026 (v2)', sentDate: '05/11/2026', target: 'Quản lý (Manager)', status: 'Chờ Quản lý duyệt' },
    { id: 'APP-02', type: 'Đơn mua hàng (PO)', title: 'PO-2026-003: Thuê âm thanh Line Array', sentDate: '06/11/2026', target: 'Kế toán & Quản lý', status: 'Chờ duyệt ngân sách' },
    { id: 'APP-03', type: 'Hồ sơ pháp lý', title: 'Giấy phép PCCC & trật tự an ninh', sentDate: '06/11/2026', target: 'Quản lý (Manager)', status: 'Chờ xác nhận pháp lý' }
  ]);

  const [alerts] = useState([
    { id: 'ALT-01', level: 'warning', message: 'Dự báo thời tiết cho sự kiện "Siêu Nhạc Hội KOSMIK 2026" (Ngày diễn: 15/11/2026 tại SVĐ QK7): Khả năng mưa rào 35% vào khung giờ tổng duyệt D-1 (cần chuẩn bị bạt phủ kỹ thuật cho hệ thống loa Line Array & màn LED).' },
    { id: 'ALT-02', level: 'danger', message: 'Điều kiện mở bán cho sự kiện "Siêu Nhạc Hội KOSMIK 2026": Chưa hoàn tất tải Giấy phép biểu diễn từ Sở VHTT. Nhân viên bán vé bị chặn đăng bài mở bán cho đến khi Quản lý xác nhận.' }
  ]);

  const assignedEvents = events.slice(0, 4);

  return (
    <div className="curtain-reveal">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckSquare color="var(--spotlight)" size={28} /> Việc Của Tôi
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Chào mừng <strong>{currentUser?.fullname || currentUser?.username}</strong> • Không gian làm việc cá nhân của Nhân viên tổ chức sự kiện
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <span className="badge" style={{ background: 'rgba(2, 132, 199, 0.15)', color: 'var(--spotlight)', padding: '8px 14px', borderRadius: 10, fontWeight: 700, fontSize: '0.85rem' }}>
            📅 {new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>
      </div>

      {/* 4 Thẻ KPI công việc */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 20 }}>
        <div className="placard" style={{ padding: 18 }}>
          <div className="placard-phase-bar" style={{ background: 'var(--spotlight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Sự Kiện Tôi Phụ Trách</div>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--spotlight)', margin: '4px 0' }}>{events.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Đang trong tiến trình vận hành</div>
        </div>

        <div className="placard" style={{ padding: 18 }}>
          <div className="placard-phase-bar" style={{ background: 'var(--warmlight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Việc Cần Làm Hôm Nay</div>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--warmlight)', margin: '4px 0' }}>
            {tasks.filter(t => t.status !== 'Completed').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Ưu tiên xử lý đúng deadline</div>
        </div>

        <div className="placard" style={{ padding: 18 }}>
          <div className="placard-phase-bar" style={{ background: 'var(--limelight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Chứng Từ Đang Chờ Duyệt</div>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--limelight)', margin: '4px 0' }}>{pendingApprovals.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Gửi Quản lý &amp; Kế toán thẩm định</div>
        </div>

        <div className="placard" style={{ padding: 18 }}>
          <div className="placard-phase-bar" style={{ background: '#EF4444' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Cảnh Báo &amp; Điều Kiện</div>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: '#EF4444', margin: '4px 0' }}>{alerts.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cần chú ý trước giờ G</div>
        </div>
      </div>

      {/* ══ BIỂU ĐỒ VẬN HÀNH & TIẾN ĐỘ SẴN SÀNG D-DAY ══ */}
      <div className="placard" style={{ padding: '20px 24px', marginBottom: 24, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(2, 132, 199, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--daylight)' }}>
              <TrendingUp size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                Biểu Đồ Vận Hành &amp; Mức Độ Sẵn Sàng D-Day
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Theo dõi thời gian thực tiến độ chuẩn bị sự kiện và phân bổ nhiệm vụ chuyên trách
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981' }} /> Hoàn thành tốt (&ge;80%)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#00F0FF' }} /> Đúng tiến độ (60-79%)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F59E0B' }} /> Cần chú ý (&lt;60%)
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1.1fr', gap: 24, alignItems: 'center' }}>
          {/* CỘT 1: BIỂU ĐỒ THANH TIẾN ĐỘ D-DAY TỪNG SỰ KIỆN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { title: 'Siêu Nhạc Hội KOSMIK 2026', dDay: 'D-4', score: 85, color: '#10B981', tasksDone: '18/21 việc' },
              { title: 'Vietnam Tech Innovation Summit 2026', dDay: 'D-12', score: 78, color: 'var(--daylight)', tasksDone: '14/18 việc' },
              { title: 'Đại Nhạc Hội Rock Hè: Saigon Rock Revival', dDay: 'D-25', score: 62, color: '#F59E0B', tasksDone: '9/15 việc' },
              { title: 'SMTOWN LIVE Vietnam 2026', dDay: 'D-40', score: 45, color: '#A855F7', tasksDone: '6/14 việc' }
            ].map((ev, idx) => (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, color: 'var(--text-headline)' }}>{ev.title}</span>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{ev.tasksDone}</span>
                    <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 6, background: `${ev.color}22`, color: ev.color, fontWeight: 800 }}>
                      {ev.dDay} • {ev.score}%
                    </span>
                  </div>
                </div>
                <div style={{ width: '100%', height: 9, background: 'rgba(255,255,255,0.06)', borderRadius: 6, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${ev.score}%`,
                      height: '100%',
                      background: `linear-gradient(90deg, ${ev.color}88, ${ev.color})`,
                      borderRadius: 6,
                      transition: 'width 0.5s'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* CỘT 2: BIỂU ĐỒ DONUT SVG PHÂN BỔ NHIỆM VỤ */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, padding: '10px 16px', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
            <div style={{ position: 'relative', width: 110, height: 110, flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                {/* Vòng nền */}
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.2" />
                {/* Hoàn thành (50%) */}
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#10B981" strokeWidth="3.2" strokeDasharray="50, 100" strokeDashoffset="0" />
                {/* Đang làm (30%) */}
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="var(--daylight)" strokeWidth="3.2" strokeDasharray="30, 100" strokeDashoffset="-50" />
                {/* Chờ duyệt (15%) */}
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#F59E0B" strokeWidth="3.2" strokeDasharray="15, 100" strokeDashoffset="-80" />
                {/* Quá hạn (5%) */}
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#EF4444" strokeWidth="3.2" strokeDasharray="5, 100" strokeDashoffset="-95" />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                <span style={{ fontSize: '1.15rem', fontWeight: 900, color: '#10B981' }}>88%</span>
                <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Đúng hạn</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: '#10B981' }} />
                <span>Hoàn thành: <strong>50%</strong> (16 việc)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: '#00F0FF' }} />
                <span>Đang xử lý: <strong>30%</strong> (10 việc)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: '#F59E0B' }} />
                <span>Chờ phê duyệt: <strong>15%</strong> (5 việc)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: '#EF4444' }} />
                <span>Cần xử lý gấp: <strong>5%</strong> (2 việc)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cảnh báo hệ thống nếu có */}
      {alerts.length > 0 && (
        <div style={{ marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {alerts.map(a => (
            <div key={a.id} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderRadius: 12,
              background: a.level === 'danger' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
              border: `1px solid ${a.level === 'danger' ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}`
            }}>
              <AlertTriangle size={20} color={a.level === 'danger' ? '#EF4444' : '#F59E0B'} />
              <div style={{ flex: 1, fontSize: '0.86rem', color: 'var(--text-headline)', fontWeight: 600 }}>
                {a.message}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bố cục 2 Cột: Sự kiện phụ trách & Việc cần làm hôm nay */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20 }}>
        {/* Cột Trái: Sự kiện tôi phụ trách */}
        <div className="placard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={18} color="var(--spotlight)" /> Sự Kiện Tôi Phụ Trách
            </h3>
            <button className="btn outline" style={{ padding: '4px 12px', fontSize: '0.78rem' }} onClick={() => setView('event-plans')}>
              Xem tất cả <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {assignedEvents.map(e => (
              <div key={e.id} style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', display: 'flex', gap: 14, alignItems: 'center' }}>
                <img src={e.coverImg || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400'} alt="" style={{ width: 72, height: 54, objectFit: 'cover', borderRadius: 8 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-headline)', marginBottom: 2 }}>{e.title}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>📅 {e.date} • 📍 {e.location}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                    <div style={{ flex: 1, height: 6, borderRadius: 10, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                      <div style={{ width: `${e.readinessScore || 70}%`, height: '100%', background: 'linear-gradient(90deg, var(--spotlight), var(--limelight))' }} />
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--spotlight)' }}>{e.readinessScore || 70}% sẵn sàng</span>
                  </div>
                </div>
                <button className="btn" style={{ padding: '6px 14px', fontSize: '0.78rem', whiteSpace: 'nowrap' }} onClick={() => setView('event-plans')}>
                  Vào việc
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Cột Phải: Việc cần làm hôm nay & Chứng từ chờ duyệt */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* To-do list */}
          <div className="placard">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckSquare size={17} color="var(--warmlight)" /> Việc Cần Làm Hôm Nay
              </h3>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{tasks.filter(t => t.status === 'Completed').length}/{tasks.length} xong</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tasks.map(t => (
                <div key={t.id} style={{
                  padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'flex-start', gap: 10
                }}>
                  <input
                    type="checkbox"
                    checked={t.status === 'Completed'}
                    onChange={() => setTasks(tasks.map(x => x.id === t.id ? { ...x, status: x.status === 'Completed' ? 'Pending' : 'Completed' } : x))}
                    style={{ marginTop: 3, cursor: 'pointer' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: 600, color: t.status === 'Completed' ? 'var(--text-muted)' : 'var(--text-headline)', textDecoration: t.status === 'Completed' ? 'line-through' : 'none' }}>
                      {t.title}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      {t.eventTitle} • <strong style={{ color: t.priority === 'Khẩn' ? '#EF4444' : 'var(--warmlight)' }}>{t.deadline}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chứng từ chờ duyệt */}
          <div className="placard">
            <h3 style={{ margin: '0 0 14px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={17} color="var(--limelight)" /> Chứng Từ &amp; Hồ Sơ Chờ Cấp Trên Duyệt
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pendingApprovals.map(p => (
                <div key={p.id} style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-headline)' }}>{p.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Gửi {p.target} • {p.sentDate}</div>
                  </div>
                  <span style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: 8, background: 'rgba(245,158,11,0.15)', color: '#F59E0B', fontWeight: 700 }}>
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 4. MỤC 4: BÁO GIÁ VÀ HỢP ĐỒNG (NT-07)
// ══════════════════════════════════════════════════════════════════════════════
export function QuotationsAndContractsView({
  currentUser,
  contracts = [],
  events = [],
  onLoadContracts,
  onOpenAiPlan,
  onSelectContract,
  onSetupModal,
  onNavigateToRequests,
  onNavigateToPlans
}) {
  const [activeTab, setActiveTab] = useState('CONTRACTS'); // 'CONTRACTS' | 'READY_EVENTS'

  const formatMoney = (v) => v ? v.toLocaleString('vi-VN') + ' ₫' : '—';
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('vi-VN') : '—';

  // Thống kê nhanh
  const approvedContracts = contracts.filter(c => c.status === 'Approved' || c.status === 'Deposited' || c.status === 'Paid');
  const pendingContracts = contracts.filter(c => c.status === 'Pending' || c.status === 'MemberConfirmed');
  const totalContractVal = contracts.reduce((sum, c) => sum + (c.totalAmount || 0), 0);

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileText color="var(--spotlight)" size={28} /> Báo Giá Và Hợp Đồng
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Tạo Báo giá từ kế hoạch chi tiết, soạn Hợp đồng với khách hàng, chốt mô hình bán vé và phối hợp Kế toán xác nhận cọc.
          </p>
        </div>
        <button className="btn outline" onClick={onLoadContracts}><RefreshCw size={16} /> Làm mới</button>
      </div>

      {/* Thẻ thống kê hợp đồng */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 20 }}>
        <div className="placard" style={{ padding: '16px 20px', borderLeft: '4px solid var(--spotlight)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Tổng số Hợp đồng quản lý</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-headline)', marginTop: 4 }}>
            {contracts.length} <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-muted)' }}>hợp đồng</span>
          </div>
        </div>
        <div className="placard" style={{ padding: '16px 20px', borderLeft: '4px solid #10B981' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Đã ký &amp; Xác nhận cọc</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10B981', marginTop: 4 }}>
            {approvedContracts.length} <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-muted)' }}>hiệu lực</span>
          </div>
        </div>
        <div className="placard" style={{ padding: '16px 20px', borderLeft: '4px solid #F59E0B' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Chờ đàm phán / Ký kết</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#F59E0B', marginTop: 4 }}>
            {pendingContracts.length} <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-muted)' }}>chờ xử lý</span>
          </div>
        </div>
        <div className="placard" style={{ padding: '16px 20px', borderLeft: '4px solid #8B5CF6' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Tổng giá trị ký kết</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--spotlight)', marginTop: 4 }}>
            {formatMoney(totalContractVal)}
          </div>
        </div>
      </div>

      {/* Banner quy tắc nghiệp vụ NT-07 */}
      <div style={{ padding: '14px 18px', borderRadius: 12, background: 'rgba(2, 132, 199, 0.06)', border: '1px solid rgba(2, 132, 199, 0.25)', marginBottom: 20, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <ShieldCheck size={22} color="var(--spotlight)" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--spotlight)' }}>Quy tắc bảo mật &amp; phân quyền NT-07:</strong> Báo giá gửi cho khách hàng tuyệt đối không chứa giá vốn nhập hàng (COGS) từ nhà cung cấp. Mô hình bán vé (A/B/C) sẽ được khóa cứng sau khi ký kết. Việc xác nhận tiền cọc thuộc thẩm quyền của Nhân viên Kế toán.
        </div>
      </div>

      {/* Tab chuyển đổi chế độ xem */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10 }}>
        <button
          type="button"
          className="btn"
          style={{
            padding: '8px 16px',
            fontSize: '0.85rem',
            background: activeTab === 'CONTRACTS' ? 'var(--spotlight)' : 'rgba(255,255,255,0.05)',
            color: activeTab === 'CONTRACTS' ? '#000' : 'var(--text-primary)',
            fontWeight: 700
          }}
          onClick={() => setActiveTab('CONTRACTS')}
        >
          <FileText size={15} style={{ marginRight: 6, verticalAlign: -2 }} />
          Hợp đồng dịch vụ ({contracts.length})
        </button>
        <button
          type="button"
          className="btn"
          style={{
            padding: '8px 16px',
            fontSize: '0.85rem',
            background: activeTab === 'READY_EVENTS' ? 'var(--spotlight)' : 'rgba(255,255,255,0.05)',
            color: activeTab === 'READY_EVENTS' ? '#000' : 'var(--text-primary)',
            fontWeight: 700
          }}
          onClick={() => setActiveTab('READY_EVENTS')}
        >
          <Sparkles size={15} style={{ marginRight: 6, verticalAlign: -2 }} />
          Sự kiện đang phụ trách ({events.length})
        </button>
      </div>

      {activeTab === 'CONTRACTS' ? (
        /* Danh sách hợp đồng */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {contracts.length === 0 ? (
            <div className="placard" style={{ textAlign: 'center', padding: 40 }}>
              <FileText size={48} color="var(--text-muted)" style={{ margin: '0 auto 14px' }} />
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-headline)', marginBottom: 6 }}>
                Chưa có hợp đồng nào được phân công tổ chức
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', maxWidth: 600, margin: '0 auto 18px', lineHeight: 1.6 }}>
                Hợp đồng dịch vụ sẽ tự động được tạo và phân công cho Nhân viên tổ chức sau khi Khách hàng/Doanh nghiệp gửi Yêu cầu tổ chức sự kiện (Bước 2: Yêu cầu từ đối tác) và Kế hoạch chi tiết được Quản lý duyệt nội bộ.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                {onNavigateToRequests && (
                  <button className="btn outline" onClick={onNavigateToRequests}>
                    Xem Yêu cầu từ đối tác
                  </button>
                )}
                {onNavigateToPlans && (
                  <button className="btn" style={{ background: 'var(--spotlight)', color: '#000', fontWeight: 700 }} onClick={onNavigateToPlans}>
                    Xem Kế hoạch tổ chức
                  </button>
                )}
              </div>
            </div>
          ) : (
            contracts.map(c => (
              <div key={c.id} className="placard" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 800 }}>
                      {c.proposalTitle || `Hợp đồng tổ chức #${c.id.slice(-6)}`}
                    </h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Ngày tạo: {formatDate(c.createdAt)} • Khách hàng ID: {c.memberId || 'Khách hàng'}
                    </div>
                  </div>
                  <span className="badge" style={{ background: c.status === 'Approved' || c.status === 'Deposited' || c.status === 'Paid' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)', color: c.status === 'Approved' || c.status === 'Deposited' || c.status === 'Paid' ? '#10B981' : '#F59E0B', fontWeight: 700 }}>
                    {c.status === 'Approved' ? '✓ Đã duyệt' : c.status === 'Deposited' ? '✓ Đã đặt cọc 30%' : c.status === 'Paid' ? '✓ Đã thanh toán đủ' : c.status}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Tổng giá trị hợp đồng: </span>
                    <strong style={{ fontSize: '1.15rem', color: 'var(--spotlight)' }}>{formatMoney(c.totalAmount)}</strong>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Lộ trình: Cọc Đợt 1 (30%) • Thanh toán Đợt 2 (50%) • Quyết toán Đợt 3 (20%)
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn outline" style={{ padding: '6px 14px', fontSize: '0.8rem' }} onClick={() => onOpenAiPlan(c)}>
                      <Sparkles size={14} /> AI Dự toán
                    </button>
                    <button className="btn outline" style={{ padding: '6px 14px', fontSize: '0.8rem' }} onClick={() => onSelectContract(c)}>
                      <Eye size={14} /> Xem HĐ chi tiết
                    </button>
                    {c.fileUrl && (
                      <a href={resolveFileUrl(c.fileUrl)} target="_blank" rel="noreferrer" className="btn outline" style={{ padding: '6px 14px', fontSize: '0.8rem', textDecoration: 'none' }}>
                        <FileText size={14} /> Tải bản in
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Danh sách sự kiện sẵn sàng ký kết */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {events.length === 0 ? (
            <div className="placard" style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>
              Chưa có sự kiện nào trong danh mục phụ trách.
            </div>
          ) : (
            events.map(ev => (
              <div key={ev.id} className="placard" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h4 style={{ margin: '0 0 4px', fontSize: '0.98rem', fontWeight: 800 }}>{ev.title}</h4>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Ngày tổ chức: {ev.date} • Địa điểm: {ev.location} • Quy mô: {ev.eventType}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="badge" style={{ fontSize: '0.75rem', background: 'rgba(2, 132, 199, 0.1)', color: 'var(--spotlight)' }}>
                    Trạng thái: {ev.status}
                  </span>
                  {onNavigateToPlans && (
                    <button className="btn outline" style={{ padding: '5px 12px', fontSize: '0.78rem' }} onClick={onNavigateToPlans}>
                      Mở Kế hoạch chi tiết &rarr;
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 5. MỤC 5: GIẤY PHÉP VÀ ĐIỀU KIỆN MỞ BÁN (NT-16, NT-17)
// ══════════════════════════════════════════════════════════════════════════════
export function PermitsAndReadinessView({ currentUser, events = [] }) {
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '');

  const [permits, setPermits] = useState([
    { id: 'PM-01', title: 'Giấy phép chấp thuận biểu diễn nghệ thuật (Sở VHTT)', authority: 'Sở Văn Hóa & Thể Thao TP.HCM', status: 'Approved', verifiedBy: 'Nguyễn Văn Quản Lý', fileUrl: '#' },
    { id: 'PM-02', title: 'Biên bản kiểm tra an toàn PCCC & Cứu nạn cứu hộ', authority: 'Công an PCCC Quận Phú Nhuận', status: 'Pending', verifiedBy: null, fileUrl: null },
    { id: 'PM-03', title: 'Hợp đồng thuê địa điểm & thỏa thuận an ninh trật tự', authority: 'Ban quản lý Sân Vận Động QK7', status: 'Approved', verifiedBy: 'Nguyễn Văn Quản Lý', fileUrl: '#' }
  ]);

  const [backendConditions, setBackendConditions] = useState([]);
  const [loadingGate, setLoadingGate] = useState(false);

  useEffect(() => {
    if (!selectedEventId) return;
    setLoadingGate(true);
    fetchGraphQL(`
      query KiemTraMoBan($eventId: ID!) {
        kiemTraDieuKienMoBan(eventId: $eventId) {
          ten
          dat
          lyDo
        }
      }
    `, { eventId: selectedEventId })
      .then(res => {
        if (res?.data?.kiemTraDieuKienMoBan) {
          setBackendConditions(res.data.kiemTraDieuKienMoBan);
        }
      })
      .catch(err => console.warn('Lỗi kiểm tra điều kiện mở bán:', err))
      .finally(() => setLoadingGate(false));
  }, [selectedEventId]);

  const isAllReady = backendConditions.length > 0 ? backendConditions.every(c => c.dat) : false;

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck color="var(--spotlight)" size={28} /> Giấy Phép &amp; Điều Kiện Mở Bán
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Tải văn bản pháp lý, chờ Quản lý xác nhận và kiểm tra xác nhận đủ điều kiện trước khi cho phép mở bán vé.
          </p>
        </div>
      </div>

      {/* BANNER CẢNH BÁO PHÂN QUYỀN CHẶN ĐĂNG BÀI BÁN VÉ */}
      <div style={{ padding: '16px 20px', borderRadius: 14, background: 'rgba(239,68,68,0.1)', border: '2px solid rgba(239,68,68,0.4)', marginBottom: 24, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
        <ShieldAlert size={26} color="#EF4444" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#EF4444', marginBottom: 4 }}>
            QUY TẮC PHÂN QUYỀN: NHÂN VIÊN TỔ CHỨC KHÔNG ĐƯỢC ĐĂNG BÀI BÁN VÉ
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Việc đăng bài truyền thông và mở bán vé công khai thuộc trách nhiệm của <strong>Nhân viên bán vé (Sales)</strong>.
            Nhân viên tổ chức chịu trách nhiệm chuẩn bị đầy đủ hồ sơ pháp lý và tích xác nhận đủ điều kiện mở bán.
            Nếu chưa hoàn tất điều kiện mở bán, hệ thống sẽ tự động khóa không cho Nhân viên bán vé đăng bài.
          </div>
        </div>
      </div>

      {/* Bộ chọn sự kiện */}
      {events.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Chọn sự kiện kiểm tra:</span>
          <select className="form-control" style={{ maxWidth: 360 }} value={selectedEventId} onChange={e => setSelectedEventId(e.target.value)}>
            {events.map(ev => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
          </select>
        </div>
      )}

      {/* 2 Khối */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Hồ sơ pháp lý */}
        <div className="placard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={18} color="var(--spotlight)" /> Hồ Sơ Pháp Lý Sự Kiện
            </h3>
            <button className="btn" style={{ padding: '6px 14px', fontSize: '0.8rem' }} onClick={() => notify.info('Vui lòng chọn tệp tài liệu PDF giấy phép từ thiết bị để lưu trữ vào hồ sơ số hóa.', {
              title: 'TẢI LÊN HỒ SƠ PHÁP LÝ',
              tag: 'GIẤY PHÉP & ĐIỀU KIỆN'
            })}>
              <Upload size={14} /> Tải văn bản
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {permits.map(p => (
              <div key={p.id} style={{ padding: 14, borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-headline)' }}>{p.title}</div>
                  <span className="badge" style={{ background: p.status === 'Approved' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)', color: p.status === 'Approved' ? '#10B981' : '#F59E0B' }}>
                    {p.status === 'Approved' ? '✅ Quản lý đã duyệt' : '⏳ Chờ Quản lý xác nhận'}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>Cơ quan: {p.authority}</div>
                {p.verifiedBy && <div style={{ fontSize: '0.75rem', color: 'var(--spotlight)', marginTop: 2 }}>Người xác nhận: {p.verifiedBy}</div>}
              </div>
            ))}
          </div>
        </div>

        {/* Điều kiện mở bán */}
        <div className="placard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckSquare size={18} color="var(--limelight)" /> Bảng Kiểm Tra Điều Kiện Mở Bán (Cổng SePay Mô Hình A)
            </h3>
            {loadingGate && <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Đang kiểm tra...</span>}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {backendConditions.length === 0 ? (
              <div style={{ padding: 14, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Đang tải danh sách điều kiện kiểm soát mở bán...
              </div>
            ) : (
              backendConditions.map((c, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 10, background: c.dat ? 'rgba(34,197,94,0.05)' : 'rgba(239,68,68,0.05)', border: `1px solid ${c.dat ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}` }}>
                  {c.dat ? (
                    <CheckCircle2 size={18} color="#22c55e" style={{ flexShrink: 0, marginTop: 2 }} />
                  ) : (
                    <XCircle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.86rem', color: c.dat ? 'var(--text-headline)' : '#ef4444', fontWeight: 600 }}>
                      {c.ten}
                    </div>
                    {c.lyDo && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {c.lyDo}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ padding: 14, borderRadius: 10, background: isAllReady ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', border: `1px solid ${isAllReady ? '#10B981' : '#EF4444'}`, textAlign: 'center' }}>
            <div style={{ fontWeight: 800, color: isAllReady ? '#10B981' : '#EF4444', fontSize: '0.95rem' }}>
              {isAllReady ? '✅ ĐÃ ĐỦ ĐIỀU KIỆN MỞ BÁN VÉ' : '⚠️ CHƯA ĐỦ ĐIỀU KIỆN — KHÓA CỔNG MỞ BÁN'}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {isAllReady ? 'Nhân viên bán vé (Sales) có thể tiến hành bấm nút mở bán vé công khai.' : 'Cần hoàn tất cấu hình thanh toán đối tác và hồ sơ pháp lý trước khi cấp quyền mở bán.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 6. MỤC 6: PHÂN CÔNG VÀ TIẾN ĐỘ
// ══════════════════════════════════════════════════════════════════════════════
export function AssignmentAndProgressView({ currentUser, events = [], staffList = [], onRefreshEvents, selectedEventId, onSelectEventId }) {
  const [activeTab, setActiveTab] = useState('TASKS'); // 'TASKS' | 'RUNDOWN' | 'SEATING' | 'SHIFTS'
  const matchedEvent = events.find(e => e.id === selectedEventId);
  const currentEventId = matchedEvent?.id || selectedEventId || events[0]?.id;
  const currentEventTitle = matchedEvent?.title || events[0]?.title;

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users color="var(--spotlight)" size={28} /> Phân Công Và Tiến Độ
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Phân công triển khai WBS, quản lý timeline và kịch bản chương trình, sơ đồ khu vực mặt bằng và đội ngũ sự kiện.
          </p>
        </div>
        {events.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface-panel)', border: '1px solid var(--border-default)', padding: '6px 12px', borderRadius: 10 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>Sự kiện đang chọn:</span>
            <select
              className="form-control"
              style={{ minWidth: 220, fontWeight: 800, height: 34, padding: '4px 10px', fontSize: '0.85rem' }}
              value={currentEventId || ''}
              onChange={(e) => onSelectEventId && onSelectEventId(e.target.value)}
            >
              {events.map(ev => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Banner quy tắc chặn */}
      <div style={{ padding: '12px 18px', borderRadius: 12, background: 'rgba(2, 132, 199, 0.08)', border: '1px solid rgba(2, 132, 199, 0.25)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
        <ShieldCheck size={22} color="var(--spotlight)" />
        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--spotlight)' }}>Quy tắc chặn triển khai:</strong> Phân công triển khai chỉ kích hoạt khi hồ sơ đã đạt trạng thái <strong>CLIENT_APPROVED</strong> (đối với sự kiện hợp đồng với khách) hoặc sự kiện tự sản xuất sau khi Quản lý duyệt nội bộ.
        </div>
      </div>

      {/* Tab Switcher */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10, flexWrap: 'wrap' }}>
        {[
          { id: 'TASKS', label: 'Bảng Phân Công Nhiệm Vụ (WBS)', icon: <Users size={16} /> },
          { id: 'RUNDOWN', label: 'Timeline & Kịch Bản Chương Trình', icon: <Clock size={16} /> },
          { id: 'SEATING', label: 'Sơ Đồ Khu Vực & Mặt Bằng', icon: <Layers size={16} /> },
          { id: 'SHIFTS', label: 'Lịch Làm Việc & Ca Trực', icon: <Calendar size={16} /> },
          { id: 'STAFF_MONITOR', label: '⚡ Tiến Độ Nhận Việc & Báo Cáo Ca', icon: <UserCheck size={16} /> }
        ].map(t => (
          <button
            key={t.id}
            className={`btn ${activeTab === t.id ? '' : 'outline'}`}
            style={{ padding: '8px 18px', fontSize: '0.85rem' }}
            onClick={() => setActiveTab(t.id)}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Render Component tương ứng */}
      {activeTab === 'TASKS' && (
        <TaskAssignmentBoard currentUser={currentUser} events={events} staffList={staffList} onRefreshEvents={onRefreshEvents} initialEventId={currentEventId} onSelectEventId={onSelectEventId} />
      )}
      {activeTab === 'RUNDOWN' && (
        <LiveRundownAndChecklist currentUser={currentUser} />
      )}
      {activeTab === 'SEATING' && (
        <SmartSeatingStudio currentUser={currentUser} />
      )}
      {activeTab === 'SHIFTS' && (
        <ShiftManagementHub currentUser={currentUser} eventId={currentEventId} eventTitle={currentEventTitle} />
      )}
      {activeTab === 'STAFF_MONITOR' && (
        <StaffShiftStatusMonitor currentUser={currentUser} events={events} defaultEventId={currentEventId} />
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 7. MỤC 7: MUA SẮM VÀ NHÀ CUNG CẤP (NT-09 ĐẾN NT-15)
// ══════════════════════════════════════════════════════════════════════════════
export function ProcurementSuppliersView({ currentUser }) {
  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingBag color="var(--spotlight)" size={28} /> Mua Sắm Và Nhà Cung Cấp
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Chuỗi cung ứng sự kiện: Yêu cầu mua hàng, thư hỏi giá, so sánh báo giá, đơn mua hàng (PO), nhận hàng và điều phối thiết bị.
          </p>
        </div>
      </div>

      {/* Banner quy tắc chặn nghiêm ngặt */}
      <div style={{ padding: '14px 18px', borderRadius: 12, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
        <AlertTriangle size={20} color="#EF4444" />
        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <strong style={{ color: '#EF4444' }}>Quy tắc kiểm soát nội bộ:</strong> Nhân viên tổ chức <strong>không tự duyệt đơn mua hàng (PO) của chính mình</strong> (PO phải gửi Kế toán kiểm tra ngân sách rồi Quản lý duyệt). Nhân viên tổ chức <strong>tuyệt đối không được nhập hóa đơn tài chính (AP) hoặc thực hiện thanh toán tiền</strong> (đây là nghiệp vụ độc quyền của Nhân viên Kế toán).
        </div>
      </div>

      {/* Tích hợp ProcurementWorkflow ở chế độ ORGANIZER */}
      <ProcurementWorkflow role="ORGANIZER" currentUser={currentUser} />
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// HÀM TIỆN ÍCH: IN / XUẤT BÁO CÁO VẬN HÀNH CHUẨN KHỔ A4 (PDF)
// ══════════════════════════════════════════════════════════════════════════════
function printOperationalReport({ docTitle, subtitle, event, reportCode, creatorName, items = [], note, reportType }) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    notify.warning('Trình duyệt đang chặn mở cửa sổ popup. Vui lòng cho phép popup để xem và in / lưu file PDF báo cáo nghiệp vụ!', {
      title: 'TRÌNH DUYỆT CHẶN POPUP',
      tag: 'BÁO CÁO VẬN HÀNH'
    });
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="utf-8" />
      <title>${docTitle} - ${event?.title || 'Sự Kiện'}</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; line-height: 1.5; font-size: 13px; margin: 0; padding: 24px; background: #fff; }
        .no-print-bar { background: #f1f5f9; padding: 12px 18px; border-radius: 8px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; border: 1px solid #cbd5e1; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2.5px solid #0f172a; padding-bottom: 14px; margin-bottom: 20px; }
        .company-name { font-size: 17px; font-weight: 900; letter-spacing: 0.5px; color: #0284c7; text-transform: uppercase; }
        .company-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
        .meta-right { text-align: right; font-size: 12px; }
        .meta-right strong { color: #0f172a; }
        .title { text-align: center; font-size: 19px; font-weight: 900; text-transform: uppercase; color: #0f172a; margin: 16px 0 4px; }
        .subtitle { text-align: center; font-style: italic; color: #64748b; font-size: 12.5px; margin-bottom: 20px; }
        .event-box { background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 14px 18px; margin-bottom: 22px; }
        .event-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; font-size: 13px; }
        .event-grid div strong { color: #334155; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12.5px; }
        th { background: #0f172a; color: #fff; padding: 10px 12px; border: 1px solid #0f172a; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.3px; }
        td { padding: 9px 12px; border: 1px solid #cbd5e1; }
        tr:nth-child(even) { background: #f8fafc; }
        .status-pass { color: #16a34a; font-weight: 800; }
        .status-fail { color: #dc2626; font-weight: 800; }
        .note-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 12px 16px; margin-bottom: 24px; font-size: 12.5px; }
        .rule-note { font-size: 11.5px; color: #64748b; font-style: italic; margin-bottom: 20px; }
        .signatures { display: grid; grid-template-columns: repeat(2, 1fr); text-align: center; margin-top: 36px; page-break-inside: avoid; }
        .sign-title { font-weight: 800; text-transform: uppercase; font-size: 12.5px; margin-bottom: 70px; color: #0f172a; }
        .sign-name { font-weight: 700; border-top: 1px dashed #94a3b8; display: inline-block; padding-top: 6px; min-width: 200px; color: #1e293b; }
        @media print {
          body { padding: 0; }
          .no-print-bar { display: none !important; }
        }
      </style>
    </head>
    <body>
      <div class="no-print-bar">
        <div>
          <strong>Bản xem trước in ấn & xuất PDF</strong> • Nhấn nút bên phải để xuất file PDF hoặc in ra giấy A4.
        </div>
        <button onclick="window.print()" style="background: #0284c7; color: #fff; border: none; padding: 8px 22px; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 14px;">
          🖨️ Xuất File PDF / In Ngay
        </button>
      </div>

      <div class="header">
        <div>
          <div class="company-name">LUMINA EVENT MANAGEMENT SYSTEM</div>
          <div class="company-sub">Hệ Thống Số Hóa &amp; Vận Hành Tổ Chức Sự Kiện Chuyên Nghiệp</div>
        </div>
        <div class="meta-right">
          <div>Mã biên bản: <strong>${reportCode || 'BB-2026-001'}</strong></div>
          <div>Ngày lập: <strong>${new Date().toLocaleDateString('vi-VN')}</strong></div>
          <div>Giờ xuất: <strong>${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</strong></div>
        </div>
      </div>

      <div class="title">${docTitle}</div>
      <div class="subtitle">${subtitle || 'Biên bản phục vụ đối soát, bàn giao và lưu trữ hồ sơ quản lý'}</div>

      <div class="event-box">
        <div class="event-grid">
          <div><strong>Tên sự kiện:</strong> ${event?.title || 'Siêu Nhạc Hội KOSMIK 2026'}</div>
          <div><strong>Mã sự kiện:</strong> ${event?.eventCode || 'KOSMIK26'}</div>
          <div><strong>Thời gian tổ chức:</strong> ${event?.date || '15/11/2026'}</div>
          <div><strong>Địa điểm tổ chức:</strong> ${event?.location || 'Sân Vận Động Quân Khu 7 (QK7)'}</div>
          <div><strong>Quy mô khách mời:</strong> ${(event?.venueCapacity || event?.expectedScale || 5000).toLocaleString('vi-VN')} khách</div>
          <div><strong>Người phụ trách:</strong> ${creatorName || 'Nhân viên tổ chức sự kiện'}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 40px; text-align: center;">STT</th>
            <th>Nội Dung Kiểm Tra / Nghiệm Thu Thực Địa</th>
            <th style="width: 120px; text-align: center;">Giai Đoạn</th>
            <th style="width: 140px; text-align: center;">Kết Quả Đánh Giá</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((it, idx) => `
            <tr>
              <td style="text-align: center;">${idx + 1}</td>
              <td style="font-weight: 500;">${it.item}</td>
              <td style="text-align: center;">${it.phase || 'Nghiệm thu'}</td>
              <td style="text-align: center;">
                <span class="${it.checked ? 'status-pass' : 'status-fail'}">
                  ${it.checked ? '✓ ĐẠT TIÊU CHUẨN' : '✗ CHƯA HOÀN THÀNH'}
                </span>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      ${note ? `
        <div class="note-box">
          <strong>Ý kiến đánh giá / Ghi chú hiện trường:</strong><br/>
          ${note}
        </div>
      ` : ''}

      <div class="rule-note">
        * Lưu ý pháp lý &amp; kiểm soát nội bộ: Biên bản này được tạo tự động từ hệ thống Lumina EMS và dùng làm căn cứ kỹ thuật để Quản lý (Manager) phê duyệt mở cổng sự kiện (READY) hoặc làm hồ sơ chốt sổ quyết toán P&amp;L với Kế toán.
      </div>

      <div class="signatures">
        <div>
          <div class="sign-title">Đại diện Kỹ thuật / Người lập biên bản</div>
          <div class="sign-name">${creatorName || 'Nhân viên tổ chức'}</div>
        </div>
        <div>
          <div class="sign-title">Đại diện Quản lý Phê duyệt (Manager)</div>
          <div class="sign-name">(Ký và ghi rõ họ tên)</div>
        </div>
      </div>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
  setTimeout(() => {
    printWindow.print();
  }, 400);
}

// ══════════════════════════════════════════════════════════════════════════════
// 8. MỤC 8: LẮP DỰNG VÀ NGÀY DIỄN (NT-18, NT-19)
// ══════════════════════════════════════════════════════════════════════════════
export function StagingAndEventDayView({ currentUser, events = [], selectedEventId: propEventId }) {
  const [activeTab, setActiveTab] = useState('CHECKLIST'); // 'CHECKLIST' | 'FACE_CHECKIN' | 'QR_SCANNER' | 'INCIDENTS'

  // Danh sách sự kiện khả dụng (kết nối trực tiếp từ database hoặc dữ liệu mẫu dự phòng)
  const availableEvents = events && events.length > 0 ? events : [
    { id: 'ev-kosmik-01', title: 'Siêu Nhạc Hội KOSMIK 2026', eventCode: 'KOSMIK26', date: '2026-11-15', location: 'Sân Vận Động Quân Khu 7 (QK7)', venueCapacity: 15000, status: 'Staging' },
    { id: 'ev-tech-02', title: 'Tech Innovation Summit 2026', eventCode: 'TECH2026', date: '2026-11-20', location: 'Trung Tâm Hội Nghị GEM Center', venueCapacity: 2000, status: 'Planning' },
    { id: 'ev-cyberv-03', title: 'CyberV AI Expo & Music Night', eventCode: 'CYBERV26', date: '2026-11-28', location: 'SECC Quận 7, TP.HCM', venueCapacity: 5000, status: 'Approved' }
  ];

  const [selectedEventId, setSelectedEventId] = useState(propEventId || availableEvents[0]?.id);

  useEffect(() => {
    if (propEventId) {
      setSelectedEventId(propEventId);
    }
  }, [propEventId]);

  const currentEvent = availableEvents.find(e => String(e.id) === String(selectedEventId)) || availableEvents[0];

  const [dDayChecklist, setDDayChecklist] = useState([
    { id: 'CK-01', phase: 'D-7', item: 'Kiểm tra kết cấu chịu lực sân khấu chính và giàn truss ánh sáng', checked: true },
    { id: 'CK-02', phase: 'D-7', item: 'Thử tải nguồn điện máy phát 100KVA và hệ thống chống sét', checked: true },
    { id: 'CK-03', phase: 'D-1', item: 'Kiểm tra cân chỉnh âm thanh line array và đo độ ồn dB quy định', checked: true },
    { id: 'CK-04', phase: 'D-1', item: 'Tổng duyệt kịch bản ánh sáng và đồng bộ hiệu ứng visual LED', checked: true },
    { id: 'CK-05', phase: 'D-1', item: 'Diễn tập sơ tán khẩn cấp và kiểm tra lối thoát hiểm hiện trường', checked: true },
    { id: 'CK-06', phase: 'D-Day', item: 'Kích hoạt cổng quét vé QR và camera điểm danh AI tại cửa đón khách', checked: false }
  ]);

  const [stagingNote, setStagingNote] = useState('Đã hoàn tất kiểm tra an toàn giàn truss và đo nguồn điện máy phát dự phòng 100KVA. Đạt chuẩn kỹ thuật trước giờ G.');

  const toggleCheck = (id) => {
    setDDayChecklist(dDayChecklist.map(c => c.id === id ? { ...c, checked: !c.checked } : c));
  };

  // Hàm xuất PDF báo cáo kỹ thuật hiện trường
  const handlePrintTechnicalReport = () => {
    printOperationalReport({
      docTitle: 'BIÊN BẢN KIỂM TRA KỸ THUẬT & AN TOÀN SÂN KHẤU',
      subtitle: `Báo cáo đánh giá checklist an toàn D-7 & D-1 phục vụ duyệt mở cổng sự kiện (READY)`,
      event: currentEvent,
      reportCode: `KT-${currentEvent?.eventCode || 'EV'}-${new Date().getMonth() + 1}`,
      creatorName: currentUser?.fullname || currentUser?.username || 'Nhân viên tổ chức sự kiện',
      items: dDayChecklist,
      note: stagingNote,
      reportType: 'TECHNICAL'
    });
  };

  // State quản lý Modal trình duyệt gửi Quản lý
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalNote, setApprovalNote] = useState('Gửi sếp duyệt giúp em biên bản kiểm tra kỹ thuật an toàn sân khấu này với ạ.');
  const [approvalUrgency, setApprovalUrgency] = useState('NORMAL');
  const [submitSuccessMessage, setSubmitSuccessMessage] = useState('');

  const handleOpenApprovalModal = () => {
    setShowApprovalModal(true);
    setSubmitSuccessMessage('');
  };

  const handleConfirmSubmitReport = () => {
    const passedCount = dDayChecklist.filter(x => x.checked).length;
    const totalCount = dDayChecklist.length;
    setShowApprovalModal(false);
    setSubmitSuccessMessage(`Đã gửi hồ sơ thành công sang Quản lý (Manager)! Lời nhắn: "${approvalNote}" (Đạt ${passedCount}/${totalCount} tiêu chuẩn an toàn).`);
  };

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles color="var(--spotlight)" size={28} /> Lắp Dựng Và Ngày Diễn
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Checklist kiểm tra kỹ thuật D-7 &amp; D-1, chỉ huy ngày diễn, điểm danh khuôn mặt nhân sự, soát vé QR và báo cáo sự cố hiện trường.
          </p>
        </div>
      </div>

      {/* Thông báo gửi thành công */}
      {submitSuccessMessage && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 10,
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid #10B981',
          color: '#10B981',
          fontSize: '0.88rem',
          fontWeight: 700,
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <span>🚀 {submitSuccessMessage}</span>
          <button className="btn outline" style={{ padding: '2px 8px', fontSize: '0.75rem' }} onClick={() => setSubmitSuccessMessage('')}>Đóng</button>
        </div>
      )}

      {/* ══ BỘ CHỌN SỰ KIỆN ĐANG VẬN HÀNH (EVENT SELECTOR HEADER BAR) ══ */}
      <div className="placard" style={{ padding: '14px 20px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, background: 'rgba(2, 132, 199, 0.03)', border: '1px solid rgba(2, 132, 199, 0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
            🎯 Chọn sự kiện vận hành:
          </label>
          <select
            className="form-control"
            style={{ minWidth: 320, fontWeight: 700, padding: '8px 14px', fontSize: '0.9rem', borderColor: 'var(--spotlight)' }}
            value={selectedEventId}
            onChange={e => setSelectedEventId(e.target.value)}
          >
            {availableEvents.map(ev => (
              <option key={ev.id} value={ev.id}>
                {ev.title} (Ngày: {ev.date} • Tại: {ev.location})
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 10, fontSize: '0.82rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: '#fff' }}>
            📅 Ngày diễn: <strong style={{ color: 'var(--warmlight)' }}>{currentEvent.date}</strong>
          </span>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: '#fff' }}>
            📍 Địa điểm: <strong style={{ color: 'var(--spotlight)' }}>{currentEvent.location}</strong>
          </span>
          <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981' }}>
            👥 Quy mô: <strong>{(currentEvent.venueCapacity || 2000).toLocaleString('vi-VN')} người</strong>
          </span>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10 }}>
        {[
          { id: 'CHECKLIST', label: 'Checklist D-7 & D-1', icon: <CheckSquare size={16} /> },
          { id: 'FACE_CHECKIN', label: 'Điểm Danh Khuôn Mặt AI', icon: <UserCheck size={16} /> },
          { id: 'QR_SCANNER', label: 'QR Soát Vé Hiện Trường', icon: <Ticket size={16} /> },
          { id: 'INCIDENTS', label: 'Sự Cố Hiện Trường & Quỹ Khẩn Cấp', icon: <AlertTriangle size={16} /> }
        ].map(t => (
          <button
            key={t.id}
            className={`btn ${activeTab === t.id ? '' : 'outline'}`}
            style={{ padding: '8px 18px', fontSize: '0.85rem' }}
            onClick={() => setActiveTab(t.id)}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Checklist D-7 và D-1 */}
      {activeTab === 'CHECKLIST' && (
        <div className="placard" style={{ maxWidth: 860, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                📋 Bảng Kiểm Tra Kỹ Thuật &amp; An Toàn Sân Khấu
              </h3>
              <div style={{ fontSize: '0.85rem', color: 'var(--spotlight)', marginTop: 4 }}>
                Áp dụng cho sự kiện: <strong>{currentEvent.title}</strong> • Địa điểm: <strong>{currentEvent.location}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn outline"
                style={{ padding: '7px 14px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6, borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
                onClick={handlePrintTechnicalReport}
              >
                <Printer size={15} /> In / Xuất File PDF
              </button>
              <button
                type="button"
                className="btn"
                style={{ padding: '7px 16px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6, background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800 }}
                onClick={handleOpenApprovalModal}
              >
                <Send size={15} /> Trình Quản Lý Duyệt
              </button>
            </div>
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
            Quy tắc: Toàn bộ các hạng mục an toàn phải được kiểm tra và đánh dấu hoàn tất trước khi chuyển sự kiện sang trạng thái Sẵn Sàng (READY).
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {dDayChecklist.map(c => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)' }}>
                <input
                  type="checkbox"
                  checked={c.checked}
                  onChange={() => toggleCheck(c.id)}
                  style={{ width: 18, height: 18, cursor: 'pointer', accentColor: '#10B981' }}
                />
                <span className="badge" style={{ background: 'rgba(2, 132, 199, 0.15)', color: 'var(--spotlight)', padding: '2px 8px', fontSize: '0.75rem', fontWeight: 700 }}>
                  {c.phase}
                </span>
                <span style={{ flex: 1, fontSize: '0.88rem', color: c.checked ? 'var(--text-headline)' : 'var(--text-muted)', fontWeight: c.checked ? 600 : 400 }}>
                  {c.item}
                </span>
                <span className="badge" style={{ background: c.checked ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)', color: c.checked ? '#10B981' : '#EF4444', fontSize: '0.75rem' }}>
                  {c.checked ? '✓ Đạt chuẩn' : 'Chưa đạt'}
                </span>
              </div>
            ))}
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
              📝 Ghi chú kiểm tra hiện trường &amp; ý kiến của Kỹ thuật viên trưởng:
            </label>
            <textarea
              className="form-control"
              rows={3}
              value={stagingNote}
              onChange={e => setStagingNote(e.target.value)}
              placeholder="Nhập ghi chú kỹ thuật..."
              style={{ fontSize: '0.85rem' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Đã kiểm tra: <strong style={{ color: '#10B981' }}>{dDayChecklist.filter(x => x.checked).length}</strong> / {dDayChecklist.length} hạng mục
            </span>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn outline" onClick={() => setSubmitSuccessMessage('Đã lưu nháp kết quả biên bản kiểm tra kỹ thuật vào hệ thống!')}>
                <CheckCircle size={15} /> Lưu Biên Bản Kỹ Thuật
              </button>
              <button
                className="btn"
                style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800 }}
                onClick={handleOpenApprovalModal}
              >
                <Send size={15} /> Gửi Báo Cáo Sang Quản Lý Duyệt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL ĐIỀN THÔNG TIN TRÌNH QUẢN LÝ DUYỆT BÁO CÁO KỸ THUẬT ── */}
      {showApprovalModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 540, width: '100%', padding: 24, borderRadius: 16, border: '1px solid var(--spotlight)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Send size={18} /> Trình Quản Lý Duyệt An Toàn Sân Khấu
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Sự kiện: <strong>{currentEvent.title}</strong>
                </div>
              </div>
              <button className="btn outline" style={{ padding: '4px 10px' }} onClick={() => setShowApprovalModal(false)}>✕</button>
            </div>

            <div style={{ background: 'rgba(2, 132, 199, 0.05)', padding: '12px 16px', borderRadius: 10, border: '1px solid rgba(2, 132, 199, 0.2)', marginBottom: 16, fontSize: '0.84rem' }}>
              <div>• <strong>Người gửi:</strong> {currentUser?.fullname || currentUser?.username || 'Nhân viên tổ chức'}</div>
              <div>• <strong>Người nhận:</strong> Quản lý phòng ban (Manager)</div>
              <div>• <strong>Tiến độ an toàn:</strong> {dDayChecklist.filter(x => x.checked).length}/{dDayChecklist.length} tiêu chuẩn đạt chuẩn</div>
            </div>

            <div className="form-group" style={{ marginBottom: 14 }}>
              <label style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-headline)', display: 'block', marginBottom: 6 }}>
                📝 Lời nhắn &amp; thông tin gửi sếp duyệt (*):
              </label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="VD: Gửi sếp duyệt giúp em biên bản kiểm tra kỹ thuật này ạ..."
                value={approvalNote}
                onChange={e => setApprovalNote(e.target.value)}
                style={{ width: '100%', fontSize: '0.88rem' }}
              />
            </div>

            {/* Gợi ý lời nhắn nhanh */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>💡 Gợi ý lời nhắn nhanh:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {[
                  'Gửi sếp duyệt giúp em với ạ.',
                  'Đã hoàn tất kiểm tra an toàn 100%, kính trình sếp phê duyệt.',
                  'Hạng mục kỹ thuật khẩn cấp trước giờ G, kính nhờ sếp duyệt sớm.'
                ].map((txt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn outline"
                    style={{ fontSize: '0.72rem', padding: '3px 8px', borderRadius: 6 }}
                    onClick={() => setApprovalNote(txt)}
                  >
                    {txt}
                  </button>
                ))}
              </div>
            </div>

            {/* Mức độ ưu tiên */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                Mức độ ưu tiên duyệt:
              </label>
              <div style={{ display: 'flex', gap: 14 }}>
                {[
                  { id: 'NORMAL', label: 'Bình thường' },
                  { id: 'HIGH', label: 'Ưu tiên cao' },
                  { id: 'URGENT', label: '⚡ Khẩn cấp' }
                ].map(u => (
                  <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="stagingUrgency"
                      checked={approvalUrgency === u.id}
                      onChange={() => setApprovalUrgency(u.id)}
                    />
                    <span style={{ color: approvalUrgency === u.id ? 'var(--spotlight)' : 'inherit', fontWeight: approvalUrgency === u.id ? 700 : 400 }}>
                      {u.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn outline" onClick={() => setShowApprovalModal(false)}>
                Hủy Bỏ
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800 }}
                onClick={handleConfirmSubmitReport}
              >
                <Send size={15} /> Gửi Quản Lý Phê Duyệt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Điểm danh khuôn mặt AI */}
      {activeTab === 'FACE_CHECKIN' && (
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div className="placard" style={{ padding: 24 }}>
            <h3 style={{ margin: '0 0 6px', textAlign: 'center', fontSize: '1.05rem' }}>
              👤 Điểm Danh Nhân Sự Bằng Camera AI &amp; Định Vị GPS
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginBottom: 16 }}>
              Sự kiện: <strong style={{ color: 'var(--spotlight)' }}>{currentEvent.title}</strong> tại <strong style={{ color: '#fff' }}>{currentEvent.location}</strong>
            </p>
            <FaceCheckin eventId={currentEvent.id || 'all'} mode="A" />
          </div>
        </div>
      )}

      {/* Tab 3: QR Soát vé hiện trường */}
      {activeTab === 'QR_SCANNER' && (
        <TicketScannerHub currentUser={currentUser} />
      )}

      {/* Tab 4: Báo cáo sự cố onsite & Quỹ khẩn cấp */}
      {activeTab === 'INCIDENTS' && (
        <div>
          <div style={{ padding: '12px 18px', borderRadius: 12, background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', marginBottom: 20 }}>
            <strong style={{ color: '#F59E0B' }}>Quy tắc Quỹ khẩn cấp:</strong> Nhân viên tổ chức có quyền tạo đề nghị cấp kinh phí xử lý sự cố hiện trường cho sự kiện <strong>{currentEvent.title}</strong>; tuy nhiên quyết định xuất quỹ khẩn cấp bắt buộc phải do <strong>Quản lý (Manager)</strong> phê duyệt.
          </div>
          <IncidentManagement currentUser={currentUser} />
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 9. MỤC 9: NGHIỆM THU VÀ TỔNG KẾT
// ══════════════════════════════════════════════════════════════════════════════
export function HandoverAndSummaryView({ currentUser, events = [], selectedEventId: propEventId }) {
  const [activeTab, setActiveTab] = useState('HANDOVER'); // 'HANDOVER' | 'CLIENT_ACCEPTANCE' | 'LESSONS_LEARNED'

  // Danh sách sự kiện khả dụng
  const availableEvents = events && events.length > 0 ? events : [
    { id: 'ev-kosmik-01', title: 'Siêu Nhạc Hội KOSMIK 2026', eventCode: 'KOSMIK26', date: '2026-11-15', location: 'Sân Vận Động Quân Khu 7 (QK7)', venueCapacity: 15000, status: 'Staging' },
    { id: 'ev-tech-02', title: 'Tech Innovation Summit 2026', eventCode: 'TECH2026', date: '2026-11-20', location: 'Trung Tâm Hội Nghị GEM Center', venueCapacity: 2000, status: 'Planning' },
    { id: 'ev-cyberv-03', title: 'CyberV AI Expo & Music Night', eventCode: 'CYBERV26', date: '2026-11-28', location: 'SECC Quận 7, TP.HCM', venueCapacity: 5000, status: 'Approved' }
  ];

  const [selectedEventId, setSelectedEventId] = useState(propEventId || availableEvents[0]?.id);

  useEffect(() => {
    if (propEventId) {
      setSelectedEventId(propEventId);
    }
  }, [propEventId]);

  const currentEvent = availableEvents.find(e => String(e.id) === String(selectedEventId)) || availableEvents[0];

  const [handoverItems, setHandoverItems] = useState([
    { id: 1, item: 'Mặt bằng sân khấu và khán phòng đã hoàn trả nguyên trạng, sạch sẽ', checked: true },
    { id: 2, item: 'Thiết bị âm thanh, ánh sáng, màn hình LED đã tháo dỡ và kiểm kê đầy đủ vào kho', checked: true },
    { id: 3, item: 'Khu vực ẩm thực F&B đã dọn dẹp và xác nhận số lượng thực tế đã phục vụ', checked: true },
    { id: 4, item: 'Không có hư hỏng tài sản địa điểm; bảo đảm an toàn phòng cháy chữa cháy', checked: true }
  ]);

  const [clientSignNote, setClientSignNote] = useState('Đại diện khách hàng đã nghiệm thu đạt chất lượng biểu diễn, đúng tiến độ và hài lòng về dịch vụ.');

  // Modal trình hồ sơ nghiệm thu
  const [showHandoverModal, setShowHandoverModal] = useState(false);
  const [handoverNote, setHandoverNote] = useState('Gửi sếp và kế toán duyệt giúp em biên bản bàn giao hoàn trả mặt bằng và nghiệm thu dịch vụ này với ạ.');
  const [handoverSuccessMsg, setHandoverSuccessMsg] = useState('');

  // Hàm xuất PDF biên bản bàn giao & nghiệm thu
  const handlePrintHandoverReport = () => {
    printOperationalReport({
      docTitle: 'BIÊN BẢN BÀN GIAO MẶT BẰNG & NGHIỆM THU DỊCH VỤ',
      subtitle: `Biên bản hoàn trả hiện trường và nghiệm thu chất lượng dịch vụ với khách hàng`,
      event: currentEvent,
      reportCode: `NT-${currentEvent?.eventCode || 'EV'}-${new Date().getMonth() + 1}`,
      creatorName: currentUser?.fullname || currentUser?.username || 'Nhân viên tổ chức sự kiện',
      items: handoverItems,
      note: clientSignNote,
      reportType: 'HANDOVER'
    });
  };

  const handleConfirmSubmitHandover = () => {
    setShowHandoverModal(false);
    setHandoverSuccessMsg(`Đã trình hồ sơ nghiệm thu lên Quản lý (Manager) & Kế toán (Accountant) thành công! Lời nhắn: "${handoverNote}". Hồ sơ đang chờ kiểm duyệt quyết toán P&L.`);
  };

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Award color="var(--spotlight)" size={28} /> Nghiệm Thu Và Tổng Kết
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Bàn giao mặt bằng, nghiệm thu thanh lý với khách hàng, báo cáo tổng kết và tổng hợp bài học kinh nghiệm AI.
          </p>
        </div>
      </div>

      {/* Thông báo trình duyệt thành công */}
      {handoverSuccessMsg && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 10,
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid #10B981',
          color: '#10B981',
          fontSize: '0.88rem',
          fontWeight: 700,
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <span>🚀 {handoverSuccessMsg}</span>
          <button className="btn outline" style={{ padding: '2px 8px', fontSize: '0.75rem' }} onClick={() => setHandoverSuccessMsg('')}>Đóng</button>
        </div>
      )}

      {/* ══ BỘ CHỌN SỰ KIỆN ĐANG NGHIỆM THU ══ */}
      <div className="placard" style={{ padding: '14px 20px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, background: 'rgba(2, 132, 199, 0.03)', border: '1px solid rgba(2, 132, 199, 0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
            🎯 Chọn sự kiện nghiệm thu:
          </label>
          <select
            className="form-control"
            style={{ minWidth: 320, fontWeight: 700, padding: '8px 14px', fontSize: '0.9rem', borderColor: 'var(--spotlight)' }}
            value={selectedEventId}
            onChange={e => setSelectedEventId(e.target.value)}
          >
            {availableEvents.map(ev => (
              <option key={ev.id} value={ev.id}>
                {ev.title} (Ngày: {ev.date} • Tại: {ev.location})
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 10, fontSize: '0.82rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: '#fff' }}>
            📅 Ngày diễn: <strong style={{ color: 'var(--warmlight)' }}>{currentEvent.date}</strong>
          </span>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: '#fff' }}>
            📍 Địa điểm: <strong style={{ color: 'var(--spotlight)' }}>{currentEvent.location}</strong>
          </span>
          <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981' }}>
            👥 Quy mô: <strong>{(currentEvent.venueCapacity || 2000).toLocaleString('vi-VN')} người</strong>
          </span>
        </div>
      </div>

      {/* BANNER CẢNH BÁO: KHÔNG TỰ ĐÓNG SỰ KIỆN */}
      <div style={{ padding: '14px 18px', borderRadius: 12, background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
        <ShieldCheck size={22} color="#3B82F6" />
        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <strong style={{ color: '#3B82F6' }}>Quy tắc chốt sổ &amp; đóng sự kiện:</strong> Nhân viên tổ chức chuẩn bị hồ sơ nghiệm thu hiện trường và biên bản với khách hàng. <strong>Nhân viên không tự đóng sự kiện</strong>; quyền Quyết toán P&amp;L A/B/C và đóng sự kiện (chuyển sang chế độ Read-Only) thuộc thẩm quyền của <strong>Quản lý (Manager) và Kế toán (Accountant)</strong>.
        </div>
      </div>

      {/* Tabs Switcher */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10 }}>
        {[
          { id: 'HANDOVER', label: 'Bàn Giao Mặt Bằng Hiện Trường', icon: <CheckSquare size={16} /> },
          { id: 'CLIENT_ACCEPTANCE', label: 'Nghiệm Thu Với Khách Hàng', icon: <Award size={16} /> },
          { id: 'LESSONS_LEARNED', label: 'Bài Học Kinh Nghiệm AI (Từ Số Liệu Thật)', icon: <Sparkles size={16} /> }
        ].map(t => (
          <button
            key={t.id}
            className={`btn ${activeTab === t.id ? '' : 'outline'}`}
            style={{ padding: '8px 18px', fontSize: '0.85rem' }}
            onClick={() => setActiveTab(t.id)}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Bàn giao mặt bằng */}
      {activeTab === 'HANDOVER' && (
        <div className="placard" style={{ maxWidth: 840, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-headline)' }}>
                📋 Biên Bản Bàn Giao Mặt Bằng &amp; Hoàn Trả Hiện Trường
              </h3>
              <div style={{ fontSize: '0.85rem', color: 'var(--spotlight)', marginTop: 4 }}>
                Sự kiện: <strong>{currentEvent.title}</strong> • Địa điểm: <strong>{currentEvent.location}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn outline"
                style={{ padding: '7px 14px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6, borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
                onClick={handlePrintHandoverReport}
              >
                <Printer size={15} /> In / Xuất File PDF
              </button>
              <button
                type="button"
                className="btn"
                style={{ padding: '7px 16px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6, background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800 }}
                onClick={() => setShowHandoverModal(true)}
              >
                <Send size={15} /> Trình Quản Lý &amp; Kế Toán
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
            {handoverItems.map(h => (
              <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)' }}>
                <input
                  type="checkbox"
                  checked={h.checked}
                  onChange={() => setHandoverItems(handoverItems.map(x => x.id === h.id ? { ...x, checked: !x.checked } : x))}
                  style={{ width: 18, height: 18, cursor: 'pointer', accentColor: '#10B981' }}
                />
                <span style={{ fontSize: '0.88rem', color: 'var(--text-headline)', flex: 1 }}>{h.item}</span>
                <span className="badge" style={{ background: h.checked ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)', color: h.checked ? '#10B981' : '#EF4444', fontSize: '0.75rem' }}>
                  {h.checked ? '✓ Đạt chuẩn' : 'Chưa đạt'}
                </span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Tiến độ bàn giao: <strong style={{ color: '#10B981' }}>{handoverItems.filter(x => x.checked).length}</strong> / {handoverItems.length} hạng mục
            </span>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn outline" onClick={() => setHandoverSuccessMsg('Đã lưu kết quả biên bản bàn giao mặt bằng!')}>
                <CheckCircle size={16} /> Lưu Biên Bản
              </button>
              <button className="btn" style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800 }} onClick={() => setShowHandoverModal(true)}>
                <Send size={15} /> Trình Quản Lý &amp; Kế Toán Duyệt Đóng Sự Kiện
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Nghiệm thu với khách hàng */}
      {activeTab === 'CLIENT_ACCEPTANCE' && (
        <div className="placard" style={{ maxWidth: 840, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-headline)' }}>
                🤝 Biên Bản Nghiệm Thu Dịch Vụ Với Khách Hàng
              </h3>
              <div style={{ fontSize: '0.85rem', color: 'var(--spotlight)', marginTop: 4 }}>
                Sự kiện: <strong>{currentEvent.title}</strong> • Ngày diễn: <strong>{currentEvent.date}</strong>
              </div>
            </div>

            <button
              type="button"
              className="btn outline"
              style={{ padding: '7px 14px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6, borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
              onClick={handlePrintHandoverReport}
            >
              <Printer size={15} /> In / Xuất File PDF
            </button>
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
            Xác nhận chất lượng chương trình biểu diễn và các hạng mục theo hợp đồng với khách hàng.
          </p>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
              Ý kiến đánh giá &amp; xác nhận của đại diện khách hàng:
            </label>
            <textarea
              className="form-control"
              rows={4}
              value={clientSignNote}
              onChange={e => setClientSignNote(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button className="btn outline" onClick={() => setHandoverSuccessMsg('Đã lưu ý kiến đánh giá nghiệm thu vào hệ thống!')}>
              <CheckCircle size={16} /> Lưu Đánh Giá
            </button>
            <button className="btn" style={{ background: 'linear-gradient(135deg, #059669, #047857)', color: '#FFFFFF', fontWeight: 800 }} onClick={() => {
              setHandoverSuccessMsg('Đã ký biên bản nghiệm thu dịch vụ với khách hàng và chuyển giao cho Kế toán xuất hóa đơn thanh lý hợp đồng!');
            }}>
              <Award size={16} /> Ký Nghiệm Thu Dịch Vụ
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Bài học kinh nghiệm AI */}
      {activeTab === 'LESSONS_LEARNED' && (
        <div className="placard" style={{ maxWidth: 840, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Sparkles size={24} color="var(--spotlight)" />
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Bài Học Kinh Nghiệm AI Đúc Kết Từ Số Liệu Thật</h3>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Phân tích chuyên sâu cho sự kiện: <strong>{currentEvent.title}</strong></div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ padding: 16, borderRadius: 12, background: 'rgba(2, 132, 199, 0.05)', border: '1px solid rgba(2, 132, 199, 0.2)' }}>
              <div style={{ fontWeight: 700, color: 'var(--spotlight)', marginBottom: 6 }}>🎯 Về Điều Phối Thiết Bị &amp; Khảo Sát Địa Điểm:</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Thời gian lắp dựng giàn truss sân khấu cần thêm 2 giờ dự phòng do lối vào xe tải sân vận động hẹp. Lần tổ chức sau cần khảo sát luồng xe trước D-3.
              </div>
            </div>
            <div style={{ padding: 16, borderRadius: 12, background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <div style={{ fontWeight: 700, color: 'var(--limelight)', marginBottom: 6 }}>💵 Về Dự Toán Ngân Sách &amp; Mua Sắm:</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                So sánh giá 3 nhà cung cấp LED P3 giúp tiết kiệm 12% so với ngân sách ước tính ban đầu. Hạng mục F&B kiểm soát tốt, tỷ lệ hao hụt &lt; 3%.
              </div>
            </div>
            <div style={{ padding: 16, borderRadius: 12, background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.2)' }}>
              <div style={{ fontWeight: 700, color: 'var(--warmlight)', marginBottom: 6 }}>🎫 Về Soát Vé &amp; Điểm Danh Nhân Sự Hiện Trường:</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Cổng check-in QR và camera nhận diện đạt tốc độ 1.8 giây/lượt, không xảy ra ùn tắc tại cửa soát vé VIP.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL ĐIỀN THÔNG TIN TRÌNH QUẢN LÝ & KẾ TOÁN DUYỆT NGHIỆM THU ── */}
      {showHandoverModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 540, width: '100%', padding: 24, borderRadius: 16, border: '1px solid var(--spotlight)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Send size={18} /> Trình Quản Lý &amp; Kế Toán Duyệt Nghiệm Thu
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Sự kiện: <strong>{currentEvent.title}</strong>
                </div>
              </div>
              <button className="btn outline" style={{ padding: '4px 10px' }} onClick={() => setShowHandoverModal(false)}>✕</button>
            </div>

            <div style={{ background: 'rgba(2, 132, 199, 0.05)', padding: '12px 16px', borderRadius: 10, border: '1px solid rgba(2, 132, 199, 0.2)', marginBottom: 16, fontSize: '0.84rem' }}>
              <div>• <strong>Người gửi:</strong> {currentUser?.fullname || currentUser?.username || 'Nhân viên tổ chức'}</div>
              <div>• <strong>Người nhận duyệt:</strong> Quản lý (Manager) &amp; Kế toán (Accountant)</div>
              <div>• <strong>Tiến độ hoàn trả:</strong> {handoverItems.filter(x => x.checked).length}/{handoverItems.length} hạng mục bàn giao sạch sẽ</div>
            </div>

            <div className="form-group" style={{ marginBottom: 14 }}>
              <label style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-headline)', display: 'block', marginBottom: 6 }}>
                📝 Lời nhắn &amp; thông tin gửi sếp duyệt (*):
              </label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="VD: Gửi sếp và kế toán duyệt giúp em biên bản nghiệm thu này ạ..."
                value={handoverNote}
                onChange={e => setHandoverNote(e.target.value)}
                style={{ width: '100%', fontSize: '0.88rem' }}
              />
            </div>

            {/* Gợi ý lời nhắn nhanh */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>💡 Gợi ý lời nhắn nhanh:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {[
                  'Gửi sếp và kế toán duyệt giúp em với ạ.',
                  'Mặt bằng đã hoàn trả nguyên trạng, kính trình sếp phê duyệt đóng sự kiện.',
                  'Đã nghiệm thu khách hàng hài lòng 100%, kính chuyển sếp và kế toán.'
                ].map((txt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn outline"
                    style={{ fontSize: '0.72rem', padding: '3px 8px', borderRadius: 6 }}
                    onClick={() => setHandoverNote(txt)}
                  >
                    {txt}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn outline" onClick={() => setShowHandoverModal(false)}>
                Hủy Bỏ
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800 }}
                onClick={handleConfirmSubmitHandover}
              >
                <Send size={15} /> Gửi Quản Lý &amp; Kế Toán
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// QR SCANNER COMPONENT (DÙNG TRONG NGÀY DIỄN)
// ══════════════════════════════════════════════════════════════════════════════
function OrganizerQRScannerComponent() {
  const [ticketId, setTicketId] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!ticketId.trim()) return;
    setLoading(true);
    try {
      const res = await fetchGraphQL(
        `mutation VerifyQR($tId: ID!) { verifyTicketCheckin(ticketId: $tId, otp: "onsite") { success message } }`,
        { tId: ticketId.trim() }
      );
      setScanResult(res.verifyTicketCheckin);
    } catch (err) {
      setScanResult({ success: false, message: err.message });
    }
    setLoading(false);
  };

  return (
    <div className="placard" style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center', padding: 28 }}>
      <div style={{ width: 72, height: 72, borderRadius: 20, background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.2), rgba(255,0,229,0.15))', border: '1px solid rgba(2, 132, 199, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
        <Ticket size={36} color="var(--spotlight)" />
      </div>

      <form onSubmit={handleScan} style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <input
          className="form-control"
          style={{ flex: 1, fontSize: '0.95rem' }}
          placeholder="Nhập Ticket ID hoặc quét mã QR..."
          value={ticketId}
          onChange={e => setTicketId(e.target.value)}
          required
          autoFocus
        />
        <button type="submit" className="btn" style={{ padding: '12px 20px', whiteSpace: 'nowrap' }} disabled={loading}>
          <Search size={16} /> {loading ? 'Đang kiểm tra...' : 'Soát vé'}
        </button>
      </form>

      {scanResult && (
        <div style={{ marginTop: 24, padding: 20, borderRadius: 14, background: scanResult.success ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', border: `2px solid ${scanResult.success ? '#10B981' : '#EF4444'}` }}>
          <div style={{ fontSize: '3rem', marginBottom: 6 }}>{scanResult.success ? '✅' : '❌'}</div>
          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: scanResult.success ? '#10B981' : '#EF4444' }}>
            {scanResult.success ? 'HỢP LỆ — CHECK-IN THÀNH CÔNG' : 'VÉ KHÔNG HỢP LỆ HOẶC ĐÃ CHECK-IN'}
          </div>
          <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 6 }}>
            {scanResult.message}
          </div>
          <button
            className="btn outline"
            style={{ marginTop: 14, padding: '6px 16px', fontSize: '0.8rem' }}
            onClick={() => { setTicketId(''); setScanResult(null); }}
          >
            Tiếp tục soát vé khác
          </button>
        </div>
      )}
    </div>
  );
}

