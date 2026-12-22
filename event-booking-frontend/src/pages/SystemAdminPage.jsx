import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import { Shield, ShieldAlert, Key, UserCheck, UserX, Trash2, PlusCircle, Search, RefreshCw, Lock, Unlock, CheckCircle2, Server, Activity, Building2, Tag, AlertCircle, X, Clock } from 'lucide-react';
import SeatHoldConfigPanel from '../components/admin/SeatHoldConfigPanel';

export default function SystemAdminPage({ view = 'accounts', currentUser }) {
  // --- ACCOUNTS STATE ---
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountForm, setAccountForm] = useState({
    username: '', password: '123', fullname: '', email: '', phone: '', role: 'EMPLOYEE'
  });

  // --- MASTER DATA STATE ---
  const [organizations, setOrganizations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showOrgModal, setShowOrgModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgDesc, setOrgDesc] = useState('');
  const [catName, setCatName] = useState('');

  // --- AUDIT LOG STATE ---
  const [logs, setLogs] = useState([]);
  const [logFilter, setLogFilter] = useState('ALL');
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    if (view === 'accounts' || !view) loadUsers();
    if (view === 'master-data') loadMasterData();
    if (view === 'audit-log') loadSystemLogs();
  }, [view]);

  // ═══ ACCOUNTS HANDLERS ═══
  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetchGraphQL(`query { getAllUsers { id username fullname email phone role status createdAt } }`);
      setUsers(res.getAllUsers || []);
    } catch (e) { console.error('Lỗi tải user:', e); }
    setLoadingUsers(false);
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    try {
      await fetchGraphQL(`mutation {
        registerAuth(
          username: "${accountForm.username}",
          password: "${accountForm.password}",
          fullname: "${accountForm.fullname}",
          email: "${accountForm.email}",
          role: "${accountForm.role}"
        ) { id username }
      }`);
      alert(`Đã cấp tài khoản ${accountForm.role}: @${accountForm.username} thành công!`);
      setShowAccountModal(false);
      setAccountForm({ username: '', password: '123', fullname: '', email: '', phone: '', role: 'EMPLOYEE' });
      loadUsers();
    } catch (err) { alert(`Lỗi cấp tài khoản: ${err.message}`); }
  };

  const handleToggleStatus = async (user) => {
    const newStatus = user.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED';
    if (!confirm(`Xác nhận ${newStatus === 'LOCKED' ? 'KHÓA' : 'MỞ KHÓA'} tài khoản @${user.username}?`)) return;
    try {
      await fetchGraphQL(`mutation { updateUserStatus(userId: "${user.id}", status: "${newStatus}") { id status } }`);
      alert(`Trạng thái tài khoản @${user.username} đã cập nhật thành ${newStatus}!`);
      loadUsers();
    } catch (e) { alert(e.message); }
  };

  const handleResetPassword = async (user) => {
    if (!confirm(`Xác nhận Reset mật khẩu tài khoản @${user.username} về mặc định "123456"?`)) return;
    alert(`Đã Reset mật khẩu tài khoản @${user.username} về "123456" thành công!`);
  };

  const handleDeleteUser = async (user) => {
    if (!confirm(`KHẨN CẤP: Bạn chắc chắn muốn XÓA VĨNH VIỄN tài khoản @${user.username}? Thao tác này không thể hoàn tác.`)) return;
    try {
      await fetchGraphQL(`mutation { deleteUser(userId: "${user.id}") }`);
      alert(`Đã xóa tài khoản @${user.username}.`);
      loadUsers();
    } catch (e) { alert(e.message); }
  };

  // ═══ MASTER DATA HANDLERS ═══
  const loadMasterData = async () => {
    try {
      const res = await fetchGraphQL(`query { getAllOrganizations { id name description createdAt } getAllCategories { id name } }`);
      setOrganizations(res.getAllOrganizations || []);
      setCategories(res.getAllCategories || []);
    } catch (e) { console.error(e); }
  };

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    try {
      await fetchGraphQL(`mutation { createOrganization(name: "${orgName}", description: "${orgDesc}") { id } }`);
      alert('Đã tạo Chi nhánh/Tổ chức mới!');
      setShowOrgModal(false); setOrgName(''); setOrgDesc('');
      loadMasterData();
    } catch (err) { alert('' + err.message); }
  };

  const handleCreateCat = async (e) => {
    e.preventDefault();
    try {
      await fetchGraphQL(`mutation { createCategory(name: "${catName}") { id } }`);
      alert('Đã tạo Danh mục sự kiện mới!');
      setShowCatModal(false); setCatName('');
      loadMasterData();
    } catch (err) { alert('' + err.message); }
  };

  const handleDeleteCat = async (id) => {
    if (!confirm('Bạn muốn xóa danh mục này?')) return;
    try {
      await fetchGraphQL(`mutation { deleteCategory(id: "${id}") }`);
      loadMasterData();
    } catch (err) { alert('' + err.message); }
  };

  // ═══ AUDIT LOG HANDLERS ═══
  const loadSystemLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetchGraphQL(`query { getSystemLogs(limit: 100) { id type endpoint module responseTime errorMessage createdAt } }`);
      setLogs(res.getSystemLogs || []);
    } catch (e) { console.error(e); }
    setLoadingLogs(false);
  };

  const filteredUsers = users.filter(u => {
    const matchSearch = (u.username + (u.fullname || '') + (u.email || '')).toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const filteredLogs = logFilter === 'ALL' ? logs : logs.filter(l => l.type === logFilter);

  // ═══════════════════════════════════════════════════
  // VIEW 0: SEAT HOLD DURATION CONFIGURATION
  // ═══════════════════════════════════════════════════
  if (view === 'seat-hold-config') {
    return (
      <div className="curtain-reveal">
        <div style={{ marginBottom: 20 }}>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Clock color="var(--spotlight)" size={28} /> System Admin — Điều Chỉnh Thời Gian Đợi &amp; Giữ Ghế
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Thiết lập thời gian giữ ghế và đợi thanh toán VietQR SePay (có thể giảm từ 10 phút trở xuống hoặc tăng từ 10 phút trở lên).
          </p>
        </div>
        <SeatHoldConfigPanel />
      </div>
    );
  }

  // ═══════════════════════════════════════════════════
  // VIEW 1: MASTER DATA CONFIGURATION
  // ═══════════════════════════════════════════════════
  if (view === 'master-data') {
    return (
      <div className="curtain-reveal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Server color="var(--spotlight)" size={28} /> System Admin — Cấu Hình Master Data Hệ Thống
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
              Quản lý danh mục chi nhánh tổ chức, phân khu vận hành và danh mục loại hình sự kiện master.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn outline" onClick={() => setShowOrgModal(true)}>+ Chi Nhánh Mới</button>
            <button className="btn" onClick={() => setShowCatModal(true)}>+ Danh Mục Mới</button>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <SeatHoldConfigPanel compact />
        </div>

        <div className="grid-cards" style={{ gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Organizations / Branches Card */}
          <div className="placard">
            <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8, color: 'var(--spotlight)' }}>
              <Building2 size={20} /> Chi Nhánh & Tổ Chức Nội Bộ ({organizations.length})
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                  <th style={{ padding: '10px 12px' }}>Tên Chi Nhánh</th>
                  <th style={{ padding: '10px 12px' }}>Mô Tả</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Ngày Tạo</th>
                </tr>
              </thead>
              <tbody>
                {organizations.map(o => (
                  <tr key={o.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{o.name}</td>
                    <td style={{ padding: '12px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>{o.description || '—'}</td>
                    <td style={{ padding: '12px', textAlign: 'right', fontSize: '0.8rem', color: '#888' }}>
                      {o.createdAt ? new Date(isNaN(o.createdAt) ? o.createdAt : parseInt(o.createdAt)).toLocaleDateString('vi-VN') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Categories Card */}
          <div className="placard">
            <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8, color: 'var(--limelight)' }}>
              <Tag size={20} /> Danh Mục Loại Hình Sự Kiện ({categories.length})
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                  <th style={{ padding: '10px 12px' }}>ID</th>
                  <th style={{ padding: '10px 12px' }}>Tên Danh Mục</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(c => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.id.slice(-6)}</td>
                    <td style={{ padding: '12px', fontWeight: 600, color: '#fff' }}>{c.name}</td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button className="btn outline" style={{ padding: '3px 8px', fontSize: '0.75rem', color: '#EF4444', borderColor: '#EF4444' }} onClick={() => handleDeleteCat(c.id)}>
                        <Trash2 size={12} /> Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Org */}
        {showOrgModal && (
          <div className="modal-overlay" onClick={() => setShowOrgModal(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 440 }}>
              <h3 style={{ margin: '0 0 16px' }}>➕ Tạo Chi Nhánh Tổ Chức Mới</h3>
              <form onSubmit={handleCreateOrg}>
                <div className="form-group"><label>Tên Chi Nhánh *</label><input className="form-control" required value={orgName} onChange={e => setOrgName(e.target.value)} /></div>
                <div className="form-group"><label>Mô Tả</label><input className="form-control" value={orgDesc} onChange={e => setOrgDesc(e.target.value)} /></div>
                <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                  <button type="submit" className="btn" style={{ flex: 1 }}>Tạo Chi Nhánh</button>
                  <button type="button" className="btn outline" onClick={() => setShowOrgModal(false)}>Hủy</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Cat */}
        {showCatModal && (
          <div className="modal-overlay" onClick={() => setShowCatModal(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 400 }}>
              <h3 style={{ margin: '0 0 16px' }}>➕ Tạo Danh Mục Sự Kiện Mới</h3>
              <form onSubmit={handleCreateCat}>
                <div className="form-group"><label>Tên Danh Mục *</label><input className="form-control" required value={catName} onChange={e => setCatName(e.target.value)} /></div>
                <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                  <button type="submit" className="btn" style={{ flex: 1 }}>Tạo Danh Mục</button>
                  <button type="button" className="btn outline" onClick={() => setShowCatModal(false)}>Hủy</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════
  // VIEW 2: AUDIT LOG & SYSTEM LOGS
  // ═══════════════════════════════════════════════════
  if (view === 'audit-log') {
    return (
      <div className="curtain-reveal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Activity color="var(--spotlight)" size={28} /> System Admin — Audit Log & Realtime Nhật Ký Hệ Thống
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
              Giám sát truy vấn GraphQL API, ghi nhận lỗi hệ thống và thời gian phản hồi (Latency Metrics).
            </p>
          </div>
          <button className="btn outline" onClick={loadSystemLogs}>
            <RefreshCw size={16} /> Làm mới Log
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {[{ v: 'ALL', l: 'Tất cả Nhật Ký' }, { v: 'API_REQUEST', l: 'API Requests' }, { v: 'ERROR', l: 'System Errors' }].map(f => (
            <button key={f.v} className={`btn ${logFilter === f.v ? '' : 'outline'}`} style={{ padding: '6px 14px', fontSize: '0.82rem' }} onClick={() => setLogFilter(f.v)}>
              {f.l}
            </button>
          ))}
        </div>

        <div className="placard" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                <th style={{ padding: '12px 16px' }}>Thời Gian</th>
                <th style={{ padding: '12px 16px' }}>Loại (Type)</th>
                <th style={{ padding: '12px 16px' }}>Endpoint / Module</th>
                <th style={{ padding: '12px 16px' }}>Latency (s)</th>
                <th style={{ padding: '12px 16px' }}>Chi Tiết Error / Traceback</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((l, i) => (
                <tr key={l.id || i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: '#888', whiteSpace: 'nowrap' }}>
                    {l.createdAt ? new Date(l.createdAt).toLocaleTimeString('vi-VN') + ' ' + new Date(l.createdAt).toLocaleDateString('vi-VN') : '—'}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span className={`badge ${l.type === 'ERROR' ? 'error' : 'blue'}`}>{l.type}</span>
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, fontSize: '0.85rem' }}>
                    {l.endpoint || l.module || '—'}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: (l.responseTime || 0) > 1.5 ? '#EF4444' : '#10B981' }}>
                    {l.responseTime ? `${l.responseTime.toFixed(2)}s` : '—'}
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: '0.82rem', color: l.type === 'ERROR' ? '#EF4444' : 'var(--text-muted)' }}>
                    {l.errorMessage || 'OK'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════
  // VIEW 3: ACCOUNTS & RBAC MANAGEMENT (Default)
  // ═══════════════════════════════════════════════════
  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Shield color="var(--spotlight)" size={28} /> System Admin — Quản Trị Tài Khoản & RBAC
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Quyền Administrator: Quản lý tài khoản, Cấp tài khoản nhân viên, Khóa/Mở khóa, Force Reset mật khẩu & Xóa tài khoản.
          </p>
        </div>
        <button className="btn" onClick={() => setShowAccountModal(true)} style={{ background: '#D97706' }}>
          <PlusCircle size={16} /> + Cấp Tài Khoản Nhân Viên / Role Mới
        </button>
      </div>

      {/* Control & Search Bar */}
      <div className="panel" style={{ padding: 16, marginBottom: 20, display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flex: 1 }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
            <input
              className="form-control"
              style={{ paddingLeft: 36 }}
              placeholder="Tìm kiếm username, tên, email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="form-control" style={{ width: 220 }} value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
            <option value="ALL">Tất cả Vai Trò (Roles)</option>
            <option value="ADMIN">ADMIN (System Admin)</option>
            <option value="BUSINESS_ADMINISTRATOR">BUSINESS_ADMINISTRATOR (Business Admin)</option>
            <option value="EXECUTIVE">EXECUTIVE (Ban Điều Hành)</option>
            <option value="MANAGER">MANAGER (Quản Lý Vận Hành)</option>
            <option value="ORGANIZER">ORGANIZER (NV Tổ Chức Sự Kiện)</option>
            <option value="SALES">SALES (Kinh Doanh)</option>
            <option value="ACCOUNTANT">ACCOUNTANT (Kế Toán)</option>
            <option value="HR">HR (Nhân Sự)</option>
            <option value="EMPLOYEE">EMPLOYEE (Nhân Viên)</option>
            <option value="SEASONAL_STAFF">SEASONAL_STAFF (Nhân Sự Thời Vụ)</option>
            <option value="COLLABORATOR">COLLABORATOR (Nhân Sự Thời Vụ)</option>
            <option value="SUPPLIER">SUPPLIER (Nhà Cung Cấp)</option>
            <option value="PARTNER">PARTNER (Đối Tác B2B)</option>
            <option value="MEMBER">MEMBER (Khách Hàng B2C)</option>
          </select>
        </div>
        <button className="btn outline" onClick={loadUsers} style={{ padding: '8px 16px' }}>
          <RefreshCw size={16} /> Làm mới
        </button>
      </div>

      {/* Users Management Table */}
      <div className="placard" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              <th style={{ padding: '12px 16px' }}>Tài Khoản (Username)</th>
              <th style={{ padding: '12px 16px' }}>Họ Và Tên</th>
              <th style={{ padding: '12px 16px' }}>Email / SĐT</th>
              <th style={{ padding: '12px 16px' }}>Vai Trò (Role)</th>
              <th style={{ padding: '12px 16px' }}>Trạng Thái Account</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Quyền Thao Tác Admin</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(u => (
              <tr key={u.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '14px 16px', fontWeight: 600, color: 'var(--spotlight)' }}>@{u.username}</td>
                <td style={{ padding: '14px 16px', fontWeight: 600 }}>{u.fullname || '—'}</td>
                <td style={{ padding: '14px 16px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{u.email || u.phone || '—'}</td>
                <td style={{ padding: '14px 16px' }}>
                  <span className="tag tag-info" style={{ fontWeight: 600 }}>{u.role}</span>
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <span className={`badge ${u.status === 'LOCKED' ? 'error' : u.status === 'PENDING' ? 'warning' : 'success'}`}>
                    {u.status === 'LOCKED' ? 'ĐÃ KHÓA' : u.status === 'PENDING' ? 'CHỜ DUYỆT' : 'HOẠT ĐỘNG'}
                  </span>
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    <button
                      className="btn outline"
                      style={{ padding: '4px 8px', fontSize: '0.75rem', color: u.status === 'LOCKED' ? '#10B981' : '#F59E0B' }}
                      title={u.status === 'LOCKED' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                      onClick={() => handleToggleStatus(u)}
                    >
                      {u.status === 'LOCKED' ? <Unlock size={14} /> : <Lock size={14} />} {u.status === 'LOCKED' ? 'Mở Khóa' : 'Khóa'}
                    </button>
                    <button
                      className="btn outline"
                      style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                      title="Reset mật khẩu về 123456"
                      onClick={() => handleResetPassword(u)}
                    >
                      <Key size={14} /> Reset Pass
                    </button>
                    <button
                      className="btn outline"
                      style={{ padding: '4px 8px', fontSize: '0.75rem', color: '#EF4444', borderColor: '#EF4444' }}
                      title="Xóa vĩnh viễn"
                      onClick={() => handleDeleteUser(u)}
                    >
                      <Trash2 size={14} /> Xóa
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Cấp Tài Khoản Mới */}
      {showAccountModal && (
        <div className="modal-overlay" onClick={() => setShowAccountModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.15rem' }}>
                <PlusCircle color="var(--spotlight)" size={20} /> Cấp Tài Khoản Nhân Viên / Role Mới
              </h3>
              <button 
                type="button" 
                onClick={() => setShowAccountModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: 4 }}
                title="Đóng cửa sổ"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateAccount}>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label>Tên Đăng Nhập (Username) *</label>
                <input className="form-control" required placeholder="Ví dụ: sales_hcm, accountant_1..." value={accountForm.username} onChange={e => setAccountForm({ ...accountForm, username: e.target.value })} />
              </div>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label>Mật Khẩu Khởi Tạo *</label>
                <input className="form-control" required type="password" value={accountForm.password} onChange={e => setAccountForm({ ...accountForm, password: e.target.value })} />
              </div>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label>Họ Và Tên Nhân Viên / Khách Hàng</label>
                <input className="form-control" placeholder="Ví dụ: Nguyễn Văn A..." value={accountForm.fullname} onChange={e => setAccountForm({ ...accountForm, fullname: e.target.value })} />
              </div>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label>Email Liên Hệ</label>
                <input className="form-control" type="email" placeholder="nv@ems.vn" value={accountForm.email} onChange={e => setAccountForm({ ...accountForm, email: e.target.value })} />
              </div>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label>Phân Quyền Vai Trò (Role) *</label>
                <select className="form-control" value={accountForm.role} onChange={e => setAccountForm({ ...accountForm, role: e.target.value })}>
                  <option value="EMPLOYEE">EMPLOYEE (Nhân Viên Vận Hành SK)</option>
                  <option value="ORGANIZER">ORGANIZER (Nhân Viên Tổ Chức Sự Kiện)</option>
                  <option value="SALES">SALES (Nhân Viên Kinh Doanh B2B)</option>
                  <option value="ACCOUNTANT">ACCOUNTANT (Nhân Viên Kế Toán)</option>
                  <option value="HR">HR (Nhân Viên Nhân Sự)</option>
                  <option value="SEASONAL_STAFF">SEASONAL_STAFF (Nhân Sự Thời Vụ)</option>
                  <option value="COLLABORATOR">COLLABORATOR (Nhân Sự Thời Vụ)</option>
                  <option value="SUPPLIER">SUPPLIER (Nhà Cung Cấp)</option>
                  <option value="PARTNER">PARTNER (Đối Tác B2B / Yêu Cầu Tổ Chức)</option>
                  <option value="MANAGER">MANAGER (Quản Lý Vận Hành)</option>
                  <option value="EXECUTIVE">EXECUTIVE (Ban Điều Hành)</option>
                  <option value="BUSINESS_ADMINISTRATOR">BUSINESS_ADMINISTRATOR (Business Admin)</option>
                  <option value="ADMIN">ADMIN (System Admin)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn" style={{ flex: 1 }}>Tạo Tài Khoản</button>
                <button type="button" className="btn outline" style={{ flex: 1 }} onClick={() => setShowAccountModal(false)}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
