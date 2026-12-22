import React, { useMemo, useState, useRef } from 'react';
import {
  CheckCircle2, Circle, Plus, Trash2, Save, X, AlertTriangle,
  Image as ImageIcon, Lock, Upload, Cpu, ChevronDown, ChevronUp, RefreshCw
} from 'lucide-react';
import {
  AGE_LIMIT_OPTIONS,
  EVENT_GENRE_PRESETS,
  EMPTY_POST_CONTENT,
  inferBriefFromEvent,
  suggestTierBenefit,
  buildSmartTicketPostDraft,
  validatePost
} from './ticketPostContent';
import { fetchGraphQL } from '../../api/axiosClient';
import { UPLOAD_IMAGE_URL, UPLOAD_AVATAR_URL, resolveFileUrl } from '../../api/config';

const label = { fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary, #0f172a)', display: 'block', marginBottom: 6 };
const hint = { fontSize: '0.74rem', color: 'var(--text-secondary, #475569)', marginTop: 4 };
const section = { padding: 20, borderRadius: 14, border: '1px solid var(--border-default, #cbd5e1)', background: 'var(--panel-bg, #fff)', marginBottom: 16 };
const sectionTitle = { margin: '0 0 14px', fontSize: '1rem', fontWeight: 600, color: 'var(--text-headline, #0f172a)', display: 'flex', alignItems: 'center', gap: 8 };
const grid = (cols) => ({ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 14, marginBottom: 14 });
const num = (n) => (
  <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--spotlight, #f59e0b)', color: '#000', fontSize: '0.78rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>
);

const fmtMoney = (v) => Number(v || 0).toLocaleString('vi-VN') + ' ₫';

export default function TicketPostEditor({
  event, initialContent, initialSchedule, initialTiers, isEdit = false, post = null,
  onSubmit, onCancel, saving = false, seatHoldMinutes = 10
}) {
  // Khởi tạo ý chính cho Trợ lý AI từ thông tin sự kiện
  const [aiBrief, setAiBrief] = useState(() => inferBriefFromEvent(event));
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiBanner, setAiBanner] = useState(() => (
    !isEdit && (!initialContent || !initialContent.summary)
      ? 'Trợ lý AI đã tự động điền sẵn toàn bộ nội dung dài (giới thiệu, lịch trình, quy định, chính sách & quyền lợi vé). Bạn chỉ cần kiểm tra/sửa vài ý chính bên dưới rồi đăng bài!'
      : ''
  ));
  const [formErrorBanner, setFormErrorBanner] = useState('');

  // Chế độ tinh gọn: thu gọn các khối nội dung dài mà AI đã điền chuẩn để nhân viên không phải cuộn nhiều
  const [compactMode, setCompactMode] = useState(!isEdit);
  const [openLineupSection, setOpenLineupSection] = useState(false);
  const [openPolicySection, setOpenPolicySection] = useState(false);

  const [content, setContent] = useState(() => {
    const hasExisting = Boolean(initialContent && initialContent.summary && initialContent.fullDescription);
    if (hasExisting) {
      return {
        ...EMPTY_POST_CONTENT,
        summary: '',
        fullDescription: event?.description || '',
        coverImg: event?.coverImg || '',
        doorsOpenTime: event?.doorsOpenTime || '',
        startTime: event?.startTime || '',
        endTime: event?.endTime || '',
        ...initialContent,
        termsAccepted: false
      };
    }
    // Với bài đăng mới: AI tự động điền toàn bộ nội dung dài ngay từ đầu
    const autoDraft = buildSmartTicketPostDraft(event, inferBriefFromEvent(event), event?.coverImg || '');
    return {
      ...autoDraft,
      ...(initialContent || {}),
      summary: initialContent?.summary || autoDraft.summary,
      fullDescription: initialContent?.fullDescription || autoDraft.fullDescription,
      coverImg: initialContent?.coverImg || event?.coverImg || autoDraft.coverImg,
      termsAccepted: false
    };
  });

  const [schedule, setSchedule] = useState(initialSchedule);
  const [tiers, setTiers] = useState(() => (
    (initialTiers || []).map((t, idx) => {
      const disc = Math.min(90, Math.max(0, Number(t.discountPercent || 0)));
      const eff = Number(t.price || 0);
      const base = disc > 0 && Number(t.basePrice || t.originalPrice) > eff
        ? Number(t.basePrice || t.originalPrice)
        : eff;
      return {
        ...t,
        basePrice: base,
        discountPercent: disc,
        price: disc > 0 ? Math.round((base * (100 - disc)) / 100) : eff,
        benefits: t.benefits && String(t.benefits).trim() ? t.benefits : suggestTierBenefit(t.tierName, idx)
      };
    })
  ));
  const [changeReason, setChangeReason] = useState('');
  const [showErrors, setShowErrors] = useState(false);

  const coverFileInputRef = useRef(null);
  const galleryFileInputRef = useRef(null);

  // Gọi AI máy chủ (Gemini + bộ sinh ngữ cảnh Lumina) để soạn lại toàn bộ nội dung dài từ vài ý chính ngắn gọn
  const handleRunAiAutoFill = async () => {
    setAiGenerating(true);
    setFormErrorBanner('');
    try {
      const localDraft = buildSmartTicketPostDraft(event, aiBrief, content.coverImg);
      let finalDraft = localDraft;
      let sourceLabel = 'Trợ lý AI Lumina';

      try {
        const res = await fetchGraphQL(`
          mutation GeneratePostAI(
            $eventId: ID
            $eventTitle: String!
            $location: String
            $eventDate: String
            $capacity: Int
            $keyArtists: String
            $genre: String
            $coreNote: String
            $startTime: String
          ) {
            generateTicketPostDraftAI(
              eventId: $eventId
              eventTitle: $eventTitle
              location: $location
              eventDate: $eventDate
              capacity: $capacity
              keyArtists: $keyArtists
              genre: $genre
              coreNote: $coreNote
              startTime: $startTime
            )
          }
        `, {
          eventId: event?.id || null,
          eventTitle: event?.title || 'Sự kiện âm nhạc Lumina',
          location: event?.location || 'TP.HCM',
          eventDate: event?.date || '',
          capacity: Number(event?.guestCount || event?.venueCapacity || 1500),
          keyArtists: aiBrief.keyArtists,
          genre: aiBrief.genre,
          coreNote: aiBrief.coreNote,
          startTime: aiBrief.startTime
        });

        if (res?.generateTicketPostDraftAI) {
          const parsed = JSON.parse(res.generateTicketPostDraftAI);
          if (parsed?.content) {
            finalDraft = {
              ...localDraft,
              ...parsed.content,
              coverImg: content.coverImg || localDraft.coverImg
            };
            if (parsed.aiSource === 'GEMINI_AI') {
              sourceLabel = 'Trợ lý Gemini AI';
            }
          }
        }
      } catch (_) {
        // Nếu mạng chậm hoặc ngoại tuyến vẫn dùng bản thảo thông minh cục bộ ngay lập tức
      }

      setContent(prev => ({
        ...prev,
        ...finalDraft,
        coverImg: prev.coverImg || finalDraft.coverImg,
        gallery: prev.gallery,
        termsAccepted: prev.termsAccepted
      }));

      setTiers(prev => prev.map((t, idx) => ({
        ...t,
        benefits: suggestTierBenefit(t.tierName, idx)
      })));

      setAiBanner(`✓ ${sourceLabel} đã tự động biên soạn & điền đầy đủ mô tả, 4 điểm nổi bật, lịch trình 5 mốc giờ, quyền lợi vé và toàn bộ chính sách theo ý chính của bạn!`);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleImageUpload = (file, callback) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        callback(e.target.result);
      }
    };
    reader.readAsDataURL(file);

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

  const lineupAndProgramOk = ['highlights', 'lineup', 'program'].every(k => checks.find(c => c.key === k)?.ok);
  const policyAndContactOk = ['age', 'refund', 'transfer', 'entry', 'prohibited', 'organizer', 'hotline', 'email'].every(k => checks.find(c => c.key === k)?.ok);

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
      if (!lineupAndProgramOk) setOpenLineupSection(true);
      if (!policyAndContactOk) setOpenPolicySection(true);
      const missingLabels = required.filter(c => !c.ok).map(c => c.label).slice(0, 3).join('; ');
      setFormErrorBanner(`Còn ${required.length - passed} mục bắt buộc cần kiểm tra: ${missingLabels}.`);
      return;
    }
    setFormErrorBanner('');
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
  const showLineupExpanded = !compactMode || openLineupSection;
  const showPolicyExpanded = !compactMode || openPolicySection;

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 20, alignItems: 'start' }}>
      <div>
        {/* ══ KHUNG TRỢ LÝ AI SOẠN NHANH: NHÂN VIÊN CHỈ ĐIỀN VÀI Ý CHÍNH ══ */}
        <div style={{
          ...section,
          border: '1.5px solid #0284C7',
          background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.08), rgba(245, 158, 11, 0.06))'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Cpu size={20} color="#0284C7" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-headline)' }}>
                  Trợ lý AI soạn nhanh bài bán vé (Chỉ cần nhập vài ý chính)
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Nhập nghệ sĩ, chủ đề và 1 câu điểm nhấn — AI tự viết toàn bộ mô tả dài, kịch bản giờ, điểm nổi bật và các chính sách quy định.
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn outline"
              style={{ padding: '5px 12px', fontSize: '0.78rem', fontWeight: 600 }}
              onClick={() => setCompactMode(!compactMode)}
            >
              {compactMode ? 'Đang bật: Chế độ Tinh gọn' : 'Đang mở: Toàn bộ chi tiết'}
            </button>
          </div>

          <div style={grid(2)}>
            <div>
              <label style={label}>Nghệ sĩ / Khách mời chính</label>
              <input
                className="form-control"
                value={aiBrief.keyArtists}
                onChange={e => setAiBrief(prev => ({ ...prev, keyArtists: e.target.value }))}
                placeholder="VD: Hà Anh Tuấn, Dàn nhạc giao hưởng..."
              />
            </div>
            <div>
              <label style={label}>Thể loại / Phong cách đêm diễn</label>
              <select
                className="form-control"
                value={aiBrief.genre}
                onChange={e => setAiBrief(prev => ({ ...prev, genre: e.target.value }))}
              >
                {EVENT_GENRE_PRESETS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 150px auto', gap: 12, alignItems: 'end' }}>
            <div>
              <label style={label}>Ý chính / Điểm nhấn đặc biệt muốn nhấn mạnh</label>
              <input
                className="form-control"
                value={aiBrief.coreNote}
                onChange={e => setAiBrief(prev => ({ ...prev, coreNote: e.target.value }))}
                placeholder="VD: Sân khấu 360 độ màn LED vô cực, tặng lightstick cho hạng vé VIP..."
              />
            </div>
            <div>
              <label style={label}>Giờ bắt đầu diễn</label>
              <input
                type="time"
                className="form-control"
                value={aiBrief.startTime}
                onChange={e => setAiBrief(prev => ({ ...prev, startTime: e.target.value }))}
              />
            </div>
            <button
              type="button"
              className="btn"
              disabled={aiGenerating}
              onClick={handleRunAiAutoFill}
              style={{
                padding: '9px 16px',
                background: '#0284C7',
                color: '#FFFFFF',
                fontWeight: 600,
                fontSize: '0.84rem',
                whiteSpace: 'nowrap',
                height: 38
              }}
            >
              {aiGenerating ? <RefreshCw size={15} className="spin" /> : <Cpu size={15} />}
              {aiGenerating ? 'AI đang soạn...' : 'AI Tự Điền Nội Dung Dài'}
            </button>
          </div>

          {aiBanner && (
            <div style={{
              marginTop: 12,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'rgba(5, 150, 105, 0.12)',
              border: '1px solid #059669',
              color: '#059669',
              fontSize: '0.8rem',
              fontWeight: 600
            }}>
              {aiBanner}
            </div>
          )}
        </div>

        {formErrorBanner && (
          <div style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(220, 38, 38, 0.12)',
            border: '1px solid #DC2626',
            color: '#DC2626',
            fontSize: '0.84rem',
            fontWeight: 600,
            marginBottom: 16
          }}>
            {formErrorBanner}
          </div>
        )}

        {/* ══ 1. NỘI DUNG CỐT LÕI & ẢNH BÌA (NHÂN VIÊN KIỂM TRA / SỬA NHANH) ══ */}
        <div style={section}>
          <h4 style={sectionTitle}>{num(1)} Nội dung cốt lõi &amp; Ảnh bìa sự kiện</h4>
          <div style={{ marginBottom: 14 }}>
            <label style={label}>Mô tả ngắn trên thẻ bán vé * (AI đã điền — bạn có thể sửa lại câu chữ)</label>
            <textarea className="form-control" rows={2} maxLength={220} style={errStyle('summary')} value={content.summary} onChange={e => set('summary', e.target.value)} placeholder="Tóm tắt ngắn gọn sức hút của sự kiện..." />
            <div style={hint}>{content.summary.trim().length}/220 ký tự — tối thiểu 50</div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={label}>Giới thiệu chi tiết chương trình * (AI đã soạn sẵn 3 đoạn)</label>
            <textarea className="form-control" rows={5} style={errStyle('full')} value={content.fullDescription} onChange={e => set('fullDescription', e.target.value)} placeholder="Câu chuyện chương trình, không gian sân khấu, trải nghiệm khán giả..." />
            <div style={hint}>{content.fullDescription.trim().length} ký tự — tối thiểu 200.</div>
          </div>

          {/* ẢNH BÌA SỰ KIỆN */}
          <div>
            <label style={label}>
              <ImageIcon size={15} style={{ verticalAlign: -2, marginRight: 4 }} />
              Ảnh bìa sự kiện * (Tải poster riêng từ máy tính hoặc giữ ảnh sân khấu mặc định)
            </label>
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
              padding: 12,
              borderRadius: 10,
              border: failed('cover') ? '2px dashed #DC2626' : '1px dashed var(--border-default, #cbd5e1)',
              background: 'var(--bg-subtle, rgba(255,255,255,0.02))'
            }}>
              {content.coverImg ? (
                <div>
                  <div style={{ position: 'relative', width: '100%', maxHeight: 190, overflow: 'hidden', borderRadius: 8, border: '1px solid var(--border-default)', background: '#111' }}>
                    <img
                      src={content.coverImg}
                      alt="Ảnh bìa sự kiện"
                      style={{ width: '100%', maxHeight: 190, objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: '6px 14px', fontSize: '0.8rem', background: '#3B82F6', color: '#FFF', fontWeight: 600 }}
                      onClick={() => coverFileInputRef.current?.click()}
                    >
                      <Upload size={14} /> Tải ảnh poster khác từ máy
                    </button>
                    <button
                      type="button"
                      className="btn outline"
                      style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#EF4444', borderColor: '#FCA5A5' }}
                      onClick={() => set('coverImg', '')}
                    >
                      <Trash2 size={14} /> Xóa ảnh
                    </button>
                    <span style={{ fontSize: '0.76rem', color: '#059669', fontWeight: 600 }}>
                      ✓ Đã có ảnh bìa hợp lệ
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => coverFileInputRef.current?.click()}
                  style={{ padding: '18px 16px', textAlign: 'center', cursor: 'pointer', borderRadius: 8, border: '1px dashed #3B82F6' }}
                >
                  <Upload size={26} style={{ color: '#3B82F6', margin: '0 auto 6px' }} />
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                    Bấm để chọn tệp ảnh bìa từ máy tính (PNG, JPG, WEBP)
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Hoặc dán URL ảnh:</span>
                <input
                  className="form-control"
                  style={{ fontSize: '0.78rem', height: 32 }}
                  value={content.coverImg.startsWith('data:') ? '' : content.coverImg}
                  onChange={e => set('coverImg', e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>
          </div>
        </div>

        {/* ══ 2. THỜI GIAN MỞ BÁN & BẢNG GIÁ HẠNG VÉ (Ý QUAN TRỌNG CẦN NHÂN VIÊN DUYỆT) ══ */}
        <div style={section}>
          <h4 style={sectionTitle}>{num(2)} Lịch mở bán &amp; Bảng giá hạng vé</h4>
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
              style={{ padding: '4px 12px', fontSize: '0.78rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
              onClick={() => setTiers([
                ...tiers,
                {
                  tierName: `Hạng Vé ${tiers.length + 1}`,
                  price: 500000,
                  quantity: 100,
                  originalPrice: 500000,
                  originalQuantity: 100,
                  benefits: suggestTierBenefit(`Hạng Vé ${tiers.length + 1}`, tiers.length)
                }
              ])}
            >
              <Plus size={14} /> Thêm hạng vé
            </button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', color: 'var(--text-primary)' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-default)' }}>
                  <th style={{ padding: 8 }}>Tên hạng vé</th>
                  <th style={{ padding: 8 }}>Giá kế hoạch</th>
                  <th style={{ padding: 8 }}>Giá niêm yết (₫)</th>
                  <th style={{ padding: 8 }}>Giảm (%)</th>
                  <th style={{ padding: 8 }}>SL kế hoạch</th>
                  <th style={{ padding: 8 }}>SL đăng bán</th>
                  <th style={{ padding: 8 }}>Quyền lợi (AI gợi ý)</th>
                  <th style={{ padding: 8 }}>Xóa</th>
                </tr>
              </thead>
              <tbody>
                {tiers.map((t, idx) => {
                  const changed = Number(t.price) !== Number(t.originalPrice) || Number(t.quantity) !== Number(t.originalQuantity);
                  const upd = (patch) => setTiers(tiers.map((x, i) => {
                    if (i !== idx) return x;
                    const next = { ...x, ...patch };
                    const b = Math.max(0, Number(next.basePrice ?? next.price ?? 0));
                    const d = Math.min(90, Math.max(0, Number(next.discountPercent || 0)));
                    next.basePrice = b;
                    next.discountPercent = d;
                    next.price = Math.round((b * (100 - d)) / 100);
                    return next;
                  }));
                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)', background: changed ? 'rgba(245,158,11,0.08)' : 'transparent' }}>
                      <td style={{ padding: 8, fontWeight: 600 }}>
                        <input className="form-control" style={{ minWidth: 120, padding: '4px 8px', fontWeight: 600 }} value={t.tierName} onChange={e => upd({ tierName: e.target.value })} />
                      </td>
                      <td style={{ padding: 8, color: 'var(--text-secondary)' }}>{fmtMoney(t.originalPrice)}</td>
                      <td style={{ padding: 8 }}>
                        <input type="number" min={0} className="form-control" style={{ width: 130, padding: '4px 8px' }} value={t.basePrice ?? t.price} onChange={e => upd({ basePrice: Number(e.target.value) })} />
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 3, fontVariantNumeric: 'tabular-nums' }}>
                          Giá bán: <strong style={{ color: Number(t.discountPercent) > 0 ? 'var(--spotlight)' : 'inherit' }}>{fmtMoney(t.price)}</strong>
                        </div>
                        {Number(t.basePrice ?? t.price) > 0 && Number(t.basePrice ?? t.price) < 1000 && (
                          <button
                            type="button"
                            onClick={() => upd({ basePrice: Number(t.basePrice ?? t.price) * 1000 })}
                            style={{
                              marginTop: 3,
                              padding: '2px 6px',
                              borderRadius: 4,
                              border: '1px solid #D97706',
                              background: 'rgba(245, 158, 11, 0.14)',
                              color: '#B45309',
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Đặt thành {(Number(t.basePrice ?? t.price) * 1000).toLocaleString('vi-VN')} ₫?
                          </button>
                        )}
                      </td>
                      <td style={{ padding: 8 }}>
                        <input type="number" min={0} max={90} className="form-control" style={{ width: 68, padding: '4px 6px', textAlign: 'center' }} value={t.discountPercent || 0} onChange={e => upd({ discountPercent: Number(e.target.value) })} />
                      </td>
                      <td style={{ padding: 8, color: 'var(--text-secondary)' }}>{Number(t.originalQuantity || 0).toLocaleString('vi-VN')}</td>
                      <td style={{ padding: 8 }}><input type="number" min={0} className="form-control" style={{ width: 95, padding: '4px 8px' }} value={t.quantity} onChange={e => upd({ quantity: Number(e.target.value) })} /></td>
                      <td style={{ padding: 8 }}><input className="form-control" style={{ minWidth: 170, padding: '4px 8px' }} value={t.benefits || ''} onChange={e => upd({ benefits: e.target.value })} /></td>
                      <td style={{ padding: 8, textAlign: 'center' }}>
                        {tiers.length > 1 && (
                          <button type="button" className="btn outline" style={{ padding: '4px 8px', color: '#DC2626', borderColor: '#DC2626' }} onClick={() => setTiers(tiers.filter((_, i) => i !== idx))}>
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
          <div style={{ ...grid(2), marginTop: 14, marginBottom: 0 }}>
            <div>
              <label style={label}>Số vé tối đa mỗi đơn *</label>
              <input type="number" min={1} max={10} className="form-control" style={errStyle('maxPerOrder')} value={content.maxTicketsPerOrder} onChange={e => set('maxTicketsPerOrder', Number(e.target.value))} />
            </div>
            <div>
              <label style={label}>Thời gian giữ chỗ</label>
              <input className="form-control" value={`${seatHoldMinutes} phút (quy định hệ thống)`} disabled />
            </div>
          </div>
        </div>

        {/* ══ 3. KHỐI THU GỌN: NGHỆ SĨ, ĐIỂM NỔI BẬT, KỊCH BẢN & THƯ VIỆN ẢNH (AI ĐÃ TỰ ĐIỀN) ══ */}
        <div style={section}>
          <div
            onClick={() => compactMode && setOpenLineupSection(!openLineupSection)}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: compactMode ? 'pointer' : 'default',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: showLineupExpanded ? 14 : 0
            }}
          >
            <h4 style={{ ...sectionTitle, margin: 0 }}>
              {num(3)} Nghệ sĩ, Điểm nổi bật &amp; Kịch bản giờ diễn
              <span style={{
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: '0.72rem',
                background: lineupAndProgramOk ? 'rgba(5, 150, 105, 0.12)' : 'rgba(245, 158, 11, 0.15)',
                color: lineupAndProgramOk ? '#059669' : '#B45309',
                fontWeight: 600
              }}>
                {lineupAndProgramOk
                  ? `✓ AI đã điền đủ (${content.lineup.length} nghệ sĩ • ${content.highlights.length} điểm nhấn • ${content.program.length} mốc giờ)`
                  : 'Cần kiểm tra bổ sung'}
              </span>
            </h4>
            {compactMode && (
              <span style={{ fontSize: '0.78rem', color: '#0284C7', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {openLineupSection ? <>Thu gọn <ChevronUp size={15} /></> : <>Bấm xem / chỉnh sửa <ChevronDown size={15} /></>}
              </span>
            )}
          </div>

          {showLineupExpanded && (
            <div>
              <label style={label}>Điểm nổi bật * (tối thiểu 3)</label>
              {content.highlights.map((h, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input className="form-control" value={h} onChange={e => setListItem('highlights', i, e.target.value)} placeholder={`Điểm nổi bật ${i + 1}`} />
                  <button type="button" className="btn outline" style={{ padding: '4px 10px' }} onClick={() => removeListItem('highlights', i)}><Trash2 size={14} /></button>
                </div>
              ))}
              <button type="button" className="btn outline" style={{ padding: '6px 12px', fontSize: '0.8rem', marginBottom: 16 }} onClick={() => addListItem('highlights', '')}><Plus size={14} /> Thêm điểm nổi bật</button>

              <label style={label}>Nghệ sĩ / khách mời * (tối thiểu 1)</label>
              {content.lineup.map((l, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, marginBottom: 8 }}>
                  <input className="form-control" value={l.name} onChange={e => setListItem('lineup', i, { ...l, name: e.target.value })} placeholder="Tên nghệ sĩ" />
                  <input className="form-control" value={l.role} onChange={e => setListItem('lineup', i, { ...l, role: e.target.value })} placeholder="Vai trò (Headliner, Khách mời...)" />
                  <button type="button" className="btn outline" style={{ padding: '4px 10px' }} onClick={() => removeListItem('lineup', i)}><Trash2 size={14} /></button>
                </div>
              ))}
              <button type="button" className="btn outline" style={{ padding: '6px 12px', fontSize: '0.8rem', marginBottom: 16 }} onClick={() => addListItem('lineup', { name: '', role: '' })}><Plus size={14} /> Thêm nghệ sĩ</button>

              <label style={label}>Chương trình (Kịch bản công khai) * (tối thiểu 3 mốc)</label>
              {content.program.map((p, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '130px 1fr auto', gap: 8, marginBottom: 8 }}>
                  <input type="time" className="form-control" value={p.time} onChange={e => setListItem('program', i, { ...p, time: e.target.value })} />
                  <input className="form-control" value={p.title} onChange={e => setListItem('program', i, { ...p, title: e.target.value })} placeholder="Nội dung mốc chương trình" />
                  <button type="button" className="btn outline" style={{ padding: '4px 10px' }} onClick={() => removeListItem('program', i)}><Trash2 size={14} /></button>
                </div>
              ))}
              <button type="button" className="btn outline" style={{ padding: '6px 12px', fontSize: '0.8rem', marginBottom: 16 }} onClick={() => addListItem('program', { time: '', title: '' })}><Plus size={14} /> Thêm mốc giờ</button>

              <div style={grid(2)}>
                <div>
                  <label style={label}>Thẻ tìm kiếm (cách nhau dấu phẩy)</label>
                  <input className="form-control" value={content.tags} onChange={e => set('tags', e.target.value)} />
                </div>
                <div>
                  <label style={label}>Thư viện ảnh phụ trợ ({content.gallery.filter(g => g && g.trim()).length} ảnh)</label>
                  <input ref={galleryFileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleGalleryFilesSelect} />
                  <button type="button" className="btn outline" style={{ padding: '7px 12px', fontSize: '0.8rem' }} onClick={() => galleryFileInputRef.current?.click()}>
                    <Upload size={14} /> Tải thêm ảnh thư viện
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ══ 4. KHỐI THU GỌN: CHÍNH SÁCH, QUY ĐỊNH VÀO CỔNG & LIÊN HỆ BTC (AI ĐÃ TỰ ĐIỀN) ══ */}
        <div style={section}>
          <div
            onClick={() => compactMode && setOpenPolicySection(!openPolicySection)}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: compactMode ? 'pointer' : 'default',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: showPolicyExpanded ? 14 : 0
            }}
          >
            <h4 style={{ ...sectionTitle, margin: 0 }}>
              {num(4)} Chính sách vé, Quy định vào cửa &amp; Liên hệ BTC
              <span style={{
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: '0.72rem',
                background: policyAndContactOk ? 'rgba(5, 150, 105, 0.12)' : 'rgba(245, 158, 11, 0.15)',
                color: policyAndContactOk ? '#059669' : '#B45309',
                fontWeight: 600
              }}>
                {policyAndContactOk
                  ? `✓ AI đã điền chuẩn (${content.ageLimit || 'Độ tuổi'} • ${content.supportEmail})`
                  : 'Cần kiểm tra bổ sung'}
              </span>
            </h4>
            {compactMode && (
              <span style={{ fontSize: '0.78rem', color: '#0284C7', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {openPolicySection ? <>Thu gọn <ChevronUp size={15} /></> : <>Bấm xem / chỉnh sửa <ChevronDown size={15} /></>}
              </span>
            )}
          </div>

          {showPolicyExpanded && (
            <div>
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
                  <input className="form-control" value={content.dressCode} onChange={e => set('dressCode', e.target.value)} />
                </div>
              </div>
              <div style={grid(2)}>
                <div><label style={label}>Chính sách hoàn / hủy vé *</label><textarea className="form-control" rows={3} style={errStyle('refund')} value={content.refundPolicy} onChange={e => set('refundPolicy', e.target.value)} /></div>
                <div><label style={label}>Chính sách chuyển nhượng *</label><textarea className="form-control" rows={3} style={errStyle('transfer')} value={content.transferPolicy} onChange={e => set('transferPolicy', e.target.value)} /></div>
              </div>
              <div style={grid(2)}>
                <div><label style={label}>Quy định vào cửa *</label><textarea className="form-control" rows={3} style={errStyle('entry')} value={content.entryRules} onChange={e => set('entryRules', e.target.value)} /></div>
                <div><label style={label}>Vật dụng bị cấm *</label><textarea className="form-control" rows={3} style={errStyle('prohibited')} value={content.prohibitedItems} onChange={e => set('prohibitedItems', e.target.value)} /></div>
              </div>
              <div style={grid(2)}>
                <div><label style={label}>Thông tin gửi xe</label><textarea className="form-control" rows={2} value={content.parkingInfo} onChange={e => set('parkingInfo', e.target.value)} /></div>
                <div><label style={label}>Phương tiện di chuyển</label><textarea className="form-control" rows={2} value={content.transportInfo} onChange={e => set('transportInfo', e.target.value)} /></div>
              </div>
              <div style={grid(3)}>
                <div><label style={label}>Đơn vị tổ chức *</label><input className="form-control" style={errStyle('organizer')} value={content.organizerName} onChange={e => set('organizerName', e.target.value)} /></div>
                <div><label style={label}>Hotline *</label><input className="form-control" style={errStyle('hotline')} value={content.hotline} onChange={e => set('hotline', e.target.value)} /></div>
                <div><label style={label}>Email hỗ trợ *</label><input className="form-control" style={errStyle('email')} value={content.supportEmail} onChange={e => set('supportEmail', e.target.value)} /></div>
              </div>
              <div>
                <label style={label}>Nhà tài trợ / đối tác đồng hành</label>
                <input className="form-control" value={content.sponsors} onChange={e => set('sponsors', e.target.value)} />
              </div>
            </div>
          )}
        </div>

        {/* ══ 5. XÁC NHẬN & ĐĂNG BÀI ══ */}
        <div style={section}>
          <h4 style={sectionTitle}>{num(5)} Xác nhận &amp; Lên lịch mở bán</h4>
          {(tiers.some(t => Number(t.price) !== Number(t.originalPrice) || Number(t.quantity) !== Number(t.originalQuantity)) || (isEdit && soldQuantity > 0)) && (
            <div style={{ marginBottom: 12 }}>
              <label style={label}>
                Lý do điều chỉnh giá / số lượng vé so với kế hoạch gốc * (ghi vào nhật ký kiểm toán)
              </label>
              <textarea className="form-control" rows={2} style={errStyle('reason')} value={changeReason} onChange={e => setChangeReason(e.target.value)} placeholder="Nhập lý do điều chỉnh (tối thiểu 10 ký tự)..." />
            </div>
          )}
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: '0.86rem', color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer' }}>
            <input type="checkbox" checked={content.termsAccepted} onChange={e => set('termsAccepted', e.target.checked)} style={{ marginTop: 3 }} />
            Tôi đã rà soát các ý chính, giá vé và lịch mở bán do Trợ lý AI điền khớp với kế hoạch đã được Quản lý phê duyệt.
          </label>
        </div>
      </div>

      {/* BẢNG KIỂM TRA NHANH BÊN PHẢI */}
      <aside style={{ position: 'sticky', top: 12, ...section, marginBottom: 0 }}>
        <div style={{ fontWeight: 600, color: 'var(--text-headline)', marginBottom: 8 }}>Mức độ hoàn thiện bài đăng</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
          <span>Đạt {passed}/{required.length} mục bắt buộc</span>
          <strong style={{ color: allOk ? '#047857' : '#B45309' }}>{percent}%</strong>
        </div>
        <div style={{ height: 8, background: 'var(--border-subtle, #e2e8f0)', borderRadius: 4, overflow: 'hidden', marginBottom: 14 }}>
          <div style={{ width: `${percent}%`, height: '100%', background: allOk ? '#059669' : '#F59E0B', transition: 'width .3s' }} />
        </div>
        <div style={{ maxHeight: 390, overflowY: 'auto', paddingRight: 4 }}>
          {groups.map(g => (
            <div key={g} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>{g}</div>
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
            <AlertTriangle size={14} /> Vui lòng tích ô xác nhận hoặc kiểm tra ô viền đỏ.
          </div>
        )}
        <button type="submit" className="btn" disabled={saving} style={{ width: '100%', justifyContent: 'center', marginTop: 10, opacity: allOk ? 1 : 0.85 }}>
          <Save size={16} /> {saving ? 'Đang lưu...' : (isEdit ? 'Lưu chỉnh sửa & ghi nhật ký' : 'Đăng bài & lên lịch bán')}
        </button>
        <button type="button" className="btn outline" onClick={onCancel} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
          <X size={16} /> Hủy
        </button>
      </aside>
    </form>
  );
}
