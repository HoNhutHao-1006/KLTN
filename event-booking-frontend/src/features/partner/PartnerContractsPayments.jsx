import React, { useState, useEffect } from 'react';
import {
  FileText, ShieldCheck, CheckCircle2, Clock, DollarSign, Download,
  Eye, Cpu, AlertTriangle, Key, Receipt, CreditCard, Printer,
  AlertCircle, ArrowRight, ShieldAlert, Check, Copy, Landmark
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import {
  PartnerContractFullModal,
  PartnerVatInvoiceModal,
  PartnerBankSlipModal,
  PartnerPaymentNoticeModal
} from './PartnerDocumentModals';
import {
  getPartnerStorageKey,
  getPartnerEvents,
  getPartnerContracts,
  reportContractInstallmentTransferLocal
} from './partnerDataService';
import { LUMINA_BANK_CONFIG } from './partnerPricingEngine';

export default function PartnerContractsPayments({ currentUser, onNavigate }) {
  const [selectedContract, setSelectedContract] = useState(null);
  const [showSignModal, setShowSignModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isSigned, setIsSigned] = useState(false);
  const [copiedFieldKey, setCopiedFieldKey] = useState('');
  const [inlineNotice, setInlineNotice] = useState(null);

  // Mở các văn bản & chứng từ tài chính chính thức
  const [showFullContractModal, setShowFullContractModal] = useState(false);
  const [contractToView, setContractToView] = useState(null);
  const [showVatModal, setShowVatModal] = useState(false);
  const [paymentForVat, setPaymentForVat] = useState(null);
  const [showBankSlipModal, setShowBankSlipModal] = useState(false);
  const [paymentForBankSlip, setPaymentForBankSlip] = useState(null);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [paymentForNotice, setPaymentForNotice] = useState(null);
  const [transferModalPayment, setTransferModalPayment] = useState(null);
  const [transferForm, setTransferForm] = useState({
    reportedAmount: '',
    bankReference: '',
    transferDate: new Date().toISOString().split('T')[0],
    note: ''
  });
  const [submittingTransfer, setSubmittingTransfer] = useState(false);

  const userKey = getPartnerStorageKey(currentUser);
  const [contracts, setContracts] = useState(() => getPartnerContracts(currentUser));

  // Đồng bộ dữ liệu hợp đồng từ cả kho cục bộ và GraphQL máy chủ khi Kế toán xác nhận thanh toán
  useEffect(() => {
    let mounted = true;

    const syncContracts = async () => {
      let localList = getPartnerContracts(currentUser);
      const memberId = currentUser?.id || currentUser?._id;
      if (memberId && /^[0-9a-fA-F]{24}$/.test(String(memberId))) {
        try {
          const res = await fetchGraphQL(`
            query SyncPartnerContracts($memberId: ID!) {
              getMyContracts(memberId: $memberId) {
                id
                eventId
                proposalId
                proposalTitle
                totalAmount
                totalPaid
                remainingDebt
                isFullyPaid
                status
                createdAt
                paymentSchedule {
                  installment
                  percentage
                  amount
                  paidAmount
                  description
                  dueDate
                  status
                  statusLabel
                  paidDate
                  receiptNo
                  ledgerEntryId
                  bankReference
                  transferContent
                  confirmedByName
                  confirmedAt
                  transferReportedByPartner
                  reportedAmount
                  reportedAt
                  transferNote
                }
              }
            }
          `, { memberId });

          const serverContracts = res?.getMyContracts || [];
          if (Array.isArray(serverContracts) && serverContracts.length > 0) {
            const matchedServerIds = new Set();
            localList = localList.map((lc) => {
              const matched = serverContracts.find(
                sc =>
                  String(sc.id) === String(lc.rawId || lc.id) ||
                  (sc.eventId && lc.eventId && String(sc.eventId) === String(lc.eventId)) ||
                  (sc.proposalId && lc.proposalId && String(sc.proposalId) === String(lc.proposalId))
              );
              if (!matched || !Array.isArray(matched.paymentSchedule)) return lc;
              matchedServerIds.add(String(matched.id));

              const mergedSchedule = (lc.paymentSchedule || []).map((lp) => {
                const sp = matched.paymentSchedule.find(x => Number(x.installment) === Number(lp.installment));
                if (!sp) return lp;
                const isPaid = sp.status === 'PAID' || lp.status === 'PAID';
                const isReported = !isPaid && (
                  sp.status === 'PENDING_CONFIRM' ||
                  sp.transferReportedByPartner ||
                  lp.status === 'PENDING_CONFIRM' ||
                  lp.transferReportedByPartner
                );
                return {
                  ...lp,
                  status: isPaid ? 'PAID' : (isReported ? 'PENDING_CONFIRM' : lp.status),
                  transferReportedByPartner: Boolean(isReported),
                  reportedAmount: sp.reportedAmount || lp.reportedAmount || 0,
                  reportedAt: sp.reportedAt || lp.reportedAt || '',
                  bankReference: sp.bankReference || lp.bankReference || '',
                  transferNote: sp.transferNote || lp.transferNote || '',
                  paidDate: sp.paidDate ? new Date(sp.paidDate).toLocaleDateString('vi-VN') : lp.paidDate,
                  receiptNo: sp.receiptNo || lp.receiptNo,
                  ledgerEntryId: sp.ledgerEntryId || lp.ledgerEntryId,
                  confirmedByName: sp.confirmedByName || lp.confirmedByName,
                  confirmedAt: sp.confirmedAt || lp.confirmedAt
                };
              });

              return {
                ...lc,
                rawId: matched.id,
                eventId: matched.eventId || lc.eventId,
                isFullyPaid: Boolean(matched.isFullyPaid || lc.isFullyPaid),
                status: matched.isFullyPaid ? 'Completed' : (matched.status || lc.status),
                paymentSchedule: mergedSchedule
              };
            });

            // Bổ sung hợp đồng có trên máy chủ nhưng chưa có trong kho cục bộ
            for (const sc of serverContracts) {
              if (matchedServerIds.has(String(sc.id))) continue;
              const scCode = sc.proposalId
                ? `HD-${String(sc.proposalId).slice(-6).toUpperCase()}`
                : `HD-${String(sc.id).slice(-6).toUpperCase()}`;
              localList.unshift({
                id: scCode,
                rawId: sc.id,
                eventId: sc.eventId || null,
                proposalId: sc.proposalId || null,
                title: sc.proposalTitle || `Hợp đồng dịch vụ #${scCode}`,
                totalAmount: Number(sc.totalAmount) || 0,
                status: sc.isFullyPaid ? 'Completed' : (sc.status || 'Pending'),
                isFullyPaid: Boolean(sc.isFullyPaid),
                createdAt: sc.createdAt ? new Date(sc.createdAt).toLocaleDateString('vi-VN') : new Date().toLocaleDateString('vi-VN'),
                paymentSchedule: (sc.paymentSchedule || []).map(sp => ({
                  installment: sp.installment,
                  desc: sp.description || `Đợt ${sp.installment}`,
                  amount: sp.amount || 0,
                  paidAmount: sp.paidAmount || 0,
                  dueDate: sp.dueDate ? new Date(sp.dueDate).toLocaleDateString('vi-VN') : '',
                  status: sp.status || 'PENDING',
                  transferReportedByPartner: Boolean(sp.transferReportedByPartner || sp.status === 'PENDING_CONFIRM'),
                  reportedAmount: sp.reportedAmount || 0,
                  reportedAt: sp.reportedAt || '',
                  bankReference: sp.bankReference || '',
                  transferContent: sp.transferContent || `LUMINA ${scCode} DOT${sp.installment}`,
                  paidDate: sp.paidDate ? new Date(sp.paidDate).toLocaleDateString('vi-VN') : '',
                  receiptNo: sp.receiptNo || '',
                  ledgerEntryId: sp.ledgerEntryId || '',
                  confirmedByName: sp.confirmedByName || '',
                  confirmedAt: sp.confirmedAt || ''
                }))
              });
            }
          }
        } catch (_) {}
      }

      if (mounted && Array.isArray(localList) && localList.length > 0) {
        setContracts(localList);
        setSelectedContract((prev) => {
          if (!prev) return null;
          return localList.find(c => c.id === prev.id) || prev;
        });
      }
    };

    syncContracts();
    window.addEventListener('lumina_deposit_updated', syncContracts);
    window.addEventListener('storage', syncContracts);
    return () => {
      mounted = false;
      window.removeEventListener('lumina_deposit_updated', syncContracts);
      window.removeEventListener('storage', syncContracts);
    };
  }, [userKey, currentUser]);

  // Rà soát hạn thanh toán hợp lệ cho hợp đồng mới
  useEffect(() => {
    let needsUpdate = false;
    const sanitizedList = contracts.map(c => {
      const isContaminated = c.id === 'HD-SS2026' && Number(c.totalAmount) !== 1850000000;
      const hasStaleDueDate = c.status !== 'Completed' && (c.paymentSchedule || []).some(p => (p.dueDate === '20/09/2026' || !p.dueDate) && p.status !== 'PAID');

      if (isContaminated || hasStaleDueDate) {
        needsUpdate = true;
        const freshId = isContaminated ? `HD-${(c.proposalId || 'FM2026').slice(-6).toUpperCase()}` : c.id;
        return {
          ...c,
          id: freshId,
          title: c.title?.includes('SpaceSpeakers National Tour 2026') ? 'Hợp đồng dịch vụ: Fan meeting mắt nhắm mắt mở' : c.title,
          paymentSchedule: (c.paymentSchedule || []).map((p, idx) => ({
            ...p,
            desc: (p.desc || p.description || (
              idx === 0
                ? 'Đợt 1: Tiền đặt cọc 30% giá trị hợp đồng — Khóa hội trường và giữ thiết bị'
                : idx === 1
                  ? 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật sân khấu'
                  : 'Đợt 3: Thanh toán cuối 20% còn lại và quyết toán hợp đồng sau sự kiện'
            )).replace(/\s*\(Rehearsal\)/gi, ''),
            dueDate: idx === 0
              ? (p.dueDate === '20/09/2026' || !p.dueDate ? '26/11/2026' : p.dueDate)
              : idx === 1
                ? (p.dueDate || '03/12/2026')
                : (p.dueDate || '13/12/2026')
          }))
        };
      }
      return c;
    });

    if (needsUpdate) {
      setContracts(sanitizedList);
      try {
        localStorage.setItem(`partner_contracts_${userKey}`, JSON.stringify(sanitizedList));
        localStorage.setItem('partner_contracts_default', JSON.stringify(sanitizedList));
      } catch (_) {}
    }
  }, [userKey, contracts]);

  const partnerEvents = getPartnerEvents(currentUser);
  const pendingReviewEvents = partnerEvents.filter(e =>
    e && ['SUBMITTED', 'UNDER_REVIEW', 'QUOTED'].includes(e.status)
  );

  const currentViewContract = selectedContract || (
    contracts.length > 0
      ? (contracts.find(c => c.status !== 'Completed' && !c.isFullyPaid) || contracts[0])
      : null
  );

  const getCleanContractCode = (c) => {
    if (!c) return 'HD-LUMINA';
    return c.id === 'HD-SS2026' && Number(c.totalAmount) !== 1850000000 ? 'HD-FM2026' : c.id;
  };

  const getInstallmentDisplayDueDate = (p) => {
    if (!p) return 'Theo hợp đồng';
    if (p.status === 'PAID') return p.dueDate || '20/09/2026';
    let isPast = true;
    if (p.dueDate && typeof p.dueDate === 'string' && p.dueDate.includes('/')) {
      const parts = p.dueDate.split('/');
      if (parts.length === 3) {
        const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        isPast = d < now;
      }
    }
    if (!isPast && p.dueDate && !p.dueDate.includes('09/2026')) return p.dueDate;
    return p.installment === 1 ? '26/11/2026' : p.installment === 2 ? '03/12/2026' : '13/12/2026';
  };

  const getInstallmentTransferContent = (contractObj, p) => {
    const code = getCleanContractCode(contractObj);
    return p?.transferContent || `LUMINA ${code} DOT${p?.installment || 1}`;
  };

  const handleOpenContractDetails = (c) => {
    setSelectedContract(c);
    setContractToView(c);
    setShowFullContractModal(true);
  };

  const handleOpenPrintInvoice = (payment) => {
    setPaymentForVat({
      ...payment,
      dueDate: getInstallmentDisplayDueDate(payment),
      transferContent: getInstallmentTransferContent(currentViewContract, payment)
    });
    setShowVatModal(true);
  };

  const handleOpenTransferModal = (payment) => {
    const cleanCode = getCleanContractCode(currentViewContract);
    const contentCode = getInstallmentTransferContent(currentViewContract, payment);
    setTransferModalPayment({ ...payment, dueDate: getInstallmentDisplayDueDate(payment), transferContent: contentCode, contractCode: cleanCode });
    setTransferForm({
      reportedAmount: String(payment.reportedAmount || payment.amount || ''),
      bankReference: payment.bankReference || payment.bankTxRef || `MB-CK-${Date.now().toString().slice(-6)}`,
      transferDate: new Date().toISOString().split('T')[0],
      note: payment.transferNote || `Đã chuyển khoản Đợt ${payment.installment} (${contentCode})`
    });
  };

  const handleSubmitTransferConfirmation = async () => {
    if (!transferModalPayment || !currentViewContract || submittingTransfer) return;
    setSubmittingTransfer(true);

    const instNo = Number(transferModalPayment.installment) || 1;
    const reportedAmt = Math.round(Number(transferForm.reportedAmount) || Number(transferModalPayment.amount) || 0);
    const bankRef = String(transferForm.bankReference || '').trim() || `MB-CK-${Date.now().toString().slice(-6)}`;
    const transferContentCode = transferModalPayment.transferContent;
    const cleanCode = getCleanContractCode(currentViewContract);
    let serverContractId = currentViewContract.rawId || null;
    let serverEventId = currentViewContract.eventId || null;

    try {
      const gqlRes = await fetchGraphQL(`
        mutation ReportContractTransfer(
          $contractId: ID
          $proposalId: ID
          $eventId: ID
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
            eventId: $eventId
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
            contractId
            eventId
            status
            reportedAmount
            reportedAt
            bankReference
          }
        }
      `, {
        contractId: currentViewContract.rawId || null,
        proposalId: currentViewContract.proposalId || null,
        eventId: currentViewContract.eventId || null,
        contractCode: cleanCode,
        title: currentViewContract.title || 'Hợp đồng dịch vụ Lumina',
        totalAmount: Number(currentViewContract.totalAmount) || 0,
        installment: instNo,
        reportedAmount: reportedAmt,
        bankReference: bankRef,
        transferContent: transferContentCode,
        note: transferForm.note
      });
      if (gqlRes?.partnerReportInstallmentTransfer?.contractId) {
        serverContractId = gqlRes.partnerReportInstallmentTransfer.contractId;
      }
      if (gqlRes?.partnerReportInstallmentTransfer?.eventId) {
        serverEventId = gqlRes.partnerReportInstallmentTransfer.eventId;
      }
    } catch (err) {
      console.warn('Lỗi gửi xác nhận chuyển khoản lên máy chủ:', err?.message);
    }

    reportContractInstallmentTransferLocal(currentUser, {
      contractId: currentViewContract.id,
      installment: instNo,
      reportedAmount: reportedAmt,
      bankReference: bankRef,
      transferContent: transferContentCode,
      transferDate: transferForm.transferDate,
      note: transferForm.note
    });

    const nextContracts = contracts.map((c) => {
      if (c.id !== currentViewContract.id) return c;
      const nextSchedule = (c.paymentSchedule || []).map((p) => {
        if (Number(p.installment) !== instNo || p.status === 'PAID') return p;
        return {
          ...p,
          status: 'PENDING_CONFIRM',
          depositStatus: 'PENDING_CONFIRM',
          transferReportedByPartner: true,
          reportedAmount: reportedAmt,
          reportedAt: new Date().toISOString(),
          bankReference: bankRef,
          transferContent: transferContentCode,
          transferNote: transferForm.note
        };
      });
      return {
        ...c,
        rawId: serverContractId || c.rawId,
        eventId: serverEventId || c.eventId,
        depositStatus: instNo === 1 && c.depositStatus !== 'CONFIRMED' ? 'PENDING_CONFIRM' : c.depositStatus,
        paymentSchedule: nextSchedule
      };
    });

    setContracts(nextContracts);
    setSelectedContract(nextContracts.find(c => c.id === currentViewContract.id) || null);
    try {
      localStorage.setItem(`partner_contracts_${userKey}`, JSON.stringify(nextContracts));
      if (localStorage.getItem('partner_contracts_default')) {
        localStorage.setItem('partner_contracts_default', JSON.stringify(nextContracts));
      }
    } catch (_) {}

    setSubmittingTransfer(false);
    setTransferModalPayment(null);
    setInlineNotice({
      type: 'success',
      message: `Đã gửi xác nhận chuyển khoản Đợt ${instNo} (${reportedAmt.toLocaleString('vi-VN')} ₫ • Mã GD: ${bankRef}) sang bộ phận Kế toán đối chiếu sao kê và xác nhận đã nhận tiền!`
    });
  };

  const handleCopyText = (key, text) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text);
    setCopiedFieldKey(key);
    setTimeout(() => setCopiedFieldKey(''), 2000);
  };

  const handleEsign = () => {
    if (otpCode !== '123456' && otpCode !== '999999' && otpCode.length !== 6) {
      setInlineNotice({ type: 'warning', message: 'Vui lòng nhập mã xác thực 6 chữ số (mã thử nghiệm: 123456).' });
      return;
    }
    const signerName = currentUser?.fullname || currentUser?.username || 'Nguyễn Hoàng (Đại diện đối tác)';
    const signDate = new Date().toLocaleDateString('vi-VN');
    setIsSigned(true);
    setShowSignModal(false);

    if (currentViewContract) {
      const targetId = currentViewContract.id;
      const targetPropId = currentViewContract.proposalId;
      const updatedList = contracts.map(c => (c.id === targetId || (targetPropId && c.proposalId === targetPropId)) ? {
        ...c,
        status: c.status === 'Deposited' ? 'Deposited' : 'Pending',
        signedDate: signDate,
        signedBy: signerName,
        isSigned: true
      } : c);
      setContracts(updatedList);
      setSelectedContract({
        ...currentViewContract,
        signedDate: signDate,
        signedBy: signerName,
        isSigned: true
      });
      localStorage.setItem(`partner_contracts_${userKey}`, JSON.stringify(updatedList));

      const events = getPartnerEvents(currentUser);
      if (events.length > 0) {
        events[0].statusText = 'Đã ký hợp đồng điện tử — Chờ chuyển khoản tiền cọc đợt 1';
        localStorage.setItem(`partner_events_${userKey}`, JSON.stringify(events));
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('lumina_deposit_updated'));
      }
    }
    setInlineNotice({
      type: 'success',
      message: `Ký hợp đồng điện tử thành công bởi ${signerName}. Quý đối tác có thể in hóa đơn và chuyển khoản theo thông tin từng đợt bên dưới.`
    });
  };

  const getInstallmentDueStatus = (p) => {
    if (p.status === 'PAID') return { code: 'PAID', label: 'Đã thanh toán', color: '#059669', badgeClass: 'success' };
    if (p.status === 'PENDING_CONFIRM' || p.transferReportedByPartner || p.depositStatus === 'PENDING_CONFIRM') {
      return { code: 'PENDING_CONFIRM', label: 'Đã chuyển khoản — Chờ Kế toán xác nhận', color: '#D97706', badgeClass: 'warning' };
    }
    if (p.depositStatus === 'PARTIALLY_PAID' || p.status === 'PARTIALLY_PAID') {
      return { code: 'PARTIALLY_PAID', label: 'Thiếu số tiền theo hợp đồng', color: '#DC2626', badgeClass: 'danger' };
    }

    const isDeposit = p.installment === 1 || p.desc?.includes('cọc') || p.description?.includes('cọc');
    if (isDeposit && p.status !== 'PAID') {
      return { code: 'DUE_SOON', label: 'Chờ Kế toán xác nhận tiền cọc', color: 'var(--daylight)', badgeClass: 'info' };
    }

    try {
      const dueDateStr = getInstallmentDisplayDueDate(p);
      let due = null;
      if (typeof dueDateStr === 'string' && dueDateStr.includes('/')) {
        const parts = dueDateStr.split('/');
        if (parts.length === 3) {
          due = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        }
      } else if (dueDateStr) {
        due = new Date(dueDateStr);
      }

      if (due && !isNaN(due.getTime())) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) {
          return { code: 'DUE_SOON', label: 'Chờ thanh toán & đối soát', color: '#D97706', badgeClass: 'warning' };
        }
        if (diffDays <= 5) {
          return { code: 'DUE_SOON', label: `Sắp đến hạn (${diffDays} ngày)`, color: '#D97706', badgeClass: 'warning' };
        }
        return { code: 'PENDING', label: `Chờ thanh toán (còn ${diffDays} ngày)`, color: 'var(--daylight)', badgeClass: 'info' };
      }
    } catch (_) {}

    return { code: 'PENDING', label: 'Chờ Kế toán xác nhận', color: '#D97706', badgeClass: 'warning' };
  };

  const statusBadge = (c) => {
    const isCurrent = currentViewContract && (currentViewContract.id === c?.id || (currentViewContract.proposalId && currentViewContract.proposalId === c?.proposalId));
    const contractSigned = c?.signedDate || c?.isSigned || (isCurrent && isSigned);
    const st = typeof c === 'string' ? c : c?.status;
    const allPaid = c?.isFullyPaid || st === 'Completed' || st === 'Paid' || ((c?.paymentSchedule || []).length > 0 && (c?.paymentSchedule || []).every(p => p.status === 'PAID'));

    if (allPaid) return <span className="badge success" style={{ background: 'rgba(5,150,105,0.15)', color: '#059669', border: '1px solid rgba(5,150,105,0.3)', fontWeight: 600 }}>Đã tất toán (100%)</span>;
    if (st === 'Deposited' || c?.depositConfirmed || (c?.paymentSchedule || [])[0]?.status === 'PAID') return <span className="badge success">Đã xác nhận tiền cọc</span>;
    if (contractSigned) return <span className="badge info" style={{ background: 'var(--daylight-soft)', color: 'var(--daylight)', border: '1px solid rgba(2, 132, 199, 0.4)', fontWeight: 600 }}>Đã ký điện tử (Chờ nộp cọc)</span>;
    if (st === 'Pending') return <span className="badge warning">Chờ ký &amp; đặt cọc</span>;
    return <span className="badge outline">Chưa ký</span>;
  };

  const contractTotal = Number(currentViewContract?.totalAmount) || 0;
  const scheduleList = currentViewContract?.paymentSchedule || [];
  const paidTotalAmount = scheduleList
    .filter(p => p.status === 'PAID')
    .reduce((sum, p) => sum + (Number(p.paidAmount || p.amount) || 0), 0);
  const remainingTotalAmount = Math.max(0, contractTotal - paidTotalAmount);
  const paidPercentage = contractTotal > 0 ? Math.round((paidTotalAmount / contractTotal) * 100) : 0;
  const paidCount = scheduleList.filter(p => p.status === 'PAID').length;
  const totalInstallments = scheduleList.length;

  const isContractCompleted = currentViewContract?.isFullyPaid || currentViewContract?.status === 'Completed' || remainingTotalAmount === 0;
  const dueSoonItems = !isContractCompleted ? scheduleList.filter(p => p.status !== 'PAID') : [];
  const activeContractCode = getCleanContractCode(currentViewContract);

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Tiêu đề */}
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>
          <ShieldCheck size={16} /> Quản trị hợp đồng &amp; tiến độ thanh toán đối tác
        </div>
        <h2 className="page-title" style={{ margin: 0 }}>
          Hợp đồng &amp; Thanh toán theo đợt
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
          Toàn văn hợp đồng dịch vụ, đối soát công nợ, thông tin tài khoản nhận chuyển khoản, in hóa đơn và tải phiếu thu của từng đợt thanh toán.
        </p>
      </div>

      {/* Cảnh báo sự kiện đang khảo sát / chưa chốt phương án */}
      {pendingReviewEvents.length > 0 && (
        <div
          className="panel"
          style={{
            padding: '18px 22px',
            background: 'var(--raised)',
            border: '1px solid rgba(217, 119, 6, 0.35)',
            borderRadius: 14
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: 'rgba(217, 119, 6, 0.14)', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid rgba(217, 119, 6, 0.3)' }}>
                <Clock size={22} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, padding: '2px 8px', borderRadius: 4, background: 'rgba(217, 119, 6, 0.16)', color: '#D97706' }}>
                    Quy tắc kiểm soát hợp đồng
                  </span>
                  <span style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                    Hồ sơ yêu cầu đang khảo sát / chưa chốt phương án báo giá ({pendingReviewEvents.length})
                  </span>
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {pendingReviewEvents.map((pEv, idx) => (
                    <div key={pEv.id || idx} style={{ marginTop: 4 }}>
                      • Sự kiện <strong>"{pEv.title}"</strong>: Đang ở trạng thái{' '}
                      <span style={{ color: '#D97706', fontWeight: 600 }}>
                        {pEv.status === 'UNDER_REVIEW'
                          ? 'Đang khảo sát thực tế'
                          : pEv.status === 'QUOTED'
                            ? 'Đã có báo giá, chờ đối tác chọn phương án'
                            : 'Đã gửi yêu cầu tổ chức'}
                      </span>.
                    </div>
                  ))}
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 6 }}>
                    Hợp đồng kinh tế và lịch thanh toán từng đợt sẽ được khởi tạo ngay sau khi Quý đối tác chọn phương án tại mục Báo giá.
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn"
              style={{ background: '#0284C7', color: '#FFFFFF', fontWeight: 600, padding: '10px 18px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6, alignSelf: 'center' }}
              onClick={() => onNavigate ? onNavigate('quotations') : null}
            >
              <ArrowRight size={15} /> Đến mục Báo giá &amp; 3 phương án
            </button>
          </div>
        </div>
      )}

      {/* Thông báo nội tuyến */}
      {inlineNotice && (
        <div style={{
          padding: '12px 18px',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: inlineNotice.type === 'success' ? 'rgba(5, 150, 105, 0.14)' : 'rgba(217, 119, 6, 0.14)',
          border: `1px solid ${inlineNotice.type === 'success' ? '#059669' : '#D97706'}`,
          color: inlineNotice.type === 'success' ? '#059669' : '#B45309',
          fontWeight: 600,
          fontSize: '0.86rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {inlineNotice.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            <span>{inlineNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setInlineNotice(null)}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 600 }}
          >
            Đóng
          </button>
        </div>
      )}

      {/* Nhắc hạn các đợt chưa thanh toán — dẫn trực tiếp sang In hóa đơn */}
      {dueSoonItems.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {dueSoonItems.slice(0, 1).map(it => {
            const itTitle = (it.desc || it.description || it.title || `Đợt ${it.installment}`).replace(/\s*\(Rehearsal\)/gi, '');
            const itDue = getInstallmentDisplayDueDate(it);
            return (
              <div key={it.installment} style={{ padding: '12px 18px', background: 'rgba(217, 119, 6, 0.10)', border: '1px solid #D97706', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-headline)', fontSize: '0.86rem' }}>
                  <AlertCircle size={20} color="#D97706" />
                  <span>
                    <strong>Đợt cần chuyển khoản tiếp theo:</strong> {itTitle} — Số tiền: <strong>{(Number(it.amount) || 0).toLocaleString('vi-VN')} ₫</strong> (Hạn thanh toán: <strong>{itDue}</strong>). Sau khi chuyển khoản, bộ phận Kế toán sẽ kiểm tra sao kê và xác nhận trên hệ thống.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn"
                  style={{ background: '#0284C7', color: '#FFFFFF', fontSize: '0.8rem', padding: '7px 14px', fontWeight: 600 }}
                  onClick={() => handleOpenPrintInvoice(it)}
                >
                  <Printer size={14} style={{ marginRight: 5 }} /> In hóa đơn
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 1. DANH SÁCH TOÀN BỘ HỢP ĐỒNG */}
      <div className="placard" style={{ padding: 0, overflowX: 'auto' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              Danh sách hợp đồng dịch vụ của đối tác ({contracts.length})
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Chọn hợp đồng để xem thông tin chuyển khoản từng đợt, đối soát công nợ, in hóa đơn và tải phiếu thu.
            </div>
          </div>
          {currentViewContract && (
            <span style={{ fontSize: '0.8rem', color: 'var(--spotlight)', fontWeight: 600 }}>
              Đang xem: #{activeContractCode}
            </span>
          )}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--ground)', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              <th style={{ padding: '12px 16px' }}>Mã hợp đồng</th>
              <th style={{ padding: '12px 16px' }}>Tên hợp đồng dịch vụ</th>
              <th style={{ padding: '12px 16px' }}>Tổng giá trị (đã gồm thuế)</th>
              <th style={{ padding: '12px 16px' }}>Đã thanh toán</th>
              <th style={{ padding: '12px 16px' }}>Công nợ còn lại</th>
              <th style={{ padding: '12px 16px' }}>Ngày lập</th>
              <th style={{ padding: '12px 16px' }}>Trạng thái</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map(c => {
              const cPaid = (c.paymentSchedule || [])
                .filter(p => p.status === 'PAID')
                .reduce((sum, p) => sum + (Number(p.paidAmount || p.amount) || 0), 0);
              const cTotal = Number(c.totalAmount) || 0;
              const cRemaining = Math.max(0, cTotal - cPaid);
              const isSelected = currentViewContract?.id === c.id;
              const displayContractId = getCleanContractCode(c);

              return (
                <tr
                  key={c.id}
                  style={{
                    borderBottom: '1px solid var(--border-subtle)',
                    background: isSelected ? 'rgba(2, 132, 199, 0.08)' : 'transparent',
                    cursor: 'pointer'
                  }}
                  onClick={() => setSelectedContract(c)}
                >
                  <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--spotlight)' }}>
                    #{displayContractId}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--text-headline)' }}>
                    {c.title}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--limelight)' }}>
                    {cTotal.toLocaleString('vi-VN')} ₫
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: '#059669' }}>
                    {cPaid.toLocaleString('vi-VN')} ₫
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: cRemaining > 0 ? '#D97706' : '#059669' }}>
                    {cRemaining > 0 ? `${cRemaining.toLocaleString('vi-VN')} ₫` : '0 ₫ (Hết nợ)'}
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {c.createdAt}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    {statusBadge(c)}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn outline"
                      style={{ padding: '6px 14px', fontSize: '0.78rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 600 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenContractDetails(c);
                      }}
                    >
                      <Eye size={14} style={{ marginRight: 4 }} /> Xem toàn văn
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 2. TÓM TẮT NGHĨA VỤ HỢP ĐỒNG & KÝ ĐIỆN TỬ */}
      <div
        className="panel"
        style={{
          padding: '20px 24px',
          background: 'var(--raised)',
          borderRadius: 14,
          border: '1px solid var(--border-default)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Cpu size={20} color="var(--spotlight)" />
          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
            Tóm tắt nghĩa vụ hợp đồng (#{activeContractCode})
          </h4>
        </div>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          {currentViewContract?.aiSummary || 'Hợp đồng dịch vụ tổ chức sự kiện âm nhạc trọn gói Lumina EMS.'}
        </p>

        <div style={{ display: 'flex', gap: 12, marginTop: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{
            padding: '4px 10px',
            borderRadius: 6,
            background: 'rgba(2, 132, 199, 0.1)',
            border: '1px solid rgba(2, 132, 199, 0.3)',
            color: 'var(--spotlight)',
            fontSize: '0.8rem',
            fontWeight: 600
          }}>
            {currentViewContract?.salesModel === 'B' || currentViewContract?.salesModelSelected === 'B'
              ? 'Mô hình B (Lumina bán vé hộ): Thu tiền cọc theo hợp đồng, đối soát và chi trả doanh thu ròng cho Đối tác'
              : currentViewContract?.salesModel === 'C' || currentViewContract?.salesModelSelected === 'C'
                ? 'Mô hình C (Lumina tự sản xuất): Lumina chịu toàn bộ chi phí và hưởng 100% doanh thu'
                : 'Mô hình A (Đối tác tự phân phối vé): Lumina thu phí dịch vụ tổ chức trọn gói theo 3 đợt hợp đồng'}
          </div>

          {(!currentViewContract?.signedDate && !isSigned && !currentViewContract?.isFullyPaid && currentViewContract?.status !== 'Completed') ? (
            <button
              type="button"
              className="btn"
              style={{ background: '#D97706', color: '#FFFFFF', fontWeight: 600 }}
              onClick={() => setShowSignModal(true)}
            >
              Ký hợp đồng điện tử
            </button>
          ) : (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#059669', fontWeight: 600, fontSize: '0.85rem' }}>
              <CheckCircle2 size={18} /> Đã ký xác nhận bởi: {currentViewContract?.signedBy || currentUser?.fullname || 'Nguyễn Hoàng (Đại diện đối tác)'} (Ngày {currentViewContract?.signedDate || '19/09/2026'})
            </div>
          )}

          <button
            type="button"
            className="btn outline"
            style={{ fontSize: '0.82rem', borderColor: 'var(--border-default)', color: 'var(--text-headline)' }}
            onClick={() => handleOpenContractDetails(currentViewContract)}
          >
            <Download size={14} style={{ marginRight: 6 }} /> Xem &amp; in toàn văn hợp đồng
          </button>
        </div>
      </div>

      {/* 3. ĐỐI SOÁT CÔNG NỢ CÒN LẠI & TIẾN ĐỘ */}
      <div className="panel" style={{ padding: 22, borderRadius: 14, background: 'var(--raised)', border: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CreditCard size={20} color="var(--spotlight)" />
            <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              Đối soát tài chính &amp; công nợ còn lại (#{activeContractCode})
            </h4>
          </div>

          {remainingTotalAmount === 0 && (
            <span className="badge success" style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 600 }}>
              Hợp đồng đã được tất toán 100%
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18 }}>
          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 4 }}>Tổng giá trị hợp đồng</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              {contractTotal.toLocaleString('vi-VN')} ₫
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Đã gồm thuế GTGT 8% ({totalInstallments} đợt thanh toán)
            </div>
          </div>

          <div style={{ padding: 14, background: 'rgba(5, 150, 105, 0.08)', borderRadius: 10, border: '1px solid rgba(5, 150, 105, 0.3)' }}>
            <div style={{ fontSize: '0.76rem', color: '#059669', fontWeight: 600, marginBottom: 4 }}>Đã thanh toán thành công</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 600, color: '#059669' }}>
              {paidTotalAmount.toLocaleString('vi-VN')} ₫
            </div>
            <div style={{ fontSize: '0.78rem', color: '#059669', marginTop: 4, fontWeight: 600 }}>
              Đã xác nhận {paidCount}/{totalInstallments} đợt ({paidPercentage}%)
            </div>
          </div>

          <div style={{ padding: 14, background: remainingTotalAmount > 0 ? 'rgba(217, 119, 6, 0.08)' : 'var(--canvas)', borderRadius: 10, border: remainingTotalAmount > 0 ? '1px solid rgba(217, 119, 6, 0.35)' : '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.76rem', color: remainingTotalAmount > 0 ? '#D97706' : 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>
              Công nợ còn lại
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 600, color: remainingTotalAmount > 0 ? 'var(--limelight)' : '#059669' }}>
              {remainingTotalAmount.toLocaleString('vi-VN')} ₫
            </div>
            <div style={{ fontSize: '0.78rem', color: remainingTotalAmount > 0 ? '#D97706' : '#059669', marginTop: 4, fontWeight: 600 }}>
              {remainingTotalAmount > 0 ? `Còn lại ${totalInstallments - paidCount} đợt (${100 - paidPercentage}%)` : 'Đã hết dư nợ'}
            </div>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Tiến độ hoàn tất nghĩa vụ tài chính:</span>
            <strong style={{ color: paidPercentage === 100 ? '#059669' : 'var(--spotlight)', fontWeight: 600 }}>
              {paidPercentage}% ({paidTotalAmount.toLocaleString('vi-VN')} / {contractTotal.toLocaleString('vi-VN')} ₫)
            </strong>
          </div>
          <div style={{ width: '100%', height: 10, background: 'var(--border-default)', borderRadius: 6, overflow: 'hidden' }}>
            <div
              style={{
                width: `${paidPercentage}%`,
                height: '100%',
                background: '#059669',
                borderRadius: 6,
                transition: 'width 0.4s ease'
              }}
            />
          </div>
        </div>
      </div>

      {/* 4. LỊCH THANH TOÁN TỪNG ĐỢT (CỌC, TẠM ỨNG, THANH TOÁN CUỐI) — HIỂN THỊ THÔNG TIN CHUYỂN KHOẢN & NÚT IN HÓA ĐƠN (KHÔNG DÙNG QR/WEBHOOK) */}
      <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <DollarSign size={20} color="var(--limelight)" /> Lịch thanh toán từng đợt &amp; thông tin chuyển khoản (#{activeContractCode})
            </h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Thanh toán hợp đồng doanh nghiệp thực hiện qua chuyển khoản ngân hàng theo thông tin bên dưới. Bộ phận Kế toán đối chiếu sao kê, xác nhận thanh toán, ghi sổ cái và phát hành phiếu thu.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {scheduleList.map(p => {
            const dueStatus = getInstallmentDueStatus(p);
            const isDeposit = p.installment === 1 || p.desc?.includes('cọc') || p.description?.includes('cọc');
            const installmentTitle = (p.desc || p.description || p.title || (
              p.installment === 1
                ? 'Đợt 1: Tiền đặt cọc 30% giá trị hợp đồng — Khóa hội trường và giữ thiết bị'
                : p.installment === 2
                  ? 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật sân khấu'
                  : 'Đợt 3: Thanh toán cuối 20% còn lại và quyết toán hợp đồng sau sự kiện'
            )).replace(/\s*\(Rehearsal\)/gi, '');

            const displayDueDate = getInstallmentDisplayDueDate(p);
            const transferContent = getInstallmentTransferContent(currentViewContract, p);
            const amountFormatted = `${(Number(p.amount) || 0).toLocaleString('vi-VN')} ₫`;
            const receivingAccountSummary = `${LUMINA_BANK_CONFIG.bankName} • STK: ${LUMINA_BANK_CONFIG.accountNumber} • Chủ TK: ${LUMINA_BANK_CONFIG.accountHolder} (${LUMINA_BANK_CONFIG.branch})`;

            return (
              <div
                key={p.installment}
                style={{
                  padding: '18px 20px',
                  borderRadius: 12,
                  background: p.status === 'PAID' ? 'rgba(5, 150, 105, 0.06)' : isDeposit ? 'rgba(2, 132, 199, 0.05)' : 'var(--raised)',
                  border: p.status === 'PAID' ? '1px solid rgba(5, 150, 105, 0.35)' : isDeposit ? '1px solid rgba(2, 132, 199, 0.35)' : '1px solid var(--border-default)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14
                }}
              >
                {/* Hàng tiêu đề đợt + số tiền + nút In hóa đơn / Phiếu thu */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-headline)', fontSize: '0.98rem' }}>{installmentTitle}</span>
                      {isDeposit && (
                        <span style={{
                          padding: '2px 10px',
                          borderRadius: 6,
                          background: 'var(--daylight-soft)',
                          border: '1px solid var(--daylight)',
                          color: 'var(--daylight)',
                          fontSize: '0.74rem',
                          fontWeight: 600
                        }}>
                          Tiền đặt cọc
                        </span>
                      )}
                      <span className={`badge ${dueStatus.badgeClass}`} style={{ fontSize: '0.74rem', fontWeight: 600 }}>
                        {dueStatus.label}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Hạn thanh toán: <strong style={{ color: 'var(--text-headline)', fontWeight: 600 }}>{displayDueDate}</strong>
                      {p.status === 'PAID' && p.paidDate && ` • Đã thanh toán ngày ${p.paidDate}`}
                      {p.status === 'PAID' && p.receiptNo && ` • Mã phiếu thu: ${p.receiptNo}`}
                      {p.status === 'PAID' && p.confirmedByName && ` • Kế toán xác nhận: ${p.confirmedByName}`}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Số tiền đợt {p.installment}</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 600, color: p.status === 'PAID' ? '#059669' : (isDeposit ? 'var(--daylight)' : 'var(--limelight)') }}>
                        {amountFormatted}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={p.status === 'PAID' ? 'btn outline' : 'btn'}
                        style={p.status === 'PAID'
                          ? { fontSize: '0.8rem', borderColor: '#059669', color: '#059669', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }
                          : { fontSize: '0.82rem', background: '#0284C7', color: '#FFFFFF', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
                        onClick={() => handleOpenPrintInvoice(p)}
                      >
                        <Printer size={14} /> In hóa đơn
                      </button>

                      {p.status === 'PAID' ? (
                        <button
                          type="button"
                          className="btn outline"
                          style={{ fontSize: '0.8rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
                          onClick={() => {
                            setPaymentForBankSlip(p);
                            setShowBankSlipModal(true);
                          }}
                        >
                          <Receipt size={14} /> Phiếu thu
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn"
                            style={{
                              fontSize: '0.82rem',
                              background: (p.status === 'PENDING_CONFIRM' || p.transferReportedByPartner) ? '#D97706' : '#059669',
                              color: '#FFFFFF',
                              fontWeight: 600,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6
                            }}
                            onClick={() => handleOpenTransferModal(p)}
                          >
                            <CheckCircle2 size={14} />
                            {(p.status === 'PENDING_CONFIRM' || p.transferReportedByPartner)
                              ? 'Cập nhật báo chuyển khoản'
                              : 'Xác nhận đã chuyển khoản (Gửi Kế toán)'}
                          </button>
                          <button
                            type="button"
                            className="btn outline"
                            style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}
                            onClick={() => {
                              setPaymentForNotice({ ...p, dueDate: displayDueDate });
                              setShowNoticeModal(true);
                            }}
                          >
                            <FileText size={14} /> Đề nghị thanh toán
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Khung thông tin chuyển khoản ngân hàng của từng đợt (Số tiền, Hạn, Nội dung chuyển khoản, Tài khoản nhận) */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'var(--canvas)',
                  border: '1px solid var(--border-default)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: 10,
                  fontSize: '0.8rem'
                }}>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem', marginBottom: 2 }}>Số tiền &amp; hạn chuyển khoản</div>
                    <div style={{ color: 'var(--text-headline)', fontWeight: 600 }}>
                      {amountFormatted} • Hạn: {displayDueDate}
                    </div>
                  </div>

                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem', marginBottom: 2 }}>Nội dung chuyển khoản</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <code style={{
                        padding: '2px 8px',
                        borderRadius: 4,
                        background: 'var(--ground)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--spotlight)',
                        fontWeight: 600,
                        fontSize: '0.8rem'
                      }}>
                        {transferContent}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyText(`content_${p.installment}`, transferContent)}
                        style={{
                          background: 'none',
                          border: '1px solid var(--border-default)',
                          borderRadius: 4,
                          padding: '2px 7px',
                          fontSize: '0.72rem',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                      >
                        {copiedFieldKey === `content_${p.installment}` ? <Check size={12} color="#059669" /> : <Copy size={12} />}
                        {copiedFieldKey === `content_${p.installment}` ? 'Đã chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>

                  <div style={{ gridColumn: '1 / -1', borderTop: '1px dashed var(--border-subtle)', paddingTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
                      <Landmark size={14} color="var(--spotlight)" />
                      <span>Tài khoản nhận: <strong style={{ color: 'var(--text-headline)', fontWeight: 600 }}>{receivingAccountSummary}</strong></span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyText(`acc_${p.installment}`, LUMINA_BANK_CONFIG.accountNumber)}
                      style={{
                        background: 'none',
                        border: '1px solid var(--border-default)',
                        borderRadius: 4,
                        padding: '2px 8px',
                        fontSize: '0.72rem',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                    >
                      {copiedFieldKey === `acc_${p.installment}` ? <Check size={12} color="#059669" /> : <Copy size={12} />}
                      {copiedFieldKey === `acc_${p.installment}` ? 'Đã chép số TK' : 'Chép số tài khoản'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. CHÍNH SÁCH HOÀN & HỦY DỊCH VỤ THEO HỢP ĐỒNG */}
      <div
        className="panel"
        style={{
          padding: 22,
          borderRadius: 14,
          background: 'var(--raised)',
          border: '1px solid var(--border-subtle)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <ShieldAlert size={20} color="var(--spotlight)" />
          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
            Chính sách hoàn &amp; hủy dịch vụ theo hợp đồng (#{activeContractCode})
          </h4>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, borderLeft: '3px solid #059669', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontWeight: 600, color: '#059669', fontSize: '0.85rem', marginBottom: 4 }}>
              Hủy trước 30 ngày diễn ra:
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Đối tác chịu phí hủy tương đương <strong>10% tổng giá trị hợp đồng</strong>. Khoản cọc còn lại sau khi khấu trừ 10% sẽ được hoàn trả qua chuyển khoản ngân hàng trong 05 ngày làm việc.
            </div>
          </div>

          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, borderLeft: '3px solid #D97706', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontWeight: 600, color: '#D97706', fontSize: '0.85rem', marginBottom: 4 }}>
              Hủy từ 15 đến 29 ngày trước ngày diễn:
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Khấu trừ <strong>30% tiền đặt cọc đợt 1</strong> để bù đắp chi phí giữ địa điểm và khóa lịch đội ngũ nhân sự kỹ thuật âm thanh, ánh sáng.
            </div>
          </div>

          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, borderLeft: '3px solid #DC2626', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontWeight: 600, color: '#DC2626', fontSize: '0.85rem', marginBottom: 4 }}>
              Hủy dưới 15 ngày trước ngày diễn:
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Không hoàn lại <strong>100% tiền đặt cọc</strong> do toàn bộ vật tư sân khấu, màn hình LED và nhân sự kỹ thuật đã bước vào giai đoạn sản xuất hiện trường.
            </div>
          </div>

          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, borderLeft: '3px solid var(--spotlight)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontWeight: 600, color: 'var(--spotlight)', fontSize: '0.85rem', marginBottom: 4 }}>
              Trường hợp bất khả kháng (thiên tai, dịch bệnh):
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Có văn bản xác nhận của cơ quan nhà nước có thẩm quyền: Hai bên thống nhất dời ngày biểu diễn không tính phí phạt hoặc đối soát theo chứng từ thực tế.
            </div>
          </div>
        </div>
      </div>

      {/* Modal ký hợp đồng điện tử */}
      {showSignModal && (
        <div className="modal-overlay" onClick={() => setShowSignModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 480, textAlign: 'center' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--daylight-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Key size={30} color="var(--spotlight)" />
            </div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--text-headline)', fontSize: '1.2rem', fontWeight: 600 }}>
              Xác thực ký hợp đồng điện tử
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              Mã xác thực 6 chữ số đã được gửi đến hộp thư đại diện doanh nghiệp (Mã thử nghiệm: <strong style={{ color: 'var(--spotlight)' }}>123456</strong>).
            </p>
            <input
              className="form-control"
              placeholder="Nhập mã xác thực 6 chữ số (ví dụ: 123456)"
              value={otpCode}
              onChange={e => setOtpCode(e.target.value)}
              style={{ textAlign: 'center', fontSize: '1.2rem', fontWeight: 600, marginBottom: 20 }}
              maxLength={6}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, justifyContent: 'center', background: '#D97706', color: '#FFFFFF', fontWeight: 600 }}
                onClick={handleEsign}
              >
                Xác nhận ký hợp đồng
              </button>
              <button
                type="button"
                className="btn outline"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setShowSignModal(false)}
              >
                Hủy bỏ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal toàn văn hợp đồng */}
      {showFullContractModal && contractToView && (
        <PartnerContractFullModal
          contract={contractToView}
          currentUser={currentUser}
          onClose={() => setShowFullContractModal(false)}
        />
      )}

      {/* Modal in hóa đơn GTGT kèm thông tin chuyển khoản của đợt */}
      {showVatModal && paymentForVat && (
        <PartnerVatInvoiceModal
          payment={paymentForVat}
          contract={{ ...currentViewContract, id: activeContractCode }}
          currentUser={currentUser}
          bankConfig={LUMINA_BANK_CONFIG}
          transferContent={paymentForVat.transferContent}
          displayDueDate={paymentForVat.dueDate}
          onClose={() => setShowVatModal(false)}
        />
      )}

      {/* Modal phiếu thu điện tử */}
      {showBankSlipModal && paymentForBankSlip && (
        <PartnerBankSlipModal
          payment={paymentForBankSlip}
          contract={{ ...currentViewContract, id: activeContractCode }}
          currentUser={currentUser}
          onClose={() => setShowBankSlipModal(false)}
        />
      )}

      {/* Modal giấy đề nghị thanh toán */}
      {showNoticeModal && paymentForNotice && (
        <PartnerPaymentNoticeModal
          payment={paymentForNotice}
          contract={{ ...currentViewContract, id: activeContractCode }}
          onClose={() => setShowNoticeModal(false)}
        />
      )}

      {/* Modal Đối tác xác nhận đã chuyển khoản gửi Kế toán đối chiếu */}
      {transferModalPayment && (
        <div className="modal-overlay" onClick={() => !submittingTransfer && setTransferModalPayment(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 520 }}>
            <h3 style={{ margin: '0 0 8px', color: 'var(--text-headline)', fontSize: '1.12rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={20} color="#059669" /> Xác nhận đã chuyển khoản — Gửi Kế toán
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>
              Sau khi chuyển khoản cho <strong style={{ color: 'var(--text-headline)' }}>Đợt {transferModalPayment.installment}</strong> theo thông tin trên hóa đơn, vui lòng xác nhận để bộ phận <strong style={{ color: 'var(--text-headline)' }}>Kế toán Lumina</strong> kiểm tra sao kê và xác nhận đã nhận tiền.
            </p>

            <div style={{ padding: 12, borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-default)', fontSize: '0.8rem', marginBottom: 14, lineHeight: 1.6 }}>
              <div>• Tài khoản nhận: <strong>{LUMINA_BANK_CONFIG.bankName} — STK: {LUMINA_BANK_CONFIG.accountNumber}</strong></div>
              <div>• Nội dung chuyển khoản: <strong style={{ color: 'var(--spotlight)' }}>{transferModalPayment.transferContent}</strong></div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  Số tiền đã chuyển (VNĐ)
                </label>
                <input
                  type="number"
                  className="form-control"
                  value={transferForm.reportedAmount}
                  onChange={e => setTransferForm({ ...transferForm, reportedAmount: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    Mã giao dịch ngân hàng
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={transferForm.bankReference}
                    onChange={e => setTransferForm({ ...transferForm, bankReference: e.target.value })}
                    placeholder="VD: MB-FT2634801"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    Ngày chuyển khoản
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={transferForm.transferDate}
                    onChange={e => setTransferForm({ ...transferForm, transferDate: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  Ghi chú gửi Kế toán
                </label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={transferForm.note}
                  onChange={e => setTransferForm({ ...transferForm, note: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <button
                type="button"
                className="btn"
                disabled={submittingTransfer}
                style={{ flex: 1, justifyContent: 'center', background: '#059669', color: '#FFFFFF', fontWeight: 600 }}
                onClick={handleSubmitTransferConfirmation}
              >
                <CheckCircle2 size={16} /> {submittingTransfer ? 'Đang gửi sang Kế toán...' : 'Xác nhận đã chuyển & Gửi Kế toán'}
              </button>
              <button
                type="button"
                className="btn outline"
                disabled={submittingTransfer}
                onClick={() => setTransferModalPayment(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
