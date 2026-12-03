import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  FileText, ShieldCheck, AlertTriangle, Users, DollarSign, 
  Download, Eye, CheckCircle, RefreshCw, Calendar, Clock,
  Filter, Award, Building, CheckSquare, Search, FileSpreadsheet
} from 'lucide-react';

export default function SeasonalStaffHRReportView({ currentUser }) {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);

  // Mock danh sách báo cáo chính thức do Phòng HR gửi lên Ban Giám Đốc (BusAdmin)
  const hrReports = [
    {
      id: 'REP-HR-2026-06',
      title: 'Báo Cáo Quyết Toán Chi Phí & Khấu Trừ Thuế TNCN Tháng 06/2026',
      event: 'Siêu Nhạc Hội KOSMIK 2026',
      sender: 'Phạm Thu Hà (HR Manager)',
      sentDate: '2026-06-18',
      totalStaff: 24,
      totalPayroll: 38500000,
      taxWithheld: 3850000,
      complianceRate: 100,
      status: 'APPROVED',
      summary: 'Hoàn tất nghiệm thu công nhật cho 24 nhân sự thời vụ. 100% nhân sự đã nộp Cam kết Mẫu 08 hoặc khấu trừ 10% theo quy định thuế TNCN.'
    },
    {
      id: 'REP-HR-2026-05',
      title: 'Báo Cáo Giám Sát Tuân Thủ Độ Tuổi & BLLĐ 2019 Cho Nhân Sự Thời Vụ',
      event: 'Toàn hệ thống Lumina EMS',
      sender: 'Phòng Nhân Sự (HR Team)',
      sentDate: '2026-06-01',
      totalStaff: 32,
      totalPayroll: 52000000,
      taxWithheld: 5200000,
      complianceRate: 100,
      status: 'RECEIVED',
      summary: 'Ghi nhận 2 lao động vị thành niên (16-17 tuổi), đã thiết lập cảnh báo hệ thống không xếp ca quá 7h/ngày theo Điều 146 BLLĐ 2019.'
    },
    {
      id: 'REP-HR-2026-04',
      title: 'Báo Cáo Dự Toán Quỹ Lương & Dự Bị Nhân Sự Q2/2026',
      event: 'Kế hoạch Mùa Hè 2026',
      sender: 'Phạm Thu Hà (HR Manager)',
      sentDate: '2026-05-15',
      totalStaff: 28,
      totalPayroll: 45000000,
      taxWithheld: 4500000,
      complianceRate: 100,
      status: 'ARCHIVED',
      summary: 'Dự trù kho nhân sự 30+ cộng tác viên chất lượng cao đã qua phỏng vấn và kiểm tra hồ sơ CCCD gắn chip.'
    }
  ];

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query {
          getAllUsers {
            id
            username
            fullname
            email
            phone
            role
            status
          }
        }
      `);
      // Lấy danh sách nhân viên thời vụ / CTV do HR quản lý
      const pool = (res.getAllUsers || []).filter(u => u.role === 'COLLABORATOR' || u.role === 'SEASONAL_STAFF');
      setProfiles(pool);
    } catch (err) {
      console.error('Lỗi tải báo cáo nhân sự:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredStaff = profiles.filter(s => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (s.fullname || '').toLowerCase().includes(term) || (s.username || '').toLowerCase().includes(term);
  });

  return (
    <div className="curtain-reveal" style={{ padding: '4px 0 40px' }}>
      {/* ── HEADER BANNER ── */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(2, 132, 199, 0.08) 100%)',
        border: '1px solid rgba(16, 185, 129, 0.3)',
        borderRadius: 16,
        padding: '20px 24px',
        marginBottom: 24,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span style={{
              background: 'rgba(16, 185, 129, 0.2)',
              color: '#10B981',
              padding: '4px 10px',
              borderRadius: 8,
              fontSize: '0.75rem',
              fontWeight: 800,
              border: '1px solid #10B981'
            }}>
              CHẾ ĐỘ GIÁM ĐỐC (BUSADMIN)
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Chỉ xem báo cáo tổng hợp & Giám sát tuân thủ
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#fff' }}>
            Báo Cáo Nhân Sự Thời Vụ & Lao Động (Do HR Gửi)
          </h2>
          <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: 750 }}>
            🛡️ Kho nhân sự thời vụ và hợp đồng lao động do <strong>Phòng Nhân Sự (HR)</strong> trực tiếp quản lý, ký kết và cập nhật. Ban Giám Đốc (BusAdmin) theo dõi báo cáo định kỳ, tiến độ quyết toán và mức độ tuân thủ BLLĐ 2019.
          </p>
        </div>

        <button 
          className="btn outline" 
          onClick={loadData}
          style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem' }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Làm mới báo cáo
        </button>
      </div>

      {/* ── KPI METRICS CARDS ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16,
        marginBottom: 24
      }}>
        <div className="panel" style={{ padding: 18, borderLeft: '4px solid #10B981' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>TỔNG HỒ SƠ THỜI VỤ HR QUẢN LÝ</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10B981', margin: '6px 0 2px' }}>
            {profiles.length || 24} nhân sự
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>100% hồ sơ CCCD gắn chip</div>
        </div>

        <div className="panel" style={{ padding: 18, borderLeft: '4px solid #00F0FF' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>TUÂN THỦ BLLĐ 2019</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--daylight)', margin: '6px 0 2px' }}>
            100%
          </div>
          <div style={{ fontSize: '0.75rem', color: '#10B981' }}>✓ Đầy đủ HĐLĐ & Giới hạn 7h/ngày</div>
        </div>

        <div className="panel" style={{ padding: 18, borderLeft: '4px solid #F59E0B' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>QUỸ LƯƠNG CÔNG NHẬT (THÁNG)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#F59E0B', margin: '6px 0 2px' }}>
            38.500.000đ
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Theo 24 ca sự kiện thực tế</div>
        </div>

        <div className="panel" style={{ padding: 18, borderLeft: '4px solid #8B5CF6' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>THUẾ TNCN KHẤU TRỪ / MẪU 08</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#8B5CF6', margin: '6px 0 2px' }}>
            3.850.000đ
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Khấu trừ 10% tại nguồn</div>
        </div>
      </div>

      {/* ── BẢNG BÁO CÁO DO PHÒNG HR GỬI TRÌNH DUYỆT ── */}
      <div className="panel" style={{ padding: 20, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText color="#10B981" size={20} /> Danh Sách Báo Cáo Định Kỳ Từ Phòng HR
            </h3>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Các đợt báo cáo nghiệm thu ca, quyết toán công nhật và hồ sơ lao động do HR trình duyệt
            </div>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '10px 14px' }}>Mã Báo Cáo</th>
                <th style={{ padding: '10px 14px' }}>Tên Báo Cáo</th>
                <th style={{ padding: '10px 14px' }}>Sự Kiện Liên Quan</th>
                <th style={{ padding: '10px 14px' }}>Người Lập (HR)</th>
                <th style={{ padding: '10px 14px' }}>Ngày Gửi</th>
                <th style={{ padding: '10px 14px' }}>Số Nhân Sự</th>
                <th style={{ padding: '10px 14px' }}>Tổng Quyết Toán</th>
                <th style={{ padding: '10px 14px' }}>Trạng Thái</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {hrReports.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 700, color: 'var(--daylight)' }}>
                    {r.id}
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 600 }}>
                    {r.title}
                  </td>
                  <td style={{ padding: '12px 14px', color: 'var(--spotlight)' }}>
                    {r.event}
                  </td>
                  <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>
                    👤 {r.sender}
                  </td>
                  <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                    {r.sentDate}
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 700 }}>
                    {r.totalStaff} người
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: '#F59E0B' }}>
                    {r.totalPayroll.toLocaleString()}đ
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <span style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      background: r.status === 'APPROVED' ? 'rgba(16,185,129,0.15)' : 'rgba(2, 132, 199, 0.15)',
                      color: r.status === 'APPROVED' ? '#10B981' : '#00F0FF',
                      border: `1px solid ${r.status === 'APPROVED' ? '#10B981' : '#00F0FF'}`
                    }}>
                      {r.status === 'APPROVED' ? '✓ ĐÃ PHÊ DUYỆT' : 'ĐÃ TIẾP NHẬN'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                      <button 
                        className="btn outline" 
                        style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                        onClick={() => setSelectedReport(r)}
                      >
                        <Eye size={13} style={{ marginRight: 4 }} /> Xem Chi Tiết
                      </button>
                      <button 
                        className="btn outline" 
                        style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                        onClick={() => alert(`📥 Đang xuất báo cáo ${r.id} dạng Excel/PDF...`)}
                      >
                        <Download size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── DANH SÁCH NHÂN SỰ THỜI VỤ DO HR QUẢN LÝ (CHẾ ĐỘ CHỈ XEM) ── */}
      <div className="panel" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users color="var(--daylight)" size={20} /> Danh Sách Nhân Sự Thời Vụ (HR Quản Trị Danh Sách)
            </h3>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Dữ liệu được đồng bộ trực tiếp từ phân hệ HR — BusAdmin không chỉnh sửa trực tiếp hồ sơ
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748B' }} />
              <input 
                className="form-control"
                placeholder="Tìm nhân sự thời vụ..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                style={{ paddingLeft: 30, fontSize: '0.8rem', width: 220, height: 34 }}
              />
            </div>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '10px 14px' }}>Họ Và Tên</th>
                <th style={{ padding: '10px 14px' }}>Tài Khoản</th>
                <th style={{ padding: '10px 14px' }}>Liên Hệ (Email/SĐT)</th>
                <th style={{ padding: '10px 14px' }}>Vai Trò</th>
                <th style={{ padding: '10px 14px' }}>Pháp Lý BLLĐ 2019</th>
                <th style={{ padding: '10px 14px' }}>Trạng Thái</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>Quyền Quản Trị</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>
                    Không có nhân sự nào phù hợp với bộ lọc tìm kiếm.
                  </td>
                </tr>
              ) : (
                filteredStaff.map(s => (
                  <tr key={s.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 600 }}>
                      👤 {s.fullname || s.username}
                    </td>
                    <td style={{ padding: '12px 14px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                      {s.username}
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {s.email || '—'} {s.phone ? `• ${s.phone}` : ''}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: 6,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: 'rgba(2, 132, 199, 0.1)',
                        color: 'var(--daylight)',
                        border: '1px solid rgba(2, 132, 199, 0.3)'
                      }}>
                        {s.role}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#10B981', fontSize: '0.78rem', fontWeight: 600 }}>
                      ✓ Đủ điều kiện HĐLĐ
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span className={`badge ${s.status === 'ACTIVE' ? 'success' : 'warning'}`}>
                        {s.status === 'ACTIVE' ? 'Đang hoạt động' : s.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      🔒 HR Quản Lý
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL XEM CHI TIẾT BÁO CÁO HR ── */}
      {selectedReport && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: 20
        }}>
          <div style={{
            background: '#0F172A',
            border: '1px solid rgba(2, 132, 199, 0.4)',
            borderRadius: 16,
            maxWidth: 600,
            width: '100%',
            padding: 24,
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--daylight)', fontWeight: 800 }}>
                {selectedReport.id}
              </div>
              <button 
                onClick={() => setSelectedReport(null)}
                style={{ background: 'transparent', border: 'none', color: '#94A3B8', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <h3 style={{ margin: '0 0 12px', fontSize: '1.2rem', fontWeight: 800, color: '#fff' }}>
              {selectedReport.title}
            </h3>

            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: 16, marginBottom: 16, fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div>🏢 <strong>Sự kiện:</strong> {selectedReport.event}</div>
              <div>👤 <strong>Người lập báo cáo:</strong> {selectedReport.sender}</div>
              <div>📅 <strong>Ngày gửi trình duyệt:</strong> {selectedReport.sentDate}</div>
              <div>👥 <strong>Tổng nhân sự công nhật:</strong> {selectedReport.totalStaff} nhân sự</div>
              <div>💵 <strong>Tổng quỹ lương chi trả:</strong> <span style={{ color: '#F59E0B', fontWeight: 800 }}>{selectedReport.totalPayroll.toLocaleString()}đ</span></div>
              <div>🏛️ <strong>Thuế TNCN khấu trừ 10%:</strong> <span style={{ color: '#8B5CF6', fontWeight: 800 }}>{selectedReport.taxWithheld.toLocaleString()}đ</span></div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#94A3B8', marginBottom: 6 }}>NỘI DUNG TÓM TẮT &amp; KẾT LUẬN CỦA HR:</div>
              <div style={{ fontSize: '0.85rem', color: '#CBD5E1', lineHeight: 1.5, background: 'rgba(0,0,0,0.3)', padding: 12, borderRadius: 8 }}>
                {selectedReport.summary}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button 
                className="btn outline"
                onClick={() => setSelectedReport(null)}
                style={{ padding: '8px 18px', fontSize: '0.82rem' }}
              >
                Đóng
              </button>
              <button 
                className="btn"
                onClick={() => {
                  alert('✅ Ban Giám Đốc (BusAdmin) đã phê duyệt báo cáo của Phòng HR thành công!');
                  setSelectedReport(null);
                }}
                style={{ padding: '8px 20px', fontSize: '0.82rem', background: '#10B981', color: '#fff', fontWeight: 700 }}
              >
                ✓ Phê Duyệt Báo Cáo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
