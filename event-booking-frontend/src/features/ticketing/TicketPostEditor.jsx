import React, { useMemo, useState, useRef } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, Save, X, AlertTriangle, Image as ImageIcon, Lock, Upload, Camera, FileImage } from 'lucide-react';
import { AGE_LIMIT_OPTIONS, EMPTY_POST_CONTENT, validatePost } from './ticketPostContent';
import { UPLOAD_IMAGE_URL, UPLOAD_AVATAR_URL, resolveFileUrl } from '../../api/config';

const label = { fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary, #0f172a)', display: 'block', marginBottom: 6 };
const hint = { fontSize: '0.74rem', color: 'var(--text-secondary, #475569)', marginTop: 4 };
const section = { padding: 20, borderRadius: 14, border: '1px solid var(--border-default, #cbd5e1)', background: 'var(--panel-bg, #fff)', marginBottom: 16 };
const sectionTitle = { margin: '0 0 14px', fontSize: '1rem', fontWeight: 900, color: 'var(--text-headline, #0f172a)', display: 'flex', alignItems: 'center', gap: 8 };
const grid = (cols) => ({ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 14, marginBottom: 14 });
const num = (n) => (
  <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--spotlight, #f59e0b)', color: '#000', fontSize: '0.78rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>
);

const fmtMoney = (v) => Number(v || 0).toLocaleString('vi-VN') + ' ₫';

export default function TicketPostEditor({
  event, initialContent, initialSchedule, initialTiers, isEdit = false, post = null,
  onSubmit, onCancel, saving = false
}) {
  const [content, setContent] = useState(() => ({
    ...EMPTY_POST_CONTENT,
    summary: '',
    fullDescription: event?.description || '',
    coverImg: event?.coverImg || '',
    doorsOpenTime: event?.doorsOpenTime || '',
    startTime: event?.startTime || '',
    endTime: event?.endTime || '',
    ...(initialContent || {}),
    termsAccepted: false
  }));
  const [schedule, setSchedule] = useState(initialSchedule);
  const [tiers, setTiers] = useState(initialTiers || []);
  const [changeReason, setChangeReason] = useState('');
  const [showErrors, setShowErrors] = useState(false);

  const coverFileInputRef = useRef(null);
  const galleryFileInputRef = useRef(null);

  const handleImageUpload = (file, callback) => {
    if (!file) return;

    // Đọc preview tức thì bằng Base64 Data URL
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        callback(e.target.result);
      }
    };
    reader.readAsDataURL(file);

    // Upload lên server lưu trữ vào thư mục /uploads
    try {
      const fd = new FormData();
      fd.append('image', file);
      fetch(UPLOAD_IMAGE_URL, { method: 'POST', body: fd })
        .then(res => res.json())
        .then(data => {
          if (data?.fileUrl) {
            callback(resolveFileUrl(data.fileUrl));
          }
        })
        .catch(() => {
          // Thử dự phòng upload-avatar
          try {
            const fd2 = new FormData();
            fd2.append('avatar', file);
            fetch(UPLOAD_AVATAR_URL, { method: 'POST', body: fd2 })
              .then(res => res.json())
              .then(data2 => {
                if (data2?.fileUrl) callback(resolveFileUrl(data2.fileUrl));
              })
              .catch(() => {});
          } catch (_) {}
        });
    } catch (_) {}
  };

  const handleCoverFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageUpload(file, (url) => set('coverImg', url));
    }
  };

  const handleGalleryFilesSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach(file => {
      handleImageUpload(file, (url) => {
        setContent(prev => ({
          ...prev,
          gallery: [...prev.gallery.filter(g => g && g.trim()), url]
        }));
      });
    });
  };

  const capacity = event?.guestCount || event?.venueCapacity || tiers.reduce((s, t) => s + Number(t.originalQuantity || 0), 0);
  const lockSaleStart = isEdit && post?.status === 'ON_SALE';
  const soldQuantity = post?.soldQuantity || 0;

  const checks = useMemo(() => validatePost({
    content, schedule, tiers, capacity, eventDate: event?.date, changeReason, soldQuantity, isEdit
  }), [content, schedule, tiers, capacity, event?.date, changeReason, soldQuantity, isEdit]);

  const required = checks.filter(c => c.required);
  const passed = required.filter(c => c.ok).length;
  const percent = Math.round((passed / required.length) * 100);
  const allOk = passed === required.length;
  const failed = (key) => showErrors && checks.find(c => c.key === key && !c.ok);
  const errStyle = (key) => failed(key) ? { borderColor: '#DC2626', boxShadow: '0 0 0 2px rgba(220,38,38,0.15)' } : {};

  const set = (field, value) => setContent(prev => ({ ...prev, [field]: value }));
  const setListItem = (field, idx, value) => setContent(prev => {
    const list = [...prev[field]];
    list[idx] = value;
    return { ...prev, [field]: list };
  });
  const addListItem = (field, value) => setContent(prev => ({ ...prev, [field]: [...prev[field], value] }));
  const removeListItem = (field, idx) => setContent(prev => ({ ...prev, [field]: prev[field].filter((_, i) => i !== idx) }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!allOk) {
      setShowErrors(true);
      alert(`⚠️ Bài đăng còn ${required.length - passed} yêu cầu bắt buộc chưa đạt. Xem danh sách kiểm tra bên phải.`);
      return;
    }
    const cleanContent = {
      ...content,
      highlights: content.highlights.filter(h => h.trim()),
      lineup: content.lineup.filter(l => l.name?.trim()),
      program: content.program.filter(p => p.time && p.title?.trim()).sort((a, b) => a.time.localeCompare(b.time)),
      gallery: content.gallery.filter(g => g.trim()),
      updatedAt: new Date().toISOString()
    };
    onSubmit({ content: cleanContent, schedule, tiers, changeReason: changeReason.trim() });
  };

  const groups = [...new Set(checks.map(c => c.group))];

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 20, alignItems: 'start' }}>
      <div>
        {/* 1. NỘI DUNG */}
        <div style={section}>
          <h4 style={sectionTitle}>{num(1)} Nội dung giới thiệu</h4>
          <div style={{ marginBottom: 14 }}>
            <label style={label}>Mô tả ngắn (hiển thị trên thẻ sự kiện) *</label>
            <textarea className="form-control" rows={2} maxLength={220} style={errStyle('summary')} value={content.summary} onChange={e => set('summary', e.target.value)} placeholder="VD: Đêm nhạc K-Pop lớn nhất năm với dàn line-up đình đám, sân khấu 360° và hiệu ứng visual mapping chuẩn quốc tế." />
            <div style={hint}>{content.summary.trim().length}/220 ký tự — tối thiểu 50</div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={label}>Giới thiệu chi tiết *</label>
            <textarea className="form-control" rows={6} style={errStyle('full')} value={content.fullDescription} onChange={e => set('fullDescription', e.target.value)} placeholder="Câu chuyện chương trình, concept sân khấu, trải nghiệm khán giả nhận được..." />
            <div style={hint}>{content.fullDescription.trim().length} ký tự — tối thiểu 200. Xuống dòng để tách đoạn.</div>
          </div>
          {/* ── ẢNH BÌA SỰ KIỆN (CHỌN TỆP TỪ MÁY HOẶC DÁN LINK) ── */}
          <div style={{ marginBottom: 16 }}>
            <label style={label}>
              <ImageIcon size={15} style={{ verticalAlign: -2, marginRight: 4 }} />
              Ảnh bìa sự kiện * (Tải tệp từ máy tính hoặc dán link)
            </label>

            {/* Input file ẩn cho ảnh bìa */}
            <input
              ref={coverFileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleCoverFileSelect}
            />

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              padding: 14,
              borderRadius: 10,
              border: failed('cover') ? '2px dashed #DC2626' : '1px dashed var(--border-default, #cbd5e1)',
              background: 'var(--bg-subtle, rgba(255,255,255,0.02))',
              marginBottom: 10
            }}>
              {content.coverImg ? (
                <div>
                  <div style={{ position: 'relative', width: '100%', maxHeight: 220, overflow: 'hidden', borderRadius: 8, border: '1px solid var(--border-default)', background: '#111' }}>
                    <img
                      src={content.coverImg}
                      alt="Ảnh bìa sự kiện"
                      style={{ width: '100%', maxHeight: 220, objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: '6px 14px', fontSize: '0.8rem', background: '#3B82F6', color: '#FFF', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      onClick={() => coverFileInputRef.current?.click()}
                    >
                      <Upload size={14} /> Thay đổi tệp ảnh bìa khác
                    </button>
                    <button
                      type="button"
                      className="btn outline"
                      style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#EF4444', borderColor: '#FCA5A5' }}
                      onClick={() => set('coverImg', '')}
                    >
                      <Trash2 size={14} /> Xóa ảnh
                    </button>
                    <span style={{ fontSize: '0.74rem', color: '#10B981', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      ✓ Đã có ảnh bìa hợp lệ
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => coverFileInputRef.current?.click()}
                  style={{
                    padding: '24px 16px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    borderRadius: 8,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px dashed #3B82F6',
                    transition: 'background 0.2s'
                  }}
                  title="Nhấn vào đây để tải tệp ảnh từ máy tính"
                >
                  <Upload size={32} style={{ color: '#3B82F6', margin: '0 auto 8px' }} />
                  <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                    Bấm vào đây để chọn tệp ảnh bìa từ máy tính
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Hỗ trợ định dạng PNG, JPG, JPEG, WEBP (Tối đa 10MB)
                  </div>
                  <button
                    type="button"
                    className="btn"
                    style={{ marginTop: 12, padding: '7px 18px', fontSize: '0.82rem', background: '#3B82F6', color: '#FFF', fontWeight: 800 }}
                  >
                    📁 Chọn tệp ảnh bìa từ máy
                  </button>
                </div>
              )}

              {/* Dán link bổ trợ nếu cần */}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  Hoặc dán URL link ảnh:
                </span>
                <input
                  className="form-control"
                  style={{ fontSize: '0.78rem', height: 32 }}
                  value={content.coverImg.startsWith('data:') ? '' : content.coverImg}
                  onChange={e => set('coverImg', e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>

            {/* Thẻ tìm kiếm */}
            <div style={{ marginTop: 10 }}>
              <label style={label}>Thẻ tìm kiếm (cách nhau bằng dấu phẩy)</label>
              <input className="form-control" value={content.tags} onChange={e => set('tags', e.target.value)} placeholder="kpop, concert, hà nội" />
            </div>
          </div>

          <label style={label}>Điểm nổi bật * (tối thiểu 3)</label>
          {content.highlights.map((h, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input className="form-control" value={h} onChange={e => setListItem('highlights', i, e.target.value)} placeholder={`Điểm nổi bật ${i + 1}`} />
              <button type="button" className="btn outline" style={{ padding: '4px 10px' }} onClick={() => removeListItem('highlights', i)}><Trash2 size={14} /></button>
            </div>
          ))}
          <button type="button" className="btn outline" style={{ padding: '6px 12px', fontSize: '0.8rem', ...(failed('highlights') ? { borderColor: '#DC2626' } : {}) }} onClick={() => addListItem('highlights', '')}><Plus size={14} /> Thêm điểm nổi bật</button>

          {/* ── THƯ VIỆN ẢNH (TẢI TỆP TỪ MÁY HOẶC DÁN LINK) ── */}
          <div style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
              <label style={{ ...label, marginBottom: 0 }}>
                <ImageIcon size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
                Thư viện ảnh sự kiện (Khuyến nghị)
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                {/* Input file ẩn cho thư viện ảnh */}
                <input
                  ref={galleryFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleGalleryFilesSelect}
                />
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#10B981', color: '#FFF', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => galleryFileInputRef.current?.click()}
                >
                  <Upload size={14} /> 📁 Thêm tệp ảnh từ máy
                </button>
                <button
                  type="button"
                  className="btn outline"
                  style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                  onClick={() => addListItem('gallery', '')}
                >
                  <Plus size={14} /> Dán link URL
                </button>
              </div>
            </div>

            {/* Grid hiển thị các ảnh trong thư viện */}
            {content.gallery && content.gallery.length > 0 && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                gap: 10,
                marginBottom: 10,
                padding: 10,
                borderRadius: 8,
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--border-default)'
              }}>
                {content.gallery.map((g, i) => (
                  <div key={i} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border-default)', height: 90, background: '#111' }}>
                    {g ? (
                      <img src={g} alt={`Gallery ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ padding: 6, display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                        <input
                          className="form-control"
                          style={{ fontSize: '0.7rem', padding: '2px 4px', height: 26 }}
                          value={g}
                          onChange={e => setListItem('gallery', i, e.target.value)}
                          placeholder="https://..."
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeListItem('gallery', i)}
                      title="Xóa ảnh này"
                      style={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        background: 'rgba(239,68,68,0.9)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 4,
                        width: 22,
                        height: 22,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.5)'
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div style={hint}>
              Đã có {content.gallery.filter(g => g && g.trim()).length} ảnh trong thư viện. Bạn có thể chọn nhiều tệp ảnh cùng lúc từ máy tính.
            </div>
          </div>
        </div>

        {/* 2. NGHỆ SĨ & CHƯƠNG TRÌNH */}
        <div style={section}>
          <h4 style={sectionTitle}>{num(2)} Nghệ sĩ & chương trình</h4>
          <label style={label}>Nghệ sĩ / khách mời * (tối thiểu 1)</label>
          {content.lineup.map((l, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, marginBottom: 8 }}>
              <input className="form-control" value={l.name} onChange={e => setListItem('lineup', i, { ...l, name: e.target.value })} placeholder="Tên nghệ sĩ" />
              <input className="form-control" value={l.role} onChange={e => setListItem('lineup', i, { ...l, role: e.target.value })} placeholder="Vai trò (Headliner, Khách mời, MC...)" />
              <button type="button" className="btn outline" style={{ padding: '4px 10px' }} onClick={() => removeListItem('lineup', i)}><Trash2 size={14} /></button>
            </div>
          ))}
          <button type="button" className="btn outline" style={{ padding: '6px 12px', fontSize: '0.8rem', marginBottom: 18, ...(failed('lineup') ? { borderColor: '#DC2626' } : {}) }} onClick={() => addListItem('lineup', { name: '', role: '' })}><Plus size={14} /> Thêm nghệ sĩ</button>

          <label style={label}>Chương trình (Rundown công khai) * (tối thiểu 3 mốc)</label>
          {content.program.map((p, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '130px 1fr auto', gap: 8, marginBottom: 8 }}>
              <input type="time" className="form-control" value={p.time} onChange={e => setListItem('program', i, { ...p, time: e.target.value })} />
              <input className="form-control" value={p.title} onChange={e => setListItem('program', i, { ...p, title: e.target.value })} placeholder="Nội dung (VD: Mở màn — Opening Act)" />
              <button type="button" className="btn outline" style={{ padding: '4px 10px' }} onClick={() => removeListItem('program', i)}><Trash2 size={14} /></button>
            </div>
          ))}
          <button type="button" className="btn outline" style={{ padding: '6px 12px', fontSize: '0.8rem', ...(failed('program') ? { borderColor: '#DC2626' } : {}) }} onClick={() => addListItem('program', { time: '', title: '' })}><Plus size={14} /> Thêm mốc giờ</button>
        </div>

        {/* 3. THỜI GIAN & VÉ */}
        <div style={section}>
          <h4 style={sectionTitle}>{num(3)} Thời gian & hạng vé</h4>
          <div style={grid(3)}>
            <div><label style={label}>Giờ mở cửa *</label><input type="time" className="form-control" style={errStyle('times')} value={content.doorsOpenTime} onChange={e => set('doorsOpenTime', e.target.value)} /></div>
            <div><label style={label}>Giờ bắt đầu *</label><input type="time" className="form-control" style={errStyle('times')} value={content.startTime} onChange={e => set('startTime', e.target.value)} /></div>
            <div><label style={label}>Giờ kết thúc dự kiến *</label><input type="time" className="form-control" style={errStyle('times')} value={content.endTime} onChange={e => set('endTime', e.target.value)} /></div>
          </div>
          <div style={grid(3)}>
            <div><label style={label}>Ngày giờ đăng bài *</label><input type="datetime-local" className="form-control" style={errStyle('sched')} value={(schedule.publishDate || '').slice(0, 16)} onChange={e => setSchedule({ ...schedule, publishDate: e.target.value })} /></div>
            <div>
              <label style={{ ...label, color: '#047857' }}>Ngày giờ mở bán * {lockSaleStart && <Lock size={12} />}</label>
              <input type="datetime-local" className="form-control" style={errStyle('sched')} value={(schedule.saleStartDate || '').slice(0, 16)} disabled={lockSaleStart} onChange={e => setSchedule({ ...schedule, saleStartDate: e.target.value })} />
              {lockSaleStart && <div style={{ ...hint, color: '#B91C1C' }}>Bài đang bán — không được đổi giờ mở bán.</div>}
            </div>
            <div><label style={{ ...label, color: '#B91C1C' }}>Ngày giờ đóng bán *</label><input type="datetime-local" className="form-control" style={errStyle('beforeEvent')} value={(schedule.saleEndDate || '').slice(0, 16)} onChange={e => setSchedule({ ...schedule, saleEndDate: e.target.value })} /></div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
            <label style={{ ...label, marginBottom: 0 }}>Hạng vé — Sức chứa tối đa theo kế hoạch: {Number(capacity || 0).toLocaleString('vi-VN')} người</label>
            <button
              type="button"
              className="btn outline"
              style={{ padding: '4px 12px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: 6, borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
              onClick={() => setTiers([
                ...tiers,
                { tierName: `Hạng Vé ${tiers.length + 1}`, price: 500000, quantity: 200, originalPrice: 500000, originalQuantity: 200, benefits: '' }
              ])}
            >
              <Plus size={14} /> ➕ Thêm Hạng Vé Mới
            </button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', color: 'var(--text-primary)' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-default)' }}>
                  <th style={{ padding: 8 }}>Tên hạng vé</th><th style={{ padding: 8 }}>Giá kế hoạch</th><th style={{ padding: 8 }}>Giá đăng bán (₫)</th><th style={{ padding: 8 }}>SL kế hoạch</th><th style={{ padding: 8 }}>SL đăng bán (vé)</th><th style={{ padding: 8 }}>Quyền lợi</th><th style={{ padding: 8 }}>Xóa</th>
                </tr>
              </thead>
              <tbody>
                {tiers.map((t, idx) => {
                  const changed = Number(t.price) !== Number(t.originalPrice) || Number(t.quantity) !== Number(t.originalQuantity);
                  const upd = (patch) => setTiers(tiers.map((x, i) => i === idx ? { ...x, ...patch } : x));
                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)', background: changed ? 'rgba(245,158,11,0.08)' : 'transparent' }}>
                      <td style={{ padding: 8, fontWeight: 700 }}>
                        <input className="form-control" style={{ minWidth: 130, padding: '4px 8px', fontWeight: 700 }} value={t.tierName} onChange={e => upd({ tierName: e.target.value })} placeholder="Tên hạng vé..." />
                      </td>
                      <td style={{ padding: 8, color: 'var(--text-secondary)' }}>{fmtMoney(t.originalPrice)}</td>
                      <td style={{ padding: 8 }}><input type="number" min={0} className="form-control" style={{ width: 130, padding: '4px 8px' }} value={t.price} onChange={e => upd({ price: Number(e.target.value) })} /></td>
                      <td style={{ padding: 8, color: 'var(--text-secondary)' }}>{Number(t.originalQuantity || 0).toLocaleString('vi-VN')}</td>
                      <td style={{ padding: 8 }}><input type="number" min={0} className="form-control" style={{ width: 100, padding: '4px 8px' }} value={t.quantity} onChange={e => upd({ quantity: Number(e.target.value) })} /></td>
                      <td style={{ padding: 8 }}><input className="form-control" style={{ minWidth: 160, padding: '4px 8px' }} value={t.benefits || ''} onChange={e => upd({ benefits: e.target.value })} placeholder="VD: Fansign, quà tặng" /></td>
                      <td style={{ padding: 8, textAlign: 'center' }}>
                        {tiers.length > 1 && (
                          <button type="button" className="btn outline" style={{ padding: '4px 8px', color: '#DC2626', borderColor: '#DC2626' }} title="Xóa hạng vé" onClick={() => setTiers(tiers.filter((_, i) => i !== idx))}>
                            <Trash2 size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ ...grid(2), marginTop: 14 }}>
            <div>
              <label style={label}>Số vé tối đa mỗi đơn *</label>
              <input type="number" min={1} max={10} className="form-control" style={errStyle('maxPerOrder')} value={content.maxTicketsPerOrder} onChange={e => set('maxTicketsPerOrder', Number(e.target.value))} />
            </div>
            <div>
              <label style={label}>Thời gian giữ chỗ</label>
              <input className="form-control" value="10 phút (quy định hệ thống)" disabled />
            </div>
          </div>
        </div>

        {/* 4. CHÍNH SÁCH & LIÊN HỆ */}
        <div style={section}>
          <h4 style={sectionTitle}>{num(4)} Chính sách, quy định & liên hệ</h4>
          <div style={grid(2)}>
            <div>
              <label style={label}>Giới hạn độ tuổi *</label>
              <select className="form-control" style={errStyle('age')} value={content.ageLimit} onChange={e => set('ageLimit', e.target.value)}>
                <option value="">-- Chọn --</option>
                {AGE_LIMIT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label style={label}>Trang phục khuyến nghị</label>
              <input className="form-control" value={content.dressCode} onChange={e => set('dressCode', e.target.value)} placeholder="VD: Tông trắng – đen, giày thể thao" />
            </div>
          </div>
          <div style={grid(2)}>
            <div><label style={label}>Chính sách hoàn / hủy vé *</label><textarea className="form-control" rows={3} style={errStyle('refund')} value={content.refundPolicy} onChange={e => set('refundPolicy', e.target.value)} placeholder="VD: Không hoàn tiền sau khi thanh toán, trừ trường hợp BTC hủy hoặc dời lịch — hoàn 100% trong 7 ngày làm việc." /></div>
            <div><label style={label}>Chính sách chuyển nhượng *</label><textarea className="form-control" rows={3} style={errStyle('transfer')} value={content.transferPolicy} onChange={e => set('transferPolicy', e.target.value)} placeholder="VD: Được chuyển nhượng 1 lần qua Tủ vé trước giờ mở cửa 24h." /></div>
          </div>
          <div style={grid(2)}>
            <div><label style={label}>Quy định vào cửa *</label><textarea className="form-control" rows={3} style={errStyle('entry')} value={content.entryRules} onChange={e => set('entryRules', e.target.value)} placeholder="VD: Xuất trình mã QR trên ứng dụng, mỗi mã chỉ quét 1 lần. Ra khỏi khu vực sẽ không được vào lại." /></div>
            <div><label style={label}>Vật dụng bị cấm *</label><textarea className="form-control" rows={3} style={errStyle('prohibited')} value={content.prohibitedItems} onChange={e => set('prohibitedItems', e.target.value)} placeholder="VD: Đồ ăn thức uống từ bên ngoài, gậy selfie, máy quay chuyên nghiệp, vật sắc nhọn, chất cháy nổ." /></div>
          </div>
          <div style={grid(2)}>
            <div><label style={label}>Gửi xe</label><textarea className="form-control" rows={2} value={content.parkingInfo} onChange={e => set('parkingInfo', e.target.value)} placeholder="Vị trí bãi xe, giá gửi xe" /></div>
            <div><label style={label}>Phương tiện di chuyển</label><textarea className="form-control" rows={2} value={content.transportInfo} onChange={e => set('transportInfo', e.target.value)} placeholder="Tuyến buýt, metro, điểm đón taxi" /></div>
          </div>
          <div style={grid(3)}>
            <div><label style={label}>Đơn vị tổ chức *</label><input className="form-control" style={errStyle('organizer')} value={content.organizerName} onChange={e => set('organizerName', e.target.value)} /></div>
            <div><label style={label}>Hotline *</label><input className="form-control" style={errStyle('hotline')} value={content.hotline} onChange={e => set('hotline', e.target.value)} placeholder="0988 123 456" /></div>
            <div><label style={label}>Email hỗ trợ *</label><input className="form-control" style={errStyle('email')} value={content.supportEmail} onChange={e => set('supportEmail', e.target.value)} placeholder="hotro@lumina.vn" /></div>
          </div>
          <div>
            <label style={label}>Nhà tài trợ / đối tác đồng hành</label>
            <input className="form-control" value={content.sponsors} onChange={e => set('sponsors', e.target.value)} placeholder="Cách nhau bằng dấu phẩy" />
          </div>
        </div>

        {/* 5. KIỂM SOÁT */}
        <div style={section}>
          <h4 style={sectionTitle}>{num(5)} Lý do & xác nhận</h4>
          <label style={label}>
            Lý do chỉnh sửa {isEdit && soldQuantity > 0 ? '(bắt buộc — bài đã có ' + soldQuantity + ' vé bán ra)' : '(bắt buộc nếu giá/số lượng khác kế hoạch)'}
          </label>
          <textarea className="form-control" rows={2} style={errStyle('reason')} value={changeReason} onChange={e => setChangeReason(e.target.value)} placeholder="Tối thiểu 10 ký tự, sẽ được ghi vào nhật ký kiểm toán" />
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 14, fontSize: '0.86rem', color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer' }}>
            <input type="checkbox" checked={content.termsAccepted} onChange={e => set('termsAccepted', e.target.checked)} style={{ marginTop: 3 }} />
            Tôi xác nhận nội dung, giá vé và chính sách đúng với kế hoạch đã được Quản lý duyệt, và chịu trách nhiệm về thông tin công bố tới khách hàng.
          </label>
        </div>
      </div>

      {/* CHECKLIST */}
      <aside style={{ position: 'sticky', top: 12, ...section, marginBottom: 0 }}>
        <div style={{ fontWeight: 900, color: 'var(--text-headline)', marginBottom: 8 }}>Yêu cầu đăng bài</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
          <span>Đạt {passed}/{required.length} yêu cầu bắt buộc</span>
          <strong style={{ color: allOk ? '#047857' : '#B45309' }}>{percent}%</strong>
        </div>
        <div style={{ height: 8, background: 'var(--border-subtle, #e2e8f0)', borderRadius: 4, overflow: 'hidden', marginBottom: 14 }}>
          <div style={{ width: `${percent}%`, height: '100%', background: allOk ? '#059669' : '#F59E0B', transition: 'width .3s' }} />
        </div>
        <div style={{ maxHeight: 420, overflowY: 'auto', paddingRight: 4 }}>
          {groups.map(g => (
            <div key={g} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: 4 }}>{g}</div>
              {checks.filter(c => c.group === g).map(c => (
                <div key={c.key} style={{ display: 'flex', gap: 6, alignItems: 'flex-start', fontSize: '0.78rem', marginBottom: 4, color: c.ok ? '#047857' : (c.required ? 'var(--text-primary)' : 'var(--text-secondary)') }}>
                  {c.ok ? <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: 1 }} /> : <Circle size={14} style={{ flexShrink: 0, marginTop: 1, color: c.required ? '#DC2626' : '#94a3b8' }} />}
                  <span>{c.label}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        {!allOk && showErrors && (
          <div style={{ fontSize: '0.78rem', color: '#B91C1C', display: 'flex', gap: 6, margin: '8px 0' }}>
            <AlertTriangle size={14} /> Các ô viền đỏ cần bổ sung.
          </div>
        )}
        <button type="submit" className="btn" disabled={saving} style={{ width: '100%', justifyContent: 'center', marginTop: 10, opacity: allOk ? 1 : 0.75 }}>
          <Save size={16} /> {saving ? 'Đang lưu...' : (isEdit ? 'Lưu chỉnh sửa & ghi nhật ký' : 'Đăng bài & lên lịch bán')}
        </button>
        <button type="button" className="btn outline" onClick={onCancel} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
          <X size={16} /> Hủy
        </button>
      </aside>
    </form>
  );
}
