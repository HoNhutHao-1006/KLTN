import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle2, Cpu, TrendingUp, AlertTriangle, HelpCircle, History, ArrowRight, MessageSquare, ShieldCheck, DollarSign, Download, Printer, Clock, Lock, QrCode, CreditCard, Copy, Check, UploadCloud, XCircle, AlertCircle } from 'lucide-react';
import { PartnerQuotationDocModal } from './PartnerDocumentModals';
import { 
  isDemoPartnerAccount, 
  getPartnerStorageKey, 
  getPartnerEvents, 
  getPartnerContracts,
  savePartnerContracts,
  markPartnerRealMode,
  submitPartnerDepositPayment,
  getDepositRequests,
  LUMINA_DEPOSIT_QUEUE_KEY
} from './partnerDataService';
import { 
  calculateCatalogQuotationPlans, 
  buildDefaultPreliminaryPlan,
  LUMINA_BANK_CONFIG 
} from './partnerPricingEngine';
import { ProposalStatusStepper } from './PartnerAIRequestWizard';
import { fetchGraphQL } from '../../api/axiosClient';

export default function PartnerQuotationsView({ currentUser, onNavigate }) {
  const userKey = getPartnerStorageKey(currentUser);
  const partnerEvents = getPartnerEvents(currentUser);
  const latestLocalEvent = partnerEvents.length > 0 ? partnerEvents[0] : null;

  const [selectedPlan, setSelectedPlan] = useState(() => {
    return localStorage.getItem(`partner_selected_plan_${userKey}`) || 'STANDARD';
  }); // BASIC | STANDARD | PREMIUM
  const [activeVersion, setActiveVersion] = useState('v3');
  const [showReviseModal, setShowReviseModal] = useState(false);
  const [reviseNote, setReviseNote] = useState('');
  const [acceptedPlan, setAcceptedPlan] = useState(null);
  const [showQuoteDocModal, setShowQuoteDocModal] = useState(false);
  const [serverProposalsList, setServerProposalsList] = useState([]);
  const [serverProposal, setServerProposal] = useState(null);
  const [copiedBankInfo, setCopiedBankInfo] = useState(false);
  const [showPreliminaryPlan, setShowPreliminaryPlan] = useState(true);
  const [confirmingPlanKey, setConfirmingPlanKey] = useState(null);
  const [submittingPlan, setSubmittingPlan] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  // States thông báo inline & modal chuyển tiền cọc
  const [inlineFeedback, setInlineFeedback] = useState(null);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositForm, setDepositForm] = useState({
    paidAmount: '',
    transferDate: new Date().toISOString().split('T')[0],
    bankTxRef: '',
    proofFile: 'uy_nhiem_chi_scan.pdf',
    note: 'Chuyển cọc hợp đồng dịch vụ tổ chức sự kiện'
  });

  // State theo dõi hàng chờ cọc & hợp đồng
  const [depositRequests, setDepositRequests] = useState(() => getDepositRequests());

  // Lắng nghe sự kiện cập nhật cọc từ Kế toán (Realtime sync)
  useEffect(() => {
    const handleDepositUpdate = () => {
      setDepositRequests(getDepositRequests());
    };
    window.addEventListener('lumina_deposit_updated', handleDepositUpdate);
    window.addEventListener('storage', handleDepositUpdate);
    return () => {
      window.removeEventListener('lumina_deposit_updated', handleDepositUpdate);
      window.removeEventListener('storage', handleDepositUpdate);
    };
  }, []);

  // Tài khoản demo chỉ hiển thị dữ liệu mẫu khi backend chưa có hồ sơ RFP thật
  const isDemo = isDemoPartnerAccount(currentUser) && !serverProposal;

  // Lấy dữ liệu hồ sơ từ backend (luôn kiểm tra, kể cả tài khoản demo)
  useEffect(() => {
    const fetchProposal = async () => {
      const memberId = currentUser?.id || currentUser?._id;
      if (!memberId) return;
      try {
        const res = await fetchGraphQL(`query Q($memberId: ID!) {
          getMyEventProposals(memberId: $memberId) {
            id
            title
            status
            expectedDate
            expectedLocation
            budget
            guestCount
            quotationPlans
            quotedAt
            statusHistory { fromStatus toStatus changedAt note changedByName }
          }
        }`, { memberId });
        if (res?.getMyEventProposals?.length > 0) {
          markPartnerRealMode(currentUser);
          const allProps = res.getMyEventProposals;
          setServerProposalsList(allProps);
          const preferred = allProps.find(p => p.status === 'QUOTED')
            || allProps.find(p => ['AWAITING_DEPOSIT', 'ACCEPTED', 'DEPOSITED_CONFIRMED'].includes(p.status))
            || allProps[0];
          setServerProposal(preferred);
          if (preferred?.quotationPlans) {
            try {
              const parsed = typeof preferred.quotationPlans === 'string' ? JSON.parse(preferred.quotationPlans) : preferred.quotationPlans;
              if (parsed?.chosenPlan) {
                setSelectedPlan(parsed.chosenPlan);
              }
            } catch (_) {}
          }
        }
      } catch (e) {
        console.warn('Lỗi lấy proposal từ backend:', e);
      }
    };
    fetchProposal();
  }, [currentUser]);

  // Trạng thái thực tế: DRAFT -> SUBMITTED -> UNDER_REVIEW -> QUOTED -> ACCEPTED / AWAITING_DEPOSIT -> DEPOSITED_CONFIRMED
  const currentStatus = isDemo 
    ? 'QUOTED' 
    : (serverProposal?.status || latestLocalEvent?.status || (latestLocalEvent ? 'SUBMITTED' : 'NO_REQUEST'));

  const isRejectedByOrganizer = currentStatus === 'REJECTED_BY_ORGANIZER' || currentStatus === 'REJECTED';
  const isRejectedByPartner = currentStatus === 'REJECTED_BY_PARTNER';
  const isAccepted = Boolean(acceptedPlan) || currentStatus === 'ACCEPTED' || currentStatus === 'AWAITING_DEPOSIT' || currentStatus === 'DEPOSITED_CONFIRMED' || currentStatus === 'DEPOSITED';
  const isQuotedState = (currentStatus === 'QUOTED' || isAccepted || isDemo) && !isRejectedByOrganizer && !isRejectedByPartner;
  const isQuotedOnly = (currentStatus === 'QUOTED' || (isDemo && !isAccepted)) && !isRejectedByOrganizer && !isRejectedByPartner;
  const isUnderReview = currentStatus === 'UNDER_REVIEW';
  const isSubmittedOnly = currentStatus === 'SUBMITTED';

  // Lấy hợp đồng cục bộ nếu có (Chỉ lấy hợp đồng khớp với sự kiện hiện tại, KHÔNG lấy nhầm hợp đồng tour cũ HD-SS2026)
  const currentProposalId = serverProposal?.id || latestLocalEvent?.id;
  const currentProposalTitle = serverProposal?.title || latestLocalEvent?.title;
  const currentContract = (() => {
    try {
      const raw = localStorage.getItem(`partner_contracts_${userKey}`) || localStorage.getItem('partner_contracts_default');
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          return list.find(c => 
            c.id !== 'HD-SS2026' && c.id !== 'HD-KOSMIK2025' && !c.isFullyPaid && c.status !== 'Completed' &&
            ((currentProposalId && (c.proposalId === currentProposalId || c.eventId === currentProposalId)) ||
             (currentProposalTitle && c.title && c.title.toLowerCase().includes(currentProposalTitle.toLowerCase())))
          ) || null;
        }
      }
    } catch (_) {}
    return null;
  })();

  // Lấy dữ liệu báo giá riêng của tài khoản hiện tại (từ backend hoặc nhân viên vừa duyệt)
  const userQuotesData = (() => {
    if (isDemo) return null;

    if (serverProposal?.quotationPlans) {
      try {
        const parsed = typeof serverProposal.quotationPlans === 'string'
          ? JSON.parse(serverProposal.quotationPlans)
          : serverProposal.quotationPlans;
        const plansObj = parsed?.plans || parsed;
        if (plansObj && (plansObj.BASIC || plansObj.STANDARD || plansObj.PREMIUM)) {
          return {
            partnerBudget: parsed.partnerBudget || serverProposal.budget || 350000000,
            eventTitle: parsed.eventTitle || serverProposal.title,
            expectedLocation: parsed.expectedLocation || serverProposal.expectedLocation || 'Quận 7',
            guestCount: parsed.guestCount || serverProposal.guestCount || 2000,
            specificVenue: parsed.specificVenue || '',
            pricingMethod: parsed.pricingMethod || 'CATALOG_MARGIN_PRICING',
            preliminaryPlan: parsed.preliminaryPlan || buildDefaultPreliminaryPlan(serverProposal),
            plans: plansObj
          };
        }
      } catch (e) {
        console.error(e);
      }
    }

    const saved = localStorage.getItem(`partner_quotes_${userKey}`) || localStorage.getItem('partner_quotes_default');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const plansObj = parsed?.plans || parsed;
        if (plansObj && (plansObj.BASIC || plansObj.STANDARD || plansObj.PREMIUM)) {
          return {
            partnerBudget: parsed.partnerBudget || latestLocalEvent?.budget || 350000000,
            eventTitle: parsed.eventTitle || latestLocalEvent?.title || 'SpaceSpeakers Live Concert 2026 - TP.HCM',
            expectedLocation: parsed.expectedLocation || latestLocalEvent?.location || 'Quận 7',
            guestCount: parsed.guestCount || latestLocalEvent?.guestCount || 2000,
            specificVenue: parsed.specificVenue || '',
            pricingMethod: parsed.pricingMethod || 'CATALOG_MARGIN_PRICING',
            preliminaryPlan: parsed.preliminaryPlan || buildDefaultPreliminaryPlan(latestLocalEvent || {}),
            plans: plansObj
          };
        }
      } catch(e) { console.error(e); }
    }
    return null;
  })();

  const hasQuotes = isDemo || !!userQuotesData || isQuotedState;
  const partnerBudget = Number(userQuotesData?.partnerBudget || latestLocalEvent?.budget || 350000000) || 350000000;
  const eventTitle = userQuotesData?.eventTitle || latestLocalEvent?.title || 'SpaceSpeakers Live Concert 2026 - TP.HCM';
  const eventLocation = userQuotesData?.expectedLocation || latestLocalEvent?.location || 'Quận 7';
  const guestCount = Number(userQuotesData?.guestCount || serverProposal?.guestCount || latestLocalEvent?.guestCount || 2000);

  // ══ TÍNH BÁO GIÁ TỪ DANH MỤC DỊCH VỤ + BIÊN LÃI (CATALOG MARGIN PRICING ENGINE) ══
  // Nguyên tắc: KHÔNG nhân hệ số ngân sách (0.8/1.0/1.35 * budget). Đổi ngân sách KHÔNG làm đổi đơn giá.
  const catalogPricing = calculateCatalogQuotationPlans({
    guestCount,
    expectedLocation: eventLocation,
    budget: partnerBudget,
    title: eventTitle
  });

  const plans = (userQuotesData?.pricingMethod === 'CATALOG_MARGIN_PRICING' && userQuotesData?.plans)
    ? userQuotesData.plans
    : catalogPricing.plans;

  const effectivePreliminaryPlan = userQuotesData?.preliminaryPlan || 
    catalogPricing?.preliminaryPlan || 
    buildDefaultPreliminaryPlan(serverProposal || latestLocalEvent || {});

  const activeSelectedPlan = plans[selectedPlan] || plans.STANDARD || plans.BASIC;

  // Tính toán các thông số cọc & hợp đồng
  const contractId = currentContract?.id || `HD-${(currentProposalId || Date.now()).toString().slice(-6).toUpperCase()}`;
  const grandTotal = Number(activeSelectedPlan?.grandTotal) || (Number(activeSelectedPlan?.total) * (1 + LUMINA_BANK_CONFIG.vatRate));
  const subtotalBeforeVat = Number(activeSelectedPlan?.subtotal || activeSelectedPlan?.total) || 0;
  const vatAmount = Number(activeSelectedPlan?.vatAmount) || Math.round(subtotalBeforeVat * LUMINA_BANK_CONFIG.vatRate);
  
  // Tỷ lệ cọc lấy theo hợp đồng (hoặc cấu hình LUMINA_BANK_CONFIG.defaultDepositRate, không fix cứng 30%)
  const depositRate = Number(currentContract?.depositRate) || LUMINA_BANK_CONFIG.defaultDepositRate || 30;
  const requiredDepositAmount = Math.round(grandTotal * (depositRate / 100));
  const defaultFutureDueDate = (() => {
    const d = new Date(Date.now() + 3 * 86400000);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  })();
  const depositDueDate = (currentContract?.paymentSchedule?.[0]?.dueDate && !currentContract?.isFullyPaid && currentContract?.status !== 'Completed')
    ? currentContract.paymentSchedule[0].dueDate
    : defaultFutureDueDate;

  // Xác định trạng thái cọc từ hàng chờ & hợp đồng
  const depositRequestInQueue = depositRequests.find(r => r.contractId === contractId);
  const depositStatus = (() => {
    if (currentContract?.depositConfirmed || latestLocalEvent?.depositConfirmed || depositRequestInQueue?.status === 'CONFIRMED') {
      return 'CONFIRMED';
    }
    if (depositRequestInQueue?.status) {
      return depositRequestInQueue.status;
    }
    if (currentContract?.depositStatus) {
      return currentContract.depositStatus;
    }
    return 'NOT_PAID';
  })();

  const transferContent = `LUMINA ${contractId} DOT1`;

  const handleCopyBankInfo = () => {
    const textToCopy = `Ngân hàng: ${LUMINA_BANK_CONFIG.bankName}\nSố tài khoản: ${LUMINA_BANK_CONFIG.accountNumber}\nChủ tài khoản: ${LUMINA_BANK_CONFIG.accountHolder}\nSố tiền: ${requiredDepositAmount.toLocaleString('vi-VN')} VNĐ\nNội dung: ${transferContent}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedBankInfo(true);
    setTimeout(() => setCopiedBankInfo(false), 2500);
  };

  const handleAcceptPlan = async (planKey) => {
    // Nếu đã ký hoặc cọc: KHÓA phương án (Requirement 18 & Test 6)
    if (isAccepted) {
      setInlineFeedback({
        type: 'warning',
        message: 'Phương án đã được chốt và khóa theo quy định kiểm soát nội bộ. Muốn điều chỉnh vui lòng tạo Phụ lục hợp đồng.'
      });
      return;
    }

    setSubmittingPlan(true);
    const chosenPlan = plans[planKey] || activeSelectedPlan;
    const planName = chosenPlan?.name || planKey;
    setSelectedPlan(planKey);
    setAcceptedPlan(planKey);
    setConfirmingPlanKey(null);

    const subtotal = Number(chosenPlan?.subtotal || chosenPlan?.total) || 60000000;
    const vat = Number(chosenPlan?.vatAmount) || Math.round(subtotal * LUMINA_BANK_CONFIG.vatRate);
    const totalVal = Number(chosenPlan?.grandTotal) || (subtotal + vat); // Đã gồm VAT 8%
    const depositVal = Math.round(totalVal * (depositRate / 100));
    const stage2Val = Math.round(totalVal * 0.5);
    const finalVal = Math.max(0, totalVal - depositVal - stage2Val);

    // Khởi tạo hợp đồng chính thức và lịch thanh toán 3 đợt
    const localProposalId = /^[a-f0-9]{24}$/i.test(String(latestLocalEvent?.id || '')) ? latestLocalEvent.id : null;
    const proposalId = serverProposal?.id || localProposalId;
    const newContract = {
      id: contractId,
      proposalId: proposalId || null,
      title: `Hợp đồng dịch vụ tổ chức: ${eventTitle}`,
      clientName: currentUser?.companyName || currentUser?.fullname || currentUser?.username || 'Đối tác doanh nghiệp',
      subtotalAmount: subtotal,
      vatRate: LUMINA_BANK_CONFIG.vatRate * 100,
      vatAmount: vat,
      totalAmount: totalVal,
      depositRate: depositRate,
      depositAmount: depositVal,
      depositStatus: 'NOT_PAID',
      planKey: planKey,
      planName: planName,
      createdAt: new Date().toLocaleDateString('vi-VN'),
      status: 'Pending',
      signedDate: null,
      signedBy: null,
      aiSummary: `Hợp đồng dịch vụ tổ chức sự kiện "${eventTitle}" trọn gói theo ${planName}. Tổng giá trị hợp đồng (đã gồm VAT 8%): ${totalVal.toLocaleString('vi-VN')} ₫. Lịch thanh toán gồm 3 đợt: Đợt 1 đặt cọc ${depositRate}% (${depositVal.toLocaleString('vi-VN')} ₫), Đợt 2 tạm ứng 50% trước ngày diễn ra 7 ngày (${stage2Val.toLocaleString('vi-VN')} ₫), Đợt 3 thanh toán cuối còn lại (${finalVal.toLocaleString('vi-VN')} ₫).`,
      terms: [
        'Điều 1: Lumina EMS chịu trách nhiệm toàn bộ thiết kế, lắp đặt thiết bị âm thanh ánh sáng, tiệc và điều phối nhân sự theo đúng phụ lục bóc tách kỹ thuật.',
        'Điều 2: Đối tác có nghĩa vụ bàn giao mặt bằng đúng thời gian và cử đại diện có thẩm quyền nghiệm thu.',
        'Điều 3: Thanh toán đúng theo các đợt quy định. Miễn trừ trách nhiệm trong các tình huống bất khả kháng có xác nhận từ cơ quan chức năng.'
      ],
      items: chosenPlan?.items || [],
      paymentSchedule: [
        {
          installment: 1,
          desc: `Đợt 1: Tiền đặt cọc (${depositRate}% giá trị HĐ) — Khóa hội trường & giữ thiết bị`,
          amount: depositVal,
          dueDate: depositDueDate,
          status: 'PENDING',
          depositStatus: 'NOT_PAID',
          transferContent: `LUMINA ${contractId} DOT1`,
          paidDate: null,
          invoiceUrl: '#'
        },
        {
          installment: 2,
          desc: 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật sân khấu',
          amount: stage2Val,
          dueDate: new Date(Date.now() + 10 * 86400000).toLocaleDateString('vi-VN'),
          status: 'PENDING',
          transferContent: `LUMINA ${contractId} DOT2`,
          paidDate: null,
          invoiceUrl: '#'
        },
        {
          installment: 3,
          desc: 'Đợt 3: Thanh toán cuối còn lại & quyết toán hợp đồng sau sự kiện',
          amount: finalVal,
          dueDate: new Date(Date.now() + 20 * 86400000).toLocaleDateString('vi-VN'),
          status: 'PENDING',
          transferContent: `LUMINA ${contractId} DOT3`,
          paidDate: null,
          invoiceUrl: '#'
        }
      ]
    };

    const existingContracts = getPartnerContracts(currentUser);
    const updatedContracts = [newContract, ...existingContracts.filter(c => c.id !== newContract.id && (!newContract.proposalId || c.proposalId !== newContract.proposalId))];
    savePartnerContracts(currentUser, updatedContracts);
    localStorage.setItem(`partner_selected_plan_${userKey}`, planKey);

    // Gửi cập nhật trạng thái AWAITING_DEPOSIT & tạo Hợp đồng trên backend với đúng giá trị phương án đã chọn
    if (proposalId) {
      try {
        const partnerId = currentUser?.id || currentUser?._id;
        await fetchGraphQL(`mutation M($proposalId: ID!, $partnerId: ID, $action: String!, $note: String, $chosenPlanJson: String) {
          respondProposalQuotation(proposalId: $proposalId, partnerId: $partnerId, action: $action, note: $note, chosenPlanJson: $chosenPlanJson) {
            id
            status
          }
        }`, {
          proposalId,
          partnerId,
          action: 'ACCEPT',
          note: `Đối tác xác nhận chốt phương án: ${planName}`,
          chosenPlanJson: JSON.stringify({
            planKey,
            planName,
            totalAmount: totalVal,
            depositRate
          })
        });
      } catch (e) {
        console.warn('Lỗi gọi respondProposalQuotation:', e);
      }

      // Kích hoạt giữ chỗ tạm thời có hạn trên lịch NCC
      try {
        await fetchGraphQL(`
          mutation SelectOpt($eventId: ID!, $selectedTier: String!, $selectedOptionData: String!) {
            partnerSelectProposalOption(eventId: $eventId, selectedTier: $selectedTier, selectedOptionData: $selectedOptionData) {
              success
              message
              holdExpiresAt
            }
          }
        `, {
          eventId: proposalId,
          selectedTier: planKey,
          selectedOptionData: JSON.stringify({
            tier: planKey,
            tierName: planName,
            partnerSellPrice: totalVal,
            items: chosenPlan?.items || []
          })
        });
      } catch (err) {
        console.warn('Lỗi giữ chỗ tạm lịch NCC:', err.message);
      }
    }

    // Đồng bộ trạng thái ngay lập tức trong React state để giao diện chuyển sang bước Hợp đồng & Thanh toán
    setServerProposal(prev => prev ? { ...prev, status: 'AWAITING_DEPOSIT' } : null);

    // Cập nhật trạng thái local
    const events = getPartnerEvents(currentUser);
    if (events.length > 0) {
      events[0].status = 'AWAITING_DEPOSIT';
      events[0].statusText = 'Đã chọn phương án — Chờ ký hợp đồng & chuyển khoản cọc';
      events[0].statusColor = '#059669';
      events[0].budget = totalVal;
      events[0].depositStatus = 'NOT_PAID';
      events[0].isTentativeHold = true;
      localStorage.setItem(`partner_events_${userKey}`, JSON.stringify(events));
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('lumina_deposit_updated'));
    }

    setSubmittingPlan(false);
    setInlineFeedback({
      type: 'success',
      message: `Đã xác nhận chọn phương án "${planName}" (${totalVal.toLocaleString('vi-VN')} ₫)! Hợp đồng #${contractId} đã được khởi tạo, vui lòng ký hợp đồng và chuyển khoản đặt cọc để Kế toán xác nhận.`
    });
  };

  // Bước 4: Đối tác từ chối báo giá (Yêu cầu kết thúc)
  const handleRejectQuotation = async (reasonInput) => {
    const reason = String(reasonInput || rejectReason || '').trim();
    if (!reason) {
      setInlineFeedback({ type: 'warning', message: 'Bước 4 quy định: Từ chối báo giá bắt buộc phải nhập lý do cụ thể.' });
      return;
    }
    setShowRejectModal(false);
    setRejectReason('');

    const localProposalId = /^[a-f0-9]{24}$/i.test(String(latestLocalEvent?.id || '')) ? latestLocalEvent.id : null;
    const proposalId = serverProposal?.id || localProposalId;

    if (proposalId) {
      try {
        const partnerId = currentUser?.id || currentUser?._id;
        await fetchGraphQL(`mutation M($proposalId: ID!, $partnerId: ID, $action: String!, $note: String) {
          respondProposalQuotation(proposalId: $proposalId, partnerId: $partnerId, action: $action, note: $note) {
            id
            status
          }
        }`, {
          proposalId,
          partnerId,
          action: 'REJECT',
          note: reason.trim()
        });
      } catch (e) {
        console.warn('Lỗi gọi respondProposalQuotation:', e);
      }
    }

    // Cập nhật state serverProposal
    setServerProposal(prev => prev ? { ...prev, status: 'REJECTED_BY_PARTNER', reviewNote: reason.trim() } : null);

    // Cập nhật trạng thái local events
    const events = getPartnerEvents(currentUser);
    if (events.length > 0) {
      events[0].status = 'REJECTED_BY_PARTNER';
      events[0].statusText = 'Đối tác đã từ chối báo giá — Hồ sơ kết thúc';
      events[0].statusColor = '#EF4444';
      events[0].reviewNote = reason.trim();
      localStorage.setItem(`partner_events_${userKey}`, JSON.stringify(events));
    }

    setInlineFeedback({
      type: 'warning',
      message: `Bạn đã từ chối bảng báo giá. Yêu cầu tổ chức sự kiện đã chính thức kết thúc tại đây (Trạng thái: REJECTED_BY_PARTNER).`
    });
  };

  // S1: Đối tác yêu cầu chỉnh sửa báo giá (Bước 6)
  const handleRequestRevisionQuotation = async () => {
    const currentRevisions = Number(serverProposal?.revisionCount || 0);
    const maxRevisions = Number(serverProposal?.maxRevisionsAllowed || 3);
    if (currentRevisions >= maxRevisions) {
      alert(`Đã đạt giới hạn tối đa ${maxRevisions} lần yêu cầu điều chỉnh báo giá. Quý đối tác vui lòng liên hệ trực tiếp Quản lý sự kiện hoặc Nhân viên phụ trách.`);
      return;
    }

    const note = window.prompt(
      `[YÊU CẦU ĐIỀU CHỈNH BÁO GIÁ] (Lần ${currentRevisions + 1}/${maxRevisions})\n\nVui lòng nhập cụ thể các hạng mục chi phí hoặc phương án quý đối tác mong muốn Lumina điều chỉnh (Bắt buộc):`,
      'Mong muốn giảm bớt hạng mục màn hình LED hoặc tối ưu chi phí âm thanh'
    );
    if (note === null) return;
    if (!note.trim()) {
      alert('Bước 6 quy định: Yêu cầu chỉnh sửa báo giá bắt buộc phải nhập ghi chú/lý do cụ thể.');
      return;
    }

    const localProposalId = /^[a-f0-9]{24}$/i.test(String(latestLocalEvent?.id || '')) ? latestLocalEvent.id : null;
    const proposalId = serverProposal?.id || localProposalId;

    if (proposalId) {
      try {
        await fetchGraphQL(`mutation ReqRev($proposalId: ID!, $note: String!) {
          requestProposalRevision(proposalId: $proposalId, note: $note) {
            id
            status
            revisionCount
            revisionNote
          }
        }`, {
          proposalId,
          note: note.trim()
        });

        setServerProposal(prev => prev ? { 
          ...prev, 
          status: 'REVISION_REQUESTED', 
          revisionCount: currentRevisions + 1,
          revisionNote: note.trim() 
        } : null);

        setInlineFeedback({
          type: 'success',
          message: `Đã gửi yêu cầu điều chỉnh báo giá (Lần ${currentRevisions + 1}/${maxRevisions}) đến Nhân viên tổ chức sự kiện thành công! Chuyên viên sẽ lập lại phương án sơ bộ và gửi phiên bản báo giá mới.`
        });
      } catch (err) {
        alert('Lỗi khi gửi yêu cầu sửa báo giá: ' + err.message);
      }
    }
  };

  // Đối tác nộp thông báo "Tôi đã chuyển tiền"
  const handleOpenDepositModal = () => {
    setDepositForm({
      paidAmount: requiredDepositAmount,
      transferDate: new Date().toISOString().split('T')[0],
      bankTxRef: `VCB-TX-${Math.floor(1000000 + Math.random() * 9000000)}`,
      proofFile: 'uy_nhiem_chi_chuyen_khoan.pdf',
      note: `Thanh toán cọc ${depositRate}% cho hợp đồng #${contractId}`
    });
    setShowDepositModal(true);
  };

  const handleSubmitDepositPayment = async () => {
    const paidVal = Number(depositForm.paidAmount) || requiredDepositAmount;
    const txRef = depositForm.bankTxRef || `CK-${Date.now().toString().slice(-6)}`;

    // 1. Gửi thông báo đã chuyển khoản lên GraphQL backend để Kế toán thấy ngay kể cả khác trình duyệt
    const propId = /^[0-9a-fA-F]{24}$/.test(String(serverProposal?.id || '')) ? serverProposal.id : null;
    try {
      await fetchGraphQL(`
        mutation ReportTransfer(
          $contractId: ID
          $proposalId: ID
          $contractCode: String
          $title: String
          $totalAmount: Float
          $installment: Int!
          $reportedAmount: Float
          $bankReference: String
          $transferContent: String
          $note: String
        ) {
          partnerReportInstallmentTransfer(
            contractId: $contractId
            proposalId: $proposalId
            contractCode: $contractCode
            title: $title
            totalAmount: $totalAmount
            installment: $installment
            reportedAmount: $reportedAmount
            bankReference: $bankReference
            transferContent: $transferContent
            note: $note
          ) {
            success
            message
            status
          }
        }
      `, {
        contractId: currentContract?.rawId || null,
        proposalId: propId,
        contractCode: contractId,
        title: eventTitle,
        totalAmount: grandTotal,
        installment: 1,
        reportedAmount: paidVal,
        bankReference: txRef,
        transferContent,
        note: depositForm.note
      });
    } catch (e) {
      console.warn('Lỗi đồng bộ báo chuyển khoản lên máy chủ:', e?.message);
    }

    // 2. Đồng bộ trạng thái hàng chờ & hợp đồng cục bộ
    submitPartnerDepositPayment(currentUser, {
      contractId,
      eventId: serverProposal?.id || latestLocalEvent?.id,
      eventTitle,
      totalAmount: grandTotal,
      requiredDeposit: requiredDepositAmount,
      depositRate,
      paidAmount: paidVal,
      transferDate: depositForm.transferDate,
      bankTxRef: txRef,
      proofFile: depositForm.proofFile,
      note: depositForm.note
    });

    setShowDepositModal(false);
    setDepositRequests(getDepositRequests());
    setInlineFeedback({
      type: 'success',
      message: `✓ Đã gửi xác nhận chuyển khoản cọc (${paidVal.toLocaleString('vi-VN')} ₫) sang bộ phận Kế toán! Trạng thái: Chờ Kế toán kiểm tra sao kê và xác nhận đã nhận tiền.`
    });
  };

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Tiêu đề & Phiên bản */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'none', marginBottom: 4 }}>
            <DollarSign size={16} /> Bảng Báo Giá Chi Tiết Theo Hạng Mục (Catalog &amp; Margin)
          </div>
          <h2 className="page-title" style={{ margin: 0 }}>
            Báo Giá &amp; So Sánh 3 Phương Án Triển Khai
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Dự án: <strong style={{ color: 'var(--text-headline)' }}>{eventTitle}</strong> • Ngân sách mục tiêu: <strong style={{ color: 'var(--limelight)' }}>{(Number(partnerBudget) || 0).toLocaleString('vi-VN')} ₫</strong> • Quy mô: <strong style={{ color: 'var(--text-headline)' }}>{guestCount.toLocaleString('vi-VN')} khách</strong>.
          </p>
          {serverProposalsList.length > 1 && (
            <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Chọn hồ sơ sự kiện:</span>
              <select
                className="form-control"
                style={{ width: 'auto', minWidth: 260, padding: '4px 10px', fontSize: '0.82rem' }}
                value={serverProposal?.id || ''}
                onChange={e => {
                  const found = serverProposalsList.find(p => p.id === e.target.value);
                  if (found) {
                    setAcceptedPlan(null);
                    setServerProposal(found);
                  }
                }}
              >
                {serverProposalsList.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.status})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Lịch sử phiên bản & Xem báo giá đóng dấu */}
        {isQuotedState && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button 
              className="btn outline" 
              style={{ fontSize: '0.8rem', padding: '6px 12px', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
              onClick={() => setShowQuoteDocModal(true)}
            >
              <Download size={14} /> Xem &amp; In Báo Giá (Có Mộc Đỏ)
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--raised)', padding: '6px 12px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
              <History size={16} color="var(--text-muted)" />
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Phiên bản:</span>
              {['v1 (Dự thảo)', 'v2 (Khảo sát)', 'v3 (Đã duyệt)'].map((ver, idx) => {
                const code = `v${idx + 1}`;
                return (
                  <button
                    key={code}
                    className={`badge ${activeVersion === code ? 'blue' : 'outline'}`}
                    style={{ cursor: 'pointer', fontSize: '0.75rem', padding: '4px 8px' }}
                    onClick={() => setActiveVersion(code)}
                  >
                    {ver}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Thông báo phản hồi nội tuyến (Thay thế alert) */}
      {inlineFeedback && (
        <div style={{
          padding: '12px 18px',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: inlineFeedback.type === 'success' ? '#064e3b' : '#78350f',
          border: `1px solid ${inlineFeedback.type === 'success' ? '#10b981' : '#f59e0b'}`,
          color: '#ffffff',
          fontWeight: 600,
          fontSize: '0.88rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {inlineFeedback.type === 'success' ? <CheckCircle2 size={18} color="#10b981" /> : <AlertTriangle size={18} color="#f59e0b" />}
            <span>{inlineFeedback.message}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setInlineFeedback(null)} 
            style={{ background: 'none', border: 'none', color: 'var(--text-headline)', cursor: 'pointer', fontWeight: 600 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ══ STEPPER TIẾN TRÌNH TRẠNG THÁI THỰC TẾ ══ */}
      <ProposalStatusStepper currentStatus={currentStatus === 'NO_REQUEST' ? 'SUBMITTED' : currentStatus} />

      {/* ══ BANNER THÔNG BÁO THEO TRẠNG THÁI THỰC TẾ (ĐỘ TƯƠNG PHẢN CAO - KHÔNG BỊ MỜ) ══ */}
      {isAccepted && (
        <div 
          className="panel" 
          style={{ 
            padding: '24px 28px', 
            background: '#111827', 
            border: '2px solid #10B981', 
            borderRadius: 16,
            boxShadow: 'none',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 20
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '2px solid #34D399' }}>
              <CheckCircle2 size={32} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#A7F3D0', fontWeight: 600, fontSize: '0.85rem', textTransform: 'none', letterSpacing: '0.04em', marginBottom: 4 }}>
                ✓ ĐỐI TÁC ĐÃ CHỐT PHƯƠNG ÁN BÁO GIÁ THÀNH CÔNG
              </div>
              <h3 style={{ margin: 0, color: 'var(--text-headline)', fontSize: '1.4rem', fontWeight: 600 }}>
                Phương Án Đã Chọn: <span style={{ color: '#6EE7B7' }}>{activeSelectedPlan?.name || 'Phương Án 2: Tiêu Chuẩn'}</span>
              </h3>
              <p style={{ margin: '6px 0 0', color: '#ECFDF5', fontSize: '0.92rem', lineHeight: 1.5, fontWeight: 500 }}>
                Tổng ngân sách gói: <strong style={{ color: 'var(--text-headline)' }}>{(Number(grandTotal) || 350000000).toLocaleString('vi-VN')} ₫</strong> (Đã gồm VAT 8%).
                Báo giá đã được khóa. Vui lòng hoàn tất <strong>Ký Hợp Đồng &amp; Đặt Cọc {depositRate}%</strong> ở Thẻ Cọc bên dưới.
              </p>
            </div>
          </div>

          <button
            className="btn"
            style={{ 
              background: '#FFFFFF', 
              color: '#064E3B', 
              fontWeight: 600, 
              padding: '13px 26px', 
              fontSize: '0.95rem', 
              borderRadius: 12,
              display: 'flex', 
              alignItems: 'center', 
              gap: 10, 
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
              border: 'none',
              cursor: 'pointer'
            }}
            onClick={() => onNavigate('contracts')}
          >
            Xem Hợp Đồng &amp; Lịch Thanh Toán <ArrowRight size={18} />
          </button>
        </div>
      )}

      {/* ══ PHẦN A: THẺ CỌC TRÊN TRANG BÁO GIÁ (HIỂN THỊ SAU KHI CHỐT PHƯƠNG ÁN) ══ */}
      {isAccepted && (
        <div 
          className="panel"
          style={{
            padding: 26,
            borderRadius: 16,
            border: '2px solid rgba(2, 132, 199, 0.4)',
            background: 'var(--raised)',
            boxShadow: '0 12px 36px rgba(0, 0, 0, 0.4)'
          }}
        >
          {/* Header Thẻ Cọc */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 16, marginBottom: 20 }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.78rem', fontWeight: 600, textTransform: 'none' }}>
                <CreditCard size={15} /> Thẻ Thanh Toán Đặt Cọc Hợp Đồng (Theo Quy Định Hợp Đồng)
              </div>
              <h3 style={{ margin: '4px 0 0', color: 'var(--text-headline)', fontSize: '1.25rem', fontWeight: 600 }}>
                Hợp Đồng #{contractId} • Cọc {depositRate}% Khóa Hội Trường &amp; Thiết Bị
              </h3>
            </div>

            {/* Trạng thái cọc Badge */}
            <div>
              {depositStatus === 'CONFIRMED' && (
                <span className="badge" style={{ background: '#10B981', color: '#000', fontSize: '0.85rem', fontWeight: 600, padding: '6px 14px' }}>
                  ✓ ĐÃ XÁC NHẬN CỌC (ĐÃ MỞ KHÓA TRIỂN KHAI)
                </span>
              )}
              {depositStatus === 'PENDING_CONFIRM' && (
                <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#F59E0B', border: '1px solid #F59E0B', fontSize: '0.85rem', fontWeight: 600, padding: '6px 14px' }}>ĐÃ BÁO CHUYỂN — CHỜ KẾ TOÁN ĐỐI CHIẾU SAO KÊ
                </span>
              )}
              {depositStatus === 'PARTIALLY_PAID' && (
                <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#EF4444', border: '1px solid #EF4444', fontSize: '0.85rem', fontWeight: 600, padding: '6px 14px' }}>CỌC THIẾU — CHƯA MỞ KHÓA TRIỂN KHAI
                </span>
              )}
              {depositStatus === 'OVER_PAID' && (
                <span className="badge" style={{ background: '#10B981', color: '#000', fontSize: '0.85rem', fontWeight: 600, padding: '6px 14px' }}>
                  ✓ ĐÃ XÁC NHẬN CỌC (CHUYỂN THỪA)
                </span>
              )}
              {depositStatus === 'REJECTED' && (
                <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.25)', color: '#EF4444', border: '1px solid #EF4444', fontSize: '0.85rem', fontWeight: 600, padding: '6px 14px' }}>
                  ✕ TỪ CHỐI CỌC (CẦN NỘP LẠI)
                </span>
              )}
              {depositStatus === 'NOT_PAID' && (
                <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.08)', color: 'var(--text-body)', border: '1px solid rgba(255, 255, 255, 0.2)', fontSize: '0.85rem', fontWeight: 600, padding: '6px 14px' }}>CHƯA THANH TOÁN CỌC
                </span>
              )}
            </div>
          </div>

          {/* 3 BƯỚC HIỂN THỊ TIẾN TRÌNH TRẠNG THÁI */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, marginBottom: 22 }}>
            <div style={{
              padding: '14px 18px',
              borderRadius: 12,
              background: currentContract?.signedDate ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${currentContract?.signedDate ? '#10B981' : 'var(--border-subtle)'}`
            }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600 }}>Bước 1</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                {currentContract?.signedDate ? <CheckCircle2 size={16} color="#10B981" /> : <Clock size={16} color="#888" />}
                Ký Hợp Đồng Điện Tử (E-Sign)
              </div>
              <div style={{ fontSize: '0.78rem', color: currentContract?.signedDate ? '#10B981' : '#aaa', marginTop: 4 }}>
                {currentContract?.signedDate ? `✓ Đã ký bởi ${currentContract.signedBy || 'Đối tác'}` : 'Chờ ký tại mục Hợp đồng'}
              </div>
            </div>

            <div style={{
              padding: '14px 18px',
              borderRadius: 12,
              background: (depositStatus === 'PENDING_CONFIRM' || depositStatus === 'CONFIRMED' || depositStatus === 'OVER_PAID') ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${(depositStatus === 'PENDING_CONFIRM' || depositStatus === 'CONFIRMED' || depositStatus === 'OVER_PAID') ? '#10B981' : 'var(--border-subtle)'}`
            }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600 }}>Bước 2</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                {(depositStatus === 'PENDING_CONFIRM' || depositStatus === 'CONFIRMED' || depositStatus === 'OVER_PAID') ? <CheckCircle2 size={16} color="#10B981" /> : <Clock size={16} color="#888" />}
                Chuyển Tiền Cọc
              </div>
              <div style={{ fontSize: '0.78rem', color: (depositStatus === 'PENDING_CONFIRM' || depositStatus === 'CONFIRMED') ? '#10B981' : '#aaa', marginTop: 4 }}>
                {depositStatus === 'NOT_PAID' ? 'Bấm "Tôi đã chuyển tiền"' : `Đã chuyển: ${(depositRequestInQueue?.paidAmount || requiredDepositAmount).toLocaleString('vi-VN')} ₫`}
              </div>
            </div>

            <div style={{
              padding: '14px 18px',
              borderRadius: 12,
              background: depositStatus === 'CONFIRMED' ? 'rgba(16, 185, 129, 0.18)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${depositStatus === 'CONFIRMED' ? '#10B981' : 'var(--border-subtle)'}`
            }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600 }}>Bước 3</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                {depositStatus === 'CONFIRMED' ? <CheckCircle2 size={16} color="#10B981" /> : <Clock size={16} color="#888" />}
                Lumina Kế Toán Xác Nhận
              </div>
              <div style={{ fontSize: '0.78rem', color: depositStatus === 'CONFIRMED' ? '#10B981' : '#aaa', marginTop: 4 }}>
                {depositStatus === 'CONFIRMED' ? '✓ Đã khớp sao kê VCB & mở khóa' : 'Kế toán đối chiếu sao kê'}
              </div>
            </div>
          </div>

          {/* 4 Chỉ số tài chính của Thẻ cọc */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
            <div style={{ padding: 14, background: 'var(--raised)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'none' }}>Tổng Giá Trị Hợp Đồng</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--text-headline)', marginTop: 4 }}>
                {grandTotal.toLocaleString('vi-VN')} ₫
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                Trước thuế: {subtotalBeforeVat.toLocaleString('vi-VN')} ₫ + VAT: {vatAmount.toLocaleString('vi-VN')} ₫
              </div>
            </div>

            <div style={{ padding: 14, background: 'var(--raised)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'none' }}>Tỷ Lệ Đặt Cọc Theo HĐ</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--spotlight)', marginTop: 4 }}>
                {depositRate}% Giá Trị
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                Quy định hợp đồng #{contractId}
              </div>
            </div>

            <div style={{ padding: 14, background: 'rgba(16, 185, 129, 0.08)', borderRadius: 10, border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              <div style={{ fontSize: '0.75rem', color: '#10B981', textTransform: 'none', fontWeight: 600 }}>Số Tiền Cọc Cần Chuyển</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#10B981', marginTop: 4 }}>
                {requiredDepositAmount.toLocaleString('vi-VN')} ₫
              </div>
              <div style={{ fontSize: '0.72rem', color: '#10B981', marginTop: 2, fontWeight: 600 }}>
                {grandTotal.toLocaleString('vi-VN')} x {depositRate}%
              </div>
            </div>

            <div style={{ padding: 14, background: 'var(--raised)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'none' }}>Hạn Chót Thanh Toán</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#F59E0B', marginTop: 4 }}>
                {depositDueDate}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                Trong vòng 3 ngày làm việc sau khi chốt
              </div>
            </div>
          </div>

          {/* Chi tiết Tài khoản nhận chuyển khoản hợp đồng (Không dùng QR/VietQR theo quy trình B2B) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20, alignItems: 'center', background: 'var(--raised)', padding: 18, borderRadius: 14, border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-body)', lineHeight: 1.8 }}>
              <div style={{ fontWeight: 600, color: 'var(--spotlight)', textTransform: 'none', fontSize: '0.82rem', marginBottom: 6 }}>
                Thông Tin Chuyển Khoản Ngân Hàng Chính Thức (Lumina EMS)
              </div>
              <div>Ngân hàng nhận: <strong style={{ color: 'var(--text-headline)' }}>{LUMINA_BANK_CONFIG.bankName}</strong></div>
              <div>Số tài khoản: <strong style={{ color: 'var(--spotlight)', fontSize: '1.12rem', letterSpacing: '0.01em' }}>{LUMINA_BANK_CONFIG.accountNumber}</strong></div>
              <div>Chủ tài khoản: <strong style={{ color: 'var(--text-headline)' }}>{LUMINA_BANK_CONFIG.accountHolder} ({LUMINA_BANK_CONFIG.branch})</strong></div>
              <div style={{ marginTop: 6 }}>
                Nội dung chuyển khoản: <strong style={{ color: 'var(--limelight)', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: 4 }}>{transferContent}</strong>
              </div>
              <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn outline"
                  style={{ fontSize: '0.78rem', padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 6 }}
                  onClick={handleCopyBankInfo}
                >
                  {copiedBankInfo ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                  {copiedBankInfo ? 'Đã sao chép thông tin' : 'Sao chép thông tin chuyển khoản'}
                </button>
              </div>
            </div>

            <div style={{ padding: 14, borderRadius: 12, background: 'var(--canvas)', border: '1px solid var(--border-default)', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <div style={{ fontWeight: 600, color: 'var(--text-headline)', marginBottom: 6 }}>
                Hướng dẫn thanh toán hợp đồng đối tác:
              </div>
              <div>1. Chuyển khoản đúng số tiền <strong>{requiredDepositAmount.toLocaleString('vi-VN')} ₫</strong> vào tài khoản nhận với nội dung <code>{transferContent}</code>.</div>
              <div>2. Bấm <strong>"Tôi đã chuyển khoản — Gửi Kế toán"</strong> hoặc vào mục <strong>Hợp đồng &amp; Thanh toán</strong> để in hóa đơn &amp; gửi xác nhận chuyển khoản.</div>
              <div>3. Bộ phận <strong>Kế toán</strong> kiểm tra sao kê và bấm xác nhận đã nhận tiền để mở khóa bước tiếp theo.</div>
            </div>
          </div>

          {/* Banner phản hồi trạng thái Kế toán & Nút thao tác */}
          <div style={{ marginTop: 20 }}>
            {depositStatus === 'CONFIRMED' && (
              <div style={{ padding: 16, background: '#064e3b', borderRadius: 10, border: '1px solid #10b981', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle2 size={24} color="#34d399" />
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>Kế toán Lumina đã đối chiếu sao kê và xác nhận đủ cọc!</div>
                    <div style={{ fontSize: '0.8rem', color: '#a7f3d0' }}>
                      Mã phiếu thu: <strong>{depositRequestInQueue?.reconcileRecord?.receiptNo || currentContract?.receiptNo || 'PT-2026-9812'}</strong> • Đã sinh bút toán Nợ TK 1121 / Có TK 131 • Sự kiện đã mở khóa sang giai đoạn Triển Khai (EXECUTING).
                    </div>
                  </div>
                </div>
                <button 
                  className="btn" 
                  style={{ background: '#10B981', color: '#000', fontWeight: 600, fontSize: '0.82rem' }}
                  onClick={() => onNavigate('contracts')}
                >
                  Xem Phiếu Thu Điện Tử →
                </button>
              </div>
            )}

            {depositStatus === 'PENDING_CONFIRM' && (
              <div style={{ padding: 16, background: 'rgba(245, 158, 11, 0.1)', borderRadius: 10, border: '1px solid #f59e0b', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Clock size={24} color="#f59e0b" />
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>Đã gửi thông báo chuyển cọc — Chờ Kế toán đối chiếu sao kê ngân hàng</div>
                    <div style={{ fontSize: '0.8rem', color: '#fcd34d' }}>
                      Số tiền đã báo: <strong>{(depositRequestInQueue?.paidAmount || requiredDepositAmount).toLocaleString('vi-VN')} ₫</strong> • Mã giao dịch: <strong>{depositRequestInQueue?.bankTxRef || 'VCB-TX-PENDING'}</strong> • Chứng từ: {depositRequestInQueue?.proofFile || 'uy_nhiem_chi.pdf'}.
                    </div>
                  </div>
                </div>
                <button 
                  className="btn outline" 
                  style={{ borderColor: '#f59e0b', color: '#f59e0b', fontSize: '0.82rem' }}
                  onClick={handleOpenDepositModal}
                >
                  Cập Nhật Lại Chứng Từ
                </button>
              </div>
            )}

            {depositStatus === 'PARTIALLY_PAID' && (
              <div style={{ padding: 16, background: 'rgba(239, 68, 68, 0.1)', borderRadius: 10, border: '1px solid #ef4444', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AlertCircle size={24} color="#ef4444" />
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>Kế toán báo nhận cọc THIẾU — Sự kiện chưa được mở khóa</div>
                    <div style={{ fontSize: '0.8rem', color: '#fca5a5' }}>
                      Thực nhận trên sao kê: <strong>{(depositRequestInQueue?.actualReceived || 0).toLocaleString('vi-VN')} ₫</strong> / Yêu cầu: <strong>{requiredDepositAmount.toLocaleString('vi-VN')} ₫</strong>. Còn thiếu: <strong>{(requiredDepositAmount - (depositRequestInQueue?.actualReceived || 0)).toLocaleString('vi-VN')} ₫</strong>.
                      {depositRequestInQueue?.reconcileRecord?.note && ` (Ghi chú Kế toán: ${depositRequestInQueue.reconcileRecord.note})`}
                    </div>
                  </div>
                </div>
                <button 
                  className="btn" 
                  style={{ background: '#ef4444', color: '#fff', fontWeight: 600, fontSize: '0.82rem' }}
                  onClick={handleOpenDepositModal}
                >
                  Chuyển Tiền Bổ Sung Ngay
                </button>
              </div>
            )}

            {depositStatus === 'REJECTED' && (
              <div style={{ padding: 16, background: 'rgba(239, 68, 68, 0.15)', borderRadius: 10, border: '1px solid #ef4444', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <XCircle size={24} color="#ef4444" />
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>Lệnh chuyển cọc bị Kế toán từ chối</div>
                    <div style={{ fontSize: '0.8rem', color: '#fca5a5' }}>
                      Lý do: <strong>{depositRequestInQueue?.reconcileRecord?.note || 'Thông tin sao kê hoặc chứng từ không hợp lệ.'}</strong> Vui lòng kiểm tra lại lệnh chuyển tiền và nộp lại chứng từ.
                    </div>
                  </div>
                </div>
                <button 
                  className="btn" 
                  style={{ background: '#ef4444', color: '#fff', fontWeight: 600, fontSize: '0.82rem' }}
                  onClick={handleOpenDepositModal}
                >
                  Nộp Lại Chứng Từ Cọc
                </button>
              </div>
            )}

            {depositStatus === 'NOT_PAID' && (
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn"
                  style={{
                    background: '#059669', color: '#fff',
                    fontWeight: 600,
                    fontSize: '0.92rem',
                    padding: '12px 24px',
                    boxShadow: 'none'
                  }}
                  onClick={handleOpenDepositModal}
                >
                  <CreditCard size={18} style={{ marginRight: 6 }} /> Tôi Đã Chuyển Tiền
                </button>
                <button
                  type="button"
                  className="btn outline"
                  style={{ fontSize: '0.92rem', padding: '12px 20px', borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
                  onClick={() => onNavigate('contracts')}
                >
                  Xem Hợp Đồng &amp; E-Sign →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 1b. HỒ SƠ BỊ NV TỔ CHỨC TỪ CHỐI (BƯỚC 2) */}
      {isRejectedByOrganizer && (
        <div className="panel" style={{ padding: '22px 24px', background: 'rgba(239, 68, 68, 0.12)', border: '2px solid #EF4444', borderRadius: 16, display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <XCircle size={24} color="#EF4444" />
          </div>
          <div>
            <h3 style={{ margin: 0, color: '#EF4444', fontSize: '1.2rem', fontWeight: 600 }}>
              Yêu Cầu Tổ Chức Sự Kiện Đã Bị Từ Chối (REJECTED_BY_ORGANIZER)
            </h3>
            <p style={{ margin: '8px 0 0', color: 'var(--text-headline)', fontSize: '0.92rem', lineHeight: 1.5 }}>
              Lý do từ chối: <strong style={{ color: '#FCA5A5' }}>{serverProposal?.reviewNote || latestLocalEvent?.reviewNote || 'Hồ sơ không đáp ứng điều kiện khả thi về mặt bằng hoặc thời gian.'}</strong>
            </p>
            <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
              Theo quy trình chuẩn Bước 2: Yêu cầu kết thúc tại đây. Nếu có thắc mắc hoặc cần điều chỉnh đề xuất mới, quý đối tác vui lòng gửi lại yêu cầu khác.
            </p>
          </div>
        </div>
      )}

      {/* 1c. ĐỐI TÁC ĐÃ TỪ CHỐI BÁO GIÁ (BƯỚC 4) */}
      {isRejectedByPartner && (
        <div className="panel" style={{ padding: '22px 24px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: 16, display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <AlertTriangle size={24} color="#EF4444" />
          </div>
          <div>
            <h3 style={{ margin: 0, color: '#EF4444', fontSize: '1.2rem', fontWeight: 600 }}>
              Bạn Đã Từ Chối Bảng Báo Giá (REJECTED_BY_PARTNER)
            </h3>
            <p style={{ margin: '8px 0 0', color: 'var(--text-body)', fontSize: '0.92rem', lineHeight: 1.5 }}>
              Lý do từ chối: <strong style={{ color: 'var(--text-headline)' }}>{serverProposal?.reviewNote || latestLocalEvent?.reviewNote || 'Đối tác từ chối bảng báo giá.'}</strong>
            </p>
            <p style={{ margin: '6px 0 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              Theo quy trình chuẩn Bước 4: Yêu cầu tổ chức sự kiện đã chính thức kết thúc tại đây.
            </p>
          </div>
        </div>
      )}

      {/* 2. ĐÃ BÁO GIÁ NHƯNG CHƯA CHỌN (QUOTED) */}
      {isQuotedOnly && (
        <div className="panel" style={{ padding: '20px 24px', background: 'rgba(2, 132, 199, 0.1)', border: '1px solid rgba(2, 132, 199, 0.3)', borderRadius: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(2, 132, 199, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <FileText size={20} strokeWidth={1.5} color="var(--text-secondary)" />
            </div>
            <div>
              <h3 style={{ margin: 0, color: 'var(--text-headline)', fontSize: '1.15rem', fontWeight: 600 }}>
                3 Phương Án Báo Giá Đã Sẵn Sàng (QUOTED)
              </h3>
              <p style={{ margin: '4px 0 0', color: 'var(--text-body)', fontSize: '0.88rem', lineHeight: 1.5 }}>
                Chuyên viên tổ chức sự kiện đã bóc tách chi tiết kỹ thuật và chi phí theo danh mục và biên lãi chuẩn. Vui lòng chọn 1 trong 3 phương án bên dưới để tiến hành ký hợp đồng và nộp tiền cọc (Bước 5).
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn"
              style={{ background: '#059669', color: '#FFFFFF', padding: '10px 18px', fontSize: '0.86rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}
              onClick={() => setConfirmingPlanKey(selectedPlan || 'STANDARD')}
            >
              <CheckCircle2 size={16} /> Xác nhận chọn: {activeSelectedPlan?.name || 'Phương án đã chọn'}
            </button>
            <button 
              type="button" 
              className="btn outline" 
              style={{ color: '#F59E0B', borderColor: '#F59E0B', background: 'rgba(245, 158, 11, 0.12)', padding: '10px 18px', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}
              onClick={handleRequestRevisionQuotation}
              title="Yêu cầu điều chỉnh phương án hoặc giảm chi phí"
            >
              <FileText size={16} />Yêu Cầu Sửa Báo Giá {serverProposal?.revisionCount ? `(${serverProposal.revisionCount}/${serverProposal.maxRevisionsAllowed || 3})` : ''}
            </button>
            <button 
              type="button" 
              className="btn outline" 
              style={{ color: '#EF4444', borderColor: '#EF4444', background: 'rgba(239, 68, 68, 0.1)', padding: '10px 18px', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}
              onClick={() => { setRejectReason('Không phù hợp với ngân sách dự kiến'); setShowRejectModal(true); }}
            >
              <XCircle size={16} /> Từ Chối / Dừng Hồ Sơ
            </button>
          </div>
        </div>
      )}

      {/* 2b. ĐANG ĐIỀU CHỈNH BÁO GIÁ THEO YÊU CẦU ĐỐI TÁC (REVISION_REQUESTED) */}
      {(serverProposal?.status === 'REVISION_REQUESTED' || currentStatus === 'REVISION_REQUESTED') && (
        <div className="panel" style={{ padding: '22px 24px', background: 'rgba(245, 158, 11, 0.12)', border: '2px solid #F59E0B', borderRadius: 16, display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(245, 158, 11, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Clock size={24} color="#F59E0B" />
          </div>
          <div>
            <h3 style={{ margin: 0, color: '#F59E0B', fontSize: '1.2rem', fontWeight: 600 }}>
              Đang Chờ Chuyên Viên Điều Chỉnh Báo Giá (Lần {serverProposal?.revisionCount || 1}/{serverProposal?.maxRevisionsAllowed || 3})
            </h3>
            <p style={{ margin: '8px 0 0', color: 'var(--text-headline)', fontSize: '0.92rem', lineHeight: 1.5 }}>
              Yêu cầu chỉnh sửa của quý đối tác: <strong style={{ color: '#FDE68A' }}>"{serverProposal?.revisionNote || 'Đang chờ cập nhật lại phương án'}"</strong>
            </p>
            <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              Chuyên viên tổ chức sự kiện Lumina EMS đã nhận được thông báo chuông và đang lập lại phương án sơ bộ. Phiên bản báo giá mới sẽ tự động hiển thị tại đây ngay khi hoàn tất.
            </p>
          </div>
        </div>
      )}

      {/* 3. ĐÃ GỬI RFP (SUBMITTED) */}
      {isSubmittedOnly && (
        <div className="panel" style={{ padding: 24, background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: 16 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Clock size={24} color="#F59E0B" />
            </div>
            <div>
              <h3 style={{ margin: 0, color: 'var(--text-headline)', fontSize: '1.15rem', fontWeight: 600 }}>
                Hồ Sơ Yêu Cầu Đang Ở Trạng Thái: <span style={{ color: '#F59E0B' }}>Đã gửi (Submitted)</span>
              </h3>
              <p style={{ margin: '6px 0 0', color: 'var(--text-body)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Chuyên viên tổ chức sự kiện Lumina chưa mở hồ sơ tiếp nhận và chưa duyệt báo giá. Bảng báo giá 3 phương án <strong>Chưa được thiết lập</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4. ĐANG KHẢO SÁT (UNDER_REVIEW) */}
      {isUnderReview && (
        <div className="panel" style={{ padding: 24, background: 'rgba(2, 132, 199, 0.1)', border: '1px solid rgba(2, 132, 199, 0.3)', borderRadius: 16 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(2, 132, 199, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <FileText size={20} strokeWidth={1.5} color="var(--text-secondary)" />
            </div>
            <div>
              <h3 style={{ margin: 0, color: 'var(--text-headline)', fontSize: '1.15rem', fontWeight: 600 }}>
                Chuyên Viên Đang Khảo Sát &amp; Lập Dự Toán: <span style={{ color: 'var(--spotlight)' }}>UNDER_REVIEW</span>
              </h3>
              <p style={{ margin: '6px 0 0', color: 'var(--text-body)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Hồ sơ yêu cầu của bạn đã được nhân viên tiếp nhận. Đội ngũ kỹ thuật đang khảo sát địa điểm và tính toán định mức thiết bị.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ══ SO SÁNH 3 PHƯƠNG ÁN ĐẶT CẠNH NHAU (TƯƠNG PHẢN ĐỦ ĐỌC - KHÔNG MỜ) ══ */}
      {hasQuotes && (
        <>
          {/* ══ BƯỚC 3 & 4 CANONICAL: KẾ HOẠCH SƠ BỘ KÈM BÁO GIÁ ══ */}
          {effectivePreliminaryPlan && (
            <div className="panel" style={{ padding: 22, marginBottom: 20, borderRadius: 14, border: '1px solid var(--border-subtle)', background: 'var(--raised)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="badge" style={{ background: 'rgba(2, 132, 199, 0.15)', color: 'var(--spotlight)', border: '1px solid rgba(2, 132, 199, 0.3)', fontSize: '0.75rem', fontWeight: 600 }}>BƯỚC 3 &amp; 4 CANONICAL
                    </span>
                    <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>Kế Hoạch Sơ Bộ Của Sự Kiện (Do Chuyên Viên Lumina Thiết Lập)
                    </h3>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-body)' }}>
                    Kế hoạch sơ bộ về concept, tiến độ, mặt bằng và nhân sự gửi kèm theo 3 phương án báo giá để Quý đối tác đánh giá toàn diện trước khi chọn phương án.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn outline"
                  style={{ padding: '6px 14px', fontSize: '0.8rem', color: 'var(--spotlight)', borderColor: 'var(--spotlight)' }}
                  onClick={() => setShowPreliminaryPlan(!showPreliminaryPlan)}
                >
                  {showPreliminaryPlan ? '▲ Thu Gọn Kế Hoạch Sơ Bộ' : '▼ Mở Rộng Xem Chi Tiết Kế Hoạch Sơ Bộ'}
                </button>
              </div>

              {showPreliminaryPlan && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Khối 1: Concept & Mục tiêu */}
                  <div style={{ background: 'var(--raised)', padding: 14, borderRadius: 10, border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--spotlight)', marginBottom: 6 }}>1. Concept &amp; Định Hướng Tổ Chức Sơ Bộ:
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-headline)', lineHeight: 1.5 }}>
                      {effectivePreliminaryPlan.concept}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginTop: 10, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <div><strong>Quy mô khán giả:</strong> {effectivePreliminaryPlan.guestCount || guestCount} người</div>
                      <div><strong>Địa điểm khảo sát:</strong> {effectivePreliminaryPlan.location || eventLocation}</div>
                      <div><strong>Ngày dự kiến:</strong> {effectivePreliminaryPlan.targetDate || '2027-01-26'}</div>
                      <div><strong>Loại hình:</strong> {effectivePreliminaryPlan.eventType || 'PUBLIC'}</div>
                    </div>
                  </div>

                  {/* Khối 2: Timeline 7 mốc */}
                  <div style={{ background: 'var(--raised)', padding: 14, borderRadius: 10, border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--spotlight)', marginBottom: 8 }}>2. Khung Thời Gian &amp; Các Mốc Triển Khai Sơ Bộ (Milestones Timeline):
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {(effectivePreliminaryPlan.milestones || []).map((m, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: '0.82rem', padding: '4px 0' }}>
                          <span style={{ minWidth: 160, color: 'var(--limelight)', fontWeight: 600 }}>{m.phase}:</span>
                          <span style={{ color: 'var(--text-body)' }}>{m.task}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Khối 3: Mặt bằng & Kỹ thuật & Nhân sự */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                    <div style={{ background: 'var(--raised)', padding: 12, borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)', fontSize: '0.82rem' }}>
                      <div style={{ fontWeight: 600, color: 'var(--spotlight)', marginBottom: 4 }}>Mặt Bằng &amp; Bố Trí Không Gian:</div>
                      <div style={{ color: 'var(--text-body)', lineHeight: 1.4 }}>{effectivePreliminaryPlan.venueLayout}</div>
                    </div>
                    <div style={{ background: 'var(--raised)', padding: 12, borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)', fontSize: '0.82rem' }}>
                      <div style={{ fontWeight: 600, color: 'var(--spotlight)', marginBottom: 4 }}>Cấu Hình Kỹ Thuật AV Sơ Bộ:</div>
                      <div style={{ color: 'var(--text-body)', lineHeight: 1.4 }}>{effectivePreliminaryPlan.technicalConfig}</div>
                    </div>
                    <div style={{ background: 'var(--raised)', padding: 12, borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)', fontSize: '0.82rem' }}>
                      <div style={{ fontWeight: 600, color: 'var(--spotlight)', marginBottom: 4 }}>An Ninh &amp; Dự Phòng Rủi Ro:</div>
                      <div style={{ color: 'var(--text-body)', lineHeight: 1.4 }}>{effectivePreliminaryPlan.contingencyPlan}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tiêu đề phần 3 phương án báo giá */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <DollarSign size={18} color="var(--spotlight)" /> Bảng So Sánh 3 Phương Án Báo Giá (Bước 4: Đối Tác Quyết Định)
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Quý đối tác đối chiếu kế hoạch sơ bộ ở trên với ngân sách bóc tách của từng phương án bên dưới và bấm "Chọn Phương Án Này" để sang Bước 5 (Ký hợp đồng &amp; nộp cọc).
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
            {Object.entries(plans).map(([key, rawPlan]) => {
              const plan = rawPlan || {};
              const isSelected = selectedPlan === key;
              const planSubtotal = Number(plan?.subtotal || plan?.total) || 0;
              const planVat = Number(plan?.vatAmount) || Math.round(planSubtotal * LUMINA_BANK_CONFIG.vatRate);
              const planGrandTotal = Number(plan?.grandTotal) || (planSubtotal + planVat);
              const diffValue = typeof plan?.diff === 'number' ? plan.diff : (planSubtotal - partnerBudget);

              // Tương phản cao: Không làm mờ chữ, độ trong suốt luôn là 1 để dễ đọc (Requirement 19)
              const cardBorder = isAccepted
                ? (isSelected ? '2px solid #10B981' : '1px solid rgba(255,255,255,0.15)')
                : (isSelected ? `2px solid ${plan.color || 'var(--spotlight)'}` : '1px solid var(--border-subtle)');
              const cardBg = isAccepted
                ? (isSelected ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255,255,255,0.03)')
                : (isSelected ? 'rgba(2, 132, 199, 0.08)' : 'rgba(255,255,255,0.02)');
              const cardShadow = isAccepted
                ? (isSelected ? '0 0 28px rgba(16, 185, 129, 0.35)' : 'none')
                : (isSelected ? `0 0 24px ${plan.color || 'var(--spotlight)'}20` : 'none');

              return (
                <div
                  key={key}
                  className="panel"
                  style={{
                    padding: '22px',
                    borderRadius: 14,
                    border: cardBorder,
                    background: cardBg,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    boxShadow: cardShadow,
                    opacity: 1, // Đảm bảo luôn rõ ràng, không bị mờ
                    transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                      <span className="badge" style={{ background: `${plan.color || 'var(--spotlight)'}20`, color: plan.color || 'var(--spotlight)', border: `1px solid ${plan.color || 'var(--spotlight)'}40`, fontSize: '0.72rem', fontWeight: 600 }}>
                        {plan.tag}
                      </span>
                      {isAccepted ? (
                        isSelected ? (
                          <span className="badge" style={{ background: '#10B981', color: '#000', fontWeight: 600, fontSize: '0.75rem', padding: '3px 8px' }}>
                            ✓ ĐÃ LỰA CHỌN
                          </span>
                        ) : (
                          <span className="badge" style={{ background: 'rgba(255,255,255,0.08)', color: 'var(--text-secondary)', fontSize: '0.72rem', border: '1px solid rgba(255,255,255,0.15)' }}>
                            Không chọn
                          </span>
                        )
                      ) : (
                        key === 'STANDARD' && (
                          <span className="badge success" style={{ fontSize: '0.7rem' }}>Khuyên Dùng</span>
                        )
                      )}
                    </div>

                    <h3 style={{ margin: '0 0 6px', fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                      {plan.name}
                    </h3>
                    <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: 'var(--text-body)', minHeight: 40, lineHeight: 1.45 }}>
                      {plan.summary}
                    </p>

                    {/* Tổng tiền & Làm rõ thuế VAT */}
                    <div style={{ background: 'var(--raised)', padding: 14, borderRadius: 10, marginBottom: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'none' }}>Tổng Chi Phí Dịch Vụ</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--spotlight)', fontWeight: 600 }}>VAT 8%</div>
                      </div>
                      <div style={{ fontSize: '1.65rem', fontWeight: 600, color: isAccepted && isSelected ? '#10B981' : (plan.color || 'var(--spotlight)'), marginTop: 2 }}>
                        {planGrandTotal.toLocaleString('vi-VN')} ₫
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        Trước thuế: {planSubtotal.toLocaleString('vi-VN')} ₫ + Thuế: {planVat.toLocaleString('vi-VN')} ₫
                      </div>

                      <div style={{ fontSize: '0.8rem', marginTop: 6, fontWeight: 600 }}>
                        {diffValue < 0 ? (
                          <span style={{ color: '#10B981' }}>✓ Thấp hơn ngân sách: {Math.abs(Number(diffValue) || 0).toLocaleString('vi-VN')} ₫</span>
                        ) : diffValue === 0 ? (
                          <span style={{ color: 'var(--spotlight)' }}>✓ Đúng khớp ngân sách</span>
                        ) : (
                          <span style={{ color: '#F59E0B' }}>▲ Vượt ngân sách: +{Number(diffValue || 0).toLocaleString('vi-VN')} ₫</span>
                        )}
                      </div>
                    </div>

                    {/* Danh mục rút gọn */}
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-body)', marginBottom: 16 }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'none', marginBottom: 6, fontSize: '0.72rem' }}>Bao gồm hạng mục chính:</div>
                      <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
                        {(plan.items || []).slice(0, 3).map((it, i) => (
                          <li key={i} style={{ color: 'var(--text-body)' }}>{it.name}</li>
                        ))}
                        {(plan.items || []).length > 3 && (
                          <li style={{ color: 'var(--text-secondary)' }}>+ {(plan.items || []).length - 3} hạng mục kỹ thuật khác...</li>
                        )}
                      </ul>
                    </div>
                  </div>

                  <div>
                    {isAccepted ? (
                      isSelected ? (
                        <div>
                          <button
                            className="btn"
                            style={{
                              width: '100%',
                              justifyContent: 'center',
                              padding: '11px',
                              fontWeight: 600,
                              background: 'rgba(16, 185, 129, 0.25)',
                              color: '#10B981',
                              border: '1px solid #10B981',
                              cursor: 'default'
                            }}
                            disabled
                          >
                            <CheckCircle2 size={16} style={{ marginRight: 6 }} /> ✓ ĐÃ CHỐT PHƯƠNG ÁN NÀY
                          </button>
                          <button
                            className="btn"
                            style={{
                              width: '100%',
                              justifyContent: 'center',
                              padding: '10px',
                              fontSize: '0.84rem',
                              marginTop: 8,
                              background: '#059669', color: '#fff',
                              fontWeight: 600,
                              boxShadow: 'none'
                            }}
                            onClick={() => onNavigate('contracts')}
                          >
                            Ký Hợp Đồng &amp; Thanh Toán →
                          </button>
                        </div>
                      ) : (
                        <div>
                          <button
                            className="btn outline"
                            style={{
                              width: '100%',
                              justifyContent: 'center',
                              padding: '11px',
                              fontSize: '0.82rem',
                              color: 'var(--text-secondary)',
                              borderColor: 'rgba(255,255,255,0.15)',
                              cursor: 'not-allowed',
                              background: 'rgba(255,255,255,0.04)'
                            }}
                            disabled
                          >
                            Phương Án Không Lựa Chọn (Đã Khóa)
                          </button>
                          <button
                            className="btn outline"
                            style={{ width: '100%', justifyContent: 'center', padding: '8px', fontSize: '0.78rem', marginTop: 8 }}
                            onClick={() => { setSelectedPlan(key); }}
                          >
                            Xem Dự Toán Tham Khảo
                          </button>
                        </div>
                      )
                    ) : isQuotedState ? (
                      <div>
                        <button
                          type="button"
                          className="btn"
                          style={{
                            width: '100%',
                            justifyContent: 'center',
                            padding: '11px',
                            fontWeight: 600,
                            background: isSelected ? '#059669' : 'var(--raised)',
                            color: isSelected ? '#FFFFFF' : 'var(--text-headline)',
                            border: isSelected ? '1px solid #059669' : '1px solid var(--border-default)'
                          }}
                          onClick={() => {
                            setSelectedPlan(key);
                            setConfirmingPlanKey(key);
                          }}
                        >
                          <CheckCircle2 size={16} style={{ marginRight: 6 }} /> Xác nhận chọn phương án này
                        </button>
                        <button
                          type="button"
                          className="btn outline"
                          style={{ width: '100%', justifyContent: 'center', padding: '8px', fontSize: '0.78rem', marginTop: 8 }}
                          onClick={() => { setSelectedPlan(key); }}
                        >
                          Xem bóc tách chi tiết bên dưới
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div style={{ textAlign: 'center', padding: '10px', background: 'var(--raised)', borderRadius: 8, fontSize: '0.8rem', color: 'var(--text-muted)', border: '1px dashed rgba(255,255,255,0.1)' }}>Báo giá chưa duyệt (Chờ nhân viên)
                        </div>
                        <button
                          className="btn outline"
                          style={{ width: '100%', justifyContent: 'center', padding: '8px', fontSize: '0.78rem', marginTop: 8 }}
                          onClick={() => { setSelectedPlan(key); }}
                        >
                          Xem Dự Toán Tham Khảo
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* KHÓA PHƯƠNG ÁN: Sau khi ký hoặc cọc, muốn đổi phải tạo phụ lục mới (Requirement 18 & Test 6) */}
          {isAccepted && (
            <div style={{ textAlign: 'center', marginTop: 14, padding: '12px 18px', background: 'var(--raised)', borderRadius: 10, border: '1px solid var(--border-subtle)', fontSize: '0.86rem', color: 'var(--text-body)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Lock size={15} color="var(--spotlight)" />
              <span>Phương án báo giá đã được chốt và khóa theo quy trình kiểm soát nội bộ. Để điều chỉnh hạng mục hoặc đổi phương án:</span>
              <button
                type="button"
                className="btn outline"
                style={{ fontSize: '0.8rem', padding: '5px 12px', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 600 }}
                onClick={() => onNavigate('change-requests')}
              >
                Tạo Phụ Lục Điều Chỉnh (Change Request) →
              </button>
            </div>
          )}

          {/* ══ BẢNG BÁO GIÁ CHI TIẾT THEO HẠNG MỤC CỦA PHƯƠNG ÁN ĐƯỢC CHỌN ══ */}
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-headline)' }}>Bảng Bóc Tách Chi Tiết Theo Danh Mục: {activeSelectedPlan?.name || 'Phương án lựa chọn'}
                </h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Đơn vị tính: VNĐ • Tính từ danh mục kỹ thuật + biên lãi (Bảo mật: Không lộ giá vốn &amp; tên NCC)
                </span>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {isQuotedOnly && (
                  <button
                    type="button"
                    className="btn"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', background: '#059669', color: '#FFFFFF', fontWeight: 600 }}
                    onClick={() => setConfirmingPlanKey(selectedPlan || 'STANDARD')}
                  >
                    <CheckCircle2 size={15} /> Xác nhận chọn phương án này ({grandTotal.toLocaleString('vi-VN')} ₫)
                  </button>
                )}
                <button
                  type="button"
                  className="btn outline"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem' }}
                  onClick={() => setShowReviseModal(true)}
                >
                  <MessageSquare size={14} /> Yêu Cầu Chỉnh Sửa Hạng Mục
                </button>
              </div>
            </div>

            <div className="placard" style={{ overflowX: 'auto', padding: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--raised)', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    <th style={{ padding: '12px 16px' }}>Hạng Mục</th>
                    <th style={{ padding: '12px 16px' }}>Mô Tả Quy Cách Chi Tiết</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Đơn Giá</th>
                    <th style={{ padding: '12px 16px', textAlign: 'center' }}>Số Lượng</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thành Tiền (Đơn giá × SL)</th>
                  </tr>
                </thead>
                <tbody>
                  {(activeSelectedPlan?.items || []).map((item, idx) => {
                    const unitP = Number(item?.unitPrice) || 0;
                    const q = Number(item?.qty) || 1;
                    const calculatedTotal = unitP * q; // Đơn giá x Số lượng = Thành tiền chính xác
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)', fontSize: '0.85rem' }}>
                        <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--spotlight)' }}>{item?.category || 'Hạng mục'}</td>
                        <td style={{ padding: '12px 16px', color: 'var(--text-body)' }}>{item?.name || 'Chi tiết'}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', color: 'var(--text-body)' }}>{unitP.toLocaleString('vi-VN')} ₫</td>
                        <td style={{ padding: '12px 16px', textAlign: 'center', fontWeight: 600, color: 'var(--text-headline)' }}>{q.toLocaleString('vi-VN')}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: 'var(--limelight)' }}>
                          {calculatedTotal.toLocaleString('vi-VN')} ₫
                        </td>
                      </tr>
                    );
                  })}

                  {/* Dòng Tổng trước thuế */}
                  <tr style={{ borderTop: '2px solid var(--border-subtle)', background: 'var(--raised)', fontWeight: 600, fontSize: '0.9rem' }}>
                    <td colSpan={4} style={{ padding: '12px 16px', textAlign: 'right', color: 'var(--text-body)' }}>Tổng cộng trước thuế:</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: 'var(--text-headline)', fontSize: '1.05rem' }}>
                      {subtotalBeforeVat.toLocaleString('vi-VN')} ₫
                    </td>
                  </tr>

                  {/* Dòng Thuế GTGT VAT (Lấy từ cấu hình LUMINA_BANK_CONFIG.vatRate = 8%) */}
                  <tr style={{ background: 'var(--raised)', fontWeight: 600, fontSize: '0.9rem' }}>
                    <td colSpan={4} style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--text-body)' }}>
                      THUẾ GIÁ TRỊ GIA TĂNG (VAT {LUMINA_BANK_CONFIG.vatRate * 100}%):
                    </td>
                    <td style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--spotlight)', fontSize: '1.05rem' }}>
                      {vatAmount.toLocaleString('vi-VN')} ₫
                    </td>
                  </tr>

                  {/* Dòng Tổng thanh toán đã gồm VAT */}
                  <tr style={{ background: 'rgba(2, 132, 199, 0.1)', fontWeight: 600, fontSize: '1rem' }}>
                    <td colSpan={4} style={{ padding: '14px 16px', textAlign: 'right', color: 'var(--text-headline)' }}>
                      TỔNG THANH TOÁN (ĐÃ BAO GỒM THUẾ VAT):
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: 'var(--spotlight)', fontSize: '1.25rem' }}>
                      {grandTotal.toLocaleString('vi-VN')} ₫
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* ══ KHỐI GIẢI THÍCH & GỢI Ý CỦA AI ══ */}
          <div 
            className="placard" 
            style={{ 
              padding: '20px 24px', 
              background: 'var(--raised)', 
              borderRadius: 14, 
              border: '1px solid rgba(139, 92, 246, 0.3)' 
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <FileText size={18} strokeWidth={1.5} color="var(--text-secondary)" />
              <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#64748B' }}>AI Diễn Giải Báo Giá &amp; Cơ Chế Định Mức Ngành Âm Nhạc
              </h4>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
              <div style={{ padding: 14, background: 'var(--raised)', borderRadius: 10, borderLeft: '3px solid var(--spotlight)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--spotlight)', fontWeight: 600, marginBottom: 4 }}>Cơ sở cấu thành đơn giá:
                </div>
                <div style={{ fontSize: '0.83rem', color: 'var(--text-body)', lineHeight: 1.5 }}>
                  {activeSelectedPlan.aiExplanation || 'Báo giá được xây dựng dựa trên danh mục thiết bị thực tế (Line Array, Moving Beam, Sân khấu truss nhôm) bảo đảm chất lượng âm thanh và an toàn tuyệt đối cho người tham gia.'}
                </div>
              </div>

              <div style={{ padding: 14, background: 'var(--raised)', borderRadius: 10, borderLeft: '3px solid #10B981' }}>
                <div style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 600, marginBottom: 4 }}>Cam kết bảo mật &amp; Minh bạch:
                </div>
                <div style={{ fontSize: '0.83rem', color: 'var(--text-body)', lineHeight: 1.5 }}>
                  Đơn giá nhân số lượng khớp 100% thành tiền từng dòng. Lumina bảo mật chi phí nội bộ và cam kết trọn gói không phát sinh ngoài hợp đồng.
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ══ MODAL "TÔI ĐÃ CHUYỂN TIỀN" (NỘP CHỨNG TỪ & BÁO KẾ TOÁN) ══ */}
      {showDepositModal && (
        <div className="modal-overlay" onClick={() => setShowDepositModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 520 }}>
            <h3 style={{ margin: '0 0 10px', color: 'var(--text-headline)', fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CreditCard size={20} color="var(--spotlight)" /> Xác Nhận Lệnh Chuyển Tiền Cọc
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 18 }}>
              Vui lòng nhập thông tin giao dịch ngân hàng đã thực hiện để bộ phận Kế toán Lumina đối chiếu sao kê và xuất Phiếu thu điện tử.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Số tiền đã chuyển (VND):
                </label>
                <input
                  type="number"
                  className="form-control"
                  value={depositForm.paidAmount}
                  onChange={e => setDepositForm({ ...depositForm, paidAmount: e.target.value })}
                  placeholder={`Mặc định: ${requiredDepositAmount}`}
                  style={{ fontWeight: 600, color: 'var(--limelight)', fontSize: '1.05rem' }}
                />
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Yêu cầu cọc theo HĐ: <strong>{requiredDepositAmount.toLocaleString('vi-VN')} ₫</strong> ({depositRate}% của {grandTotal.toLocaleString('vi-VN')} ₫)
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                    Ngày chuyển tiền:
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={depositForm.transferDate}
                    onChange={e => setDepositForm({ ...depositForm, transferDate: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                    Mã GD Ngân Hàng (TxRef):
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={depositForm.bankTxRef}
                    onChange={e => setDepositForm({ ...depositForm, bankTxRef: e.target.value })}
                    placeholder="VD: VCB-TX-9988214"
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Tải Lên Chứng Từ / Ủy Nhiệm Chi:
                </label>
                <div style={{
                  padding: '14px',
                  borderRadius: 8,
                  border: '1px dashed var(--spotlight)',
                  background: 'rgba(2, 132, 199, 0.03)',
                  textAlign: 'center',
                  cursor: 'pointer'
                }}>
                  <UploadCloud size={24} color="var(--spotlight)" style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-headline)', fontWeight: 600 }}>
                    {depositForm.proofFile || 'Bấm để chọn tệp chứng từ scan (PDF, PNG, JPG)'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Ủy nhiệm chi ngân hàng Vietcombank có dấu xác nhận
                  </div>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Ghi chú cho Kế toán:
                </label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={depositForm.note}
                  onChange={e => setDepositForm({ ...depositForm, note: e.target.value })}
                  placeholder="Ghi chú thêm nếu có..."
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, justifyContent: 'center', background: '#059669', color: '#fff', fontWeight: 600 }}
                onClick={handleSubmitDepositPayment}
              >
                ✓ Xác Nhận &amp; Gửi Kế Toán
              </button>
              <button
                type="button"
                className="btn outline"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setShowDepositModal(false)}
              >
                Hủy Bỏ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal yêu cầu chỉnh sửa báo giá */}
      {showReviseModal && (
        <div className="modal-overlay" onClick={() => setShowReviseModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 540 }}>
            <h3 style={{ margin: '0 0 12px', color: 'var(--text-headline)', fontSize: '1.2rem', fontWeight: 600 }}>Gửi Yêu Cầu Chỉnh Sửa Báo Giá
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Nhập chi tiết các hạng mục bạn muốn thêm, bớt hoặc đổi quy cách. Sales và chuyên viên kỹ thuật Lumina sẽ cập nhật phiên bản báo giá mới trong 4h làm việc.
            </p>
            <textarea
              className="form-control"
              rows={4}
              placeholder="VD: Nhờ Sales báo giá lại nếu đổi màn LED từ P3 sang máy chiếu, giảm tiệc trà xuống 150 suất và bổ sung 1 backdrop chụp hình..."
              value={reviseNote}
              onChange={e => setReviseNote(e.target.value)}
              style={{ marginBottom: 16 }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                className="btn" 
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  setInlineFeedback({
                    type: 'success',
                    message: 'Đã gửi yêu cầu chỉnh sửa báo giá tới Sales Admin! Chuyên viên sẽ phản hồi trong 4h làm việc.'
                  });
                  setShowReviseModal(false);
                  setReviseNote('');
                }}
              >
                Gửi Yêu Cầu Chỉnh Sửa
              </button>
              <button 
                className="btn outline" 
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setShowReviseModal(false)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xác nhận chọn phương án báo giá & khởi tạo hợp đồng */}
      {confirmingPlanKey && (() => {
        const previewPlan = plans[confirmingPlanKey] || activeSelectedPlan;
        const sub = Number(previewPlan?.subtotal || previewPlan?.total) || 0;
        const vat = Number(previewPlan?.vatAmount) || Math.round(sub * LUMINA_BANK_CONFIG.vatRate);
        const tot = Number(previewPlan?.grandTotal) || (sub + vat);
        const dep = Math.round(tot * (depositRate / 100));
        return (
          <div className="modal-overlay" onClick={() => !submittingPlan && setConfirmingPlanKey(null)}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 520 }}>
              <h3 style={{ margin: '0 0 10px', color: 'var(--text-headline)', fontSize: '1.15rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={20} color="#059669" /> Xác nhận chốt phương án báo giá
              </h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>
                Quý đối tác xác nhận lựa chọn <strong style={{ color: 'var(--text-headline)' }}>{previewPlan?.name || confirmingPlanKey}</strong> cho sự kiện <strong>{eventTitle}</strong>? Hệ thống sẽ tự động khởi tạo Hợp đồng &amp; lịch thanh toán 3 đợt để Quý đối tác chuyển khoản cọc và gửi Kế toán xác nhận.
              </p>
              <div style={{ padding: 14, borderRadius: 10, background: 'var(--ground)', border: '1px solid var(--border-default)', fontSize: '0.84rem', lineHeight: 1.75, marginBottom: 18 }}>
                <div>• Tổng giá trị hợp đồng (đã gồm VAT 8%): <strong style={{ color: '#059669' }}>{tot.toLocaleString('vi-VN')} ₫</strong></div>
                <div>• Đợt 1 — Tiền đặt cọc ({depositRate}%): <strong>{dep.toLocaleString('vi-VN')} ₫</strong></div>
                <div>• Đợt 2 — Tạm ứng 50%: <strong>{Math.round(tot * 0.5).toLocaleString('vi-VN')} ₫</strong></div>
                <div>• Đợt 3 — Thanh toán cuối 20%: <strong>{Math.max(0, tot - dep - Math.round(tot * 0.5)).toLocaleString('vi-VN')} ₫</strong></div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn"
                  disabled={submittingPlan}
                  style={{ flex: 1, justifyContent: 'center', background: '#059669', color: '#FFFFFF', fontWeight: 600 }}
                  onClick={() => handleAcceptPlan(confirmingPlanKey)}
                >
                  <CheckCircle2 size={16} /> {submittingPlan ? 'Đang khởi tạo hợp đồng...' : 'Xác nhận chọn & Tạo hợp đồng'}
                </button>
                <button
                  type="button"
                  className="btn outline"
                  disabled={submittingPlan}
                  onClick={() => setConfirmingPlanKey(null)}
                >
                  Hủy
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Từ chối bảng báo giá (thay thế window.prompt) */}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 500 }}>
            <h3 style={{ margin: '0 0 10px', color: '#EF4444', fontSize: '1.1rem', fontWeight: 600 }}>
              Từ chối bảng báo giá
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
              Vui lòng nhập lý do từ chối bảng báo giá để bộ phận tổ chức ghi nhận vào lịch sử hồ sơ.
            </p>
            <textarea
              className="form-control"
              rows={3}
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="Nhập lý do từ chối..."
              style={{ marginBottom: 14 }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, justifyContent: 'center', background: '#EF4444', color: '#FFFFFF', fontWeight: 600 }}
                onClick={() => handleRejectQuotation(rejectReason)}
              >
                Xác nhận từ chối
              </button>
              <button
                type="button"
                className="btn outline"
                onClick={() => setShowRejectModal(false)}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Báo Giá Dự Toán Có Dấu Mộc */}
      {showQuoteDocModal && (
        <PartnerQuotationDocModal
          plan={plans[selectedPlan]}
          currentUser={currentUser}
          onClose={() => setShowQuoteDocModal(false)}
        />
      )}
    </div>
  );
}
