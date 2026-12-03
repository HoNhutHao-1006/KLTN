import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles, X, Send, Bot, PhoneCall, FileText, CheckCircle2,
  AlertCircle, Minimize2, Maximize2, RotateCcw, Copy, Check,
  ArrowRight, TrendingUp, Calendar, ShieldCheck, CreditCard, Layers
} from 'lucide-react';
import {
  isDemoPartnerAccount,
  getPartnerEvents,
  getPartnerContracts,
  getPartnerMilestones,
  getPartnerPendingActions
} from './partnerDataService';
import { fetchGraphQL } from '../../api/axiosClient';

// Bộ chuyển đổi Markdown gọn nhẹ (**in đậm**, *nghiêng*, danh sách dòng)
function renderFormattedText(text = '') {
  if (!text) return null;
  const lines = String(text).split('\n');
  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    const isBullet = trimmed.startsWith('•') || trimmed.startsWith('- ');
    const parts = [];
    let remaining = line;
    let keyIdx = 0;

    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let lastIndex = 0;
    let match;
    while ((match = tokenRegex.exec(remaining)) !== null) {
      if (match.index > lastIndex) {
        parts.push(remaining.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={`b-${lineIdx}-${keyIdx++}`} style={{ fontWeight: 800, color: 'var(--text-headline)' }}>
            {token.slice(2, -2)}
          </strong>
        );
      } else {
        parts.push(
          <em key={`i-${lineIdx}-${keyIdx++}`} style={{ opacity: 0.92 }}>
            {token.slice(1, -1)}
          </em>
        );
      }
      lastIndex = match.index + token.length;
    }
    if (lastIndex < remaining.length) {
      parts.push(remaining.slice(lastIndex));
    }

    return (
      <div
        key={lineIdx}
        style={{
          marginTop: lineIdx === 0 ? 0 : trimmed === '' ? 6 : 3,
          paddingLeft: isBullet ? 4 : 0,
          lineHeight: 1.52
        }}
      >
        {parts}
      </div>
    );
  });
}

// Trích xuất ngân sách & số khách từ câu hỏi tiếng Việt (VD: "350 triệu", "1.5 tỷ", "1200 khách")
function parseBudgetAndGuestsFromText(query = '', fallbackBudget = 300000000, fallbackGuests = 500) {
  const q = query.toLowerCase();
  let budget = fallbackBudget;
  let guests = fallbackGuests;

  const tyMatch = q.match(/(\d+(?:[.,]\d+)?)\s*(?:tỷ|ty|tỉ)/);
  const trieuMatch = q.match(/(\d+(?:[.,]\d+)?)\s*(?:triệu|tr\b|trieu)/);
  if (tyMatch) {
    budget = Math.round(parseFloat(tyMatch[1].replace(',', '.')) * 1_000_000_000);
  } else if (trieuMatch) {
    budget = Math.round(parseFloat(trieuMatch[1].replace(',', '.')) * 1_000_000);
  }

  const guestMatch = q.match(/(\d+(?:[.,]\d+)?)\s*(?:khách|người|chỗ|vé|khán giả)/);
  if (guestMatch) {
    const rawNum = guestMatch[1].replace(/\./g, '').replace(',', '');
    const parsedG = parseInt(rawNum, 10);
    if (parsedG > 0) guests = parsedG;
  }

  return { budget, guests };
}

export default function PartnerFloatingAICopilot({
  currentUser,
  currentView = 'dashboard',
  onNavigate,
  embedded = false
}) {
  const [isOpen, setIsOpen] = useState(embedded);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);

  const [dbEvents, setDbEvents] = useState([]);
  const [pendingClientPlans, setPendingClientPlans] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const isDemo = isDemoPartnerAccount(currentUser);
  const localPartnerEvents = useMemo(() => getPartnerEvents(currentUser) || [], [currentUser]);
  const partnerContracts = useMemo(() => getPartnerContracts(currentUser) || [], [currentUser]);

  // Nạp dữ liệu thực tế từ Backend (Kế hoạch chờ duyệt Stage 3 + Sự kiện hệ thống)
  useEffect(() => {
    let mounted = true;
    const fetchLiveContext = async () => {
      try {
        const [plansRes, eventsRes] = await Promise.all([
          fetchGraphQL(`query {
            getMyClientPlans {
              id eventId eventTitle title status totalBudget reviewNote
            }
          }`).catch(() => null),
          fetchGraphQL(`query {
            getAllEvents(page: 1, limit: 30) {
              id title date location status lifecycleStatus ticketsSold totalTicketCapacity venueCapacity customerId
            }
          }`).catch(() => null)
        ]);

        if (!mounted) return;
        const plans = plansRes?.getMyClientPlans || [];
        setPendingClientPlans(plans.filter(p => p.status === 'PLAN_SENT_CLIENT'));

        const allEvs = eventsRes?.getAllEvents || [];
        const myId = String(currentUser?.id || currentUser?._id || '');
        const related = allEvs.filter(ev =>
          (myId && String(ev.customerId || '') === myId) ||
          plans.some(p => p.eventId === ev.id) ||
          localPartnerEvents.some(le => le.id === ev.id || (le.title && ev.title && le.title.toLowerCase() === ev.title.toLowerCase()))
        );
        setDbEvents(related);
      } catch (_) {}
    };

    if (currentUser) fetchLiveContext();
    return () => { mounted = false; };
  }, [currentUser, localPartnerEvents]);

  // Hợp nhất danh sách dự án sự kiện của đối tác
  const allProjects = useMemo(() => {
    const map = new Map();
    localPartnerEvents.forEach(e => {
      if (e?.id) map.set(String(e.id), { ...e });
    });
    dbEvents.forEach(ev => {
      const prev = map.get(String(ev.id)) || {};
      const cap = ev.totalTicketCapacity || ev.venueCapacity || prev.totalTickets || 0;
      const sold = ev.ticketsSold ?? prev.ticketsSold ?? 0;
      map.set(String(ev.id), {
        ...prev,
        id: ev.id,
        title: ev.title || prev.title,
        date: ev.date || prev.date,
        venue: ev.location || prev.venue || 'Địa điểm sự kiện',
        ticketsSold: sold,
        totalTickets: cap,
        progress: prev.progress ?? (ev.status === 'COMPLETED' ? 100 : ev.status === 'Approved' ? 75 : 45),
        statusText: prev.statusText || ev.lifecycleStatus || ev.status || 'Đang triển khai',
        budget: prev.budget || 350000000
      });
    });
    return Array.from(map.values());
  }, [localPartnerEvents, dbEvents]);

  useEffect(() => {
    if (!selectedProjectId && allProjects.length > 0) {
      setSelectedProjectId(String(allProjects[0].id));
    }
  }, [allProjects, selectedProjectId]);

  const activeProject = useMemo(
    () => allProjects.find(p => String(p.id) === String(selectedProjectId)) || allProjects[0] || null,
    [allProjects, selectedProjectId]
  );

  const pendingActions = useMemo(
    () => getPartnerPendingActions(currentUser, allProjects) || [],
    [currentUser, allProjects]
  );

  const urgentCount = pendingClientPlans.length + pendingActions.filter(a => a.urgent).length;
  const hasEvents = isDemo || allProjects.length > 0;

  const buildWelcomeMessage = () => {
    const partnerLabel = currentUser?.companyName || currentUser?.fullname || currentUser?.username || 'Quý Đối tác';
    if (pendingClientPlans.length > 0) {
      const firstPlan = pendingClientPlans[0];
      return {
        sender: 'ai',
        text: `Xin chào **${partnerLabel}**! Em là **Lumina B2B Copilot**.\nHiện có **${pendingClientPlans.length} Hồ sơ Kế hoạch (Stage 3)** đang chờ anh/chị phê duyệt (*${firstPlan.eventTitle || firstPlan.title}*).\n\nAnh/chị muốn kiểm tra dự toán, tiến độ mốc, doanh thu vé hay lập báo giá AI mới ạ?`,
        time: 'Vừa xong',
        actions: [
          { label: '🛡️ Duyệt kế hoạch Stage 3', view: 'dashboard' },
          { label: '💳 Xem Hợp đồng & Thanh toán', view: 'contracts' }
        ]
      };
    }
    if (hasEvents && activeProject) {
      return {
        sender: 'ai',
        text: `Xin chào **${partnerLabel}**! Em là **Lumina B2B Copilot** 🤖.\nEm đang kết nối trực tiếp với dự án **${activeProject.title}** (${activeProject.progress || 0}% tiến độ).\n\nAnh/chị có thể hỏi em về lịch thanh toán hợp đồng, kiểm tra mốc rủi ro, đối soát vé thời gian thực hoặc ước tính ngân sách 3 phương án!`,
        time: 'Vừa xong',
        actions: [
          { label: '📈 Xem Tiến độ & Mốc', view: 'milestones' },
          { label: '📊 Đối soát Doanh thu vé', view: 'revenue-settlement' }
        ]
      };
    }
    return {
      sender: 'ai',
      text: `Xin chào **${partnerLabel}**! Em là **Lumina B2B Copilot** 🤖.\nTài khoản của anh/chị hiện chưa có dự án đang chạy. Anh/chị có thể nhờ em **ước tính nhanh 3 gói báo giá** (VD: *"Báo giá concert 1500 khách ngân sách 400 triệu"*) hoặc mở trình tạo RFP tự động ngay bên dưới!`,
      time: 'Vừa xong',
      actions: [
        { label: '✨ Tạo Yêu Cầu RFP Bằng AI', view: 'ai-create-request' }
      ]
    };
  };

  const [messages, setMessages] = useState(() => [buildWelcomeMessage()]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen || embedded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, embedded, isTyping]);

  const getContextLabel = () => {
    switch (currentView) {
      case 'dashboard': return 'Trang Tổng Quan';
      case 'ai-create-request':
      case 'proposals': return 'Tạo Yêu Cầu RFP (AI)';
      case 'quotations': return 'Báo Giá 3 Phương Án';
      case 'contracts': return 'Hợp Đồng & Thanh Toán';
      case 'milestones':
      case 'event-progress': return 'Tiến Độ & Mốc Triển Khai';
      case 'revenue-settlement':
      case 'my-revenue': return 'Doanh Thu & Đối Soát';
      case 'payment-account':
      case 'sepay-account': return 'Tài Khoản Nhận Tiền SePay';
      case 'live-event-day': return 'Trực Tiếp Ngày Sự Kiện';
      case 'ai-chat': return 'Không Gian Cố Vấn Chuyên Sâu';
      default: return 'Cổng Đối Tác B2B';
    }
  };

  // Gợi ý câu hỏi thông minh thay đổi linh hoạt theo trang đang đứng & trạng thái dự án
  const quickPrompts = useMemo(() => {
    if (!hasEvents) {
      return [
        'Báo giá sự kiện 500 khách ngân sách 300 triệu',
        'Quy trình tổ chức sự kiện B2B gồm mấy bước?',
        'Hướng dẫn tạo yêu cầu RFP tự động'
      ];
    }
    if (currentView === 'contracts') {
      return [
        'Tóm tắt lịch thanh toán hợp đồng',
        'Khoản đặt cọc / đợt tiếp theo là bao nhiêu?',
        'Thủ tục xuất hóa đơn VAT & nghiệm thu'
      ];
    }
    if (currentView === 'revenue-settlement' || currentView === 'my-revenue') {
      return [
        'Doanh thu bán vé & thực nhận hiện tại?',
        'Phí nền tảng & đối soát SePay tính thế nào?',
        'Kiểm tra tài khoản ngân hàng nhận tiền'
      ];
    }
    if (currentView === 'milestones' || currentView === 'event-progress') {
      return [
        'Có mốc triển khai nào đang trễ hoặc rủi ro?',
        'Tiến độ tổng thể dự án hiện đạt bao nhiêu %?',
        'Phương án dự phòng kỹ thuật ngày D-Day'
      ];
    }
    return [
      'Tổng quan sức khỏe dự án của tôi',
      'Kiểm tra lịch thanh toán hợp đồng',
      'Doanh thu bán vé hiện tại?',
      'Báo giá mở rộng 1000 khách 500 triệu'
    ];
  }, [hasEvents, currentView]);

  const handleResetChat = () => {
    setMessages([buildWelcomeMessage()]);
  };

  const handleCopyMessage = (text, idx) => {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleNavigateAction = (targetView) => {
    if (onNavigate && targetView) {
      onNavigate(targetView);
      if (!embedded && window.innerWidth < 768) {
        setIsOpen(false);
      }
    }
  };

  // Bộ suy luận B2B lai: Kết hợp dữ liệu thực của Đối tác + GraphQL Pricing AI + LLM Grounding
  const handleSend = async (customText) => {
    const query = (customText || input || '').trim();
    if (!query || isTyping) return;

    const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const userMsg = { sender: 'user', text: query, time: nowTime };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!customText) setInput('');
    setIsTyping(true);

    const q = query.toLowerCase();

    try {
      // 1. NHÁNH TÍNH BÁO GIÁ ĐỘNG B2B (GỌI GRAPHQL PRICING ENGINE THẬT)
      if (
        (q.includes('báo giá') || q.includes('ước tính') || q.includes('chi phí') || q.includes('ngân sách') || q.includes('gói')) &&
        (/\d/.test(q) || !hasEvents || currentView === 'quotations')
      ) {
        const { budget, guests } = parseBudgetAndGuestsFromText(
          query,
          activeProject?.budget || 300000000,
          activeProject?.totalTickets || 500
        );
        const res = await fetchGraphQL(`query GetPricing($budget: Float, $guestCount: Int) {
          generateB2BPricingProposal(budget: $budget, guestCount: $guestCount) {
            clientBudget recommendedTier strategyNote
            options { tier name totalPrice includedServices salesPitch }
          }
        }`, { budget, guestCount: guests }).catch(() => null);

        const pricing = res?.generateB2BPricingProposal;
        if (pricing?.options?.length) {
          const lines = pricing.options.map(opt =>
            `• **${opt.name} (${opt.tier})**: **${Number(opt.totalPrice || 0).toLocaleString('vi-VN')} ₫** — ${opt.includedServices?.slice(0, 3).join(', ')}`
          ).join('\n');

          setMessages(prev => [...prev, {
            sender: 'ai',
            text: `💰 **Đề Xuất 3 Phương Án Ngân Sách B2B (${guests.toLocaleString('vi-VN')} khách — Mốc ${(budget).toLocaleString('vi-VN')} ₫):**\n${lines}\n\n💡 *Khuyến nghị tối ưu:* Gói **${pricing.recommendedTier}** — ${pricing.strategyNote}`,
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            actions: [
              { label: '✨ Tạo RFP với cấu hình này', view: 'ai-create-request' },
              { label: '📑 Mở Bảng Báo Giá 3 Phương Án', view: 'quotations' }
            ]
          }]);
          setIsTyping(false);
          return;
        }
      }

      // 2. NHÁNH TỔNG QUAN SỨC KHỎE DỰ ÁN / KẾ HOẠCH CHỜ DUYỆT
      if (q.includes('tổng quan') || q.includes('sức khỏe') || q.includes('tình hình') || q.includes('duyệt kế hoạch') || q.includes('stage 3')) {
        if (!hasEvents && pendingClientPlans.length === 0) {
          setMessages(prev => [...prev, {
            sender: 'ai',
            text: `📋 Hiện tại tài khoản của anh/chị chưa có dự án sự kiện đang vận hành.\n• Bước 1: Tạo **Yêu cầu RFP** (chỉ mất ~60 giây với AI điền tự động).\n• Bước 2: Nhận **3 phương án báo giá** & ký hợp đồng điện tử.\n• Bước 3: Theo dõi tiến độ WBS, sơ đồ ghế 2D/3D và doanh thu vé trực tuyến.`,
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            actions: [{ label: '🚀 Bắt đầu tạo RFP ngay', view: 'ai-create-request' }]
          }]);
          setIsTyping(false);
          return;
        }

        const proj = activeProject;
        const contract = partnerContracts.find(c => c.eventId === proj?.id) || partnerContracts[0];
        const sold = proj?.ticketsSold || 0;
        const totalCap = proj?.totalTickets || 0;
        const fillRate = totalCap > 0 ? ((sold / totalCap) * 100).toFixed(1) : '0.0';

        let summaryText = `📊 **Báo Cáo Nhanh Dự Án: ${proj?.title || 'Sự kiện đối tác'}**\n` +
          `• **Trạng thái & Tiến độ:** ${proj?.statusText || 'Đang triển khai'} (**${proj?.progress || 0}%**)\n` +
          `• **Ngày & Địa điểm:** ${proj?.date || 'Đang cập nhật'} — ${proj?.venue || 'TP.HCM'}\n` +
          `• ** Lấp đầy vé:** **${sold.toLocaleString('vi-VN')} / ${totalCap.toLocaleString('vi-VN')} vé** (${fillRate}%)\n` +
          (contract
            ? `• **Hợp đồng (${contract.id}):** Tổng giá trị **${Number(contract.totalAmount || 0).toLocaleString('vi-VN')} ₫** — Đã thanh toán **${Number(contract.totalPaid || 0).toLocaleString('vi-VN')} ₫**`
            : `• **Ngân sách dự kiến:** **${Number(proj?.budget || 0).toLocaleString('vi-VN')} ₫**`);

        if (pendingClientPlans.length > 0) {
          summaryText += `\n\n⚠️ **Cần thao tác ngay:** Có **${pendingClientPlans.length} Hồ sơ Kế hoạch Tổ chức (Stage 3)** đang chờ anh/chị phê duyệt để mở khóa triển khai!`;
        }

        setMessages(prev => [...prev, {
          sender: 'ai',
          text: summaryText,
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          kpi: totalCap > 0 ? {
            title: 'Tỷ lệ tiêu thụ vé trực tuyến',
            valueText: `${sold.toLocaleString('vi-VN')} / ${totalCap.toLocaleString('vi-VN')} vé (${fillRate}%)`,
            percent: Math.min(100, Math.round((sold / totalCap) * 100))
          } : null,
          actions: [
            ...(pendingClientPlans.length > 0 ? [{ label: '🛡️ Duyệt Kế Hoạch Stage 3', view: 'dashboard' }] : []),
            { label: '📈 Xem Tiến Độ Mốc', view: 'milestones' },
            { label: '📊 Xem Doanh Thu Vé', view: 'revenue-settlement' }
          ]
        }]);
        setIsTyping(false);
        return;
      }

      // 3. NHÁNH HỢP ĐỒNG, ĐẶT CỌC & LỊCH THANH TOÁN
      if (q.includes('thanh toán') || q.includes('hợp đồng') || q.includes('đặt cọc') || q.includes('đợt') || q.includes('hóa đơn') || q.includes('vat')) {
        const contract = partnerContracts.find(c => c.eventId === activeProject?.id) || partnerContracts[0];
        if (contract) {
          const scheduleLines = (contract.paymentSchedule || []).map(s => {
            const stIcon = s.status === 'PAID' ? '✅ Đã tất toán' : '⏳ Đến hạn ' + (s.dueDate || '');
            return `• **Đợt ${s.installment}:** ${Number(s.amount || 0).toLocaleString('vi-VN')} ₫ — *${stIcon}*`;
          }).join('\n');

          const remaining = Number(contract.remainingDebt ?? Math.max(0, (contract.totalAmount || 0) - (contract.totalPaid || 0)));
          setMessages(prev => [...prev, {
            sender: 'ai',
            text: `📄 **Dẫn Chứng Hợp Đồng #${contract.id} (${contract.title}):**\n` +
              `• **Tổng giá trị (gồm VAT):** **${Number(contract.totalAmount || 0).toLocaleString('vi-VN')} ₫**\n` +
              `• **Đã thanh toán:** **${Number(contract.totalPaid || 0).toLocaleString('vi-VN')} ₫** | **Còn lại:** **${remaining.toLocaleString('vi-VN')} ₫**\n` +
              (scheduleLines ? `\n**Lộ trình thanh toán:**\n${scheduleLines}` : '') +
              `\n\n📌 Mọi chứng từ biên lai và hóa đơn GTGT điện tử đều có thể tải trực tiếp dưới dạng bản in dấu đỏ tại phân hệ Hợp đồng.`,
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            actions: [
              { label: '💳 Mở Hợp Đồng & Thanh Toán', view: 'contracts' },
              { label: '🏦 Cấu Hình Tài Khoản SePay', view: 'payment-account' }
            ]
          }]);
          setIsTyping(false);
          return;
        }
      }

      // 4. NHÁNH TIẾN ĐỘ, MỐC TRIỂN KHAI & RỦI RO
      if (q.includes('trễ') || q.includes('mốc') || q.includes('tiến độ') || q.includes('rủi ro') || q.includes('timeline')) {
        if (activeProject) {
          const milestones = getPartnerMilestones(currentUser, activeProject.id) || [];
          const doneCount = milestones.filter(m => m.status === 'COMPLETED' || m.status === 'DONE').length;
          const delayedOrPending = milestones.filter(m => m.status !== 'COMPLETED' && m.status !== 'DONE');

          const highlight = delayedOrPending.length > 0
            ? delayedOrPending.slice(0, 3).map(m => `• **${m.title || m.name}** (${m.dueDate || m.date || 'Sắp tới'}): *${m.statusLabel || m.desc || 'Đang thực thi'}*`).join('\n')
            : `• Toàn bộ các mốc chuẩn bị chính đã hoàn thành đúng tiến độ cam kết!`;

          setMessages(prev => [...prev, {
            sender: 'ai',
            text: `⏱️ **Theo Dõi Tiến Độ Vận Hành — ${activeProject.title}:**\n` +
              `• **Tiến độ tổng thể:** **${activeProject.progress || 0}%** (${doneCount}/${milestones.length || doneCount} mốc hoàn tất)\n` +
              `• **Mốc trọng tâm tiếp theo:** *${activeProject.nextMilestone || 'Nghiệm thu kỹ thuật sân khấu'}*\n\n` +
              `**Chi tiết các hạng mục cần lưu ý:**\n${highlight}`,
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            kpi: {
              title: 'Tiến độ hoàn thành các mốc dự án',
              valueText: `${activeProject.progress || 0}% hoàn tất`,
              percent: activeProject.progress || 0
            },
            actions: [
              { label: '📈 Mở Tiến Độ & Duyệt Mốc', view: 'milestones' },
              { label: '⚡ Gửi Yêu Cầu Điều Chỉnh', view: 'change-requests' }
            ]
          }]);
          setIsTyping(false);
          return;
        }
      }

      // 5. NHÁNH DOANH THU BÁN VÉ, ĐỐI SOÁT & SEPAY
      if (q.includes('doanh thu') || q.includes('vé') || q.includes('đối soát') || q.includes('sepay') || q.includes('ngân hàng')) {
        if (activeProject) {
          const sold = Number(activeProject.ticketsSold || (isDemo ? 1450 : 0));
          const cap = Number(activeProject.totalTickets || (isDemo ? 1500 : 0));
          const gross = isDemo && activeProject.id === 'ev-1' ? 1850000000 : sold * 10000;
          const netPartner = Math.round(gross * 0.9);
          const ratePct = cap > 0 ? Math.min(100, Math.round((sold / cap) * 100)) : 0;

          setMessages(prev => [...prev, {
            sender: 'ai',
            text: `📊 **Số Liệu Bán Vé & Đối Soát — ${activeProject.title}:**\n` +
              `• **Sản lượng vé tiêu thụ:** **${sold.toLocaleString('vi-VN')} / ${cap.toLocaleString('vi-VN')} vé** (${ratePct}% công suất)\n` +
              `• **Tổng doanh thu vé gộp:** **${gross.toLocaleString('vi-VN')} ₫**\n` +
              `• **Đối tác thực nhận dự kiến (90%):** **${netPartner.toLocaleString('vi-VN')} ₫** *(sau phí vận hành nền tảng 10%)*\n` +
              `• **Cổng thanh toán:** VietQR tự động xác nhận qua Webhook SePay 24/7.`,
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            kpi: cap > 0 ? {
              title: 'Tỷ lệ lấp đầy khán đài',
              valueText: `${sold.toLocaleString('vi-VN')}/${cap.toLocaleString('vi-VN')} vé (${ratePct}%)`,
              percent: ratePct
            } : null,
            actions: [
              { label: '📊 Xem Báo Cáo Đối Soát', view: 'revenue-settlement' },
              { label: '🏦 Tài Khoản Nhận Tiền SePay', view: 'payment-account' }
            ]
          }]);
          setIsTyping(false);
          return;
        }
      }

      // 6. NHÁNH CÂU HỎI TƯ VẤN MỞ RỘNG -> GỌI GRAPHQL chatWithAI CÓ BỐI CẢNH ĐỐI TÁC
      const partnerContextNote = activeProject
        ? `[Ngữ cảnh đối tác B2B: Công ty "${currentUser?.companyName || currentUser?.fullname}", đang xem "${getContextLabel()}", dự án chính "${activeProject.title}" ngày ${activeProject.date || 'sắp tới'} tại ${activeProject.venue || 'TP.HCM'}, tiến độ ${activeProject.progress || 0}%, vé bán ${activeProject.ticketsSold || 0}/${activeProject.totalTickets || 0}. Hãy trả lời ngắn gọn, chuyên nghiệp, đúng trọng tâm B2B.]\nCâu hỏi đối tác: `
        : `[Ngữ cảnh đối tác B2B: "${currentUser?.companyName || currentUser?.fullname}", chưa có dự án đang chạy. Hãy tư vấn ngắn gọn, chuyên nghiệp về dịch vụ tổ chức sự kiện Lumina EMS.]\nCâu hỏi đối tác: `;

      const apiMessages = [
        ...nextHistory.slice(-6, -1).map(m => ({
          role: m.sender === 'user' ? 'user' : 'model',
          content: m.text
        })),
        { role: 'user', content: partnerContextNote + query }
      ];

      const aiRes = await fetchGraphQL(`
        query ChatB2B($messages: [ChatMessageInput!]!) {
          chatWithAI(messages: $messages) {
            reply
            tokensUsed
          }
        }
      `, { messages: apiMessages }).catch(() => null);

      const rawReply = aiRes?.chatWithAI?.reply;
      const isUnconfigured = !rawReply || rawReply.includes('GEMINI_API_KEY') || rawReply.includes('chưa được cấu hình');

      const finalReply = !isUnconfigured
        ? rawReply
        : hasEvents && activeProject
          ? `Dạ em đã ghi nhận câu hỏi của anh/chị về **"${query}"**.\n\nTrên hệ thống hiện tại, dự án **${activeProject.title}** đang đạt **${activeProject.progress || 0}% tiến độ** tại **${activeProject.venue}**. Để đảm bảo tính pháp lý và chính xác tuyệt đối về tài chính/kỹ thuật, em có thể mở nhanh phân hệ chuyên trách hoặc kết nối trực tiếp anh/chị với Giám đốc Dự án phụ trách ạ!`
          : `Dạ em ghi nhận yêu cầu **"${query}"** của anh/chị!\n\nLumina EMS cung cấp trọn gói từ **Khảo sát sân bãi, Âm thanh L-Acoustics & Ánh sáng sân khấu, Cấp phép biểu diễn VCPMC** đến **Hệ thống bán vé 2D/3D & Soát vé QR/FaceID**. Anh/chị có thể bấm nút bên dưới để AI tự động khởi tạo hồ sơ đề xuất (RFP) trong 60 giây nhé!`;

      setMessages(prev => [...prev, {
        sender: 'ai',
        text: finalReply,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        actions: hasEvents
          ? [
              { label: '✨ Tạo Yêu Cầu Mới (RFP)', view: 'ai-create-request' },
              { label: '⚡ Gửi Yêu Cầu Thay Đổi', view: 'change-requests' }
            ]
          : [{ label: '✨ Tạo Yêu Cầu RFP Bằng AI', view: 'ai-create-request' }]
      }]);
    } catch (_) {
      setMessages(prev => [...prev, {
        sender: 'ai',
        text: `Dạ kết nối tra cứu tạm thời gián đoạn nhẹ, nhưng dữ liệu dự án của anh/chị vẫn an toàn. Anh/chị có thể chọn các phím tắt điều hướng nhanh bên dưới hoặc thử gửi lại câu hỏi nhé!`,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        actions: [{ label: '🏠 Về Trang Tổng Quan', view: 'dashboard' }]
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  // Không hiện bóng nổi nếu đang đứng ở trang AI Chat toàn màn hình (tránh lặp 2 khung chat)
  if (!embedded && currentView === 'ai-chat') {
    return null;
  }

  const panelWidth = embedded ? '100%' : isExpanded ? 'min(560px, calc(100vw - 24px))' : 'min(410px, calc(100vw - 24px))';
  const panelHeight = embedded ? 'min(680px, calc(100vh - 170px))' : isExpanded ? 'min(700px, calc(100vh - 36px))' : 'min(575px, calc(100vh - 48px))';

  const chatWindow = (
    <div
      style={{
        position: embedded ? 'relative' : 'fixed',
        bottom: embedded ? 'auto' : 20,
        right: embedded ? 'auto' : 20,
        width: panelWidth,
        height: panelHeight,
        background: 'var(--surface-card)',
        color: 'var(--text-body)',
        border: '1px solid rgba(56, 189, 248, 0.38)',
        borderRadius: 20,
        boxShadow: embedded ? 'var(--shadow-lg)' : '0 20px 50px rgba(0, 0, 0, 0.45)',
        zIndex: embedded ? 1 : 1000,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: 'width 0.22s ease, height 0.22s ease'
      }}
    >
      {/* ══ HEADER COPILOT ══ */}
      <div
        style={{
          padding: '13px 16px',
          background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.18), rgba(139, 92, 246, 0.16))',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #38BDF8, #8B5CF6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(56, 189, 248, 0.35)'
            }}
          >
            <Bot size={21} color="#FFFFFF" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 900, fontSize: '0.94rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>Lumina B2B Copilot</span>
              <span style={{ fontSize: '0.64rem', padding: '1px 6px', borderRadius: 10, background: 'rgba(16, 185, 129, 0.18)', color: '#10B981', fontWeight: 800 }}>
                PRO 24/7
              </span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Ngữ cảnh: <strong style={{ color: '#38BDF8' }}>{getContextLabel()}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <button
            type="button"
            title="Làm mới cuộc trò chuyện"
            onClick={handleResetChat}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 6, borderRadius: 8 }}
          >
            <RotateCcw size={15} />
          </button>
          {!embedded && (
            <>
              <button
                type="button"
                title={isExpanded ? 'Thu gọn cửa sổ' : 'Mở rộng cửa sổ'}
                onClick={() => setIsExpanded(v => !v)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 6, borderRadius: 8 }}
              >
                {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <button
                type="button"
                title="Đóng Copilot"
                onClick={() => setIsOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 6, borderRadius: 8 }}
              >
                <X size={17} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ══ THANH CHỌN DỰ ÁN ĐANG TRA CỨU + RANH GIỚI BẢO MẬT ══ */}
      <div
        style={{
          padding: '7px 14px',
          background: 'var(--surface-panel)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          fontSize: '0.72rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-secondary)' }}>
          <ShieldCheck size={13} color="#10B981" />
          <span>Dữ liệu cô lập theo doanh nghiệp • Không tự cam kết điều khoản</span>
        </div>

        {allProjects.length > 1 && (
          <select
            value={selectedProjectId}
            onChange={e => setSelectedProjectId(e.target.value)}
            style={{
              fontSize: '0.72rem',
              padding: '3px 8px',
              borderRadius: 6,
              border: '1px solid var(--border-default)',
              background: 'var(--surface-card)',
              color: 'var(--text-headline)',
              fontWeight: 700,
              maxWidth: 190
            }}
          >
            {allProjects.map(p => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        )}
      </div>

      {/* ══ DANH SÁCH TIN NHẮN ══ */}
      <div
        style={{
          flex: 1,
          padding: '14px 14px 10px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12
        }}
      >
        {messages.map((m, idx) => {
          const isUser = m.sender === 'user';
          return (
            <div
              key={idx}
              style={{
                alignSelf: isUser ? 'flex-end' : 'flex-start',
                maxWidth: isUser ? '84%' : '92%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isUser ? 'flex-end' : 'flex-start'
              }}
            >
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: isUser ? '16px 16px 3px 16px' : '16px 16px 16px 3px',
                  background: isUser
                    ? 'linear-gradient(135deg, #0284C7, #2563EB)'
                    : 'var(--surface-panel)',
                  border: isUser ? 'none' : '1px solid var(--border-subtle)',
                  color: isUser ? '#FFFFFF' : 'var(--text-body)',
                  fontWeight: isUser ? 600 : 400,
                  fontSize: '0.83rem',
                  boxShadow: isUser ? '0 4px 12px rgba(37, 99, 235, 0.25)' : 'none'
                }}
              >
                {isUser ? (
                  <div style={{ color: '#FFFFFF', lineHeight: 1.5 }}>{m.text}</div>
                ) : (
                  renderFormattedText(m.text)
                )}

                {/* Thanh tiến độ KPI trực quan (nếu có) */}
                {!isUser && m.kpi && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(56, 189, 248, 0.08)',
                      border: '1px solid rgba(56, 189, 248, 0.25)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', marginBottom: 5 }}>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>{m.kpi.title}</span>
                      <strong style={{ color: '#38BDF8' }}>{m.kpi.valueText}</strong>
                    </div>
                    <div style={{ height: 6, borderRadius: 999, background: 'rgba(148, 163, 184, 0.2)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.max(4, m.kpi.percent || 0)}%`,
                          height: '100%',
                          borderRadius: 999,
                          background: 'linear-gradient(90deg, #0284C7, #10B981)'
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Các nút hành động điều hướng thông minh ngay trong câu trả lời */}
                {!isUser && Array.isArray(m.actions) && m.actions.length > 0 && onNavigate && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                    {m.actions.map((act, aIdx) => (
                      <button
                        key={aIdx}
                        type="button"
                        onClick={() => handleNavigateAction(act.view)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '5px 10px',
                          borderRadius: 8,
                          border: '1px solid rgba(56, 189, 248, 0.35)',
                          background: 'rgba(56, 189, 248, 0.12)',
                          color: '#38BDF8',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <span>{act.label}</span>
                        <ArrowRight size={12} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dòng thời gian + Nút sao chép */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, padding: '0 2px' }}>
                <span style={{ fontSize: '0.66rem', color: 'var(--text-secondary)' }}>{m.time}</span>
                {!isUser && (
                  <button
                    type="button"
                    onClick={() => handleCopyMessage(m.text, idx)}
                    title="Sao chép nội dung"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: copiedIdx === idx ? '#10B981' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      padding: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      fontSize: '0.65rem'
                    }}
                  >
                    {copiedIdx === idx ? <Check size={11} /> : <Copy size={11} />}
                    {copiedIdx === idx ? 'Đã chép' : ''}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '8px 12px',
              borderRadius: 12,
              background: 'var(--surface-panel)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.76rem',
              color: '#38BDF8',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <Sparkles size={14} className="spin" />
            <span>Copilot đang đối chiếu dữ liệu dự án...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ══ GỢI Ý CÂU HỎI THEO NGỮ CẢNH (QUICK PROMPTS) ══ */}
      <div
        style={{
          padding: '8px 12px',
          display: 'flex',
          gap: 6,
          overflowX: 'auto',
          borderTop: '1px solid var(--border-subtle)',
          background: 'var(--surface-panel)'
        }}
      >
        {quickPrompts.map((qText, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handleSend(qText)}
            disabled={isTyping}
            style={{
              cursor: isTyping ? 'not-allowed' : 'pointer',
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '5px 10px',
              borderRadius: 999,
              whiteSpace: 'nowrap',
              border: '1px solid var(--border-default)',
              background: 'var(--surface-card)',
              color: 'var(--text-headline)',
              flexShrink: 0
            }}
          >
            ✦ {qText}
          </button>
        ))}
      </div>

      {/* ══ Ô NHẬP CÂU HỎI & TIỆN ÍCH LIÊN HỆ NHANH ══ */}
      <div
        style={{
          padding: '10px 12px',
          borderTop: '1px solid var(--border-subtle)',
          background: 'var(--surface-card)'
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            className="form-control"
            placeholder="Hỏi tiến độ, hợp đồng, vé, hoặc nhập ngân sách cần báo giá..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            disabled={isTyping}
            style={{ fontSize: '0.83rem', padding: '9px 12px', borderRadius: 10 }}
          />
          <button
            type="button"
            className="btn"
            disabled={!input.trim() || isTyping}
            onClick={() => handleSend()}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              background: input.trim() && !isTyping ? 'linear-gradient(135deg, #0284C7, #2563EB)' : 'var(--raised)',
              color: input.trim() && !isTyping ? '#FFFFFF' : 'var(--text-secondary)',
              border: 'none',
              cursor: input.trim() && !isTyping ? 'pointer' : 'not-allowed'
            }}
          >
            <Send size={15} />
          </button>
        </div>

        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <a
            href="tel:0988123456"
            style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <PhoneCall size={12} /> Hotline Giám đốc Dự án: 0988.123.456
          </a>
          {onNavigate && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {!embedded && (
                <button
                  type="button"
                  onClick={() => handleNavigateAction('ai-chat')}
                  style={{ background: 'transparent', border: 'none', fontSize: '0.72rem', color: '#38BDF8', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                >
                  Mở toàn trang ↗
                </button>
              )}
              <button
                type="button"
                onClick={() => handleNavigateAction('change-requests')}
                style={{ background: 'transparent', border: 'none', fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer', padding: 0 }}
              >
                + Tạo yêu cầu thay đổi
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return chatWindow;
  }

  return (
    <>
      {/* ══ NÚT TRÒN MỞ CHAT CỐ ĐỊNH GÓC PHẢI DƯỚI ══ */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'linear-gradient(135deg, #0284C7, #7C3AED)',
            color: '#FFFFFF',
            border: '1px solid rgba(255, 255, 255, 0.22)',
            padding: '12px 18px',
            borderRadius: 999,
            cursor: 'pointer',
            boxShadow: '0 10px 28px rgba(37, 99, 235, 0.42)',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px) scale(1.03)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0) scale(1)'; }}
        >
          <Sparkles size={19} color="#FFFFFF" />
          <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#FFFFFF' }}>Lumina B2B Copilot</span>
          {urgentCount > 0 ? (
            <span
              style={{
                padding: '1px 7px',
                borderRadius: 999,
                background: '#EF4444',
                color: '#FFFFFF',
                fontSize: '0.7rem',
                fontWeight: 900
              }}
            >
              {urgentCount}
            </span>
          ) : (
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#34D399' }} />
          )}
        </button>
      )}

      {isOpen && chatWindow}
    </>
  );
}
