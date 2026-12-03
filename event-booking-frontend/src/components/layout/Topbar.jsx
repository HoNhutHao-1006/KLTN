import React, { useState, useRef, useEffect } from 'react';
import { normalizeRole } from '../../utils/roleUtils';
import { fetchGraphQL } from '../../api/axiosClient';
import { resolveFileUrl, UPLOAD_AVATAR_URL } from '../../api/config';
import { Pencil, Camera, Trash2, Save, X, Sparkles, Menu } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';

function AvatarDisplay({ user, size = 36 }) {
  const [imgError, setImgError] = useState(false);
  const avatar = user?.avatar;
  const initials = (user?.fullname || user?.username || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const colors = ['#A78BFA', '#60A5FA', '#34D399', '#FBBF24', '#F87171', '#C4B5FD', '#818CF8', '#67E8F9', '#FB923C', '#E879F9'];
  const color = colors[(user?.username || '').length % colors.length];

  useEffect(() => {
    setImgError(false);
  }, [avatar]);

  if (avatar && !imgError) {
    const src = resolveFileUrl(avatar);
    return <img src={src} alt="" onError={() => setImgError(true)} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--lumina-400)' }} />;
  }
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: `linear-gradient(135deg, ${color}, ${color}88)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: size * 0.36, color: '#fff', flexShrink: 0, border: '2px solid var(--border-default)' }}>
      {initials}
    </div>
  );
}

export default function Topbar({ currentUser, onUserUpdate, onToggleMobileSidebar }) {
  const [showEditor, setShowEditor] = useState(false);
  const [editName, setEditName] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const editorRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    if (currentUser) {
      setEditName(currentUser.fullname || currentUser.username || '');
      setPreviewUrl(currentUser.avatar || '');
    }
  }, [currentUser]);

  useEffect(() => {
    const handleClick = (e) => {
      if (editorRef.current && !editorRef.current.contains(e.target)) setShowEditor(false);
    };
    if (showEditor) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showEditor]);

  if (!currentUser) return null;

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    setPreviewUrl(localUrl);
    setUploading(true);
    const formData = new FormData();
    formData.append('avatar', file);
    try {
      const resp = await fetch(UPLOAD_AVATAR_URL, { method: 'POST', body: formData });
      const data = await resp.json();
      if (data.success) {
        setPreviewUrl(data.fileUrl);
      }
    } catch (err) {
      console.error('Upload failed:', err);
    }
    setUploading(false);
  };

  const handleRemoveAvatar = () => {
    setPreviewUrl('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSave = async () => {
    setSaving(true);
    const updated = { ...currentUser, fullname: editName, avatar: previewUrl };
    const userId = currentUser?.id || currentUser?._id;
    try {
      if (userId) {
        await fetchGraphQL(`mutation U($id: ID!, $fullname: String, $avatar: String) { updateUserProfile(id: $id, fullname: $fullname, avatar: $avatar) { id fullname avatar } }`, { id: userId, fullname: editName, avatar: previewUrl });
      }
    } catch (e) { /* fallback: local only */ }
    if (onUserUpdate) onUserUpdate(updated);
    setSaved(true);
    setTimeout(() => { setSaved(false); setShowEditor(false); }, 1000);
    setSaving(false);
  };

  const previewUser = { ...currentUser, fullname: editName, avatar: previewUrl };
  const roleMap = { 
    ADMIN: 'Quản trị hệ thống', 
    BUSINESS_ADMINISTRATOR: 'Quản trị kinh doanh', 
    EXECUTIVE: 'Ban điều hành', 
    MANAGER: 'Quản lý', 
    ORGANIZER: 'Nhân viên Tổ chức', 
    SALES: 'Nhân viên bán vé', 
    ACCOUNTANT: 'Kế toán', 
    HR: 'Nhân sự', 
    COLLABORATOR: 'Nhân sự thời vụ', 
    SEASONAL_STAFF: 'Nhân sự thời vụ', 
    SUPPLIER: 'Nhà cung cấp', 
    EMPLOYEE: 'Nhân viên vận hành', 
    MEMBER: 'Khách hàng',
    PARTNER: 'Đối tác'
  };

  return (
    <div className="topbar" style={{ justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10 }}>
      {/* Brand & Cultural Touch */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {onToggleMobileSidebar && (
          <button
            type="button"
            className="mobile-sidebar-toggle"
            onClick={onToggleMobileSidebar}
            aria-label="Mở menu điều hướng"
          >
            <Menu size={20} />
          </button>
        )}
        <div style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: 'linear-gradient(135deg, var(--spotlight), var(--lacquer-red))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          boxShadow: '0 2px 8px var(--spotlight-soft)',
          flexShrink: 0
        }}>
          <Sparkles size={16} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-headline)', fontFamily: 'var(--font-heading)', whiteSpace: 'nowrap' }}>
              Lumina <span style={{ color: 'var(--spotlight)' }}>EMS</span>
            </span>
            <span className="heritage-seal topbar-brand-badge" style={{ fontSize: '0.65rem', padding: '2px 8px' }}>
              ✦ Vietnam Edition
            </span>
          </div>
        </div>
      </div>

      {/* Right Controls: Theme Toggle & User Profile */}
      <div className="topbar-right-controls" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <ThemeToggle variant="pill" showLabel={true} />

        <div style={{ position: 'relative' }}>
          <div className="topbar-user-pill" style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            padding: '5px 12px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-subtle)',
            background: 'var(--ground)',
            transition: 'all 0.2s'
          }}
            onClick={() => setShowEditor(!showEditor)}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-default)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-subtle)'}>
            <AvatarDisplay user={currentUser} size={32} />
            <div className="topbar-user-info" style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-headline)' }}>{currentUser?.fullname || currentUser?.username}</div>
              <span className="topbar-user-role" style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{roleMap[normalizeRole(currentUser?.role)] || currentUser?.role}</span>
            </div>
            <Pencil className="topbar-user-pencil" size={12} style={{ color: 'var(--text-muted)' }} />
          </div>

          {showEditor && (
            <div ref={editorRef} className="topbar-profile-dropdown" style={{
              position: 'absolute',
              top: '115%',
              right: 0,
              width: 340,
              maxWidth: 'calc(100vw - 24px)',
              background: 'var(--ground)',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-default)',
              boxShadow: 'var(--shadow-elevated)',
              padding: 24,
              zIndex: 100,
              overflow: 'hidden'
            }}>
              {/* Header border bar */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 3,
                background: 'linear-gradient(90deg, var(--spotlight), var(--lacquer-red), var(--celadon-jade))'
              }} />

              <div style={{ textAlign: 'center', marginBottom: 18, paddingBottom: 14, borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--text-headline)', marginBottom: 4 }}>Chỉnh sửa hồ sơ</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Thay đổi ảnh đại diện & tên hiển thị</div>
              </div>

              {/* Avatar Upload */}
              <div style={{ textAlign: 'center', marginBottom: 18 }}>
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <AvatarDisplay user={previewUser} size={80} />
                  <div onClick={() => fileRef.current?.click()}
                    style={{ position: 'absolute', bottom: -4, right: -4, width: 28, height: 28, borderRadius: '50%', background: 'var(--spotlight)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px solid var(--ground)' }}>
                    <Camera size={14} color="#fff" />
                  </div>
                </div>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFileSelect} style={{ display: 'none' }} />
                <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center', gap: 8 }}>
                  <button onClick={() => fileRef.current?.click()}
                    className="btn outline" style={{ padding: '5px 12px', fontSize: '0.74rem' }}>
                    <Camera size={12} /> {uploading ? 'Đang tải...' : 'Chọn ảnh'}
                  </button>
                  {previewUrl && (
                    <button onClick={handleRemoveAvatar}
                      style={{ padding: '5px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: 'var(--redlight)', cursor: 'pointer', fontSize: '0.74rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Trash2 size={12} /> Xóa ảnh
                    </button>
                  )}
                </div>
              </div>

              {/* Name Input */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: '0.76rem', color: 'var(--spotlight)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Họ và tên</label>
                <input type="text" className="form-control" value={editName} onChange={e => setEditName(e.target.value)}
                  placeholder="Nhập tên của bạn..." />
              </div>

              {/* Preview */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'var(--raised)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', marginBottom: 14 }}>
                <AvatarDisplay user={previewUser} size={40} />
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-headline)' }}>{editName || 'Tên của bạn'}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Xem trước hồ sơ</div>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setShowEditor(false)} className="btn outline" style={{ flex: 1, padding: '9px' }}>
                  <X size={14} /> Hủy
                </button>
                <button onClick={handleSave} disabled={uploading} className="btn" style={{ flex: 1, padding: '9px', opacity: uploading ? 0.5 : 1 }}>
                  <Save size={14} /> {saving ? 'Đang lưu...' : saved ? 'Đã lưu!' : 'Lưu thay đổi'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export { AvatarDisplay };
