import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Cpu, X, Send, Bot, PhoneCall, FileText, Minimize2, Maximize2, RotateCcw, Copy, Check, ArrowRight, ShieldCheck, BarChart3, Clock, Database } from 'lucide-react';
import {
  getPartnerEvents,
  getPartnerPendingActions
} from './partnerDataService';
import { fetchGraphQL } from '../../api/axiosClient';

const OBJECT_ID_REGEX = /^[a-f0-9]{24}$/i;

// Bộ hiển thị văn bản định dạng gọn nhẹ (**in đậm**, *in nghiêng*, danh sách gạch đầu dòng)
function renderFormattedText(text = '') {
  if (!text) return null;
  const lines = String(text).split('\n');
  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    const isBullet = trimmed.startsWith('•') || trimmed.startsWith('- ');
    const parts = [];
    let keyIdx = 0;

    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let lastIndex = 0;
    let match;
    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={`b-${lineIdx}-${keyIdx++}`} style={{ fontWeight: 600, color: 'var(--text-headline)' }}>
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
    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }

    return (
      <div
        key={lineIdx}
        style={{
          marginTop: lineIdx === 0 ? 0 : trimmed === '' ? 6 : 3,
          paddingLeft: isBullet ? 4 : 0,
          lineHeight: 1.54
        }}
      >
        {parts}
      </div>
    );
  });
}

function getToneColors(tone = 'info') {
  switch (tone) {
    case 'success':
      return { border: 'rgba(16, 185, 129, 0.35)', bg: 'rgba(16, 185, 129, 0.10)', text: '#10B981', bar: '#10B981' };
    case 'warning':
      return { border: 'rgba(245, 158, 11, 0.35)', bg: 'rgba(245, 158, 11, 0.10)', text: '#F59E0B', bar: '#F59E0B' };
    case 'danger':
      return { border: 'rgba(239, 68, 68, 0.35)', bg: 'rgba(239, 68, 68, 0.10)', text: '#EF4444', bar: '#EF4444' };
    case 'neutral':
      return { border: 'rgba(148, 163, 184, 0.3)', bg: 'rgba(148, 163, 184, 0.08)', text: '#94A3B8', bar: '#64748B' };
    default:
      return { border: 'rgba(56, 189, 248, 0.35)', bg: 'rgba(56, 189, 248, 0.10)', text: '#38BDF8', bar: '#0284C7' };
  }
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
  const [draftBanner, setDraftBanner] = useState('');

  const [dbEvents, setDbEvents] = useState([]);
  const [pendingClientPlans, setPendingClientPlans] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const localPartnerEvents = useMemo(() => getPartnerEvents(currentUser) || [], [currentUser]);

  // Nạp danh sách sự kiện thuộc quyền sở hữu của đối tác từ máy chủ
  useEffect(() => {
    let mounted = true;
    const fetchLiveContext = async () => {
      try {
        const myId = String(currentUser?.id || currentUser?._id || '');
        const isValidObjId = OBJECT_ID_REGEX.test(myId);

        const [plansRes, eventsRes, proposalsRes, contractsRes] = await Promise.all([
          fetchGraphQL(`query {
            getMyClientPlans {
              id eventId eventTitle title status totalBudget reviewNote
            }
          }`).catch(() => null),
          fetchGraphQL(`query {
            getAllEvents(page: 1, limit: 50) {
              id title date location status lifecycleStatus ticketsSold totalTicketCapacity venueCapacity customerId proposalId
            }
          }`).catch(() => null),
          isValidObjId
            ? fetchGraphQL(`query ($memberId: ID!) {
                getMyEventProposals(memberId: $memberId) {
                  id title status expectedDate expectedLocation budget guestCount
                }
              }`, { memberId: myId }).catch(() => null)
            : Promise.resolve(null),
          isValidObjId
            ? fetchGraphQL(`query ($memberId: ID!) {
                getMyContracts(memberId: $memberId) {
                  id eventId proposalId proposalTitle totalAmount status
                }
              }`, { memberId: myId }).catch(() => null)
            : Promise.resolve(null)
        ]);

        if (!mounted) return;
        const plans = plansRes?.getMyClientPlans || [];
        setPendingClientPlans(plans.filter(p => p.status === 'PLAN_SENT_CLIENT'));

        const allEvs = eventsRes?.getAllEvents || [];
        const myProposals = proposalsRes?.getMyEventProposals || [];
        const myContracts = contractsRes?.getMyContracts || [];

        const relatedEvents = allEvs.filter(ev =>
          (myId && String(ev.customerId || '') === myId) ||
          plans.some(p => p.eventId === ev.id) ||
          myContracts.some(c => c.eventId && String(c.eventId) === String(ev.id)) ||
          myProposals.some(p => ev.proposalId && String(ev.proposalId) === String(p.id))
        );

        const combined = [...relatedEvents];
        const coveredTitles = new Set(relatedEvents.map(ev => String(ev.title || '').trim().toLowerCase()));
        const coveredProposalIds = new Set(relatedEvents.map(ev => String(ev.proposalId || '')).filter(Boolean));

        for (const prop of myProposals) {
          const normT = String(prop.title || '').trim().toLowerCase();
          if (coveredProposalIds.has(String(prop.id)) || (normT && coveredTitles.has(normT))) continue;
          coveredTitles.add(normT);
          combined.push({
            id: prop.id,
            title: prop.title,
            date: prop.expectedDate || '',
            location: prop.expectedLocation || '',
            status: prop.status || 'SUBMITTED',
            lifecycleStatus: prop.status || 'SUBMITTED',
            ticketsSold: 0,
            totalTicketCapacity: Number(prop.guestCount) || 0,
            venueCapacity: Number(prop.guestCount) || 0,
            customerId: myId,
            isProposalOnly: true
          });
        }

        setDbEvents(combined);
      } catch (_) {}
    };

    if (currentUser) fetchLiveContext();
    return () => { mounted = false; };
  }, [currentUser]);

  // Ưu tiên sự kiện thật trên CSDL (có mã ObjectId hợp lệ để tra cứu công cụ máy chủ)
  const allProjects = useMemo(() => {
    const map = new Map();
    dbEvents.forEach(ev => {
      const cap = ev.totalTicketCapacity || ev.venueCapacity || 0;
      const sold = ev.ticketsSold ?? 0;
      map.set(String(ev.id), {
        id: String(ev.id),
        isRealDbEvent: true,
        title: ev.title,
        date: ev.date,
        venue: ev.location || 'Địa điểm sự kiện',
        ticketsSold: sold,
        totalTickets: cap
      });
    });
    if (map.size === 0) {
      localPartnerEvents.forEach(e => {
        if (e?.id) {
          map.set(String(e.id), {
            ...e,
            id: String(e.id),
            isRealDbEvent: OBJECT_ID_REGEX.test(String(e.id))
          });
        }
      });
    }
    return Array.from(map.values());
  }, [dbEvents, localPartnerEvents]);

  useEffect(() => {
    if (allProjects.length === 0) return;
    const currentValid = selectedProjectId && allProjects.some(p => String(p.id) === String(selectedProjectId));
    const currentIsRealDb = currentValid && OBJECT_ID_REGEX.test(String(selectedProjectId));
    const preferredReal = allProjects.find(p => p.isRealDbEvent && OBJECT_ID_REGEX.test(String(p.id)));
    if (!currentValid || (!currentIsRealDb && preferredReal)) {
      setSelectedProjectId(String((preferredReal || allProjects[0]).id));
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

  const buildWelcomeMessage = () => {
    const partnerLabel = currentUser?.companyName || currentUser?.fullname || currentUser?.username || 'Quý Đối tác';
    if (activeProject) {
      return {
        sender: 'ai',
        text: `Xin chào **${partnerLabel}**! Em là **Trợ lý Đối tác Lumina**.\nEm đang kết nối với sự kiện **${activeProject.title}**.\n\nAnh/chị có thể hỏi các câu phân tích chuyên sâu như:\n• *"Còn bao nhiêu vé nữa mới hòa vốn?"*\n• *"Giảm giá 10% thì doanh thu thế nào?"*\n• *"Sự kiện của tôi có kịp hòa vốn không, nếu không thì làm gì?"*\n• *"Kiểm tra lịch thanh toán hợp đồng và điểm rủi ro hiện tại"*`,
        time: 'Vừa xong',
        sources: [],
        cards: [],
        chart: null,
        actions: [
          { label: 'Mở Doanh thu & Đối soát', actionType: 'OPEN_SCREEN', targetView: 'revenue-settlement' },
          { label: 'Mở Hợp đồng & Thanh toán', actionType: 'OPEN_SCREEN', targetView: 'contracts' }
        ]
      };
    }
    return {
      sender: 'ai',
      text: `Xin chào **${partnerLabel}**! Em là **Trợ lý Đối tác Lumina**.\nMọi con số đều được tính trực tiếp từ cơ sở dữ liệu sự kiện của anh/chị, có ghi rõ nguồn công cụ và thời điểm tính toán.`,
      time: 'Vừa xong',
      sources: [],
      cards: [],
      chart: null,
      actions: [
        { label: 'Mở Tạo yêu cầu tổ chức sự kiện', actionType: 'OPEN_SCREEN', targetView: 'ai-create-request' }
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
      case 'dashboard': return 'Trang tổng quan';
      case 'ai-create-request':
      case 'proposals': return 'Tạo yêu cầu sự kiện';
      case 'quotations': return 'Báo giá 3 phương án';
      case 'contracts': return 'Hợp đồng & Thanh toán';
      case 'milestones':
      case 'event-progress': return 'Tiến độ & Mốc triển khai';
      case 'revenue-settlement':
      case 'my-revenue': return 'Doanh thu & Đối soát';
      case 'payment-account':
      case 'sepay-account': return 'Tài khoản nhận tiền';
      case 'live-event-day': return 'Theo dõi ngày diễn';
      case 'ai-chat': return 'Không gian cố vấn đối tác';
      default: return 'Cổng đối tác doanh nghiệp';
    }
  };

  const quickPrompts = useMemo(() => [
    'Còn bao nhiêu vé nữa mới hòa vốn?',
    'Giảm giá 10% thì doanh thu thế nào?',
    'Sự kiện của tôi có kịp hòa vốn không, nếu không thì làm gì?',
    'Trạng thái quy trình và việc cần làm tiếp theo?',
    'Điểm rủi ro và độ lệch chi phí hiện tại?',
    'Lịch thanh toán hợp đồng và đối soát tạm tính?'
  ], []);

  const handleResetChat = () => {
    setDraftBanner('');
    setMessages([buildWelcomeMessage()]);
  };

  const handleCopyMessage = (text, idx) => {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  // Nút hành động an toàn: CHỈ mở màn hình hoặc tạo bản nháp (không tự ý ghi đè dữ liệu)
  const handleActionClick = (action) => {
    if (!action) return;
    if (action.actionType === 'CREATE_DRAFT' && action.draftPayload) {
      try {
        localStorage.setItem('lumina_partner_copilot_draft', action.draftPayload);
        setDraftBanner('Đã lưu bản nháp đề xuất (chưa gửi chính thức). Đang mở màn hình để anh/chị kiểm tra trước khi xác nhận.');
        setTimeout(() => setDraftBanner(''), 5500);
      } catch (_) {}
    }
    if (onNavigate && action.targetView) {
      onNavigate(action.targetView);
      if (!embedded && window.innerWidth < 768) {
        setIsOpen(false);
      }
    }
  };

  // Gửi câu hỏi lên kiến trúc gọi công cụ máy chủ (askPartnerCopilot)
  const handleSend = async (customText) => {
    const query = (customText || input || '').trim();
    if (!query || isTyping) return;

    const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const userMsg = { sender: 'user', text: query, time: nowTime };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!customText) setInput('');
    setIsTyping(true);

    try {
      const validEventId = selectedProjectId && OBJECT_ID_REGEX.test(selectedProjectId)
        ? selectedProjectId
        : null;

      const historyInput = nextHistory
        .slice(-7, -1)
        .filter(m => m && m.text)
        .map(m => ({
          role: m.sender === 'user' ? 'user' : 'model',
          content: m.text
        }));

      const res = await fetchGraphQL(
        `query AskPartnerCopilot($question: String!, $eventId: ID, $history: [ChatMessageInput]) {
          askPartnerCopilot(question: $question, eventId: $eventId, history: $history) {
            reply
            sources {
              toolName
              toolLabel
              eventTitle
              calculatedAt
              calculatedAtVN
              status
            }
            cards {
              title
              value
              subValue
              tone
            }
            chart {
              title
              type
              unit
              items {
                label
                value
                displayValue
                pct
                tone
              }
            }
            actions {
              label
              actionType
              targetView
              draftPayload
            }
            meta {
              usedGemini
              fallbackUsed
              fallbackReason
              toolCallCount
              stoppedByMaxToolLimit
              durationMs
              calculatedAtVN
            }
          }
        }`,
        {
          question: query,
          eventId: validEventId,
          history: historyInput
        }
      );

      const payload = res?.askPartnerCopilot;
      if (payload) {
        setMessages(prev => [
          ...prev,
          {
            sender: 'ai',
            text: payload.reply,
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            sources: payload.sources || [],
            cards: payload.cards || [],
            chart: payload.chart || null,
            actions: payload.actions || [],
            meta: payload.meta || null
          }
        ]);
      } else {
        throw new Error('Không nhận được phản hồi từ máy chủ');
      }
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: `Hệ thống tạm thời chưa thể hoàn tất tra cứu (${err?.message || 'gián đoạn kết nối'}). Anh/chị vui lòng thử lại sau giây lát hoặc mở trực tiếp các phân hệ bên dưới.`,
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          sources: [],
          cards: [],
          chart: null,
          actions: [{ label: 'Về Trang tổng quan', actionType: 'OPEN_SCREEN', targetView: 'dashboard' }]
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!embedded && currentView === 'ai-chat') {
    return null;
  }

  const panelWidth = embedded ? '100%' : isExpanded ? 'min(580px, calc(100vw - 24px))' : 'min(430px, calc(100vw - 24px))';
  const panelHeight = embedded ? 'min(700px, calc(100vh - 165px))' : isExpanded ? 'min(720px, calc(100vh - 36px))' : 'min(590px, calc(100vh - 48px))';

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
      {/* ══ TIÊU ĐỀ TRỢ LÝ ĐỐI TÁC (THUẦN TIẾNG VIỆT) ══ */}
      <div
        style={{
          padding: '13px 16px',
          background: 'var(--raised)',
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
              background: '#2563EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: 'none'
            }}
          >
            <Bot size={21} color="#FFFFFF" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: '0.94rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>Trợ Lý Đối Tác Lumina</span>
              <span style={{ fontSize: '0.64rem', padding: '1px 6px', borderRadius: 10, background: 'rgba(16, 185, 129, 0.18)', color: '#10B981', fontWeight: 600 }}>
                Chỉ đọc • Chuẩn số liệu
              </span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Đang xem: <strong style={{ color: '#38BDF8' }}>{getContextLabel()}</strong>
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
                title="Đóng cửa sổ trợ lý"
                onClick={() => setIsOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 6, borderRadius: 8 }}
              >
                <X size={17} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ══ THANH CHỌN SỰ KIỆN ĐANG TRA CỨU + CAM KẾT BẢO MẬT ══ */}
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
          <span>Cô lập quyền theo phiên đăng nhập • Mã tính số, không tự suy đoán</span>
        </div>

        {allProjects.length > 0 && (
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
              fontWeight: 600,
              maxWidth: 210
            }}
          >
            {allProjects.map(p => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        )}
      </div>

      {/* ══ THÔNG BÁO BẢN NHÁP NẾU CÓ ══ */}
      {draftBanner && (
        <div style={{
          padding: '8px 14px',
          background: 'rgba(16, 185, 129, 0.14)',
          borderBottom: '1px solid rgba(16, 185, 129, 0.35)',
          color: '#34D399',
          fontSize: '0.74rem',
          fontWeight: 600
        }}>
          ✓ {draftBanner}
        </div>
      )}

      {/* ══ DANH SÁCH TIN NHẮN HỘI THOẠI ══ */}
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
                maxWidth: isUser ? '84%' : '94%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isUser ? 'flex-end' : 'flex-start'
              }}
            >
              <div
                style={{
                  padding: '11px 14px',
                  borderRadius: isUser ? '16px 16px 3px 16px' : '16px 16px 16px 3px',
                  background: isUser
                    ? '#2563EB'
                    : 'var(--surface-panel)',
                  border: isUser ? 'none' : '1px solid var(--border-subtle)',
                  color: isUser ? '#FFFFFF' : 'var(--text-body)',
                  fontWeight: isUser ? 600 : 400,
                  fontSize: '0.83rem',
                  boxShadow: isUser ? '0 4px 12px rgba(37, 99, 235, 0.25)' : 'none',
                  width: '100%'
                }}
              >
                {isUser ? (
                  <div style={{ color: '#FFFFFF', lineHeight: 1.5 }}>{m.text}</div>
                ) : (
                  renderFormattedText(m.text)
                )}

                {/* ── THẺ SỐ LIỆU TỪ KẾT QUẢ CÔNG CỤ (BƯỚC 4) ── */}
                {!isUser && Array.isArray(m.cards) && m.cards.length > 0 && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: m.cards.length === 1 ? '1fr' : 'repeat(2, minmax(0, 1fr))',
                      gap: 8,
                      marginTop: 10
                    }}
                  >
                    {m.cards.map((card, cIdx) => {
                      const colors = getToneColors(card.tone);
                      return (
                        <div
                          key={cIdx}
                          style={{
                            padding: '8px 10px',
                            borderRadius: 10,
                            background: colors.bg,
                            border: `1px solid ${colors.border}`
                          }}
                        >
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {card.title}
                          </div>
                          <div style={{ fontSize: '0.92rem', fontWeight: 600, color: colors.text, marginTop: 2 }}>
                            {card.value}
                          </div>
                          {card.subValue && (
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                              {card.subValue}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ── BIỂU ĐỒ NHỎ TRỰC QUAN CHO KẾT QUẢ SỐ (BƯỚC 4) ── */}
                {!isUser && m.chart && Array.isArray(m.chart.items) && m.chart.items.length > 0 && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '9px 11px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.35)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.73rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 7 }}>
                      <BarChart3 size={13} color="#38BDF8" />
                      <span>{m.chart.title}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {m.chart.items.map((bar, bIdx) => {
                        const colors = getToneColors(bar.tone);
                        return (
                          <div key={bIdx}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginBottom: 3, gap: 8 }}>
                              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{bar.label}</span>
                              <strong style={{ color: colors.text, whiteSpace: 'nowrap' }}>{bar.displayValue}</strong>
                            </div>
                            <div style={{ height: 6, borderRadius: 999, background: 'rgba(148, 163, 184, 0.18)', overflow: 'hidden' }}>
                              <div
                                style={{
                                  width: `${Math.max(4, Math.min(100, bar.pct || 0))}%`,
                                  height: '100%',
                                  borderRadius: 999,
                                  background: colors.bar,
                                  transition: 'width 0.25s ease'
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ── DÒNG NGUỒN CÔNG CỤ ĐÃ DÙNG & THỜI ĐIỂM TÍNH (BƯỚC 4) ── */}
                {!isUser && Array.isArray(m.sources) && m.sources.length > 0 && (
                  <div
                    style={{
                      marginTop: 10,
                      paddingTop: 7,
                      borderTop: '1px dashed var(--border-subtle)',
                      fontSize: '0.68rem',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <Database size={11} color="#38BDF8" />
                      <span>
                        <strong>Nguồn công cụ:</strong>{' '}
                        {[...new Set(m.sources.map(s => s.toolLabel))].join(' • ')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={11} color="#10B981" />
                        Thời điểm tính: <strong>{m.sources[m.sources.length - 1]?.calculatedAtVN || m.meta?.calculatedAtVN}</strong>
                      </span>
                      {m.meta?.fallbackUsed && (
                        <span style={{ color: '#FBBF24', fontWeight: 600 }}>
                          Hiển thị trực tiếp từ công cụ tính số
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* ── NÚT HÀNH ĐỘNG AN TOÀN: CHỈ MỞ MÀN HÌNH HOẶC TẠO BẢN NHÁP (BƯỚC 4) ── */}
                {!isUser && Array.isArray(m.actions) && m.actions.length > 0 && onNavigate && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                    {m.actions.map((act, aIdx) => {
                      const isDraft = act.actionType === 'CREATE_DRAFT';
                      return (
                        <button
                          key={aIdx}
                          type="button"
                          onClick={() => handleActionClick(act)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '5px 10px',
                            borderRadius: 8,
                            border: `1px solid ${isDraft ? 'rgba(16, 185, 129, 0.4)' : 'rgba(56, 189, 248, 0.35)'}`,
                            background: isDraft ? 'rgba(16, 185, 129, 0.12)' : 'rgba(56, 189, 248, 0.12)',
                            color: isDraft ? '#34D399' : '#38BDF8',
                            fontSize: '0.73rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          {isDraft && <FileText size={12} />}
                          <span>{act.label}</span>
                          <ArrowRight size={12} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Dòng giờ tin nhắn + Sao chép */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, padding: '0 2px' }}>
                <span style={{ fontSize: '0.66rem', color: 'var(--text-secondary)' }}>{m.time}</span>
                {!isUser && (
                  <button
                    type="button"
                    onClick={() => handleCopyMessage(m.text, idx)}
                    title="Sao chép câu trả lời"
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
                    {copiedIdx === idx ? 'Đã sao chép' : ''}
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
            <Cpu size={14} className="spin" />
            <span>Đang gọi công cụ tính toán số liệu từ máy chủ...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ══ GỢI Ý CÂU HỎI NHANH ══ */}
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
              fontWeight: 600,
              padding: '5px 10px',
              borderRadius: 999,
              whiteSpace: 'nowrap',
              border: '1px solid var(--border-default)',
              background: 'var(--surface-card)',
              color: 'var(--text-headline)',
              flexShrink: 0
            }}
          >{qText}
          </button>
        ))}
      </div>

      {/* ══ Ô NHẬP CÂU HỎI ══ */}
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
            placeholder="Nhập câu hỏi về hòa vốn, mô phỏng giá, dự báo, đối soát, rủi ro..."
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
              background: input.trim() && !isTyping ? '#2563EB' : 'var(--raised)',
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
            style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <PhoneCall size={12} /> Đường dây nóng Nhân viên tổ chức: 0988.123.456
          </a>
          {onNavigate && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {!embedded && (
                <button
                  type="button"
                  onClick={() => handleActionClick({ actionType: 'OPEN_SCREEN', targetView: 'ai-chat' })}
                  style={{ background: 'transparent', border: 'none', fontSize: '0.72rem', color: '#38BDF8', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                >
                  Mở toàn màn hình ↗
                </button>
              )}
              <button
                type="button"
                onClick={() => handleActionClick({ actionType: 'OPEN_SCREEN', targetView: 'change-requests' })}
                style={{ background: 'transparent', border: 'none', fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer', padding: 0 }}
              >
                + Tạo bản nháp yêu cầu thay đổi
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
            background: '#2563EB',
            color: '#FFFFFF',
            border: '1px solid rgba(255, 255, 255, 0.22)',
            padding: '12px 18px',
            borderRadius: 999,
            cursor: 'pointer',
            boxShadow: 'none',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px) scale(1.03)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0) scale(1)'; }}
        >
          <Cpu size={19} color="#FFFFFF" />
          <span style={{ fontWeight: 600, fontSize: '0.86rem', color: '#FFFFFF' }}>Trợ Lý Đối Tác Lumina</span>
          {urgentCount > 0 ? (
            <span
              style={{
                padding: '1px 7px',
                borderRadius: 999,
                background: '#EF4444',
                color: '#FFFFFF',
                fontSize: '0.7rem',
                fontWeight: 600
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
