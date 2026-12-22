import React, { useState, useEffect, useMemo } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import FaceCheckin from '../components/FaceCheckin';
import { Calendar, Clock, AlertTriangle, CheckCircle, Tag, Ticket, Users, Search, RefreshCw, Eye, Edit, PauseCircle, PlayCircle, XCircle, PlusCircle, ShieldAlert, History, ArrowRight, Bell, Cpu, AlertCircle, FileText, BarChart2, ChevronDown, ChevronUp, Zap } from 'lucide-react';
import TicketPostEditor from '../features/ticketing/TicketPostEditor';
import TicketPriceAdjustmentModal from '../features/ticketing/TicketPriceAdjustmentModal';
import { parsePostContent, getLocalPostContent } from '../features/ticketing/ticketPostContent';

export default function SalesPage({ view, currentUser }) {
  const [events, setEvents] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ticketPosts, setTicketPosts] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  
  // State cho bộ lọc Lịch đăng bán vé
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [scheduleViewMode, setScheduleViewMode] = useState('timeline'); // 'timeline' | 'calendar' | 'list'
  const [showAllWarnings, setShowAllWarnings] = useState(false);

  // State cho Modal Sửa / Đổi lịch & Modal Điều chỉnh Giá / Giảm giá nhanh
  const [selectedPostForEdit, setSelectedPostForEdit] = useState(null);
  const [selectedPostForPriceAdjust, setSelectedPostForPriceAdjust] = useState(null);
  const [editForm, setEditForm] = useState({
    publishDate: '',
    saleStartDate: '',
    saleEndDate: '',
    reason: ''
  });

  // State cho Modal Đăng bài bán vé mới
  const [publishForm, setPublishForm] = useState({
    eventId: '',
    title: '',
    description: '',
    coverImg: '',
    publishDate: '',
    saleStartDate: '',
    saleEndDate: '',
    tiers: [],
    changeReason: ''
  });
  const [selectedEventForPublish, setSelectedEventForPublish] = useState(null);
  const [salesNotice, setSalesNotice] = useState(null);

  const isEventApprovedForSales = (evt) => {
    const st = String(evt?.status || '').trim();
    const lc = String(evt?.lifecycleStatus || '').trim();
    const allowed = ['Approved', 'Locked', 'PLAN_APPROVED', 'PLAN_APPROVED_INTERNAL', 'DEPOSITED_CONFIRMED', 'OPERATING', 'READY', 'ONGOING'];
    return allowed.includes(st) || allowed.includes(lc);
  };

  // State cho Bán vé đoàn B2B
  const [bulkOrders, setBulkOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('lumina_sales_bulk_orders');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        id: 'B2B-TIX-001',
        clientName: 'Tập đoàn Công nghệ FPT',
        eventName: 'Đại Nhạc Hội KOSMIK 2026',
        tierName: 'VIP Zone A',
        quantity: 50,
        unitPrice: 1200000,
        discountPercent: 10,
        totalAmount: 54000000,
        status: 'PAID',
        createdAt: '2026-06-01'
      },
      {
        id: 'B2B-TIX-002',
        clientName: 'Công ty Cổ phần VNG',
        eventName: 'Tech Summit & AI Expo',
        tierName: 'Standard',
        quantity: 80,
        unitPrice: 500000,
        discountPercent: 15,
        totalAmount: 34000000,
        status: 'PENDING',
        createdAt: '2026-06-05'
      }
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem('lumina_sales_bulk_orders', JSON.stringify(bulkOrders));
    } catch (_) {}
  }, [bulkOrders]);

  const [showBulkModal, setShowBulkModal] = useState(false);
  const [seatHoldMinutes, setSeatHoldMinutes] = useState(10);
  const [newBulk, setNewBulk] = useState({
    clientName: '',
    eventId: '',
    tierName: '',
    quantity: 20,
    unitPrice: 500000,
    discountPercent: 10
  });

  const VN_HOLIDAYS_LIST = [
    { name: 'Tết Dương Lịch', date: '01/01' },
    { name: 'Giỗ Tổ Hùng Vương', date: '26/04' },
    { name: '30/4 & 1/5', date: '30/04' },
    { name: 'Quốc Khánh 2/9', date: '02/09' }
  ];

  const formatMoney = (v) => v != null ? Number(v).toLocaleString('vi-VN') + ' ₫' : '—';
  const formatDateTime = (dt) => {
    if (!dt) return '—';
    try {
      const d = new Date(dt);
      if (isNaN(d.getTime())) return dt;
      return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch { return dt; }
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Tải danh sách sự kiện & cấu hình thời gian giữ ghế hiện hành
      const evtRes = await fetchGraphQL(`query {
        getSeatHoldConfig { seatHoldMinutes }
        getAllEvents {
          id title date location status eventType coverImg ticketingEnabled description
          budgetTotal guestCount salesPostContent doorsOpenTime startTime endTime venueCapacity
          ticketTiers { id tierName price originalPrice discountPercent discountRule availableQuantity totalQuantity }
        }
      }`);
      if (evtRes?.getSeatHoldConfig?.seatHoldMinutes) {
        setSeatHoldMinutes(evtRes.getSeatHoldConfig.seatHoldMinutes);
      }
      const evts = evtRes?.getAllEvents || [];
      setEvents(evts);

      // 2. Tải danh sách đơn hàng để tính vé bán
      const orderRes = await fetchGraphQL(`query {
        getAllOrders {
          id eventId totalAmount status createdAt quantity
        }
      }`);
      const ords = orderRes?.getAllOrders || [];
      setOrders(ords);

      // Hàm hỗ trợ lọc trùng hạng vé (tránh lỗi lặp lại SVIP, VIP... nhiều lần)
      const getUniqueTiers = (tiers) => {
        if (!Array.isArray(tiers)) return [];
        const seen = new Set();
        const res = [];
        tiers.forEach(t => {
          const name = (t?.tierName || '').trim();
          if (name && !seen.has(name.toLowerCase())) {
            seen.add(name.toLowerCase());
            res.push(t);
          }
        });
        return res;
      };

      // 3. Đồng bộ bài bán vé & tính toán số liệu THẬT 100% từ Database và Orders
      let currentPosts = [];
      const savedPosts = localStorage.getItem('lumina_ticket_posts');
      if (savedPosts) {
        try {
          const parsed = JSON.parse(savedPosts);
          if (Array.isArray(parsed)) currentPosts = parsed;
        } catch (_) {}
      }

      // Khởi tạo bài đăng chuẩn từ danh sách sự kiện nếu chưa có
      if (currentPosts.length === 0) {
        currentPosts = evts.slice(0, 5).map((e, idx) => {
          const uniqueTiers = getUniqueTiers(e.ticketTiers);
          const tierNames = uniqueTiers.map(t => t.tierName);

          const sumTierCap = uniqueTiers.reduce((sum, t) => sum + Number(t.totalQuantity || 0), 0);
          const planCap = Number(e.guestCount) || Number(e.venueCapacity) || 0;
          const totalCap = sumTierCap > 0 ? sumTierCap : (planCap > 0 ? planCap : 500);

          // Đối soát với đơn hàng thật
          const eventOrders = ords.filter(o => String(o.eventId) === String(e.id));
          const paidOrders = eventOrders.filter(o => {
            const st = (o.status || '').toLowerCase();
            return st === 'paid' || st === 'checkedin' || st === 'confirmed' || st === 'completed';
          });
          const realSoldOrders = paidOrders.reduce((sum, o) => sum + (Number(o.quantity) || 1), 0);
          const tierSoldDiff = uniqueTiers.reduce((sum, t) => sum + Math.max(0, Number(t.totalQuantity || 0) - Number(t.availableQuantity || 0)), 0);
          const sold = Math.max(realSoldOrders, tierSoldDiff);

          const heldOrders = eventOrders.filter(o => {
            const st = (o.status || '').toLowerCase();
            return st === 'held' || st === 'pending';
          });
          const hold = heldOrders.reduce((sum, o) => sum + (Number(o.quantity) || 1), 0);

          const refundOrders = eventOrders.filter(o => {
            const st = (o.status || '').toLowerCase();
            return st === 'cancelled' || st === 'refunded';
          });
          const refund = refundOrders.reduce((sum, o) => sum + (Number(o.quantity) || 1), 0);

          const checkedInOrders = eventOrders.filter(o => (o.status || '').toLowerCase() === 'checkedin');
          const scanned = checkedInOrders.reduce((sum, o) => sum + (Number(o.quantity) || 1), 0);

          const statusCycle = ['ON_SALE', 'SCHEDULED', 'DISPLAY_ONLY', 'PAUSED', 'CLOSED'];
          const st = e.status === 'Approved' ? (statusCycle[idx % statusCycle.length]) : 'DRAFT';

          return {
            id: `POST-${e.id.slice(-6)}`,
            eventId: e.id,
            eventTitle: e.title,
            eventLocation: e.location,
            eventDate: e.date,
            tierSummary: tierNames.join(', ') || 'Vé Tiêu Chuẩn',
            publishDate: '2026-06-01T08:00:00',
            saleStartDate: '2026-06-05T09:00:00',
            saleEndDate: '2026-06-25T18:00:00',
            status: st,
            soldQuantity: sold,
            totalCapacity: totalCap,
            holdCount: hold,
            refundCount: refund,
            scannedCount: scanned,
            initialBudgetEstimate: (e.budgetTotal || 100000000),
            priceTiers: uniqueTiers.length > 0 ? uniqueTiers : [
              { tierName: 'Vé Thường', price: 250000, quantity: totalCap, available: Math.max(0, totalCap - sold) }
            ]
          };
        });
      } else {
        // Nếu đã có cache: ưu tiên giá & hạng vé THẬT từ Database (matchEvt.ticketTiers) để không bao giờ lệch giá giữa cache local và sơ đồ ghế
        currentPosts = currentPosts.map(p => {
          const matchEvt = evts.find(e => String(e.id) === String(p.eventId));
          const dbTiers = getUniqueTiers(matchEvt?.ticketTiers);
          const uniqueTiers = dbTiers.length > 0 ? dbTiers : getUniqueTiers(p.priceTiers);
          const tierNames = uniqueTiers.map(t =>
            Number(t.discountPercent) > 0
              ? `${t.tierName} (${formatMoney(t.price)} • -${t.discountPercent}%)`
              : `${t.tierName} (${formatMoney(t.price)})`
          );

          const sumTierCap = uniqueTiers.reduce((sum, t) => sum + Number(t.totalQuantity || 0), 0);
          const planCap = matchEvt ? (Number(matchEvt.guestCount) || Number(matchEvt.venueCapacity) || 0) : 0;
          const cleanCap = sumTierCap > 0 ? sumTierCap : (planCap > 0 ? planCap : p.totalCapacity);

          // Tính số liệu thật từ danh sách đơn hàng
          const eventOrders = ords.filter(o => String(o.eventId) === String(p.eventId));
          const paidOrders = eventOrders.filter(o => {
            const st = (o.status || '').toLowerCase();
            return st === 'paid' || st === 'checkedin' || st === 'confirmed' || st === 'completed';
          });
          const realSoldOrders = paidOrders.reduce((sum, o) => sum + (Number(o.quantity) || 1), 0);
          const tierSoldDiff = uniqueTiers.reduce((sum, t) => sum + Math.max(0, Number(t.totalQuantity || 0) - Number(t.availableQuantity || 0)), 0);
          const sold = Math.max(realSoldOrders, tierSoldDiff);

          const heldOrders = eventOrders.filter(o => {
            const st = (o.status || '').toLowerCase();
            return st === 'held' || st === 'pending';
          });
          const hold = heldOrders.reduce((sum, o) => sum + (Number(o.quantity) || 1), 0);

          const refundOrders = eventOrders.filter(o => {
            const st = (o.status || '').toLowerCase();
            return st === 'cancelled' || st === 'refunded';
          });
          const refund = refundOrders.reduce((sum, o) => sum + (Number(o.quantity) || 1), 0);

          const checkedInOrders = eventOrders.filter(o => (o.status || '').toLowerCase() === 'checkedin');
          const scanned = checkedInOrders.reduce((sum, o) => sum + (Number(o.quantity) || 1), 0);

          return {
            ...p,
            tierSummary: tierNames.length > 0 ? tierNames.join(', ') : (p.tierSummary || 'Vé Tiêu Chuẩn'),
            totalCapacity: cleanCap,
            soldQuantity: sold,
            holdCount: hold,
            refundCount: refund,
            scannedCount: scanned,
            priceTiers: uniqueTiers.length > 0 ? uniqueTiers : (p.priceTiers || [])
          };
        });
      }

      setTicketPosts(currentPosts);
      localStorage.setItem('lumina_ticket_posts', JSON.stringify(currentPosts));

      // Tải Audit logs
      const savedLogs = localStorage.getItem('lumina_ticket_audit_logs');
      if (savedLogs) {
        setAuditLogs(JSON.parse(savedLogs));
      } else {
        const initLogs = [
          {
            id: 'LOG-001',
            actorName: currentUser?.fullname || 'Nhân viên bán vé',
            action: 'Đổi ngày mở bán',
            target: 'Đại Nhạc Hội KOSMIK 2026',
            oldValue: '01/06/2026 09:00',
            newValue: '05/06/2026 09:00',
            reason: 'Chờ Quản lý hoàn tất thẩm duyệt hạng vé Early Bird',
            timestamp: new Date(Date.now() - 3600000 * 24).toISOString()
          }
        ];
        setAuditLogs(initLogs);
        localStorage.setItem('lumina_ticket_audit_logs', JSON.stringify(initLogs));
      }

    } catch (err) {
      console.error('Lỗi tải dữ liệu bán vé:', err);
    }
    setLoading(false);
  };

  const savePostsAndLogs = (newPosts, newLog) => {
    setTicketPosts(newPosts);
    localStorage.setItem('lumina_ticket_posts', JSON.stringify(newPosts));
    if (newLog) {
      const updatedLogs = [newLog, ...auditLogs];
      setAuditLogs(updatedLogs);
      localStorage.setItem('lumina_ticket_audit_logs', JSON.stringify(updatedLogs));
    }
  };

  // ═══ TÍNH TOÁN CẢNH BÁO TỰ ĐỘNG ═══
  const warnings = useMemo(() => {
    const list = [];
    const now = new Date();

    // 1. Sự kiện đã duyệt nhưng chưa có lịch bán khi còn < 14 ngày
    events.filter(e => e.status === 'Approved').forEach(e => {
      const hasPost = ticketPosts.some(p => p.eventId === e.id);
      if (!hasPost) {
        list.push({
          type: 'NO_SCHEDULE',
          severity: 'HIGH',
          message: `Sự kiện "${e.title}" đã được Quản lý duyệt nhưng CHƯA CÓ LỊCH BÁN VÉ! Vui lòng lên lịch mở bán ngay.`
        });
      }
    });

    // 2. Hai sự kiện mở bán cùng giờ trong cùng khu vực
    for (let i = 0; i < ticketPosts.length; i++) {
      for (let j = i + 1; j < ticketPosts.length; j++) {
        const p1 = ticketPosts[i];
        const p2 = ticketPosts[j];
        if (p1.saleStartDate && p2.saleStartDate && p1.saleStartDate === p2.saleStartDate && p1.eventLocation === p2.eventLocation) {
          list.push({
            type: 'CONFLICT',
            severity: 'MEDIUM',
            message: `Xung đột lịch: "${p1.eventTitle}" và "${p2.eventTitle}" cùng mở bán lúc ${formatDateTime(p1.saleStartDate)} tại "${p1.eventLocation}".`
          });
        }
      }
    }

    // 3. Ngày mở bán trùng ngày lễ Việt Nam (chỉ ghi chú)
    ticketPosts.forEach(p => {
      if (p.saleStartDate) {
        const d = new Date(p.saleStartDate);
        const dayStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
        const matchHoliday = VN_HOLIDAYS_LIST.find(h => h.date === dayStr);
        if (matchHoliday) {
          list.push({
            type: 'HOLIDAY',
            severity: 'INFO',
            message: `Ghi chú: Ngày mở bán "${p.eventTitle}" (${dayStr}) trùng ngày lễ ${matchHoliday.name}.`
          });
        }
      }
    });

    // 4. Bài chưa bán được vé nào sau 3 ngày kể từ lúc mở
    ticketPosts.filter(p => p.status === 'ON_SALE').forEach(p => {
      if (p.saleStartDate && p.soldQuantity === 0) {
        const start = new Date(p.saleStartDate);
        const diffDays = (now - start) / (1000 * 3600 * 24);
        if (diffDays >= 3) {
          list.push({
            type: 'ZERO_SALES',
            severity: 'WARNING',
            message: `Cảnh báo doanh số: Bài bán vé "${p.eventTitle}" đã mở bán hơn 3 ngày nhưng CHƯA PHÁT SINH VÉ NÀO!`
          });
        }
      }
    });

    return list;
  }, [events, ticketPosts]);

  // Nhắc việc trước giờ mở bán (trước 1 ngày / trước 1 giờ)
  const reminders = useMemo(() => {
    return ticketPosts.filter(p => p.status === 'SCHEDULED' || p.status === 'DISPLAY_ONLY').map(p => ({
      title: `Nhắc việc mở bán: "${p.eventTitle}"`,
      timeStr: formatDateTime(p.saleStartDate),
      sub: `Mở bán lúc ${formatDateTime(p.saleStartDate)}. Giữ chỗ ${seatHoldMinutes} phút kích hoạt.`
    }));
  }, [ticketPosts, seatHoldMinutes]);

  // Bộ lọc danh sách bài bán vé
  const filteredPosts = useMemo(() => {
    return ticketPosts.filter(p => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (eventFilter !== 'ALL' && p.eventId !== eventFilter) return false;
      return true;
    });
  }, [ticketPosts, statusFilter, eventFilter]);

  // Thao tác đổi trạng thái can thiệp tay
  const handleTogglePostStatus = async (post, newStatus) => {
    if (newStatus === 'ON_SALE' && post.eventId) {
      try {
        const res = await fetchGraphQL(`
          query KiemTraMoBan($eventId: ID!) {
            kiemTraDieuKienMoBan(eventId: $eventId) {
              ten
              dat
              lyDo
            }
          }
        `, { eventId: post.eventId });
        const conds = res?.data?.kiemTraDieuKienMoBan || [];
        const failed = conds.filter(c => !c.dat);
        if (failed.length > 0) {
          alert(`CỔNG KIỂM SOÁT TỪ CHỐI MỞ BÁN!\nSự kiện chưa đạt ${failed.length} điều kiện bắt buộc theo Mô hình A:\n\n` + failed.map((f, i) => `${i + 1}. ${f.ten}\n ➔ Lý do: ${f.lyDo}`).join('\n\n'));
          return;
        }

        // Kích hoạt cổng mở bán qua backend GraphQL
        const openRes = await fetchGraphQL(`
          mutation MoBanVe($eventId: ID!) {
            moBanVeSuKien(eventId: $eventId) {
              id
              ticketingEnabled
            }
          }
        `, { eventId: post.eventId });

        if (openRes?.errors?.length) {
          throw new Error(openRes.errors[0].message);
        }
      } catch (err) {
        alert('Lỗi cổng kiểm soát mở bán: ' + err.message);
        return;
      }
    }

    const reason = prompt(`Nhập lý do chuyển trạng thái bài bán sang "${newStatus}" (bắt buộc):`);
    if (!reason || !reason.trim()) {
      alert('Bắt buộc phải ghi rõ lý do can thiệp trạng thái bài bán vé!');
      return;
    }

    const updated = ticketPosts.map(p => p.id === post.id ? { ...p, status: newStatus } : p);
    const newLog = {
      id: `LOG-${Date.now()}`,
      actorName: currentUser?.fullname || 'Nhân viên bán vé',
      action: `Chuyển trạng thái sang ${newStatus}`,
      target: post.eventTitle,
      oldValue: post.status,
      newValue: newStatus,
      reason: reason.trim(),
      timestamp: new Date().toISOString()
    };
    savePostsAndLogs(updated, newLog);
    alert(`Đã chuyển bài bán vé sang trạng thái: ${newStatus}`);
  };

  // Mở modal sửa bài đăng bán vé (toàn diện nội dung, lịch và hạng vé)
  const openEditModal = (post) => {
    if (post.status === 'ON_SALE') {
      alert('Lưu ý: Bài đăng đang ở trạng thái "Đang bán". Mốc thời gian mở bán sẽ bị khóa để đảm bảo quyền lợi khách hàng đã mua vé.');
    }
    setSelectedPostForEdit(post);
  };

  const handleSaveEditPost = async ({ content, schedule, tiers, changeReason }) => {
    if (!selectedPostForEdit) return;

    const start = new Date(schedule.saleStartDate);
    const end = new Date(schedule.saleEndDate);
    if (end <= start) {
      alert('Lỗi quy tắc: Ngày đóng bán phải nằm SAU ngày mở bán!');
      return;
    }

    const totalTix = tiers.reduce((sum, t) => sum + Number(t.quantity || 0), 0);

    const updated = ticketPosts.map(p => {
      if (p.id === selectedPostForEdit.id) {
        return {
          ...p,
          publishDate: schedule.publishDate,
          saleStartDate: schedule.saleStartDate,
          saleEndDate: schedule.saleEndDate,
          priceTiers: tiers,
          totalCapacity: totalTix,
          tierSummary: tiers.map(t => `${t.tierName} (${formatMoney(t.price)})`).join(', '),
          content
        };
      }
      return p;
    });

    // Cập nhật GraphQL backend (đồng bộ bắt buộc cả bảng giá TicketTier và sơ đồ ghế SeatZone)
    try {
      await fetchGraphQL(`mutation UpdateSalesPost($eventId: ID!, $salesPostContent: String!, $description: String, $coverImg: String, $tiersJson: String) {
        updateEventSalesPost(eventId: $eventId, salesPostContent: $salesPostContent, description: $description, coverImg: $coverImg, tiersJson: $tiersJson) {
          id salesPostContent description coverImg ticketingEnabled
          ticketTiers { id tierName price originalPrice discountPercent discountRule availableQuantity totalQuantity }
        }
      }`, {
        eventId: selectedPostForEdit.eventId,
        salesPostContent: JSON.stringify(content),
        description: content.fullDescription || content.summary,
        coverImg: content.coverImg,
        tiersJson: JSON.stringify(tiers)
      });
    } catch (e) {
      alert('Không thể đồng bộ bảng giá vé lên máy chủ: ' + e.message);
      return;
    }

    const newLog = {
      id: `LOG-${Date.now()}`,
      actorName: currentUser?.fullname || 'Nhân viên bán vé',
      action: 'Chỉnh sửa toàn diện bài đăng bán vé',
      target: selectedPostForEdit.eventTitle,
      oldValue: `Mở: ${formatDateTime(selectedPostForEdit.saleStartDate)} - Đóng: ${formatDateTime(selectedPostForEdit.saleEndDate)}`,
      newValue: `Mở: ${formatDateTime(schedule.saleStartDate)} - Đóng: ${formatDateTime(schedule.saleEndDate)}`,
      reason: changeReason || 'Điều chỉnh nội dung và kế hoạch bán vé theo chỉ đạo',
      timestamp: new Date().toISOString()
    };

    savePostsAndLogs(updated, newLog);
    await loadData();
    alert('Đã cập nhật toàn diện bài đăng bán vé, đồng bộ giá sơ đồ ghế và ghi vào nhật ký kiểm toán!');
    setSelectedPostForEdit(null);
  };

  // Xử lý tạo bài bán vé mới
  const handleSelectEventForPublish = (eventId) => {
    setSalesNotice(null);
    const evt = events.find(e => e.id === eventId);
    if (!evt) return;

    if (!isEventApprovedForSales(evt)) {
      setSalesNotice({
        type: 'warning',
        text: 'Chỉ sự kiện có kế hoạch ở trạng thái "Đã duyệt" hoặc "Đã chốt" mới được đăng bài mở bán vé!'
      });
      return;
    }

    setSelectedEventForPublish(evt);
    setPublishForm({
      eventId: evt.id,
      title: evt.title,
      description: evt.description || '',
      coverImg: evt.coverImg || '',
      publishDate: new Date().toISOString().slice(0, 16),
      saleStartDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16),
      saleEndDate: evt.date ? `${evt.date}T18:00` : new Date(Date.now() + 86400000 * 10).toISOString().slice(0, 16),
      tiers: evt.ticketTiers && evt.ticketTiers.length > 0 ? evt.ticketTiers.map(t => ({
        tierName: t.tierName,
        price: t.price,
        quantity: t.totalQuantity,
        originalPrice: t.price,
        originalQuantity: t.totalQuantity
      })) : [
        { tierName: 'Vé Thường', price: 250000, quantity: evt.guestCount || 500, originalPrice: 250000, originalQuantity: evt.guestCount || 500 }
      ],
      changeReason: ''
    });
  };

  const handleCreateTicketPost = async ({ content, schedule, tiers, changeReason }) => {
    if (!selectedEventForPublish) {
      alert('Vui lòng chọn sự kiện đã duyệt!');
      return;
    }

    const totalTix = tiers.reduce((sum, t) => sum + Number(t.quantity || 0), 0);
    const newPost = {
      id: `POST-${Date.now().toString().slice(-6)}`,
      eventId: selectedEventForPublish.id,
      eventTitle: selectedEventForPublish.title,
      eventLocation: selectedEventForPublish.location,
      eventDate: selectedEventForPublish.date,
      tierSummary: tiers.map(t => `${t.tierName} (${formatMoney(t.price)})`).join(', '),
      publishDate: schedule.publishDate,
      saleStartDate: schedule.saleStartDate,
      saleEndDate: schedule.saleEndDate,
      status: 'SCHEDULED', // Nháp -> Đã lên lịch
      soldQuantity: 0,
      totalCapacity: totalTix,
      holdCount: 0,
      refundCount: 0,
      scannedCount: 0,
      priceTiers: tiers,
      content
    };

    // Lưu vào GraphQL backend (đồng bộ bắt buộc cả bảng giá TicketTier và sơ đồ ghế SeatZone)
    try {
      await fetchGraphQL(`mutation UpdateSalesPost($eventId: ID!, $salesPostContent: String!, $description: String, $coverImg: String, $tiersJson: String) {
        updateEventSalesPost(eventId: $eventId, salesPostContent: $salesPostContent, description: $description, coverImg: $coverImg, tiersJson: $tiersJson) {
          id salesPostContent description coverImg ticketingEnabled
          ticketTiers { id tierName price originalPrice discountPercent discountRule availableQuantity totalQuantity }
        }
      }`, {
        eventId: selectedEventForPublish.id,
        salesPostContent: JSON.stringify(content),
        description: content.fullDescription || content.summary,
        coverImg: content.coverImg,
        tiersJson: JSON.stringify(tiers)
      });
    } catch (e) {
      alert('Không thể đăng bài và đồng bộ giá vé lên máy chủ: ' + e.message);
      return;
    }

    const newLog = {
      id: `LOG-${Date.now()}`,
      actorName: currentUser?.fullname || 'Nhân viên bán vé',
      action: 'Tạo bài đăng bán vé mới (đầy đủ nghệ sĩ, kịch bản, chính sách & hạng vé)',
      target: selectedEventForPublish.title,
      oldValue: 'Chưa có bài bán',
      newValue: `Lên lịch mở bán ${formatDateTime(schedule.saleStartDate)} - Đóng bán ${formatDateTime(schedule.saleEndDate)}`,
      reason: changeReason || 'Đăng bài mở bán theo kế hoạch sự kiện đã duyệt',
      timestamp: new Date().toISOString()
    };

    savePostsAndLogs([newPost, ...ticketPosts.filter(p => String(p.eventId) !== String(selectedEventForPublish.id))], newLog);
    await loadData();
    setSalesNotice({
      type: 'success',
      text: `✓ Đã tạo và lên lịch đăng bài bán vé cho "${selectedEventForPublish.title}" thành công!`
    });
    setSelectedEventForPublish(null);
  };

  const statusBadge = (st) => {
    const map = {
      'DRAFT': { label: 'Nháp', bg: 'rgba(156,163,175,0.15)', color: '#9CA3AF' },
      'SCHEDULED': { label: 'Đã lên lịch', bg: 'rgba(59,130,246,0.15)', color: '#3B82F6' },
      'DISPLAY_ONLY': { label: 'Đang hiển thị (Chưa mở bán)', bg: 'rgba(168,85,247,0.15)', color: '#64748B' },
      'ON_SALE': { label: `Đang bán (Giữ chỗ ${seatHoldMinutes}p)`, bg: 'rgba(16,185,129,0.15)', color: '#10B981' },
      'PAUSED': { label: 'Tạm dừng', bg: 'rgba(245,158,11,0.15)', color: '#F59E0B' },
      'CLOSED': { label: 'Đã đóng bán', bg: 'rgba(239,68,68,0.15)', color: '#EF4444' },
      'SOLD_OUT': { label: 'Đã hết vé', bg: 'rgba(220,38,38,0.2)', color: '#DC2626' }
    };
    const s = map[st] || { label: st, bg: 'rgba(255,255,255,0.1)', color: '#fff' };
    return (
      <span style={{ padding: '4px 10px', borderRadius: 8, background: s.bg, color: s.color, fontWeight: 600, fontSize: '0.78rem' }}>
        {s.label}
      </span>
    );
  };

  // Thao tác tạo đơn vé đoàn B2B
  const handleCreateBulkOrder = (e) => {
    e.preventDefault();
    if (!newBulk.clientName || !newBulk.eventId) {
      alert('Vui lòng điền đủ thông tin doanh nghiệp và sự kiện!');
      return;
    }
    const evt = events.find(ev => ev.id === newBulk.eventId);
    const subtotal = Number(newBulk.quantity) * Number(newBulk.unitPrice);
    const discount = subtotal * (Number(newBulk.discountPercent) / 100);
    const total = subtotal - discount;

    const item = {
      id: `B2B-TIX-${Date.now().toString().slice(-4)}`,
      clientName: newBulk.clientName,
      eventName: evt?.title || 'Sự kiện doanh nghiệp',
      tierName: newBulk.tierName || 'Vé Đoàn VIP',
      quantity: Number(newBulk.quantity),
      unitPrice: Number(newBulk.unitPrice),
      discountPercent: Number(newBulk.discountPercent),
      totalAmount: total,
      status: 'PAID',
      createdAt: new Date().toISOString().slice(0, 10)
    };

    setBulkOrders([item, ...bulkOrders]);
    setShowBulkModal(false);
    alert(`Đã xuất đơn vé đoàn B2B thành công cho "${item.clientName}" (${item.quantity} vé - ${formatMoney(total)})!`);
  };

  if (view === 'face-checkin') {
    return (
      <div className="curtain-reveal">
        <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CheckCircle color="var(--spotlight)" size={28} /> Điểm Danh Ca Làm Việc Nhân Viên Bán Vé
        </h2>
        <div className="panel" style={{ maxWidth: 560, margin: '20px auto', padding: 24 }}>
          <FaceCheckin eventId="all" mode="A" />
        </div>
      </div>
    );
  }

  return (
    <div className="curtain-reveal" style={{ paddingBottom: 40 }}>
      {/* ═══ TOP HEADER & ROLE NOTICE ═══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Ticket color="var(--spotlight)" size={28} /> Cổng Nghiệp Vụ Nhân Viên Bán Vé
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '6px 0 0' }}>
            Phụ trách đăng bài bán vé, quản lý số liệu vé, lịch mở bán và xử lý bán vé đoàn B2B cho doanh nghiệp.
          </p>
        </div>
        <button className="btn outline" onClick={loadData} style={{ padding: '8px 16px' }}>
          <RefreshCw size={16} /> Làm mới
        </button>
      </div>

      {/* CẢNH BÁO TỰ ĐỘNG THÔNG MINH (THU GỌN GỌN GÀNG) */}
      {warnings.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div 
            style={{ 
              padding: '12px 18px', 
              borderRadius: 12, 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              background: 'rgba(239,68,68,0.12)', 
              border: '1px solid #EF4444', 
              fontSize: '0.88rem', 
              color: '#fff',
              flexWrap: 'wrap',
              gap: 10
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={20} color="#EF4444" />
              <div>
                <strong>Cảnh Báo Lịch Mở Bán ({warnings.length} thông báo):</strong> Phát hiện các sự kiện đã duyệt cần lên lịch mở bán vé hoặc xung đột thời gian.
              </div>
            </div>
            <button 
              className="btn outline" 
              style={{ padding: '4px 12px', fontSize: '0.78rem', borderColor: '#EF4444', color: '#EF4444' }}
              onClick={() => setShowAllWarnings(!showAllWarnings)}
            >
              {showAllWarnings ? 'Thu gọn ▲' : `Xem chi tiết (${warnings.length}) ▼`}
            </button>
          </div>

          {showAllWarnings && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
              {warnings.map((w, idx) => (
                <div 
                  key={idx} 
                  style={{ 
                    padding: '10px 16px', 
                    borderRadius: 8, 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 12,
                    background: w.severity === 'HIGH' ? 'rgba(239,68,68,0.08)' : w.severity === 'WARNING' ? 'rgba(245,158,11,0.08)' : 'rgba(59,130,246,0.08)',
                    border: `1px solid ${w.severity === 'HIGH' ? 'rgba(239,68,68,0.3)' : w.severity === 'WARNING' ? 'rgba(245,158,11,0.3)' : 'rgba(59,130,246,0.3)'}`,
                    fontSize: '0.82rem',
                    color: '#ddd'
                  }}
                >
                  <AlertTriangle size={15} color={w.severity === 'HIGH' ? '#EF4444' : w.severity === 'WARNING' ? '#F59E0B' : '#3B82F6'} />
                  <div style={{ flex: 1 }}>{w.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ NHẮC VIỆC TRƯỚC GIỜ MỞ BÁN ═══ */}
      {reminders.length > 0 && (
        <div className="panel" style={{ padding: '14px 20px', marginBottom: 20, background: 'rgba(2, 132, 199, 0.05)', border: '1px solid rgba(2, 132, 199, 0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--daylight)', marginBottom: 6 }}>
            <Bell size={16} /> Nhắc việc trước giờ mở bán:
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            {reminders.map((r, i) => (
              <div key={i} style={{ fontSize: '0.84rem', color: 'var(--text-body)' }}>
                • <strong>{r.title}</strong> — {r.sub}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ TAB 1: LỊCH ĐĂNG BÁN VÉ ═══ */}
      {(view === 'ticket-schedule' || view === 'dashboard') && (
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.15rem' }}>
              <Calendar color="var(--spotlight)" size={22} /> Màn Hình Lịch Đăng Bán Vé
            </h3>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <select className="form-control" style={{ width: 180, fontSize: '0.85rem' }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="ALL">-- Tất cả trạng thái --</option>
                <option value="DRAFT">Nháp</option>
                <option value="SCHEDULED">Đã lên lịch</option>
                <option value="DISPLAY_ONLY">Đang hiển thị</option>
                <option value="ON_SALE">Đang bán</option>
                <option value="PAUSED">Tạm dừng</option>
                <option value="CLOSED">Đã đóng bán</option>
              </select>
              
              <div style={{ display: 'flex', border: '1px solid var(--border-subtle)', borderRadius: 8, overflow: 'hidden' }}>
                <button 
                  className={`btn ${scheduleViewMode === 'timeline' ? '' : 'outline'}`} 
                  style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: 0, display: 'flex', alignItems: 'center', gap: 5 }}
                  onClick={() => setScheduleViewMode('timeline')}
                >
                  <Clock size={13} /> Bảng Biểu Thời Gian
                </button>
                <button 
                  className={`btn ${scheduleViewMode === 'calendar' ? '' : 'outline'}`} 
                  style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: 0, display: 'flex', alignItems: 'center', gap: 5 }}
                  onClick={() => setScheduleViewMode('calendar')}
                >
                  <BarChart2 size={13} /> Tiến Trình Lịch
                </button>
                <button 
                  className={`btn ${scheduleViewMode === 'list' ? '' : 'outline'}`} 
                  style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: 0, display: 'flex', alignItems: 'center', gap: 5 }}
                  onClick={() => setScheduleViewMode('list')}
                >
                  <FileText size={13} /> Danh Sách Gốc
                </button>
              </div>
            </div>
          </div>

          {/* DẠNG 1: BẢNG BIỂU THỜI GIAN TRỰC QUAN (TIMELINE SCHEDULE MATRIX) */}
          {scheduleViewMode === 'timeline' ? (
            <div className="placard" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
              <div style={{ padding: '16px 20px', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.96rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Clock size={16} color="var(--spotlight)" /> Bảng Biểu Thời Gian Mở Bán &amp; Đóng Bán Vé Toàn Hệ Thống
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Theo dõi trục thời gian thực từ lúc mở bán đến đóng bán và ngày diễn D-Day
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 14, fontSize: '0.78rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#10B981' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981' }} /> Đang mở bán
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#F59E0B' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F59E0B' }} /> Sắp mở bán
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#EF4444' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#EF4444' }} /> Đã đóng bán
                  </span>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', background: 'rgba(0,0,0,0.2)' }}>
                      <th style={{ padding: '12px 14px', width: '24%' }}>Sự Kiện &amp; Địa Điểm</th>
                      <th style={{ padding: '12px 14px', width: '18%' }}>Thời Gian Mở - Đóng Bán</th>
                      <th style={{ padding: '12px 14px', width: '28%' }}>Trục Tiến Trình Thời Gian</th>
                      <th style={{ padding: '12px 14px', width: '16%' }}>Vé Đã Bán / Sức Chứa</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right', width: '14%' }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Danh sách các bài đã lên lịch */}
                    {filteredPosts.map(p => {
                      const pctSold = p.totalCapacity > 0 ? Math.round((p.soldQuantity / p.totalCapacity) * 100) : 0;
                      const now = new Date();
                      const start = p.saleStartDate ? new Date(p.saleStartDate) : null;
                      const end = p.saleEndDate ? new Date(p.saleEndDate) : null;
                      const matchEvt = events.find(e => String(e.id) === String(p.eventId));
                      const eventDateStr = matchEvt?.date || 'Chưa định';

                      let phaseStatus = 'ON_SALE';
                      let phaseBadge = <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(16,185,129,0.15)', color: '#10B981', fontWeight: 600, fontSize: '0.75rem' }}>Đang mở bán</span>;
                      
                      if (p.status === 'PAUSED') {
                        phaseBadge = <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(245,158,11,0.15)', color: '#F59E0B', fontWeight: 600, fontSize: '0.75rem' }}>⏸️ tạm dừng</span>;
                      } else if (p.status === 'CLOSED' || (end && now > end)) {
                        phaseBadge = <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(239,68,68,0.15)', color: '#EF4444', fontWeight: 600, fontSize: '0.75rem' }}>Đã đóng bán</span>;
                      } else if (start && now < start) {
                        const daysLeft = Math.ceil((start - now) / (1000 * 3600 * 24));
                        phaseBadge = <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(2, 132, 199, 0.15)', color: 'var(--daylight)', fontWeight: 600, fontSize: '0.75rem' }}>Mở sau {daysLeft} ngày</span>;
                      }

                      return (
                        <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.01)' }}>
                          <td style={{ padding: '14px' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)', fontSize: '0.92rem' }}>{p.eventTitle}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>{p.eventLocation || matchEvt?.location || 'Sân Vận Động Phú Thọ'}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--spotlight)', marginTop: 2 }}>{p.tierSummary || 'Vé VIP, Vé GA'}
                            </div>
                          </td>

                          <td style={{ padding: '14px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.78rem' }}>
                              <div style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: 5 }}>
                                <span style={{ fontWeight: 600 }}>Mở:</span> {formatDateTime(p.saleStartDate)}
                              </div>
                              <div style={{ color: '#EF4444', display: 'flex', alignItems: 'center', gap: 5 }}>
                                <span style={{ fontWeight: 600 }}>Đóng:</span> {formatDateTime(p.saleEndDate)}
                              </div>
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Ngày diễn: <strong>{eventDateStr}</strong>
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '14px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                {phaseBadge}
                                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                  Giữ chỗ: {seatHoldMinutes} phút
                                </span>
                              </div>

                              {/* Trục thanh thời gian trực quan (Timeline Bar) */}
                              <div style={{ position: 'relative', width: '100%', height: 12, background: 'rgba(255,255,255,0.06)', borderRadius: 6, overflow: 'hidden' }}>
                                <div 
                                  style={{ 
                                    width: p.status === 'ON_SALE' ? '65%' : p.status === 'CLOSED' ? '100%' : '25%', 
                                    height: '100%', 
                                    background: p.status === 'ON_SALE' ? '#059669' : p.status === 'PAUSED' ? '#F59E0B' : p.status === 'CLOSED' ? '#6B7280' : '#0284C7',
                                    borderRadius: 6 
                                  }} 
                                />
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                <span>Mở bán</span>
                                <span style={{ color: 'var(--daylight)', fontWeight: 600 }}>● HÔM NAY</span>
                                <span>Đóng bán</span>
                                <span>Ngày diễn</span>
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '14px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600 }}>
                                <span>{p.soldQuantity.toLocaleString()} / {p.totalCapacity.toLocaleString()}</span>
                                <span style={{ color: pctSold >= 80 ? '#10B981' : pctSold >= 50 ? '#5EA3E0' : '#F59E0B' }}>{pctSold}%</span>
                              </div>
                              <div style={{ width: '100%', height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' }}>
                                <div style={{ width: `${pctSold}%`, height: '100%', background: '#059669', borderRadius: 4 }} />
                              </div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                Giữ chỗ: {p.holdCount} | Đã hoàn: {p.refundCount}
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '14px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                              <button 
                                className="btn outline" 
                                style={{ padding: '5px 10px', fontSize: '0.76rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
                                onClick={() => setSelectedPostForPriceAdjust(p)}
                                title="Tăng giá, hạ giá hoặc áp dụng % giảm giá cho các hạng vé đã đăng"
                              >
                                <Tag size={12} /> Đổi Giá / Giảm Giá
                              </button>
                              <button 
                                className="btn outline" 
                                style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                                onClick={() => openEditModal(p)}
                                title="Sửa nội dung & ngày giờ mở / đóng bán"
                              >
                                <Edit size={12} /> Sửa Lịch
                              </button>
                              {p.status === 'ON_SALE' ? (
                                <button 
                                  className="btn outline" 
                                  style={{ padding: '5px 8px', fontSize: '0.76rem', borderColor: '#F59E0B', color: '#F59E0B' }}
                                  onClick={() => handleTogglePostStatus(p, 'PAUSED')}
                                  title="Tạm dừng bán vé"
                                >
                                  <PauseCircle size={12} /> Tạm Dừng
                                </button>
                              ) : p.status === 'PAUSED' ? (
                                <button 
                                  className="btn outline" 
                                  style={{ padding: '5px 8px', fontSize: '0.76rem', borderColor: '#10B981', color: '#10B981' }}
                                  onClick={() => handleTogglePostStatus(p, 'ON_SALE')}
                                  title="Mở lại bán vé"
                                >
                                  <PlayCircle size={12} /> Mở Lại
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {/* Các sự kiện đã duyệt nhưng chưa có lịch mở bán */}
                    {events.filter(e => (e.status === 'Approved' || e.status === 'Locked') && !ticketPosts.some(p => String(p.eventId) === String(e.id))).map(e => (
                      <tr key={`no-sched-${e.id}`} style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(245, 158, 11, 0.02)' }}>
                        <td style={{ padding: '14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-headline)', fontSize: '0.92rem' }}>{e.title}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>{e.location || 'Địa điểm đang cập nhật'}
                          </div>
                          <span style={{ fontSize: '0.72rem', padding: '2px 6px', borderRadius: 4, background: 'rgba(245,158,11,0.15)', color: '#F59E0B', fontWeight: 600 }}>
                            Kế hoạch đã duyệt
                          </span>
                        </td>
                        <td style={{ padding: '14px' }}>
                          <span style={{ color: '#F59E0B', fontSize: '0.8rem', fontStyle: 'italic' }}>
                            Chưa có lịch mở bán
                          </span>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem', marginTop: 4 }}>Ngày diễn: <strong>{e.date || 'Chưa định'}</strong>
                          </div>
                        </td>
                        <td style={{ padding: '14px' }}>
                          <div style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(245, 158, 11, 0.08)', border: '1px dashed #F59E0B', fontSize: '0.78rem', color: '#F59E0B', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <AlertTriangle size={14} /> Chờ nhân viên bán vé thiết lập giờ mở bán
                          </div>
                        </td>
                        <td style={{ padding: '14px' }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>0 / {(Number(e.guestCount) || Number(e.venueCapacity) || 1000).toLocaleString()} vé</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Chưa mở cổng</div>
                        </td>
                        <td style={{ padding: '14px', textAlign: 'right' }}>
                          <button 
                            className="btn"
                            style={{ padding: '6px 12px', fontSize: '0.78rem', background: '#2563EB', color: '#FFFFFF', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                            onClick={() => handleSelectEventForPublish(e.id)}
                          >
                            <Zap size={13} /> Lên Lịch Bán
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : scheduleViewMode === 'calendar' ? (
            /* DẠNG 2: XEM TIẾN TRÌNH LỊCH (CALENDAR BARS) */
            <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
              <div style={{ fontWeight: 600, marginBottom: 14, fontSize: '0.92rem', color: 'var(--text-headline)' }}>Biểu Đồ Tiến Trình Mở - Đóng Bán Vé Theo Sự Kiện:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {filteredPosts.map(p => {
                  const pctSold = p.totalCapacity > 0 ? Math.round((p.soldQuantity / p.totalCapacity) * 100) : 0;
                  return (
                    <div key={p.id} style={{ padding: 14, background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <div>
                          <strong style={{ fontSize: '0.98rem' }}>{p.eventTitle}</strong>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginLeft: 8 }}>({p.tierSummary})</span>
                        </div>
                        {statusBadge(p.status)}
                      </div>
                      
                      {/* Timeline Bar */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <span>Đăng: {formatDateTime(p.publishDate)}</span>
                        <ArrowRight size={14} />
                        <span style={{ color: '#10B981', fontWeight: 600 }}>Mở bán: {formatDateTime(p.saleStartDate)}</span>
                        <ArrowRight size={14} />
                        <span style={{ color: '#EF4444' }}>Đóng bán: {formatDateTime(p.saleEndDate)}</span>
                      </div>

                      {/* Tiến độ bán vé */}
                      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ flex: 1, height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' }}>
                          <div style={{ width: `${pctSold}%`, height: '100%', background: 'var(--spotlight)' }} />
                        </div>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{p.soldQuantity}/{p.totalCapacity} vé ({pctSold}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* DẠNG 3: BẢNG DANH SÁCH CHI TIẾT */
            <div className="placard" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    <th style={{ padding: '12px 14px' }}>Sự Kiện &amp; Hạng Vé</th>
                    <th style={{ padding: '12px 14px' }}>Ngày Đăng</th>
                    <th style={{ padding: '12px 14px' }}>Giờ Mở Bán</th>
                    <th style={{ padding: '12px 14px' }}>Giờ Đóng Bán</th>
                    <th style={{ padding: '12px 14px' }}>Trạng Thái</th>
                    <th style={{ padding: '12px 14px' }}>Đã Bán / Tổng</th>
                    <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPosts.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{p.eventTitle}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.tierSummary}</div>
                      </td>
                      <td style={{ padding: '14px', whiteSpace: 'nowrap' }}>{formatDateTime(p.publishDate)}</td>
                      <td style={{ padding: '14px', whiteSpace: 'nowrap', color: '#10B981', fontWeight: 600 }}>{formatDateTime(p.saleStartDate)}</td>
                      <td style={{ padding: '14px', whiteSpace: 'nowrap', color: '#EF4444' }}>{formatDateTime(p.saleEndDate)}</td>
                      <td style={{ padding: '14px' }}>{statusBadge(p.status)}</td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600 }}>{p.soldQuantity} / {p.totalCapacity}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Giữ: {p.holdCount} | Hoàn: {p.refundCount}</div>
                      </td>
                      <td style={{ padding: '14px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                          <button 
                            className="btn outline" 
                            style={{ padding: '5px 10px', fontSize: '0.78rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
                            onClick={() => setSelectedPostForPriceAdjust(p)}
                            title="Tăng giá, hạ giá hoặc áp dụng % giảm giá"
                          >
                            <Tag size={13} /> Đổi Giá / Giảm Giá
                          </button>
                          <button 
                            className="btn outline" 
                            style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                            onClick={() => openEditModal(p)}
                            title="Sửa mốc lịch đăng/mở/đóng"
                          >
                            <Edit size={13} /> Sửa Lịch
                          </button>
                          
                          {p.status === 'ON_SALE' ? (
                            <button 
                              className="btn outline" 
                              style={{ padding: '5px 10px', fontSize: '0.78rem', borderColor: '#F59E0B', color: '#F59E0B' }}
                              onClick={() => handleTogglePostStatus(p, 'PAUSED')}
                            >
                              <PauseCircle size={13} /> Tạm Dừng
                            </button>
                          ) : p.status === 'PAUSED' ? (
                            <button 
                              className="btn outline" 
                              style={{ padding: '5px 10px', fontSize: '0.78rem', borderColor: '#10B981', color: '#10B981' }}
                              onClick={() => handleTogglePostStatus(p, 'ON_SALE')}
                            >
                              <PlayCircle size={13} /> Mở Lại
                            </button>
                          ) : null}

                          {p.status !== 'CLOSED' && (
                            <button 
                              className="btn outline" 
                              style={{ padding: '5px 8px', fontSize: '0.78rem', borderColor: '#EF4444', color: '#EF4444' }}
                              onClick={() => handleTogglePostStatus(p, 'CLOSED')}
                              title="Đóng bán vé"
                            >
                              <XCircle size={13} /> Đóng
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB 2: ĐĂNG BÀI BÁN VÉ ═══ */}
      {(view === 'ticket-publish') && (
        <div className="panel" style={{ padding: 24, marginBottom: 30 }}>
          <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag color="var(--spotlight)" size={22} /> Đăng Bài Bán Vé Cho Sự Kiện Mới
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', marginBottom: 16 }}>
            Chỉ những sự kiện có kế hoạch <strong>"Đã duyệt"</strong> mới được mở bán. <strong>Trợ lý AI</strong> sẽ tự động điền toàn bộ mô tả dài, kịch bản giờ diễn và chính sách quy định — nhân viên chỉ cần kiểm tra/chỉnh lại vài ý chính quan trọng.
          </p>

          {salesNotice && (
            <div style={{
              padding: '10px 14px',
              borderRadius: 10,
              marginBottom: 16,
              background: salesNotice.type === 'success' ? 'rgba(5, 150, 105, 0.12)' : 'rgba(245, 158, 11, 0.14)',
              border: `1px solid ${salesNotice.type === 'success' ? '#059669' : '#D97706'}`,
              color: salesNotice.type === 'success' ? '#059669' : '#B45309',
              fontSize: '0.85rem',
              fontWeight: 600
            }}>
              {salesNotice.text}
            </div>
          )}

          {selectedEventForPublish ? (
            <div style={{ marginTop: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, padding: '12px 18px', borderRadius: 12, background: 'rgba(2, 132, 199, 0.08)', border: '1.5px solid #0284C7', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontSize: '0.8rem', color: '#0284C7', fontWeight: 600, textTransform: 'none' }}>
                    Sự kiện đang thiết lập bài đăng bán vé:
                  </div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-color, #0f172a)', marginTop: 2 }}>
                    {selectedEventForPublish.title}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #475569)', marginTop: 4, display: 'flex', gap: 14, flexWrap: 'wrap', fontWeight: 600 }}>
                    <span>{selectedEventForPublish.date}</span>
                    <span>{selectedEventForPublish.location}</span>
                    <span>Sức chứa kế hoạch: {selectedEventForPublish.guestCount || selectedEventForPublish.venueCapacity || 500} người</span>
                  </div>
                </div>
                <button 
                  className="btn outline" 
                  style={{ padding: '6px 14px', fontSize: '0.82rem', fontWeight: 600 }}
                  onClick={() => setSelectedEventForPublish(null)}
                >
                  ← Đổi Sự Kiện Khác
                </button>
              </div>

              <TicketPostEditor 
                event={selectedEventForPublish}
                initialContent={parsePostContent(selectedEventForPublish.salesPostContent) || getLocalPostContent(selectedEventForPublish.id)}
                initialSchedule={{
                  publishDate: new Date().toISOString().slice(0, 16),
                  saleStartDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16),
                  saleEndDate: selectedEventForPublish.date ? `${selectedEventForPublish.date}T18:00` : new Date(Date.now() + 86400000 * 10).toISOString().slice(0, 16)
                }}
                initialTiers={selectedEventForPublish.ticketTiers && selectedEventForPublish.ticketTiers.length > 0 ? selectedEventForPublish.ticketTiers.map(t => ({
                  tierName: t.tierName,
                  price: t.price,
                  quantity: t.totalQuantity,
                  originalPrice: t.price,
                  originalQuantity: t.totalQuantity,
                  benefits: ''
                })) : [
                  { tierName: 'Vé Thường', price: 250000, quantity: selectedEventForPublish.guestCount || 500, originalPrice: 250000, originalQuantity: selectedEventForPublish.guestCount || 500, benefits: '' }
                ]}
                onSubmit={handleCreateTicketPost}
                onCancel={() => setSelectedEventForPublish(null)}
                seatHoldMinutes={seatHoldMinutes}
              />
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div className="form-group">
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Chọn Sự Kiện Đã Duyệt *</label>
                <select 
                  className="form-control" 
                  value="" 
                  onChange={e => handleSelectEventForPublish(e.target.value)}
                >
                  <option value="">-- Chọn sự kiện để mở bán --</option>
                  {events.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.title} ({isEventApprovedForSales(e) ? 'Đã duyệt — Sẵn sàng mở bán' : 'Chưa duyệt'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Thời Gian Giữ Chỗ Hiện Hành</label>
                <input className="form-control" value={`${seatHoldMinutes} phút (Cấu hình Admin)`} disabled style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--daylight)' }} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB 3: QUẢN LÝ VÉ & ĐIỀU CHỈNH ═══ */}
      {(view === 'ticket-management') && (
        <div className="curtain-reveal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Ticket color="var(--spotlight)" size={22} /> Bảng Điều Khiển & Theo Dõi Kho Vé
            </h3>
            <button 
              className="btn outline" 
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', fontSize: '0.82rem' }}
              onClick={loadData}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              {loading ? 'Đang cập nhật...' : 'Đồng Bộ Số Liệu Thực Tế'}
            </button>
          </div>

          <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
            <div className="placard">
              <div className="placard-phase-bar" style={{ background: 'var(--spotlight)' }} />
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Tổng Vé Đã Bán</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: 'var(--text-headline)', margin: '4px 0' }}>
                {ticketPosts.reduce((s, p) => s + (p.soldQuantity || 0), 0).toLocaleString('vi-VN')}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Từ đơn hàng & vé đã kích hoạt</div>
            </div>

            <div className="placard">
              <div className="placard-phase-bar" style={{ background: '#3B82F6' }} />
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Đang Giữ Chỗ ({seatHoldMinutes} Phút)</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: '#3B82F6', margin: '4px 0' }}>
                {ticketPosts.reduce((s, p) => s + (p.holdCount || 0), 0).toLocaleString('vi-VN')}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Phiên thanh toán đang giữ chỗ</div>
            </div>

            <div className="placard">
              <div className="placard-phase-bar" style={{ background: '#10B981' }} />
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Vé Đã Soát (Check-in)</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: '#10B981', margin: '4px 0' }}>
                {ticketPosts.reduce((s, p) => s + (p.scannedCount || 0), 0).toLocaleString('vi-VN')}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Quét QR / Face ID hiện trường</div>
            </div>

            <div className="placard">
              <div className="placard-phase-bar" style={{ background: '#EF4444' }} />
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Vé Đã Hoàn Trả</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 600, color: '#EF4444', margin: '4px 0' }}>
                {ticketPosts.reduce((s, p) => s + (p.refundCount || 0), 0).toLocaleString('vi-VN')}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Đơn hủy theo quy định hoàn vé</div>
            </div>
          </div>

          <div className="placard">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <h4 style={{ margin: 0 }}>Danh Sách Vé &amp; Điều Chỉnh Giá / Khuyến Mãi</h4>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Nhân viên Bán vé có thể tăng giá, hạ giá hoặc áp % giảm giá trực tiếp cho từng sự kiện đã đăng
              </span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: 10 }}>Sự Kiện</th>
                  <th style={{ padding: 10 }}>Hạng Vé &amp; Giá Hiện Hành</th>
                  <th style={{ padding: 10 }}>Sức Chứa</th>
                  <th style={{ padding: 10 }}>Đã Bán</th>
                  <th style={{ padding: 10 }}>Còn Lại</th>
                  <th style={{ padding: 10 }}>Tỷ Lệ Lấp Đầy</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Điều Chỉnh Giá</th>
                </tr>
              </thead>
              <tbody>
                {ticketPosts.map(p => {
                  const rem = Math.max(0, p.totalCapacity - p.soldQuantity);
                  const fillPct = p.totalCapacity > 0 ? Math.round((p.soldQuantity / p.totalCapacity) * 100) : 0;
                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: 10, fontWeight: 600 }}>{p.eventTitle}</td>
                      <td style={{ padding: 10 }}>{p.tierSummary}</td>
                      <td style={{ padding: 10 }}>{Number(p.totalCapacity || 0).toLocaleString('vi-VN')}</td>
                      <td style={{ padding: 10, color: '#10B981', fontWeight: 600 }}>{Number(p.soldQuantity || 0).toLocaleString('vi-VN')}</td>
                      <td style={{ padding: 10, color: 'var(--daylight)' }}>{Number(rem).toLocaleString('vi-VN')}</td>
                      <td style={{ padding: 10 }}>
                        <span className={`badge ${fillPct >= 80 ? 'success' : fillPct >= 50 ? 'blue' : 'warning'}`}>
                          {fillPct}%
                        </span>
                      </td>
                      <td style={{ padding: 10, textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn outline"
                          style={{ padding: '5px 12px', fontSize: '0.78rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 600 }}
                          onClick={() => setSelectedPostForPriceAdjust(p)}
                        >
                          <Tag size={13} /> Tăng / Hạ / Giảm Giá
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══ TAB 4: BÁN VÉ ĐOÀN B2B ═══ */}
      {(view === 'b2b-bulk-tickets') && (
        <div className="curtain-reveal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users color="var(--spotlight)" size={22} /> Bán Vé Số Lượng Lớn & Vé Đoàn Doanh Nghiệp (B2B)
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '4px 0 0' }}>
                Xử lý bán vé đoàn cho đối tác doanh nghiệp, áp dụng chính sách chiết khấu số lượng lớn.
              </p>
            </div>
            <button className="btn" onClick={() => setShowBulkModal(true)} style={{ padding: '8px 16px' }}>
              <PlusCircle size={16} /> Tạo Đơn Vé Đoàn Mới
            </button>
          </div>

          <div className="placard">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: 10 }}>Mã Đơn</th>
                  <th style={{ padding: 10 }}>Khách Hàng Doanh Nghiệp</th>
                  <th style={{ padding: 10 }}>Sự Kiện & Hạng Vé</th>
                  <th style={{ padding: 10 }}>Số Lượng</th>
                  <th style={{ padding: 10 }}>Chiết Khấu</th>
                  <th style={{ padding: 10 }}>Tổng Thanh Toán</th>
                  <th style={{ padding: 10 }}>Trạng Thái</th>
                </tr>
              </thead>
              <tbody>
                {bulkOrders.map(b => (
                  <tr key={b.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 10, fontWeight: 600, color: 'var(--spotlight)' }}>{b.id}</td>
                    <td style={{ padding: 10, fontWeight: 600 }}>{b.clientName}</td>
                    <td style={{ padding: 10 }}>
                      <div>{b.eventName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.tierName}</div>
                    </td>
                    <td style={{ padding: 10, fontWeight: 600 }}>{b.quantity} vé</td>
                    <td style={{ padding: 10, color: '#10B981' }}>{b.discountPercent}%</td>
                    <td style={{ padding: 10, fontWeight: 600, color: 'var(--daylight)' }}>{formatMoney(b.totalAmount)}</td>
                    <td style={{ padding: 10 }}>
                      <span className={`badge ${b.status === 'PAID' ? 'success' : 'warning'}`}>
                        {b.status === 'PAID' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Modal Tạo Vé Đoàn B2B */}
          {showBulkModal && (
            <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
              <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540, padding: 24 }}>
                <h3 style={{ margin: '0 0 16px' }}>Tạo Đơn Đặt Vé Đoàn B2B</h3>
                <form onSubmit={handleCreateBulkOrder}>
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Tên Doanh Nghiệp / Khách Đoàn *</label>
                    <input 
                      className="form-control" 
                      placeholder="VD: Tập đoàn Vingroup, Viettel Telecom..." 
                      value={newBulk.clientName} 
                      onChange={e => setNewBulk({ ...newBulk, clientName: e.target.value })} 
                      required 
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Sự Kiện *</label>
                    <select 
                      className="form-control" 
                      value={newBulk.eventId} 
                      onChange={e => setNewBulk({ ...newBulk, eventId: e.target.value })} 
                      required
                    >
                      <option value="">-- Chọn sự kiện --</option>
                      {events.filter(e => e.status === 'Approved').map(e => (
                        <option key={e.id} value={e.id}>{e.title}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <div className="form-group">
                      <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Số Lượng Vé (Đoàn) *</label>
                      <input 
                        type="number" 
                        min="10" 
                        className="form-control" 
                        value={newBulk.quantity} 
                        onChange={e => setNewBulk({ ...newBulk, quantity: e.target.value })} 
                        required 
                      />
                    </div>
                    <div className="form-group">
                      <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Đơn Giá Vé *</label>
                      <input 
                        type="number" 
                        className="form-control" 
                        value={newBulk.unitPrice} 
                        onChange={e => setNewBulk({ ...newBulk, unitPrice: e.target.value })} 
                        required 
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 16 }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Chiết Khấu Vé Đoàn (%)</label>
                    <input 
                      type="number" 
                      min="0" 
                      max="50" 
                      className="form-control" 
                      value={newBulk.discountPercent} 
                      onChange={e => setNewBulk({ ...newBulk, discountPercent: e.target.value })} 
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn">Xác Nhận Xuất Đơn</button>
                    <button type="button" className="btn outline" onClick={() => setShowBulkModal(false)}>Hủy</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ NHẬT KÝ THAO TÁC BÁN VÉ (AUDIT LOG - QUẢN LÝ XEM ĐƯỢC) ═══ */}
      <div className="placard" style={{ marginTop: 24 }}>
        <h4 style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <History size={16} color="var(--spotlight)" /> Nhật Ký Kiểm Toán Mọi Thao Tác Bán Vé (Audit Trail)
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {auditLogs.slice(0, 5).map(l => (
            <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, fontSize: '0.82rem' }}>
              <div>
                <strong style={{ color: 'var(--spotlight)' }}>{l.actorName}</strong>: {l.action} cho <strong>"{l.target}"</strong>
                <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                  Lý do: <em>"{l.reason}"</em> | Cũ: {l.oldValue} ➔ Mới: {l.newValue}
                </div>
              </div>
              <span style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{formatDateTime(l.timestamp)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ═══ MODAL ĐIỀU CHỈNH GIÁ BÁN (TĂNG / HẠ / GIẢM GIÁ %) NHANH ═══ */}
      {selectedPostForPriceAdjust && (() => {
        const adjustEvt = events.find(e => String(e.id) === String(selectedPostForPriceAdjust.eventId)) || {
          id: selectedPostForPriceAdjust.eventId,
          title: selectedPostForPriceAdjust.eventTitle,
          ticketTiers: selectedPostForPriceAdjust.priceTiers || []
        };
        return (
          <TicketPriceAdjustmentModal
            post={selectedPostForPriceAdjust}
            event={adjustEvt}
            onClose={() => setSelectedPostForPriceAdjust(null)}
            onSaved={async ({ eventId, tiers, reason, oldSummary, newSummary }) => {
              const updatedPosts = ticketPosts.map(p => {
                if (String(p.eventId) === String(eventId)) {
                  return {
                    ...p,
                    priceTiers: tiers,
                    tierSummary: tiers
                      .map(t =>
                        t.discountPercent > 0
                          ? `${t.tierName} (${formatMoney(t.price)} • -${t.discountPercent}%)`
                          : `${t.tierName} (${formatMoney(t.price)})`
                      )
                      .join(', ')
                  };
                }
                return p;
              });
              const newLog = {
                id: `LOG-${Date.now()}`,
                actorName: currentUser?.fullname || 'Nhân viên bán vé',
                action: 'Điều chỉnh giá vé / khuyến mãi bài đã đăng',
                target: selectedPostForPriceAdjust.eventTitle,
                oldValue: oldSummary,
                newValue: newSummary,
                reason,
                timestamp: new Date().toISOString()
              };
              savePostsAndLogs(updatedPosts, newLog);
              await loadData();
            }}
          />
        );
      })()}

      {/* ═══ MODAL SỬA BÀI ĐĂNG BÁN VÉ TOÀN DIỆN ═══ */}
      {selectedPostForEdit && (() => {
        const postEvt = events.find(e => e.id === selectedPostForEdit.eventId) || {
          id: selectedPostForEdit.eventId,
          title: selectedPostForEdit.eventTitle,
          location: selectedPostForEdit.eventLocation,
          date: selectedPostForEdit.eventDate,
          ticketTiers: selectedPostForEdit.priceTiers || []
        };
        const initialContent = selectedPostForEdit.content || parsePostContent(postEvt.salesPostContent) || getLocalPostContent(selectedPostForEdit.eventId);
        const initialSchedule = {
          publishDate: selectedPostForEdit.publishDate || new Date().toISOString().slice(0, 16),
          saleStartDate: selectedPostForEdit.saleStartDate || new Date().toISOString().slice(0, 16),
          saleEndDate: selectedPostForEdit.saleEndDate || new Date(Date.now() + 86400000 * 10).toISOString().slice(0, 16)
        };
        const rawEditTiers = (postEvt.ticketTiers && postEvt.ticketTiers.length > 0)
          ? postEvt.ticketTiers
          : (selectedPostForEdit.priceTiers || []);
        const initialTiers = rawEditTiers.map(t => ({
          tierName: t.tierName,
          price: Number(t.price || 0),
          basePrice: Number(t.discountPercent) > 0 && Number(t.originalPrice) > Number(t.price)
            ? Number(t.originalPrice)
            : Number(t.price || 0),
          discountPercent: Number(t.discountPercent || 0),
          discountRule: t.discountRule || '',
          quantity: Number(t.quantity ?? t.totalQuantity ?? 100),
          originalPrice: Number(t.originalPrice ?? t.price ?? 0),
          originalQuantity: Number(t.originalQuantity ?? t.totalQuantity ?? t.quantity ?? 100),
          benefits: t.benefits || ''
        }));

        return (
          <div className="modal-overlay" onClick={() => setSelectedPostForEdit(null)}>
            <div 
              className="modal-content" 
              onClick={e => e.stopPropagation()} 
              style={{ maxWidth: 1100, width: '96%', maxHeight: '90vh', overflowY: 'auto', padding: 28, borderRadius: 16 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 12, borderBottom: '1px solid var(--border-default)' }}>
                <div>
                  <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10, fontSize: '1.3rem', fontWeight: 600 }}>
                    <Edit size={22} color="var(--spotlight)" /> Chỉnh Sửa Bài Đăng Bán Vé: "{selectedPostForEdit.eventTitle}"
                  </h3>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Mã bài đăng: <code>{selectedPostForEdit.id}</code> • Đã bán: <strong>{selectedPostForEdit.soldQuantity} vé</strong> • Trạng thái: <strong>{selectedPostForEdit.status}</strong>
                  </div>
                </div>
                <button 
                  className="btn outline" 
                  style={{ padding: '6px 14px', fontSize: '0.82rem' }}
                  onClick={() => setSelectedPostForEdit(null)}
                >
                  ✕ Đóng
                </button>
              </div>

              <TicketPostEditor 
                event={postEvt}
                initialContent={initialContent}
                initialSchedule={initialSchedule}
                initialTiers={initialTiers}
                isEdit={true}
                post={selectedPostForEdit}
                onSubmit={handleSaveEditPost}
                onCancel={() => setSelectedPostForEdit(null)}
                seatHoldMinutes={seatHoldMinutes}
              />
            </div>
          </div>
        );
      })()}
    </div>
  );
}
