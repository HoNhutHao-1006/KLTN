import React, { useState, useEffect } from 'react';
import { 
  Users, CheckCircle2, Clock, AlertTriangle, XCircle, 
  FileText, RefreshCw, Phone, Mail, ShieldAlert, Award, Eye,
  Search, Filter, Check, ArrowRight
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import { notify } from '../../utils/luminaNotification';

const VI_TRI_LABELS = {
  ky_thuat_am_thanh: 'Kỹ thuật âm thanh (AV Sound)',
  ky_thuat_anh_sang: 'Kỹ thuật ánh sáng (Lighting)',
  dung_san_khau: 'Lắp dựng sân khấu & Giàn Truss',
  soat_ve: 'Soát vé & Hướng dẫn khán giả',
  an_ninh: 'An ninh & Kiểm soát đám đông',
  hau_dai: 'Điều phối cánh gà & Nghệ sĩ'
};

export default function StaffShiftStatusMonitor({ currentUser, events = [], defaultEventId }) {
  const [selectedEventId, setSelectedEventId] = useState(defaultEventId || events[0]?.id || '');
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterViTri, setFilterViTri] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingReport, setViewingReport] = useState(null); // Chi tiết báo cáo ca

  const currentEvent = events.find(e => String(e.id) === String(selectedEventId)) || events[0];

  useEffect(() => {
    if (selectedEventId) {
      loadShifts(selectedEventId);
    }
  }, [selectedEventId]);

  const loadShifts = async (eventId) => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetShifts($suKienId: ID!) {
          getCaLamBySuKien(suKienId: $suKienId) {
            id
            viTri
            gioVao
            gioRa
            khuVuc
            donGia
            trangThai
            assignmentStatus
            taskStatus
            lyDoTuChoi
            nhanVien {
              id
              fullname
              email
              phone
              username
            }
            baoCaoHoanThanh {
              noiDung
              ketQua
              ghiChuSuCo
              soLuongSoatVe
              gioNop
            }
          }
        }
      `, { suKienId: eventId });

      if (res?.getCaLamBySuKien) {
        setShifts(res.getCaLamBySuKien);
      } else {
        setShifts([]);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách ca:', err);
    }
    setLoading(false);
  };

  // Thống kê nhanh
  const stats = {
    total: shifts.length,
    accepted: shifts.filter(s => s.assignmentStatus === 'da_nhan' || s.trangThai === 'da_nhan').length,
    pending: shifts.filter(s => s.assignmentStatus === 'cho_phan_hoi' || s.trangThai === 'cho_phan_hoi').length,
    declined: shifts.filter(s => s.assignmentStatus === 'tu_choi' || s.trangThai === 'tu_choi').length,
    completed: shifts.filter(s => s.taskStatus === 'hoan_thanh' || s.trangThai === 'hoan_thanh').length
  };

  // Lọc danh sách
  const filteredShifts = shifts.filter(s => {
    if (filterViTri && s.viTri !== filterViTri) return false;
    if (filterStatus) {
      if (filterStatus === 'tu_choi' && s.assignmentStatus !== 'tu_choi') return false;
      if (filterStatus === 'da_nhan' && s.assignmentStatus !== 'da_nhan') return false;
      if (filterStatus === 'cho_phan_hoi' && s.assignmentStatus !== 'cho_phan_hoi') return false;
      if (filterStatus === 'hoan_thanh' && s.taskStatus !== 'hoan_thanh') return false;
    }
    if (searchTerm) {
      const name = s.nhanVien?.fullname || s.nhanVien?.name || s.nhanVien?.username || '';
      const email = s.nhanVien?.email || '';
      if (!name.toLowerCase().includes(searchTerm.toLowerCase()) && !email.toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── BỘ CHỌN SỰ KIỆN & THAO TÁC ── */}
      <div className="placard" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--spotlight)' }}>
            🎯 Sự kiện đang theo dõi:
          </span>
          <select 
            className="form-control"
            style={{ minWidth: 320, fontWeight: 700, borderColor: 'var(--spotlight)' }}
            value={selectedEventId}
            onChange={e => setSelectedEventId(e.target.value)}
          >
            {events.map(ev => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.date})
              </option>
            ))}
          </select>
        </div>

        <button 
          className="btn outline"
          style={{ padding: '7px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          onClick={() => loadShifts(selectedEventId)}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          <span>Cập nhật số liệu</span>
        </button>
      </div>

      {/* ── KPI CARDS THEO DÕI PHẢN HỒI NHÂN VIÊN ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
        <div className="placard" style={{ padding: '14px 18px', borderLeft: '4px solid var(--spotlight)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Tổng Ca Phân Công</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text-headline)', margin: '4px 0' }}>
            {stats.total}
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Đã gán cho nhân sự</div>
        </div>

        <div className="placard" style={{ padding: '14px 18px', borderLeft: '4px solid #10B981', background: 'rgba(16, 185, 129, 0.05)' }}>
          <div style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 700 }}>✓ Đã Nhận Việc</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#10B981', margin: '4px 0' }}>
            {stats.accepted}
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Sẵn sàng làm việc</div>
        </div>

        <div className="placard" style={{ padding: '14px 18px', borderLeft: '4px solid #F59E0B', background: 'rgba(245, 158, 11, 0.05)' }}>
          <div style={{ fontSize: '0.8rem', color: '#F59E0B', fontWeight: 700 }}>⏳ Chờ Phản Hồi</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#F59E0B', margin: '4px 0' }}>
            {stats.pending}
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Đã gửi thông báo</div>
        </div>

        <div className="placard" style={{ padding: '14px 18px', borderLeft: '4px solid #EF4444', background: 'rgba(239, 68, 68, 0.05)' }}>
          <div style={{ fontSize: '0.8rem', color: '#EF4444', fontWeight: 700 }}>❌ Đã Từ Chối (Cần Thay)</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#EF4444', margin: '4px 0' }}>
            {stats.declined}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#EF4444' }}>Cần đổi người ngay</div>
        </div>

        <div className="placard" style={{ padding: '14px 18px', borderLeft: '4px solid #00F0FF', background: 'rgba(2, 132, 199, 0.05)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--daylight)', fontWeight: 700 }}>🏆 Đã Hoàn Thành Ca</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--daylight)', margin: '4px 0' }}>
            {stats.completed}
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Đã nộp báo cáo ca</div>
        </div>
      </div>

      {/* ── BẢNG LỌC VÀ TÌM KIẾM ── */}
      <div className="placard" style={{ padding: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16, alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 12, opacity: 0.5 }} />
            <input 
              type="text"
              className="form-control"
              placeholder="Tìm theo tên nhân sự, email..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>

          <select 
            className="form-control"
            style={{ maxWidth: 220 }}
            value={filterViTri}
            onChange={e => setFilterViTri(e.target.value)}
          >
            <option value="">Tất cả vị trí</option>
            {Object.entries(VI_TRI_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>

          <select 
            className="form-control"
            style={{ maxWidth: 200 }}
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="da_nhan">✓ Đã nhận việc</option>
            <option value="cho_phan_hoi">⏳ Chờ phản hồi</option>
            <option value="tu_choi">❌ Đã từ chối</option>
            <option value="hoan_thanh">🏆 Đã hoàn thành</option>
          </select>
        </div>

        {/* ── BẢNG DANH SÁCH CA LÀM THỰC TẾ ── */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 14px' }}>Nhân Sự Được Phân Công</th>
                <th style={{ padding: '12px 14px' }}>Vị Trí &amp; Khu Vực</th>
                <th style={{ padding: '12px 14px' }}>Khung Giờ Ca</th>
                <th style={{ padding: '12px 14px' }}>Phản Hồi Nhận Việc</th>
                <th style={{ padding: '12px 14px' }}>Tiến Độ Hiện Trường</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>Báo Cáo / Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredShifts.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
                    Chưa có ca làm việc nào được phân công hoặc không khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredShifts.map(s => {
                  const staffName = s.nhanVien?.fullname || s.nhanVien?.name || s.nhanVien?.username || 'Chưa rõ';
                  const isDeclined = s.assignmentStatus === 'tu_choi' || s.trangThai === 'tu_choi';
                  const isAccepted = s.assignmentStatus === 'da_nhan' || s.trangThai === 'da_nhan';
                  const isWorking = s.taskStatus === 'dang_lam' || s.trangThai === 'dang_lam';
                  const isDone = s.taskStatus === 'hoan_thanh' || s.trangThai === 'hoan_thanh';

                  return (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)', background: isDeclined ? 'rgba(239,68,68,0.03)' : 'transparent' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{staffName}</span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8, marginTop: 3 }}>
                          {s.nhanVien?.phone && <span>📞 {s.nhanVien.phone}</span>}
                          {s.nhanVien?.email && <span>✉️ {s.nhanVien.email}</span>}
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-body)' }}>
                          {VI_TRI_LABELS[s.viTri] || s.viTri}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--spotlight)' }}>
                          📍 {s.khuVuc || 'Hiện trường chính'}
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        <div>{s.gioVao ? new Date(s.gioVao).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—'} ➔ {s.gioRa ? new Date(s.gioRa).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—'}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {s.donGia ? `${Number(s.donGia).toLocaleString('vi-VN')} đ/giờ` : ''}
                        </div>
                      </td>

                      {/* Phản hồi nhận việc */}
                      <td style={{ padding: '12px 14px' }}>
                        {isAccepted && (
                          <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', fontWeight: 700, padding: '4px 10px', borderRadius: 6 }}>
                            ✓ Đã Nhận Việc
                          </span>
                        )}
                        {isDeclined && (
                          <div>
                            <span className="badge" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', fontWeight: 700, padding: '4px 10px', borderRadius: 6 }}>
                              ❌ Đã Từ Chối
                            </span>
                            {s.lyDoTuChoi && (
                              <div style={{ fontSize: '0.76rem', color: '#EF4444', marginTop: 4, fontWeight: 600, maxWidth: 220 }}>
                                Lý do: "{s.lyDoTuChoi}"
                              </div>
                            )}
                          </div>
                        )}
                        {!isAccepted && !isDeclined && (
                          <span className="badge" style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B', fontWeight: 700, padding: '4px 10px', borderRadius: 6 }}>
                            ⏳ Chờ Phản Hồi
                          </span>
                        )}
                      </td>

                      {/* Tiến độ hiện trường */}
                      <td style={{ padding: '12px 14px' }}>
                        {isDone ? (
                          <span className="badge" style={{ background: 'rgba(2, 132, 199, 0.15)', color: 'var(--daylight)', fontWeight: 700, padding: '4px 10px', borderRadius: 6 }}>
                            🏆 Đã Hoàn Thành
                          </span>
                        ) : isWorking ? (
                          <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', fontWeight: 700, padding: '4px 10px', borderRadius: 6 }}>
                            ● Đang Làm Việc
                          </span>
                        ) : (
                          <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', padding: '4px 10px', borderRadius: 6 }}>
                            ○ Chưa Check-in
                          </span>
                        )}
                      </td>

                      {/* Nút xem báo cáo hoặc đổi người */}
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        {isDeclined ? (
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#EF4444', color: '#fff', fontWeight: 700 }}
                            onClick={() => notify.warning(`Điều động nhân sự thay thế cho ${staffName} (Lý do từ chối: "${s.lyDoTuChoi}"). Vui lòng sang tab "Lịch Làm Việc & Ca Trực" để gán nhân sự mới.`, {
                              title: 'ĐIỀU ĐỘNG NHÂN SỰ THAY THẾ',
                              tag: 'ĐIỀU PHỐI CA TRỰC'
                            })}
                          >
                            🔄 Đổi Nhân Sự
                          </button>
                        ) : s.baoCaoHoanThanh ? (
                          <button
                            type="button"
                            className="btn outline"
                            style={{ padding: '5px 12px', fontSize: '0.78rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                            onClick={() => setViewingReport({ ...s.baoCaoHoanThanh, staffName, viTri: s.viTri })}
                          >
                            <FileText size={14} /> Xem Báo Cáo
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Chưa có báo cáo</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL XEM CHI TIẾT BÁO CÁO CA CỦA NHÂN VIÊN ── */}
      {viewingReport && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
        }}>
          <div className="placard" style={{ width: '90%', maxWidth: 540, padding: 24, borderRadius: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-headline)' }}>
                  📄 Báo Cáo Hoàn Thành Ca Trực
                </h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--spotlight)', marginTop: 4 }}>
                  Nhân viên: <strong>{viewingReport.staffName}</strong> • {VI_TRI_LABELS[viewingReport.viTri] || viewingReport.viTri}
                </div>
              </div>
              <button className="btn outline" style={{ padding: '4px 8px' }} onClick={() => setViewingReport(null)}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: '0.88rem' }}>
              <div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', marginBottom: 4 }}>NỘI DUNG CÔNG VIỆC THỰC HIỆN:</div>
                <div style={{ background: 'var(--raised)', padding: 12, borderRadius: 8, lineHeight: 1.6, color: 'var(--text-headline)' }}>
                  {viewingReport.noiDung || 'Không có mô tả chi tiết.'}
                </div>
              </div>

              <div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', marginBottom: 4 }}>ĐÁNH GIÁ KẾT QUẢ:</div>
                <div style={{ fontWeight: 800, color: '#10B981', fontSize: '1rem' }}>
                  {viewingReport.ketQua || 'ĐẠT LOẠI XUẤT SẮC'}
                </div>
              </div>

              {viewingReport.ghiChuSuCo && (
                <div>
                  <div style={{ color: '#EF4444', fontSize: '0.78rem', marginBottom: 4 }}>GHI CHÚ SỰ CỐ HIỆN TRƯỜNG:</div>
                  <div style={{ background: 'rgba(239,68,68,0.1)', padding: 10, borderRadius: 8, color: '#EF4444', fontWeight: 600 }}>
                    {viewingReport.ghiChuSuCo}
                  </div>
                </div>
              )}

              {viewingReport.soLuongSoatVe > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--raised)', borderRadius: 8 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Số vé đã quét soát thực tế:</span>
                  <strong style={{ color: 'var(--spotlight)', fontSize: '1.05rem' }}>{viewingReport.soLuongSoatVe.toLocaleString('vi-VN')} vé</strong>
                </div>
              )}

              {viewingReport.gioNop && (
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                  Thời gian nộp: {new Date(viewingReport.gioNop).toLocaleString('vi-VN')}
                </div>
              )}
            </div>

            <div style={{ marginTop: 20, textAlign: 'right' }}>
              <button 
                type="button" 
                className="btn" 
                style={{ background: 'var(--spotlight)', color: '#000', fontWeight: 700 }}
                onClick={() => setViewingReport(null)}
              >
                Đóng Báo Cáo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
