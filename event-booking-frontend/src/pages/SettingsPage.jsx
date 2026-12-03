import React, { useState, useRef, useMemo, useEffect } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import { resolveFileUrl, UPLOAD_AVATAR_URL } from '../api/config';
import { normalizeRole } from '../utils/roleUtils';
import { 
  Camera, Building2, User, Lock, ShieldCheck, CheckCircle2, 
  MapPin, Mail, Phone, FileText, Sparkles, AlertCircle,
  Save, KeyRound, Briefcase, Trash2, Copy, Check, ExternalLink,
  CreditCard, Landmark, Shield, Award, Calendar, DollarSign
} from 'lucide-react';

/**
 * Ánh xạ tên vai trò hiển thị sang tiếng Việt chuẩn theo quy định hệ thống
 */
const ROLE_LABELS = {
  BUSINESS_ADMINISTRATOR: 'Quản trị kinh doanh (BizAdmin)',
  MANAGER: 'Quản lý (Manager)',
  ORGANIZER: 'Nhân viên tổ chức (Employee)',
  EMPLOYEE: 'Nhân viên tổ chức (Employee)',
  SALES: 'Nhân viên bán vé (Sales)',
  ACCOUNTANT: 'Kế toán',
  HR: 'Nhân sự (HR)',
  ADMIN: 'Quản trị hệ thống (System Admin)',
  PARTNER: 'Đối tác Doanh nghiệp (B2B)',
  b2b: 'Đối tác Doanh nghiệp (B2B)',
  MEMBER: 'Khán giả thành viên',
  COLLABORATOR: 'Cộng tác viên hiện trường',
  FIELD_STAFF: 'Nhân viên hiện trường',
  SEASONAL_STAFF: 'Nhân viên thời vụ',
  SUPPLIER: 'Nhà cung cấp'
};

/**
 * Danh sách ngân hàng lớn tại Việt Nam phục vụ thanh toán & đối soát
 */
const VIETNAM_BANKS = [
  'Vietcombank (VCB) - Ngân hàng Ngoại thương Việt Nam',
  'Techcombank (TCB) - Ngân hàng Kỹ thương Việt Nam',
  'MB Bank (MB) - Ngân hàng Quân đội',
  'VietinBank (CTG) - Ngân hàng Công thương Việt Nam',
  'BIDV - Ngân hàng Đầu tư và Phát triển Việt Nam',
  'ACB - Ngân hàng Á Châu',
  'VPBank - Ngân hàng Việt Nam Thịnh Vượng',
  'TPBank - Ngân hàng Tiên Phong',
  'Sacombank - Ngân hàng Sài Gòn Thương Tín',
  'HDBank - Ngân hàng Phát triển TP.HCM',
  'MSB - Ngân hàng Hàng Hải Việt Nam',
  'VIB - Ngân hàng Quốc tế Việt Nam',
  'Khác (Nhập thủ công)'
];

export default function SettingsPage({ currentUser, onUserUpdate }) {
  const normalizedRole = normalizeRole(currentUser?.role);
  const isMember = normalizedRole === 'MEMBER';
  const isB2B = normalizedRole === 'PARTNER' || normalizedRole === 'SUPPLIER';

  // Tab mặc định: B2B xem 'company', khách hàng & nhân sự xem 'personal'
  const [activeTab, setActiveTab] = useState(() => isB2B ? 'company' : 'personal');
  const userId = currentUser?.id || currentUser?._id || '';

  // ── 1. THÔNG TIN CÁ NHÂN ──
  const [fn, setFn] = useState(currentUser?.fullname || currentUser?.username || '');
  const [em, setEm] = useState(currentUser?.email || '');
  const [ph, setPh] = useState(currentUser?.phone || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [gender, setGender] = useState(currentUser?.gender || 'Nam');
  const [roleTitle, setRoleTitle] = useState(currentUser?.roleTitle || ROLE_LABELS[normalizedRole] || '');
  const [bankName, setBankName] = useState(currentUser?.bankName || 'MB Bank (MB) - Ngân hàng Quân đội');
  const [bankAccount, setBankAccount] = useState(currentUser?.bankAccount || '');
  const [avatar, setAvatar] = useState(currentUser?.avatar || '');
  const salary = currentUser?.salary || 0;

  // Đồng bộ dữ liệu mới nhất trực tiếp từ MongoDB khi mở trang Hồ sơ
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchGraphQL(`
      query GetUserProfile($id: ID!) {
        getUserProfile(id: $id) {
          id fullname email phone address gender roleTitle bankName bankAccount
          companyName taxCode businessType businessAddress eInvoiceEmail avatar
        }
      }
    `, { id: userId })
      .then((res) => {
        if (!active) return;
        const fresh = res?.getUserProfile;
        if (!fresh) return;
        if (fresh.fullname !== undefined && fresh.fullname !== null) setFn(fresh.fullname);
        if (fresh.email !== undefined && fresh.email !== null) setEm(fresh.email);
        if (fresh.phone !== undefined && fresh.phone !== null) setPh(fresh.phone);
        if (fresh.address !== undefined && fresh.address !== null) setAddress(fresh.address);
        if (fresh.gender) setGender(fresh.gender);
        if (fresh.roleTitle !== undefined && fresh.roleTitle !== null) setRoleTitle(fresh.roleTitle);
        if (fresh.bankName) setBankName(fresh.bankName);
        if (fresh.bankAccount !== undefined && fresh.bankAccount !== null) setBankAccount(fresh.bankAccount);
        if (fresh.avatar !== undefined && fresh.avatar !== null) setAvatar(fresh.avatar);
        if (fresh.companyName) setCompanyName(fresh.companyName);
        if (fresh.taxCode) setTaxCode(fresh.taxCode);
        if (fresh.businessType) setBusinessType(fresh.businessType);
        if (fresh.businessAddress) setBusinessAddress(fresh.businessAddress);
        if (fresh.eInvoiceEmail) setEInvoiceEmail(fresh.eInvoiceEmail);

        const stored = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const merged = { ...stored, ...fresh, id: fresh.id || stored.id };
        localStorage.setItem('currentUser', JSON.stringify(merged));
        if (onUserUpdate) onUserUpdate(merged);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [userId]);

  // ── 2. THÔNG TIN PHÁP NHÂN DOANH NGHIỆP (Chỉ dùng cho B2B / Supplier) ──
  const [companyName, setCompanyName] = useState(currentUser?.companyName || (isB2B ? 'Công Ty Cổ Phần Đối Tác Lumina B2B' : ''));
  const [taxCode, setTaxCode] = useState(currentUser?.taxCode || (isB2B ? '0318992341' : ''));
  const [businessType, setBusinessType] = useState(currentUser?.businessType || 'Công Ty Cổ Phần (JSC)');
  const [businessAddress, setBusinessAddress] = useState(currentUser?.businessAddress || (isB2B ? 'Tầng 18, Tòa nhà Vincom Center, 72 Lê Thánh Tôn, P. Bến Nghé, Quận 1, TP. Hồ Chí Minh' : ''));
  const [eInvoiceEmail, setEInvoiceEmail] = useState(currentUser?.eInvoiceEmail || currentUser?.email || '');

  // ── 3. BẢO MẬT & MẬT KHẨU ──
  const [oldP, setOldP] = useState('');
  const [newP, setNewP] = useState('');
  const [confirmP, setConfirmP] = useState('');

  // Trạng thái thao tác & Toast thông báo
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const fileRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const handleCopy = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    showToast(`Đã sao chép ${fieldName}!`, 'success');
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Tính điểm % hoàn thiện hồ sơ
  const profileCompleteness = useMemo(() => {
    let score = 0;
    if (fn) score += 20;
    if (em) score += 20;
    if (ph) score += 15;
    if (avatar) score += 15;
    if (isB2B) {
      if (companyName) score += 15;
      if (taxCode) score += 15;
    } else {
      if (address) score += 15;
      if (bankAccount) score += 15;
    }
    return Math.min(100, score);
  }, [fn, em, ph, avatar, address, bankAccount, companyName, taxCode, isB2B]);

  // Xử lý upload ảnh đại diện
  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await fetch(UPLOAD_AVATAR_URL, { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success && data.fileUrl) {
        if (userId) {
          try {
            await fetchGraphQL(`mutation { updateAvatar(userId: "${userId}", avatar: "${data.fileUrl}") { id avatar } }`);
          } catch (gqlErr) {
            console.warn('Backend updateAvatar sync warning:', gqlErr);
          }
        }
        setAvatar(data.fileUrl);
        const saved = JSON.parse(localStorage.getItem('currentUser') || '{}');
        saved.avatar = data.fileUrl;
        localStorage.setItem('currentUser', JSON.stringify(saved));
        if (onUserUpdate) onUserUpdate(saved);
        showToast('Cập nhật ảnh đại diện thành công!', 'success');
      } else {
        showToast('Lỗi tải ảnh: ' + (data.error || 'Máy chủ không phản hồi'), 'error');
      }
    } catch (err) {
      showToast('Lỗi tải ảnh: ' + err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  // Xử lý gỡ ảnh đại diện
  const handleRemoveAvatar = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn gỡ ảnh đại diện hiện tại không?')) return;
    setUploading(true);
    try {
      if (userId) {
        try {
          await fetchGraphQL(`mutation { updateAvatar(userId: "${userId}", avatar: "") { id avatar } }`);
        } catch (gqlErr) {
          console.warn('Backend updateAvatar empty warning:', gqlErr);
        }
      }
      setAvatar('');
      if (fileRef.current) fileRef.current.value = '';
      const saved = JSON.parse(localStorage.getItem('currentUser') || '{}');
      saved.avatar = '';
      localStorage.setItem('currentUser', JSON.stringify(saved));
      if (onUserUpdate) onUserUpdate(saved);
      showToast('Đã gỡ ảnh đại diện về mặc định.', 'success');
    } catch (err) {
      showToast('Lỗi khi gỡ ảnh: ' + err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  // Lưu thông tin hồ sơ
  const handleSaveProfile = async () => {
    if (isB2B) {
      if (!companyName.trim()) {
        showToast('Vui lòng nhập tên Công ty / Doanh nghiệp', 'error');
        return;
      }
      if (!taxCode.trim() || !/^\d{10}(-\d{3})?$/.test(taxCode.trim())) {
        showToast('Mã số thuế không hợp lệ (yêu cầu 10 hoặc 14 chữ số)', 'error');
        return;
      }
    } else {
      if (!fn.trim()) {
        showToast(isMember ? 'Vui lòng nhập họ và tên của bạn' : 'Vui lòng nhập họ và tên nhân viên', 'error');
        return;
      }
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.trim())) {
        showToast('Địa chỉ email không hợp lệ', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      let updatedFromServer = null;
      if (userId) {
        const mutation = `
          mutation UpdateUserProfile(
            $id: ID!,
            $fullname: String,
            $phone: String,
            $email: String,
            $address: String,
            $gender: String,
            $roleTitle: String,
            $bankName: String,
            $bankAccount: String,
            $taxCode: String,
            $companyName: String,
            $businessType: String,
            $businessAddress: String,
            $eInvoiceEmail: String,
            $avatar: String
          ) {
            updateUserProfile(
              id: $id,
              fullname: $fullname,
              phone: $phone,
              email: $email,
              address: $address,
              gender: $gender,
              roleTitle: $roleTitle,
              bankName: $bankName,
              bankAccount: $bankAccount,
              taxCode: $taxCode,
              companyName: $companyName,
              businessType: $businessType,
              businessAddress: $businessAddress,
              eInvoiceEmail: $eInvoiceEmail,
              avatar: $avatar
            ) {
              id
              fullname
              phone
              email
              address
              gender
              roleTitle
              bankName
              bankAccount
              companyName
              taxCode
              businessType
              businessAddress
              eInvoiceEmail
              avatar
            }
          }
        `;
        const res = await fetchGraphQL(mutation, {
          id: userId,
          fullname: fn.trim(),
          phone: ph.trim(),
          email: em.trim(),
          address: address.trim(),
          gender,
          roleTitle: isMember ? '' : roleTitle.trim(),
          bankName,
          bankAccount: bankAccount.trim(),
          taxCode: isMember ? '' : taxCode.trim(),
          companyName: isB2B ? companyName.trim() : '',
          businessType: isB2B ? businessType : '',
          businessAddress: isB2B ? businessAddress.trim() : '',
          eInvoiceEmail: isB2B ? eInvoiceEmail.trim() : '',
          avatar
        });
        updatedFromServer = res?.updateUserProfile || null;
        if (!updatedFromServer) {
          throw new Error('Máy chủ không xác nhận cập nhật hồ sơ. Vui lòng thử lại.');
        }
      }

      // Đồng bộ localStorage & React state từ dữ liệu đã lưu trên MongoDB
      const saved = JSON.parse(localStorage.getItem('currentUser') || '{}');
      const merged = {
        ...saved,
        ...(updatedFromServer || {}),
        fullname: fn.trim(),
        phone: ph.trim(),
        email: em.trim(),
        address: address.trim(),
        gender,
        roleTitle: isMember ? '' : roleTitle.trim(),
        bankName,
        bankAccount: bankAccount.trim(),
        avatar
      };
      if (isB2B) {
        merged.companyName = companyName.trim();
        merged.taxCode = taxCode.trim();
        merged.businessType = businessType;
        merged.businessAddress = businessAddress.trim();
        merged.eInvoiceEmail = eInvoiceEmail.trim();
      }
      localStorage.setItem('currentUser', JSON.stringify(merged));
      if (onUserUpdate) onUserUpdate(merged);

      showToast('✅ Đã lưu toàn bộ thông tin hồ sơ thành công!', 'success');
    } catch (e) {
      console.error('Lỗi cập nhật hồ sơ backend:', e);
      showToast('❌ Lưu thất bại: ' + (e.message || 'Không thể kết nối máy chủ'), 'error');
    } finally {
      setSaving(false);
    }
  };

  // Đổi mật khẩu
  const handleChangePassword = async () => {
    if (!oldP || !newP) {
      showToast('Vui lòng nhập mật khẩu cũ và mật khẩu mới!', 'error');
      return;
    }
    if (newP.length < 6) {
      showToast('Mật khẩu mới phải có tối thiểu 6 ký tự!', 'error');
      return;
    }
    if (newP !== confirmP) {
      showToast('Mật khẩu xác nhận không khớp với mật khẩu mới!', 'error');
      return;
    }
    try {
      await fetchGraphQL(`mutation { changePassword(userId: "${userId}", oldPass: "${oldP}", newPass: "${newP}") }`);
      showToast('Đổi mật khẩu thành công! Hãy ghi nhớ mật khẩu mới.', 'success');
      setOldP('');
      setNewP('');
      setConfirmP('');
    } catch (e) {
      showToast('Lỗi đổi mật khẩu: ' + e.message, 'error');
    }
  };

  const avatarSrc = avatar ? resolveFileUrl(avatar) : null;
  const initials = (fn || currentUser?.username || 'LM').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const roleDisplay = isMember
    ? 'Khách hàng / Khán giả thành viên'
    : (roleTitle || ROLE_LABELS[normalizedRole] || currentUser?.role || 'Thành viên Lumina');

  // Định dạng tiền tệ VND
  const formatVND = (num) => {
    if (!num) return '0 ₫';
    return Number(num).toLocaleString('vi-VN') + ' ₫';
  };

  return (
    <div style={{ maxWidth: 1200, margin: '20px auto 60px', padding: '0 20px', fontFamily: 'inherit' }}>
      
      {/* ── TOAST THÔNG BÁO NỔI GÓC PHẢI ── */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 20px',
          borderRadius: 12,
          background: toast.type === 'success' ? '#064E3B' : '#7F1D1D',
          border: `1px solid ${toast.type === 'success' ? '#10B981' : '#EF4444'}`,
          color: '#FFF',
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          fontSize: '0.88rem',
          fontWeight: 700,
          animation: 'slideIn 0.25s ease-out'
        }}>
          {toast.type === 'success' ? <CheckCircle2 size={18} color="#10B981" /> : <AlertCircle size={18} color="#EF4444" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ── TIÊU ĐỀ TRANG & TIẾN ĐỘ HOÀN THIỆN HỒ SƠ ── */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 24,
        paddingBottom: 16,
        borderBottom: '1px solid var(--border-color)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900, color: '#FFF' }}>
              {isB2B ? 'Cài Đặt & Hồ Sơ Pháp Nhân Đối Tác' : isMember ? 'Hồ Sơ & Thông Tin Khách Hàng' : 'Cài Đặt & Hồ Sơ Cá Nhân Nhân Sự'}
            </h1>
            <span style={{ fontSize: '0.72rem', padding: '3px 8px', borderRadius: 6, background: 'rgba(2, 132, 199, 0.12)', color: 'var(--daylight)', fontWeight: 800 }}>
              LUMINA EMS
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            {isB2B 
              ? 'Quản lý thông tin định danh cá nhân, hồ sơ pháp nhân doanh nghiệp và xác thực bảo mật tài khoản.'
              : isMember
                ? 'Quản lý thông tin cá nhân, email nhận vé điện tử QR, tài khoản hoàn tiền và bảo mật đăng nhập.'
                : 'Quản lý thông tin nhân viên, chức vụ sự kiện, tài khoản nhận lương và bảo mật đăng nhập.'}
          </p>
        </div>

        {/* Thanh tiến độ hoàn thiện hồ sơ */}
        <div style={{
          padding: '10px 16px',
          borderRadius: 12,
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          minWidth: 260
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
              <span style={{ color: 'var(--text-muted)' }}>Mức độ hoàn thiện:</span>
              <strong style={{ color: profileCompleteness >= 80 ? '#10B981' : '#F59E0B' }}>{profileCompleteness}%</strong>
            </div>
            <div style={{ height: 6, borderRadius: 10, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${profileCompleteness}%`,
                borderRadius: 10,
                background: profileCompleteness >= 80 ? 'linear-gradient(90deg, #059669, #0284C7)' : 'linear-gradient(90deg, #F59E0B, #EAB308)',
                transition: 'width 0.4s ease'
              }} />
            </div>
          </div>
          <Sparkles size={20} color={profileCompleteness >= 80 ? '#10B981' : '#F59E0B'} />
        </div>
      </div>

      {/* ── BỐ CỤC 2 CỘT CHUẨN MỰC (PROFILE DASHBOARD) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 24, alignItems: 'start' }}>
        
        {/* ══ CỘT TRÁI: THẺ ĐỊNH DANH & TÓM TẮT TÀI KHOẢN (STICKY CARD) ══ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="panel" style={{
            padding: '24px 20px',
            borderRadius: 16,
            background: 'linear-gradient(180deg, rgba(30, 41, 59, 0.4) 0%, rgba(15, 23, 42, 0.8) 100%)',
            border: '1px solid var(--border-color)',
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Background decor blur */}
            <div style={{
              position: 'absolute', top: -40, left: '50%', transform: 'translateX(-50%)',
              width: 140, height: 140, borderRadius: '50%', background: 'radial-gradient(circle, rgba(2, 132, 199, 0.15), transparent 70%)',
              pointerEvents: 'none'
            }} />

            {/* Avatar lớn kèm nút đổi ảnh */}
            <div style={{ position: 'relative', width: 96, height: 96, margin: '0 auto 16px' }}>
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt="Avatar"
                  onError={(e) => { e.target.style.display = 'none'; }}
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: 24,
                    objectFit: 'cover',
                    border: '2px solid rgba(2, 132, 199, 0.6)',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
                  }}
                />
              ) : (
                <div style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 24,
                  background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                  fontSize: '2rem',
                  color: '#000',
                  boxShadow: '0 8px 24px rgba(2, 132, 199, 0.25)'
                }}>
                  {initials}
                </div>
              )}

              {/* Action buttons on avatar */}
              <div style={{ position: 'absolute', bottom: -6, right: -6, display: 'flex', gap: 4 }}>
                {avatarSrc && (
                  <button
                    onClick={handleRemoveAvatar}
                    disabled={uploading}
                    title="Gỡ ảnh đại diện"
                    style={{
                      width: 28, height: 28, borderRadius: 8,
                      background: '#EF4444', border: '2px solid #0F172A',
                      color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', transition: 'transform 0.2s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  title="Tải ảnh mới"
                  style={{
                    width: 30, height: 30, borderRadius: 8,
                    background: '#00F0FF', border: '2px solid #0F172A',
                    color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', transition: 'transform 0.2s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                >
                  <Camera size={15} />
                </button>
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatarUpload} />
            </div>

            {/* Thông tin tên & role */}
            <h3 style={{ margin: '0 0 4px', fontSize: '1.15rem', fontWeight: 800, color: '#FFF' }}>
              {fn || currentUser?.username || 'Chưa cập nhật tên'}
            </h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--daylight)', fontWeight: 700, marginBottom: 8 }}>
              {roleDisplay}
            </div>

            {/* Huy hiệu xác minh */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 20,
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#10B981',
              fontSize: '0.74rem',
              fontWeight: 800,
              marginBottom: 16
            }}>
              <CheckCircle2 size={13} /> {isB2B ? 'DOANH NGHIỆP ĐÃ XÁC MINH' : isMember ? 'KHÁCH HÀNG ĐÃ XÁC THỰC' : 'NHÂN SỰ ĐÃ XÁC THỰC'}
            </div>

            {/* Danh sách thông số nhanh */}
            <div style={{
              textAlign: 'left',
              padding: '12px',
              borderRadius: 12,
              background: 'rgba(0,0,0,0.25)',
              border: '1px solid var(--border-color)',
              fontSize: '0.8rem',
              display: 'flex',
              flexDirection: 'column',
              gap: 10
            }}>
              {isB2B ? (
                <>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>MÃ SỐ THUẾ (MST):</span>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
                      <span style={{ fontWeight: 800, fontFamily: 'monospace', color: '#FEF08A' }}>
                        {taxCode || 'Chưa cập nhật'}
                      </span>
                      {taxCode && (
                        <button
                          onClick={() => handleCopy(taxCode, 'Mã số thuế')}
                          title="Sao chép MST"
                          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}
                        >
                          {copiedField === 'Mã số thuế' ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>EMAIL HỆ THỐNG:</span>
                    <span style={{ fontWeight: 600, color: '#E2E8F0', wordBreak: 'break-all' }}>{em || '-'}</span>
                  </div>

                  <div style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>HOTLINE / DI ĐỘNG:</span>
                    <span style={{ fontWeight: 600, color: '#E2E8F0' }}>{ph || '-'}</span>
                  </div>

                  <div style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>NGÂN HÀNG LIÊN KẾT:</span>
                    <span style={{ fontWeight: 600, color: '#E2E8F0' }}>{bankName?.split(' - ')[0] || 'Chưa liên kết'}</span>
                    {bankAccount && (
                      <div style={{ fontFamily: 'monospace', color: '#94A3B8', fontSize: '0.75rem', marginTop: 2 }}>
                        STK: {bankAccount}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>{isMember ? 'TÊN ĐĂNG NHẬP / MÃ HỘI VIÊN:' : 'MÃ NHÂN VIÊN:'}</span>
                    <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--daylight)' }}>
                      {isMember ? (currentUser?.username || 'member') : (currentUser?.staffId || currentUser?.username || 'NV-LUMINA')}
                    </span>
                  </div>

                  <div style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>GIỚI TÍNH:</span>
                    <span style={{ fontWeight: 600, color: '#E2E8F0' }}>{gender || 'Chưa rõ'}</span>
                  </div>

                  <div style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>SỐ ĐIỆN THOẠI:</span>
                    <span style={{ fontWeight: 600, color: '#E2E8F0' }}>{ph || 'Chưa cập nhật'}</span>
                  </div>

                  <div style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>{isMember ? 'EMAIL NHẬN VÉ ĐIỆN TỬ:' : 'EMAIL CÔNG TÁC:'}</span>
                    <span style={{ fontWeight: 600, color: '#E2E8F0', wordBreak: 'break-all' }}>{em || 'Chưa cập nhật'}</span>
                  </div>

                  <div style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>ĐỊA CHỈ:</span>
                    <span style={{ fontWeight: 500, color: '#CBD5E1', fontSize: '0.78rem' }}>{address || 'Chưa cập nhật'}</span>
                  </div>

                  <div style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>{isMember ? 'TÀI KHOẢN HOÀN TIỀN VÉ:' : 'TÀI KHOẢN NHẬN LƯƠNG:'}</span>
                    <span style={{ fontWeight: 600, color: '#E2E8F0' }}>{bankName?.split(' - ')[0] || 'Chưa liên kết'}</span>
                    {bankAccount ? (
                      <div style={{ fontFamily: 'monospace', color: '#10B981', fontSize: '0.76rem', fontWeight: 700, marginTop: 2 }}>
                        STK: {bankAccount}
                      </div>
                    ) : (
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 2 }}>Chưa nhập STK</div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Thẻ an toàn & bảo mật tài khoản */}
          <div className="panel" style={{
            padding: 16,
            borderRadius: 14,
            background: 'rgba(16, 185, 129, 0.05)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: 12
          }}>
            <Shield size={24} color="#10B981" style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ color: '#10B981', display: 'block' }}>Tài khoản được bảo vệ 2 lớp</strong>
              {isB2B 
                ? 'Mọi thay đổi dữ liệu nhạy cảm đều được ghi nhận vào nhật ký kiểm toán hệ thống (Audit Log).'
                : isMember
                  ? 'Thông tin tài khoản, lịch sử mua vé và mã QR Check-in điện tử của bạn được mã hóa bảo mật.'
                  : 'Dữ liệu điểm danh, chấm công Face ID và chi trả tiền lương sự kiện được mã hóa bảo mật.'}
            </div>
          </div>
        </div>

        {/* ══ CỘT PHẢI: FORM CÀI ĐẶT NỘI DUNG VỚI TAB PILLS HIỆN ĐẠI ══ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Thanh chuyển Tab cao cấp */}
          <div style={{
            display: 'flex',
            gap: 8,
            padding: 4,
            borderRadius: 12,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border-color)',
            overflowX: 'auto'
          }}>
            {(isB2B ? [
              { id: 'company', label: 'Hồ Sơ Doanh Nghiệp & Pháp Nhân', icon: <Building2 size={16} /> },
              { id: 'personal', label: 'Người Đại Diện & Ngân Hàng', icon: <User size={16} /> },
              { id: 'security', label: 'Bảo Mật & Mật Khẩu', icon: <Lock size={16} /> }
            ] : isMember ? [
              { id: 'personal', label: 'Thông Tin Cá Nhân & Nhận Vé', icon: <User size={16} /> },
              { id: 'payroll', label: 'Tài Khoản Ngân Hàng Hoàn Tiền', icon: <Landmark size={16} /> },
              { id: 'security', label: 'Bảo Mật & Mật Khẩu', icon: <Lock size={16} /> }
            ] : [
              { id: 'personal', label: 'Thông Tin Nhân Sự & Công Tác', icon: <User size={16} /> },
              { id: 'payroll', label: 'Tài Khoản Nhận Lương & Đãi Ngộ', icon: <Landmark size={16} /> },
              { id: 'security', label: 'Bảo Mật & Mật Khẩu', icon: <Lock size={16} /> }
            ]).map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 18px',
                    borderRadius: 9,
                    fontSize: '0.86rem',
                    fontWeight: isActive ? 800 : 600,
                    cursor: 'pointer',
                    border: 'none',
                    background: isActive ? 'var(--daylight)' : 'transparent',
                    color: isActive ? '#000' : 'var(--text-muted)',
                    boxShadow: isActive ? '0 4px 14px rgba(2, 132, 199, 0.3)' : 'none',
                    transition: 'all 0.2s',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* ══════════════════════════════════════════════════════════════
              B2B TAB: HỒ SƠ DOANH NGHIỆP & PHÁP NHÂN
              ══════════════════════════════════════════════════════════════ */}
          {isB2B && activeTab === 'company' && (
            <div className="panel" style={{ padding: '28px', borderRadius: 16, border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#FFF' }}>
                    Thông Tin Pháp Nhân Doanh Nghiệp
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Thông tin pháp lý chính thức dùng để phát hành hợp đồng đại lý, xuất hóa đơn điện tử VAT và đăng ký bản quyền biểu diễn.
                  </p>
                </div>
                <span style={{
                  padding: '4px 12px',
                  borderRadius: 20,
                  background: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid #38BDF8',
                  color: '#38BDF8',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  💎 ĐỐI TÁC HẠNG KIM CƯƠNG
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Tên Công Ty / Doanh Nghiệp <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                    placeholder="VD: Công Ty Cổ Phần Tổ Chức Sự Kiện ABC"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Mã Số Thuế (MST) <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    value={taxCode}
                    onChange={e => setTaxCode(e.target.value)}
                    placeholder="10 hoặc 14 chữ số"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem', fontFamily: 'monospace' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Loại Hình Doanh Nghiệp
                  </label>
                  <select
                    className="input"
                    value={businessType}
                    onChange={e => setBusinessType(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  >
                    <option value="Công Ty Cổ Phần (JSC)">Công Ty Cổ Phần (JSC)</option>
                    <option value="Công Ty TNHH Một Thành Viên (Single LLC)">Công Ty TNHH Một Thành Viên</option>
                    <option value="Công Ty TNHH Hai Thành Viên Trở Lên (Multi LLC)">Công Ty TNHH Hai Thành Viên Trở Lên</option>
                    <option value="Doanh Nghiệp Tư Nhân (Private Enterprise)">Doanh Nghiệp Tư Nhân</option>
                    <option value="Hộ Kinh Doanh Cá Thể (Household)">Hộ Kinh Doanh Cá Thể</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Email Nhận Hóa Đơn Điện Tử (E-Invoice VAT) <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    type="email"
                    value={eInvoiceEmail}
                    onChange={e => setEInvoiceEmail(e.target.value)}
                    placeholder="ketoan@doanhnghiep.vn"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Địa Chỉ Đăng Ký Kinh Doanh (Trụ sở theo Giấy phép) <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    value={businessAddress}
                    onChange={e => setBusinessAddress(e.target.value)}
                    placeholder="Số nhà, Tên đường, Phường/Xã, Quận/Huyện, Tỉnh/TP"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              {/* Nút lưu */}
              <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 24px',
                    fontSize: '0.88rem',
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                    color: '#FFFFFF'
                  }}
                >
                  <Save size={16} />
                  <span>{saving ? 'Đang lưu...' : 'Lưu Thay Đổi Hồ Sơ Doanh Nghiệp'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              TAB 1 (NHÂN SỰ): THÔNG TIN CÁ NHÂN & CÔNG TÁC
              ══════════════════════════════════════════════════════════════ */}
          {!isB2B && activeTab === 'personal' && (
            <div className="panel" style={{ padding: '28px', borderRadius: 16, border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#FFF' }}>
                    {isMember ? 'Thông Tin Khách Hàng & Nhận Vé Điện Tử' : 'Thông Tin Cá Nhân & Vị Trí Công Tác'}
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {isMember
                      ? 'Thông tin dùng để xuất vé QR điện tử, gửi xác nhận qua email và chăm sóc khách hàng khi tham dự sự kiện.'
                      : 'Hồ sơ định danh cá nhân nhân viên phục vụ điều phối sự kiện, điểm danh hiện trường và xếp lịch ca trực.'}
                  </p>
                </div>
                <span style={{
                  padding: '4px 12px',
                  borderRadius: 20,
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid #10B981',
                  color: '#10B981',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  <CheckCircle2 size={13} /> {isMember ? 'Khán giả thành viên' : (ROLE_LABELS[normalizedRole] || 'Nhân sự chính thức')}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    {isMember ? 'Họ và Tên Khách Hàng' : 'Họ và Tên Nhân Viên'} <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    value={fn}
                    onChange={e => setFn(e.target.value)}
                    placeholder={isMember ? 'VD: Hồ Nhựt Hào' : 'VD: Hồ Ngọc Mỹ Thư'}
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    {isMember ? 'Tên Đăng Nhập (Cố Định)' : 'Mã Nhân Viên / Username (Cố Định)'}
                  </label>
                  <input
                    className="input"
                    value={isMember ? (currentUser?.username || 'member') : (currentUser?.staffId || currentUser?.username || 'haonhutho29')}
                    disabled
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem', background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', fontFamily: 'monospace' }}
                  />
                </div>

                {!isMember && (
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                      Chức Danh / Vị Trí Đảm Nhiệm
                    </label>
                    <input
                      className="input"
                      value={roleTitle}
                      onChange={e => setRoleTitle(e.target.value)}
                      placeholder="VD: Kỹ thuật viên Âm thanh & Ánh sáng"
                      style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                    />
                  </div>
                )}

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Giới Tính
                  </label>
                  <select
                    className="input"
                    value={gender}
                    onChange={e => setGender(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Số Điện Thoại Liên Hệ <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    value={ph}
                    onChange={e => setPh(e.target.value)}
                    placeholder="VD: 0974174376"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    {isMember ? 'Email Nhận Vé QR & Thông Báo' : 'Email Công Tác / Nhận Thông Báo'} <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    type="email"
                    value={em}
                    onChange={e => setEm(e.target.value)}
                    placeholder="name@gmail.com"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    {isMember ? 'Địa Chỉ Liên Hệ' : 'Địa Chỉ Nơi Ở Hiện Tại (Dùng cho điều phối ca trực gần khu vực sự kiện)'}
                  </label>
                  <input
                    className="input"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="VD: 123 Nguyễn Văn Lượng, Phường 4, Quận Gò Vấp, TP.HCM"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              {/* Khung chứng nhận an toàn */}
              <div style={{
                marginTop: 24,
                padding: '16px 20px',
                borderRadius: 12,
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                display: 'flex',
                alignItems: 'center',
                gap: 14
              }}>
                <ShieldCheck size={26} color="#10B981" style={{ flexShrink: 0 }} />
                <div style={{ fontSize: '0.82rem', color: '#E2E8F0' }}>
                  <strong style={{ color: '#10B981', display: 'block', marginBottom: 2 }}>
                    {isMember ? 'Bảo Mật Thông Tin Khách Hàng Lumina' : 'Hồ Sơ Nhân Sự Chuẩn Hóa Theo Lumina EMS'}
                  </strong>
                  {isMember
                    ? 'Email và số điện thoại này được dùng để gửi vé điện tử QR và thông báo thay đổi lịch trình sự kiện.'
                    : 'Thông tin này được sử dụng để xếp ca tuần, ghi nhận điểm danh chấm công Face ID và đối chiếu bảng công sự kiện.'}
                </div>
              </div>

              {/* Nút lưu */}
              <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 24px',
                    fontSize: '0.88rem',
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                    color: '#FFFFFF'
                  }}
                >
                  <Save size={16} />
                  <span>{saving ? 'Đang lưu...' : 'Lưu Thay Đổi Thông Tin Cá Nhân'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              TAB 2 (KHÁCH HÀNG: HOÀN TIỀN / NHÂN SỰ: TÀI KHOẢN NHẬN LƯƠNG)
              ══════════════════════════════════════════════════════════════ */}
          {!isB2B && activeTab === 'payroll' && (
            <div className="panel" style={{ padding: '28px', borderRadius: 16, border: '1px solid var(--border-color)' }}>
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#FFF' }}>
                  {isMember ? 'Tài Khoản Ngân Hàng Nhận Hoàn Tiền' : 'Tài Khoản Nhận Lương & Thuế TNCN'}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {isMember
                    ? 'Tài khoản ngân hàng dùng để nhận tiền hoàn trả trong trường hợp hủy vé hoặc sự kiện thay đổi lịch trình.'
                    : 'Tài khoản ngân hàng dùng để Kế toán chi trả lương định kỳ, tiền công ca trực sự kiện và đối soát quyết toán.'}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    {isMember ? 'Ngân Hàng Nhận Hoàn Tiền' : 'Ngân Hàng Nhận Lương'}
                  </label>
                  <select
                    className="input"
                    value={bankName}
                    onChange={e => setBankName(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  >
                    {VIETNAM_BANKS.map((b, idx) => (
                      <option key={idx} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Số Tài Khoản Ngân Hàng
                  </label>
                  <input
                    className="input"
                    value={bankAccount}
                    onChange={e => setBankAccount(e.target.value)}
                    placeholder="VD: 0974174376 hoặc 1028392819"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem', fontFamily: 'monospace' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Chủ Tài Khoản (Theo thẻ ATM)
                  </label>
                  <input
                    className="input"
                    value={fn}
                    onChange={e => setFn(e.target.value)}
                    placeholder="VD: HO NGOC MY THU"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem', textTransform: 'uppercase' }}
                  />
                </div>

                {!isMember && (
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                      Mã Số Thuế Cá Nhân (MST TNCN) / CCCD
                    </label>
                    <input
                      className="input"
                      value={taxCode}
                      onChange={e => setTaxCode(e.target.value)}
                      placeholder="Số CCCD 12 số hoặc MST cá nhân"
                      style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem', fontFamily: 'monospace' }}
                    />
                  </div>
                )}
              </div>

              {/* Thông tin mức lương ký hợp đồng (chỉ hiển thị cho nhân sự) */}
              {!isMember && (
                <div style={{
                  marginTop: 24,
                  padding: '18px 20px',
                  borderRadius: 14,
                  background: 'rgba(2, 132, 199, 0.08)',
                  border: '1px solid rgba(2, 132, 199, 0.25)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 14
                }}>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Mức Lương / Thù Lao Hợp Đồng Hiện Tại
                    </div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#38BDF8', marginTop: 4 }}>
                      {salary > 0 ? formatVND(salary) : 'Theo thỏa thuận phân ca'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Áp dụng cho chu kỳ làm việc & ca trực vận hành sự kiện Lumina EMS.
                    </div>
                  </div>

                  <div style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#10B981',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}>
                    <CheckCircle2 size={16} /> ĐÃ ĐỐI SOÁT HỢP ĐỒNG
                  </div>
                </div>
              )}

              {/* Nút lưu */}
              <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 24px',
                    fontSize: '0.88rem',
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                    color: '#FFFFFF'
                  }}
                >
                  <Save size={16} />
                  <span>{saving ? 'Đang lưu...' : (isMember ? 'Lưu Tài Khoản Hoàn Tiền' : 'Lưu Tài Khoản Nhận Lương')}</span>
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              B2B TAB: NGƯỜI ĐẠI DIỆN & TÀI KHOẢN NGÂN HÀNG (DOANH NGHIỆP)
              ══════════════════════════════════════════════════════════════ */}
          {isB2B && activeTab === 'personal' && (
            <div className="panel" style={{ padding: '28px', borderRadius: 16, border: '1px solid var(--border-color)' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#FFF' }}>
                  Người Đại Diện Pháp Luật & Người Ký Duyệt
                </h3>
                <p style={{ margin: '4px 0 20px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Người chịu trách nhiệm ký hợp đồng điện tử E-Sign, xác nhận các biên bản đối soát và nhận mã xác thực OTP.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Họ và Tên Người Đại Diện <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    value={fn}
                    onChange={e => setFn(e.target.value)}
                    placeholder="VD: Trần Minh Tuấn"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Email Trực Tiếp <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    type="email"
                    value={em}
                    onChange={e => setEm(e.target.value)}
                    placeholder="name@company.vn"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Số Điện Thoại Di Động / Hotline <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    value={ph}
                    onChange={e => setPh(e.target.value)}
                    placeholder="0908 123 456"
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              {/* Phần thông tin tài khoản ngân hàng */}
              <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Landmark size={20} color="var(--daylight)" />
                  <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#FFF' }}>
                    Tài Khoản Ngân Hàng Doanh Nghiệp (Đối Soát & Hoàn Tiền)
                  </h4>
                </div>
                <p style={{ margin: '0 0 16px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Dùng để nhận tiền thanh toán giải ngân hợp đồng, đối soát doanh thu bán vé sự kiện hoặc hoàn trả tiền bảo đảm.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                      Tên Ngân Hàng
                    </label>
                    <select
                      className="input"
                      value={bankName}
                      onChange={e => setBankName(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                    >
                      {VIETNAM_BANKS.map((b, idx) => (
                        <option key={idx} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                      Số Tài Khoản Ngân Hàng
                    </label>
                    <input
                      className="input"
                      value={bankAccount}
                      onChange={e => setBankAccount(e.target.value)}
                      placeholder="VD: 0071000888999"
                      style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem', fontFamily: 'monospace' }}
                    />
                  </div>
                </div>
              </div>

              {/* Nút lưu */}
              <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 24px',
                    fontSize: '0.88rem',
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                    color: '#FFFFFF'
                  }}
                >
                  <Save size={16} />
                  <span>{saving ? 'Đang lưu...' : 'Lưu Thông Tin Người Đại Diện'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              TAB 3 (CHUNG): BẢO MẬT & ĐỔI MẬT KHẨU
              ══════════════════════════════════════════════════════════════ */}
          {activeTab === 'security' && (
            <div className="panel" style={{ padding: '28px', borderRadius: 16, border: '1px solid var(--border-color)', maxWidth: 640 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#FFF' }}>
                  Đổi Mật Khẩu Đăng Nhập
                </h3>
                <p style={{ margin: '4px 0 20px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Mật khẩu bảo vệ tài khoản phải có độ dài tối thiểu 6 ký tự. Khuyến nghị kết hợp chữ cái và số để tăng tính an toàn.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Mật Khẩu Hiện Tại <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    type="password"
                    placeholder="Nhập mật khẩu đang dùng"
                    value={oldP}
                    onChange={e => setOldP(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Mật Khẩu Mới <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    type="password"
                    placeholder="Tối thiểu 6 ký tự"
                    value={newP}
                    onChange={e => setNewP(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                    Xác Nhận Mật Khẩu Mới <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    className="input"
                    type="password"
                    placeholder="Nhập lại mật khẩu mới vừa gõ"
                    value={confirmP}
                    onChange={e => setConfirmP(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                  />
                </div>

                <div style={{ marginTop: 10 }}>
                  <button
                    className="btn"
                    onClick={handleChangePassword}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      width: '100%',
                      justifyContent: 'center',
                      padding: '12px 24px',
                      fontSize: '0.9rem',
                      fontWeight: 800,
                      background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                      color: '#FFFFFF'
                    }}
                  >
                    <KeyRound size={16} /> Cập Nhật Mật Khẩu Mới
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
