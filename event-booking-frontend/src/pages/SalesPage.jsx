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

  const formatMoney = (v) => v != null ? `${Number(v).toLocaleString('vi-VN')}\u00A0₫` : '—';
  const formatDateTime = (dt) => {
    if (!dt) return '—';
    try {
      const d = new Date(dt);
      if (isNaN(d.getTime())) return dt;
      const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const date = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
      return `${time} · ${date}`;
    } catch { return dt; }
  };
  const splitDateTime = (dt) => {
    if (!dt) return { date: '—', time: '' };
    try {
      const d = new Date(dt);
      if (isNaN(d.getTime())) return { date: String(dt), time: '' };
      return {
        date: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        time: d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      };
    } catch {
      return { date: String(dt), time: '' };
    }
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
      DRAFT: { label: 'Bản nháp', dot: '#85858D', bg: 'rgba(237,237,238,0.06)', color: 'var(--text-secondary)' },
      SCHEDULED: { label: 'Đã lên lịch', dot: '#5EA3E0', bg: 'rgba(94,163,224,0.12)', color: '#8EC5F5' },
      DISPLAY_ONLY: { label: 'Chờ mở bán', dot: '#A1A1AA', bg: 'rgba(237,237,238,0.07)', color: 'var(--text-body)' },
      ON_SALE: { label: 'Đang mở bán', dot: '#4CC38A', bg: 'rgba(76,195,138,0.12)', color: '#6BD4A2' },
      PAUSED: { label: 'Tạm dừng', dot: '#E08A1E', bg: 'rgba(224,138,30,0.13)', color: '#E9A246' },
      CLOSED: { label: 'Đã đóng', dot: '#EC6A6E', bg: 'rgba(229,72,77,0.12)', color: '#EC6A6E' },
      SOLD_OUT: { label: 'Hết vé', dot: '#EC6A6E', bg: 'rgba(229,72,77,0.14)', color: '#EC6A6E' }
    };
    const s = map[st] || { label: st, dot: '#A1A1AA', bg: 'rgba(237,237,238,0.07)', color: 'var(--text-body)' };
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 9px',
        borderRadius: 6,
        background: s.bg,
        color: s.color,
        fontWeight: 500,
        fontSize: '0.76rem',
        whiteSpace: 'nowrap',
        lineHeight: 1.4
      }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
        {s.label}
      </span>
    );
  };

  const renderTierChips = (post) => {
    const tiers = Array.isArray(post.priceTiers) && post.priceTiers.length > 0 ? post.priceTiers : null;
    if (!tiers) {
      return <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>{post.tierSummary}</div>;
    }
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
        {tiers.map((t, i) => {
          const disc = Number(t.discountPercent || 0);
          return (
            <span
              key={`${t.tierName}-${i}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '2px 8px',
                borderRadius: 5,
                background: 'var(--raised)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.75rem',
                color: 'var(--text-secondary)',
                whiteSpace: 'nowrap',
                fontVariantNumeric: 'tabular-nums'
              }}
            >
              <span style={{ color: 'var(--text-body)', fontWeight: 500 }}>{t.tierName}</span>
              <span>·</span>
              <span>{formatMoney(t.price)}</span>
              {disc > 0 && (
                <span style={{ color: 'var(--spotlight)', fontWeight: 600 }}>-{disc}%</span>
              )}
            </span>
          );
        })}
      </div>
    );
  };

  const quietBtnStyle = {
    height: 30,
    padding: '0 10px',
    borderRadius: 6,
    border: '1px solid var(--border-default)',
    background: 'var(--raised)',
    color: 'var(--text-body)',
    fontSize: '0.77rem',
    fontWeight: 500,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  };

  const renderRowActions = (p) => (
    <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
      <button
        type="button"
        style={{ ...quietBtnStyle, borderColor: 'rgba(224, 138, 30, 0.38)', color: 'var(--text-headline)' }}
        onClick={() => setSelectedPostForPriceAdjust(p)}
        title="Tăng giá, hạ giá hoặc áp dụng giảm giá phần trăm"
      >
        <Tag size={12} color="var(--spotlight)" /> Điều chỉnh giá
      </button>
      <button
        type="button"
        style={quietBtnStyle}
        onClick={() => openEditModal(p)}
        title="Chỉnh sửa bài đăng và khung giờ mở bán"
      >
        <Edit size={12} /> Sửa bài
      </button>
      {p.status === 'ON_SALE' && (
        <button
          type="button"
          style={{ ...quietBtnStyle, background: 'transparent', color: 'var(--text-secondary)' }}
          onClick={() => handleTogglePostStatus(p, 'PAUSED')}
          title="Tạm dừng bán vé"
        >
          Tạm dừng
        </button>
      )}
      {p.status === 'PAUSED' && (
        <button
          type="button"
          style={{ ...quietBtnStyle, background: 'transparent', color: 'var(--limelight)' }}
          onClick={() => handleTogglePostStatus(p, 'ON_SALE')}
          title="Mở bán trở lại"
        >
          Mở lại
        </button>
      )}
      {p.status !== 'CLOSED' && (
        <button
          type="button"
          style={{ ...quietBtnStyle, padding: '0 8px', background: 'transparent', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          onClick={() => handleTogglePostStatus(p, 'CLOSED')}
          title="Đóng bán vé sự kiện này"
        >
          Đóng
        </button>
      )}
    </div>
  );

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600, letterSpacing: '-0.01em' }}>
            {view === 'ticket-publish'
              ? 'Đăng bài bán vé'
              : view === 'ticket-management'
                ? 'Quản lý vé & điều chỉnh giá'
                : view === 'b2b-bulk-tickets'
                  ? 'Bán vé đoàn doanh nghiệp'
                  : 'Lịch đăng bán vé'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', margin: '4px 0 0' }}>
            Quản lý lịch mở bán, điều chỉnh giá niêm yết, khuyến mãi và theo dõi tồn kho vé theo thời gian thực · Thời gian giữ ghế: <strong style={{ color: 'var(--text-body)' }}>{seatHoldMinutes} phút</strong>
          </p>
        </div>
        <button className="btn outline" onClick={loadData} style={{ height: 34, padding: '0 14px', fontSize: '0.82rem', borderRadius: 8 }}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Làm mới
        </button>
      </div>

      {/* CẢNH BÁO TỰ ĐỘNG THÔNG MINH (THU GỌN GỌN GÀNG) */}
      {warnings.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--ground)',
              border: '1px solid var(--border-default)',
              borderLeft: '3px solid var(--spotlight)',
              fontSize: '0.83rem',
              color: 'var(--text-body)',
              flexWrap: 'wrap',
              gap: 10
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={16} color="var(--spotlight)" />
              <div>
                <strong style={{ color: 'var(--text-headline)' }}>{warnings.length} lưu ý lịch mở bán:</strong> Có sự kiện đã duyệt cần lên lịch bán vé hoặc trùng khung giờ mở bán.
              </div>
            </div>
            <button
              type="button"
              style={{ ...quietBtnStyle, height: 28, fontSize: '0.75rem' }}
              onClick={() => setShowAllWarnings(!showAllWarnings)}
            >
              {showAllWarnings ? 'Thu gọn' : `Xem chi tiết (${warnings.length})`}
            </button>
          </div>

          {showAllWarnings && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
              {warnings.map((w, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    background: 'var(--ground)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.81rem',
                    color: 'var(--text-secondary)'
                  }}
                >
                  <AlertTriangle size={14} color={w.severity === 'HIGH' ? 'var(--redlight)' : 'var(--spotlight)'} />
                  <div style={{ flex: 1 }}>{w.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ NHẮC VIỆC TRƯỚC GIỜ MỞ BÁN ═══ */}
      {reminders.length > 0 && (
        <div style={{ padding: '10px 14px', marginBottom: 16, borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: '0.82rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--text-headline)', whiteSpace: 'nowrap' }}>
            <Bell size={14} color="var(--daylight)" /> Sắp mở bán:
          </span>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', color: 'var(--text-secondary)' }}>
            {reminders.map((r, i) => (
              <span key={i}>
                <strong style={{ color: 'var(--text-body)' }}>{r.title.replace('Nhắc việc mở bán: ', '')}</strong> ({r.timeStr})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ═══ TAB 1: LỊCH ĐĂNG BÁN VÉ ═══ */}
      {(view === 'ticket-schedule' || view === 'dashboard') && (
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Hiển thị <strong style={{ color: 'var(--text-headline)' }}>{filteredPosts.length}</strong> bài đăng bán vé
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <select className="form-control" style={{ width: 176, height: 34, fontSize: '0.82rem', borderRadius: 8 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="ALL">Tất cả trạng thái</option>
                <option value="DRAFT">Bản nháp</option>
                <option value="SCHEDULED">Đã lên lịch</option>
                <option value="DISPLAY_ONLY">Chờ mở bán</option>
                <option value="ON_SALE">Đang mở bán</option>
                <option value="PAUSED">Tạm dừng</option>
                <option value="CLOSED">Đã đóng</option>
              </select>

              <div style={{ display: 'inline-flex', padding: 3, background: 'var(--ground)', border: '1px solid var(--border-subtle)', borderRadius: 8, gap: 2 }}>
                {[
                  { id: 'list', label: 'Danh sách', icon: FileText },
                  { id: 'timeline', label: 'Trục thời gian', icon: Clock },
                  { id: 'calendar', label: 'Tiến trình', icon: BarChart2 }
                ].map(tab => {
                  const IconComp = tab.icon;
                  const active = scheduleViewMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setScheduleViewMode(tab.id)}
                      style={{
                        height: 28,
                        padding: '0 10px',
                        borderRadius: 6,
                        border: 'none',
                        background: active ? 'var(--raised)' : 'transparent',
                        color: active ? 'var(--text-headline)' : 'var(--text-secondary)',
                        fontWeight: active ? 500 : 400,
                        fontSize: '0.78rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        cursor: 'pointer'
                      }}
                    >
                      <IconComp size={13} /> {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* DẠNG 1: BẢNG BIỂU THỜI GIAN TRỰC QUAN (TIMELINE SCHEDULE MATRIX) */}
          {scheduleViewMode === 'timeline' ? (
            <div className="placard" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--table-header-bg)', fontSize: '0.77rem' }}>
                      <th style={{ padding: '11px 16px', fontWeight: 500 }}>Sự kiện &amp; hạng vé</th>
                      <th style={{ padding: '11px 14px', fontWeight: 500, whiteSpace: 'nowrap' }}>Khung giờ bán</th>
                      <th style={{ padding: '11px 14px', fontWeight: 500, minWidth: 200 }}>Tiến độ mở bán</th>
                      <th style={{ padding: '11px 14px', fontWeight: 500, whiteSpace: 'nowrap' }}>Đã bán / Tổng</th>
                      <th style={{ padding: '11px 16px', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPosts.map(p => {
                      const pctSold = p.totalCapacity > 0 ? Math.round((p.soldQuantity / p.totalCapacity) * 100) : 0;
                      const matchEvt = events.find(e => String(e.id) === String(p.eventId));
                      const eventDateStr = matchEvt?.date || 'Chưa định';

                      return (
                        <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '14px 16px', minWidth: 240 }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)', fontSize: '0.9rem', lineHeight: 1.35 }}>{p.eventTitle}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                              {p.eventLocation || matchEvt?.location || 'Địa điểm đang cập nhật'} · Diễn ngày {eventDateStr}
                            </div>
                            {renderTierChips(p)}
                          </td>

                          <td style={{ padding: '14px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.78rem' }}>
                              <div>
                                <span style={{ color: 'var(--text-muted)', display: 'inline-block', width: 40 }}>Mở:</span>
                                <span style={{ color: 'var(--text-body)', fontWeight: 500 }}>{formatDateTime(p.saleStartDate)}</span>
                              </div>
                              <div>
                                <span style={{ color: 'var(--text-muted)', display: 'inline-block', width: 40 }}>Đóng:</span>
                                <span style={{ color: 'var(--text-secondary)' }}>{formatDateTime(p.saleEndDate)}</span>
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '14px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                {statusBadge(p.status)}
                                <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                  Giữ ghế {seatHoldMinutes}p
                                </span>
                              </div>
                              <div style={{ width: '100%', height: 6, background: 'var(--raised)', borderRadius: 3, overflow: 'hidden' }}>
                                <div
                                  style={{
                                    width: p.status === 'ON_SALE' ? '65%' : p.status === 'CLOSED' ? '100%' : '25%',
                                    height: '100%',
                                    background: p.status === 'ON_SALE' ? 'var(--limelight)' : p.status === 'PAUSED' ? 'var(--spotlight)' : p.status === 'CLOSED' ? 'var(--text-disabled)' : 'var(--daylight)',
                                    borderRadius: 3
                                  }}
                                />
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '14px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                              <span style={{ fontWeight: 600, color: 'var(--text-headline)', fontSize: '0.86rem' }}>
                                {Number(p.soldQuantity || 0).toLocaleString('vi-VN')} / {Number(p.totalCapacity || 0).toLocaleString('vi-VN')}
                              </span>
                              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>({pctSold}%)</span>
                            </div>
                            <div style={{ width: 110, height: 4, background: 'var(--raised)', borderRadius: 2, overflow: 'hidden', margin: '5px 0 4px' }}>
                              <div style={{ width: `${Math.min(100, pctSold)}%`, height: '100%', background: 'var(--limelight)' }} />
                            </div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                              Giữ {p.holdCount} · Hoàn {p.refundCount}
                            </div>
                          </td>

                          <td style={{ padding: '14px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {renderRowActions(p)}
                          </td>
                        </tr>
                      );
                    })}

                    {/* Các sự kiện đã duyệt nhưng chưa có lịch mở bán */}
                    {events.filter(e => (e.status === 'Approved' || e.status === 'Locked') && !ticketPosts.some(p => String(p.eventId) === String(e.id))).map(e => (
                      <tr key={`no-sched-${e.id}`} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-headline)', fontSize: '0.9rem' }}>{e.title}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                            {e.location || 'Địa điểm đang cập nhật'} · Diễn ngày {e.date || 'Chưa định'}
                          </div>
                        </td>
                        <td style={{ padding: '14px', color: 'var(--text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                          Chưa thiết lập lịch
                        </td>
                        <td style={{ padding: '14px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 9px', borderRadius: 6, background: 'rgba(224,138,30,0.12)', color: '#E9A246', fontSize: '0.76rem', fontWeight: 500, whiteSpace: 'nowrap' }}>
                            Chờ lên lịch mở bán
                          </span>
                        </td>
                        <td style={{ padding: '14px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                          0 / {(Number(e.guestCount) || Number(e.venueCapacity) || 1000).toLocaleString('vi-VN')}
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            className="btn"
                            style={{ height: 30, padding: '0 12px', fontSize: '0.78rem', borderRadius: 6 }}
                            onClick={() => handleSelectEventForPublish(e.id)}
                          >
                            Lên lịch bán vé
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : scheduleViewMode === 'calendar' ? (
            /* DẠNG 2: XEM TIẾN TRÌNH LỊCH */
            <div className="placard" style={{ padding: 18 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {filteredPosts.map(p => {
                  const pctSold = p.totalCapacity > 0 ? Math.round((p.soldQuantity / p.totalCapacity) * 100) : 0;
                  return (
                    <div key={p.id} style={{ padding: '14px 16px', background: 'var(--ground)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-headline)' }}>{p.eventTitle}</div>
                          {renderTierChips(p)}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {statusBadge(p.status)}
                          {renderRowActions(p)}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.78rem', color: 'var(--text-secondary)', flexWrap: 'wrap', fontVariantNumeric: 'tabular-nums' }}>
                        <span>Đăng: {formatDateTime(p.publishDate)}</span>
                        <ArrowRight size={13} color="var(--text-muted)" />
                        <span>Mở bán: <strong style={{ color: 'var(--text-body)' }}>{formatDateTime(p.saleStartDate)}</strong></span>
                        <ArrowRight size={13} color="var(--text-muted)" />
                        <span>Đóng bán: {formatDateTime(p.saleEndDate)}</span>
                      </div>

                      <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12, fontVariantNumeric: 'tabular-nums' }}>
                        <div style={{ flex: 1, height: 6, background: 'var(--raised)', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, pctSold)}%`, height: '100%', background: 'var(--spotlight)' }} />
                        </div>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {Number(p.soldQuantity || 0).toLocaleString('vi-VN')} / {Number(p.totalCapacity || 0).toLocaleString('vi-VN')} vé ({pctSold}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* DẠNG 3: BẢNG DANH SÁCH GỌN GÀNG */
            <div className="placard" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--table-header-bg)', fontSize: '0.77rem' }}>
                      <th style={{ padding: '11px 16px', fontWeight: 500 }}>Sự kiện &amp; hạng vé</th>
                      <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Ngày đăng</th>
                      <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Mở bán</th>
                      <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Đóng bán</th>
                      <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Trạng thái</th>
                      <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Đã bán / Tổng</th>
                      <th style={{ padding: '11px 16px', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPosts.map(p => {
                      const pubDt = splitDateTime(p.publishDate);
                      const startDt = splitDateTime(p.saleStartDate);
                      const endDt = splitDateTime(p.saleEndDate);
                      return (
                        <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '14px 16px', minWidth: 240 }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)', lineHeight: 1.35 }}>{p.eventTitle}</div>
                            {renderTierChips(p)}
                          </td>
                          <td style={{ padding: '14px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                            <div style={{ color: 'var(--text-body)', fontSize: '0.81rem' }}>{pubDt.date}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>{pubDt.time}</div>
                          </td>
                          <td style={{ padding: '14px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                            <div style={{ color: 'var(--text-headline)', fontWeight: 500, fontSize: '0.81rem' }}>{startDt.date}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>{startDt.time}</div>
                          </td>
                          <td style={{ padding: '14px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                            <div style={{ color: 'var(--text-body)', fontSize: '0.81rem' }}>{endDt.date}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>{endDt.time}</div>
                          </td>
                          <td style={{ padding: '14px 12px', whiteSpace: 'nowrap' }}>{statusBadge(p.status)}</td>
                          <td style={{ padding: '14px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>
                              {Number(p.soldQuantity || 0).toLocaleString('vi-VN')} / {Number(p.totalCapacity || 0).toLocaleString('vi-VN')}
                            </div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 2 }}>
                              Giữ {p.holdCount} · Hoàn {p.refundCount}
                            </div>
                          </td>
                          <td style={{ padding: '14px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {renderRowActions(p)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14, marginBottom: 20 }}>
            {[
              { label: 'Tổng vé đã bán', val: ticketPosts.reduce((s, p) => s + (p.soldQuantity || 0), 0), sub: 'Đơn đã thanh toán & xuất vé', color: 'var(--text-headline)' },
              { label: `Đang giữ ghế (${seatHoldMinutes} phút)`, val: ticketPosts.reduce((s, p) => s + (p.holdCount || 0), 0), sub: 'Phiên chờ chuyển khoản', color: 'var(--daylight)' },
              { label: 'Vé đã soát vào cổng', val: ticketPosts.reduce((s, p) => s + (p.scannedCount || 0), 0), sub: 'Quét QR tại hiện trường', color: 'var(--limelight)' },
              { label: 'Vé đã hủy / hoàn', val: ticketPosts.reduce((s, p) => s + (p.refundCount || 0), 0), sub: 'Theo chính sách hoàn vé', color: 'var(--text-secondary)' }
            ].map((m, i) => (
              <div key={i} className="placard" style={{ padding: '16px 18px' }}>
                <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)' }}>{m.label}</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 600, color: m.color, margin: '6px 0 4px', fontVariantNumeric: 'tabular-nums' }}>
                  {Number(m.val || 0).toLocaleString('vi-VN')}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{m.sub}</div>
              </div>
            ))}
          </div>

          <div className="placard" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-headline)' }}>Kho vé &amp; bảng giá theo sự kiện</div>
              <span style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                Tăng giá, hạ giá niêm yết hoặc áp dụng giảm giá phần trăm trực tiếp cho từng sự kiện
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--table-header-bg)', fontSize: '0.77rem' }}>
                    <th style={{ padding: '11px 16px', fontWeight: 500 }}>Sự kiện</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500 }}>Hạng vé &amp; giá bán</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Sức chứa</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Đã bán</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Còn lại</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Lấp đầy</th>
                    <th style={{ padding: '11px 16px', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {ticketPosts.map(p => {
                    const rem = Math.max(0, p.totalCapacity - p.soldQuantity);
                    const fillPct = p.totalCapacity > 0 ? Math.round((p.soldQuantity / p.totalCapacity) * 100) : 0;
                    return (
                      <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '13px 16px', fontWeight: 600, color: 'var(--text-headline)' }}>{p.eventTitle}</td>
                        <td style={{ padding: '13px 12px' }}>{renderTierChips(p)}</td>
                        <td style={{ padding: '13px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{Number(p.totalCapacity || 0).toLocaleString('vi-VN')}</td>
                        <td style={{ padding: '13px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: 'var(--limelight)', fontWeight: 600 }}>{Number(p.soldQuantity || 0).toLocaleString('vi-VN')}</td>
                        <td style={{ padding: '13px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: 'var(--text-body)' }}>{Number(rem).toLocaleString('vi-VN')}</td>
                        <td style={{ padding: '13px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{fillPct}%</span>
                        </td>
                        <td style={{ padding: '13px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            style={{ ...quietBtnStyle, borderColor: 'rgba(224, 138, 30, 0.38)', color: 'var(--text-headline)' }}
                            onClick={() => setSelectedPostForPriceAdjust(p)}
                          >
                            <Tag size={12} color="var(--spotlight)" /> Điều chỉnh giá
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══ TAB 4: BÁN VÉ ĐOÀN B2B ═══ */}
      {(view === 'b2b-bulk-tickets') && (
        <div className="curtain-reveal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Danh sách đơn đặt vé đoàn doanh nghiệp và mức chiết khấu áp dụng
            </div>
            <button className="btn" onClick={() => setShowBulkModal(true)} style={{ height: 34, padding: '0 14px', fontSize: '0.82rem', borderRadius: 8 }}>
              <PlusCircle size={15} /> Tạo đơn vé đoàn
            </button>
          </div>

          <div className="placard" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--table-header-bg)', fontSize: '0.77rem' }}>
                    <th style={{ padding: '11px 16px', fontWeight: 500, whiteSpace: 'nowrap' }}>Mã đơn</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500 }}>Doanh nghiệp</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500 }}>Sự kiện &amp; hạng vé</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Số lượng</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Chiết khấu</th>
                    <th style={{ padding: '11px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Tổng thanh toán</th>
                    <th style={{ padding: '11px 16px', fontWeight: 500, whiteSpace: 'nowrap' }}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {bulkOrders.map(b => (
                    <tr key={b.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '13px 16px', fontWeight: 500, fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{b.id}</td>
                      <td style={{ padding: '13px 12px', fontWeight: 600, color: 'var(--text-headline)' }}>{b.clientName}</td>
                      <td style={{ padding: '13px 12px' }}>
                        <div style={{ color: 'var(--text-body)' }}>{b.eventName}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{b.tierName}</div>
                      </td>
                      <td style={{ padding: '13px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{b.quantity} vé</td>
                      <td style={{ padding: '13px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: 'var(--spotlight)', fontWeight: 500 }}>-{b.discountPercent}%</td>
                      <td style={{ padding: '13px 12px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: 'var(--text-headline)' }}>{formatMoney(b.totalAmount)}</td>
                      <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
                        {statusBadge(b.status === 'PAID' ? 'ON_SALE' : 'PAUSED')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal Tạo Vé Đoàn B2B */}
          {showBulkModal && (
            <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
              <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 520, padding: 24, borderRadius: 12 }}>
                <h3 style={{ margin: '0 0 16px', fontSize: '1.08rem', fontWeight: 600 }}>Tạo đơn đặt vé đoàn doanh nghiệp</h3>
                <form onSubmit={handleCreateBulkOrder}>
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Tên doanh nghiệp / khách đoàn *</label>
                    <input
                      className="form-control"
                      placeholder="Ví dụ: Tập đoàn FPT, Viettel Telecom..."
                      value={newBulk.clientName}
                      onChange={e => setNewBulk({ ...newBulk, clientName: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Sự kiện *</label>
                    <select
                      className="form-control"
                      value={newBulk.eventId}
                      onChange={e => setNewBulk({ ...newBulk, eventId: e.target.value })}
                      required
                    >
                      <option value="">Chọn sự kiện</option>
                      {events.filter(e => e.status === 'Approved').map(e => (
                        <option key={e.id} value={e.id}>{e.title}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <div className="form-group">
                      <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Số lượng vé (tối thiểu 10) *</label>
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
                      <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Đơn giá vé (₫) *</label>
                      <input
                        type="number"
                        className="form-control"
                        value={newBulk.unitPrice}
                        onChange={e => setNewBulk({ ...newBulk, unitPrice: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 18 }}>
                    <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Chiết khấu vé đoàn (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      className="form-control"
                      value={newBulk.discountPercent}
                      onChange={e => setNewBulk({ ...newBulk, discountPercent: e.target.value })}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button type="button" className="btn outline" onClick={() => setShowBulkModal(false)} style={{ height: 34, padding: '0 14px', fontSize: '0.82rem', borderRadius: 8 }}>Hủy</button>
                    <button type="submit" className="btn" style={{ height: 34, padding: '0 16px', fontSize: '0.82rem', borderRadius: 8 }}>Xuất đơn vé đoàn</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ NHẬT KÝ THAO TÁC BÁN VÉ (AUDIT LOG) ═══ */}
      <div className="placard" style={{ marginTop: 20, padding: '16px 18px' }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
          <History size={15} color="var(--text-muted)" /> Nhật ký thao tác bán vé gần đây
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {auditLogs.slice(0, 5).map(l => (
            <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, padding: '9px 12px', background: 'var(--ground)', border: '1px solid var(--border-subtle)', borderRadius: 8, fontSize: '0.8rem' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ color: 'var(--text-body)' }}>
                  <strong style={{ color: 'var(--text-headline)' }}>{l.actorName}</strong> · {l.action} — <strong style={{ color: 'var(--text-headline)' }}>{l.target}</strong>
                </div>
                <div style={{ color: 'var(--text-muted)', marginTop: 3, fontSize: '0.76rem' }}>
                  Lý do: {l.reason} · {l.oldValue} → {l.newValue}
                </div>
              </div>
              <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap', fontSize: '0.75rem', fontVariantNumeric: 'tabular-nums' }}>
                {formatDateTime(l.timestamp)}
              </span>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                    Chỉnh sửa bài đăng bán vé — {selectedPostForEdit.eventTitle}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Mã bài đăng: <code style={{ fontFamily: 'var(--font-mono)' }}>{selectedPostForEdit.id}</code> · Đã bán: <strong>{Number(selectedPostForEdit.soldQuantity || 0).toLocaleString('vi-VN')} vé</strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn outline"
                  style={{ height: 32, padding: '0 12px', fontSize: '0.8rem', borderRadius: 8 }}
                  onClick={() => setSelectedPostForEdit(null)}
                >
                  Đóng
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
