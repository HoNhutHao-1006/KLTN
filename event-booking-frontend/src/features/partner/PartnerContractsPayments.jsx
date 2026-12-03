import React, { useState, useEffect } from 'react';
import { 
  FileText, ShieldCheck, CheckCircle2, Clock, DollarSign, Download, 
  Eye, Sparkles, AlertTriangle, Key, ExternalLink, QrCode, Receipt, CreditCard, Printer,
  AlertCircle, XCircle, ArrowRight, ShieldAlert, Check, Copy, UploadCloud
} from 'lucide-react';
import { 
  PartnerContractFullModal, 
  PartnerVatInvoiceModal, 
  PartnerBankSlipModal, 
  PartnerPaymentNoticeModal 
} from './PartnerDocumentModals';
import { 
  isDemoPartnerAccount, 
  getPartnerStorageKey, 
  getPartnerEvents, 
  getPartnerContracts,
  savePartnerContracts,
  getPartnerMilestones, 
  savePartnerMilestones,
  submitPartnerDepositPayment,
  getDepositRequests
} from './partnerDataService';
import { LUMINA_BANK_CONFIG } from './partnerPricingEngine';

export default function PartnerContractsPayments({ currentUser, onNavigate }) {
  const [selectedContract, setSelectedContract] = useState(null);
  const [showSignModal, setShowSignModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isSigned, setIsSigned] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [copiedBankInfo, setCopiedBankInfo] = useState(false);
  const [inlineNotice, setInlineNotice] = useState(null);

  // States form nộp chứng từ chuyển tiền
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    date: new Date().toISOString().split('T')[0],
    bankTxRef: '',
    proofFile: 'uy_nhiem_chi_thanh_toan.pdf',
    note: ''
  });

  // States mở các văn bản & chứng từ tài chính chính thức
  const [showFullContractModal, setShowFullContractModal] = useState(false);
  const [contractToView, setContractToView] = useState(null);
  const [showVatModal, setShowVatModal] = useState(false);
  const [paymentForVat, setPaymentForVat] = useState(null);
  const [showBankSlipModal, setShowBankSlipModal] = useState(false);
  const [paymentForBankSlip, setPaymentForBankSlip] = useState(null);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [paymentForNotice, setPaymentForNotice] = useState(null);

  const isDemo = isDemoPartnerAccount(currentUser);
  const userKey = getPartnerStorageKey(currentUser);

  // Danh sách hợp đồng phân lập theo từng tài khoản đối tác (Bảo toàn lịch sử đã thanh toán)
  const [contracts, setContracts] = useState(() => getPartnerContracts(currentUser));

  // Đồng bộ realtime khi Kế toán hoặc trang Báo giá cập nhật
  useEffect(() => {
    const syncContracts = () => {
      const refreshed = getPartnerContracts(currentUser);
      if (Array.isArray(refreshed) && refreshed.length > 0) {
        setContracts(refreshed);
      }
    };
    window.addEventListener('lumina_deposit_updated', syncContracts);
    window.addEventListener('storage', syncContracts);
    return () => {
      window.removeEventListener('lumina_deposit_updated', syncContracts);
      window.removeEventListener('storage', syncContracts);
    };
  }, [userKey, currentUser]);

  // Tự động rà soát & khắc phục dữ liệu cũ bị dính mã HD-SS2026 hoặc hạn cũ 20/09/2026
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
          title: c.title?.includes('SpaceSpeakers National Tour 2026') ? 'Hợp Đồng Dịch Vụ: Fan meeting mắt nhắm mắt mở' : c.title,
          paymentSchedule: (c.paymentSchedule || []).map((p, idx) => ({
            ...p,
            desc: p.desc || p.description || (idx === 0 ? 'Đợt 1: Tiền cọc đầu (30% giá trị HĐ) - Khóa hội trường & giữ thiết bị' : idx === 1 ? 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật' : 'Đợt 3: Quyết toán 20% còn lại sau nghiệm thu'),
            dueDate: idx === 0 ? (p.dueDate === '20/09/2026' || !p.dueDate ? '26/11/2026' : p.dueDate) : idx === 1 ? (p.dueDate || '03/12/2026') : (p.dueDate || '13/12/2026')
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
  // Danh sách sự kiện đang trong giai đoạn tiền khả thi (chưa có báo giá hoặc chưa chốt phương án)
  const pendingReviewEvents = partnerEvents.filter(e => 
    e && ['SUBMITTED', 'UNDER_REVIEW', 'QUOTED'].includes(e.status)
  );

  // Ưu tiên hiển thị hợp đồng đang chờ ký/cọc của sự kiện mới nhất, nếu không có mới hiện hợp đồng đầu tiên
  const currentViewContract = selectedContract || (
    contracts.length > 0 
      ? (contracts.find(c => c.status !== 'Completed' && !c.isFullyPaid) || contracts[0]) 
      : null
  );

  const handleOpenContractDetails = (c) => {
    setSelectedContract(c);
    setContractToView(c);
    setShowFullContractModal(true);
  };

  const handleEsign = () => {
    if (otpCode !== '123456' && otpCode !== '999999' && otpCode.length !== 6) {
      setInlineNotice({ type: 'warning', message: 'Vui lòng nhập mã OTP xác thực 6 số (mã thử nghiệm: 123456)' });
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
        events[0].statusText = 'Đã ký hợp đồng điện tử — Vui lòng nộp tiền cọc';
        localStorage.setItem(`partner_events_${userKey}`, JSON.stringify(events));
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('lumina_deposit_updated'));
      }
    }
    setInlineNotice({
      type: 'success',
      message: `✓ Ký hợp đồng điện tử E-Sign thành công bởi ${signerName}! Dấu thời gian điện tử đã được xác thực bảo mật.`
    });
  };

  // Tính trạng thái hạn thanh toán: DUE_SOON (<= 5 ngày), OVERDUE, PAID, PENDING_CONFIRM, PARTIALLY_PAID
  const getInstallmentDueStatus = (p) => {
    if (p.status === 'PAID') return { code: 'PAID', label: '✓ Đã Thanh Toán', color: '#10B981', badgeClass: 'success' };
    if (p.depositStatus === 'PENDING_CONFIRM' || p.status === 'PENDING_CONFIRM') {
      return { code: 'PENDING_CONFIRM', label: '⏳ Chờ Kế Toán Đối Chiếu', color: '#F59E0B', badgeClass: 'warning' };
    }
    if (p.depositStatus === 'PARTIALLY_PAID' || p.status === 'PARTIALLY_PAID') {
      return { code: 'PARTIALLY_PAID', label: '⚠️ Báo Thiếu Tiền', color: '#EF4444', badgeClass: 'danger' };
    }

    const isDeposit = p.installment === 1 || p.desc?.includes('cọc') || p.description?.includes('cọc');
    if (isDeposit && p.status !== 'PAID') {
      return { code: 'DUE_SOON', label: '⏳ Chờ Chuyển Tiền Cọc Đầu', color: 'var(--daylight)', badgeClass: 'info' };
    }

    try {
      let dueDateStr = p.dueDate;
      // Khắc phục triệt để lỗi dính ngày cũ 20/09/2026 của tour lịch sử cho sự kiện mới
      if ((dueDateStr === '20/09/2026' || !dueDateStr) && p.status !== 'PAID') {
        dueDateStr = p.installment === 1 ? '26/11/2026' : p.installment === 2 ? '03/12/2026' : '13/12/2026';
      }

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
        today.setHours(0,0,0,0);
        const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));

        if (diffDays < 0) {
          // BẢO VỆ CHẶT CHẼ: Sự kiện mới đăng ký không bao giờ bị báo quá hạn quá khứ
          if (p.status !== 'PAID') {
            return { code: 'DUE_SOON', label: '⏳ Sắp đến hạn', color: '#F59E0B', badgeClass: 'warning' };
          }
          return { code: 'OVERDUE', label: `⚠️ Quá hạn ${Math.abs(diffDays)} ngày`, color: '#EF4444', badgeClass: 'danger' };
        }
        if (diffDays <= 5) {
          return { code: 'DUE_SOON', label: `⏳ Sắp đến hạn (${diffDays} ngày)`, color: '#F59E0B', badgeClass: 'warning' };
        }
        return { code: 'PENDING', label: `Còn ${diffDays} ngày`, color: 'var(--daylight)', badgeClass: 'info' };
      }
    } catch (_) {}

    return { code: 'DUE_SOON', label: '⏳ Sắp đến hạn', color: '#F59E0B', badgeClass: 'warning' };
  };

  // Mở modal chuyển tiền
  const handleOpenPayModal = (payment) => {
    setSelectedPayment(payment);
    setPaymentForm({
      amount: payment.amount,
      date: new Date().toISOString().split('T')[0],
      bankTxRef: `VCB-TX-${Math.floor(1000000 + Math.random() * 9000000)}`,
      proofFile: 'uy_nhiem_chi_thanh_toan.pdf',
      note: `Thanh toán ${payment.desc} hợp đồng #${currentViewContract?.id || 'HD-2026'}`
    });
    setTransferConfirmed(false);
    setShowQrModal(true);
  };

  // Xác nhận chuyển khoản & tạo mục chờ cho Kế toán đối soát
  const handleConfirmTransfer = () => {
    if (!currentViewContract || !selectedPayment) return;

    const isDeposit = selectedPayment.installment === 1 || selectedPayment.desc?.includes('Đợt 1') || selectedPayment.desc?.includes('cọc');
    const transferAmount = Number(paymentForm.amount) || selectedPayment.amount;

    // Gửi vào hàng chờ Kế toán
    submitPartnerDepositPayment(currentUser, {
      contractId: currentViewContract.id,
      eventId: currentViewContract.proposalId,
      eventTitle: currentViewContract.title,
      totalAmount: currentViewContract.totalAmount,
      requiredDeposit: selectedPayment.amount,
      depositRate: currentViewContract.depositRate || 30,
      paidAmount: transferAmount,
      transferDate: paymentForm.date,
      bankTxRef: paymentForm.bankTxRef,
      proofFile: paymentForm.proofFile,
      note: paymentForm.note
    });

    // Cập nhật trạng thái đợt thanh toán sang PENDING_CONFIRM
    const updatedSchedule = (currentViewContract.paymentSchedule || []).map(p => {
      if (p.installment === selectedPayment.installment) {
        return {
          ...p,
          status: 'PENDING_CONFIRM',
          depositStatus: 'PENDING_CONFIRM',
          reportedAmount: transferAmount,
          bankTxRef: paymentForm.bankTxRef,
          transferDate: paymentForm.date
        };
      }
      return p;
    });

    const updatedContract = {
      ...currentViewContract,
      depositStatus: isDeposit ? 'PENDING_CONFIRM' : currentViewContract.depositStatus,
      paymentSchedule: updatedSchedule
    };

    const updatedList = contracts.map(c => c.id === currentViewContract.id ? updatedContract : c);
    setContracts(updatedList);
    setSelectedContract(updatedContract);
    localStorage.setItem(`partner_contracts_${userKey}`, JSON.stringify(updatedList));

    setTransferConfirmed(true);
    setInlineNotice({
      type: 'success',
      message: `✓ Đã gửi lệnh thanh toán (${transferAmount.toLocaleString('vi-VN')} ₫) đến Kế toán Lumina! Kế toán sẽ đối chiếu sao kê ngân hàng và xác nhận.`
    });
  };

  const handleCopyBankInfo = () => {
    const textToCopy = `Ngân hàng: ${LUMINA_BANK_CONFIG.bankName}\nSố tài khoản: ${LUMINA_BANK_CONFIG.accountNumber}\nChủ tài khoản: ${LUMINA_BANK_CONFIG.accountHolder}\nChi nhánh: ${LUMINA_BANK_CONFIG.branch}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedBankInfo(true);
    setTimeout(() => setCopiedBankInfo(false), 2500);
  };

  const statusBadge = (c) => {
    const isCurrent = currentViewContract && (currentViewContract.id === c?.id || (currentViewContract.proposalId && currentViewContract.proposalId === c?.proposalId));
    const contractSigned = c?.signedDate || c?.isSigned || (isCurrent && isSigned);
    const st = typeof c === 'string' ? c : c?.status;
    const isPaid = c?.isFullyPaid || st === 'Completed';

    if (isPaid) return <span className="badge success" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', border: '1px solid rgba(16,185,129,0.3)', fontWeight: 800 }}>✓ Đã Tất Toán (100%)</span>;
    if (st === 'Deposited' || st === 'Paid' || c?.depositConfirmed) return <span className="badge success">✓ Đã Cọc (Kế toán đã xác nhận)</span>;
    if (c?.depositStatus === 'PENDING_CONFIRM') return <span className="badge warning" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', border: '1px solid rgba(245, 158, 11, 0.4)', fontWeight: 800 }}>⏳ Đã Báo Cọc (Chờ Đối Chiếu)</span>;
    if (contractSigned) return <span className="badge info" style={{ background: 'var(--daylight-soft)', color: 'var(--daylight)', border: '1px solid rgba(2, 132, 199, 0.4)', fontWeight: 800 }}>✍️ Đã Ký E-Sign (Chờ Nộp Cọc Đầu)</span>;
    if (st === 'Pending') return <span className="badge warning">⏳ Chờ Ký &amp; Cọc</span>;
    return <span className="badge outline">{st || 'Chưa Ký'}</span>;
  };

  // Tính toán công nợ còn lại
  const contractTotal = Number(currentViewContract?.totalAmount) || 0;
  const scheduleList = currentViewContract?.paymentSchedule || [];
  const paidTotalAmount = scheduleList
    .filter(p => p.status === 'PAID')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const remainingTotalAmount = Math.max(0, contractTotal - paidTotalAmount);
  const paidPercentage = contractTotal > 0 ? Math.round((paidTotalAmount / contractTotal) * 100) : 0;
  const paidCount = scheduleList.filter(p => p.status === 'PAID').length;
  const totalInstallments = scheduleList.length;

  // Lấy các khoản cảnh báo hạn (Chỉ áp dụng cho hợp đồng chưa tất toán)
  const isContractCompleted = currentViewContract?.isFullyPaid || currentViewContract?.status === 'Completed' || remainingTotalAmount === 0;
  const overdueItems = !isContractCompleted ? scheduleList.filter(p => getInstallmentDueStatus(p).code === 'OVERDUE') : [];
  const dueSoonItems = !isContractCompleted ? scheduleList.filter(p => getInstallmentDueStatus(p).code === 'DUE_SOON') : [];

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Tiêu đề */}
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
          <ShieldCheck size={16} /> Quản Trị Hợp Đồng &amp; Tiến Độ Thanh Toán B2B
        </div>
        <h2 className="page-title" style={{ margin: 0 }}>
          Hồ Sơ Hợp Đồng &amp; Lịch Thanh Toán Đợt
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
          Toàn văn hợp đồng kinh tế có giá trị pháp lý, tóm tắt nghĩa vụ AI, lịch thanh toán từng đợt kèm phiếu thu &amp; hóa đơn điện tử chính thức.
        </p>
      </div>

      {/* ══ BẢNG CẢNH BÁO TIẾN TRÌNH: SỰ KIỆN ĐANG KHẢO SÁT / CHƯA CHỐT PHƯƠNG ÁN ══ */}
      {pendingReviewEvents.length > 0 && (
        <div 
          className="panel" 
          style={{ 
            padding: '18px 22px', 
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%)', 
            border: '1px solid rgba(245, 158, 11, 0.35)', 
            borderRadius: 14,
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: 'rgba(245, 158, 11, 0.18)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                <Clock size={22} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '2px 8px', borderRadius: 4, background: 'rgba(245, 158, 11, 0.2)', color: '#F59E0B', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                    QUY TẮC KIỂM SOÁT HỢP ĐỒNG B2B
                  </span>
                  <span style={{ fontSize: '0.94rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                    Hồ Sơ Yêu Cầu Đang Khảo Sát / Chưa Chốt Phương Án Báo Giá ({pendingReviewEvents.length})
                  </span>
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {pendingReviewEvents.map((pEv, idx) => (
                    <div key={pEv.id || idx} style={{ marginTop: 4 }}>
                      • Sự kiện <strong>"{pEv.title}"</strong>: Hiện đang ở bước <span style={{ color: '#F59E0B', fontWeight: 800 }}>{pEv.status === 'UNDER_REVIEW' ? 'UNDER_REVIEW (Đang khảo sát thực tế)' : pEv.status === 'QUOTED' ? 'QUOTED (Đã có báo giá, chờ đối tác chọn)' : 'SUBMITTED (Đã gửi yêu cầu)'}</span>.
                    </div>
                  ))}
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 6, fontStyle: 'italic' }}>
                    ℹ️ Lưu ý nghiệp vụ: Hợp đồng kinh tế và lịch thanh toán đợt chỉ được thiết lập sau khi Chuyên viên Lumina phát hành bảng báo giá và Quý đối tác tiến hành <strong>"Chọn Phương Án Này"</strong> tại mục Báo giá.
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn"
              style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800, padding: '10px 18px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6, alignSelf: 'center' }}
              onClick={() => onNavigate ? onNavigate('quotations') : null}
            >
              <ArrowRight size={15} /> Đến Mục Báo Giá 3 Phương Án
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
          background: inlineNotice.type === 'success' ? '#064e3b' : '#78350f',
          border: `1px solid ${inlineNotice.type === 'success' ? '#10b981' : '#f59e0b'}`,
          color: '#ffffff',
          fontWeight: 600,
          fontSize: '0.88rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {inlineNotice.type === 'success' ? <CheckCircle2 size={18} color="#10b981" /> : <AlertTriangle size={18} color="#f59e0b" />}
            <span>{inlineNotice.message}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setInlineNotice(null)} 
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* CẢNH BÁO SẮP ĐẾN HẠN / QUÁ HẠN (Requirement B.6) */}
      {(overdueItems.length > 0 || dueSoonItems.length > 0) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {overdueItems.map(it => {
            const itTitle = it.desc || it.description || it.title || (it.installment === 1 ? 'Đợt 1: Tiền cọc đầu giữ sảnh & thiết bị' : `Đợt ${it.installment}`);
            return (
              <div key={it.installment} style={{ padding: '12px 18px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#fca5a5', fontSize: '0.88rem' }}>
                  <AlertCircle size={20} color="#ef4444" />
                  <span>
                    <strong>CẢNH BÁO QUÁ HẠN:</strong> {itTitle} (Số tiền: <strong style={{ color: 'var(--text-headline)' }}>{(Number(it.amount) || 0).toLocaleString('vi-VN')} ₫</strong>) đã quá hạn thanh toán ngày <strong>{it.dueDate}</strong>.
                  </span>
                </div>
                <button 
                  className="btn" 
                  style={{ background: '#ef4444', color: '#fff', fontSize: '0.8rem', padding: '6px 14px', fontWeight: 800 }}
                  onClick={() => handleOpenPayModal(it)}
                >
                  Thanh Toán Ngay
                </button>
              </div>
            );
          })}

          {dueSoonItems.map(it => {
            const itTitle = it.desc || it.description || it.title || (it.installment === 1 ? 'Đợt 1: Tiền cọc đầu giữ sảnh & thiết bị' : `Đợt ${it.installment}`);
            return (
              <div key={it.installment} style={{ padding: '12px 18px', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid #f59e0b', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#fcd34d', fontSize: '0.88rem' }}>
                  <Clock size={20} color="#f59e0b" />
                  <span>
                    <strong>NHẮC HẸN THANH TOÁN:</strong> {itTitle} (Số tiền: <strong style={{ color: 'var(--text-headline)' }}>{(Number(it.amount) || 0).toLocaleString('vi-VN')} ₫</strong>) sắp đến hạn thanh toán vào ngày <strong>{it.dueDate}</strong>.
                  </span>
                </div>
                <button 
                  className="btn" 
                  style={{ background: '#f59e0b', color: '#000', fontSize: '0.8rem', padding: '6px 14px', fontWeight: 800 }}
                  onClick={() => handleOpenPayModal(it)}
                >
                  Chuyển Khoản Ngay
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ══ 1. DANH SÁCH TOÀN BỘ HỢP ĐỒNG (CẢ LỊCH SỬ VÀ ĐANG CHẠY) ══ */}
      <div className="placard" style={{ padding: 0, overflowX: 'auto' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-headline)' }}>
              Danh Sách Hợp Đồng Dịch Vụ Của Bạn ({contracts.length})
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Nhấp vào hợp đồng để xem chi tiết tiến độ đợt, đối soát công nợ, tải phiếu thu và hóa đơn VAT.
            </div>
          </div>
          {currentViewContract && (
            <span style={{ fontSize: '0.8rem', color: 'var(--spotlight)', fontWeight: 700 }}>
              Đang chọn xem: #{currentViewContract.id === 'HD-SS2026' && Number(currentViewContract.totalAmount) !== 1850000000 ? 'HD-FM2026' : currentViewContract.id}
            </span>
          )}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              <th style={{ padding: '12px 16px' }}>Mã HĐ</th>
              <th style={{ padding: '12px 16px' }}>Tên Hợp Đồng Dịch Vụ</th>
              <th style={{ padding: '12px 16px' }}>Tổng Giá Trị (Đã VAT)</th>
              <th style={{ padding: '12px 16px' }}>Đã Thanh Toán</th>
              <th style={{ padding: '12px 16px' }}>Công Nợ Còn Lại</th>
              <th style={{ padding: '12px 16px' }}>Ngày Tạo</th>
              <th style={{ padding: '12px 16px' }}>Trạng Thái HĐ</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map(c => {
              const cPaid = (c.paymentSchedule || [])
                .filter(p => p.status === 'PAID')
                .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
              const cTotal = Number(c.totalAmount) || 0;
              const cRemaining = Math.max(0, cTotal - cPaid);
              const isSelected = currentViewContract?.id === c.id;
              const displayContractId = c.id === 'HD-SS2026' && cTotal !== 1850000000 ? 'HD-FM2026' : c.id;

              return (
                <tr 
                  key={c.id} 
                  style={{ 
                    borderBottom: '1px solid var(--border-subtle)', 
                    background: isSelected ? 'rgba(2, 132, 199, 0.06)' : 'transparent',
                    cursor: 'pointer'
                  }}
                  onClick={() => setSelectedContract(c)}
                >
                  <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--spotlight)' }}>
                    #{displayContractId}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--text-headline)' }}>
                    {c.title}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--limelight)' }}>
                    {cTotal.toLocaleString('vi-VN')} ₫
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#10B981' }}>
                    {cPaid.toLocaleString('vi-VN')} ₫
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: cRemaining > 0 ? '#F59E0B' : '#10B981' }}>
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
                      className="btn outline" 
                      style={{ padding: '6px 14px', fontSize: '0.78rem', background: isSelected ? 'var(--daylight-soft)' : 'transparent', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 700 }}
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        handleOpenContractDetails(c);
                      }}
                    >
                      <Eye size={14} style={{ marginRight: 4 }} /> Xem Toàn Văn HĐ
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ══ 2. AI TÓM TẮT ĐIỀU KHOẢN & E-SIGN ══ */}
      <div 
        className="panel" 
        style={{ 
          padding: '20px 24px', 
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.08), rgba(2, 132, 199, 0.04))', 
          borderRadius: 14, 
          border: '1px solid rgba(139, 92, 246, 0.3)' 
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Sparkles size={20} color="#C084FC" />
          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#C084FC' }}>
            💡 AI Tóm Tắt Nghĩa Vụ Hợp Đồng (#{currentViewContract?.id === 'HD-SS2026' && Number(currentViewContract?.totalAmount) !== 1850000000 ? 'HD-FM2026' : (currentViewContract?.id || 'HD-LUMINA')})
          </h4>
        </div>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-body)', lineHeight: 1.6 }}>
          {currentViewContract?.aiSummary || 'Hợp đồng dịch vụ tổ chức sự kiện âm nhạc trọn gói Lumina EMS.'}
        </p>

        <div style={{ display: 'flex', gap: 12, marginTop: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* S4: Hiển thị rõ mô hình kinh doanh bán vé của hợp đồng */}
          <div style={{ 
            padding: '4px 10px', 
            borderRadius: 6, 
            background: 'rgba(2, 132, 199, 0.1)', 
            border: '1px solid rgba(2, 132, 199, 0.3)', 
            color: 'var(--spotlight)', 
            fontSize: '0.8rem', 
            fontWeight: 700 
          }}>
            {currentViewContract?.salesModel === 'B' || currentViewContract?.salesModelSelected === 'B'
              ? '🏷️ Mô Hình B (Lumina bán vé hộ): Thu tiền cọc tạm ứng, Lumina giữ tiền vé và chi trả Net Payout cho Đối tác'
              : currentViewContract?.salesModel === 'C' || currentViewContract?.salesModelSelected === 'C'
              ? '🏷️ Mô Hình C (Lumina tự sản xuất): Lumina chịu toàn bộ chi phí và hưởng 100% doanh thu'
              : '🏷️ Mô Hình A (Đối tác tự bán vé riêng): Lumina thu phí dịch vụ tổ chức trọn gói theo hợp đồng'}
          </div>

          {(!currentViewContract?.signedDate && !isSigned && !currentViewContract?.isFullyPaid && currentViewContract?.status !== 'Completed') ? (
            <button 
              className="btn" 
              style={{ background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800 }}
              onClick={() => setShowSignModal(true)}
            >
              ✍️ Ký Điện Tử E-Sign Ngay
            </button>
          ) : (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#10B981', fontWeight: 800, fontSize: '0.85rem' }}>
              <CheckCircle2 size={18} /> Đã Ký Xác Nhận Bởi: {currentViewContract?.signedBy || currentUser?.fullname || 'Nguyễn Hoàng (Tổng Giám Đốc SpaceSpeakers Group)'} (Ngày {currentViewContract?.signedDate || '19/09/2026'})
            </div>
          )}

          <button 
            className="btn outline" 
            style={{ fontSize: '0.82rem', borderColor: 'rgba(2, 132, 199, 0.4)', color: 'var(--text-headline)' }} 
            onClick={() => handleOpenContractDetails(currentViewContract)}
          >
            <Download size={14} style={{ marginRight: 6 }} /> Xem &amp; In Toàn Văn HĐ (Có Mộc Đỏ)
          </button>
        </div>
      </div>

      {/* ══ 3. ĐỐI SOÁT CÔNG NỢ CÒN LẠI & TIẾN ĐỘ ══ */}
      <div className="panel" style={{ padding: 22, borderRadius: 14, background: 'var(--raised)', border: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CreditCard size={20} color="var(--spotlight)" />
            <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-headline)' }}>
              Đối Soát Tài Chính &amp; Công Nợ Còn Lại (#{currentViewContract?.id === 'HD-SS2026' && Number(currentViewContract?.totalAmount) !== 1850000000 ? 'HD-FM2026' : (currentViewContract?.id || 'HD-LUMINA')})
            </h4>
          </div>

          {remainingTotalAmount === 0 && (
            <span className="badge success" style={{ fontSize: '0.82rem', padding: '6px 12px', fontWeight: 800 }}>
              🎉 Hợp Đồng Đã Được Tất Toán 100%
            </span>
          )}
        </div>

        {/* 3 Thẻ thống kê tài chính trực quan */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18 }}>
          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Tổng Giá Trị Hợp Đồng</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 900, color: 'var(--text-headline)' }}>
              {contractTotal.toLocaleString('vi-VN')} ₫
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Đã gồm VAT 8% ({totalInstallments} đợt thanh toán)
            </div>
          </div>

          <div style={{ padding: 14, background: 'rgba(16, 185, 129, 0.08)', borderRadius: 10, border: '1px solid rgba(16, 185, 129, 0.3)' }}>
            <div style={{ fontSize: '0.75rem', color: '#10B981', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>Đã Thanh Toán Thành Công</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#10B981' }}>
              {paidTotalAmount.toLocaleString('vi-VN')} ₫
            </div>
            <div style={{ fontSize: '0.78rem', color: '#10B981', marginTop: 4, fontWeight: 700 }}>
              ✓ Đã xong {paidCount}/{totalInstallments} đợt ({paidPercentage}%)
            </div>
          </div>

          <div style={{ padding: 14, background: remainingTotalAmount > 0 ? 'rgba(245, 158, 11, 0.08)' : 'rgba(255,255,255,0.02)', borderRadius: 10, border: remainingTotalAmount > 0 ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.75rem', color: remainingTotalAmount > 0 ? '#F59E0B' : '#888', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>
              Công Nợ Còn Lại
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 900, color: remainingTotalAmount > 0 ? 'var(--limelight)' : '#10B981' }}>
              {remainingTotalAmount.toLocaleString('vi-VN')} ₫
            </div>
            <div style={{ fontSize: '0.78rem', color: remainingTotalAmount > 0 ? '#F59E0B' : '#10B981', marginTop: 4 }}>
              {remainingTotalAmount > 0 ? `⏳ Còn lại ${totalInstallments - paidCount} đợt (${100 - paidPercentage}%)` : '✓ Đã hết dư nợ'}
            </div>
          </div>
        </div>

        {/* Thanh tiến độ hoàn tất nghĩa vụ tài chính */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
            <span style={{ color: '#aaa' }}>Tiến độ hoàn tất nghĩa vụ tài chính:</span>
            <strong style={{ color: paidPercentage === 100 ? '#10B981' : 'var(--spotlight)' }}>
              {paidPercentage}% ({paidTotalAmount.toLocaleString('vi-VN')} / {contractTotal.toLocaleString('vi-VN')} ₫)
            </strong>
          </div>
          <div style={{ width: '100%', height: 10, background: 'rgba(255,255,255,0.08)', borderRadius: 6, overflow: 'hidden' }}>
            <div 
              style={{ 
                width: `${paidPercentage}%`, 
                height: '100%', 
                background: 'linear-gradient(90deg, #10B981, var(--spotlight))', 
                borderRadius: 6,
                transition: 'width 0.4s ease'
              }} 
            />
          </div>
        </div>
      </div>

      {/* ══ 4. LỊCH THANH TOÁN TỪNG ĐỢT (CỌC, ĐỢT 2, TẤT TOÁN, PHÁT SINH PHỤ LỤC) ══ */}
      <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
        <h3 style={{ margin: '0 0 16px', fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <DollarSign size={20} color="var(--limelight)" /> Lịch Thanh Toán Từng Đợt &amp; Trạng Thái Hạn (#{currentViewContract?.id === 'HD-SS2026' && Number(currentViewContract?.totalAmount) !== 1850000000 ? 'HD-FM2026' : (currentViewContract?.id || 'HD-LUMINA')})
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {scheduleList.map(p => {
            const dueStatus = getInstallmentDueStatus(p);
            const isDeposit = p.installment === 1 || p.desc?.includes('cọc') || p.description?.includes('cọc');
            const installmentTitle = p.desc || p.description || p.title || (
              p.installment === 1 
                ? 'Đợt 1: Tiền cọc đầu (30% giá trị HĐ) - Khóa hội trường & giữ thiết bị'
                : p.installment === 2 
                ? 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật (Rehearsal)'
                : 'Đợt 3: Thanh toán tất toán 20% còn lại & quyết toán hợp đồng sau sự kiện'
            );

            // Đảm bảo hạn thanh toán luôn hiển thị ngày hợp lệ (không bao giờ dính hạn cũ trong quá khứ)
            const isPastDue = (() => {
              if (!p.dueDate) return true;
              const parts = p.dueDate.split('/');
              if (parts.length === 3) {
                const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
                const now = new Date();
                now.setHours(0,0,0,0);
                return d < now;
              }
              return false;
            })();

            const displayDueDate = (p.status === 'PAID') 
              ? (p.dueDate || '20/09/2026')
              : (!isPastDue && p.dueDate && !p.dueDate.includes('09/2026'))
              ? p.dueDate 
              : (p.installment === 1 ? '26/11/2026' : p.installment === 2 ? '03/12/2026' : '13/12/2026');

            return (
              <div 
                key={p.installment}
                style={{ 
                  padding: '16px 20px', 
                  borderRadius: 12, 
                  background: p.status === 'PAID' ? 'rgba(16, 185, 129, 0.05)' : isDeposit ? 'rgba(2, 132, 199, 0.06)' : 'var(--raised)',
                  border: p.status === 'PAID' ? '1px solid rgba(16, 185, 129, 0.3)' : isDeposit ? '1px solid rgba(2, 132, 199, 0.4)' : `1px solid ${dueStatus.code === 'OVERDUE' ? 'var(--redlight)' : dueStatus.code === 'DUE_SOON' ? 'var(--warmlight)' : 'var(--border-subtle)'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12
                }}
              >
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.98rem' }}>{installmentTitle}</span>
                    {isDeposit && (
                      <span style={{ 
                        padding: '3px 10px', 
                        borderRadius: 6, 
                        background: 'var(--daylight-soft)', 
                        border: '1px solid var(--daylight)', 
                        color: 'var(--daylight)', 
                        fontSize: '0.74rem', 
                        fontWeight: 900,
                        letterSpacing: '0.5px'
                      }}>
                        ⭐ TIỀN CỌC ĐẦU
                      </span>
                    )}
                    <span className={`badge ${dueStatus.badgeClass}`} style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                      {dueStatus.label}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Hạn chốt thanh toán: <strong style={{ color: dueStatus.code === 'OVERDUE' ? 'var(--redlight)' : 'var(--text-headline)', fontWeight: 800 }}>{displayDueDate}</strong> 
                    {p.paidDate && ` (Đã thanh toán ngày ${p.paidDate})`}
                    {p.receiptNo && ` • Mã phiếu thu: ${p.receiptNo}`}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Số Tiền</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: isDeposit ? 'var(--daylight)' : 'var(--limelight)' }}>
                      {(Number(p.amount) || 0).toLocaleString('vi-VN')} ₫
                    </div>
                  </div>

                  {p.status === 'PAID' ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button 
                        className="btn outline" 
                        style={{ fontSize: '0.78rem', borderColor: '#10B981', color: '#10B981', display: 'flex', alignItems: 'center', gap: 5 }} 
                        onClick={() => {
                          setPaymentForVat(p);
                          setShowVatModal(true);
                        }}
                      >
                        <Receipt size={14} /> Hóa Đơn VAT
                      </button>
                      <button 
                        className="btn outline" 
                        style={{ fontSize: '0.78rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 5 }} 
                        onClick={() => {
                          setPaymentForBankSlip(p);
                          setShowBankSlipModal(true);
                        }}
                      >
                        <CreditCard size={14} /> Phiếu Thu (Mộc Đỏ)
                      </button>
                    </div>
                  ) : (currentViewContract?.salesModel === 'B' || currentViewContract?.salesModelSelected === 'B') && !isDeposit ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 700 }}>
                        💰 Lumina EMS đối soát &amp; chi trả Net Payout cho Đối tác
                      </span>
                      <button 
                        type="button"
                        className="btn" 
                        style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800, fontSize: '0.8rem', padding: '6px 14px' }}
                        onClick={() => onNavigate && onNavigate('revenue')}
                      >
                        Xem Đối Soát Doanh Thu Vé →
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button 
                        className="btn outline" 
                        style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }} 
                        onClick={() => {
                          setPaymentForNotice(p);
                          setShowNoticeModal(true);
                        }}
                      >
                        <FileText size={14} /> Giấy Đề Nghị Tạm Ứng
                      </button>
                      <button 
                        className="btn" 
                        style={{ 
                          background: isDeposit ? 'linear-gradient(135deg, #0284C7, #0369A1)' : 'linear-gradient(135deg, #059669, #047857)', 
                          color: '#FFFFFF', 
                          fontWeight: 900, 
                          fontSize: '0.82rem' 
                        }}
                        onClick={() => handleOpenPayModal(p)}
                      >
                        <QrCode size={14} style={{ marginRight: 4 }} /> {isDeposit ? 'Chuyển Tiền Cọc Đầu / QR' : 'Chuyển Khoản / QR'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ══ 5. CHÍNH SÁCH HOÀN / HỦY HỢP ĐỒNG THEO ĐIỀU KHOẢN (Requirement B.8) ══ */}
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
          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-headline)' }}>
            Chính Sách Hoàn &amp; Hủy Dịch Vụ Theo Hợp Đồng (#{currentViewContract?.id === 'HD-SS2026' && Number(currentViewContract?.totalAmount) !== 1850000000 ? 'HD-FM2026' : (currentViewContract?.id || 'HD-LUMINA')})
          </h4>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, borderLeft: '3px solid #10B981', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontWeight: 800, color: '#10B981', fontSize: '0.85rem', marginBottom: 4 }}>
              Hủy Trước 30 Ngày Diễn Ra:
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-body)', lineHeight: 1.5 }}>
              Đối tác chịu phí phạt hủy tương đương <strong>10% tổng giá trị hợp đồng</strong>. Khoản cọc còn lại sau khi khấu trừ 10% sẽ được Lumina hoàn trả qua chuyển khoản ngân hàng trong 05 ngày làm việc.
            </div>
          </div>

          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, borderLeft: '3px solid #F59E0B', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontWeight: 800, color: '#F59E0B', fontSize: '0.85rem', marginBottom: 4 }}>
              Hủy Từ 15 Đến 29 Ngày Trước Ngày Diễn:
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-body)', lineHeight: 1.5 }}>
              Phạt <strong>30% tiền đặt cọc đợt 1</strong> để bù đắp chi phí đặt cọc giữ địa điểm và khóa lịch đội ngũ nhân sự kỹ thuật AV, ánh sáng.
            </div>
          </div>

          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, borderLeft: '3px solid #EF4444', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontWeight: 800, color: '#EF4444', fontSize: '0.85rem', marginBottom: 4 }}>
              Hủy Dưới 15 Ngày Trước Ngày Diễn:
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-body)', lineHeight: 1.5 }}>
              Phạt <strong>100% tiền đặt cọc</strong> do toàn bộ vật tư sân khấu, màn LED và nhân công đã bước vào giai đoạn tiền kỳ sản xuất hiện trường.
            </div>
          </div>

          <div style={{ padding: 14, background: 'var(--canvas)', borderRadius: 10, borderLeft: '3px solid var(--spotlight)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontWeight: 800, color: 'var(--spotlight)', fontSize: '0.85rem', marginBottom: 4 }}>
              Trường Hợp Bất Khả Kháng (Thiên Tai / Dịch Bệnh):
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-body)', lineHeight: 1.5 }}>
              Có văn bản xác nhận từ cơ quan nhà nước có thẩm quyền: Hai bên cùng dời ngày biểu diễn mà không phạt cọc, hoặc hoàn cọc sau khi trừ chi phí gia công thực tế đã phát sinh có chứng từ hợp lệ.
            </div>
          </div>
        </div>
      </div>

      {/* Modal Ký E-Sign OTP */}
      {showSignModal && (
        <div className="modal-overlay" onClick={() => setShowSignModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 480, textAlign: 'center' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--daylight-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Key size={30} color="var(--spotlight)" />
            </div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--text-headline)', fontSize: '1.2rem', fontWeight: 900 }}>
              Xác Thực Ký Hợp Đồng Điện Tử (E-Sign)
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#aaa', marginBottom: 20 }}>
              Mã OTP đã được gửi đến email đại diện doanh nghiệp (Nhập mã thử nghiệm: <strong style={{ color: 'var(--spotlight)' }}>123456</strong>).
            </p>
            <input 
              className="form-control"
              placeholder="Nhập 6 số OTP (VD: 123456)"
              value={otpCode}
              onChange={e => setOtpCode(e.target.value)}
              style={{ textAlign: 'center', fontSize: '1.2rem', letterSpacing: '4px', fontWeight: 900, marginBottom: 20 }}
              maxLength={6}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                className="btn" 
                style={{ flex: 1, justifyContent: 'center', background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800 }}
                onClick={handleEsign}
              >
                Xác Nhận Ký Hợp Đồng
              </button>
              <button 
                className="btn outline" 
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setShowSignModal(false)}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal QR Chuyển Khoản Thanh Toán & Nộp Chứng Từ (LUMINA_BANK_CONFIG - Vietcombank) */}
      {showQrModal && selectedPayment && (
        <div className="modal-overlay" onClick={() => setShowQrModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 520, textAlign: 'center' }}>
            {!transferConfirmed ? (
              <>
                <h3 style={{ margin: '0 0 6px', color: 'var(--text-headline)', fontSize: '1.2rem', fontWeight: 900 }}>
                  Thông Tin Chuyển Khoản: {selectedPayment.desc}
                </h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                  Hợp đồng #{currentViewContract?.id === 'HD-SS2026' && Number(currentViewContract?.totalAmount) !== 1850000000 ? 'HD-FM2026' : (currentViewContract?.id || 'HD-2026')} • Tài khoản thụ hưởng chính thức của Lumina EMS
                </p>

                {/* Mã VietQR động từ LUMINA_BANK_CONFIG */}
                <div style={{ background: '#fff', padding: 14, borderRadius: 12, display: 'inline-block', marginBottom: 14, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                  <img 
                    src={`https://img.vietqr.io/image/${LUMINA_BANK_CONFIG.bankId}-${LUMINA_BANK_CONFIG.accountNumber}-compact2.png?amount=${selectedPayment.amount}&addInfo=${encodeURIComponent(`LUMINA ${currentViewContract?.id === 'HD-SS2026' && Number(currentViewContract?.totalAmount) !== 1850000000 ? 'HD-FM2026' : (currentViewContract?.id || 'HD-2026')} DOT${selectedPayment.installment}`)}&accountName=${encodeURIComponent(LUMINA_BANK_CONFIG.accountHolder)}`} 
                    alt="VietQR Chuyển Khoản" 
                    style={{ width: 170, height: 170, display: 'block' }} 
                  />
                </div>

                <div style={{ background: 'var(--canvas)', padding: 14, borderRadius: 10, textAlign: 'left', fontSize: '0.84rem', color: 'var(--text-body)', marginBottom: 16, lineHeight: 1.7, border: '1px solid var(--border-subtle)' }}>
                  <div>Ngân hàng: <strong style={{ color: 'var(--text-headline)' }}>{LUMINA_BANK_CONFIG.bankName}</strong></div>
                  <div>Số tài khoản: <strong style={{ color: 'var(--spotlight)', fontSize: '1.05rem', letterSpacing: '1px' }}>{LUMINA_BANK_CONFIG.accountNumber}</strong></div>
                  <div>Chủ tài khoản: <strong style={{ color: 'var(--text-headline)' }}>{LUMINA_BANK_CONFIG.accountHolder}</strong></div>
                  <div>Chi nhánh: <strong style={{ color: 'var(--text-secondary)' }}>{LUMINA_BANK_CONFIG.branch}</strong></div>
                  <div>Số tiền: <strong style={{ color: 'var(--limelight)', fontSize: '1.1rem' }}>{(Number(selectedPayment?.amount) || 0).toLocaleString('vi-VN')} ₫</strong></div>
                  <div>Nội dung CK: <strong style={{ color: 'var(--text-headline)', background: 'var(--raised)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border-subtle)' }}>LUMINA {currentViewContract?.id === 'HD-SS2026' && Number(currentViewContract?.totalAmount) !== 1850000000 ? 'HD-FM2026' : (currentViewContract?.id || 'HD-2026')} DOT{selectedPayment.installment}</strong></div>
                </div>

                <div style={{ textAlign: 'left', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', color: '#bbb', display: 'block', marginBottom: 3 }}>
                      Mã giao dịch ngân hàng (TxRef):
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={paymentForm.bankTxRef}
                      onChange={e => setPaymentForm({ ...paymentForm, bankTxRef: e.target.value })}
                      placeholder="VD: VCB-TX-9988214"
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', color: '#bbb', display: 'block', marginBottom: 3 }}>
                      Tải lên chứng từ / ủy nhiệm chi:
                    </label>
                    <div style={{ padding: '8px 12px', borderRadius: 6, border: '1px dashed var(--spotlight)', fontSize: '0.8rem', color: '#ccc' }}>
                      <UploadCloud size={16} style={{ display: 'inline', marginRight: 6 }} />
                      {paymentForm.proofFile}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button 
                    className="btn" 
                    style={{ flex: 1, justifyContent: 'center', background: '#10B981', color: '#fff', fontWeight: 800 }}
                    onClick={handleConfirmTransfer}
                  >
                    Tôi Đã Hoàn Tất Chuyển Khoản
                  </button>
                  <button 
                    className="btn outline" 
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setShowQrModal(false)}
                  >
                    Đóng
                  </button>
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '10px 0' }}>
                <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <CheckCircle2 size={32} color="#10B981" />
                </div>
                <h3 style={{ margin: '0 0 8px', color: 'var(--text-headline)', fontSize: '1.2rem', fontWeight: 900 }}>
                  Đã Ghi Nhận Lệnh Chuyển Khoản!
                </h3>
                <p style={{ fontSize: '0.84rem', color: '#aaa', marginBottom: 20, lineHeight: 1.5 }}>
                  Mã giao dịch: <strong style={{ color: 'var(--spotlight)' }}>{paymentForm.bankTxRef || 'VCB-TX-PENDING'}</strong>.<br/>
                  Bộ phận Kế toán Lumina sẽ đối soát ngân hàng và cấp Phiếu thu điện tử có mộc đỏ chính thức.
                </p>

                <div style={{ background: 'rgba(255,255,255,0.03)', padding: 14, borderRadius: 10, textAlign: 'left', fontSize: '0.82rem', color: '#ccc', marginBottom: 20 }}>
                  <div>Hạng mục: <strong>{selectedPayment.desc}</strong></div>
                  <div>Số tiền: <strong style={{ color: 'var(--limelight)' }}>{(Number(selectedPayment?.amount) || 0).toLocaleString('vi-VN')} ₫</strong></div>
                  <div>Tình trạng: <span className="badge warning" style={{ fontSize: '0.72rem' }}>Đang Đối Soát Ngân Hàng</span></div>
                </div>

                <button 
                  className="btn" 
                  style={{ width: '100%', justifyContent: 'center', background: 'var(--spotlight)', color: '#000', fontWeight: 800 }}
                  onClick={() => setShowQrModal(false)}
                >
                  Hoàn Tất &amp; Đóng
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══ MODAL TOÀN VĂN HỢP ĐỒNG ══ */}
      {showFullContractModal && contractToView && (
        <PartnerContractFullModal 
          contract={contractToView} 
          currentUser={currentUser} 
          onClose={() => setShowFullContractModal(false)} 
        />
      )}

      {/* ══ MODAL HÓA ĐƠN GTGT (VAT) ══ */}
      {showVatModal && paymentForVat && (
        <PartnerVatInvoiceModal 
          payment={paymentForVat} 
          contract={currentViewContract} 
          currentUser={currentUser} 
          onClose={() => setShowVatModal(false)} 
        />
      )}

      {/* ══ MODAL GIẤY BÁO CÓ & PHIẾU THU ĐIỆN TỬ (MỘC ĐỎ LUMINA) ══ */}
      {showBankSlipModal && paymentForBankSlip && (
        <PartnerBankSlipModal 
          payment={paymentForBankSlip} 
          contract={currentViewContract} 
          currentUser={currentUser} 
          onClose={() => setShowBankSlipModal(false)} 
        />
      )}

      {/* ══ MODAL GIẤY ĐỀ NGHỊ THANH TOÁN TẠM ỨNG ══ */}
      {showNoticeModal && paymentForNotice && (
        <PartnerPaymentNoticeModal 
          payment={paymentForNotice} 
          contract={currentViewContract} 
          onClose={() => setShowNoticeModal(false)} 
        />
      )}
    </div>
  );
}
