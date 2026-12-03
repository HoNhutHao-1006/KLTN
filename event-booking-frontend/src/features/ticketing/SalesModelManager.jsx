import React, { useState, useEffect } from 'react';
import {
  Shield, CheckCircle2, AlertTriangle, FileText, Lock, Unlock, DollarSign,
  RefreshCw, Send, Upload, ExternalLink, HelpCircle, CreditCard,
  ChevronRight, AlertCircle, Info, Landmark, Layers, Eye, Clock, Check, X,
  ArrowRight, ShieldCheck, FileCheck, Ban, Settings, Plus, Sparkles
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import { resolveFileUrl } from '../../api/config';

export default function SalesModelManager({ eventId, currentUser, onModelChanged }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState('model'); // 'model', 'conditions', 'operations', 'ledger', 'audit'

  // Modals
  const [showSelectModal, setShowSelectModal] = useState(false);
  const [selectedModelCandidate, setSelectedModelCandidate] = useState('A');
  const [selectReason, setSelectReason] = useState('');

  const [showLockModal, setShowLockModal] = useState(false);
  const [lockReason, setLockReason] = useState('');

  const [showChangeModal, setShowChangeModal] = useState(false);
  const [changeToModel, setChangeToModel] = useState('A');
  const [changeReason, setChangeReason] = useState('');

  const [showReviewChangeModal, setShowReviewChangeModal] = useState(false);
  const [reviewChangeApprove, setReviewChangeApprove] = useState(true);
  const [reviewChangeNote, setReviewChangeNote] = useState('');

  const [showSellerModal, setShowSellerModal] = useState(false);
  const [sellerForm, setSellerForm] = useState({
    legalEntityType: 'COMPANY',
    companyName: '',
    taxCode: '',
    address: '',
    legalRepresentative: '',
    representativeTitle: '',
    contactPerson: '',
    phone: '',
    email: '',
    businessLicenseUrl: '',
    businessLicenseFileName: ''
  });

  const [showConditionModal, setShowConditionModal] = useState(false);
  const [activeConditionKey, setActiveConditionKey] = useState(null);
  const [conditionForm, setConditionForm] = useState({
    fileUrl: '',
    fileName: '',
    note: '',
    data: {}
  });

  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalSide, setApprovalSide] = useState('MANAGER'); // 'MANAGER' or 'FINANCE'
  const [approvalApprove, setApprovalApprove] = useState(true);
  const [approvalReason, setApprovalReason] = useState('');

  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    type: 'ADVANCE',
    amount: '',
    reason: '',
    guaranteeType: 'BANK_GUARANTEE',
    guaranteeDescription: '',
    guaranteeValue: '',
    guaranteeFileUrl: '',
    guaranteeFileName: ''
  });

  const [showReconModal, setShowReconModal] = useState(false);
  const [reconForm, setReconForm] = useState({
    periodEnd: new Date().toISOString().slice(0, 10),
    notes: ''
  });

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const [showConfigModal, setShowConfigModal] = useState(false);
  const [configForm, setConfigForm] = useState({
    luminaSelfProductionEnabled: false,
    refundReserveRate: 10,
    refundReserveMinAmount: 0,
    advancePayoutEnabled: true,
    advancePayoutMaxRate: 30,
    finalPayoutDaysAfterEvent: 1,
    defaultCommissionRate: 10,
    reconciliationPeriodDays: 7
  });

  const role = currentUser?.role || 'ORGANIZER';
  const isManager = ['MANAGER', 'BUSINESS_ADMINISTRATOR', 'EXECUTIVE', 'ADMIN'].includes(role);
  const isAccountant = ['ACCOUNTANT', 'ADMIN'].includes(role);
  const isInternal = isManager || isAccountant || ['ORGANIZER', 'EVENT_COORDINATOR', 'SALES'].includes(role);

  const loadData = async () => {
    if (!eventId) return;
    setLoading(true);
    setError(null);
    try {
      const q = `
        query GetSalesModel($eventId: ID!) {
          getEventSalesModel(eventId: $eventId) {
            eventId
            eventTitle
            eventCode
            eventDate
            eventEndDate
            lifecycleStatus
            model
            modelLabel
            selectedByName
            selectedAt
            locked
            lockedAt
            lockedByName
            lockReason
            contractSignedEvidence
            pendingChange {
              toModel
              reason
              requestedByName
              requestedAt
            }
            modelCAvailable
            seller {
              userId
              displayName
              email
              phone
              companyName
              taxCode
              address
              legalEntityType
              legalEntityTypeLabel
              legalRepresentative
              representativeTitle
              businessLicenseUrl
              businessLicenseFileName
              valid
              missing
            }
            sellerMissing
            canSelectA
            canSelectB
            bConditions {
              key
              label
              hint
              status
              met
              missing
              fileUrl
              fileName
              note
              dataJson
              submittedByName
              submittedAt
              verifiedByName
              verifiedAt
              rejectReason
              auto
            }
            bConditionsMet
            bMissing
            managerApproval {
              approved
              userName
              userRole
              reason
              at
            }
            financeApproval {
              approved
              userName
              userRole
              reason
              at
            }
            expectedGross
            requiredReserve
            commissionRate
            reconciliationPeriodDays
            escrowAccount {
              bankName
              accountNumber
              accountName
            }
            moneyFlow {
              receivingAccountOwner
              ticketInvoiceIssuer
              luminaInvoice
              reconciliation
            }
            balances {
              ticketsSoldCount
              refundCount
              sales
              refunds
              netSales
              commission
              advances
              finals
              transferred
              held
              reserveBalance
              reserveDeposited
              reserveApplied
              reserveReleased
              receivableBalance
            }
            payoutLimits {
              commissionRate
              commissionTarget
              finalPayoutFrom
              finalPayoutAllowed
              availableForFinal
              advanceAllowed
              advanceCap
              advanceAvailable
              openPayoutTotal
            }
            ledger {
              id
              seq
              entryType
              amount
              quantity
              account
              sourceType
              sourceId
              description
              createdByName
              recordedAt
              hash
              prevHash
            }
            ledgerChainValid
            ledgerChainBrokenAt
            reconciliations {
              id
              periodNo
              periodStart
              periodEnd
              ticketsSoldCount
              ticketsSoldAmount
              refundCount
              refundAmount
              commissionAmount
              transferredAmount
              heldBalance
              reserveBalance
              receivableBalance
              status
              preparedByName
              approvedByName
              approvedAt
              approvalNote
              sentAt
              sentByName
              notes
            }
            payouts {
              id
              type
              amount
              reason
              guaranteeType
              guaranteeDescription
              guaranteeValue
              guaranteeFileUrl
              status
              requestedByName
              approvedByName
              approvedAt
              decisionNote
              paidByName
              paidAt
              bankReference
              createdAt
            }
            auditLogs {
              id
              entityType
              action
              actorName
              actorRole
              oldValue
              newValue
              reason
              createdAt
            }
            cancellation {
              cancelled
              reason
              at
              byName
              refundedAmount
              reserveApplied
              receivableFromCustomer
            }
            config {
              luminaSelfProductionEnabled
              refundReserveRate
              refundReserveMinAmount
              advancePayoutEnabled
              advancePayoutMaxRate
              finalPayoutDaysAfterEvent
              defaultCommissionRate
              reconciliationPeriodDays
              updatedByName
              updatedAt
            }
          }
        }
      `;
      const res = await fetchGraphQL(q, { eventId });
      setData(res.getEventSalesModel);
      if (res.getEventSalesModel?.seller) {
        setSellerForm({
          legalEntityType: res.getEventSalesModel.seller.legalEntityType || 'COMPANY',
          companyName: res.getEventSalesModel.seller.companyName || '',
          taxCode: res.getEventSalesModel.seller.taxCode || '',
          address: res.getEventSalesModel.seller.address || '',
          legalRepresentative: res.getEventSalesModel.seller.legalRepresentative || '',
          representativeTitle: res.getEventSalesModel.seller.representativeTitle || '',
          contactPerson: res.getEventSalesModel.seller.displayName || '',
          phone: res.getEventSalesModel.seller.phone || '',
          email: res.getEventSalesModel.seller.email || '',
          businessLicenseUrl: res.getEventSalesModel.seller.businessLicenseUrl || '',
          businessLicenseFileName: res.getEventSalesModel.seller.businessLicenseFileName || ''
        });
      }
      if (res.getEventSalesModel?.config) {
        setConfigForm({
          luminaSelfProductionEnabled: !!res.getEventSalesModel.config.luminaSelfProductionEnabled,
          refundReserveRate: res.getEventSalesModel.config.refundReserveRate ?? 10,
          refundReserveMinAmount: res.getEventSalesModel.config.refundReserveMinAmount ?? 0,
          advancePayoutEnabled: res.getEventSalesModel.config.advancePayoutEnabled ?? true,
          advancePayoutMaxRate: res.getEventSalesModel.config.advancePayoutMaxRate ?? 30,
          finalPayoutDaysAfterEvent: res.getEventSalesModel.config.finalPayoutDaysAfterEvent ?? 1,
          defaultCommissionRate: res.getEventSalesModel.config.defaultCommissionRate ?? 10,
          reconciliationPeriodDays: res.getEventSalesModel.config.reconciliationPeriodDays ?? 7
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [eventId]);

  const formatVND = (v) => {
    return (Number(v) || 0).toLocaleString('vi-VN') + ' ₫';
  };

  // Chọn mô hình
  const handleSelectModel = async () => {
    try {
      const m = `
        mutation M($eventId: ID!, $model: String!, $reason: String) {
          selectEventSalesModel(eventId: $eventId, model: $model, reason: $reason) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { eventId, model: selectedModelCandidate, reason: selectReason });
      setShowSelectModal(false);
      setSelectReason('');
      loadData();
      if (onModelChanged) onModelChanged();
    } catch (err) {
      alert(`Lỗi chọn mô hình: ${err.message}`);
    }
  };

  // Khóa mô hình
  const handleLockModel = async () => {
    if (!lockReason || lockReason.trim().length < 5) return alert('Vui lòng nhập lý do / số hợp đồng đã ký (tối thiểu 5 ký tự)');
    try {
      const m = `
        mutation M($eventId: ID!, $reason: String!) {
          lockEventSalesModel(eventId: $eventId, reason: $reason) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { eventId, reason: lockReason.trim() });
      setShowLockModal(false);
      setLockReason('');
      loadData();
    } catch (err) {
      alert(`Lỗi khóa mô hình: ${err.message}`);
    }
  };

  // Đổi mô hình sau khi khóa
  const handleRequestChange = async () => {
    if (!changeReason || changeReason.trim().length < 5) return alert('Vui lòng nhập lý do đổi mô hình (tối thiểu 5 ký tự)');
    try {
      const m = `
        mutation M($eventId: ID!, $toModel: String!, $reason: String!) {
          requestEventSalesModelChange(eventId: $eventId, toModel: $toModel, reason: $reason) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { eventId, toModel: changeToModel, reason: changeReason.trim() });
      setShowChangeModal(false);
      setChangeReason('');
      loadData();
    } catch (err) {
      alert(`Lỗi gửi yêu cầu đổi mô hình: ${err.message}`);
    }
  };

  // Duyệt đổi mô hình
  const handleReviewChange = async () => {
    if (!reviewChangeNote || reviewChangeNote.trim().length < 5) return alert('Vui lòng nhập ý kiến duyệt (tối thiểu 5 ký tự)');
    try {
      const m = `
        mutation M($eventId: ID!, $approve: Boolean!, $note: String!) {
          reviewEventSalesModelChange(eventId: $eventId, approve: $approve, note: $note) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { eventId, approve: reviewChangeApprove, note: reviewChangeNote.trim() });
      setShowReviewChangeModal(false);
      setReviewChangeNote('');
      loadData();
    } catch (err) {
      alert(`Lỗi phê duyệt đổi mô hình: ${err.message}`);
    }
  };

  // Cập nhật hồ sơ người bán
  const handleSaveSeller = async () => {
    if (!data?.seller?.userId) return alert('Không tìm thấy mã người bán');
    try {
      const m = `
        mutation M($userId: ID!, $input: SellerProfileInput!, $reason: String) {
          updateSellerProfile(userId: $userId, input: $input, reason: $reason) {
            userId
            valid
          }
        }
      `;
      await fetchGraphQL(m, {
        userId: data.seller.userId,
        input: sellerForm,
        reason: 'Cập nhật thông tin pháp nhân / MST người bán'
      });
      setShowSellerModal(false);
      loadData();
    } catch (err) {
      alert(`Lỗi cập nhật hồ sơ người bán: ${err.message}`);
    }
  };

  // Mở modal nộp điều kiện
  const openSubmitCondition = (cond) => {
    setActiveConditionKey(cond.key);
    let parsedData = {};
    if (cond.dataJson) {
      try { parsedData = JSON.parse(cond.dataJson) || {}; } catch(e) {}
    }
    setConditionForm({
      fileUrl: cond.fileUrl || '',
      fileName: cond.fileName || '',
      note: cond.note || '',
      data: parsedData
    });
    setShowConditionModal(true);
  };

  const handleSaveCondition = async () => {
    try {
      const m = `
        mutation M($eventId: ID!, $key: String!, $fileUrl: String, $fileName: String, $note: String, $dataJson: String) {
          submitBCondition(eventId: $eventId, key: $key, fileUrl: $fileUrl, fileName: $fileName, note: $note, dataJson: $dataJson) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, {
        eventId,
        key: activeConditionKey,
        fileUrl: conditionForm.fileUrl,
        fileName: conditionForm.fileName,
        note: conditionForm.note,
        dataJson: JSON.stringify(conditionForm.data)
      });
      setShowConditionModal(false);
      loadData();
    } catch (err) {
      alert(`Lỗi nộp điều kiện: ${err.message}`);
    }
  };

  const handleVerifyCondition = async (key, approve, reasonPrompt = false) => {
    let reason = '';
    if (reasonPrompt || !approve) {
      reason = prompt(approve ? 'Nhập ghi chú xác nhận (tùy chọn):' : 'Nhập lý do từ chối (bắt buộc):') || '';
      if (!approve && (!reason || reason.trim().length < 5)) return alert('Lý do từ chối tối thiểu 5 ký tự');
    }
    try {
      const m = `
        mutation M($eventId: ID!, $key: String!, $approve: Boolean!, $reason: String) {
          verifyBCondition(eventId: $eventId, key: $key, approve: $approve, reason: $reason) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { eventId, key, approve, reason });
      loadData();
    } catch (err) {
      alert(`Lỗi duyệt điều kiện: ${err.message}`);
    }
  };

  // Phê duyệt B (Manager & Finance)
  const handleApproveB = async () => {
    if (!approvalReason || approvalReason.trim().length < 5) return alert('Vui lòng nhập lý do duyệt (tối thiểu 5 ký tự)');
    try {
      const m = `
        mutation M($eventId: ID!, $side: String!, $approve: Boolean!, $reason: String!) {
          approveEventSalesModelB(eventId: $eventId, side: $side, approve: $approve, reason: $reason) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { eventId, side: approvalSide, approve: approvalApprove, reason: approvalReason.trim() });
      setShowApprovalModal(false);
      setApprovalReason('');
      loadData();
    } catch (err) {
      alert(`Lỗi phê duyệt: ${err.message}`);
    }
  };

  // Yêu cầu chuyển tiền / ứng trước
  const handleRequestPayout = async () => {
    if (!payoutForm.amount || Number(payoutForm.amount) <= 0) return alert('Số tiền phải lớn hơn 0');
    if (!payoutForm.reason || payoutForm.reason.trim().length < 5) return alert('Lý do tối thiểu 5 ký tự');
    if (payoutForm.type === 'ADVANCE') {
      if (!payoutForm.guaranteeDescription) return alert('Ứng trước bắt buộc nhập mô tả bảo đảm');
      if (!payoutForm.guaranteeValue && !payoutForm.guaranteeFileUrl) return alert('Cần nhập giá trị bảo đảm hoặc file đính kèm');
    }
    try {
      const m = `
        mutation M(
          $eventId: ID!, $type: String!, $amount: Float!, $reason: String!,
          $guaranteeType: String, $guaranteeDescription: String, $guaranteeValue: Float,
          $guaranteeFileUrl: String, $guaranteeFileName: String
        ) {
          requestSalesPayout(
            eventId: $eventId, type: $type, amount: $amount, reason: $reason,
            guaranteeType: $guaranteeType, guaranteeDescription: $guaranteeDescription, guaranteeValue: $guaranteeValue,
            guaranteeFileUrl: $guaranteeFileUrl, guaranteeFileName: $guaranteeFileName
          ) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, {
        eventId,
        type: payoutForm.type,
        amount: Number(payoutForm.amount),
        reason: payoutForm.reason.trim(),
        guaranteeType: payoutForm.guaranteeType,
        guaranteeDescription: payoutForm.guaranteeDescription,
        guaranteeValue: Number(payoutForm.guaranteeValue) || 0,
        guaranteeFileUrl: payoutForm.guaranteeFileUrl,
        guaranteeFileName: payoutForm.guaranteeFileName
      });
      setShowPayoutModal(false);
      loadData();
    } catch (err) {
      alert(`Lỗi tạo lệnh chuyển tiền: ${err.message}`);
    }
  };

  const handleReviewPayout = async (payoutId, approve) => {
    const note = prompt(approve ? 'Ghi chú duyệt lệnh:' : 'Lý do từ chối lệnh:') || '';
    if (!note || note.trim().length < 5) return alert('Ghi chú/lý do tối thiểu 5 ký tự');
    try {
      const m = `
        mutation M($payoutId: ID!, $approve: Boolean!, $note: String!) {
          reviewSalesPayout(payoutId: $payoutId, approve: $approve, note: $note) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { payoutId, approve, note: note.trim() });
      loadData();
    } catch (err) {
      alert(`Lỗi duyệt lệnh: ${err.message}`);
    }
  };

  const handleMarkPayoutPaid = async (payoutId) => {
    const ref = prompt('Nhập mã giao dịch ngân hàng / chứng từ chi:') || '';
    if (!ref.trim()) return alert('Bắt buộc nhập mã giao dịch ngân hàng');
    try {
      const m = `
        mutation M($payoutId: ID!, $bankReference: String!) {
          markSalesPayoutPaid(payoutId: $payoutId, bankReference: $bankReference) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { payoutId, bankReference: ref.trim() });
      loadData();
    } catch (err) {
      alert(`Lỗi xác nhận chi: ${err.message}`);
    }
  };

  // Đối soát theo kỳ
  const handleCreateReconciliation = async () => {
    try {
      const m = `
        mutation M($eventId: ID!, $periodEnd: String, $notes: String) {
          createSalesReconciliation(eventId: $eventId, periodEnd: $periodEnd, notes: $notes) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { eventId, periodEnd: reconForm.periodEnd, notes: reconForm.notes });
      setShowReconModal(false);
      loadData();
    } catch (err) {
      alert(`Lỗi tạo bảng đối soát: ${err.message}`);
    }
  };

  const handleApproveRecon = async (reconId) => {
    const note = prompt('Nhập ý kiến duyệt bảng đối soát (tối thiểu 5 ký tự):') || '';
    if (!note || note.trim().length < 5) return alert('Ý kiến duyệt tối thiểu 5 ký tự');
    try {
      const m = `
        mutation M($reconciliationId: ID!, $note: String!) {
          approveSalesReconciliation(reconciliationId: $reconciliationId, note: $note) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { reconciliationId: reconId, note: note.trim() });
      loadData();
    } catch (err) {
      alert(`Lỗi duyệt bảng đối soát: ${err.message}`);
    }
  };

  const handleSendRecon = async (reconId) => {
    if (!confirm('Gửi bảng đối soát này cho khách hàng (đối tác) xem và xác nhận?')) return;
    try {
      const m = `
        mutation M($reconciliationId: ID!) {
          sendSalesReconciliation(reconciliationId: $reconciliationId) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { reconciliationId: reconId });
      loadData();
    } catch (err) {
      alert(`Lỗi gửi bảng đối soát: ${err.message}`);
    }
  };

  // Hủy show
  const handleCancelShow = async () => {
    if (!cancelReason || cancelReason.trim().length < 10) return alert('Vui lòng nêu rõ lý do hủy show (tối thiểu 10 ký tự)');
    if (!confirm('⚠️ CẢNH BÁO: Kích hoạt quy trình Hủy Show sẽ hoàn 100% tiền vé từ khoản đang giữ, đảo hoa hồng, bù phần thiếu từ quỹ hoàn vé hoặc ghi công nợ phải thu từ khách theo hợp đồng. Bạn có chắc chắn muốn thực hiện?')) return;
    try {
      const m = `
        mutation M($eventId: ID!, $reason: String!, $keepCommission: Boolean) {
          cancelShowForSalesModel(eventId: $eventId, reason: $reason, keepCommission: $keepCommission) {
            eventId
          }
        }
      `;
      await fetchGraphQL(m, { eventId, reason: cancelReason.trim(), keepCommission: false });
      setShowCancelModal(false);
      loadData();
    } catch (err) {
      alert(`Lỗi hủy show: ${err.message}`);
    }
  };

  // Cập nhật cấu hình
  const handleSaveConfig = async () => {
    const note = prompt('Nhập lý do thay đổi cấu hình tham số bán vé:') || '';
    if (!note || note.trim().length < 5) return alert('Lý do tối thiểu 5 ký tự');
    try {
      const m = `
        mutation M($input: SalesModelConfigInput!, $reason: String!) {
          updateSalesModelConfig(input: $input, reason: $reason) {
            luminaSelfProductionEnabled
          }
        }
      `;
      await fetchGraphQL(m, { input: configForm, reason: note.trim() });
      setShowConfigModal(false);
      loadData();
    } catch (err) {
      alert(`Lỗi cập nhật cấu hình: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="panel" style={{ padding: 40, textAlign: 'center' }}>
        <RefreshCw className="animate-spin" size={28} color="var(--spotlight)" style={{ margin: '0 auto 12px' }} />
        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Đang tải thông tin Mô hình bán vé...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="panel" style={{ padding: 24, border: '1px solid #EF4444' }}>
        <div style={{ color: '#EF4444', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertTriangle size={20} /> Không thể tải dữ liệu mô hình bán vé
        </div>
        <div style={{ marginTop: 8, fontSize: '0.85rem' }}>{error}</div>
        <button className="btn outline" onClick={loadData} style={{ marginTop: 12, fontSize: '0.8rem' }}>
          Thử lại
        </button>
      </div>
    );
  }

  const modelColor = data.model === 'A' ? '#3B82F6' : data.model === 'B' ? '#10B981' : data.model === 'C' ? '#8B5CF6' : '#6B7280';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* ── HEADER STATUS BANNER ── */}
      <div className="panel" style={{ padding: '18px 22px', borderLeft: `5px solid ${modelColor}` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: data.model ? `${modelColor}22` : 'rgba(255,255,255,0.05)',
              border: `1px solid ${data.model ? modelColor : 'var(--border-color)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 900, fontSize: '1.2rem', color: modelColor
            }}>
              {data.model || '?'}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                  {data.modelLabel || 'Chưa chọn mô hình bán vé'}
                </h3>
                {data.locked ? (
                  <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 4, background: 'rgba(239,68,68,0.15)', color: '#EF4444', border: '1px solid #EF444455', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                    <Lock size={12} /> ĐÃ KHÓA SAU HỢP ĐỒNG
                  </span>
                ) : data.model ? (
                  <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 4, background: 'rgba(245,158,11,0.15)', color: '#F59E0B', border: '1px solid #F59E0B55', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                    <Unlock size={12} /> CHƯA KHÓA HỢP ĐỒNG
                  </span>
                ) : null}
                {data.cancellation?.cancelled && (
                  <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 4, background: '#EF4444', color: '#fff', fontWeight: 800 }}>
                    ĐÃ HỦY SHOW
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                {data.model === 'A' && 'Khách tự bán & giữ tiền vé; xuất hóa đơn vé cho khách mua. Lumina thu phí hệ thống & dịch vụ.'}
                {data.model === 'B' && 'Lumina bán hộ, tiền vào tài khoản thu hộ riêng. Lumina hưởng hoa hồng, đối soát định kỳ và chuyển tiền cho khách.'}
                {data.model === 'C' && 'Sự kiện do Lumina tự sản xuất & tự bán vé toàn bộ.'}
                {!data.model && 'Vui lòng chọn 1 mô hình (A hoặc B). Mô hình B yêu cầu đủ 6 điều kiện và Quản lý + Tài chính duyệt.'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Nút chọn mô hình khi chưa chọn hoặc chưa khóa */}
            {!data.locked && !data.cancellation?.cancelled && (
              <button 
                className="btn primary" 
                onClick={() => {
                  setSelectedModelCandidate(data.model || 'A');
                  setShowSelectModal(true);
                }}
                style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              >
                {data.model ? '🔄 Đổi Mô Hình' : '👉 Chọn Mô Hình Bán Vé'}
              </button>
            )}

            {/* Nút khóa mô hình thủ công (nếu hợp đồng đã ký) */}
            {data.model && !data.locked && !data.cancellation?.cancelled && (
              <button 
                className="btn" 
                onClick={() => setShowLockModal(true)}
                style={{ fontSize: '0.84rem', padding: '8px 14px', background: 'rgba(239,68,68,0.15)', color: '#EF4444', border: '1px solid #EF444455' }}
              >
                <Lock size={14} style={{ marginRight: 6 }} /> Khóa Mô Hình (Đã Ký HĐ)
              </button>
            )}

            {/* Khi đã khóa -> nút gửi yêu cầu đổi */}
            {data.locked && !data.pendingChange && !data.cancellation?.cancelled && (
              <button 
                className="btn outline" 
                onClick={() => {
                  setChangeToModel(data.model === 'A' ? 'B' : 'A');
                  setShowChangeModal(true);
                }}
                style={{ fontSize: '0.82rem', padding: '6px 12px' }}
              >
                Yêu cầu đổi mô hình
              </button>
            )}

            {/* Nút mở cài đặt cấu hình toàn cục */}
            {(isManager || isAccountant) && (
              <button 
                className="btn icon-only" 
                title="Cấu hình tham số bán vé toàn hệ thống"
                onClick={() => setShowConfigModal(true)}
                style={{ padding: 8, background: 'rgba(255,255,255,0.05)' }}
              >
                <Settings size={16} />
              </button>
            )}

            <button 
              className="btn icon-only" 
              onClick={loadData}
              title="Làm mới dữ liệu"
              style={{ padding: 8 }}
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {/* Thông báo khóa / pending change */}
        {data.locked && (
          <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              🔒 <strong>Cơ chế khóa:</strong> Khóa lúc {data.lockedAt ? new Date(data.lockedAt).toLocaleString('vi-VN') : ''} bởi {data.lockedByName || 'Hệ thống'}. Lý do: <em>"{data.lockReason || 'Hợp đồng đã ký'}"</em>
            </div>
            {data.contractSignedEvidence && (
              <span style={{ color: '#10B981', fontWeight: 600 }}>✓ {data.contractSignedEvidence}</span>
            )}
          </div>
        )}

        {data.pendingChange && (
          <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 6, background: 'rgba(245,158,11,0.12)', border: '1px solid #F59E0B', fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              ⏳ <strong>Đang có yêu cầu đổi sang Mô hình {data.pendingChange.toModel}:</strong> do {data.pendingChange.requestedByName} gửi ngày {data.pendingChange.requestedAt ? new Date(data.pendingChange.requestedAt).toLocaleDateString('vi-VN') : ''}. Lý do: <em>"{data.pendingChange.reason}"</em>
            </div>
            {isManager && (
              <button 
                className="btn primary" 
                style={{ fontSize: '0.78rem', padding: '4px 10px' }}
                onClick={() => setShowReviewChangeModal(true)}
              >
                Phê Duyệt Đổi Mô Hình
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── THÔNG TIN NGƯỜI BÁN (SELLER) & QUY ĐỊNH PHÁP NHÂN/MST ── */}
      <div className="panel" style={{ padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Landmark size={18} color="var(--spotlight)" />
            <strong style={{ fontSize: '0.95rem' }}>Hồ Sơ Người Bán Vé (Khách Hàng)</strong>
            {data.seller?.valid ? (
              <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 4, background: 'rgba(16,185,129,0.15)', color: '#10B981', fontWeight: 700 }}>
                ✓ ĐỦ ĐIỀU KIỆN PHÁP NHÂN / MST
              </span>
            ) : (
              <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 4, background: 'rgba(239,68,68,0.15)', color: '#EF4444', fontWeight: 700 }}>
                ⚠️ CHƯA ĐỦ ĐIỀU KIỆN NGƯỜI BÁN
              </span>
            )}
          </div>
          <button 
            className="btn outline" 
            style={{ fontSize: '0.78rem', padding: '4px 10px' }}
            onClick={() => setShowSellerModal(true)}
          >
            ✏️ Cập Nhật Hồ Sơ Người Bán
          </button>
        </div>

        {/* Nội dung hồ sơ */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, fontSize: '0.83rem' }}>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Tên hiển thị / Liên hệ:</span>
            <div style={{ fontWeight: 600 }}>{data.seller?.displayName || 'Chưa gắn khách'}</div>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Tên pháp nhân (in hóa đơn):</span>
            <div style={{ fontWeight: 600, color: data.seller?.companyName ? 'inherit' : '#EF4444' }}>
              {data.seller?.companyName || '⚠️ Chưa có tên đơn vị'}
            </div>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Loại hình người bán:</span>
            <div style={{ fontWeight: 600, color: data.seller?.legalEntityType === 'INDIVIDUAL' ? '#EF4444' : '#10B981' }}>
              {data.seller?.legalEntityTypeLabel || 'Chưa khai'}
            </div>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Mã số thuế (MST):</span>
            <div style={{ fontWeight: 700, letterSpacing: '0.05em', color: data.seller?.taxCode ? '#00F0FF' : '#EF4444' }}>
              {data.seller?.taxCode || '⚠️ Chưa có MST'}
            </div>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Người đại diện theo pháp luật:</span>
            <div style={{ fontWeight: 600 }}>{data.seller?.legalRepresentative || 'Chưa có'} {data.seller?.representativeTitle ? `(${data.seller.representativeTitle})` : ''}</div>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Địa chỉ in hóa đơn:</span>
            <div style={{ fontWeight: 500, color: data.seller?.address ? 'inherit' : '#EF4444' }}>{data.seller?.address || '⚠️ Chưa có địa chỉ'}</div>
          </div>
        </div>

        {/* Cảnh báo bắt buộc */}
        {(!data.seller?.valid || data.sellerMissing?.length > 0) && (
          <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 6, background: 'rgba(239,68,68,0.1)', border: '1px solid #EF444444', fontSize: '0.8rem', color: '#FCA5A5' }}>
            <strong>Quy định pháp lý hóa đơn vé:</strong> Cả hai trường hợp A và B, khách bắt buộc là pháp nhân hoặc hộ kinh doanh có mã số thuế, vì hóa đơn phải ghi tên, địa chỉ và MST của người bán. Khách là cá nhân không có MST thì không được cho làm người bán.
            <div style={{ marginTop: 4, color: '#EF4444', fontWeight: 600 }}>
              Cần bổ sung: {data.sellerMissing?.join('; ')}
            </div>
          </div>
        )}
      </div>

      {/* ── THANH CHUYỂN SUB-TABS ── */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border-color)', paddingBottom: 2 }}>
        <button
          className={`btn ${activeSubTab === 'model' ? 'primary' : 'outline'}`}
          onClick={() => setActiveSubTab('model')}
          style={{ fontSize: '0.82rem', padding: '6px 14px' }}
        >
          🔍 Luồng Dòng Tiền & Quy Tắc
        </button>

        <button
          className={`btn ${activeSubTab === 'conditions' ? 'primary' : 'outline'}`}
          onClick={() => setActiveSubTab('conditions')}
          style={{ fontSize: '0.82rem', padding: '6px 14px' }}
        >
          📋 6 Điều Kiện Bật B ({data.bConditions?.filter(c => c.met).length || 0}/6)
        </button>

        {data.model === 'B' && (
          <button
            className={`btn ${activeSubTab === 'operations' ? 'primary' : 'outline'}`}
            onClick={() => setActiveSubTab('operations')}
            style={{ fontSize: '0.82rem', padding: '6px 14px' }}
          >
            💰 Vận Hành: Đối Soát & Chuyển Tiền
          </button>
        )}

        {['B', 'C'].includes(data.model) && (
          <button
            className={`btn ${activeSubTab === 'ledger' ? 'primary' : 'outline'}`}
            onClick={() => setActiveSubTab('ledger')}
            style={{ fontSize: '0.82rem', padding: '6px 14px' }}
          >
            🛡️ Sổ Dòng Tiền Bất Biến ({data.ledger?.length || 0})
          </button>
        )}

        <button
          className={`btn ${activeSubTab === 'audit' ? 'primary' : 'outline'}`}
          onClick={() => setActiveSubTab('audit')}
          style={{ fontSize: '0.82rem', padding: '6px 14px' }}
        >
          📜 Nhật Ký Thay Đổi ({data.auditLogs?.length || 0})
        </button>
      </div>

      {/* ═══ TAB 1: LUỒNG DÒNG TIỀN & SO SÁNH A / B ═══ */}
      {activeSubTab === 'model' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          {/* Card Mô hình A */}
          <div className="panel" style={{
            padding: 20,
            border: data.model === 'A' ? '2px solid #3B82F6' : '1px solid var(--border-color)',
            background: data.model === 'A' ? 'rgba(59,130,246,0.04)' : 'transparent'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '1.2rem', fontWeight: 900, color: '#3B82F6' }}>MÔ HÌNH A</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>(Khách tự bán)</span>
              </div>
              {data.model === 'A' && (
                <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 4, background: '#3B82F6', color: '#fff', fontWeight: 700 }}>
                  ĐANG ÁP DỤNG
                </span>
              )}
            </div>

            <div style={{ fontSize: '0.85rem', lineHeight: 1.6, marginBottom: 16 }}>
              <div><strong>Tình huống:</strong> Có pháp nhân, có tài khoản và cổng thanh toán, muốn tự giữ tiền.</div>
              <div><strong>Lumina thu:</strong> Phí hệ thống và phí dịch vụ tổ chức.</div>
              <div style={{ marginTop: 8, padding: 10, borderRadius: 6, background: 'rgba(255,255,255,0.02)', fontSize: '0.8rem' }}>
                <div>• <strong>Tài khoản nhận tiền:</strong> Tài khoản của khách</div>
                <div>• <strong>Xuất hóa đơn vé:</strong> Khách (người bán)</div>
                <div>• <strong>Hóa đơn Lumina:</strong> Phí hệ thống & dịch vụ</div>
                <div>• <strong>Đối soát:</strong> Theo hợp đồng dịch vụ</div>
              </div>
            </div>

            {!data.locked && !data.cancellation?.cancelled && data.model !== 'A' && (
              <button
                className="btn outline"
                onClick={() => {
                  setSelectedModelCandidate('A');
                  setShowSelectModal(true);
                }}
                disabled={!data.canSelectA}
                style={{ width: '100%', fontSize: '0.82rem' }}
              >
                {data.canSelectA ? 'Chọn Mô Hình A' : 'Chưa đủ điều kiện người bán'}
              </button>
            )}
          </div>

          {/* Card Mô hình B */}
          <div className="panel" style={{
            padding: 20,
            border: data.model === 'B' ? '2px solid #10B981' : '1px solid var(--border-color)',
            background: data.model === 'B' ? 'rgba(16,185,129,0.04)' : 'transparent'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '1.2rem', fontWeight: 900, color: '#10B981' }}>MÔ HÌNH B</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>(Lumina bán hộ)</span>
              </div>
              {data.model === 'B' && (
                <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 4, background: '#10B981', color: '#fff', fontWeight: 700 }}>
                  ĐANG ÁP DỤNG
                </span>
              )}
            </div>

            <div style={{ fontSize: '0.85rem', lineHeight: 1.6, marginBottom: 16 }}>
              <div><strong>Tình huống:</strong> Chưa có kênh bán, muốn Lumina lo toàn bộ việc bán vé.</div>
              <div><strong>Lumina thu:</strong> Hoa hồng trên vé bán được ({data.commissionRate || 10}%).</div>
              <div style={{ marginTop: 8, padding: 10, borderRadius: 6, background: 'rgba(255,255,255,0.02)', fontSize: '0.8rem' }}>
                <div>• <strong>Tài khoản nhận tiền:</strong> Tài khoản thu hộ riêng (tách biệt tiền Lumina)</div>
                <div>• <strong>Xuất hóa đơn vé:</strong> Khách (người bán)</div>
                <div>• <strong>Hóa đơn Lumina:</strong> Hoa hồng nền tảng</div>
                <div>• <strong>Đối soát:</strong> Theo kỳ ({data.reconciliationPeriodDays || 7} ngày), duyệt và gửi bảng cho khách</div>
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                <span>Tiến độ điều kiện bật B:</span>
                <strong style={{ color: data.canSelectB ? '#10B981' : '#F59E0B' }}>
                  {data.bConditions?.filter(c => c.met).length || 0}/6 điều kiện {data.managerApproval?.approved && data.financeApproval?.approved ? '+ 2 duyệt' : ''}
                </strong>
              </div>
              <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${((data.bConditions?.filter(c => c.met).length || 0) / 6) * 100}%`,
                  background: data.canSelectB ? '#10B981' : '#F59E0B'
                }} />
              </div>
            </div>

            {!data.locked && !data.cancellation?.cancelled && data.model !== 'B' && (
              <button
                className="btn primary"
                onClick={() => {
                  setSelectedModelCandidate('B');
                  setShowSelectModal(true);
                }}
                disabled={!data.canSelectB}
                style={{ width: '100%', fontSize: '0.82rem' }}
              >
                {data.canSelectB ? 'Chọn Mô Hình B' : 'Chưa đủ điều kiện bật B (Xem tab Điều kiện)'}
              </button>
            )}
          </div>

          {/* Card Mô hình C (nếu bật cờ) */}
          {data.modelCAvailable && (
            <div className="panel" style={{
              padding: 20,
              border: data.model === 'C' ? '2px solid #8B5CF6' : '1px solid var(--border-color)',
              background: data.model === 'C' ? 'rgba(139,92,246,0.04)' : 'transparent'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '1.2rem', fontWeight: 900, color: '#8B5CF6' }}>MÔ HÌNH C</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>(Lumina tự bán)</span>
                </div>
                {data.model === 'C' && (
                  <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 4, background: '#8B5CF6', color: '#fff', fontWeight: 700 }}>
                    ĐANG ÁP DỤNG
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.85rem', lineHeight: 1.6, marginBottom: 16 }}>
                <div><strong>Tình huống:</strong> Sự kiện do Lumina tự sản xuất & tự chịu trách nhiệm doanh thu.</div>
                <div><strong>Doanh thu:</strong> Toàn bộ thuộc về Lumina.</div>
              </div>
              {!data.locked && !data.cancellation?.cancelled && data.model !== 'C' && (
                <button
                  className="btn outline"
                  onClick={() => {
                    setSelectedModelCandidate('C');
                    setShowSelectModal(true);
                  }}
                  style={{ width: '100%', fontSize: '0.82rem' }}
                >
                  Chọn Mô Hình C
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB 2: 6 ĐIỀU KIỆN ĐỂ BẬT MÔ HÌNH B ═══ */}
      {activeSubTab === 'conditions' && (
        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700 }}>
                Điều Kiện Để Bật B Cho Sự Kiện Này (Phải Đủ Hết)
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Backend kiểm tra tự động từng điều kiện (có trạng thái & file đính kèm). Thiếu điều kiện nào thì hiện rõ thiếu gì, chỉ chặn sự kiện đó, các sự kiện khác vẫn dùng bình thường.
              </p>
            </div>
            {data.bConditionsMet && (
              <span style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: 6, background: 'rgba(16,185,129,0.15)', color: '#10B981', fontWeight: 700 }}>
                ✓ ĐỦ 6 ĐIỀU KIỆN
              </span>
            )}
          </div>

          {/* Danh sách 6 điều kiện */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.bConditions?.map((cond, idx) => {
              const isVerified = cond.status === 'VERIFIED' || cond.met;
              const isSubmitted = cond.status === 'SUBMITTED';
              const isRejected = cond.status === 'REJECTED';

              return (
                <div 
                  key={cond.key}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 8,
                    background: isVerified ? 'rgba(16,185,129,0.05)' : isRejected ? 'rgba(239,68,68,0.05)' : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${isVerified ? '#10B98155' : isRejected ? '#EF444455' : 'var(--border-color)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{
                        width: 24, height: 24, borderRadius: 12,
                        background: isVerified ? '#10B981' : isRejected ? '#EF4444' : 'rgba(255,255,255,0.1)',
                        color: '#fff', fontSize: '0.75rem', fontWeight: 800,
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        {isVerified ? '✓' : idx + 1}
                      </span>
                      <strong style={{ fontSize: '0.9rem' }}>{cond.label}</strong>
                      <span style={{
                        fontSize: '0.7rem', padding: '1px 6px', borderRadius: 4,
                        background: isVerified ? 'rgba(16,185,129,0.2)' : isSubmitted ? 'rgba(245,158,11,0.2)' : isRejected ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.08)',
                        color: isVerified ? '#10B981' : isSubmitted ? '#F59E0B' : isRejected ? '#EF4444' : 'var(--text-muted)',
                        fontWeight: 700
                      }}>
                        {isVerified ? 'HỢP LỆ' : isSubmitted ? 'CHỜ DUYỆT' : isRejected ? 'BỊ TỪ CHỐI' : 'CHƯA NỘP'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4, marginLeft: 32 }}>
                      {cond.hint}
                    </div>

                    {/* Chi tiết file & audit */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6, marginLeft: 32, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {cond.fileUrl && (
                        <a 
                          href={resolveFileUrl(cond.fileUrl)} 
                          target="_blank" 
                          rel="noreferrer"
                          style={{ color: 'var(--daylight)', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}
                        >
                          <FileText size={12} /> {cond.fileName || 'Xem file đính kèm'} <ExternalLink size={10} />
                        </a>
                      )}
                      {cond.submittedByName && <span>Nộp bởi: {cond.submittedByName} ({cond.submittedAt ? new Date(cond.submittedAt).toLocaleDateString('vi-VN') : ''})</span>}
                      {cond.verifiedByName && <span>Xác nhận: {cond.verifiedByName}</span>}
                    </div>

                    {/* Lý do thiếu / từ chối */}
                    {cond.missing?.length > 0 && !isVerified && (
                      <div style={{ marginLeft: 32, marginTop: 4, fontSize: '0.78rem', color: '#EF4444' }}>
                        ⚠️ {cond.missing.join('; ')}
                      </div>
                    )}
                  </div>

                  {/* Hành động */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {!cond.auto && !data.locked && (
                      <button 
                        className="btn outline"
                        style={{ fontSize: '0.78rem', padding: '5px 12px' }}
                        onClick={() => openSubmitCondition(cond)}
                      >
                        {isVerified ? 'Cập Nhật Hồ Sơ' : 'Tải Lên / Khai Báo'}
                      </button>
                    )}

                    {/* Phê duyệt điều kiện (Manager / Accountant) */}
                    {isSubmitted && !cond.auto && (
                      <>
                        {((cond.key === 'AGENCY_CONTRACT' || cond.key === 'PERMIT_HOLDER') && isManager) ||
                         ((cond.key === 'REFUND_RESERVE' || cond.key === 'ESCROW_ACCOUNT') && isAccountant) ? (
                          <>
                            <button
                              className="btn"
                              style={{ fontSize: '0.78rem', padding: '5px 10px', background: '#10B981', color: '#fff' }}
                              onClick={() => handleVerifyCondition(cond.key, true)}
                            >
                              Xác Nhận
                            </button>
                            <button
                              className="btn"
                              style={{ fontSize: '0.78rem', padding: '5px 10px', background: 'rgba(239,68,68,0.2)', color: '#EF4444' }}
                              onClick={() => handleVerifyCondition(cond.key, false, true)}
                            >
                              Từ Chối
                            </button>
                          </>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── HAI PHÊ DUYỆT BẮT BUỘC: QUẢN LÝ & TÀI CHÍNH KÈM LÝ DO ── */}
          <div style={{ marginTop: 24, padding: 18, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: '0.92rem', fontWeight: 700 }}>
              Phê Duyệt Điều Kiện B Cho Sự Kiện (Quản Lý & Tài Chính Duyệt Kèm Lý Do)
            </h4>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {/* Cột Quản Lý */}
              <div style={{ padding: 12, borderRadius: 6, background: data.managerApproval?.approved ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong>1. Quản Lý Duyệt</strong>
                  <span style={{ fontSize: '0.72rem', color: data.managerApproval?.approved ? '#10B981' : '#F59E0B', fontWeight: 700 }}>
                    {data.managerApproval?.approved ? '✓ ĐÃ DUYỆT' : 'CHƯA DUYỆT'}
                  </span>
                </div>
                {data.managerApproval?.approved ? (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <div>Duyệt bởi: <strong>{data.managerApproval.userName}</strong> ({data.managerApproval.at ? new Date(data.managerApproval.at).toLocaleString('vi-VN') : ''})</div>
                    <div style={{ marginTop: 2 }}>Lý do: <em>"{data.managerApproval.reason}"</em></div>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Quản lý đối chiếu hợp đồng đại lý, quy mô và trách nhiệm tổ chức.
                  </div>
                )}
                {isManager && !data.locked && (
                  <button 
                    className="btn outline"
                    style={{ fontSize: '0.75rem', padding: '4px 10px', marginTop: 8 }}
                    onClick={() => {
                      setApprovalSide('MANAGER');
                      setShowApprovalModal(true);
                    }}
                  >
                    {data.managerApproval?.approved ? 'Duyệt Lại' : 'Duyệt Với Tư Cách Quản Lý'}
                  </button>
                )}
              </div>

              {/* Cột Tài Chính */}
              <div style={{ padding: 12, borderRadius: 6, background: data.financeApproval?.approved ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong>2. Tài Chính / Kế Toán Duyệt</strong>
                  <span style={{ fontSize: '0.72rem', color: data.financeApproval?.approved ? '#10B981' : '#F59E0B', fontWeight: 700 }}>
                    {data.financeApproval?.approved ? '✓ ĐÃ DUYỆT' : 'CHƯA DUYỆT'}
                  </span>
                </div>
                {data.financeApproval?.approved ? (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <div>Duyệt bởi: <strong>{data.financeApproval.userName}</strong> ({data.financeApproval.at ? new Date(data.financeApproval.at).toLocaleString('vi-VN') : ''})</div>
                    <div style={{ marginTop: 2 }}>Lý do: <em>"{data.financeApproval.reason}"</em></div>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Tài chính kiểm tra tài khoản thu hộ riêng, quỹ hoàn vé và phương pháp xuất hóa đơn.
                  </div>
                )}
                {isAccountant && !data.locked && (
                  <button 
                    className="btn outline"
                    style={{ fontSize: '0.75rem', padding: '4px 10px', marginTop: 8 }}
                    onClick={() => {
                      setApprovalSide('FINANCE');
                      setShowApprovalModal(true);
                    }}
                  >
                    {data.financeApproval?.approved ? 'Duyệt Lại' : 'Duyệt Với Tư Cách Tài Chính'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ TAB 3: VẬN HÀNH B (ĐỐI SOÁT, CHUYỂN TIỀN, HỦY SHOW) ═══ */}
      {activeSubTab === 'operations' && data.model === 'B' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Dashboard các số dư cốt lõi */}
          <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            <div className="placard">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Tổng Thu Hộ Vé Bán</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, margin: '4px 0', color: 'var(--daylight)' }}>
                {formatVND(data.balances?.sales)}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Đã bán: {data.balances?.ticketsSoldCount || 0} vé
              </div>
            </div>

            <div className="placard">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Hoa Hồng Lumina ({data.commissionRate || 10}%)</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, margin: '4px 0', color: '#10B981' }}>
                {formatVND(data.balances?.commission)}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#10B981' }}>
                Doanh thu nền tảng
              </div>
            </div>

            <div className="placard">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Đã Chuyển Cho Khách</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, margin: '4px 0', color: '#F59E0B' }}>
                {formatVND(data.balances?.transferred)}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Ứng trước: {formatVND(data.balances?.advances)}
              </div>
            </div>

            <div className="placard" style={{ border: '1px solid #00F0FF55' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Tiền Đang Giữ (Bảo Đảm Hoàn)</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, margin: '4px 0', color: data.balances?.held >= 0 ? '#00F0FF' : '#EF4444' }}>
                {formatVND(data.balances?.held)}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Nguồn hoàn vé nếu hủy show
              </div>
            </div>

            <div className="placard">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Quỹ Hoàn Vé / Bảo Đảm</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, margin: '4px 0', color: '#8B5CF6' }}>
                {formatVND(data.balances?.reserveBalance)}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Đã nạp: {formatVND(data.balances?.reserveDeposited)}
              </div>
            </div>

            {data.balances?.receivableBalance > 0 && (
              <div className="placard" style={{ border: '1px solid #EF4444' }}>
                <div style={{ fontSize: '0.75rem', color: '#EF4444' }}>Công Nợ Phải Thu Khách</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, margin: '4px 0', color: '#EF4444' }}>
                  {formatVND(data.balances?.receivableBalance)}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#EF4444' }}>
                  Phần thiếu sau hủy show
                </div>
              </div>
            )}
          </div>

          {/* Section: Quy tắc chuyển tiền & Ứng trước */}
          <div className="panel" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div>
                <strong style={{ fontSize: '0.95rem' }}>Chuyển Tiền Cho Khách & Cơ Chế Ứng Trước</strong>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Mặc định chuyển sau ngày diễn ({data.payoutLimits?.finalPayoutFrom ? new Date(data.payoutLimits.finalPayoutFrom).toLocaleDateString('vi-VN') : 'khi kết thúc sự kiện'}).
                  Cho phép ứng trước một phần có điều kiện (tối đa {data.config?.advancePayoutMaxRate}%, có bảo đảm, Quản lý duyệt).
                </p>
              </div>
              <button
                className="btn primary"
                style={{ fontSize: '0.82rem', padding: '6px 14px' }}
                onClick={() => {
                  setPayoutForm({
                    type: data.payoutLimits?.finalPayoutAllowed ? 'FINAL' : 'ADVANCE',
                    amount: '',
                    reason: '',
                    guaranteeType: 'BANK_GUARANTEE',
                    guaranteeDescription: '',
                    guaranteeValue: '',
                    guaranteeFileUrl: '',
                    guaranteeFileName: ''
                  });
                  setShowPayoutModal(true);
                }}
                disabled={data.cancellation?.cancelled}
              >
                + Lập Lệnh Chuyển Tiền / Ứng Trước
              </button>
            </div>

            {/* Thông số hạn mức ứng trước */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, padding: 12, borderRadius: 6, background: 'rgba(255,255,255,0.02)', fontSize: '0.82rem', marginBottom: 14 }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Thời điểm chuyển tiền cuối:</span>
                <div style={{ fontWeight: 600 }}>{data.payoutLimits?.finalPayoutFrom ? new Date(data.payoutLimits.finalPayoutFrom).toLocaleDateString('vi-VN') : 'Sau ngày diễn'} {data.payoutLimits?.finalPayoutAllowed ? '✓ Đủ điều kiện' : '(chưa đến hạn)'}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Hạn mức ứng trước tối đa:</span>
                <div style={{ fontWeight: 600 }}>{formatVND(data.payoutLimits?.advanceCap)} ({data.config?.advancePayoutMaxRate}%)</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Còn có thể ứng trước:</span>
                <div style={{ fontWeight: 700, color: '#10B981' }}>{formatVND(data.payoutLimits?.advanceAvailable)}</div>
              </div>
            </div>

            {/* Bảng các lệnh chuyển tiền */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 8 }}>Loại Lệnh</th>
                    <th style={{ padding: 8 }}>Số Tiền</th>
                    <th style={{ padding: 8 }}>Lý Do / Đảm Bảo</th>
                    <th style={{ padding: 8 }}>Trạng Thái</th>
                    <th style={{ padding: 8 }}>Người Đề Nghị</th>
                    <th style={{ padding: 8 }}>Người Duyệt</th>
                    <th style={{ padding: 8 }}>Hành Động</th>
                  </tr>
                </thead>
                <tbody>
                  {data.payouts?.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Chưa có lệnh chuyển tiền nào.
                      </td>
                    </tr>
                  ) : (
                    data.payouts?.map(p => (
                      <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: 8, fontWeight: 700 }}>
                          {p.type === 'ADVANCE' ? (
                            <span style={{ color: '#F59E0B' }}>Ứng Trước</span>
                          ) : (
                            <span style={{ color: '#10B981' }}>Chuyển Sau Show</span>
                          )}
                        </td>
                        <td style={{ padding: 8, fontWeight: 700 }}>{formatVND(p.amount)}</td>
                        <td style={{ padding: 8 }}>
                          <div>{p.reason}</div>
                          {p.guaranteeType && (
                            <div style={{ fontSize: '0.72rem', color: 'var(--daylight)', marginTop: 2 }}>
                              🛡️ {p.guaranteeDescription} ({formatVND(p.guaranteeValue)})
                            </div>
                          )}
                        </td>
                        <td style={{ padding: 8 }}>
                          <span style={{
                            fontSize: '0.72rem', padding: '2px 6px', borderRadius: 4,
                            background: p.status === 'PAID' ? 'rgba(16,185,129,0.2)' : p.status === 'APPROVED' ? 'rgba(2, 132, 199, 0.2)' : p.status === 'REJECTED' ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.2)',
                            color: p.status === 'PAID' ? '#10B981' : p.status === 'APPROVED' ? '#00F0FF' : p.status === 'REJECTED' ? '#EF4444' : '#F59E0B',
                            fontWeight: 700
                          }}>
                            {p.status}
                          </span>
                        </td>
                        <td style={{ padding: 8 }}>{p.requestedByName}</td>
                        <td style={{ padding: 8 }}>
                          {p.approvedByName || 'Chờ duyệt'}
                          {p.decisionNote && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>"{p.decisionNote}"</div>}
                        </td>
                        <td style={{ padding: 8 }}>
                          {p.status === 'PENDING_APPROVAL' && isManager && (
                            <div style={{ display: 'flex', gap: 4 }}>
                              <button className="btn" style={{ fontSize: '0.72rem', padding: '3px 8px', background: '#10B981', color: '#fff' }} onClick={() => handleReviewPayout(p.id, true)}>Duyệt</button>
                              <button className="btn" style={{ fontSize: '0.72rem', padding: '3px 8px', background: '#EF4444', color: '#fff' }} onClick={() => handleReviewPayout(p.id, false)}>Từ chối</button>
                            </div>
                          )}
                          {p.status === 'APPROVED' && isAccountant && (
                            <button className="btn primary" style={{ fontSize: '0.72rem', padding: '3px 8px' }} onClick={() => handleMarkPayoutPaid(p.id)}>Xác Nhận Đã Chi</button>
                          )}
                          {p.status === 'PAID' && (
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>GD: {p.bankReference}</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section: Đối soát theo kỳ */}
          <div className="panel" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div>
                <strong style={{ fontSize: '0.95rem' }}>Đối Soát Theo Kỳ (Vé Bán, Hoàn, Hoa Hồng, Đã Chuyển, Còn Giữ)</strong>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Bảng đối soát có người duyệt, sau khi duyệt đóng băng số liệu và gửi bảng đối soát cho khách.
                </p>
              </div>
              {(isAccountant || isManager) && (
                <button
                  className="btn outline"
                  style={{ fontSize: '0.82rem', padding: '6px 14px' }}
                  onClick={() => setShowReconModal(true)}
                >
                  + Lập Bảng Đối Soát Kỳ Mới
                </button>
              )}
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 8 }}>Kỳ #</th>
                    <th style={{ padding: 8 }}>Khoảng Thời Gian</th>
                    <th style={{ padding: 8 }}>Vé Bán Trong Kỳ</th>
                    <th style={{ padding: 8 }}>Hoàn Vé</th>
                    <th style={{ padding: 8 }}>Hoa Hồng Lumina</th>
                    <th style={{ padding: 8 }}>Đã Chuyển Khách</th>
                    <th style={{ padding: 8 }}>Tiền Còn Giữ</th>
                    <th style={{ padding: 8 }}>Trạng Thái</th>
                    <th style={{ padding: 8 }}>Hành Động</th>
                  </tr>
                </thead>
                <tbody>
                  {data.reconciliations?.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Chưa có bảng đối soát kỳ nào.
                      </td>
                    </tr>
                  ) : (
                    data.reconciliations?.map(r => (
                      <tr key={r.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: 8, fontWeight: 700 }}>Kỳ {r.periodNo}</td>
                        <td style={{ padding: 8 }}>{new Date(r.periodStart).toLocaleDateString('vi-VN')} → {new Date(r.periodEnd).toLocaleDateString('vi-VN')}</td>
                        <td style={{ padding: 8, fontWeight: 600, color: 'var(--daylight)' }}>{formatVND(r.ticketsSoldAmount)} ({r.ticketsSoldCount} vé)</td>
                        <td style={{ padding: 8, color: '#EF4444' }}>{formatVND(r.refundAmount)}</td>
                        <td style={{ padding: 8, color: '#10B981' }}>{formatVND(r.commissionAmount)}</td>
                        <td style={{ padding: 8 }}>{formatVND(r.transferredAmount)}</td>
                        <td style={{ padding: 8, fontWeight: 700 }}>{formatVND(r.heldBalance)}</td>
                        <td style={{ padding: 8 }}>
                          <span style={{
                            fontSize: '0.72rem', padding: '2px 6px', borderRadius: 4,
                            background: r.status === 'SENT_TO_CUSTOMER' ? 'rgba(16,185,129,0.2)' : r.status === 'APPROVED' ? 'rgba(2, 132, 199, 0.2)' : 'rgba(245,158,11,0.2)',
                            color: r.status === 'SENT_TO_CUSTOMER' ? '#10B981' : r.status === 'APPROVED' ? '#00F0FF' : '#F59E0B',
                            fontWeight: 700
                          }}>
                            {r.status === 'SENT_TO_CUSTOMER' ? 'ĐÃ GỬI KHÁCH' : r.status === 'APPROVED' ? 'ĐÃ DUYỆT' : 'DỰ THẢO'}
                          </span>
                        </td>
                        <td style={{ padding: 8 }}>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {r.status === 'DRAFT' && (isManager || isAccountant) && (
                              <button className="btn primary" style={{ fontSize: '0.72rem', padding: '3px 8px' }} onClick={() => handleApproveRecon(r.id)}>Duyệt</button>
                            )}
                            {r.status === 'APPROVED' && (isManager || isAccountant) && (
                              <button className="btn outline" style={{ fontSize: '0.72rem', padding: '3px 8px' }} onClick={() => handleSendRecon(r.id)}>Gửi Khách</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section: Hủy show an toàn */}
          <div className="panel" style={{ padding: 18, border: '1px solid #EF444444', background: 'rgba(239,68,68,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ fontSize: '0.95rem', color: '#EF4444' }}>⚠️ Quy Trình Hủy Show An Toàn (Quản Trị Rủi Ro)</strong>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Khi show bị hủy: hoàn 100% vé từ khoản đang giữ, phần thiếu do khách bù từ quỹ hoàn vé hoặc ghi công nợ phải thu từ khách theo hợp đồng.
                </p>
              </div>
              {!data.cancellation?.cancelled && isManager && (
                <button
                  className="btn"
                  style={{ background: '#EF4444', color: '#fff', fontSize: '0.8rem', padding: '6px 14px' }}
                  onClick={() => setShowCancelModal(true)}
                >
                  Kích Hoạt Hủy Show
                </button>
              )}
            </div>

            {data.cancellation?.cancelled && (
              <div style={{ marginTop: 12, padding: 12, borderRadius: 6, background: 'rgba(239,68,68,0.1)', fontSize: '0.82rem' }}>
                <div style={{ color: '#EF4444', fontWeight: 700 }}>Sự kiện đã hủy show lúc {data.cancellation.at ? new Date(data.cancellation.at).toLocaleString('vi-VN') : ''} bởi {data.cancellation.byName}</div>
                <div>Lý do: <em>"{data.cancellation.reason}"</em></div>
                <div style={{ marginTop: 6, display: 'flex', gap: 16 }}>
                  <span>Tiền hoàn vé: <strong>{formatVND(data.cancellation.refundedAmount)}</strong></span>
                  <span>Trích quỹ hoàn vé: <strong>{formatVND(data.cancellation.reserveApplied)}</strong></span>
                  <span>Công nợ ghi nhận từ khách: <strong style={{ color: '#EF4444' }}>{formatVND(data.cancellation.receivableFromCustomer)}</strong></span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ TAB 4: SỔ DÒNG TIỀN BẤT BIẾN (APPEND-ONLY & HASH CHAIN) ═══ */}
      {activeSubTab === 'ledger' && ['B', 'C'].includes(data.model) && (
        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={18} color="#10B981" /> Sổ Dòng Tiền Bán Vé Bất Biến (Chỉ Thêm Không Sửa)
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Mọi dòng tiền ghi vào sổ không sửa được. Mỗi dòng có mã băm SHA-256 nối chuỗi với dòng trước đó (Blockchain Ledger pattern).
              </p>
            </div>
            {data.ledgerChainValid ? (
              <span style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: 6, background: 'rgba(16,185,129,0.15)', color: '#10B981', fontWeight: 700 }}>
                🛡️ CHUỖI BĂM TOÀN VẸN 100%
              </span>
            ) : (
              <span style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: 6, background: 'rgba(239,68,68,0.2)', color: '#EF4444', fontWeight: 700 }}>
                ⚠️ CẢNH BÁO: CHUỖI BĂM BỊ ĐỨT TẠI DÒNG #{data.ledgerChainBrokenAt}
              </span>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: 8 }}># Seq</th>
                  <th style={{ padding: 8 }}>Thời Gian</th>
                  <th style={{ padding: 8 }}>Loại Bút Toán</th>
                  <th style={{ padding: 8 }}>Số Tiền</th>
                  <th style={{ padding: 8 }}>Tài Khoản</th>
                  <th style={{ padding: 8 }}>Nội Dung</th>
                  <th style={{ padding: 8 }}>Người Ghi</th>
                  <th style={{ padding: 8 }}>SHA-256 Hash</th>
                </tr>
              </thead>
              <tbody>
                {data.ledger?.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)' }}>
                      Chưa có bút toán dòng tiền nào trong sổ.
                    </td>
                  </tr>
                ) : (
                  data.ledger?.map(e => (
                    <tr key={e.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: 8, fontWeight: 700, color: 'var(--spotlight)' }}>#{e.seq}</td>
                      <td style={{ padding: 8 }}>{new Date(e.recordedAt).toLocaleString('vi-VN')}</td>
                      <td style={{ padding: 8 }}>
                        <span style={{
                          fontSize: '0.72rem', padding: '2px 6px', borderRadius: 4,
                          background: e.entryType.includes('SALE') ? 'rgba(2, 132, 199, 0.15)' : e.entryType.includes('REFUND') ? 'rgba(239,68,68,0.15)' : e.entryType.includes('COMMISSION') ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.08)',
                          color: e.entryType.includes('SALE') ? '#00F0FF' : e.entryType.includes('REFUND') ? '#EF4444' : e.entryType.includes('COMMISSION') ? '#10B981' : 'inherit',
                          fontWeight: 700
                        }}>
                          {e.entryType}
                        </span>
                      </td>
                      <td style={{ padding: 8, fontWeight: 700 }}>{formatVND(e.amount)}</td>
                      <td style={{ padding: 8 }}>
                        <span style={{ fontSize: '0.7rem', padding: '1px 5px', borderRadius: 3, background: 'rgba(255,255,255,0.05)' }}>
                          {e.account}
                        </span>
                      </td>
                      <td style={{ padding: 8 }}>{e.description}</td>
                      <td style={{ padding: 8 }}>{e.createdByName}</td>
                      <td style={{ padding: 8, fontFamily: 'monospace', fontSize: '0.7rem', color: 'var(--text-muted)' }} title={e.hash}>
                        {e.hash.slice(0, 12)}...
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══ TAB 5: NHẬT KÝ THAY ĐỔI (AI, LÚC NÀO, CŨ, MỚI, LÝ DO) ═══ */}
      {activeSubTab === 'audit' && (
        <div className="panel" style={{ padding: 20 }}>
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700 }}>
              Nhật Ký Thay Đổi Toàn Bộ Nghiệp Vụ Bán Vé (Audit Trail)
            </h3>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Mọi thay đổi mô hình, điều kiện, phê duyệt, lệnh chuyển tiền đều được ghi nhận bất biến (ai, lúc nào, cũ, mới, lý do).
            </p>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: 8 }}>Thời Gian</th>
                  <th style={{ padding: 8 }}>Đối Tượng</th>
                  <th style={{ padding: 8 }}>Hành Động</th>
                  <th style={{ padding: 8 }}>Người Thực Hiện</th>
                  <th style={{ padding: 8 }}>Giá Trị Cũ → Mới</th>
                  <th style={{ padding: 8 }}>Lý Do / Căn Cứ</th>
                </tr>
              </thead>
              <tbody>
                {data.auditLogs?.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)' }}>
                      Chưa có nhật ký thay đổi nào.
                    </td>
                  </tr>
                ) : (
                  data.auditLogs?.map(log => (
                    <tr key={log.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: 8 }}>{new Date(log.createdAt).toLocaleString('vi-VN')}</td>
                      <td style={{ padding: 8, fontWeight: 600 }}>{log.entityType}</td>
                      <td style={{ padding: 8 }}>
                        <span style={{ fontSize: '0.72rem', padding: '2px 6px', borderRadius: 4, background: 'rgba(255,255,255,0.06)', fontWeight: 700 }}>
                          {log.action}
                        </span>
                      </td>
                      <td style={{ padding: 8 }}>
                        <div><strong>{log.actorName}</strong></div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{log.actorRole}</div>
                      </td>
                      <td style={{ padding: 8, maxWidth: 260, wordBreak: 'break-word', fontSize: '0.72rem', fontFamily: 'monospace' }}>
                        {log.oldValue && <span style={{ color: '#EF4444' }}>{log.oldValue.slice(0, 60)} → </span>}
                        {log.newValue && <span style={{ color: '#10B981' }}>{log.newValue.slice(0, 60)}</span>}
                      </td>
                      <td style={{ padding: 8, fontStyle: 'italic' }}>"{log.reason}"</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MODALS ── */}

      {/* Modal Chọn Mô Hình */}
      {showSelectModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 520 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800 }}>Chọn Mô Hình Bán Vé Cho Sự Kiện</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              <label style={{
                padding: 12, borderRadius: 8, border: selectedModelCandidate === 'A' ? '2px solid #3B82F6' : '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', background: selectedModelCandidate === 'A' ? 'rgba(59,130,246,0.08)' : 'transparent'
              }}>
                <input type="radio" name="model" checked={selectedModelCandidate === 'A'} onChange={() => setSelectedModelCandidate('A')} />
                <div>
                  <strong style={{ color: '#3B82F6' }}>Mô Hình A: Khách Tự Bán</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Khách giữ tiền & xuất hóa đơn vé. Lumina thu phí hệ thống & dịch vụ.</div>
                </div>
              </label>

              <label style={{
                padding: 12, borderRadius: 8, border: selectedModelCandidate === 'B' ? '2px solid #10B981' : '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', gap: 10, cursor: data.canSelectB ? 'pointer' : 'not-allowed',
                background: selectedModelCandidate === 'B' ? 'rgba(16,185,129,0.08)' : 'transparent',
                opacity: data.canSelectB ? 1 : 0.6
              }}>
                <input type="radio" name="model" checked={selectedModelCandidate === 'B'} onChange={() => data.canSelectB && setSelectedModelCandidate('B')} disabled={!data.canSelectB} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ color: '#10B981' }}>Mô Hình B: Lumina Bán Hộ</strong>
                    {!data.canSelectB && <span style={{ fontSize: '0.7rem', color: '#EF4444' }}>⚠️ Chưa đủ điều kiện B</span>}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Tiền vào tài khoản thu hộ riêng, Lumina hưởng hoa hồng trên vé bán được.</div>
                </div>
              </label>

              {data.modelCAvailable && (
                <label style={{
                  padding: 12, borderRadius: 8, border: selectedModelCandidate === 'C' ? '2px solid #8B5CF6' : '1px solid var(--border-color)',
                  display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', background: selectedModelCandidate === 'C' ? 'rgba(139,92,246,0.08)' : 'transparent'
                }}>
                  <input type="radio" name="model" checked={selectedModelCandidate === 'C'} onChange={() => setSelectedModelCandidate('C')} />
                  <div>
                    <strong style={{ color: '#8B5CF6' }}>Mô Hình C: Lumina Tự Bán</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Chỉ hiện khi cờ "Lumina tự sản xuất" được bật.</div>
                  </div>
                </label>
              )}
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Lý do lựa chọn:</label>
              <input 
                type="text" 
                className="input" 
                placeholder="Ví dụ: Theo thỏa thuận ban đầu với đối tác..."
                value={selectReason}
                onChange={e => setSelectReason(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowSelectModal(false)}>Hủy</button>
              <button className="btn primary" onClick={handleSelectModel}>Xác Nhận Chọn</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Khóa Mô Hình */}
      {showLockModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800, color: '#EF4444' }}>Khóa Mô Hình Bán Vé Sau Hợp Đồng</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Sau khi khóa, mọi thay đổi mô hình bắt buộc phải gửi yêu cầu kèm lý do và được Quản lý duyệt.
            </p>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                Số hợp đồng / Lý do khóa (bắt buộc):
              </label>
              <input 
                type="text" 
                className="input" 
                placeholder="Ví dụ: Hợp đồng đại lý số HDDL-2026/01 đã ký ngày 01/11..."
                value={lockReason}
                onChange={e => setLockReason(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowLockModal(false)}>Hủy</button>
              <button className="btn primary" style={{ background: '#EF4444' }} onClick={handleLockModel}>Khóa Ngay</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Yêu Cầu Đổi Mô Hình */}
      {showChangeModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800 }}>Yêu Cầu Thay Đổi Mô Hình Đã Khóa</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Mô hình muốn chuyển sang:</label>
              <select 
                className="input" 
                value={changeToModel} 
                onChange={e => setChangeToModel(e.target.value)}
                style={{ width: '100%' }}
              >
                <option value="A">Mô hình A (Khách tự bán)</option>
                <option value="B">Mô hình B (Lumina bán hộ)</option>
                {data.modelCAvailable && <option value="C">Mô hình C (Lumina tự bán)</option>}
              </select>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Lý do chuyển đổi (bắt buộc tối thiểu 5 ký tự):</label>
              <textarea 
                className="input" 
                rows={3}
                placeholder="Ví dụ: Khách hàng thay đổi phương án tài chính, đồng ý ủy quyền cho Lumina..."
                value={changeReason}
                onChange={e => setChangeReason(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowChangeModal(false)}>Hủy</button>
              <button className="btn primary" onClick={handleRequestChange}>Gửi Yêu Cầu Lên Quản Lý</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Quản Lý Duyệt Đổi Mô Hình */}
      {showReviewChangeModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800 }}>Phê Duyệt Yêu Cầu Đổi Mô Hình Bán Vé</h3>
            <div style={{ fontSize: '0.82rem', marginBottom: 12, padding: 10, borderRadius: 6, background: 'rgba(255,255,255,0.03)' }}>
              <div>Chuyển từ: <strong>{data.model}</strong> → <strong>{data.pendingChange?.toModel}</strong></div>
              <div>Người yêu cầu: <strong>{data.pendingChange?.requestedByName}</strong></div>
              <div>Lý do: <em>"{data.pendingChange?.reason}"</em></div>
            </div>
            <div style={{ marginBottom: 12, display: 'flex', gap: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="radio" checked={reviewChangeApprove} onChange={() => setReviewChangeApprove(true)} />
                <span style={{ color: '#10B981', fontWeight: 700 }}>Đồng ý chuyển đổi</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="radio" checked={!reviewChangeApprove} onChange={() => setReviewChangeApprove(false)} />
                <span style={{ color: '#EF4444', fontWeight: 700 }}>Từ chối yêu cầu</span>
              </label>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Ý kiến phê duyệt (bắt buộc):</label>
              <input 
                type="text" 
                className="input" 
                placeholder="Nhập ý kiến chỉ đạo..."
                value={reviewChangeNote}
                onChange={e => setReviewChangeNote(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowReviewChangeModal(false)}>Hủy</button>
              <button className="btn primary" onClick={handleReviewChange}>Xác Nhận Quyết Định</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cập Nhật Hồ Sơ Người Bán */}
      {showSellerModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 560 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800 }}>Cập Nhật Hồ Sơ Người Bán Vé</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Loại hình người bán (bắt buộc):</label>
                <select 
                  className="input" 
                  value={sellerForm.legalEntityType} 
                  onChange={e => setSellerForm({ ...sellerForm, legalEntityType: e.target.value })}
                  style={{ width: '100%' }}
                >
                  <option value="COMPANY">Pháp nhân (doanh nghiệp có MST)</option>
                  <option value="HOUSEHOLD_BUSINESS">Hộ kinh doanh (có MST)</option>
                  <option value="INDIVIDUAL">Cá nhân (không được làm người bán)</option>
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Tên công ty / đơn vị in trên hóa đơn:</label>
                <input 
                  type="text" 
                  className="input" 
                  value={sellerForm.companyName}
                  onChange={e => setSellerForm({ ...sellerForm, companyName: e.target.value })}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Mã số thuế (10 hoặc 13 số):</label>
                <input 
                  type="text" 
                  className="input" 
                  value={sellerForm.taxCode}
                  onChange={e => setSellerForm({ ...sellerForm, taxCode: e.target.value })}
                  style={{ width: '100%' }}
                  placeholder="0312345678"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Người đại diện pháp luật:</label>
                <input 
                  type="text" 
                  className="input" 
                  value={sellerForm.legalRepresentative}
                  onChange={e => setSellerForm({ ...sellerForm, legalRepresentative: e.target.value })}
                  style={{ width: '100%' }}
                  placeholder="Nguyễn Văn A"
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Địa chỉ trụ sở in trên hóa đơn:</label>
                <input 
                  type="text" 
                  className="input" 
                  value={sellerForm.address}
                  onChange={e => setSellerForm({ ...sellerForm, address: e.target.value })}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowSellerModal(false)}>Hủy</button>
              <button className="btn primary" onClick={handleSaveSeller}>Lưu Hồ Sơ</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nộp / Khai Báo Điều Kiện B */}
      {showConditionModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 520 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800 }}>
              Khai Báo Điều Kiện: {data.bConditions?.find(c => c.key === activeConditionKey)?.label}
            </h3>

            {/* Form riêng cho từng loại điều kiện */}
            {activeConditionKey === 'AGENCY_CONTRACT' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Mức hoa hồng Lumina (%):</label>
                    <input 
                      type="number" 
                      className="input" 
                      value={conditionForm.data.commissionRate ?? 10}
                      onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, commissionRate: Number(e.target.value) } })}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Kỳ đối soát (ngày):</label>
                    <input 
                      type="number" 
                      className="input" 
                      value={conditionForm.data.reconciliationPeriodDays ?? 7}
                      onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, reconciliationPeriodDays: Number(e.target.value) } })}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Trách nhiệm hoàn vé khi hủy show:</label>
                  <select 
                    className="input" 
                    value={conditionForm.data.refundLiability || 'CUSTOMER'}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, refundLiability: e.target.value } })}
                    style={{ width: '100%' }}
                  >
                    <option value="CUSTOMER">Khách chịu hoàn vé (Lumina hỗ trợ kỹ thuật)</option>
                    <option value="SHARED">Theo thỏa thuận phụ lục hợp đồng</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Ngày ký hợp đồng đại lý:</label>
                  <input 
                    type="date" 
                    className="input" 
                    value={conditionForm.data.signedDate || ''}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, signedDate: e.target.value } })}
                    style={{ width: '100%' }}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={!!conditionForm.data.ticketOwnershipConfirmed}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, ticketOwnershipConfirmed: e.target.checked } })}
                  />
                  <span>Xác nhận hợp đồng ghi rõ <strong>vé thuộc quyền sở hữu của khách</strong></span>
                </label>
              </div>
            )}

            {activeConditionKey === 'REFUND_RESERVE' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--spotlight)' }}>
                  Yêu cầu tối thiểu theo cấu hình: <strong>{formatVND(data.requiredReserve)}</strong> ({data.config?.refundReserveRate}% x DT dự kiến)
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Số tiền nạp quỹ / bảo lãnh (₫):</label>
                  <input 
                    type="number" 
                    className="input" 
                    value={conditionForm.data.amount || ''}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, amount: Number(e.target.value) } })}
                    style={{ width: '100%' }}
                    placeholder="100000000"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Hình thức bảo đảm:</label>
                  <select 
                    className="input" 
                    value={conditionForm.data.form || 'CASH_DEPOSIT'}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, form: e.target.value } })}
                    style={{ width: '100%' }}
                  >
                    <option value="CASH_DEPOSIT">Nạp tiền vào tài khoản phong tỏa</option>
                    <option value="BANK_GUARANTEE">Thư bảo lãnh ngân hàng tương đương</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Mã tham chiếu / Số chứng từ:</label>
                  <input 
                    type="text" 
                    className="input" 
                    value={conditionForm.data.reference || ''}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, reference: e.target.value } })}
                    style={{ width: '100%' }}
                    placeholder="Số UNC hoặc số thư bảo lãnh..."
                  />
                </div>
              </div>
            )}

            {activeConditionKey === 'ESCROW_ACCOUNT' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Ngân hàng thu hộ riêng:</label>
                  <input 
                    type="text" 
                    className="input" 
                    value={conditionForm.data.bankName || ''}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, bankName: e.target.value } })}
                    style={{ width: '100%' }}
                    placeholder="MBBank / Vietcombank..."
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Số tài khoản thu hộ riêng:</label>
                  <input 
                    type="text" 
                    className="input" 
                    value={conditionForm.data.accountNumber || ''}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, accountNumber: e.target.value } })}
                    style={{ width: '100%' }}
                    placeholder="999888777666"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Tên chủ tài khoản:</label>
                  <input 
                    type="text" 
                    className="input" 
                    value={conditionForm.data.accountName || ''}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, accountName: e.target.value } })}
                    style={{ width: '100%' }}
                    placeholder="LUMINA EMS - THU HO VE KOSMIK"
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={!!conditionForm.data.segregated}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, segregated: e.target.checked } })}
                  />
                  <span>Xác nhận tài khoản thu hộ này <strong>tách biệt hoàn toàn với tài khoản tiền hoạt động của Lumina</strong></span>
                </label>
              </div>
            )}

            {activeConditionKey === 'PERMIT_HOLDER' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Đơn vị đứng tên xin giấy phép biểu diễn:</label>
                  <select 
                    className="input" 
                    value={conditionForm.data.holder || 'CUSTOMER'}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, holder: e.target.value } })}
                    style={{ width: '100%' }}
                  >
                    <option value="CUSTOMER">Khách hàng đứng tên</option>
                    <option value="LUMINA">Lumina đại diện đứng tên xin phép</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Cơ quan cấp phép:</label>
                  <input 
                    type="text" 
                    className="input" 
                    value={conditionForm.data.authority || ''}
                    onChange={e => setConditionForm({ ...conditionForm, data: { ...conditionForm.data, authority: e.target.value } })}
                    style={{ width: '100%' }}
                    placeholder="Sở Văn hóa & Thể thao TP.HCM..."
                  />
                </div>
              </div>
            )}

            {/* Tải file đính kèm */}
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>
                Đường dẫn file chứng từ / hợp đồng / thư bảo lãnh:
              </label>
              <input 
                type="text" 
                className="input" 
                placeholder="/uploads/contracts/file_name.pdf"
                value={conditionForm.fileUrl}
                onChange={e => setConditionForm({ ...conditionForm, fileUrl: e.target.value, fileName: e.target.value.split('/').pop() })}
                style={{ width: '100%' }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Ghi chú giải trình:</label>
              <input 
                type="text" 
                className="input" 
                value={conditionForm.note}
                onChange={e => setConditionForm({ ...conditionForm, note: e.target.value })}
                style={{ width: '100%' }}
                placeholder="Ghi chú thêm..."
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowConditionModal(false)}>Hủy</button>
              <button className="btn primary" onClick={handleSaveCondition}>Nộp Hồ Sơ</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Phê Duyệt B (Manager & Finance) */}
      {showApprovalModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800 }}>
              {approvalSide === 'MANAGER' ? 'Quản Lý Duyệt Mô Hình B' : 'Tài Chính Duyệt Mô Hình B'}
            </h3>
            <div style={{ marginBottom: 12, display: 'flex', gap: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="radio" checked={approvalApprove} onChange={() => setApprovalApprove(true)} />
                <span style={{ color: '#10B981', fontWeight: 700 }}>Đồng ý phê duyệt</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="radio" checked={!approvalApprove} onChange={() => setApprovalApprove(false)} />
                <span style={{ color: '#EF4444', fontWeight: 700 }}>Hủy / Từ chối duyệt</span>
              </label>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                Lý do phê duyệt (bắt buộc tối thiểu 5 ký tự):
              </label>
              <input 
                type="text" 
                className="input" 
                placeholder="Ví dụ: Đã đối soát hồ sơ pháp lý và quỹ hoàn vé đủ điều kiện..."
                value={approvalReason}
                onChange={e => setApprovalReason(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowApprovalModal(false)}>Hủy</button>
              <button className="btn primary" onClick={handleApproveB}>Xác Nhận Duyệt</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Lập Lệnh Chuyển Tiền / Ứng Trước */}
      {showPayoutModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 520 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800 }}>Lập Lệnh Chuyển Tiền Cho Khách</h3>

            <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
              <label style={{
                flex: 1, padding: 10, borderRadius: 6, border: payoutForm.type === 'ADVANCE' ? '2px solid #F59E0B' : '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer'
              }}>
                <input type="radio" name="payoutType" checked={payoutForm.type === 'ADVANCE'} onChange={() => setPayoutForm({ ...payoutForm, type: 'ADVANCE' })} />
                <div>
                  <strong style={{ color: '#F59E0B' }}>Ứng Trước Một Phần</strong>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Trước ngày diễn (có đảm bảo)</div>
                </div>
              </label>

              <label style={{
                flex: 1, padding: 10, borderRadius: 6, border: payoutForm.type === 'FINAL' ? '2px solid #10B981' : '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer',
                opacity: data.payoutLimits?.finalPayoutAllowed ? 1 : 0.6
              }}>
                <input type="radio" name="payoutType" checked={payoutForm.type === 'FINAL'} onChange={() => setPayoutForm({ ...payoutForm, type: 'FINAL' })} disabled={!data.payoutLimits?.finalPayoutAllowed} />
                <div>
                  <strong style={{ color: '#10B981' }}>Chuyển Sau Ngày Diễn</strong>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Tất toán theo kỳ</div>
                </div>
              </label>
            </div>

            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Số tiền đề nghị chuyển (₫):</label>
              <input 
                type="number" 
                className="input" 
                value={payoutForm.amount}
                onChange={e => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                style={{ width: '100%' }}
                placeholder="Ví dụ: 50000000"
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--spotlight)', marginTop: 2 }}>
                {payoutForm.type === 'ADVANCE' ? `Hạn mức ứng trước còn lại: ${formatVND(data.payoutLimits?.advanceAvailable)}` : `Số dư có thể chuyển: ${formatVND(data.payoutLimits?.availableForFinal)}`}
              </div>
            </div>

            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Lý do chuyển tiền (bắt buộc):</label>
              <input 
                type="text" 
                className="input" 
                value={payoutForm.reason}
                onChange={e => setPayoutForm({ ...payoutForm, reason: e.target.value })}
                style={{ width: '100%' }}
                placeholder="Ví dụ: Khách cần trả cọc nghệ sĩ & nhà cung cấp..."
              />
            </div>

            {payoutForm.type === 'ADVANCE' && (
              <div style={{ padding: 10, borderRadius: 6, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', marginBottom: 14 }}>
                <strong style={{ fontSize: '0.82rem', color: 'var(--daylight)' }}>🛡️ Biện Pháp Bảo Đảm Rủi Ro Cho Khoản Ứng:</strong>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)' }}>Loại bảo đảm:</label>
                    <select 
                      className="input" 
                      value={payoutForm.guaranteeType} 
                      onChange={e => setPayoutForm({ ...payoutForm, guaranteeType: e.target.value })}
                      style={{ width: '100%', fontSize: '0.8rem' }}
                    >
                      <option value="BANK_GUARANTEE">Bảo lãnh thanh toán ngân hàng</option>
                      <option value="DEPOSIT">Ký quỹ / Tiền đặt cọc</option>
                      <option value="CORPORATE_GUARANTEE">Cam kết bảo lãnh doanh nghiệp</option>
                      <option value="OTHER">Biện pháp khác</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)' }}>Giá trị bảo đảm (₫):</label>
                    <input 
                      type="number" 
                      className="input" 
                      value={payoutForm.guaranteeValue} 
                      onChange={e => setPayoutForm({ ...payoutForm, guaranteeValue: e.target.value })}
                      style={{ width: '100%', fontSize: '0.8rem' }}
                      placeholder="100000000"
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)' }}>Mô tả chi tiết bảo đảm:</label>
                    <input 
                      type="text" 
                      className="input" 
                      value={payoutForm.guaranteeDescription} 
                      onChange={e => setPayoutForm({ ...payoutForm, guaranteeDescription: e.target.value })}
                      style={{ width: '100%', fontSize: '0.8rem' }}
                      placeholder="Số thư bảo lãnh, ngân hàng phát hành..."
                    />
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowPayoutModal(false)}>Hủy</button>
              <button className="btn primary" onClick={handleRequestPayout}>Tạo Lệnh Chờ Duyệt</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Lập Bảng Đối Soát Kỳ */}
      {showReconModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 460 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800 }}>Lập Bảng Đối Soát Kỳ Mới</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Ngày kết thúc kỳ đối soát:</label>
              <input 
                type="date" 
                className="input" 
                value={reconForm.periodEnd}
                onChange={e => setReconForm({ ...reconForm, periodEnd: e.target.value })}
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Ghi chú đối soát:</label>
              <input 
                type="text" 
                className="input" 
                value={reconForm.notes}
                onChange={e => setReconForm({ ...reconForm, notes: e.target.value })}
                style={{ width: '100%' }}
                placeholder="Ví dụ: Đối soát tuần 1 sau mở bán Early Bird..."
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowReconModal(false)}>Hủy</button>
              <button className="btn primary" onClick={handleCreateReconciliation}>Tạo Dự Thảo Đối Soát</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Hủy Show */}
      {showCancelModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800, color: '#EF4444' }}>Xác Nhận Hủy Show Sự Kiện</h3>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.5 }}>
              Quy trình sẽ tự động:
              <br />1. Chuyển trạng thái sự kiện sang <strong>CANCELLED</strong>.
              <br />2. Hoàn 100% tất cả các đơn vé đã thanh toán từ khoản đang giữ.
              <br />3. Đảo hoa hồng Lumina (không thu hoa hồng show bị hủy).
              <br />4. Nếu khoản đang giữ bị thiếu (do đã ứng trước cho khách), phần thiếu sẽ tự động trích bù từ <strong>Quỹ hoàn vé</strong>; nếu quỹ vẫn thiếu sẽ ghi <strong>Công nợ phải thu từ khách</strong>.
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Lý do hủy show (bắt buộc tối thiểu 10 ký tự):</label>
              <textarea 
                className="input" 
                rows={3}
                placeholder="Ví dụ: Sự cố bất khả kháng thời tiết / Nghệ sĩ chính nhập viện..."
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowCancelModal(false)}>Hủy</button>
              <button className="btn primary" style={{ background: '#EF4444' }} onClick={handleCancelShow}>Thực Hiện Hủy Show</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cấu Hình Toàn Cục */}
      {showConfigModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 540 }}>
            <h3 style={{ margin: '0 0 12px', fontWeight: 800 }}>Tham Số Cấu Hình Mô Hình Bán Vé</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div style={{ gridColumn: '1 / -1', padding: 10, borderRadius: 6, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
                  <input 
                    type="checkbox" 
                    checked={configForm.luminaSelfProductionEnabled}
                    onChange={e => setConfigForm({ ...configForm, luminaSelfProductionEnabled: e.target.checked })}
                  />
                  <span>Bật cờ "Lumina Tự Sản Xuất" (Hiển thị Mô hình C)</span>
                </label>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Tỷ lệ quỹ hoàn vé (% DT dự kiến):</label>
                <input 
                  type="number" 
                  className="input" 
                  value={configForm.refundReserveRate}
                  onChange={e => setConfigForm({ ...configForm, refundReserveRate: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Tỷ lệ ứng trước tối đa (% net sales):</label>
                <input 
                  type="number" 
                  className="input" 
                  value={configForm.advancePayoutMaxRate}
                  onChange={e => setConfigForm({ ...configForm, advancePayoutMaxRate: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Hoa hồng nền tảng mặc định (%):</label>
                <input 
                  type="number" 
                  className="input" 
                  value={configForm.defaultCommissionRate}
                  onChange={e => setConfigForm({ ...configForm, defaultCommissionRate: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Kỳ đối soát mặc định (ngày):</label>
                <input 
                  type="number" 
                  className="input" 
                  value={configForm.reconciliationPeriodDays}
                  onChange={e => setConfigForm({ ...configForm, reconciliationPeriodDays: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn outline" onClick={() => setShowConfigModal(false)}>Hủy</button>
              <button className="btn primary" onClick={handleSaveConfig}>Lưu Cấu Hình</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

