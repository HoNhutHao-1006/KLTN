import React, { useState, useRef, useMemo, useEffect } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import { resolveFileUrl, UPLOAD_AVATAR_URL } from '../api/config';
import { normalizeRole } from '../utils/roleUtils';
import {
  Camera, Building2, User, Lock, ShieldCheck, CheckCircle2,
  AlertCircle, Save, KeyRound, Trash2, Copy, Check, Landmark, Shield
} from 'lucide-react';

const ROLE_LABELS = {
  BUSINESS_ADMINISTRATOR: 'Quản trị kinh doanh',
  MANAGER: 'Quản lý',
  ORGANIZER: 'Nhân viên tổ chức',
  EMPLOYEE: 'Nhân viên tổ chức',
  SALES: 'Nhân viên bán vé',
  ACCOUNTANT: 'Kế toán',
  HR: 'Nhân sự',
  ADMIN: 'Quản trị hệ thống',
  PARTNER: 'Đối tác doanh nghiệp (B2B)',
  b2b: 'Đối tác doanh nghiệp (B2B)',
  MEMBER: 'Khách hàng thành viên',
  COLLABORATOR: 'Cộng tác viên hiện trường',
  FIELD_STAFF: 'Nhân viên hiện trường',
  SEASONAL_STAFF: 'Nhân viên thời vụ',
  SUPPLIER: 'Nhà cung cấp'
};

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

  const [activeTab, setActiveTab] = useState(() => (isB2B ? 'company' : 'personal'));
  const userId = currentUser?.id || currentUser?._id || '';

  // 1. Thông tin cá nhân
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

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchGraphQL(
      `
      query GetUserProfile($id: ID!) {
        getUserProfile(id: $id) {
          id fullname email phone address gender roleTitle bankName bankAccount
          companyName taxCode businessType businessAddress eInvoiceEmail avatar
        }
      }
    `,
      { id: userId }
    )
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
    return () => {
      active = false;
    };
  }, [userId]);

  // 2. Thông tin pháp nhân (B2B / Supplier)
  const [companyName, setCompanyName] = useState(currentUser?.companyName || (isB2B ? 'Công Ty Cổ Phần Đối Tác Sự Kiện' : ''));
  const [taxCode, setTaxCode] = useState(currentUser?.taxCode || (isB2B ? '0318992341' : ''));
  const [businessType, setBusinessType] = useState(currentUser?.businessType || 'Công Ty Cổ Phần (JSC)');
  const [businessAddress, setBusinessAddress] = useState(
    currentUser?.businessAddress || (isB2B ? '72 Lê Thánh Tôn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh' : '')
  );
  const [eInvoiceEmail, setEInvoiceEmail] = useState(currentUser?.eInvoiceEmail || currentUser?.email || '');

  // 3. Đổi mật khẩu
  const [oldP, setOldP] = useState('');
  const [newP, setNewP] = useState('');
  const [confirmP, setConfirmP] = useState('');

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
    showToast(`Đã sao chép ${fieldName}`, 'success');
    setTimeout(() => setCopiedField(null), 2000);
  };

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
        showToast('Đã cập nhật ảnh đại diện', 'success');
      } else {
        showToast('Không thể tải ảnh: ' + (data.error || 'Máy chủ không phản hồi'), 'error');
      }
    } catch (err) {
      showToast('Không thể tải ảnh: ' + err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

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
      showToast('Đã gỡ ảnh đại diện về mặc định', 'success');
    } catch (err) {
      showToast('Không thể gỡ ảnh: ' + err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (isB2B) {
      if (!companyName.trim()) {
        showToast('Vui lòng nhập tên doanh nghiệp', 'error');
        return;
      }
      if (!taxCode.trim() || !/^\d{10}(-\d{3})?$/.test(taxCode.trim())) {
        showToast('Mã số thuế không hợp lệ (yêu cầu 10 hoặc 14 chữ số)', 'error');
        return;
      }
    } else {
      if (!fn.trim()) {
        showToast('Vui lòng nhập họ và tên', 'error');
        return;
      }
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.trim())) {
        showToast('Địa chỉ email không đúng định dạng', 'error');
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
              id fullname phone email address gender roleTitle bankName bankAccount
              companyName taxCode businessType businessAddress eInvoiceEmail avatar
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

      showToast('Đã lưu thông tin hồ sơ', 'success');
    } catch (e) {
      console.error('Lỗi cập nhật hồ sơ backend:', e);
      showToast('Lưu thất bại: ' + (e.message || 'Không thể kết nối máy chủ'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!oldP || !newP) {
      showToast('Vui lòng nhập mật khẩu hiện tại và mật khẩu mới', 'error');
      return;
    }
    if (newP.length < 6) {
      showToast('Mật khẩu mới cần tối thiểu 6 ký tự', 'error');
      return;
    }
    if (newP !== confirmP) {
      showToast('Mật khẩu xác nhận không trùng khớp', 'error');
      return;
    }
    try {
      await fetchGraphQL(`mutation { changePassword(userId: "${userId}", oldPass: "${oldP}", newPass: "${newP}") }`);
      showToast('Đã cập nhật mật khẩu đăng nhập mới', 'success');
      setOldP('');
      setNewP('');
      setConfirmP('');
    } catch (e) {
      showToast('Không thể đổi mật khẩu: ' + e.message, 'error');
    }
  };

  const avatarSrc = avatar ? resolveFileUrl(avatar) : null;
  const initials = (fn || currentUser?.username || 'LM').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const roleDisplay = isMember
    ? 'Khách hàng thành viên'
    : (roleTitle || ROLE_LABELS[normalizedRole] || currentUser?.role || 'Thành viên hệ thống');

  const formatVND = (num) => {
    if (!num) return '0 ₫';
    return Number(num).toLocaleString('vi-VN') + ' ₫';
  };

  const labelStyle = {
    fontSize: '0.82rem',
    fontWeight: 500,
    color: 'var(--text-secondary)',
    display: 'block',
    marginBottom: 6
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    minHeight: 38,
    fontSize: '0.88rem',
    borderRadius: 8
  };

  return (
    <div style={{ maxWidth: 1200, margin: '24px auto 56px', padding: '0 24px' }}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 16px',
            borderRadius: 8,
            background: 'var(--ground)',
            border: `1px solid ${toast.type === 'success' ? 'var(--limelight)' : 'var(--redlight)'}`,
            color: 'var(--text-headline)',
            boxShadow: 'var(--shadow-elevated)',
            fontSize: '0.86rem',
            fontWeight: 500
          }}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 size={16} strokeWidth={1.5} color="var(--limelight)" />
          ) : (
            <AlertCircle size={16} strokeWidth={1.5} color="var(--redlight)" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Page Header & Completeness */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 24,
          paddingBottom: 16,
          borderBottom: '1px solid var(--border-subtle)'
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-headline)' }}>
            {isB2B ? 'Hồ sơ pháp nhân đối tác' : isMember ? 'Hồ sơ tài khoản khách hàng' : 'Hồ sơ cá nhân & tài khoản'}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            {isB2B
              ? 'Quản lý thông tin người đại diện, pháp nhân ký hợp đồng và bảo mật tài khoản'
              : isMember
                ? 'Quản lý thông tin nhận vé điện tử, tài khoản hoàn tiền và mật khẩu đăng nhập'
                : 'Quản lý thông tin nhân sự, vị trí công tác, tài khoản nhận lương và mật khẩu'}
          </p>
        </div>

        {/* Quiet Completeness Bar */}
        <div
          style={{
            padding: '10px 16px',
            borderRadius: 10,
            background: 'var(--ground)',
            border: '1px solid var(--border-subtle)',
            minWidth: 240
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Mức độ hoàn thiện hồ sơ</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', fontWeight: 500, color: 'var(--text-headline)' }}>
              {profileCompleteness}%
            </span>
          </div>
          <div style={{ height: 6, borderRadius: 3, background: 'var(--raised)', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${profileCompleteness}%`,
                borderRadius: 3,
                background: profileCompleteness >= 80 ? 'var(--limelight)' : 'var(--spotlight)',
                transition: 'transform 200ms ease'
              }}
            />
          </div>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 320px) 1fr', gap: 24, alignItems: 'start' }}>
        {/* Left Column: Summary Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            className="panel"
            style={{
              padding: 24,
              borderRadius: 12,
              background: 'var(--ground)',
              border: '1px solid var(--border-subtle)',
              textAlign: 'center'
            }}
          >
            {/* Avatar */}
            <div style={{ position: 'relative', width: 88, height: 88, margin: '0 auto 16px' }}>
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt="Ảnh đại diện"
                  onError={(e) => { e.target.style.display = 'none'; }}
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: 16,
                    objectFit: 'cover',
                    border: '1px solid var(--border-default)'
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: 16,
                    background: 'var(--raised)',
                    border: '1px solid var(--border-default)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 600,
                    fontSize: '1.65rem',
                    color: 'var(--text-headline)'
                  }}
                >
                  {initials}
                </div>
              )}

              <div style={{ position: 'absolute', bottom: -6, right: -6, display: 'flex', gap: 4 }}>
                {avatarSrc && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={uploading}
                    title="Gỡ ảnh đại diện"
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      background: 'var(--ground)',
                      border: '1px solid var(--border-default)',
                      color: 'var(--redlight)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <Trash2 size={13} strokeWidth={1.5} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  title="Tải ảnh đại diện mới"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    background: 'var(--ground)',
                    border: '1px solid var(--border-default)',
                    color: 'var(--text-headline)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <Camera size={14} strokeWidth={1.5} />
                </button>
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatarUpload} />
            </div>

            <h3 style={{ margin: '0 0 4px', fontSize: '1.08rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              {fn || currentUser?.username || 'Chưa cập nhật tên'}
            </h3>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              {roleDisplay}
            </div>

            {/* Metadata List */}
            <div
              style={{
                textAlign: 'left',
                padding: 14,
                borderRadius: 8,
                background: 'var(--canvas)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.82rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              {isB2B ? (
                <>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Mã số thuế</span>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
                      <span style={{ fontWeight: 500, fontFamily: 'var(--font-mono)', color: 'var(--text-headline)' }}>
                        {taxCode || 'Chưa cập nhật'}
                      </span>
                      {taxCode && (
                        <button
                          type="button"
                          onClick={() => handleCopy(taxCode, 'Mã số thuế')}
                          title="Sao chép mã số thuế"
                          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}
                        >
                          {copiedField === 'Mã số thuế' ? <Check size={14} color="var(--limelight)" /> : <Copy size={14} />}
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Email hệ thống</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-body)', wordBreak: 'break-all' }}>{em || '-'}</span>
                  </div>
                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Số điện thoại</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-body)', fontFamily: 'var(--font-mono)' }}>{ph || '-'}</span>
                  </div>
                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Ngân hàng đối soát</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-body)' }}>{bankName?.split(' - ')[0] || 'Chưa liên kết'}</span>
                    {bankAccount && (
                      <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', fontSize: '0.76rem', marginTop: 2 }}>
                        STK: {bankAccount}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>
                      {isMember ? 'Tên đăng nhập' : 'Mã tài khoản'}
                    </span>
                    <span style={{ fontWeight: 500, fontFamily: 'var(--font-mono)', color: 'var(--text-headline)' }}>
                      {isMember ? (currentUser?.username || 'member') : (currentUser?.staffId || currentUser?.username || 'NV-LUMINA')}
                    </span>
                  </div>
                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Giới tính</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-body)' }}>{gender || 'Chưa cập nhật'}</span>
                  </div>
                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Số điện thoại</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-body)', fontFamily: 'var(--font-mono)' }}>{ph || 'Chưa cập nhật'}</span>
                  </div>
                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>
                      {isMember ? 'Email nhận vé điện tử' : 'Email công tác'}
                    </span>
                    <span style={{ fontWeight: 500, color: 'var(--text-body)', wordBreak: 'break-all' }}>{em || 'Chưa cập nhật'}</span>
                  </div>
                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Địa chỉ</span>
                    <span style={{ color: 'var(--text-body)', fontSize: '0.8rem' }}>{address || 'Chưa cập nhật'}</span>
                  </div>
                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>
                      {isMember ? 'Tài khoản nhận hoàn tiền' : 'Tài khoản nhận lương'}
                    </span>
                    <span style={{ fontWeight: 500, color: 'var(--text-body)' }}>{bankName?.split(' - ')[0] || 'Chưa liên kết'}</span>
                    {bankAccount ? (
                      <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', fontSize: '0.76rem', marginTop: 2 }}>
                        STK: {bankAccount}
                      </div>
                    ) : (
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 2 }}>Chưa nhập số tài khoản</div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Security Note */}
          <div
            className="panel"
            style={{
              padding: 16,
              borderRadius: 12,
              background: 'var(--ground)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12
            }}
          >
            <Shield size={18} strokeWidth={1.5} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ lineHeight: 1.55 }}>
              <strong style={{ color: 'var(--text-headline)', fontWeight: 500, display: 'block', marginBottom: 2 }}>
                Bảo mật hồ sơ tài khoản
              </strong>
              {isB2B
                ? 'Thay đổi thông tin pháp nhân và tài khoản thụ hưởng được ghi nhận vào nhật ký kiểm toán hệ thống.'
                : isMember
                  ? 'Thông tin liên hệ được sử dụng để phát hành vé điện tử QR và đối chiếu hoàn tiền khi có thay đổi lịch diễn.'
                  : 'Dữ liệu hồ sơ liên kết trực tiếp với lịch phân ca, chấm công khuôn mặt và bảng thanh toán tiền công.'}
            </div>
          </div>
        </div>

        {/* Right Column: Tabs & Forms */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Quiet Segmented Tab Switcher */}
          <div
            style={{
              display: 'inline-flex',
              gap: 4,
              padding: 4,
              borderRadius: 10,
              background: 'var(--ground)',
              border: '1px solid var(--border-subtle)',
              overflowX: 'auto',
              alignSelf: 'flex-start',
              maxWidth: '100%'
            }}
          >
            {(isB2B
              ? [
                  { id: 'company', label: 'Hồ sơ doanh nghiệp', icon: Building2 },
                  { id: 'personal', label: 'Người đại diện & Ngân hàng', icon: User },
                  { id: 'security', label: 'Đổi mật khẩu', icon: Lock }
                ]
              : isMember
                ? [
                    { id: 'personal', label: 'Thông tin cá nhân', icon: User },
                    { id: 'payroll', label: 'Tài khoản hoàn tiền', icon: Landmark },
                    { id: 'security', label: 'Đổi mật khẩu', icon: Lock }
                  ]
                : [
                    { id: 'personal', label: 'Thông tin nhân sự', icon: User },
                    { id: 'payroll', label: 'Tài khoản nhận lương', icon: Landmark },
                    { id: 'security', label: 'Đổi mật khẩu', icon: Lock }
                  ]
            ).map((tab) => {
              const IconComp = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 14px',
                    borderRadius: 6,
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    border: isActive ? '1px solid var(--border-default)' : '1px solid transparent',
                    background: isActive ? 'var(--raised)' : 'transparent',
                    color: isActive ? 'var(--text-headline)' : 'var(--text-secondary)',
                    transition: 'background-color 140ms ease, color 140ms ease',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <IconComp size={15} strokeWidth={1.5} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* B2B TAB: COMPANY */}
          {isB2B && activeTab === 'company' && (
            <div className="panel" style={{ padding: 24, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                  Thông tin pháp nhân doanh nghiệp
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                  Sử dụng để khởi tạo hợp đồng dịch vụ tổ chức sự kiện và xuất chứng từ đối soát tài chính
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                <div>
                  <label style={labelStyle}>
                    Tên doanh nghiệp <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                    placeholder="Công ty Cổ phần Tổ chức Sự kiện..."
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    Mã số thuế <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    value={taxCode}
                    onChange={e => setTaxCode(e.target.value)}
                    placeholder="10 hoặc 14 chữ số"
                    style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Loại hình doanh nghiệp</label>
                  <select
                    className="form-control"
                    value={businessType}
                    onChange={e => setBusinessType(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="Công Ty Cổ Phần (JSC)">Công ty Cổ phần</option>
                    <option value="Công Ty TNHH Một Thành Viên (Single LLC)">Công ty TNHH Một thành viên</option>
                    <option value="Công Ty TNHH Hai Thành Viên Trở Lên (Multi LLC)">Công ty TNHH Hai thành viên trở lên</option>
                    <option value="Doanh Nghiệp Tư Nhân (Private Enterprise)">Doanh nghiệp tư nhân</option>
                    <option value="Hộ Kinh Doanh Cá Thể (Household)">Hộ kinh doanh</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>
                    Email nhận hóa đơn điện tử <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    type="email"
                    value={eInvoiceEmail}
                    onChange={e => setEInvoiceEmail(e.target.value)}
                    placeholder="ketoan@doanhnghiep.vn"
                    style={inputStyle}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>
                    Địa chỉ đăng ký kinh doanh <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    value={businessAddress}
                    onChange={e => setBusinessAddress(e.target.value)}
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={handleSaveProfile} disabled={saving}>
                  <Save size={15} strokeWidth={1.5} />
                  <span>{saving ? 'Đang lưu...' : 'Lưu hồ sơ doanh nghiệp'}</span>
                </button>
              </div>
            </div>
          )}

          {/* MEMBER / STAFF TAB: PERSONAL */}
          {!isB2B && activeTab === 'personal' && (
            <div className="panel" style={{ padding: 24, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                  {isMember ? 'Thông tin khách hàng & nhận vé' : 'Thông tin cá nhân & vị trí công tác'}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                  {isMember
                    ? 'Thông tin gắn liền với vé điện tử QR và thông báo lịch diễn qua email'
                    : 'Hồ sơ định danh phục vụ điều phối sự kiện, xếp lịch ca trực và chấm công hiện trường'}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                <div>
                  <label style={labelStyle}>
                    Họ và tên <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    value={fn}
                    onChange={e => setFn(e.target.value)}
                    placeholder="Nhập họ và tên đầy đủ"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    {isMember ? 'Tên đăng nhập' : 'Mã tài khoản (cố định)'}
                  </label>
                  <input
                    className="form-control"
                    value={isMember ? (currentUser?.username || 'member') : (currentUser?.staffId || currentUser?.username || '')}
                    disabled
                    style={{ ...inputStyle, background: 'var(--raised)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
                  />
                </div>

                {!isMember && (
                  <div>
                    <label style={labelStyle}>Chức danh / Vị trí đảm nhiệm</label>
                    <input
                      className="form-control"
                      value={roleTitle}
                      onChange={e => setRoleTitle(e.target.value)}
                      placeholder="Kỹ thuật viên âm thanh & ánh sáng"
                      style={inputStyle}
                    />
                  </div>
                )}

                <div>
                  <label style={labelStyle}>Giới tính</label>
                  <select className="form-control" value={gender} onChange={e => setGender(e.target.value)} style={inputStyle}>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>
                    Số điện thoại liên hệ <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    value={ph}
                    onChange={e => setPh(e.target.value)}
                    placeholder="0901234567"
                    style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    {isMember ? 'Email nhận vé QR' : 'Email công tác'} <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    type="email"
                    value={em}
                    onChange={e => setEm(e.target.value)}
                    placeholder="email@domain.com"
                    style={inputStyle}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>Địa chỉ liên hệ</label>
                  <input
                    className="form-control"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div
                style={{
                  marginTop: 20,
                  padding: '14px 16px',
                  borderRadius: 8,
                  background: 'var(--canvas)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12
                }}
              >
                <ShieldCheck size={18} strokeWidth={1.5} color="var(--limelight)" style={{ flexShrink: 0 }} />
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {isMember
                    ? 'Email và số điện thoại được dùng để gửi mã vé E-Ticket QR cùng thông báo thay đổi lịch trình sự kiện.'
                    : 'Thông tin cá nhân đồng bộ trực tiếp với bảng phân ca tuần và đối chiếu chấm công nhận diện khuôn mặt.'}
                </div>
              </div>

              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={handleSaveProfile} disabled={saving}>
                  <Save size={15} strokeWidth={1.5} />
                  <span>{saving ? 'Đang lưu...' : 'Lưu thông tin cá nhân'}</span>
                </button>
              </div>
            </div>
          )}

          {/* MEMBER / STAFF TAB: PAYROLL / REFUND BANK */}
          {!isB2B && activeTab === 'payroll' && (
            <div className="panel" style={{ padding: 24, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                  {isMember ? 'Tài khoản ngân hàng nhận hoàn tiền' : 'Tài khoản nhận lương & thù lao ca trực'}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                  {isMember
                    ? 'Sử dụng để hoàn trả tiền vé khi yêu cầu hoàn vé hợp lệ hoặc sự kiện thay đổi lịch diễn'
                    : 'Sử dụng để bộ phận Kế toán chi trả lương định kỳ và tiền công ca trực sự kiện'}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                <div>
                  <label style={labelStyle}>Ngân hàng thụ hưởng</label>
                  <select className="form-control" value={bankName} onChange={e => setBankName(e.target.value)} style={inputStyle}>
                    {VIETNAM_BANKS.map((b, idx) => (
                      <option key={idx} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Số tài khoản</label>
                  <input
                    className="form-control"
                    value={bankAccount}
                    onChange={e => setBankAccount(e.target.value)}
                    placeholder="Nhập số tài khoản ngân hàng"
                    style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Tên chủ tài khoản</label>
                  <input
                    className="form-control"
                    value={fn}
                    onChange={e => setFn(e.target.value)}
                    placeholder="NGUYEN VAN A"
                    style={inputStyle}
                  />
                </div>

                {!isMember && (
                  <div>
                    <label style={labelStyle}>Mã số thuế cá nhân / Số CCCD</label>
                    <input
                      className="form-control"
                      value={taxCode}
                      onChange={e => setTaxCode(e.target.value)}
                      placeholder="12 chữ số CCCD hoặc MST"
                      style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                    />
                  </div>
                )}
              </div>

              {!isMember && (
                <div
                  style={{
                    marginTop: 20,
                    padding: '16px 20px',
                    borderRadius: 10,
                    background: 'var(--canvas)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Mức lương / thù lao ghi nhận</div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 600, fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', color: 'var(--text-headline)', marginTop: 4 }}>
                      {salary > 0 ? formatVND(salary) : 'Theo đơn giá ca trực'}
                    </div>
                  </div>
                  <span className="badge success">
                    <CheckCircle2 size={13} strokeWidth={1.5} /> Đã đồng bộ hồ sơ
                  </span>
                </div>
              )}

              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={handleSaveProfile} disabled={saving}>
                  <Save size={15} strokeWidth={1.5} />
                  <span>{saving ? 'Đang lưu...' : 'Lưu thông tin ngân hàng'}</span>
                </button>
              </div>
            </div>
          )}

          {/* B2B TAB: REPRESENTATIVE */}
          {isB2B && activeTab === 'personal' && (
            <div className="panel" style={{ padding: 24, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                  Người đại diện & Tài khoản ngân hàng doanh nghiệp
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                  Người đại diện ký hợp đồng điện tử, xác nhận biên bản nghiệm thu và đối soát doanh thu vé
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                <div>
                  <label style={labelStyle}>
                    Họ và tên người đại diện <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input className="form-control" value={fn} onChange={e => setFn(e.target.value)} placeholder="Trần Minh Tuấn" style={inputStyle} />
                </div>

                <div>
                  <label style={labelStyle}>
                    Email liên hệ <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input className="form-control" type="email" value={em} onChange={e => setEm(e.target.value)} placeholder="name@company.vn" style={inputStyle} />
                </div>

                <div>
                  <label style={labelStyle}>
                    Số điện thoại <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input className="form-control" value={ph} onChange={e => setPh(e.target.value)} placeholder="0908123456" style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }} />
                </div>
              </div>

              <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border-subtle)' }}>
                <h4 style={{ margin: '0 0 4px', fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                  Tài khoản ngân hàng đối soát
                </h4>
                <p style={{ margin: '0 0 16px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Nhận tiền đối soát doanh thu bán vé sự kiện hoặc hoàn trả khoản đảm bảo hợp đồng
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                  <div>
                    <label style={labelStyle}>Tên ngân hàng</label>
                    <select className="form-control" value={bankName} onChange={e => setBankName(e.target.value)} style={inputStyle}>
                      {VIETNAM_BANKS.map((b, idx) => (
                        <option key={idx} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>Số tài khoản ngân hàng</label>
                    <input
                      className="form-control"
                      value={bankAccount}
                      onChange={e => setBankAccount(e.target.value)}
                      placeholder="0071000888999"
                      style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={handleSaveProfile} disabled={saving}>
                  <Save size={15} strokeWidth={1.5} />
                  <span>{saving ? 'Đang lưu...' : 'Lưu thông tin người đại diện'}</span>
                </button>
              </div>
            </div>
          )}

          {/* COMMON TAB: SECURITY */}
          {activeTab === 'security' && (
            <div className="panel" style={{ padding: 24, borderRadius: 12, border: '1px solid var(--border-subtle)', maxWidth: 560 }}>
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                  Đổi mật khẩu đăng nhập
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                  Mật khẩu mới cần tối thiểu 6 ký tự
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={labelStyle}>
                    Mật khẩu hiện tại <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    type="password"
                    placeholder="Nhập mật khẩu hiện tại"
                    value={oldP}
                    onChange={e => setOldP(e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    Mật khẩu mới <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    type="password"
                    placeholder="Tối thiểu 6 ký tự"
                    value={newP}
                    onChange={e => setNewP(e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    Xác nhận mật khẩu mới <span style={{ color: 'var(--redlight)' }}>*</span>
                  </label>
                  <input
                    className="form-control"
                    type="password"
                    placeholder="Nhập lại mật khẩu mới"
                    value={confirmP}
                    onChange={e => setConfirmP(e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div style={{ marginTop: 4 }}>
                  <button type="button" className="btn" onClick={handleChangePassword}>
                    <KeyRound size={15} strokeWidth={1.5} />
                    <span>Cập nhật mật khẩu</span>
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
