import React, { useState, useMemo, useEffect } from 'react';
import { 
  Sparkles, Send, CheckCircle2, MapPin, DollarSign, Calendar, Users, 
  HelpCircle, ArrowRight, RefreshCw, Layers, CheckSquare, Building, AlertCircle,
  PieChart, Compass, Info, Zap, Lock, Unlock, Edit3, X, Sliders, Check, Clock,
  Ticket, AlertTriangle, ShieldAlert, ShieldCheck, Flame, Radio, Wrench, Music, Volume2,
  CreditCard, Wallet
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import { savePartnerRFPEvent, getPartnerStorageKey } from './partnerDataService';
import { 
  parseNaturalLanguageRequest, 
  EVENT_TYPE_CONFIGS, 
  TECHNICAL_PRICE_CATALOG,
  calculateTechnicalCosts,
  calculateTicketingEconomics,
  filterVenuesForDraft,
  normalizeMoneyVietnamese,
  normalizeDateVietnamese,
  normalizeDistrictVietnamese,
  VENUE_DATABASE
} from './nlpEventParser';
import { convertSolarToLunar } from '../../utils/lunarDateUtils';

export function getVietnamDateString(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(date); // YYYY-MM-DD
}

export function ProposalStatusStepper({ currentStatus = 'SUBMITTED' }) {
  const steps = [
    { key: 'SUBMITTED', label: '1. Đã Gửi Yêu Cầu', sub: 'Chờ Sales & Kỹ thuật tiếp nhận' },
    { key: 'UNDER_REVIEW', label: '2. Khảo Sát & Thẩm Định Lịch', sub: 'Đối soát xung đột & kỹ thuật' },
    { key: 'QUOTED', label: '3. Phê Duyệt 3 Phương Án', sub: '3 Phương án báo giá chính thức' },
    { key: 'ACCEPTED', label: '4. Ký Hợp Đồng & Đặt Cọc', sub: 'Xác nhận hợp đồng & phát hành vé' }
  ];

  const statusOrder = {
    'DRAFT': 0,
    'SUBMITTED': 1,
    'UNDER_REVIEW': 2,
    'QUOTED': 3,
    'ACCEPTED': 4,
    'REJECTED': 4,
    'CANCELLED': -1
  };

  const currentIndex = statusOrder[currentStatus] ?? 1;

  return (
    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', borderRadius: 14, padding: '18px 20px', margin: '20px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--spotlight)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Tiến Trình Xử Lý Hồ Sơ Nhạc Hội (State Machine)
        </span>
        <span className={`badge ${currentStatus === 'SUBMITTED' ? 'warning' : currentStatus === 'UNDER_REVIEW' ? 'info' : currentStatus === 'QUOTED' ? 'spotlight' : currentStatus === 'ACCEPTED' ? 'success' : 'outline'}`} style={{ fontWeight: 800 }}>
          Trạng thái: {currentStatus}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
        {steps.map((st, idx) => {
          const stepNum = idx + 1;
          const isDone = currentIndex > stepNum;
          const isCurrent = currentIndex === stepNum;
          const isFuture = currentIndex < stepNum;

          return (
            <div 
              key={st.key}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                padding: '10px 12px',
                borderRadius: 10,
                background: isCurrent 
                  ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.12), rgba(16, 185, 129, 0.08))' 
                  : isDone 
                  ? 'rgba(16, 185, 129, 0.08)' 
                  : 'rgba(255,255,255,0.015)',
                border: isCurrent 
                  ? '1px solid var(--spotlight)' 
                  : isDone 
                  ? '1px solid rgba(16, 185, 129, 0.4)' 
                  : '1px dashed rgba(255,255,255,0.1)',
                opacity: isFuture ? 0.38 : 1,
                filter: isFuture ? 'grayscale(0.6)' : 'none',
                transition: 'all 0.3s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 900,
                  background: isDone ? '#10B981' : isCurrent ? 'var(--spotlight)' : 'rgba(255,255,255,0.1)',
                  color: (isDone || isCurrent) ? '#000' : '#888',
                  flexShrink: 0
                }}>
                  {isDone ? '✓' : stepNum}
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: isCurrent ? 'var(--spotlight)' : isDone ? '#10B981' : '#888' }}>
                  {st.label}
                </span>
              </div>
              <div style={{ fontSize: '0.72rem', color: isFuture ? '#666' : 'var(--text-secondary)', paddingLeft: 30 }}>
                {isCurrent ? '⚡ Đang xử lý' : isDone ? '✓ Đã hoàn tất' : `⏳ ${st.sub}`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function PartnerAIRequestWizard({ currentUser, onNavigate }) {
  const [naturalInput, setNaturalInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showSalesConfigModal, setShowSalesConfigModal] = useState(false);

  // Mảng khóa các trường người dùng đã sửa tay (không bị phân tích AI ghi đè)
  const [lockedFields, setLockedFields] = useState({});

  // Kết quả đọc hiểu NLP thành bản nháp
  const [parsedDraft, setParsedDraft] = useState(null);

  // Danh sách sự kiện thật từ backend để đối soát xung đột
  const [serverEvents, setServerEvents] = useState([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);

  const todayVN = getVietnamDateString();

  // 1. BIỂU MẪU CHI TIẾT (LÊN ĐẦU TIÊN) - Tự động tải từ bản nháp localStorage (chống mất dữ liệu khi chuyển tab)
  const [formData, setFormData] = useState(() => {
    const defaultData = {
      title: 'SpaceSpeakers Live Concert 2026 - TP.HCM',
      eventType: 'CONCERT', // MUSIC_FESTIVAL | CONCERT | LIVESHOW | FAN_MEETING | TICKETING_OTHER
      guestCount: 3000,     // Tổng số vé dự kiến phát hành
      desiredCapacity: 3500, // Sức chứa mong muốn của địa điểm
      timeSlot: 'Tối biểu diễn (19:30 - 22:30)',
      expectedDate: '2026-11-28',
      budget: 350000000,    // Ngân sách dự kiến chuẩn bị
      location: 'Quận 7',
      specificVenue: 'Trung Tâm Hội Chợ & Triển Lãm Sài Gòn (SECC Phú Mỹ Hưng)',
      
      // 3 Hạng vé dự kiến
      ticketTiers: [
        { id: 'tier-vvip', name: 'VVIP (Sát sân khấu + Fandom Kit)', quantity: 300, price: 1800000 },
        { id: 'tier-vip', name: 'VIP (Khu vực trung tâm)', quantity: 700, price: 1200000 },
        { id: 'tier-ga', name: 'GA / Standard (Khán đài & Tự do)', quantity: 2000, price: 600000 }
      ],

      // Hình thức bán vé
      ticketingModel: 'LUMINA_100', // LUMINA_100 | PARTNER_100 | HYBRID
      hybridLuminaPercent: 60,

      // Tài khoản ngân hàng nhận tiền bán vé / quyết toán doanh thu
      partnerBankName: 'MBBank',
      partnerAccountNumber: '0974174376',
      partnerAccountHolder: 'HO NHUT HAO',
      partnerBankBranch: 'Chi nhánh TP.HCM',

      // Nhu cầu kỹ thuật (Mặc định chọn các hạng mục chủ đạo của concert)
      selectedTechKeys: ['stage', 'sound', 'lighting', 'led', 'power', 'security', 'teardown'],

      // Thông tin người đại diện (TÁCH BIỆT với Tên công ty)
      contactPersonName: currentUser?.fullname && currentUser.fullname !== 'SpaceSpeakers Entertainment' 
        ? currentUser.fullname 
        : 'Nguyễn Hoàng',
      companyName: currentUser?.companyName || 'Công Ty Cổ Phần Giải Trí SpaceSpeakers',
      contactPhone: currentUser?.phone || '0988888888',
      contactEmail: currentUser?.email || 'partner@spacespeakers.vn',

      specialRequirements: 'Cần bố trí lối đi riêng và phòng chờ VIP cho dàn nghệ sĩ SpaceSpeakers. Màn hình LED P2.5 siêu nét trình chiếu Visual 3D.',
      specificCustomFields: {}
    };

    try {
      const userKey = getPartnerStorageKey(currentUser);
      const savedDraft = localStorage.getItem(`partner_rfp_draft_${userKey}`);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          return { ...defaultData, ...parsed };
        }
      }
    } catch (e) {
      console.warn('Lỗi đọc bản nháp RFP:', e);
    }
    return defaultData;
  });

  // Tự động lưu bản nháp mỗi khi người dùng thay đổi dữ liệu (Chống mất khi chuyển tab / F5)
  useEffect(() => {
    try {
      const userKey = getPartnerStorageKey(currentUser);
      localStorage.setItem(`partner_rfp_draft_${userKey}`, JSON.stringify(formData));
    } catch (e) {
      console.warn('Lỗi lưu bản nháp RFP:', e);
    }
  }, [formData, currentUser]);

  // Hàm đặt lại biểu mẫu về mặc định nếu người dùng muốn làm mới
  const handleResetFormDraft = () => {
    if (window.confirm('Bạn có chắc muốn xóa bản nháp và đặt lại biểu mẫu về mặc định ban đầu không?')) {
      const userKey = getPartnerStorageKey(currentUser);
      localStorage.removeItem(`partner_rfp_draft_${userKey}`);
      window.location.reload();
    }
  };

  // Tải danh sách sự kiện thật từ backend để đối soát xung đột lịch
  useEffect(() => {
    const fetchRealEvents = async () => {
      setIsLoadingEvents(true);
      try {
        const res = await fetchGraphQL(`query {
          getAllEvents {
            id
            title
            date
            location
            status
          }
        }`);
        if (res?.getAllEvents) {
          // Khử trùng lặp (deduplicate) theo id hoặc title+date+location
          const seen = new Set();
          const cleanEvents = [];
          res.getAllEvents.forEach(ev => {
            const key = `${(ev.title || '').trim().toLowerCase()}_${(ev.date || '').slice(0, 10)}_${(ev.location || '').trim().toLowerCase()}`;
            if (!seen.has(key)) {
              seen.add(key);
              cleanEvents.push(ev);
            }
          });
          setServerEvents(cleanEvents);
        }
      } catch (err) {
        console.warn('Lỗi lấy sự kiện thật từ backend:', err);
      } finally {
        setIsLoadingEvents(false);
      }
    };
    fetchRealEvents();
  }, []);

  // Cấu hình loại sự kiện hiện tại
  const currentConfig = EVENT_TYPE_CONFIGS[formData.eventType] || EVENT_TYPE_CONFIGS.CONCERT;

  // Tính chi phí kỹ thuật từ bảng giá thật Lumina EMS theo sức chứa
  const technicalCosts = useMemo(() => {
    return calculateTechnicalCosts(formData.desiredCapacity || formData.guestCount, formData.selectedTechKeys);
  }, [formData.desiredCapacity, formData.guestCount, formData.selectedTechKeys]);

  // Tìm địa điểm đang chọn để lấy đơn giá thuê mặt bằng ước tính
  const selectedVenueObj = useMemo(() => {
    const locLower = (formData.location || '').toLowerCase().trim();
    const venueLower = (formData.specificVenue || '').toLowerCase().trim();

    const matched = VENUE_DATABASE.find(v => {
      const vNameLower = v.name.toLowerCase();
      const vDistLower = v.district.toLowerCase();
      if (venueLower && vNameLower.includes(venueLower)) return true;
      if (venueLower && venueLower.includes(vNameLower)) return true;
      if (!venueLower && locLower && vDistLower.includes(locLower)) return true;
      return false;
    });

    if (matched) return matched;

    // Nếu là địa điểm mới chưa có trong danh mục CSDL
    const customName = formData.specificVenue || `Địa điểm tại ${formData.location || 'khu vực yêu cầu'}`;
    const estimatedDailyRate = Math.max(40000000, Math.round((formData.guestCount || 1000) * 35000));
    return {
      id: 'v_custom_unlisted',
      name: customName,
      address: `${formData.specificVenue ? formData.specificVenue + ', ' : ''}${formData.location || 'TP.HCM'}`,
      district: formData.location || 'Khu vực mới',
      capacityMin: Math.round((formData.guestCount || 1000) * 0.8),
      capacityMax: formData.desiredCapacity || Math.round((formData.guestCount || 1000) * 1.5),
      types: ['MUSIC_FESTIVAL', 'CONCERT', 'LIVESHOW', 'TICKETING_OTHER'],
      dailyRate: estimatedDailyRate,
      pricePerGuest: 35000,
      isCustomUnlisted: true,
      logistics: { powerKW: 'Cần khảo sát thực địa', ceilingHeight: 'Cần đo đạc', loadingDocks: 2, parkingSpots: 100 },
      includedServices: 'Địa điểm mới đề xuất: Chuyên viên Lumina sẽ khảo sát thực địa, kiểm tra mặt bằng và trạm điện trong 24h.',
      notes: 'Địa điểm do đối tác đề xuất ngoài danh mục định sẵn. Đội ngũ kỹ thuật sẽ thẩm định an toàn PCCC & tải trọng.'
    };
  }, [formData.specificVenue, formData.location, formData.guestCount, formData.desiredCapacity]);

  // Tính toán kinh tế học bán vé: Doanh thu dự kiến, Hoa hồng Lumina, Phí phát hành QR, Điểm hòa vốn
  const ticketingEconomics = useMemo(() => {
    return calculateTicketingEconomics({
      ticketTiers: formData.ticketTiers,
      desiredCapacity: formData.desiredCapacity,
      ticketingModel: formData.ticketingModel,
      hybridLuminaPercent: formData.hybridLuminaPercent,
      technicalCost: technicalCosts.total,
      venueCost: selectedVenueObj?.dailyRate || 80000000,
      miscBudget: 20000000
    });
  }, [formData.ticketTiers, formData.desiredCapacity, formData.ticketingModel, formData.hybridLuminaPercent, technicalCosts.total, selectedVenueObj]);

  // Kiểm tra xung đột lịch 3 MỨC DÙNG SỐ THẬT (Khử trùng lặp 100%)
  const conflictAnalysis = useMemo(() => {
    const targetDate = (formData.expectedDate || '').slice(0, 10);
    const targetLoc = (formData.specificVenue || formData.location || '').toLowerCase().trim();
    const targetDistrict = (formData.location || '').toLowerCase().trim();

    if (!targetDate) {
      return {
        level1_critical: [],
        level2_warning: [],
        level3_notice: [],
        hasCritical: false,
        hasWarning: false,
        hasNotice: false,
        totalEventsChecked: serverEvents.length
      };
    }

    const targetDateObj = new Date(targetDate);

    const level1_critical = []; // Cùng địa điểm, cùng ngày -> CHẶN
    const level2_warning = [];  // Cùng ngày, khác địa điểm -> CẢNH BÁO
    const level3_notice = [];   // Cùng địa điểm, ngày liền kề (cách 1 ngày) -> LƯU Ý

    // Tập hợp lọc không trùng lặp
    const seenEventKeys = new Set();

    serverEvents.forEach(ev => {
      if (!ev.date) return;
      const evDate = (ev.date || '').slice(0, 10);
      const evLoc = (ev.location || '').toLowerCase().trim();
      const evKey = `${ev.id}_${ev.title}_${evDate}_${evLoc}`;

      if (seenEventKeys.has(evKey)) return;
      seenEventKeys.add(evKey);

      const isSameDate = evDate === targetDate;
      const isExactVenueMatch = targetLoc && evLoc && (evLoc.includes(targetLoc) || targetLoc.includes(evLoc));
      const isDistrictMatch = targetDistrict && evLoc && evLoc.includes(targetDistrict);
      const isLocMatch = isExactVenueMatch || isDistrictMatch;

      const evDateObj = new Date(evDate);
      const diffDays = Math.round(Math.abs(targetDateObj - evDateObj) / (1000 * 60 * 60 * 24));

      // Mức 1: Cùng địa điểm, cùng ngày -> CHẶN
      if (isSameDate && isLocMatch) {
        level1_critical.push({
          id: `crit-${ev.id}`,
          title: ev.title,
          date: evDate,
          location: ev.location,
          status: ev.status,
          message: `Địa điểm "${ev.location}" đã có sự kiện "${ev.title}" đăng ký vào đúng ngày ${evDate}. Hệ thống CHẶN không cho trùng lịch!`
        });
      }
      // Mức 2: Cùng ngày, khác địa điểm -> CẢNH BÁO
      else if (isSameDate && !isLocMatch) {
        level2_warning.push({
          id: `warn-${ev.id}`,
          title: ev.title,
          date: evDate,
          location: ev.location,
          status: ev.status,
          message: `Cùng ngày ${evDate} có sự kiện "${ev.title}" tại "${ev.location}". Cần lưu ý tranh chấp giàn âm thanh Line Array, ánh sáng và lượng khán giả.`
        });
      }
      // Mức 3: Cùng địa điểm, ngày liền kề (trước hoặc sau 1 ngày) -> LƯU Ý
      else if (isLocMatch && diffDays === 1) {
        level3_notice.push({
          id: `notic-${ev.id}`,
          title: ev.title,
          date: evDate,
          location: ev.location,
          status: ev.status,
          diffDays,
          message: `Sự kiện "${ev.title}" diễn ra tại "${ev.location}" vào ngày ${evDate} (liền kề cách 1 ngày). Lưu ý thời gian dàn dựng Stage Setup và tháo dỡ Tear-down giàn truss.`
        });
      }
    });

    return {
      level1_critical,
      level2_warning,
      level3_notice,
      hasCritical: level1_critical.length > 0,
      hasWarning: level2_warning.length > 0,
      hasNotice: level3_notice.length > 0,
      totalEventsChecked: serverEvents.length
    };
  }, [formData.expectedDate, formData.specificVenue, formData.location, serverEvents]);

  // Âm lịch
  const lunarDetails = useMemo(() => {
    if (!formData.expectedDate) return null;
    const parts = formData.expectedDate.split('-');
    if (parts.length !== 3) return null;
    return convertSolarToLunar(parseInt(parts[2], 10), parseInt(parts[1], 10), parseInt(parts[0], 10));
  }, [formData.expectedDate]);

  // Gợi ý địa điểm theo tiêu chuẩn Nhạc Hội
  const venueRecommendations = useMemo(() => {
    const draftMock = {
      locationDistrict: { value: formData.location },
      guestCount: { value: formData.desiredCapacity || formData.guestCount },
      budget: { value: formData.budget },
      eventType: { code: formData.eventType }
    };
    return filterVenuesForDraft(draftMock, currentConfig);
  }, [formData.location, formData.desiredCapacity, formData.guestCount, formData.budget, formData.eventType, currentConfig]);

  // Hàm kích hoạt phân tích bằng AI (Đọc từ ô ghi chú bổ sung, cập nhật bảng đọc hiểu)
  const handleAnalyzePrompt = (customPrompt) => {
    const textToAnalyze = customPrompt || naturalInput;
    if (!textToAnalyze.trim()) return;

    setIsAnalyzing(true);
    setTimeout(() => {
      const draft = parseNaturalLanguageRequest(textToAnalyze, lockedFields);
      setParsedDraft(draft);

      setFormData(prev => {
        const typeCode = draft.fields.eventType?.code || prev.eventType;
        const guests = draft.fields.guestCount?.value ?? prev.guestCount;
        const budget = draft.fields.budget?.value ?? prev.budget;
        const date = draft.fields.expectedDate?.value ?? prev.expectedDate;
        const loc = draft.fields.locationDistrict?.value ?? prev.location;
        const techKeys = draft.fields.technicalRequirements?.keys || prev.selectedTechKeys;
        const ticketingModel = draft.fields.ticketingModel?.value || prev.ticketingModel;

        return {
          ...prev,
          title: draft.autoTitle || prev.title,
          eventType: typeCode,
          guestCount: guests,
          desiredCapacity: Math.max(guests, prev.desiredCapacity),
          budget,
          expectedDate: date,
          location: loc,
          specificVenue: draft.fields.venueSpecific?.value || prev.specificVenue,
          ticketingModel,
          selectedTechKeys: techKeys
        };
      });

      setIsAnalyzing(false);
    }, 350);
  };

  // Khóa / Mở khóa trường
  const handleToggleLockField = (fieldName, fieldData) => {
    setLockedFields(prev => {
      const updated = { ...prev };
      if (updated[fieldName]) {
        delete updated[fieldName];
      } else {
        updated[fieldName] = fieldData;
      }
      return updated;
    });
  };

  // Nút trả lời nhanh
  const handleQuickAnswer = (field, optionText) => {
    if (field === 'locationDistrict') {
      const cleanLoc = optionText.split('(')[0].trim();
      setFormData(prev => ({ ...prev, location: cleanLoc }));
      setLockedFields(prev => ({ ...prev, locationDistrict: { value: cleanLoc, status: 'understood', confidence: 1.0, source_text: optionText } }));
    } else if (field === 'guestCount') {
      const match = optionText.match(/\d+/);
      const val = match ? parseInt(match[0], 10) * (optionText.includes('k') ? 1000 : 1) : 2000;
      setFormData(prev => ({ ...prev, guestCount: val, desiredCapacity: Math.round(val * 1.15) }));
      setLockedFields(prev => ({ ...prev, guestCount: { value: val, status: 'understood', confidence: 1.0, source_text: optionText } }));
    } else if (field === 'expectedDate') {
      const minDate = new Date(Date.now() + 45 * 24 * 3600 * 1000).toISOString().split('T')[0];
      setFormData(prev => ({ ...prev, expectedDate: minDate }));
      setLockedFields(prev => ({ ...prev, expectedDate: { value: minDate, status: 'understood', confidence: 1.0, source_text: optionText } }));
    }
  };

  // Toggle hạng mục kỹ thuật
  const handleToggleTech = (key) => {
    setFormData(prev => {
      const current = [...prev.selectedTechKeys];
      const idx = current.indexOf(key);
      if (idx >= 0) {
        current.splice(idx, 1);
      } else {
        current.push(key);
      }
      return { ...prev, selectedTechKeys: current };
    });
  };

  // Cập nhật hạng vé
  const handleUpdateTicketTier = (index, field, value) => {
    setFormData(prev => {
      const updated = [...prev.ticketTiers];
      updated[index] = { ...updated[index], [field]: Number(value) || 0 };
      const totalTickets = updated.reduce((sum, t) => sum + (t.quantity || 0), 0);
      return {
        ...prev,
        ticketTiers: updated,
        guestCount: totalTickets
      };
    });
  };

  // Gửi RFP lên hệ thống
  const handleSubmitRFP = async () => {
    if (conflictAnalysis.hasCritical) {
      alert(`❌ KHÔNG THỂ GỬI: Phát hiện xung đột lịch nghiêm trọng (CÙNG ĐỊA ĐIỂM & CÙNG NGÀY). Vui lòng chọn địa điểm hoặc ngày khác!`);
      return;
    }

    if (!formData.expectedDate) {
      alert('⚠️ Vui lòng chọn Ngày tổ chức đêm nhạc!');
      return;
    }

    if (formData.expectedDate < todayVN) {
      alert(`❌ LỖI NGÀY QUÁ KHỨ: Ngày bạn chọn (${formData.expectedDate}) đã ở trong quá khứ! Hôm nay là ${todayVN}. Vui lòng chọn ngày hợp lệ.`);
      return;
    }

    if (ticketingEconomics.capacityExceeded) {
      alert(`⚠️ CẢNH BÁO GIAN LẬN / QUÁ TẢI: Tổng số vé phát hành (${ticketingEconomics.totalTickets.toLocaleString('vi-VN')} vé) vượt quá sức chứa mong muốn của địa điểm (${ticketingEconomics.totalCapacity.toLocaleString('vi-VN')} chỗ)! Vui lòng điều chỉnh.`);
      return;
    }

    const contactName = (formData.contactPersonName || 'Nguyễn Hoàng').trim();
    const contactPhone = (formData.contactPhone || '0988888888').trim();

    const submissionData = {
      ...formData,
      status: 'SUBMITTED',
      technicalCosts,
      ticketingEconomics,
      contactPersonName: contactName,
      companyName: formData.companyName
    };

    try {
      const memberId = currentUser?.id || currentUser?._id || 'guest_partner_user';
      // Chuẩn hóa danh sách parsedFields và technicalNeeds theo Mục 5.1 & Bước 3
      const techNeedsList = [];
      if (formData.needStage) techNeedsList.push('STAGE');
      if (formData.needSound) techNeedsList.push('SOUND');
      if (formData.needLighting) techNeedsList.push('LIGHTING');
      if (formData.needLed) techNeedsList.push('LED_SCREEN');
      if (formData.needPower) techNeedsList.push('GENERATOR');
      if (formData.needSecurity) techNeedsList.push('SECURITY');

      const parsedList = [
        { field: 'type', label: 'Loại hình sự kiện', value: formData.eventType, status: 'UNDERSTOOD', locked: !!lockedFields.eventType },
        { field: 'expectedAudience', label: 'Số khán giả dự kiến', value: String(formData.guestCount), status: 'UNDERSTOOD', locked: !!lockedFields.guestCount },
        { field: 'budget', label: 'Ngân sách dự kiến', value: String(formData.budget), status: 'UNDERSTOOD', locked: !!lockedFields.budget },
        { field: 'date', label: 'Ngày tổ chức', value: formData.expectedDate, status: 'UNDERSTOOD', locked: !!lockedFields.expectedDate },
        { field: 'area', label: 'Khu vực ưu tiên', value: formData.location, status: 'UNDERSTOOD', locked: !!lockedFields.location },
        { field: 'venueHint', label: 'Địa điểm cụ thể', value: formData.specificVenue || '', status: 'UNDERSTOOD', locked: !!lockedFields.venue },
        { field: 'desiredTicketModel', label: 'Mô hình bán vé', value: formData.ticketingModel === 'MODEL_A' ? 'A' : formData.ticketingModel === 'MODEL_B' ? 'B' : 'NONE', status: 'UNDERSTOOD', locked: !!lockedFields.ticketingModel },
        { field: 'partnerBankAccount', label: 'Tài khoản ngân hàng đối tác', value: `${formData.partnerBankName} - ${formData.partnerAccountNumber} (${formData.partnerAccountHolder})`, status: 'UNDERSTOOD', locked: true }
      ];

      // Gửi EventRequest chính thức vào backend (Mục 5.1 & Bước 3)
      try {
        await fetchGraphQL(`mutation CreateEventRequest($input: CreateEventRequestInput!) {
          createEventRequest(input: $input) {
            id
            type
            expectedAudience
            budget
            date
            status
          }
        }`, {
          input: {
            type: formData.eventType || 'MUSIC_FESTIVAL',
            expectedAudience: Number(formData.guestCount) || 0,
            budget: Number(formData.budget) || 0,
            date: formData.expectedDate,
            area: formData.location || 'TP.HCM',
            venueHint: formData.specificVenue || '',
            desiredTicketModel: formData.ticketingModel === 'MODEL_A' ? 'A' : formData.ticketingModel === 'MODEL_B' ? 'B' : 'NONE',
            technicalNeeds: techNeedsList,
            contact: {
              representativeName: contactName,
              phone: contactPhone,
              companyName: formData.companyName || '',
              email: formData.contactEmail || '',
              taxId: formData.taxCode || ''
            },
            parsedFields: parsedList,
            freeText: naturalInput || ''
          }
        });
      } catch (errReq) {
        console.warn('Lưu EventRequest GraphQL:', errReq.message);
      }

      await fetchGraphQL(`mutation M(
        $memberId: ID!, 
        $title: String!, 
        $description: String!, 
        $eventType: String, 
        $expectedDate: String!, 
        $expectedLocation: String!, 
        $budget: Float,
        $guestCount: Int,
        $contactName: String,
        $contactPhone: String,
        $contactEmail: String
      ) {
        createEventProposal(
          memberId: $memberId,
          title: $title,
          description: $description,
          eventType: $eventType,
          expectedDate: $expectedDate,
          expectedLocation: $expectedLocation,
          budget: $budget,
          guestCount: $guestCount,
          contactName: $contactName,
          contactPhone: $contactPhone,
          contactEmail: $contactEmail
        ) { 
          id 
          title 
          status 
        }
      }`, {
        memberId,
        title: formData.title,
        description: `Hồ sơ RFP Nhạc Hội (${currentConfig.name}): ${formData.guestCount} vé. Sức chứa: ${formData.desiredCapacity}. Kênh bán: ${formData.ticketingModel}. Chi phí kỹ thuật: ${technicalCosts.total.toLocaleString('vi-VN')}đ. Địa điểm: ${formData.specificVenue || formData.location}`,
        eventType: 'PUBLIC',
        expectedDate: formData.expectedDate,
        expectedLocation: formData.location || 'Quận 7',
        budget: Number(formData.budget),
        guestCount: Number(formData.guestCount),
        contactName,
        contactPhone,
        contactEmail: formData.contactEmail
      });

      // Tạo sẵn 3 phương án báo giá chuẩn nhạc hội dựa trên số liệu kỹ thuật & địa điểm thật
      const userKey = getPartnerStorageKey(currentUser);
      const venueDailyRate = selectedVenueObj?.dailyRate || 100000000;
      const techTotal = technicalCosts.total;
      const platformFee = ticketingEconomics.platformFee;

      const basicTotal = Math.round((techTotal * 0.75) + venueDailyRate + platformFee);
      const standardTotal = Math.round(techTotal + venueDailyRate + platformFee + 25000000); // 25M bảo trợ an ninh & y tế
      const premiumTotal = Math.round((techTotal * 1.35) + venueDailyRate + platformFee + 55000000); // visual 3D & hiệu ứng pháo sáng đặc biệt

      const quotationData = {
        partnerBudget: Number(formData.budget),
        eventTitle: formData.title,
        expectedLocation: formData.location,
        specificVenue: formData.specificVenue,
        expectedDate: formData.expectedDate,
        contactName,
        companyName: formData.companyName,
        ticketingEconomics,
        plans: {
          BASIC: {
            name: 'Phương Án 1: Cơ Bản (Tiết Kiệm)',
            tag: 'Tối ưu chi phí kỹ thuật',
            color: '#10B981',
            total: basicTotal,
            diff: basicTotal - (Number(formData.budget) || 350000000),
            summary: `Cấu hình âm thanh Line Array tiêu chuẩn, màn LED P3 phẳng 24m², sân khấu 10x8m. Phù hợp đêm nhạc acoustic, liveshow vừa phải.`,
            items: [
              { category: 'Mặt Bằng & Địa Điểm', name: `Thuê mặt bằng trọn gói 1 ngày: ${selectedVenueObj.name}`, unitPrice: venueDailyRate, qty: 1, total: venueDailyRate },
              { category: 'Kỹ Thuật Sân Khấu & Âm Thanh', name: 'Gói Line Array 12 tops + 6 subs + Sân khấu 10x8m khung truss', unitPrice: Math.round(techTotal * 0.45), qty: 1, total: Math.round(techTotal * 0.45) },
              { category: 'Ánh Sáng & Màn Hình LED', name: 'Màn hình LED P3 (24m²) + 24 Đèn Moving Beam + DMX', unitPrice: Math.round(techTotal * 0.30), qty: 1, total: Math.round(techTotal * 0.30) },
              { category: 'Vận Hành & Phát Hành Vé', name: formData.ticketingModel === 'LUMINA_100' ? `Hoa hồng bán vé Lumina (6% doanh thu vé)` : `Phí phát hành vé điện tử QR độc quyền (${formData.guestCount} vé)`, unitPrice: platformFee, qty: 1, total: platformFee }
            ]
          },
          STANDARD: {
            name: 'Phương Án 2: Tiêu Chuẩn (Khuyên Dùng Cho Concert)',
            tag: 'Chuẩn biểu diễn chuyên nghiệp',
            color: 'var(--spotlight)',
            total: standardTotal,
            diff: standardTotal - (Number(formData.budget) || 350000000),
            summary: `Line Array biểu diễn chuyên dụng, Màn LED P2.5 siêu nét 32m², Laser full color, Hàng rào Mojo Barricade và đội bảo an 30 người.`,
            items: [
              { category: 'Mặt Bằng & Địa Điểm', name: `Thuê mặt bằng chính thức: ${selectedVenueObj.name}`, unitPrice: venueDailyRate, qty: 1, total: venueDailyRate },
              { category: 'Kỹ Thuật Âm Thanh Line Array', name: 'Line Array JBL VTX 16 tops + 8 subs kép + Monitor in-ear FOH', unitPrice: Math.round(techTotal * 0.35), qty: 1, total: Math.round(techTotal * 0.35) },
              { category: 'Ánh Sáng & Laser Show', name: '32 Đèn Moving Beam 450W + 2 Laser 10W + 4 Cột pháo lạnh', unitPrice: Math.round(techTotal * 0.20), qty: 1, total: Math.round(techTotal * 0.20) },
              { category: 'Màn Hình LED & Visual', name: 'Màn LED P2.5 siêu nét 32m² + Thiết kế visual motion 3D theo bài hát', unitPrice: Math.round(techTotal * 0.25), qty: 1, total: Math.round(techTotal * 0.25) },
              { category: 'An Ninh & Hàng Rào Mojo', name: 'Hàng rào Mojo Barricade chống tràn + 25 Vệ sĩ cơ động kiểm soát', unitPrice: 25000000, qty: 1, total: 25000000 },
              { category: 'Vận Hành & Phát Hành Vé', name: formData.ticketingModel === 'LUMINA_100' ? `Hoa hồng bán vé nền tảng Lumina (6%)` : `Phí phát hành mã QR soát vé (${formData.guestCount} mã)`, unitPrice: platformFee, qty: 1, total: platformFee }
            ]
          },
          PREMIUM: {
            name: 'Phương Án 3: Đại Nhạc Hội Mega Concert',
            tag: 'Đẳng cấp Tour quốc tế đỉnh cao',
            color: '#A855F7',
            total: premiumTotal,
            diff: premiumTotal - (Number(formData.budget) || 350000000),
            summary: `Full Concert Rig 24 tops + tháp Delay Tower, Màn LED cong P2.5 84m² visual 3D mapping, 4 Laser 30W, 2 máy phát 500kVA hòa đồng bộ.`,
            items: [
              { category: 'Mặt Bằng & Địa Điểm', name: `Thuê trọn gói sân bãi & sảnh nghệ sĩ: ${selectedVenueObj.name}`, unitPrice: venueDailyRate, qty: 1, total: venueDailyRate },
              { category: 'Kỹ Thuật Sân Khấu & Âm Thanh', name: 'Sân khấu 3D 18x12m + Full Line Array 24 tops + Tháp Delay Tower', unitPrice: Math.round(techTotal * 0.50), qty: 1, total: Math.round(techTotal * 0.50) },
              { category: 'Ánh Sáng, Laser & Hiệu Ứng', name: '64 Moving Beam + 4 Laser 30W + Khói lạnh CO2 + Pháo sáng Sparkular', unitPrice: Math.round(techTotal * 0.35), qty: 1, total: Math.round(techTotal * 0.35) },
              { category: 'Màn LED Cong & 3D Mapping', name: 'Màn LED P2.5 cong 84m² + 3D Visual Mapping + Ekip Livestream 4K', unitPrice: Math.round(techTotal * 0.30), qty: 1, total: Math.round(techTotal * 0.30) },
              { category: 'Điện & An Ninh Toàn Diện', name: '2 Máy phát 500kVA hòa đồng bộ + 60 Vệ sĩ cơ động + Cổng từ an ninh', unitPrice: 55000000, qty: 1, total: 55000000 },
              { category: 'Vận Hành & Phát Hành Vé', name: formData.ticketingModel === 'LUMINA_100' ? `Hoa hồng bán vé Lumina (6%)` : `Phí phát hành vé QR độc quyền (${formData.guestCount} vé)`, unitPrice: platformFee, qty: 1, total: platformFee }
            ]
          }
        }
      };

      localStorage.setItem(`partner_quotes_${userKey}`, JSON.stringify(quotationData));
      localStorage.setItem('partner_quotes_default', JSON.stringify(quotationData));

      savePartnerRFPEvent(currentUser, submissionData);
      setIsSubmitted(true);
    } catch (e) {
      console.error('Lỗi khi gửi RFP:', e);
      alert(`⚠️ Không thể gửi yêu cầu: ${e.message}`);
    }
  };

  // Màn hình hoàn tất gửi yêu cầu
  if (isSubmitted) {
    return (
      <div className="curtain-reveal" style={{ maxWidth: 880, margin: '0 auto', padding: '30px 20px' }}>
        <div className="panel" style={{ padding: '36px 32px', textAlign: 'center', background: 'radial-gradient(ellipse at 50% 0%, rgba(16, 185, 129, 0.15) 0%, rgba(11, 15, 25, 0.98) 75%)', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'rgba(16,185,129,0.15)', border: '2px solid #10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <CheckCircle2 size={40} color="#10B981" />
          </div>
          <h2 style={{ fontSize: '1.7rem', fontWeight: 900, color: '#fff', marginBottom: 8 }}>
            Hồ Sơ Yêu Cầu Nhạc Hội Đã Được Tiếp Nhận!
          </h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.92rem', maxWidth: 640, margin: '0 auto 16px' }}>
            Hồ sơ của bạn đã được chuyển đến Đội ngũ Giám Đốc Kỹ Thuật & Bộ Phận Kinh Doanh Lumina.
            Hệ thống đã tính toán sẵn <strong>3 Phương Án Báo Giá Kỹ Thuật & Đối Soát Doanh Thu</strong> để bạn xem xét ngay!
          </p>

          <ProposalStatusStepper currentStatus="SUBMITTED" />

          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: 18, textAlign: 'left', margin: '18px 0', border: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, fontSize: '0.85rem' }}>
            <div>🎵 Sự kiện: <strong style={{ color: '#fff' }}>{formData.title}</strong></div>
            <div>📅 Ngày diễn: <strong style={{ color: 'var(--spotlight)' }}>{formData.expectedDate} {lunarDetails ? `(${lunarDetails.formattedLunar})` : ''}</strong></div>
            <div>🎟️ Quy mô vé: <strong style={{ color: '#fff' }}>{formData.guestCount.toLocaleString('vi-VN')} vé (Sức chứa: {formData.desiredCapacity.toLocaleString('vi-VN')} chỗ)</strong></div>
            <div>💰 Doanh thu dự kiến: <strong style={{ color: '#10B981' }}>{ticketingEconomics.expectedGrossRevenue.toLocaleString('vi-VN')} ₫</strong></div>
            <div>🎯 Điểm hòa vốn: <strong style={{ color: '#F59E0B' }}>{ticketingEconomics.breakEvenTickets.toLocaleString('vi-VN')} vé ({ticketingEconomics.breakEvenRate}%)</strong></div>
            <div>⚙️ Chi phí kỹ thuật: <strong style={{ color: 'var(--daylight)' }}>{technicalCosts.total.toLocaleString('vi-VN')} ₫</strong></div>
            <div>📍 Địa điểm: <strong style={{ color: '#fff' }}>{formData.specificVenue || formData.location}</strong></div>
            <div>👤 Đại diện: <strong style={{ color: '#fff' }}>{formData.contactPersonName} • {formData.companyName} ({formData.contactPhone})</strong></div>
          </div>

          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginTop: 24 }}>
            <button 
              className="btn" 
              style={{ padding: '12px 28px', fontWeight: 800, background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000' }}
              onClick={() => onNavigate('quotations')}
            >
              Xem 3 Phương Án Báo Giá Ngay <ArrowRight size={16} style={{ marginLeft: 6 }} />
            </button>
            <button 
              className="btn outline" 
              style={{ padding: '12px 20px' }}
              onClick={() => { setIsSubmitted(false); }}
            >
              Chỉnh Sửa Thêm
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
            <Music size={16} /> Lumina Ticketing & Concert RFP Engine
          </div>
          <h2 className="page-title" style={{ margin: 0 }}>
            Tạo Yêu Cầu Tổ Chức Đại Nhạc Hội & Sự Kiện Bán Vé
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Điền trực tiếp các thông số kỹ thuật, giá vé, kiểm tra chi phí thiết bị và điểm hòa vốn tự động theo thời gian thực.
          </p>
        </div>

        <button
          className="btn outline"
          style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', padding: '8px 14px' }}
          onClick={() => setShowSalesConfigModal(true)}
        >
          <Sliders size={16} /> Bảng Giá Thiết Bị Lumina ({TECHNICAL_PRICE_CATALOG.meta.updatedAt})
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          1. BỐ CỤC MỚI: BIỂU MẪU CHI TIẾT (LÊN ĐẦU TIÊN)
          Khách điền trực tiếp, không cần AI
          ═══════════════════════════════════════════════════════════════ */}
      <div className="panel" style={{ padding: '24px', borderRadius: 16, border: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={18} color="var(--spotlight)" /> 1. Biểu Mẫu Thông Số Kỹ Thuật &amp; Bán Vé (Điền Trực Tiếp)
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700 }}>
              💾 Tự động lưu bản nháp khi điền
            </span>
            <button
              type="button"
              className="badge outline"
              style={{ cursor: 'pointer', padding: '4px 8px', fontSize: '0.72rem', borderColor: 'rgba(255,255,255,0.2)', color: '#aaa' }}
              onClick={handleResetFormDraft}
              title="Đặt lại form về dữ liệu ban đầu"
            >
              🔄 Đặt lại form
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          
          {/* Tên sự kiện & Loại hình */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-color, #0f172a)', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Tên Sự Kiện / Đêm Nhạc *
              </label>
              <input 
                className="form-control" 
                value={formData.title} 
                onChange={e => setFormData({ ...formData, title: e.target.value })} 
                placeholder="VD: SpaceSpeakers National Tour 2026..." 
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-color, #0f172a)', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Loại Hình Sự Kiện *
              </label>
              <select 
                className="form-control" 
                value={formData.eventType}
                onChange={e => {
                  const newCode = e.target.value;
                  const cfg = EVENT_TYPE_CONFIGS[newCode] || EVENT_TYPE_CONFIGS.CONCERT;
                  setFormData(prev => ({
                    ...prev,
                    eventType: newCode,
                    timeSlot: cfg.defaultTimeSlot,
                    selectedTechKeys: cfg.defaultTechnicalNeeds
                  }));
                }}
              >
                <option value="MUSIC_FESTIVAL">Đại Nhạc Hội (Music Festival)</option>
                <option value="CONCERT">Concert / Đêm Nhạc</option>
                <option value="LIVESHOW">Liveshow Ca Sĩ / Band Nhạc</option>
                <option value="FAN_MEETING">Fan Meeting / Họp Mặt Người Hâm Mộ</option>
                <option value="TICKETING_OTHER">Sự Kiện Bán Vé Khác</option>
              </select>
            </div>
          </div>

          {/* Quy mô vé, Sức chứa mong muốn, Khung giờ & Ngày tổ chức */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-color, #0f172a)', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Tổng Số Vé Phát Hành *
              </label>
              <input 
                type="number" 
                min="100"
                step="100"
                className="form-control" 
                value={formData.guestCount} 
                onChange={e => {
                  const val = Math.max(1, Number(e.target.value));
                  setFormData(prev => ({ ...prev, guestCount: val, desiredCapacity: Math.max(val, prev.desiredCapacity) }));
                }} 
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-color, #0f172a)', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Sức Chứa Địa Điểm Mong Muốn *
              </label>
              <input 
                type="number" 
                min={formData.guestCount}
                step="100"
                className="form-control" 
                value={formData.desiredCapacity} 
                onChange={e => setFormData({ ...formData, desiredCapacity: Number(e.target.value) })} 
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-color, #0f172a)', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Khung Giờ Sự Kiện *
              </label>
              <input 
                className="form-control" 
                value={formData.timeSlot} 
                onChange={e => setFormData({ ...formData, timeSlot: e.target.value })} 
                placeholder="VD: 19:30 - 22:30" 
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-color, #0f172a)', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Ngày Tổ Chức *
              </label>
              <input 
                type="date" 
                min={todayVN}
                className="form-control" 
                value={formData.expectedDate} 
                onChange={e => setFormData({ ...formData, expectedDate: e.target.value })} 
              />
              {lunarDetails && (
                <div style={{ fontSize: '0.72rem', color: 'var(--spotlight)', marginTop: 3 }}>
                  📅 {lunarDetails.fullDisplay}
                </div>
              )}
            </div>
          </div>

          {/* ════════ CẤU HÌNH 3 HẠNG VÉ & DOANH THU DỰ KIẾN ════════ */}
          <div style={{ background: 'var(--panel-bg, #ffffff)', padding: 18, borderRadius: 12, border: '1.5px solid var(--border-color, #cbd5e1)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontWeight: 800, color: 'var(--text-color, #0f172a)', fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Ticket size={18} color="var(--spotlight, #0284c7)" /> Hạng Vé & Giá Vé Dự Kiến
              </div>
              <div style={{ fontSize: '0.88rem', color: '#059669', fontWeight: 800 }}>
                Doanh thu dự kiến: <span style={{ fontSize: '1.05rem', color: '#0284C7', fontWeight: 900 }}>{ticketingEconomics.expectedGrossRevenue.toLocaleString('vi-VN')} ₫</span>
                <span style={{ color: 'var(--text-muted, #64748b)', marginLeft: 8, fontWeight: 500 }}>(Giá vé TB: {ticketingEconomics.avgTicketPrice.toLocaleString('vi-VN')} ₫)</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {formData.ticketTiers.map((tier, idx) => (
                <div key={tier.id} style={{ background: 'var(--bg-secondary, rgba(0,0,0,0.03))', padding: 14, borderRadius: 10, border: '1px solid var(--border-color, #cbd5e1)' }}>
                  <div style={{ fontWeight: 800, color: 'var(--text-color, #0f172a)', fontSize: '0.88rem', marginBottom: 8 }}>
                    {tier.name}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary, #334155)', fontWeight: 600, display: 'block', marginBottom: 4 }}>Số lượng vé:</span>
                      <input 
                        type="number" 
                        min="0"
                        step="50"
                        className="form-control" 
                        style={{ fontSize: '0.85rem', padding: '7px 10px', fontWeight: 700 }}
                        value={tier.quantity} 
                        onChange={e => handleUpdateTicketTier(idx, 'quantity', e.target.value)} 
                      />
                    </div>
                    <div>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary, #334155)', fontWeight: 600, display: 'block', marginBottom: 4 }}>Giá vé (VNĐ):</span>
                      <input 
                        type="number" 
                        min="0"
                        step="50000"
                        className="form-control" 
                        style={{ fontSize: '0.85rem', padding: '7px 10px', fontWeight: 700, color: '#0284C7' }}
                        value={tier.price} 
                        onChange={e => handleUpdateTicketTier(idx, 'price', e.target.value)} 
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {ticketingEconomics.capacityExceeded && (
              <div style={{ marginTop: 12, padding: '10px 14px', background: 'rgba(239,68,68,0.12)', border: '1.5px solid #EF4444', borderRadius: 8, fontSize: '0.82rem', color: '#DC2626', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} color="#DC2626" />
                Tổng số vé ({ticketingEconomics.totalTickets.toLocaleString('vi-VN')} vé) đang vượt quá sức chứa mong muốn ({ticketingEconomics.totalCapacity.toLocaleString('vi-VN')} chỗ)!
              </div>
            )}
          </div>

          {/* ════════ HÌNH THỨC BÁN VÉ (LUMINA BÁN VS ĐỐI TÁC TỰ BÁN) ════════ */}
          <div style={{ background: 'var(--panel-bg, #ffffff)', padding: 18, borderRadius: 12, border: '1.5px solid var(--border-color, #cbd5e1)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontWeight: 800, color: 'var(--text-color, #0f172a)', fontSize: '0.96rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Radio size={18} color="var(--spotlight, #0284c7)" /> Hình Thức Bán Vé & Phân Bổ Kênh Phát Hành
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14, marginBottom: 14 }}>
              <label style={{ 
                display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 16px', borderRadius: 10, cursor: 'pointer',
                background: formData.ticketingModel === 'LUMINA_100' ? 'rgba(2, 132, 199, 0.08)' : 'var(--bg-secondary, rgba(0,0,0,0.02))',
                border: formData.ticketingModel === 'LUMINA_100' ? '2px solid var(--spotlight, #0284c7)' : '1px solid var(--border-color, #cbd5e1)',
                transition: 'all 0.2s ease'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input 
                    type="radio" 
                    name="ticketingModel" 
                    checked={formData.ticketingModel === 'LUMINA_100'} 
                    onChange={() => setFormData({ ...formData, ticketingModel: 'LUMINA_100' })} 
                  />
                  <strong style={{ color: 'var(--text-color, #0f172a)', fontSize: '0.9rem', fontWeight: 800 }}>Lumina bán vé 100% (Khuyên Dùng)</strong>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #334155)', lineHeight: 1.5, paddingLeft: 24, fontWeight: 500 }}>
                  Khách mua trực tiếp trên sàn Lumina. Vé QR điện tử tự động. Sau sự kiện Lumina đối soát: Doanh thu vé trừ 6% hoa hồng nền tảng, trả net cho đối tác.
                </div>
                {formData.ticketingModel === 'LUMINA_100' && (
                  <div style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 800, paddingLeft: 24 }}>
                    • Hoa hồng Lumina (6%): {ticketingEconomics.luminaCommissionFee.toLocaleString('vi-VN')} ₫
                  </div>
                )}
              </label>

              <label style={{ 
                display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 16px', borderRadius: 10, cursor: 'pointer',
                background: formData.ticketingModel === 'PARTNER_100' ? 'rgba(2, 132, 199, 0.08)' : 'var(--bg-secondary, rgba(0,0,0,0.02))',
                border: formData.ticketingModel === 'PARTNER_100' ? '2px solid var(--spotlight, #0284c7)' : '1px solid var(--border-color, #cbd5e1)',
                transition: 'all 0.2s ease'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input 
                    type="radio" 
                    name="ticketingModel" 
                    checked={formData.ticketingModel === 'PARTNER_100'} 
                    onChange={() => setFormData({ ...formData, ticketingModel: 'PARTNER_100' })} 
                  />
                  <strong style={{ color: 'var(--text-color, #0f172a)', fontSize: '0.9rem', fontWeight: 800 }}>Đối tác tự bán vé 100%</strong>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #334155)', lineHeight: 1.5, paddingLeft: 24, fontWeight: 500 }}>
                  Đối tác bán qua kênh riêng. Lumina cấp lô vé điện tử có mã QR độc nhất. Tiền vé vào đối tác. Lumina chỉ thu phí phát hành 10.000 ₫ / mã QR cấp.
                </div>
                {formData.ticketingModel === 'PARTNER_100' && (
                  <div style={{ fontSize: '0.8rem', color: '#D97706', fontWeight: 800, paddingLeft: 24 }}>
                    • Phí phát hành ({ticketingEconomics.partnerTickets.toLocaleString('vi-VN')} mã QR): {ticketingEconomics.qrIssuanceFee.toLocaleString('vi-VN')} ₫
                  </div>
                )}
              </label>

              <label style={{ 
                display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 16px', borderRadius: 10, cursor: 'pointer',
                background: formData.ticketingModel === 'HYBRID' ? 'rgba(2, 132, 199, 0.08)' : 'var(--bg-secondary, rgba(0,0,0,0.02))',
                border: formData.ticketingModel === 'HYBRID' ? '2px solid var(--spotlight, #0284c7)' : '1px solid var(--border-color, #cbd5e1)',
                transition: 'all 0.2s ease'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input 
                    type="radio" 
                    name="ticketingModel" 
                    checked={formData.ticketingModel === 'HYBRID'} 
                    onChange={() => setFormData({ ...formData, ticketingModel: 'HYBRID' })} 
                  />
                  <strong style={{ color: 'var(--text-color, #0f172a)', fontSize: '0.9rem', fontWeight: 800 }}>Kết hợp chia theo kênh (Hybrid)</strong>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #334155)', lineHeight: 1.5, paddingLeft: 24, fontWeight: 500 }}>
                  Chia tỷ lệ số vé: Kênh Lumina bán {formData.hybridLuminaPercent}% ({ticketingEconomics.luminaTickets.toLocaleString('vi-VN')} vé), Đối tác giữ {100 - formData.hybridLuminaPercent}% ({ticketingEconomics.partnerTickets.toLocaleString('vi-VN')} vé). Cùng dùng 1 cổng quét QR.
                </div>
                {formData.ticketingModel === 'HYBRID' && (
                  <div style={{ paddingLeft: 24, marginTop: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: 'var(--text-color, #0f172a)', fontWeight: 700 }}>
                      <span>Tỷ lệ Lumina:</span>
                      <input 
                        type="range" 
                        min="10" 
                        max="90" 
                        step="10" 
                        value={formData.hybridLuminaPercent} 
                        onChange={e => setFormData({ ...formData, hybridLuminaPercent: Number(e.target.value) })} 
                      />
                      <strong style={{ color: '#0284C7' }}>{formData.hybridLuminaPercent}%</strong>
                    </div>
                  </div>
                )}
              </label>
            </div>

            {/* ════════ THÔNG TIN TÀI KHOẢN NGÂN HÀNG BÁN VÉ / QUYẾT TOÁN ════════ */}
            <div style={{ marginTop: 16, background: 'var(--bg-secondary, rgba(2, 132, 199, 0.04))', padding: 18, borderRadius: 12, border: '1.5px solid var(--border-color, #cbd5e1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontWeight: 800, color: 'var(--text-color, #0f172a)', fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CreditCard size={18} color="var(--spotlight, #0284c7)" /> Tài Khoản Ngân Hàng Nhận Tiền Bán Vé &amp; Quyết Toán Doanh Thu
                </div>
                <span className="badge" style={{ background: 'rgba(2, 132, 199, 0.15)', color: '#0284C7', fontSize: '0.78rem', fontWeight: 800, padding: '4px 10px', borderRadius: 6, border: '1px solid rgba(2, 132, 199, 0.3)' }}>
                  {formData.ticketingModel === 'PARTNER_100' ? 'Mô hình A (Đối tác tự thu 100%)' : 'Mô hình B (Lumina thu hộ & quyết toán net)'}
                </span>
              </div>

              <div style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--text-secondary, #334155)', lineHeight: 1.6, background: 'rgba(245, 158, 11, 0.08)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(245, 158, 11, 0.25)' }}>
                {formData.ticketingModel === 'PARTNER_100' ? (
                  <span>
                    💡 <strong style={{ color: '#B45309' }}>Quy chế Mô hình A (Đối tác tự thu):</strong> Hệ thống tự động tạo mã <strong>VietQR</strong> gắn trực tiếp Số tài khoản này lên trang thanh toán vé của khán giả. Toàn bộ tiền mua vé của khán giả sẽ chảy trực tiếp 100% vào tài khoản của Quý đối tác theo thời gian thực.
                  </span>
                ) : (
                  <span>
                    💡 <strong style={{ color: '#0284C7' }}>Quy chế Mô hình B (Lumina thu hộ Escrow):</strong> Tiền bán vé tạm giữ trong tài khoản thu hộ Escrow an toàn. Sau sự kiện và nghiệm thu (NT-20), Kế toán Lumina sẽ đối soát và chi trả toàn bộ doanh thu vé ròng về số tài khoản này của Quý đối tác (Nghiệp vụ KT-10).
                  </span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-color, #0f172a)', display: 'block', marginBottom: 6 }}>
                    Ngân Hàng Thụ Hưởng (*)
                  </label>
                  <select
                    className="form-control"
                    style={{ width: '100%', fontSize: '0.84rem', padding: '8px 10px', fontWeight: 600 }}
                    value={formData.partnerBankName}
                    onChange={e => setFormData({ ...formData, partnerBankName: e.target.value })}
                  >
                    <option value="Vietcombank">Vietcombank (Ngoại Thương VN)</option>
                    <option value="Techcombank">Techcombank (Kỹ Thương VN)</option>
                    <option value="MBBank">MB Bank (Quân Đội)</option>
                    <option value="ACB">ACB (Á Châu)</option>
                    <option value="BIDV">BIDV (Đầu Tư &amp; Phát Triển VN)</option>
                    <option value="VietinBank">VietinBank (Công Thương VN)</option>
                    <option value="VPBank">VPBank (Việt Nam Thịnh Vượng)</option>
                    <option value="TPBank">TPBank (Tiên Phong)</option>
                    <option value="Sacombank">Sacombank (Sài Gòn Thương Tín)</option>
                    <option value="HDBank">HDBank (Phát Triển TP.HCM)</option>
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-color, #0f172a)', display: 'block', marginBottom: 6 }}>
                    Số Tài Khoản Nhận Tiền (*)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    style={{ width: '100%', fontSize: '0.88rem', fontFamily: 'monospace', letterSpacing: '0.5px', padding: '8px 10px', fontWeight: 700 }}
                    placeholder="VD: 0071001234567"
                    value={formData.partnerAccountNumber}
                    onChange={e => setFormData({ ...formData, partnerAccountNumber: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-color, #0f172a)', display: 'block', marginBottom: 6 }}>
                    Tên Chủ Tài Khoản (Pháp Lý) (*)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    style={{ width: '100%', fontSize: '0.84rem', textTransform: 'uppercase', padding: '8px 10px', fontWeight: 700 }}
                    placeholder="VD: CONG TY CP GIAI TRI SPACESPEAKERS"
                    value={formData.partnerAccountHolder}
                    onChange={e => setFormData({ ...formData, partnerAccountHolder: e.target.value.toUpperCase() })}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-color, #0f172a)', display: 'block', marginBottom: 6 }}>
                    Chi Nhánh Ngân Hàng
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    style={{ width: '100%', fontSize: '0.84rem', padding: '8px 10px' }}
                    placeholder="VD: Chi nhánh Bến Thành - TP.HCM"
                    value={formData.partnerBankBranch}
                    onChange={e => setFormData({ ...formData, partnerBankBranch: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ marginTop: 12, padding: '9px 14px', borderRadius: 8, background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: '#059669', fontWeight: 600 }}>
                <ShieldCheck size={16} />
                <span>Tài khoản sẽ được Kế toán Lumina kiểm tra và đối chiếu pháp lý khi thiết lập tài khoản thu sự kiện (Nghiệp vụ KT-07 &amp; KT-08).</span>
              </div>
            </div>
          </div>

          {/* ════════ NHU CẦU KỸ THUẬT & CHI PHÍ KỸ THUẬT HIỆN KÈM SỐ TIỀN ════════ */}
          <div style={{ background: 'var(--panel-bg, #ffffff)', padding: 18, borderRadius: 12, border: '1.5px solid var(--border-color, #cbd5e1)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 800, color: 'var(--text-color, #0f172a)', fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Wrench size={18} color="#059669" /> Hạng Mục Kỹ Thuật (Hiện Giá Ước Tính Ngay Khi Chọn)
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #475569)', marginTop: 3, fontWeight: 500 }}>
                  * {technicalCosts.catalogSource} • Cập nhật: {technicalCosts.updatedAt} • Tính theo quy mô: <strong style={{ color: 'var(--text-color, #0f172a)' }}>{technicalCosts.tier.toUpperCase()} ({formData.desiredCapacity || formData.guestCount} chỗ)</strong>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #475569)', fontWeight: 600 }}>Tổng chi phí kỹ thuật: </span>
                <strong style={{ fontSize: '1.15rem', color: '#059669', fontWeight: 900 }}>{technicalCosts.total.toLocaleString('vi-VN')} ₫</strong>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 12 }}>
              {Object.values(TECHNICAL_PRICE_CATALOG.items).map(item => {
                const isChecked = formData.selectedTechKeys.includes(item.id);
                const cost = item.prices[technicalCosts.tier];
                const spec = item.specs[technicalCosts.tier];

                return (
                  <label 
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 10,
                      cursor: 'pointer',
                      background: isChecked ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-secondary, rgba(0,0,0,0.02))',
                      border: isChecked ? '1.5px solid #10B981' : '1px solid var(--border-color, #cbd5e1)',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <input 
                      type="checkbox" 
                      style={{ marginTop: 3, accentColor: '#10B981', width: 16, height: 16 }}
                      checked={isChecked} 
                      onChange={() => handleToggleTech(item.id)} 
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '0.88rem', color: 'var(--text-color, #0f172a)', fontWeight: 800 }}>{item.name}</strong>
                        <span style={{ fontSize: '0.86rem', fontWeight: 900, color: '#059669' }}>
                          {cost.toLocaleString('vi-VN')} ₫
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #334155)', marginTop: 4, lineHeight: 1.4 }}>
                        {spec}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* HAI CON SỐ CODE TÍNH ĐƯỢC: DOANH THU & SỐ VÉ HÒA VỐN */}
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px dashed var(--border-color, #cbd5e1)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, background: 'var(--bg-secondary, rgba(0,0,0,0.02))', padding: 14, borderRadius: 10, border: '1px solid var(--border-color, #cbd5e1)' }}>
              <div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #334155)', fontWeight: 600, display: 'block', marginBottom: 2 }}>1. Doanh Thu Bán Vé Dự Kiến:</span>
                <strong style={{ fontSize: '1.15rem', color: '#0284C7', fontWeight: 900 }}>{ticketingEconomics.expectedGrossRevenue.toLocaleString('vi-VN')} ₫</strong>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted, #64748b)', display: 'block', marginTop: 2 }}>({ticketingEconomics.totalTickets.toLocaleString('vi-VN')} vé × ~{ticketingEconomics.avgTicketPrice.toLocaleString('vi-VN')} ₫)</span>
              </div>

              <div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #334155)', fontWeight: 600, display: 'block', marginBottom: 2 }}>2. Số Vé Cần Bán Để Hòa Vốn:</span>
                <strong style={{ fontSize: '1.15rem', color: '#D97706', fontWeight: 900 }}>
                  {ticketingEconomics.breakEvenTickets.toLocaleString('vi-VN')} vé ({ticketingEconomics.breakEvenRate}% tổng vé)
                </strong>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted, #64748b)', display: 'block', marginTop: 2 }}>
                  Chi phí cần thu hồi: ~{ticketingEconomics.totalEstimatedCost.toLocaleString('vi-VN')} ₫
                </span>
              </div>

              <div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #334155)', fontWeight: 600, display: 'block', marginBottom: 2 }}>3. Lợi Nhuận Ước Tính (Khi Sold-out):</span>
                <strong style={{ fontSize: '1.15rem', color: '#059669', fontWeight: 900 }}>
                  +{ticketingEconomics.estimatedProfit.toLocaleString('vi-VN')} ₫
                </strong>
                <span style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 600, display: 'block', marginTop: 2 }}>
                  Biên an toàn tài chính vững chắc
                </span>
              </div>
            </div>
          </div>

          {/* Khu vực, Địa điểm & Thông tin người đại diện (TÁCH BIỆT HỌ TÊN VÀ TÊN CÔNG TY) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-color, #0f172a)', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Khu Vực Ưu Tiên (Quận / Huyện TP.HCM) *
              </label>
              <input 
                list="district-list-options"
                className="form-control" 
                value={formData.location} 
                onChange={e => {
                  const newLoc = e.target.value;
                  const venuesInNewLoc = VENUE_DATABASE.filter(v => v.district.toLowerCase().includes(newLoc.toLowerCase().trim()));
                  setFormData(prev => ({ 
                    ...prev, 
                    location: newLoc,
                    // Nếu địa điểm cũ không thuộc quận mới và có địa điểm trong quận mới, tự động gợi ý địa điểm đầu tiên của quận đó
                    specificVenue: venuesInNewLoc.length > 0 && !prev.specificVenue?.toLowerCase().includes(newLoc.toLowerCase().trim())
                      ? venuesInNewLoc[0].name 
                      : prev.specificVenue
                  }));
                }} 
                placeholder="VD: Quận 2, Quận 7, Tân Bình, Quận 1..." 
              />
              <datalist id="district-list-options">
                <option value="Quận 2" />
                <option value="Quận 7" />
                <option value="Tân Bình" />
                <option value="Quận 10" />
                <option value="Quận 11" />
                <option value="Quận 1" />
                <option value="Thủ Đức" />
                <option value="Quận 3" />
                <option value="Quận 12" />
              </datalist>

              {/* Quick tags chọn quận nhanh */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                {['Quận 2', 'Quận 7', 'Tân Bình', 'Quận 10', 'Quận 11', 'Quận 1'].map(dist => (
                  <button
                    key={dist}
                    type="button"
                    className="badge outline"
                    style={{ 
                      fontSize: '0.72rem', 
                      padding: '3px 9px', 
                      cursor: 'pointer',
                      fontWeight: 600,
                      borderColor: formData.location === dist ? 'var(--spotlight, #0284c7)' : 'var(--border-color, #cbd5e1)',
                      color: formData.location === dist ? '#0284C7' : 'var(--text-secondary, #334155)',
                      background: formData.location === dist ? 'rgba(2, 132, 199, 0.1)' : 'transparent'
                    }}
                    onClick={() => {
                      const venuesInNewLoc = VENUE_DATABASE.filter(v => v.district.toLowerCase().includes(dist.toLowerCase()));
                      setFormData(prev => ({
                        ...prev,
                        location: dist,
                        specificVenue: venuesInNewLoc.length > 0 ? venuesInNewLoc[0].name : prev.specificVenue
                      }));
                    }}
                  >
                    {dist}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-color, #0f172a)', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Địa Điểm Cụ Thể (Nếu có)
              </label>
              <input 
                list="venue-specific-options"
                className="form-control" 
                value={formData.specificVenue} 
                onChange={e => setFormData({ ...formData, specificVenue: e.target.value })} 
                placeholder="VD: Khu Đô Thị Mới Thủ Thiêm, SECC Quận 7..." 
              />
              <datalist id="venue-specific-options">
                {VENUE_DATABASE.map(v => (
                  <option key={v.id} value={v.name}>{v.district} - Sức chứa {v.capacityMax.toLocaleString()} chỗ</option>
                ))}
              </datalist>

              {/* Gợi ý địa điểm nhanh của quận đang chọn */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                {VENUE_DATABASE.filter(v => v.district.toLowerCase().includes((formData.location || '').toLowerCase().trim())).map(v => (
                  <button
                    key={v.id}
                    type="button"
                    className="badge outline"
                    style={{
                      fontSize: '0.7rem',
                      padding: '3px 8px',
                      cursor: 'pointer',
                      fontWeight: 600,
                      borderColor: formData.specificVenue === v.name ? '#059669' : 'var(--border-color, #cbd5e1)',
                      color: formData.specificVenue === v.name ? '#059669' : 'var(--text-secondary, #334155)',
                      background: formData.specificVenue === v.name ? 'rgba(16,185,129,0.12)' : 'transparent'
                    }}
                    onClick={() => setFormData(prev => ({ ...prev, specificVenue: v.name, location: v.district }))}
                  >
                    📍 {v.name.split(' - ')[0].replace(' (Sân Khấu Mega Concert)', '').replace(' (Phú Thọ Indoor Stadium)', '')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Phân định rõ: Tên công ty vs Người đại diện */}
          <div style={{ background: 'var(--bg-secondary, rgba(0,0,0,0.02))', padding: 16, borderRadius: 12, border: '1.5px solid var(--border-color, #cbd5e1)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-color, #0f172a)', display: 'block', marginBottom: 6, fontWeight: 700 }}>
                Người Đại Diện Hợp Pháp (Họ & Tên) *
              </label>
              <input 
                className="form-control" 
                style={{ fontSize: '0.84rem' }}
                value={formData.contactPersonName} 
                onChange={e => setFormData({ ...formData, contactPersonName: e.target.value })} 
                placeholder="VD: Nguyễn Hoàng (Tổng Giám Đốc)..." 
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted, #64748b)', marginTop: 3, display: 'block' }}>* Điền họ tên cá nhân, không điền tên công ty</span>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-color, #0f172a)', display: 'block', marginBottom: 6, fontWeight: 700 }}>
                Tên Doanh Nghiệp / Đối Tác B2B *
              </label>
              <input 
                className="form-control" 
                style={{ fontSize: '0.84rem' }}
                value={formData.companyName} 
                onChange={e => setFormData({ ...formData, companyName: e.target.value })} 
                placeholder="Công ty CP Giải trí SpaceSpeakers..." 
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-color, #0f172a)', display: 'block', marginBottom: 6, fontWeight: 700 }}>
                Số Điện Thoại Liên Hệ *
              </label>
              <input 
                className="form-control" 
                style={{ fontSize: '0.84rem' }}
                value={formData.contactPhone} 
                onChange={e => setFormData({ ...formData, contactPhone: e.target.value })} 
                placeholder="0988888888..." 
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-color, #0f172a)', display: 'block', marginBottom: 6, fontWeight: 700 }}>
                Email Nhận Báo Giá *
              </label>
              <input 
                className="form-control" 
                style={{ fontSize: '0.84rem' }}
                value={formData.contactEmail} 
                onChange={e => setFormData({ ...formData, contactEmail: e.target.value })} 
                placeholder="partner@spacespeakers.vn..." 
              />
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          2. PHÂN TÍCH ĐỊA ĐIỂM & ĐỐI SOÁT XUNG ĐỘT LỊCH (CHỈ DÙNG SỐ THẬT)
          3 Mức:
          - Mức 1: Cùng địa điểm, cùng ngày -> CHẶN
          - Mức 2: Cùng ngày, khác địa điểm -> CẢNH BÁO
          - Mức 3: Cùng địa điểm, ngày liền kề (cách 1 ngày) -> LƯU Ý
          ═══════════════════════════════════════════════════════════════ */}
      <div className="panel" style={{ padding: 22, border: '1px solid var(--border-subtle)', borderRadius: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color="var(--spotlight)" /> 2. Thẩm Định Địa Điểm & Đối Soát Xung Đột Lịch (Số Thật 100%)
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              Đối soát trực tiếp từ cơ sở dữ liệu ({serverEvents.length} sự kiện thực tế trong hệ thống)
            </span>
          </div>

          <div>
            <span className={`badge ${conflictAnalysis.hasCritical ? 'danger' : conflictAnalysis.hasWarning ? 'warning' : conflictAnalysis.hasNotice ? 'info' : 'outline'}`} style={{ fontWeight: 800 }}>
              {conflictAnalysis.hasCritical 
                ? `🔴 CHẶN: ${conflictAnalysis.level1_critical.length} XUNG ĐỘT TRÙNG KHỚP` 
                : conflictAnalysis.hasWarning 
                ? `🟡 CẢNH BÁO: ${conflictAnalysis.level2_warning.length} SỰ KIỆN CÙNG NGÀY` 
                : conflictAnalysis.hasNotice 
                ? `🔵 LƯU Ý: ${conflictAnalysis.level3_notice.length} SỰ KIỆN LIỀN KỀ` 
                : '⚪ KHÔNG PHÁT HIỆN XUNG ĐỘT'}
            </span>
          </div>
        </div>

        {/* Khối Mức 1: Xung Đột Nghiêm Trọng (Cùng Địa Điểm, Cùng Ngày) - CHẶN */}
        {conflictAnalysis.hasCritical && (
          <div style={{ marginBottom: 14, padding: 14, background: 'rgba(239, 68, 68, 0.15)', borderLeft: '4px solid #EF4444', borderRadius: 8 }}>
            <div style={{ color: '#EF4444', fontWeight: 800, fontSize: '0.9rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={18} color="#EF4444" />
              MỨC 1: XUNG ĐỘT TRÙNG LỊCH TRỰC TIẾP (HỆ THỐNG CHẶN KHÔNG CHO GỬI)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {conflictAnalysis.level1_critical.map(c => (
                <div key={c.id} style={{ background: 'var(--panel-bg, #ffffff)', border: '1px solid #EF4444', padding: 10, borderRadius: 6, fontSize: '0.82rem' }}>
                  <div style={{ color: 'var(--text-color, #0f172a)', fontWeight: 800 }}>{c.title}</div>
                  <div style={{ color: '#DC2626', marginTop: 2, fontWeight: 600 }}>📍 {c.location} • 📅 {c.date} • Trạng thái: {c.status}</div>
                  <div style={{ color: '#991B1B', marginTop: 3, fontStyle: 'italic' }}>👉 {c.message}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Khối Mức 2: Cùng Ngày Khác Địa Điểm - CẢNH BÁO */}
        {conflictAnalysis.hasWarning && (
          <div style={{ marginBottom: 14, padding: 14, background: 'rgba(245, 158, 11, 0.12)', borderLeft: '4px solid #F59E0B', borderRadius: 8 }}>
            <div style={{ color: '#D97706', fontWeight: 800, fontSize: '0.9rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={18} color="#D97706" />
              MỨC 2: CẢNH BÁO CÙNG NGÀY KHÁC ĐỊA ĐIỂM ({conflictAnalysis.level2_warning.length} sự kiện)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {conflictAnalysis.level2_warning.map(w => (
                <div key={w.id} style={{ background: 'var(--panel-bg, #ffffff)', border: '1px solid #F59E0B', padding: 10, borderRadius: 6, fontSize: '0.82rem' }}>
                  <div style={{ color: 'var(--text-color, #0f172a)', fontWeight: 800 }}>{w.title}</div>
                  <div style={{ color: '#B45309', marginTop: 2, fontWeight: 600 }}>📍 {w.location} • 📅 {w.date} • Trạng thái: {w.status}</div>
                  <div style={{ color: '#92400E', marginTop: 3 }}>👉 {w.message}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Khối Mức 3: Cùng Địa Điểm Ngày Liền Kề - LƯU Ý */}
        {conflictAnalysis.hasNotice && (
          <div style={{ marginBottom: 14, padding: 14, background: 'rgba(59, 130, 246, 0.12)', borderLeft: '4px solid #3B82F6', borderRadius: 8 }}>
            <div style={{ color: '#2563EB', fontWeight: 800, fontSize: '0.9rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Info size={18} color="#2563EB" />
              MỨC 3: LƯU Ý THỜI GIAN DỰNG & THÁO DỠ SÂN KHẤU ({conflictAnalysis.level3_notice.length} sự kiện liền kề)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {conflictAnalysis.level3_notice.map(n => (
                <div key={n.id} style={{ background: 'var(--panel-bg, #ffffff)', border: '1px solid #3B82F6', padding: 10, borderRadius: 6, fontSize: '0.82rem' }}>
                  <div style={{ color: 'var(--text-color, #0f172a)', fontWeight: 800 }}>{n.title}</div>
                  <div style={{ color: '#1D4ED8', marginTop: 2, fontWeight: 600 }}>📍 {n.location} • 📅 {n.date} (Cách {n.diffDays} ngày)</div>
                  <div style={{ color: '#1E40AF', marginTop: 3 }}>👉 {n.message}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hiển thị thông báo nếu địa điểm mới chưa có trong danh mục */}
        {selectedVenueObj?.isCustomUnlisted ? (
          <div style={{ background: 'rgba(168, 85, 247, 0.12)', borderLeft: '4px solid #A855F7', padding: '12px 16px', borderRadius: 8, fontSize: '0.84rem', color: '#E9D5FF', marginBottom: 14 }}>
            <div style={{ fontWeight: 800, color: '#A855F7', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
              📍 ĐỊA ĐIỂM MỚI ĐỀ XUẤT (NGOÀI DANH MỤC ĐỐI TÁC CÓ SẴN)
            </div>
            <div>
              Hệ thống ghi nhận địa điểm <strong>"{formData.specificVenue || formData.location}"</strong> do Quý đối tác đề xuất. 
              Sau khi gửi yêu cầu, chuyên viên tổ chức sự kiện (<strong>NT-02</strong>) sẽ liên hệ trực tiếp Ban Quản Lý địa điểm để khảo sát thực địa trong vòng 24h 
              (đo đạc kích thước mặt bằng, kiểm tra trạm điện 3 pha công suất cao, phương án an toàn PCCC &amp; đàm phán đơn giá thuê tốt nhất).
            </div>
          </div>
        ) : serverEvents.length === 0 ? (
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 8, fontSize: '0.82rem', color: '#94a3b8', fontStyle: 'italic', marginBottom: 14 }}>
            ℹ️ Chưa có sự kiện nào trong hệ thống.
          </div>
        ) : (!conflictAnalysis.hasCritical && !conflictAnalysis.hasWarning && !conflictAnalysis.hasNotice) ? (
          <div style={{ background: 'rgba(16, 185, 129, 0.1)', borderLeft: '3px solid #10B981', padding: '10px 14px', borderRadius: 8, fontSize: '0.82rem', color: '#A7F3D0', marginBottom: 14 }}>
            ✓ Đối soát hoàn tất trên {serverEvents.length} sự kiện thực tế: Lịch trình khả dụng hoàn toàn tại <strong>{formData.specificVenue || formData.location}</strong> vào ngày <strong>{formData.expectedDate}</strong>.
          </div>
        ) : null}

        {/* Gợi ý địa điểm chuyên dụng nhạc hội */}
        <div style={{ marginTop: 14 }}>
          <div style={{ fontWeight: 800, color: '#fff', fontSize: '0.88rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={16} color="#EC4899" /> Gợi Ý Địa Điểm Phù Hợp Cho Nhạc Hội ({formData.location || 'Khu vực ưu tiên'})
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            {venueRecommendations.venues.map(v => (
              <div 
                key={v.id} 
                style={{ 
                  background: 'rgba(255,255,255,0.03)', 
                  border: formData.specificVenue === v.name ? '1px solid var(--spotlight)' : '1px solid var(--border-subtle)',
                  borderRadius: 10, 
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ fontWeight: 700, color: '#fff', fontSize: '0.86rem' }}>{v.name}</div>
                  <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: 4, background: v.isDirectDistrict ? '#065F46' : '#1E293B', color: v.isDirectDistrict ? '#34D399' : '#94A3B8' }}>
                    {v.isDirectDistrict ? `✓ ${v.district}` : `Lân cận (~${v.distanceKm} km)`}
                  </span>
                </div>

                <div style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>📍 {v.address}</div>
                <div style={{ fontSize: '0.75rem', color: '#10B981' }}>
                  {v.reasons?.[1]}
                </div>

                <div style={{ fontSize: '0.72rem', color: '#94a3b8', background: 'rgba(0,0,0,0.3)', padding: '4px 8px', borderRadius: 4 }}>
                  <strong>Cơ sở:</strong> {v.includedServices}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, paddingTop: 6, borderTop: '1px dashed rgba(255,255,255,0.08)' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--spotlight)', fontWeight: 700 }}>
                    Thuê: ~{v.dailyRate ? (v.dailyRate / 1000000) + ' triệu/ngày' : 'Thỏa thuận'}
                  </span>
                  <button
                    type="button"
                    className="badge outline"
                    style={{ cursor: 'pointer', padding: '4px 10px', fontSize: '0.75rem', background: formData.specificVenue === v.name ? 'var(--spotlight)' : 'transparent', color: formData.specificVenue === v.name ? '#000' : '#fff' }}
                    onClick={() => setFormData(prev => ({ ...prev, specificVenue: v.name, location: v.district }))}
                  >
                    {formData.specificVenue === v.name ? '✓ Đang Chọn' : 'Chọn Địa Điểm Này'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          NÚT GỬI YÊU CẦU CHO SALES
          ═══════════════════════════════════════════════════════════════ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: 18, borderRadius: 14, border: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ fontWeight: 800, color: '#fff', fontSize: '0.95rem' }}>
            Sẵn Sàng Gửi Yêu Cầu Cho Đội Ngũ Kỹ Thuật & Sales Lumina EMS
          </div>
          <div style={{ fontSize: '0.8rem', color: '#aaa', marginTop: 2 }}>
            Chuyên viên sẽ thẩm định mặt bằng, bảo đảm giàn truss và gửi 3 phương án báo giá chính thức kèm đối soát bán vé.
          </div>
        </div>

        <button 
          className="btn" 
          disabled={conflictAnalysis.hasCritical}
          style={{ 
            padding: '12px 32px', 
            fontWeight: 800, 
            fontSize: '0.92rem', 
            background: conflictAnalysis.hasCritical ? '#4B5563' : 'linear-gradient(135deg, #10B981, #059669)', 
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderRadius: 10,
            cursor: conflictAnalysis.hasCritical ? 'not-allowed' : 'pointer',
            boxShadow: conflictAnalysis.hasCritical ? 'none' : '0 4px 16px rgba(16,185,129,0.3)'
          }}
          onClick={handleSubmitRFP}
        >
          <Send size={18} /> Gửi Yêu Cầu Khảo Sát & Báo Giá
        </button>
      </div>

      {/* MODAL CẤU HÌNH BẢNG GIÁ KỸ THUẬT LUMINA */}
      {showSalesConfigModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#1e293b', borderRadius: 16, padding: 24, width: '100%', maxWidth: 780, maxHeight: '90vh', overflowY: 'auto', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sliders size={20} color="var(--spotlight)" /> Bảng Giá Thiết Bị & Dịch Vụ Kỹ Thuật Lumina EMS
              </h3>
              <button onClick={() => setShowSalesConfigModal(false)} style={{ background: 'none', border: 'none', color: '#aaa', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>

            <p style={{ margin: '0 0 16px', fontSize: '0.82rem', color: '#94a3b8' }}>
              Nguồn: <strong>{TECHNICAL_PRICE_CATALOG.meta.source}</strong> (Cập nhật: {TECHNICAL_PRICE_CATALOG.meta.updatedAt}). Đơn giá chia theo 3 mức quy mô khán giả: Dưới 1.000 chỗ (Nhỏ) • 1.000 - 3.000 chỗ (Vừa) • Trên 3.000 chỗ (Lớn).
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {Object.values(TECHNICAL_PRICE_CATALOG.items).map(item => (
                <div key={item.id} style={{ background: 'rgba(0,0,0,0.3)', padding: 12, borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong style={{ color: 'var(--spotlight)', fontSize: '0.92rem' }}>{item.name}</strong>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginBottom: 6 }}>{item.desc}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: '0.76rem', background: 'rgba(255,255,255,0.02)', padding: 8, borderRadius: 6 }}>
                    <div>
                      <span style={{ color: '#888' }}>&lt; 1.000 chỗ: </span>
                      <strong style={{ color: '#10B981' }}>{item.prices.small.toLocaleString('vi-VN')} ₫</strong>
                    </div>
                    <div>
                      <span style={{ color: '#888' }}>1.000 - 3.000 chỗ: </span>
                      <strong style={{ color: 'var(--daylight)' }}>{item.prices.medium.toLocaleString('vi-VN')} ₫</strong>
                    </div>
                    <div>
                      <span style={{ color: '#888' }}>&gt; 3.000 chỗ: </span>
                      <strong style={{ color: '#F59E0B' }}>{item.prices.large.toLocaleString('vi-VN')} ₫</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
              <button 
                className="btn" 
                style={{ padding: '8px 20px', background: 'var(--spotlight)', color: '#000', fontWeight: 800 }}
                onClick={() => setShowSalesConfigModal(false)}
              >
                Đóng Bảng Giá
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
