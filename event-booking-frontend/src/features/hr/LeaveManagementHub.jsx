import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import {
  FileText, Calendar, Clock, CheckCircle, XCircle, AlertTriangle,
  Plus, Users, Search, RefreshCw, ShieldAlert, Sliders, Check
} from 'lucide-react';

export default function LeaveManagementHub({ currentUser }) {
  const [activeTab, setActiveTab] = useState('requests'); // 'requests' | 'balance' | 'holidays' | 'config'
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  // Modal nộp đơn xin nghỉ phép
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState({
    leaveType: 'ANNUAL',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString().split('T')[0],
    totalDays: 2,
    reason: 'Việc gia đình',
    documents: ['/documents/don_xin_phep.pdf']
  });

  // Nhân viên mẫu tính số dư phép tỷ lệ
  const [tenureMonths, setTenureMonths] = useState(7);
  const [baseAnnualDays, setBaseAnnualDays] = useState(12);

  // Danh mục ngày lễ trong năm (Cấu hình)
  const [holidays, setHolidays] = useState([
    { date: '2026-01-01', name: 'Tết Dương Lịch', multiplier: 3.0, isSwapped: false },
    { date: '2026-02-17', name: 'Tết Nguyên Đán (Mùng 1)', multiplier: 3.0, isSwapped: false },
    { date: '2026-04-26', name: 'Giỗ Tổ Hùng Vương (10/3 AL)', multiplier: 3.0, isSwapped: false },
    { date: '2026-04-30', name: 'Ngày Giải Phóng Miền Nam', multiplier: 3.0, isSwapped: false },
    { date: '2026-05-01', name: 'Ngày Quốc Tế Lao Động', multiplier: 3.0, isSwapped: false },
    { date: '2026-09-02', name: 'Ngày Quốc Khánh', multiplier: 3.0, isSwapped: false }
  ]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetLeaves {
          getLeaveRequests {
            id employeeId employeeName department leaveType startDate endDate totalDays
            reason documents isMajorEventCollisionWarning status leadApprovedByName hrApprovedByName
            collidingShifts { shiftId shiftName shiftDate eventTitle }
            suggestedReplacements { staffId staffName phone trustScore }
          }
        }
      `);
      if (res?.getLeaveRequests) setLeaveRequests(res.getLeaveRequests);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Tính số dư ngày phép theo tỷ lệ thâm niên
  const calculatedBalance = Math.round((tenureMonths / 12) * baseAnnualDays);

  // Nộp đơn nghỉ phép
  const handleApplyLeave = async (e) => {
    e.preventDefault();
    try {
      const res = await fetchGraphQL(`
        mutation ApplyLeave($input: LeaveRequestInput!) {
          submitLeaveRequest(input: $input) {
            leave {
              id
              employeeName
              status
            }
            warning
          }
        }
      `, {
        input: {
          employeeId: currentUser?.id || currentUser?._id,
          leaveType: applyForm.leaveType,
          startDate: applyForm.startDate,
          endDate: applyForm.endDate,
          totalDays: Number(applyForm.totalDays),
          reason: applyForm.reason,
          documents: applyForm.documents
        }
      });

      setShowApplyModal(false);
      const outcome = res?.submitLeaveRequest;
      if (outcome?.warning) {
        setMessage({ type: 'warning', text: `Đã nộp đơn thành công! ${outcome.warning}` });
      } else {
        setMessage({ type: 'success', text: 'Đã gửi đơn xin nghỉ phép thành công!' });
      }
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi nộp đơn nghỉ phép' });
    }
  };

  // Duyệt đơn nghỉ phép (Tự động mở ca trống và đề xuất người thay)
  const handleApproveLeave = async (leaveId) => {
    try {
      await fetchGraphQL(`
        mutation ApproveLeave($id: ID!, $isHr: Boolean) {
          approveLeaveRequest(leaveId: $id, isHr: $isHr) {
            id
            status
          }
        }
      `, { id: leaveId, isHr: true });

      setMessage({
        type: 'success',
        text: 'Đã phê duyệt đơn nghỉ phép! Các ca làm việc trùng đã được tự động mở ca trống và đề xuất người thay từ kho dự bị.'
      });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi duyệt đơn' });
    }
  };

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1300, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileText size={26} color="var(--spotlight)" />
            <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>
              Quản Lý Nghỉ Phép & Lịch Lễ Lao Động (Leave & Holiday Management)
            </h2>
          </div>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Cấu hình loại nghỉ linh hoạt • Tính số dư theo tỷ lệ thâm niên • Nối lịch ca tự động mở ca trống khi duyệt.
          </p>
        </div>

        <button
          onClick={() => setShowApplyModal(true)}
          className="btn"
          style={{ padding: '8px 16px', background: 'var(--spotlight)', color: '#fff', fontWeight: 700 }}
        >
          <Plus size={15} /> Gửi Đơn Xin Nghỉ Phép
        </button>
      </div>

      {message && (
        <div style={{
          padding: '10px 16px', borderRadius: 8, marginBottom: 16,
          background: message.type === 'error' ? '#FEE2E2' : message.type === 'warning' ? '#FEF3C7' : '#DEF7EC',
          color: message.type === 'error' ? '#B91C1C' : message.type === 'warning' ? '#B45309' : '#03543F',
          fontSize: '0.85rem'
        }}>
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid var(--border-color)', paddingBottom: 10, marginBottom: 20 }}>
        <button
          onClick={() => setActiveTab('requests')}
          style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: '0.84rem',
            background: activeTab === 'requests' ? 'var(--lacquer-red-soft)' : 'transparent',
            color: activeTab === 'requests' ? 'var(--spotlight)' : 'var(--text-secondary)'
          }}
        >
          📋 1. Danh Sách Đơn Nghỉ Phép & Nối Lịch Ca
        </button>
        <button
          onClick={() => setActiveTab('balance')}
          style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: '0.84rem',
            background: activeTab === 'balance' ? 'var(--lacquer-red-soft)' : 'transparent',
            color: activeTab === 'balance' ? 'var(--spotlight)' : 'var(--text-secondary)'
          }}
        >
          🧮 2. Công Thức Tỷ Lệ Số Dư Phép Năm
        </button>
        <button
          onClick={() => setActiveTab('holidays')}
          style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: '0.84rem',
            background: activeTab === 'holidays' ? 'var(--lacquer-red-soft)' : 'transparent',
            color: activeTab === 'holidays' ? 'var(--spotlight)' : 'var(--text-secondary)'
          }}
        >
          🎉 3. Lịch Lễ & Hoán Đổi Làm Bù
        </button>
      </div>

      {/* ── TAB 1: DANH SÁCH ĐƠN NGHỈ PHÉP ── */}
      {activeTab === 'requests' && (
        <div className="placard">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 14px' }}>Nhân viên</th>
                <th style={{ padding: '12px 14px' }}>Loại nghỉ</th>
                <th style={{ padding: '12px 14px' }}>Thời gian nghỉ</th>
                <th style={{ padding: '12px 14px' }}>Nối lịch ca (Ca bị trùng)</th>
                <th style={{ padding: '12px 14px' }}>Trạng thái</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao tác HR</th>
              </tr>
            </thead>
            <tbody>
              {leaveRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                    Chưa có đơn nghỉ phép nào. Nhấn "Gửi Đơn Xin Nghỉ Phép" để thử nghiệm nối lịch ca.
                  </td>
                </tr>
              ) : (
                leaveRequests.map(leave => (
                  <tr key={leave.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700 }}>{leave.employeeName}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: '0.74rem', background: '#F1F5F9', fontWeight: 700 }}>
                        {leave.leaveType === 'ANNUAL' ? 'Phép năm' : leave.leaveType === 'PAID_PERSONAL' ? 'Việc riêng có lương' : 'Nghỉ ốm'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {leave.startDate} ➔ {leave.endDate} ({leave.totalDays} ngày)
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {leave.collidingShifts?.length > 0 ? (
                        <div>
                          <span style={{ fontSize: '0.72rem', color: '#B45309', background: '#FEF3C7', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                            ⚠️ Trùng {leave.collidingShifts.length} ca
                          </span>
                          <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                            {leave.collidingShifts[0].shiftName}
                          </div>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: '#10B981' }}>Không trùng ca</span>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700,
                        background: leave.status === 'APPROVED' ? '#DEF7EC' : '#FEF3C7',
                        color: leave.status === 'APPROVED' ? '#03543F' : '#B45309'
                      }}>
                        {leave.status === 'APPROVED' ? 'ĐÃ DUYỆT (MỞ CA TRỐNG)' : 'CHỜ DUYỆT'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      {leave.status !== 'APPROVED' && (
                        <button
                          onClick={() => handleApproveLeave(leave.id)}
                          className="btn"
                          style={{ padding: '4px 10px', fontSize: '0.75rem', background: '#10B981', color: '#fff' }}
                        >
                          Duyệt & Tự Mở Ca Trống
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 2: CÔNG THỨC TỶ LỆ SỐ DƯ PHÉP ── */}
      {activeTab === 'balance' && (
        <div className="placard" style={{ maxWidth: 700 }}>
          <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem', fontWeight: 800 }}>
            🧮 Cơ Chế Tính Số Dư Phép Năm Theo Tỷ Lệ Thâm Niên (Điều 113 BLLĐ)
          </h3>
          <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Người lao động làm việc chưa đủ 12 tháng thì số ngày nghỉ hằng năm theo tỷ lệ tương ứng với số tháng làm việc thực tế.
          </p>

          <div style={{ padding: 18, borderRadius: 12, background: '#F8FAFC', border: '1px solid #E2E8F0', marginBottom: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Số tháng làm việc thực tế</label>
                <input
                  type="number"
                  min="1" max="60"
                  value={tenureMonths}
                  onChange={e => setTenureMonths(Number(e.target.value))}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Định mức phép năm cơ bản</label>
                <input
                  type="number"
                  value={baseAnnualDays}
                  onChange={e => setBaseAnnualDays(Number(e.target.value))}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>
            </div>

            <div style={{ marginTop: 16, padding: 12, borderRadius: 8, background: '#DEF7EC', border: '1px solid #31C48D' }}>
              <div style={{ fontSize: '0.78rem', color: '#03543F' }}>Kết quả tính tự động:</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#03543F', marginTop: 2 }}>
                {calculatedBalance} ngày phép năm
              </div>
              <div style={{ fontSize: '0.74rem', color: '#046C4E', marginTop: 4 }}>
                Công thức: ({tenureMonths} tháng / 12 tháng) × {baseAnnualDays} ngày = {((tenureMonths / 12) * baseAnnualDays).toFixed(2)} ngày (Làm tròn thành {calculatedBalance} ngày).
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: LỊCH LỄ & HOÁN ĐỔI LÀM BÙ ── */}
      {activeTab === 'holidays' && (
        <div className="placard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
              🎉 Danh Mục Ngày Lễ Quốc Gia & Hoán Đổi Làm Bù 2026
            </h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Nối trực tiếp với quy tắc tính thù lao làm thêm giờ (Hệ số x300%).
            </span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '10px 12px' }}>Ngày lễ</th>
                <th style={{ padding: '10px 12px' }}>Tên ngày nghỉ</th>
                <th style={{ padding: '10px 12px' }}>Hệ số thù lao ca trực</th>
                <th style={{ padding: '10px 12px' }}>Hoán đổi làm bù</th>
              </tr>
            </thead>
            <tbody>
              {holidays.map((h, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 700 }}>{h.date}</td>
                  <td style={{ padding: '10px 12px' }}>{h.name}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: '0.74rem', background: '#FEF3C7', color: '#B45309', fontWeight: 800 }}>
                      x{h.multiplier * 100}% lương
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ color: '#10B981', fontSize: '0.78rem', fontWeight: 600 }}>Nghỉ theo lịch nhà nước</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── MODAL NỘP ĐƠN NGHỈ PHÉP ── */}
      {showApplyModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.2rem', fontWeight: 800 }}>
              Gửi Đơn Xin Nghỉ Phép Mới
            </h3>
            <form onSubmit={handleApplyLeave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Loại nghỉ phép *</label>
                <select
                  value={applyForm.leaveType}
                  onChange={e => setApplyForm({ ...applyForm, leaveType: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                >
                  <option value="ANNUAL">Nghỉ phép năm (Có lương)</option>
                  <option value="PAID_PERSONAL">Việc riêng có lương (Kết hôn, tang chế...)</option>
                  <option value="UNPAID">Nghỉ không hưởng lương</option>
                  <option value="SICK">Nghỉ ốm đau (Hưởng BHXH)</option>
                  <option value="COMPENSATORY">Nghỉ bù sau sự kiện lớn</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Từ ngày *</label>
                  <input
                    type="date"
                    required
                    value={applyForm.startDate}
                    onChange={e => setApplyForm({ ...applyForm, startDate: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Đến ngày *</label>
                  <input
                    type="date"
                    required
                    value={applyForm.endDate}
                    onChange={e => setApplyForm({ ...applyForm, endDate: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Tổng số ngày nghỉ *</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  required
                  value={applyForm.totalDays}
                  onChange={e => setApplyForm({ ...applyForm, totalDays: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Lý do xin nghỉ *</label>
                <textarea
                  rows={2}
                  required
                  value={applyForm.reason}
                  onChange={e => setApplyForm({ ...applyForm, reason: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowApplyModal(false)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC' }}>
                  Hủy
                </button>
                <button type="submit" style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: 'var(--spotlight)', color: '#fff', fontWeight: 700 }}>
                  Gửi Đơn Xin Nghỉ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
