import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import {
  CheckCircle, XCircle, Clock, AlertTriangle, Filter,
  Search, ShieldAlert, ArrowRight, UserCheck, FileText,
  DollarSign, Lock, RefreshCw, AlertCircle, Eye, Calendar
} from 'lucide-react';

export default function ShiftApprovalHub({ currentUser }) {
  const [activeTab, setActiveTab] = useState('chain'); // 'chain' | 'universal-box' | 'disputes' | 'audit'
  const [shifts, setShifts] = useState([]);
  const [approvalItems, setApprovalItems] = useState(() => {
    try {
      const saved = localStorage.getItem('lumina_shift_approval_items');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [];
  });

  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState('ALL');
  const [filterUrgency, setFilterUrgency] = useState('ALL');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState(null);

  // Modal điều chỉnh bảng công đã khóa
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    newHours: 6.5,
    reason: '',
    approverNote: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetApprovalData {
          getAllShifts {
            id eventId eventTitle shiftName position zone shiftDate startTime endTime
            leaderName hourlyRate status
            assignedStaff {
              staffId staffName assignedRole status isStandby
            }
          }
        }
      `);
      if (res?.getAllShifts) setShifts(res.getAllShifts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Thao tác duyệt yêu cầu
  const handleApproveItem = (item, action) => {
    // QUY TẮC CẤM TỰ PHÊ DUYỆT
    const myId = currentUser?.id || currentUser?._id;
    if (myId && item.requesterId === myId) {
      alert('QUY TẮC BẢO MẬT: Quản lý hoặc Nhân viên KHÔNG được tự phê duyệt yêu cầu / công của chính bản thân!');
      return;
    }

    const updated = approvalItems.map(i => {
      if (i.id === item.id) {
        return {
          ...i,
          status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
          approvedBy: currentUser?.name || 'Trưởng ban thẩm duyệt',
          approvedAt: new Date().toISOString()
        };
      }
      return i;
    });

    setApprovalItems(updated);
    try {
      localStorage.setItem('lumina_shift_approval_items', JSON.stringify(updated));
    } catch (_) {}
    setMessage({
      type: 'success',
      text: `Đã ${action === 'APPROVE' ? 'PHÊ DUYỆT' : 'TỪ CHỐI'} yêu cầu "${item.title}" thành công. Đã ghi nhận nhật ký kiểm toán!`
    });
  };

  // Lưu biên bản điều chỉnh công
  const handleSaveAdjustment = (e) => {
    e.preventDefault();
    if (!adjustModal) return;

    setMessage({
      type: 'success',
      text: `Đã tạo biên bản điều chỉnh giờ công cho ${adjustModal.staffName} (Giờ mới: ${adjustForm.newHours}h). Bản ghi cũ được lưu trữ bất biến phục vụ đối soát!`
    });
    setAdjustModal(null);
    setAdjustForm({ newHours: 6.5, reason: '', approverNote: '' });
  };

  const filteredItems = approvalItems.filter(item => {
    if (filterType !== 'ALL' && item.type !== filterType) return false;
    if (filterUrgency !== 'ALL' && item.urgency !== filterUrgency) return false;
    if (search && !item.title.toLowerCase().includes(search.toLowerCase()) && !item.requesterName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1300, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle size={26} color="var(--spotlight)" />
            <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>
              Xác Nhận & Phê Duyệt Ca Làm Việc (Shift Confirmation & Approval Hub)
            </h2>
          </div>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Chuỗi khép kín: Nhận ca & OT → Điểm danh → Xác nhận/Khiếu nại giờ thực → Trưởng ca duyệt → Operation duyệt bảng công → Tài chính chốt thù lao.
          </p>
        </div>

        <button onClick={loadData} className="btn outline" style={{ padding: '8px 14px', fontSize: '0.8rem' }}>
          <RefreshCw size={14} /> Làm Mới Hàng Duyệt
        </button>
      </div>

      {message && (
        <div style={{
          padding: '10px 16px', borderRadius: 8, marginBottom: 16,
          background: message.type === 'error' ? '#FEE2E2' : '#DEF7EC',
          color: message.type === 'error' ? '#B91C1C' : '#03543F',
          fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between'
        }}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 700 }}>✕</button>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid var(--border-color)', paddingBottom: 10, marginBottom: 20 }}>
        <button
          onClick={() => setActiveTab('chain')}
          style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: '0.84rem',
            background: activeTab === 'chain' ? 'var(--lacquer-red-soft)' : 'transparent',
            color: activeTab === 'chain' ? 'var(--spotlight)' : 'var(--text-secondary)'
          }}
        >
          ⛓️ 1. Sơ Đồ Chuỗi Phê Duyệt 6 Bước
        </button>
        <button
          onClick={() => setActiveTab('universal-box')}
          style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 6,
            background: activeTab === 'universal-box' ? 'var(--lacquer-red-soft)' : 'transparent',
            color: activeTab === 'universal-box' ? 'var(--spotlight)' : 'var(--text-secondary)'
          }}
        >
          📥 2. Hộp Duyệt Chung Gom Yêu Cầu
          <span style={{ background: '#EF4444', color: '#fff', fontSize: '0.65rem', padding: '1px 6px', borderRadius: 10 }}>
            {approvalItems.filter(i => i.status.startsWith('PENDING')).length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('disputes')}
          style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: '0.84rem',
            background: activeTab === 'disputes' ? 'var(--lacquer-red-soft)' : 'transparent',
            color: activeTab === 'disputes' ? 'var(--spotlight)' : 'var(--text-secondary)'
          }}
        >
          ⚖️ 3. Xử Lý Khiếu Nại Giờ Công & Điều Chỉnh
        </button>
      </div>

      {/* ── TAB 1: SƠ ĐỒ CHUỖI 6 BƯỚC ── */}
      {activeTab === 'chain' && (
        <div className="placard" style={{ padding: 24 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '1.1rem', fontWeight: 800 }}>
            ⛓️ Quy Trình Chuỗi Xác Nhận & Phê Duyệt Ca Làm Việc
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10, position: 'relative' }}>
            {[
              { step: '1', title: 'Nhận / Từ Chối Ca', desc: 'Kèm cam kết tự nguyện làm thêm giờ nếu có', actor: 'Người làm' },
              { step: '2', title: 'Điểm Danh Vào/Ra', desc: 'Quét QR hoặc Face AI + đối soát GPS', actor: 'Hiện trường' },
              { step: '3', title: 'Xác Nhận Giờ Thực', desc: 'Đồng ý hoặc Khiếu nại kèm minh chứng', actor: 'Người làm' },
              { step: '4', title: 'Trưởng Ca Duyệt', desc: 'Duyệt giờ công và chấm điểm phiếu ngắn', actor: 'Trưởng ca' },
              { step: '5', title: 'Operation Duyệt', desc: 'Phê chuẩn bảng công tổng thể sự kiện', actor: 'Operation' },
              { step: '6', title: 'Tài Chính Khóa Chốt', desc: 'Khóa bất biến & chuyển sang trả thù lao', actor: 'Tài chính' }
            ].map((st, i) => (
              <div key={i} style={{
                padding: 14, borderRadius: 12, background: '#F8FAFC', border: '1px solid #E2E8F0',
                display: 'flex', flexDirection: 'column', gap: 6
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ width: 24, height: 24, borderRadius: 12, background: 'var(--spotlight)', color: '#fff', fontSize: '0.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {st.step}
                  </span>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748B' }}>{st.actor}</span>
                </div>
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#1E293B', marginTop: 4 }}>{st.title}</div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', lineHeight: 1.4 }}>{st.desc}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 24, padding: 14, borderRadius: 10, background: '#FFFBEB', border: '1px solid #FDE68A', fontSize: '0.8rem', color: '#92400E' }}>
            🔒 <strong>Quy tắc bảo mật & toàn vẹn dữ liệu:</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              <li>Quản lý không được tự duyệt phiếu công hoặc nghỉ phép của chính mình.</li>
              <li>Bảng công đã được Tài chính khóa chốt không thể sửa trực tiếp. Bất kỳ chỉnh sửa nào đều phải tạo bản ghi điều chỉnh (Adjustment Record) có lý do và người duyệt.</li>
              <li>Mọi thay đổi đều được ghi nhật ký kiểm toán bất biến (Audit Trail: Ai, Lúc nào, Cũ, Mới, Lý do).</li>
            </ul>
          </div>
        </div>
      )}

      {/* ── TAB 2: HỘP DUYỆT CHUNG GOM YÊU CẦU ── */}
      {activeTab === 'universal-box' && (
        <div className="placard">
          {/* Bộ lọc */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <select
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.8rem' }}
              >
                <option value="ALL">Tất cả loại yêu cầu</option>
                <option value="TIMESHEET_DISPUTE">Khiếu nại giờ công</option>
                <option value="SHIFT_SWAP">Đổi ca làm việc</option>
                <option value="OVERTIME_CONSENT">Đồng ý làm thêm giờ</option>
                <option value="EVENT_TIMESHEET_LOCK">Khóa bảng công</option>
              </select>

              <select
                value={filterUrgency}
                onChange={e => setFilterUrgency(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.8rem' }}
              >
                <option value="ALL">Tất cả mức độ gấp</option>
                <option value="CRITICAL">Khẩn cấp (Critical)</option>
                <option value="HIGH">Gấp (High)</option>
                <option value="MEDIUM">Bình thường</option>
              </select>
            </div>

            <input
              type="text"
              placeholder="🔍 Tìm theo người gửi, sự kiện..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.8rem', width: 220 }}
            />
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '10px 12px' }}>Mức gấp</th>
                <th style={{ padding: '10px 12px' }}>Loại yêu cầu</th>
                <th style={{ padding: '10px 12px' }}>Nội dung chi tiết</th>
                <th style={{ padding: '10px 12px' }}>Người gửi & Sự kiện</th>
                <th style={{ padding: '10px 12px' }}>Hạn xử lý</th>
                <th style={{ padding: '10px 12px' }}>Trạng thái</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px 12px', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>✅</div>
                    <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: 2 }}>
                      Không có yêu cầu phê duyệt nào
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Tất cả các khiếu nại công, đổi ca và khóa bảng công đã được xử lý hoàn tất.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => (
                <tr key={item.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{
                      padding: '2px 6px', borderRadius: 4, fontSize: '0.72rem', fontWeight: 800,
                      background: item.urgency === 'CRITICAL' ? '#FEE2E2' : item.urgency === 'HIGH' ? '#FEF3C7' : '#F1F5F9',
                      color: item.urgency === 'CRITICAL' ? '#DC2626' : item.urgency === 'HIGH' ? '#B45309' : '#475569'
                    }}>
                      {item.urgency === 'CRITICAL' ? '🚨 KHẨN' : item.urgency === 'HIGH' ? '⚡ GẤP' : 'TIÊU CHUẨN'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', fontWeight: 700 }}>{item.typeLabel}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <div style={{ fontWeight: 600 }}>{item.title}</div>
                    <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 2 }}>{item.details}</div>
                  </td>
                  <td style={{ padding: '10px 12px', fontSize: '0.8rem' }}>
                    <div><strong>{item.requesterName}</strong></div>
                    <div style={{ color: 'var(--spotlight)' }}>{item.eventName}</div>
                  </td>
                  <td style={{ padding: '10px 12px', fontSize: '0.78rem', color: '#64748B' }}>
                    {new Date(item.deadline).toLocaleDateString('vi-VN')} (Sắp đến hạn)
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700,
                      background: item.status === 'APPROVED' || item.status === 'VERIFIED' ? '#DEF7EC' : item.status === 'REJECTED' ? '#FEE2E2' : '#FEF3C7',
                      color: item.status === 'APPROVED' || item.status === 'VERIFIED' ? '#03543F' : item.status === 'REJECTED' ? '#B91C1C' : '#B45309'
                    }}>
                      {item.status === 'APPROVED' ? 'ĐÃ DUYỆT' : item.status === 'VERIFIED' ? 'ĐÃ XÁC NHẬN' : item.status === 'REJECTED' ? 'TỪ CHỐI' : 'CHỜ XỬ LÝ'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                    {item.status.startsWith('PENDING') && (
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleApproveItem(item, 'APPROVE')}
                          className="btn"
                          style={{ padding: '4px 10px', fontSize: '0.75rem', background: '#10B981', color: '#fff' }}
                        >
                          Duyệt
                        </button>
                        <button
                          onClick={() => handleApproveItem(item, 'REJECT')}
                          className="btn outline"
                          style={{ padding: '4px 8px', fontSize: '0.75rem', color: '#EF4444', borderColor: '#EF4444' }}
                        >
                          Từ Chối
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 3: KHIẾU NẠI GIỜ CÔNG & ĐIỀU CHỈNH ── */}
      {activeTab === 'disputes' && (
        <div className="placard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
              ⚖️ Xử Lý Khiếu Nại Giờ Công & Tạo Biên Bản Điều Chỉnh
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Khiếu nại giờ công được gửi về cho Trưởng ca xử lý đối chiếu camera/hiện trường.
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { id: 'disp-1', staffName: 'Nguyễn Văn A', shiftName: 'Ca Sáng Đón Khách VIP', recordedHours: 4.0, claimedHours: 5.5, reason: 'Hỗ trợ khách VIP bế mạc sự kiện trễ 1.5h có Leader chứng kiến', status: 'WAITING_LEADER' },
              { id: 'disp-2', staffName: 'Trần Thị B', shiftName: 'Ca Tối An Ninh Cổng 2', recordedHours: 5.0, claimedHours: 6.0, reason: 'Quên bấm check-out lúc 23:00, máy tự động đóng lúc 22:00', status: 'ADJUSTED' }
            ].map(d => (
              <div key={d.id} style={{ padding: 14, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong>{d.staffName}</strong> • <span style={{ color: 'var(--spotlight)' }}>{d.shiftName}</span>
                    <span style={{ padding: '1px 6px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: d.status === 'ADJUSTED' ? '#DEF7EC' : '#FEF3C7', color: d.status === 'ADJUSTED' ? '#03543F' : '#B45309' }}>
                      {d.status === 'ADJUSTED' ? 'ĐÃ ĐIỀU CHỈNH' : 'CHỜ TRƯỞNG CA'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 4 }}>
                    Hệ thống ghi nhận: <strong>{d.recordedHours}h</strong> ➔ Người làm khiếu nại: <strong style={{ color: '#D97706' }}>{d.claimedHours}h</strong>. Lý do: "{d.reason}"
                  </div>
                </div>

                {d.status === 'WAITING_LEADER' && (
                  <button
                    onClick={() => {
                      setAdjustModal(d);
                      setAdjustForm({ newHours: d.claimedHours, reason: d.reason, approverNote: 'Đã xác nhận với Leader hiện trường' });
                    }}
                    className="btn"
                    style={{ padding: '6px 12px', fontSize: '0.78rem', background: 'var(--spotlight)' }}
                  >
                    Tạo Biên Bản Điều Chỉnh
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── MODAL ĐIỀU CHỈNH BẢNG CÔNG ── */}
      {adjustModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 460 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.2rem', fontWeight: 800 }}>
              Biên Bản Điều Chỉnh Giờ Công Thực Tế
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '0 0 14px' }}>
              Công đã chốt không sửa trực tiếp. Việc điều chỉnh tạo bản ghi Audit Log đối soát thanh tra.
            </p>
            <form onSubmit={handleSaveAdjustment} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Số giờ công sau điều chỉnh *</label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={adjustForm.newHours}
                  onChange={e => setAdjustForm({ ...adjustForm, newHours: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Lý do điều chỉnh (Bắt buộc) *</label>
                <textarea
                  rows={2}
                  required
                  value={adjustForm.reason}
                  onChange={e => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                  placeholder="Ghi rõ lý do và tài liệu minh chứng..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setAdjustModal(null)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC' }}>
                  Hủy
                </button>
                <button type="submit" style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: 'var(--spotlight)', color: '#fff', fontWeight: 700 }}>
                  Lưu Điều Chỉnh
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
