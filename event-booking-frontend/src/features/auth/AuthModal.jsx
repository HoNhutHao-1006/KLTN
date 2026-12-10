import React, { useState } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  Mail, User, Lock, CheckCircle, ArrowRight, Loader, AlertCircle,
  X, Eye, EyeOff, Building, Award, ShieldCheck, Ticket, ChevronDown, ChevronUp, KeyRound
} from 'lucide-react';

export default function AuthModal({ mode = 'login', onClose, onLogin }) {
  const [isLogin, setIsLogin] = useState(mode === 'login');
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoDrawer, setShowDemoDrawer] = useState(false);

  // Form Fields
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [fn, setFn] = useState('');
  const [em, setEm] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Registration states (Chuẩn đặc tả Use Case 3.5.2)
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [registerSuccess, setRegisterSuccess] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [regRole, setRegRole] = useState('MEMBER'); // MEMBER or PARTNER
  const [companyName, setCompanyName] = useState('');
  const [taxCode, setTaxCode] = useState('');

  // ═══ BƯỚC 3-5: XỬ LÝ ĐĂNG KÝ THEO ĐÚNG ĐẶC TẢ USE CASE 3.5.2 ═══
  const submitRegister = async () => {
    setErrorMessage('');
    setRegisterSuccess('');

    // Luồng 4.1: Kiểm tra rỗng (bỏ trống trường thông tin)
    if (!fn.trim() || !em.trim() || !u.trim() || !p || !confirmPassword) {
      setErrorMessage('Thông tin không hợp lệ: Vui lòng nhập đầy đủ họ tên, tài khoản/email, mật khẩu và xác nhận mật khẩu.');
      return;
    }

    // Luồng 4.1: Kiểm tra định dạng email
    const cleanEmail = em.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setErrorMessage('Thông tin không hợp lệ: Địa chỉ email không đúng định dạng.');
      return;
    }

    // Luồng 4.1: Kiểm tra mật khẩu khớp (mật khẩu xác nhận không khớp)
    if (p !== confirmPassword) {
      setErrorMessage('Mật khẩu không khớp: Mật khẩu xác nhận không trùng khớp với mật khẩu đã nhập.');
      return;
    }

    setRegistering(true);
    try {
      const safeComp = (companyName || '').replace(/"/g, '\\"');
      const safeTax = (taxCode || '').replace(/"/g, '\\"');

      // Bước 5 (Main flow): Lưu thông tin tài khoản mới vào cơ sở dữ liệu
      const res = await fetchGraphQL(`
        mutation RegisterCustomer($username: String!, $password: String!, $role: String!, $fullname: String!, $email: String!, $companyName: String, $taxCode: String) {
          registerCustomer(
            username: $username
            password: $password
            role: $role
            fullname: $fullname
            email: $email
            phone: ""
            companyName: $companyName
            taxCode: $taxCode
          ) {
            id
            username
            role
            fullname
            email
          }
        }
      `, {
        username: u.trim(),
        password: p,
        role: regRole,
        fullname: fn.trim(),
        email: cleanEmail,
        companyName: safeComp,
        taxCode: safeTax
      });

      if (res?.registerCustomer) {
        // Bước 5: Hiển thị thông báo đăng ký tài khoản thành công và chuyển hướng đến trang đăng nhập
        const registeredUser = u.trim();
        setRegisterSuccess('Đăng ký tài khoản thành công. Đang chuyển sang đăng nhập...');
        
        setTimeout(() => {
          setIsLogin(true);
          setU(registeredUser);
          setP('');
          setConfirmPassword('');
          setRegisterSuccess('Đăng ký tài khoản thành công. Vui lòng nhập mật khẩu để tiếp tục.');
        }, 1200);
      }
    } catch (err) {
      const msg = err?.message || '';
      console.warn('Lỗi đăng ký:', err);

      // Luồng 4.1: Tài khoản đã tồn tại trong hệ thống
      if (msg.includes('đã tồn tại') || msg.includes('đã được đăng ký')) {
        setErrorMessage(`Tài khoản đã tồn tại: ${msg}`);
      } else if (msg.includes('không hợp lệ')) {
        setErrorMessage(`Thông tin không hợp lệ: ${msg}`);
      } else {
        // Luồng ngoại lệ (Exception flow): Nếu hệ thống hoặc cơ sở dữ liệu gặp sự cố
        setErrorMessage('Hệ thống gặp sự cố, vui lòng thử lại sau.');
      }
    } finally {
      setRegistering(false);
    }
  };

  // Các thông báo nghiệp vụ hợp lệ theo đặc tả Use Case Đăng nhập (Alternative flow 4.1)
  const LOGIN_BUSINESS_ERRORS = ['Email không tồn tại', 'Tên đăng nhập', 'Số điện thoại', 'Không tìm thấy', 'Mật khẩu không đúng', 'Tài khoản đã', 'Vui lòng nhập'];

  const submitLogin = async () => {
    setErrorMessage('');
    if (!u.trim() || !p) {
      setErrorMessage('Vui lòng nhập đầy đủ email/tên đăng nhập và mật khẩu.');
      return;
    }
    setLoggingIn(true);
    try {
      const res = await fetchGraphQL(
        `query Login($username: String!, $password: String!) { login(username: $username, password: $password) { id username role fullname phone email token avatar gender address salary roleTitle }}`,
        { username: u.trim(), password: p }
      );
      onLogin(res.login);
      onClose();
    } catch (err) {
      const msg = err?.message || '';
      if (LOGIN_BUSINESS_ERRORS.some(m => msg.startsWith(m))) {
        // 4.1: hiển thị thông báo và yêu cầu nhập lại (4.2: quay lại bước 3)
        setErrorMessage(msg);
        if (msg.startsWith('Mật khẩu')) setP('');
      } else {
        // Exception: lỗi kết nối máy chủ / cơ sở dữ liệu
        console.error('Login error:', err);
        setErrorMessage('Hệ thống gặp sự cố, vui lòng thử lại sau.');
      }
    }
    setLoggingIn(false);
  };

  const handleQuickDemoLogin = async (username, role, label) => {
    setErrorMessage('');
    setLoggingIn(true);
    try {
      const res = await fetchGraphQL(
        `query QuickDemoLogin($username: String!, $password: String!) { login(username: $username, password: $password) { id username role fullname phone email token avatar gender address salary roleTitle }}`,
        { username, password: '123' }
      );
      const loggedUser = {
        ...res.login,
        role: role === 'ORGANIZER' ? 'ORGANIZER' : (res.login?.role || role)
      };
      onLogin(loggedUser);
      onClose();
    } catch (err) {
      console.error('Quick demo login error:', err);
      setErrorMessage(err?.message || 'Không thể đăng nhập nhanh vai trò demo. Vui lòng thử lại.');
    } finally {
      setLoggingIn(false);
    }
  };

  return (
    <div className="auth-modal-overlay" onClick={onClose}>
      <div className="auth-modal-card" onClick={e => e.stopPropagation()}>
        
        {/* Nút đóng góc phải */}
        <button className="auth-close-btn" onClick={onClose} title="Đóng cửa sổ">
          <X size={18} />
        </button>

        {/* ═══ CỘT TRÁI: SHOWCASE DI SẢN & ĐẶC QUYỀN LUMINA VIP ═══ */}
        <div className="auth-heritage-panel">
          {/* Watermark Trống Đồng Ngọc Lũ xoay chậm */}
          <img 
            src="/assets/dong_son_authentic.png" 
            alt="Trống Đồng Di Sản" 
            className="auth-heritage-bg-art"
          />

          {/* Top Brand Identity */}
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <polygon points="12,3 14.2,9.8 21,12 14.2,14.2 12,21 9.8,14.2 3,12 9.8,9.8" fill="#E08A1E"/>
                </svg>
              </div>
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: '1.08rem', color: '#EDEDEE' }}>
                Lumina EMS
              </span>
            </div>

            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', fontWeight: 600, lineHeight: 1.3, margin: '8px 0', color: '#EDEDEE' }}>
              Điều hành sản xuất đại nhạc hội & bán vé trực tuyến
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'rgba(237,237,238,0.68)', lineHeight: 1.6, margin: 0 }}>
              Một nền tảng thống nhất cho khán giả mua vé, đối tác B2B, nhà cung cấp thiết bị và đội ngũ hiện trường.
            </p>
          </div>

          {/* 3 Pillars */}
          <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 16, margin: '24px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.10)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Ticket size={16} strokeWidth={1.5} color="#A1A1AA" />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 500, color: '#EDEDEE' }}>Giữ chỗ 10 phút & Vé QR động</div>
                <div style={{ fontSize: '0.75rem', color: 'rgba(237,237,238,0.58)' }}>Sơ đồ phân khu 3D và mã vé xoay vòng chống sao chép</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.10)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Award size={16} strokeWidth={1.5} color="#A1A1AA" />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 500, color: '#EDEDEE' }}>Đấu thầu thiết bị & Kiểm soát 4 mắt</div>
                <div style={{ fontSize: '0.75rem', color: 'rgba(237,237,238,0.58)' }}>Báo giá 3 phương án, cô lập RFQ nhà cung cấp và sổ cái P&L</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.10)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <ShieldCheck size={16} strokeWidth={1.5} color="#A1A1AA" />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 500, color: '#EDEDEE' }}>Đối soát VietQR SePay tự động</div>
                <div style={{ fontSize: '0.75rem', color: 'rgba(237,237,238,0.58)' }}>Gạch nợ tự động theo mã giao dịch và chấm công khuôn mặt</div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{ position: 'relative', zIndex: 2, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: '0.75rem', color: 'rgba(237,237,238,0.5)' }}>
            Xác thực JWT · Phân quyền RBAC 10 vai trò
          </div>
        </div>

        {/* ═══ CỘT PHẢI: FORM TƯƠNG TÁC ĐĂNG NHẬP / ĐĂNG KÝ ═══ */}
        <div className="auth-form-panel">
          
          {/* Tab Switcher */}
          <div className="auth-tab-switcher">
            <button 
              type="button"
              className={`auth-tab-btn ${isLogin ? 'active' : ''}`}
              onClick={() => { setIsLogin(true); setErrorMessage(''); setRegisterSuccess(''); }}
            >
              <Lock size={15} /> Đăng Nhập
            </button>
            <button 
              type="button"
              className={`auth-tab-btn ${!isLogin ? 'active' : ''}`}
              onClick={() => { setIsLogin(false); setErrorMessage(''); setRegisterSuccess(''); }}
            >
              <User size={15} /> Đăng Ký
            </button>
          </div>

          {/* Thông báo lỗi (Luồng thay thế 4.1 & Luồng ngoại lệ theo đặc tả Use Case 3.5.2) */}
          {errorMessage && (
            <div style={{
              background: 'var(--redlight-soft)',
              border: '1px solid rgba(229, 72, 77, 0.35)',
              borderRadius: 8,
              padding: '10px 12px',
              fontSize: '0.82rem',
              color: 'var(--redlight)',
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 500
            }}>
              <AlertCircle size={16} strokeWidth={1.5} style={{ flexShrink: 0 }} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Thông báo thành công (Bước 5: Lưu thông tin tài khoản mới, hiển thị thông báo thành công và chuyển hướng) */}
          {registerSuccess && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1.5px solid rgba(16, 185, 129, 0.5)',
              borderRadius: 12,
              padding: '10px 14px',
              fontSize: '0.84rem',
              color: '#10B981',
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 600
            }}>
              <CheckCircle size={18} />
              <span>{registerSuccess}</span>
            </div>
          )}

          {/* ════ FORM ĐĂNG NHẬP ════ */}
          {isLogin && (
            <div>
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ margin: '0 0 4px', fontSize: '1.2rem', fontFamily: 'var(--font-heading)', fontWeight: 600, color: 'var(--text-headline)' }}>
                  Đăng nhập tài khoản
                </h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Nhập thông tin tài khoản để truy cập không gian làm việc hoặc tủ vé cá nhân
                </p>
              </div>

              {/* Username field */}
              <div className="auth-input-wrapper">
                <input 
                  className="auth-input-field" 
                  placeholder="Email hoặc tên đăng nhập" 
                  value={u} 
                  onChange={e => setU(e.target.value)}
                  autoFocus
                />
                <User size={18} className="auth-input-icon" />
              </div>

              {/* Password field */}
              <div className="auth-input-wrapper">
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  className="auth-input-field" 
                  placeholder="Mật khẩu bí mật (hoặc 123)" 
                  value={p} 
                  onChange={e => setP(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && submitLogin()}
                />
                <Lock size={18} className="auth-input-icon" />
                <button 
                  type="button" 
                  className="auth-eye-btn" 
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Remember & Forgot options */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, fontSize: '0.82rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: 'var(--text-secondary)' }}>
                  <input 
                    type="checkbox" 
                    checked={rememberMe} 
                    onChange={e => setRememberMe(e.target.checked)} 
                    style={{ accentColor: 'var(--spotlight)', borderRadius: 4, width: 15, height: 15 }}
                  />
                  <span>Ghi nhớ đăng nhập</span>
                </label>
                <span style={{ color: 'var(--spotlight)', cursor: 'pointer', fontWeight: 500 }} onClick={() => alert('Vui lòng liên hệ Quản trị viên hệ thống để khôi phục mật khẩu.')}>
                  Quên mật khẩu?
                </span>
              </div>

              {/* Submit CTA Button */}
              <button 
                className="btn" 
                style={{ width: '100%', justifyContent: 'center', padding: '12px', borderRadius: 8, fontSize: '0.92rem', fontWeight: 500 }} 
                onClick={submitLogin}
                disabled={loggingIn}
              >
                {loggingIn ? (
                  <><Loader size={16} className="spin" /> Đang xác thực...</>
                ) : (
                  <><ArrowRight size={16} strokeWidth={1.5} /> Đăng nhập</>
                )}
              </button>

              {/* ── DRAWER: LỐI TẮT TRUY CẬP VAI TRÒ DEMO ── */}
              <div className="auth-demo-drawer">
                <button 
                  type="button"
                  className="auth-demo-toggle-btn"
                  onClick={() => setShowDemoDrawer(!showDemoDrawer)}
                >
                  <KeyRound size={15} strokeWidth={1.5} color="var(--text-secondary)" />
                  <span>Tài khoản thử nghiệm theo vai trò</span>
                  {showDemoDrawer ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>

                {showDemoDrawer && (
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {/* Nhóm 1: Quản Trị & Điều Hành */}
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: 6 }}>
                        Quản trị & Điều hành
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                        {[
                          { label: 'Quản trị hệ thống', u: 'admin', r: 'ADMIN' },
                          { label: 'Quản lý', u: 'bizadmin', r: 'BUSINESS_ADMINISTRATOR' }
                        ].map(d => (
                          <button key={d.u} type="button" className="auth-demo-role-btn" onClick={() => handleQuickDemoLogin(d.u, d.r, d.label)}>
                            <span>{d.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Nhóm 2: Nghiệp Vụ & Vận Hành */}
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: 6 }}>
                        Nghiệp vụ nội bộ
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                        {[
                          { label: 'Nhân viên tổ chức', u: 'organizer', r: 'ORGANIZER' },
                          { label: 'Nhân viên bán vé', u: 'sales', r: 'SALES' },
                          { label: 'Kế toán', u: 'accountant', r: 'ACCOUNTANT' },
                          { label: 'Nhân sự', u: 'hr', r: 'HR' }
                        ].map(d => (
                          <button 
                            key={d.u} 
                            type="button" 
                            className="auth-demo-role-btn" 
                            onClick={() => handleQuickDemoLogin(d.u, d.r, d.label)}
                          >
                            <span>{d.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Nhóm 3: Đối Tác & Khách Hàng */}
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: 6 }}>
                        Đối tác & Nhà cung cấp
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                        {[
                          { label: 'Đối tác B2B', u: 'partner', r: 'PARTNER' },
                          { label: 'Nhà cung cấp', u: 'supplier', r: 'SUPPLIER' }
                        ].map(d => (
                          <button 
                            key={d.u} 
                            type="button" 
                            className="auth-demo-role-btn"
                            onClick={() => handleQuickDemoLogin(d.u, d.r, d.label)}
                          >
                            <span>{d.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ════ FORM ĐĂNG KÝ: CHUẨN ĐẶC TẢ USE CASE 3.5.2 ════ */}
          {!isLogin && (
            <div>
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ margin: '0 0 4px', fontSize: '1.2rem', fontFamily: 'var(--font-heading)', fontWeight: 600, color: 'var(--text-headline)' }}>
                  Đăng ký tài khoản mới
                </h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Chọn loại tài khoản và điền thông tin định danh bên dưới
                </p>
              </div>

              {/* Lựa chọn loại tài khoản */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div 
                  className={`auth-role-card ${regRole === 'MEMBER' ? 'active' : ''}`}
                  onClick={() => setRegRole('MEMBER')}
                >
                  <Ticket size={18} strokeWidth={1.5} color={regRole === 'MEMBER' ? 'var(--spotlight)' : 'var(--text-muted)'} />
                  <div style={{ fontWeight: 600, fontSize: '0.86rem', color: regRole === 'MEMBER' ? 'var(--spotlight)' : 'var(--text-headline)' }}>
                    Khách hàng mua vé
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    Đặt chỗ, thanh toán & nhận vé QR
                  </div>
                </div>

                <div 
                  className={`auth-role-card ${regRole === 'PARTNER' ? 'active' : ''}`}
                  onClick={() => setRegRole('PARTNER')}
                >
                  <Building size={18} strokeWidth={1.5} color={regRole === 'PARTNER' ? 'var(--spotlight)' : 'var(--text-muted)'} />
                  <div style={{ fontWeight: 600, fontSize: '0.86rem', color: regRole === 'PARTNER' ? 'var(--spotlight)' : 'var(--text-headline)' }}>
                    Đối tác doanh nghiệp
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    Thuê tổ chức sự kiện & hội nghị
                  </div>
                </div>
              </div>

              {/* 1. Họ và tên */}
              <div className="auth-input-wrapper">
                <input 
                  className="auth-input-field" 
                  placeholder={regRole === 'PARTNER' ? "Họ và tên người đại diện *" : "Họ và tên của bạn *"} 
                  value={fn} 
                  onChange={e => setFn(e.target.value)} 
                  autoFocus
                />
                <User size={18} className="auth-input-icon" />
              </div>

              {/* Thông tin doanh nghiệp nếu là B2B Partner */}
              {regRole === 'PARTNER' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 10 }}>
                  <div className="auth-input-wrapper">
                    <input 
                      className="auth-input-field" 
                      placeholder="Tên Doanh Nghiệp (Tùy chọn)" 
                      value={companyName} 
                      onChange={e => setCompanyName(e.target.value)} 
                    />
                    <Building size={18} className="auth-input-icon" />
                  </div>
                  <div className="auth-input-wrapper">
                    <input 
                      className="auth-input-field" 
                      placeholder="Mã Số Thuế (Tùy chọn)" 
                      value={taxCode} 
                      onChange={e => setTaxCode(e.target.value)} 
                    />
                    <Award size={18} className="auth-input-icon" />
                  </div>
                </div>
              )}

              {/* 2. Tài khoản / Email: Địa chỉ Email */}
              <div className="auth-input-wrapper">
                <input 
                  type="email" 
                  className="auth-input-field" 
                  placeholder="Địa chỉ Email *" 
                  value={em} 
                  onChange={e => setEm(e.target.value)} 
                />
                <Mail size={18} className="auth-input-icon" />
              </div>

              {/* 3. Tên tài khoản */}
              <div className="auth-input-wrapper">
                <input 
                  className="auth-input-field" 
                  placeholder="Tên tài khoản (username) *" 
                  value={u} 
                  onChange={e => setU(e.target.value)} 
                />
                <User size={18} className="auth-input-icon" />
              </div>

              {/* 4. Mật khẩu & Xác nhận mật khẩu */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="auth-input-wrapper">
                  <input 
                    type={showPassword ? 'text' : 'password'} 
                    className="auth-input-field" 
                    placeholder="Mật khẩu *" 
                    value={p} 
                    onChange={e => setP(e.target.value)} 
                  />
                  <Lock size={18} className="auth-input-icon" />
                  <button 
                    type="button" 
                    className="auth-eye-btn" 
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <div className="auth-input-wrapper">
                  <input 
                    type={showConfirmPassword ? 'text' : 'password'} 
                    className="auth-input-field" 
                    placeholder="Xác nhận mật khẩu *" 
                    value={confirmPassword} 
                    onChange={e => setConfirmPassword(e.target.value)} 
                    onKeyDown={e => e.key === 'Enter' && submitRegister()}
                  />
                  <ShieldCheck size={18} className="auth-input-icon" />
                  <button 
                    type="button" 
                    className="auth-eye-btn" 
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Nút Đăng Ký (Bấm nút Đăng ký theo Bước 3) */}
              <button 
                type="button"
                className="btn" 
                style={{ width: '100%', justifyContent: 'center', padding: '12px', borderRadius: 8, fontSize: '0.92rem', fontWeight: 500, marginTop: 4 }} 
                onClick={submitRegister} 
                disabled={registering}
              >
                {registering ? (
                  <><Loader size={16} className="spin" /> Đang kiểm tra &amp; đăng ký...</>
                ) : (
                  <><ArrowRight size={16} strokeWidth={1.5} /> Đăng ký tài khoản</>
                )}
              </button>

              <div style={{ textAlign: 'center', marginTop: 14, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Đã có tài khoản?{' '}
                <span 
                  style={{ color: 'var(--spotlight)', cursor: 'pointer', fontWeight: 600 }}
                  onClick={() => { setIsLogin(true); setErrorMessage(''); setRegisterSuccess(''); }}
                >
                  Đăng nhập ngay
                </span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

