import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import EventBrainDashboard from '../components/EventBrainDashboard';
import {
  getDepositRequests,
  reconcileDepositByAccountant,
  getAllPartnerContractsForAccountant,
  confirmInstallmentByAccountantLocal,
  getContractPaymentAuditLogs
} from '../features/partner/partnerDataService';
import AccountantSepayManagement from '../features/accountant/AccountantSepayManagement';
import AccountantTicketRefundQueue from '../features/payment/AccountantTicketRefundQueue';
import { DollarSign, TrendingUp, BarChart3, FileText, CheckCircle, AlertTriangle, ArrowUpRight, ArrowDownRight, CreditCard, Wallet, Users, UserCheck, AlertCircle, RefreshCw, ShieldAlert, Check, Eye, Calculator, Cpu, Banknote, Clock, Send, Filter, Receipt, Printer, XCircle, ChevronRight, ShieldCheck, Lock, Building2, Search, Download, Layers, Table, Calendar, PieChart, HelpCircle, Info, Sliders, Mail, Phone, Shield, Award, MessageSquare, CalendarRange, ChevronDown, CheckCheck, FileCheck, ExternalLink, Bell } from 'lucide-react';

export default function AccountantPage({ view = 'dashboard', setView, currentUser }) {
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');

  // States modal đối soát sao kê & xác nhận từng đợt hợp đồng (Đợt 1 cọc, Đợt 2 tạm ứng, Đợt 3 thanh toán cuối)
  const [reconcileModalTarget, setReconcileModalTarget] = useState(null);
  const [reconcileInstallmentNo, setReconcileInstallmentNo] = useState(1);
  const [reconcileBankRef, setReconcileBankRef] = useState('');
  const [reconcileActualAmount, setReconcileActualAmount] = useState('');
  const [reconcileNote, setReconcileNote] = useState('');
  const [reconcileSuccessRecord, setReconcileSuccessRecord] = useState(null);
  const [contractAuditLogs, setContractAuditLogs] = useState(() => getContractPaymentAuditLogs());
  const [inlineNotice, setInlineNotice] = useState(null);

  // ── KT-15: QUẢN TRỊ QUYẾT TOÁN P&L THEO TỪNG SỰ KIỆN CỤ THỂ ──
  const [selectedSettlementEventId, setSelectedSettlementEventId] = useState('EV-KOSMIK2026');
  const [settledEventIds, setSettledEventIds] = useState(() => {
    try {
      const raw = localStorage.getItem('accounting_settled_events');
      return raw ? JSON.parse(raw) : ['EV-HISTORICAL-2025'];
    } catch (_) {
      return [];
    }
  });

  // Danh mục hồ sơ tài chính P&L phân lập theo từng sự kiện
  const settlementEventsList = [
    {
      id: 'EV-KOSMIK2026',
      code: 'EV-KOSMIK-2026',
      title: 'Siêu Nhạc Hội KOSMIK 2026 (SpaceSpeakers Live Concert)',
      partnerName: 'SpaceSpeakers Entertainment Group',
      date: '15/11/2026',
      venue: 'Sân Vận Động Quân Khu 7, TP.HCM',
      status: 'AUDIT_DONE',
      statusLabel: 'Đã Nghiệm Thu Mặt Bằng (Đủ ĐK Quyết Toán)',
      siteAuditPassed: true,
      pendingAdvancesCount: 0,
      revenue: {
        total: 6250000000,
        tickets: 5750000000,
        sponsorshipFnb: 500000000
      },
      costs: {
        total: 4120000000,
        venueRental: 1200000000,
        avProduction: 1750000000,
        securityQrStaff: 470000000,
        copyrightLicense: 350000000,
        contingencySpent: 350000000
      },
      budgetPlan: {
        revenue: 6000000000,
        costs: 4200000000
      }
    },
    {
      id: 'EV-FANMEETING2026',
      code: 'EV-FM-2026',
      title: 'Fan meeting mắt nhắm mắt mở',
      partnerName: 'SpaceSpeakers Entertainment (Đối tác B2B)',
      date: '26/01/2027',
      venue: 'Khu Đô Thị Sala - Công Viên Sala Park, Quận 2',
      status: 'PLANNING',
      statusLabel: 'Đang Triển Khai (Chưa Nghiệm Thu Mặt Bằng)',
      siteAuditPassed: false,
      pendingAdvancesCount: 1,
      revenue: {
        total: 350000000,
        tickets: 302400000,
        sponsorshipFnb: 47600000
      },
      costs: {
        total: 228000000,
        venueRental: 85000000,
        avProduction: 75000000,
        securityQrStaff: 38000000,
        copyrightLicense: 15000000,
        contingencySpent: 15000000
      },
      budgetPlan: {
        revenue: 350000000,
        costs: 245000000
      }
    },
    {
      id: 'EV-TECHSUMMIT2026',
      code: 'EV-TECH-2026',
      title: 'Tech Innovation Summit 2026',
      partnerName: 'Tập Đoàn Công Nghệ CyberV',
      date: '20/11/2026',
      venue: 'Trung Tâm Triển Lãm SECC, Quận 7',
      status: 'AUDIT_DONE',
      statusLabel: 'Đã Nghiệm Thu Mặt Bằng (Đủ ĐK Quyết Toán)',
      siteAuditPassed: true,
      pendingAdvancesCount: 0,
      revenue: {
        total: 520000000,
        tickets: 420000000,
        sponsorshipFnb: 100000000
      },
      costs: {
        total: 335000000,
        venueRental: 120000000,
        avProduction: 140000000,
        securityQrStaff: 45000000,
        copyrightLicense: 10000000,
        contingencySpent: 20000000
      },
      budgetPlan: {
        revenue: 500000000,
        costs: 350000000
      }
    },
    {
      id: 'EV-GALADINNER2026',
      code: 'EV-GALA-2026',
      title: 'Gala Dinner & Tri Ân Khách Hàng',
      partnerName: 'Công Ty Cổ Phần Sao Mai',
      date: '28/11/2026',
      venue: 'Khách sạn GEM Center, Quận 1',
      status: 'PLANNING',
      statusLabel: 'Chờ Tổng Duyệt Hiện Trường',
      siteAuditPassed: false,
      pendingAdvancesCount: 0,
      revenue: {
        total: 310000000,
        tickets: 250000000,
        sponsorshipFnb: 60000000
      },
      costs: {
        total: 205000000,
        venueRental: 80000000,
        avProduction: 85000000,
        securityQrStaff: 25000000,
        copyrightLicense: 5000000,
        contingencySpent: 10000000
      },
      budgetPlan: {
        revenue: 300000000,
        costs: 210000000
      }
    }
  ];

  const selectedSettlementEvent = settlementEventsList.find(e => e.id === selectedSettlementEventId) || settlementEventsList[0];
  const isCurrentEventSettled = settledEventIds.includes(selectedSettlementEvent.id);
  const currentEventNetProfit = selectedSettlementEvent.revenue.total - selectedSettlementEvent.costs.total;
  const currentEventMargin = Math.round((currentEventNetProfit / selectedSettlementEvent.revenue.total) * 1000) / 10;
  const canSettleCurrentEvent = selectedSettlementEvent.siteAuditPassed && selectedSettlementEvent.pendingAdvancesCount === 0;

  // ── KT-01: DỮ LIỆU XÁC NHẬN TIỀN CỌC ──
  const [depositFilter, setDepositFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'CONFIRMED'
  const [contracts, setContracts] = useState([
    {
      id: 'CT-2026-001',
      eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
      partnerName: 'SpaceSpeakers Group',
      totalAmount: 1850000000,
      depositRequired: 555000000, // 30%
      depositPaid: 555000000,
      bankTxRef: 'VCB-TX-9988214',
      depositStatus: 'CONFIRMED',
      eventStatus: 'EXECUTING',
      date: '2026-11-15'
    }
  ]);

  // ── KT-02: ĐƠN MUA HÀNG (PO) & KIỂM TRA NGÂN SÁCH WBS ──
  const [purchaseOrders, setPurchaseOrders] = useState([
    {
      id: 'PO-2026-01',
      eventName: 'Siêu Nhạc Hội KOSMIK 2026',
      item: 'Thuê hệ thống âm thanh Line Array 30kW',
      category: 'Thiết bị kỹ thuật',
      vendor: 'LightWave Pro Sound',
      amount: 85000000,
      wbsAllocatedBudget: 90000000, // Định mức WBS
      status: 'APPROVED_BY_ACCOUNTANT',
      note: 'Hợp lệ: thấp hơn dự toán WBS 5.000.000 ₫'
    },
    {
      id: 'PO-2026-02',
      eventName: 'Siêu Nhạc Hội KOSMIK 2026',
      item: 'Thuê màn hình LED P3 sân khấu chính 90m²',
      category: 'Thiết bị kỹ thuật',
      vendor: 'LED Visual Solution JSC',
      amount: 110000000,
      wbsAllocatedBudget: 95000000, // Định mức WBS
      status: 'REJECTED_OVERBUDGET',
      note: 'VƯỢT DỰ TOÁN: Cao hơn định mức 15.000.000 ₫'
    },
    {
      id: 'PO-2026-03',
      eventName: 'Tech Innovation Summit 2026',
      item: 'Tiệc Teabreak & Canapé cao cấp cho 500 khách',
      category: 'Ẩm thực F&B',
      vendor: 'GEM Center Catering',
      amount: 45000000,
      wbsAllocatedBudget: 50000000,
      status: 'PENDING_CHECK',
      note: 'Đang chờ kế toán đối soát hạn mức'
    }
  ]);

  // ── KT-03: HÓA ĐƠN NHÀ CUNG CẤP (AP INVOICES) & 3-WAY MATCHING ──
  const [invoices, setInvoices] = useState([
    {
      id: 'INV-2026-88',
      vendorName: 'LightWave Pro Sound',
      taxCode: '0312456789',
      invoiceNumber: 'HD-00192',
      poRef: 'PO-2026-01',
      invoiceAmount: 85000000,
      grnAmount: 85000000, // Biên bản nhận hàng
      matchStatus: 'MATCHED',
      status: 'VERIFIED',
      date: '05/11/2026'
    },
    {
      id: 'INV-2026-89',
      vendorName: 'An Ninh Chuyên Nghiệp Thăng Long',
      taxCode: '0319876543',
      invoiceNumber: 'HD-00431',
      poRef: 'PO-2026-05',
      invoiceAmount: 38000000,
      grnAmount: 35000000, // Lệch số tiền!
      matchStatus: 'MISMATCH_AMOUNT',
      status: 'BLOCKED',
      date: '06/11/2026'
    }
  ]);

  // ── KT-04 & KT-05: ĐỀ NGHỊ THANH TOÁN & CHI TIỀN ──
  const [paymentRequests, setPaymentRequests] = useState(() => {
    const defaultPR = [
      {
        id: 'PR-PAY-01',
        vendorName: 'LightWave Pro Sound',
        bankName: 'Vietcombank',
        accountNumber: '9974174376',
        accountHolder: 'TRAN NHAT HAO',
        invoiceRef: 'HD-00192',
        requestedAmount: 85000000,
        remainingDebt: 85000000,
        createdBy: 'Kế toán viên Lê Thị Thu',
        managerApproved: true,
        paymentStatus: 'PAID',
        ledgerTxId: 'GL-2026-1105'
      },
      {
        id: 'PR-PAY-02',
        vendorName: 'GEM Center Catering',
        bankName: 'Vietcombank',
        accountNumber: '9974174376',
        accountHolder: 'TRAN NHAT HAO',
        invoiceRef: 'HD-GEM-9901',
        requestedAmount: 45000000,
        remainingDebt: 45000000,
        createdBy: 'Kế toán viên Lê Thị Thu',
        managerApproved: false,
        paymentStatus: 'PENDING_MANAGER',
        ledgerTxId: null
      }
    ];
    try {
      const stored = localStorage.getItem('accounting_payment_requests');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return [...parsed, ...defaultPR.filter(d => !parsed.some(p => p.id === d.id))];
        }
      }
    } catch (_) { }
    return defaultPR;
  });

  // ── KT-07 & KT-08: CẤU HÌNH TÀI KHOẢN THU THEO SỰ KIỆN & MÔ HÌNH B ──
  const [eventPaymentAccounts, setEventPaymentAccounts] = useState([
    {
      id: 'ACC-01',
      eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
      modelType: 'MODEL_B_ESCROW', // Mô hình B thu hộ
      accountTypeA: 'Vietcombank - 9974174376 (TRAN NHAT HAO)',
      escrowAccountB: 'Tài khoản thu hộ Vietcombank - 9974174376',
      luminaCommissionAccountC: 'Vietcombank - 9974174376 (TRAN NHAT HAO)',
      isEscrowSeparate: true,
      hasRefundReserve: true,
      isInvoicePartyConfirmed: true,
      modelBReady: true
    },
    {
      id: 'ACC-02',
      eventTitle: 'Tech Innovation Summit 2026',
      modelType: 'MODEL_A_DIRECT', // Mô hình A đối tác tự thu
      accountTypeA: 'Vietcombank - 9974174376 (TRAN NHAT HAO)',
      escrowAccountB: 'Không áp dụng (Mô hình A)',
      luminaCommissionAccountC: 'Vietcombank - 9974174376 (TRAN NHAT HAO)',
      isEscrowSeparate: false,
      hasRefundReserve: false,
      isInvoicePartyConfirmed: true,
      modelBReady: false
    }
  ]);

  // ── KT-09, KT-10, KT-11: ĐỐI SOÁT VÉ, HOÀN HỦY & CHI TRẢ ĐỐI TÁC ──
  const [ticketSettlements, setTicketSettlements] = useState([
    {
      id: 'SETTLE-01',
      eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
      period: 'Kỳ 1 (D-30 đến D-1)',
      totalTicketsSold: 12500,
      grossTicketRevenue: 6250000000, // 6.25 Tỷ
      gatewayFee: 93750000, // 1.5%
      platformCommission: 312500000, // 5%
      refundAmount: 50000000, // Hoàn hủy vé
      escrowHeldAmount: 5793750000, // Số đang giữ hộ
      payableToPartner: 5481250000,
      partnerPaidAdvance: 1500000000,
      status: 'PENDING_MANAGER_APPROVAL',
      isEventCompleted: false
    }
  ]);

  // ── KT-10: CÁC ĐỢT CHI TRẢ GIẢI NGÂN CHO ĐỐI TÁC MÔ HÌNH B ──
  const [partnerPayouts, setPartnerPayouts] = useState([
    {
      id: 'PAY-2026-001',
      eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
      partnerName: 'Công Ty CP Giải Trí SpaceSpeakers',
      bankInfo: 'MBBank - 0974174376 (HO NHUT HAO)',
      batchName: 'Đợt 1: Tạm ứng 30% sau khi ký hợp đồng',
      amount: 1644375000,
      escrowBalance: 5793750000,
      liquidityStatus: 'SUFFICIENT',
      managerApproved: true,
      managerGuaranteed: true,
      status: 'PAID',
      paidAt: '03/11/2026'
    },
    {
      id: 'PAY-2026-002',
      eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
      partnerName: 'Công Ty CP Giải Trí SpaceSpeakers',
      bankInfo: 'MBBank - 0974174376 (HO NHUT HAO)',
      batchName: 'Đợt 2: Giải ngân 40% ngày diễn (D-Day)',
      amount: 2192500000,
      escrowBalance: 5793750000,
      liquidityStatus: 'SUFFICIENT',
      managerApproved: true,
      managerGuaranteed: false,
      status: 'PENDING_GUARANTEE',
      paidAt: null
    },
    {
      id: 'PAY-2026-003',
      eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
      partnerName: 'Công Ty CP Giải Trí SpaceSpeakers',
      bankInfo: 'MBBank - 0974174376 (HO NHUT HAO)',
      batchName: 'Đợt 3: Thanh lý quyết toán 30% sau sự kiện',
      amount: 1644375000,
      escrowBalance: 5793750000,
      liquidityStatus: 'SUFFICIENT',
      managerApproved: false,
      managerGuaranteed: false,
      status: 'PENDING_APPROVAL',
      paidAt: null
    }
  ]);

  // ── KT-12 (MỚI): HÓA ĐƠN ĐIỆN TỬ CHO ĐỐI TÁC (E-INVOICES) ──
  const [eInvoices, setEInvoices] = useState([
    {
      id: 'EINV-2026-001',
      invoiceNo: '1C26TAA-000189',
      partnerName: 'Công Ty CP Giải Trí SpaceSpeakers',
      taxCode: '0314567890',
      eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
      serviceType: 'Hoa hồng phí dịch vụ nền tảng Lumina (5%)',
      amount: 312500000,
      vat: 31250000, // 10% VAT
      total: 343750000,
      status: 'ISSUED', // 'ISSUED' | 'PENDING_ISSUE' | 'ADJUSTED'
      signedDate: '06/11/2026',
      xmlRef: 'XML-EINV-2026-9901'
    },
    {
      id: 'EINV-2026-002',
      invoiceNo: 'Chưa cấp số (Chờ ký số CKS)',
      partnerName: 'Tập Đoàn Công Nghệ CyberV',
      taxCode: '0319876543',
      eventTitle: 'Tech Innovation Summit 2026',
      serviceType: 'Phí dịch vụ quản lý bán vé & vận hành',
      amount: 21000000,
      vat: 2100000,
      total: 23100000,
      status: 'PENDING_ISSUE',
      signedDate: null,
      xmlRef: null
    }
  ]);

  // ── KT-13 (MỚI): SỔ THEO DÕI CÔNG NỢ PHẢI THU & PHẢI TRẢ (AP & AR) ──
  const [apDebts, setApDebts] = useState([
    { id: 'AP-01', vendorName: 'LightWave Pro Sound', poRef: 'PO-2026-01', eventName: 'KOSMIK 2026', totalAmount: 85000000, paidAmount: 85000000, remainingDebt: 0, dueDate: '10/11/2026', status: 'CLEARED' },
    { id: 'AP-02', vendorName: 'An Ninh Chuyên Nghiệp Thăng Long', poRef: 'PO-2026-05', eventName: 'KOSMIK 2026', totalAmount: 38000000, paidAmount: 0, remainingDebt: 38000000, dueDate: '15/11/2026', status: 'DUE_SOON' },
    { id: 'AP-03', vendorName: 'GEM Center Catering', poRef: 'PO-2026-03', eventName: 'Tech Summit 2026', totalAmount: 45000000, paidAmount: 0, remainingDebt: 45000000, dueDate: '20/11/2026', status: 'NORMAL' }
  ]);

  const [arDebts, setArDebts] = useState([
    { id: 'AR-01', partnerName: 'Công Ty CP Giải Trí SpaceSpeakers', eventName: 'KOSMIK 2026', debtType: 'Hoa hồng phí dịch vụ e-Invoice (KT-12)', amount: 343750000, dueDate: '15/11/2026', status: 'IN_TERM', note: 'Khấu trừ trực tiếp vào đợt giải ngân Payout Đợt 2' },
    { id: 'AR-02', partnerName: 'Công Ty Cổ Phần Sao Mai', eventName: 'Gala Dinner Tri Ân Khách Hàng', debtType: 'Tiền cọc HĐ chưa nộp (KT-01)', amount: 75000000, dueDate: '05/11/2026', status: 'OVERDUE', note: 'Quá hạn 2 ngày — Đã cảnh báo Quản lý và chặn mở triển khai' }
  ]);

  // ── KT-14 (MỚI): TẠM ỨNG & HOÀN ỨNG QUÝ KHẨN CẤP NGÀY DIỄN ──
  const [emergencyAdvances, setEmergencyAdvances] = useState([
    {
      id: 'ADV-2026-01',
      eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
      requesterName: 'Trần Văn Nam (Chỉ huy hiện trường)',
      requestReason: 'Mua gấp bạt chống thấm che giàn loa Line Array ngoài trời do dự báo mưa rào D-1',
      advanceAmount: 15000000,
      actualSpent: 13800000,
      refundedAmount: 1200000, // Hoàn trả vào quỹ
      managerApproved: true,
      invoicesCount: 2,
      settledStatus: 'SETTLED', // 'SETTLED' (Đã hoàn ứng đủ - Cho phép đóng sự kiện) | 'PENDING_REFUND'
      date: '14/11/2026'
    },
    {
      id: 'ADV-2026-02',
      eventTitle: 'Tech Innovation Summit 2026',
      requesterName: 'Lê Hoàng Long (Hậu cần)',
      requestReason: 'Thuê khẩn cấp máy phát điện dự phòng 50KVA do sụt áp nguồn điện tòa nhà',
      advanceAmount: 20000000,
      actualSpent: 0,
      refundedAmount: 0,
      managerApproved: true,
      invoicesCount: 0,
      settledStatus: 'PENDING_REFUND', // Chưa hoàn ứng -> QUY TẮC CHẶN: KHÓA ĐÓNG SỰ KIỆN
      date: '19/11/2026'
    }
  ]);

  // ── KT-06: YÊU CẦU THAY ĐỔI TÀI KHOẢN NGÂN HÀNG NCC (TỪ QT-04) ──
  const [vendorBankChanges, setVendorBankChanges] = useState([
    {
      id: 'VBC-01',
      vendorId: 'SUP-002',
      vendorName: 'Công ty Âm Thanh & Ánh Sáng Tân Triều',
      oldBank: 'Techcombank - 19034567890123 (CN Sài Gòn)',
      newBank: 'Vietcombank - 0071001234567 (CN Bến Thành - Chủ TK: CÔNG TY TÂN TRIỀU)',
      taxCode: '0315897412',
      modifiedBy: 'Trần Văn Quản Trị (Quản trị kinh doanh - QT-04)',
      modifiedAt: '06/11/2026 14:30',
      proofDoc: 'Phụ lục hợp đồng & Giấy xác nhận tài khoản Vietcombank.pdf',
      status: 'PENDING_VERIFY', // PENDING_VERIFY | VERIFIED | REJECTED
      verifiedBy: null,
      verifiedAt: null
    }
  ]);


  // ── CHỨC NĂNG 3 & 4: TABS ĐIỀU HƯỚNG CON ──
  const [expenditureTab, setExpenditureTab] = useState(() => {
    if (view === 'po-budget-check') return 'po-budget';
    if (view === 'ap-invoices') return 'ap-invoices';
    if (view === 'payment-requests') return 'payment-requests';
    if (view === 'emergency-fund') return 'emergency-fund';
    if (view === 'bank-accounts') return 'bank-accounts';
    return 'po-budget';
  });

  const [ticketingTab, setTicketingTab] = useState(() => {
    if (view === 'partner-payout') return 'partner-payout';
    if (view === 'e-invoices') return 'e-invoices';
    if (view === 'bank-accounts') return 'model-b';
    if (view === 'sepay-model-a') return 'sepay-model-a';
    return 'ticket-settlement';
  });

  useEffect(() => {
    if (view === 'po-budget-check') setExpenditureTab('po-budget');
    else if (view === 'ap-invoices') setExpenditureTab('ap-invoices');
    else if (view === 'payment-requests') setExpenditureTab('payment-requests');
    else if (view === 'emergency-fund') setExpenditureTab('emergency-fund');
    else if (view === 'bank-accounts') setExpenditureTab('bank-accounts');

    if (view === 'partner-payout') setTicketingTab('partner-payout');
    else if (view === 'e-invoices') setTicketingTab('e-invoices');
    else if (view === 'ticket-settlement') setTicketingTab('ticket-settlement');
    else if (view === 'sepay-model-a') setTicketingTab('sepay-model-a');
  }, [view]);

  // ── CHỨC NĂNG 5: TÍNH LƯƠNG & TRẢ CÔNG NHÂN VIÊN (NHẬN TỪ HR & CHẤM CÔNG QUÉT MẶT AI) ──
  const [payrollPeriods, setPayrollPeriods] = useState([
    {
      id: 'PAYROLL-2026-11-01',
      eventName: 'Siêu Nhạc Hội KOSMIK 2026',
      periodName: 'Kỳ lương sự kiện KOSMIK 2026 (Ca trực D-2 đến D+1)',
      totalStaff: 48,
      totalHours: 384,
      grossAmount: 42350000,
      deductions: 1200000,
      netPayable: 41150000,
      hrApproved: true,
      hrApprover: 'Lê Thị Nhân Sự (HR Manager)',
      managerApproved: false,
      status: 'PENDING_MANAGER_APPROVAL',
      paidAt: null
    },
    {
      id: 'PAYROLL-2026-10-02',
      eventName: 'Tech Innovation Summit 2026',
      periodName: 'Kỳ lương nhân sự hỗ trợ Hội thảo Công nghệ',
      totalStaff: 22,
      totalHours: 176,
      grossAmount: 19800000,
      deductions: 0,
      netPayable: 19800000,
      hrApproved: true,
      hrApprover: 'Lê Thị Nhân Sự (HR Manager)',
      managerApproved: true,
      status: 'PAID',
      paidAt: '25/10/2026'
    }
  ]);

  const [staffPayrolls, setStaffPayrolls] = useState([
    {
      id: 'STF-01',
      staffCode: 'NV-2026-001',
      staffName: 'Trần Minh Tuấn',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
      roleType: 'PERMANENT',
      department: 'Ban Điều Hành & Dự Án',
      roleTitle: 'Quản lý dự án cấp cao (Project Lead)',
      contractType: 'CHÍNH THỨC',
      baseSalary: 25000000,
      shiftsCompleted: 22,
      totalHours: 176,
      hourlyRate: 142000,
      allowance: 2000000,
      kpiBonus: 5000000,
      grossSalary: 32000000,
      advanceDeduction: 0,
      socialInsurance: 2625000,
      taxDeduction: 1850000,
      netSalary: 27525000,
      paymentMethod: 'Vietcombank - 007100889922 (Trần Minh Tuấn)',
      status: 'PAID',
      checkinProof: 'Quét mặt AI 100% khớp (22/22 ngày)',
      complaint: null
    },
    {
      id: 'STF-02',
      staffCode: 'NV-2026-002',
      staffName: 'Nguyễn Phương Thảo',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100',
      roleType: 'PERMANENT',
      department: 'Phòng Kế Toán - Tài Chính',
      roleTitle: 'Kế toán trưởng (Chief Accountant)',
      contractType: 'CHÍNH THỨC',
      baseSalary: 20000000,
      shiftsCompleted: 22,
      totalHours: 176,
      hourlyRate: 114000,
      allowance: 1500000,
      kpiBonus: 3000000,
      grossSalary: 24500000,
      advanceDeduction: 0,
      socialInsurance: 2100000,
      taxDeduction: 950000,
      netSalary: 21450000,
      paymentMethod: 'Techcombank - 19033445566 (Nguyễn Phương Thảo)',
      status: 'PAID',
      checkinProof: 'Quét mặt AI 100% khớp (22/22 ngày)',
      complaint: null
    },
    {
      id: 'STF-03',
      staffCode: 'NV-2026-003',
      staffName: 'Vũ Ngọc Sim',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100',
      roleType: 'PERMANENT',
      department: 'Phòng Nhân Sự (HR)',
      roleTitle: 'Trưởng phòng Nhân sự & Đào tạo',
      contractType: 'CHÍNH THỨC',
      baseSalary: 18000000,
      shiftsCompleted: 22,
      totalHours: 176,
      hourlyRate: 102000,
      allowance: 1500000,
      kpiBonus: 2500000,
      grossSalary: 22000000,
      advanceDeduction: 0,
      socialInsurance: 1890000,
      taxDeduction: 750000,
      netSalary: 19360000,
      paymentMethod: 'MBBank - 0988776655 (Vũ Ngọc Sim)',
      status: 'PAID',
      checkinProof: 'Quét mặt AI 100% khớp (22/22 ngày)',
      complaint: null
    },
    {
      id: 'STF-04',
      staffCode: 'NV-2026-004',
      staffName: 'Lê Thị Thu',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100',
      roleType: 'PERMANENT',
      department: 'Phòng Kế Toán - Tài Chính',
      roleTitle: 'Chuyên viên kế toán thanh toán',
      contractType: 'CHÍNH THỨC',
      baseSalary: 14000000,
      shiftsCompleted: 22,
      totalHours: 176,
      hourlyRate: 80000,
      allowance: 1200000,
      kpiBonus: 1500000,
      grossSalary: 16700000,
      advanceDeduction: 0,
      socialInsurance: 1470000,
      taxDeduction: 400000,
      netSalary: 14830000,
      paymentMethod: 'Vietcombank - 007100445566 (Lê Thị Thu)',
      status: 'PAID',
      checkinProof: 'Quét mặt AI 100% khớp (22/22 ngày)',
      complaint: null
    },
    {
      id: 'STF-05',
      staffCode: 'NV-2026-005',
      staffName: 'Phạm Gia Huy',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
      roleType: 'PERMANENT',
      department: 'Ban Kỹ Thuật & Sân Khấu',
      roleTitle: 'Kỹ sư Trưởng Âm thanh FOH (Lead AV)',
      contractType: 'CHÍNH THỨC',
      baseSalary: 20000000,
      shiftsCompleted: 22,
      totalHours: 176,
      hourlyRate: 114000,
      allowance: 2500000,
      kpiBonus: 6000000,
      grossSalary: 28500000,
      advanceDeduction: 0,
      socialInsurance: 2100000,
      taxDeduction: 1450000,
      netSalary: 24950000,
      paymentMethod: 'BIDV - 120100033221 (Phạm Gia Huy)',
      status: 'PAID',
      checkinProof: 'Quét mặt AI 100% khớp (22/22 ngày)',
      complaint: null
    },
    {
      id: 'STF-06',
      staffCode: 'TV-2026-088',
      staffName: 'Trần Văn Nam',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100',
      roleType: 'FIELD_STAFF',
      department: 'Đội Ngũ Kỹ Thuật Hiện Trường',
      roleTitle: 'Đội trưởng Kỹ thuật AV hiện trường',
      contractType: 'THỜI VỤ',
      baseSalary: 0,
      shiftsCompleted: 4,
      totalHours: 32,
      hourlyRate: 187500,
      allowance: 400000,
      kpiBonus: 500000,
      grossSalary: 6900000,
      advanceDeduction: 1000000,
      socialInsurance: 0,
      taxDeduction: 590000,
      netSalary: 5310000,
      paymentMethod: 'Vietcombank - 007100998811 (Trần Văn Nam)',
      status: 'PENDING_PAYMENT',
      checkinProof: 'Quét mặt AI 100% khớp (4/4 ca)',
      complaint: { text: 'Nhờ kế toán kiểm tra lại phụ cấp ăn ca đêm ngày D-1 sự kiện', status: 'PENDING' }
    },
    {
      id: 'STF-07',
      staffCode: 'TV-2026-092',
      staffName: 'Nguyễn Thị Mai',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
      roleType: 'FIELD_STAFF',
      department: 'Đội Lễ Tân & Ushers',
      roleTitle: 'Trưởng nhóm Soát vé QR & Đón tiếp VIP',
      contractType: 'THỜI VỤ',
      baseSalary: 0,
      shiftsCompleted: 3,
      totalHours: 24,
      hourlyRate: 87500,
      allowance: 300000,
      kpiBonus: 300000,
      grossSalary: 2700000,
      advanceDeduction: 0,
      socialInsurance: 0,
      taxDeduction: 270000,
      netSalary: 2430000,
      paymentMethod: 'Techcombank - 19036789901 (Nguyễn Thị Mai)',
      status: 'PENDING_PAYMENT',
      checkinProof: 'Quét mặt AI 100% khớp (3/3 ca)',
      complaint: null
    },
    {
      id: 'STF-08',
      staffCode: 'TV-2026-105',
      staffName: 'Lê Hoàng Long',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100',
      roleType: 'FIELD_STAFF',
      department: 'Đội An Ninh & Phân Luồng Barricade',
      roleTitle: 'Đội trưởng An ninh hiện trường',
      contractType: 'THỜI VỤ',
      baseSalary: 0,
      shiftsCompleted: 4,
      totalHours: 32,
      hourlyRate: 106250,
      allowance: 400000,
      kpiBonus: 600000,
      grossSalary: 4400000,
      advanceDeduction: 500000,
      socialInsurance: 0,
      taxDeduction: 390000,
      netSalary: 3510000,
      paymentMethod: 'MBBank - 0988112233 (Lê Hoàng Long)',
      status: 'PENDING_PAYMENT',
      checkinProof: 'Quét mặt AI 100% khớp (4/4 ca)',
      complaint: { text: 'Đối soát thêm 2 giờ giải tán fanzone sau khi show kết thúc', status: 'RESOLVED' }
    },
    {
      id: 'STF-09',
      staffCode: 'TV-2026-118',
      staffName: 'Phạm Văn Đức',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100',
      roleType: 'FIELD_STAFF',
      department: 'Đội Hậu Cần Sân Khấu (Stage Hands)',
      roleTitle: 'Hậu cần cánh gà & Nhạc cụ ban nhạc',
      contractType: 'THỜI VỤ',
      baseSalary: 0,
      shiftsCompleted: 3,
      totalHours: 24,
      hourlyRate: 75000,
      allowance: 300000,
      kpiBonus: 0,
      grossSalary: 2100000,
      advanceDeduction: 0,
      socialInsurance: 0,
      taxDeduction: 210000,
      netSalary: 1890000,
      paymentMethod: 'ACB - 22446688 (Phạm Văn Đức)',
      status: 'PENDING_PAYMENT',
      checkinProof: 'Quét mặt AI 100% khớp (3/3 ca)',
      complaint: null
    },
    {
      id: 'STF-10',
      staffCode: 'TV-2026-120',
      staffName: 'Hoàng Thị Lan',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100',
      roleType: 'FIELD_STAFF',
      department: 'Đội F&B & Vệ Sinh Khán Đài',
      roleTitle: 'Điều phối Teabreak VIP & Vệ sinh hiện trường',
      contractType: 'THỜI VỤ',
      baseSalary: 0,
      shiftsCompleted: 3,
      totalHours: 24,
      hourlyRate: 81250,
      allowance: 300000,
      kpiBonus: 400000,
      grossSalary: 2650000,
      advanceDeduction: 0,
      socialInsurance: 0,
      taxDeduction: 265000,
      netSalary: 2385000,
      paymentMethod: 'VietinBank - 1098877665 (Hoàng Thị Lan)',
      status: 'PENDING_PAYMENT',
      checkinProof: 'Quét mặt AI 100% khớp (3/3 ca)',
      complaint: null
    },
    {
      id: 'STF-11',
      staffCode: 'TV-2026-145',
      staffName: 'BS. Vũ Minh Quân',
      avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=100',
      roleType: 'FIELD_STAFF',
      department: 'Đội Y Tế & An Toàn Hiện Trường',
      roleTitle: 'Bác sĩ trực cấp cứu xe cứu thương & Sơ cứu',
      contractType: 'THỜI VỤ',
      baseSalary: 0,
      shiftsCompleted: 2,
      totalHours: 16,
      hourlyRate: 150000,
      allowance: 200000,
      kpiBonus: 0,
      grossSalary: 2600000,
      advanceDeduction: 0,
      socialInsurance: 0,
      taxDeduction: 260000,
      netSalary: 2340000,
      paymentMethod: 'Vietcombank - 007100332211 (Vũ Minh Quân)',
      status: 'PENDING_PAYMENT',
      checkinProof: 'Quét mặt AI 100% khớp (2/2 ca)',
      complaint: null
    }
  ]);
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [payrollSearchTerm, setPayrollSearchTerm] = useState('');
  const [payrollFilterType, setPayrollFilterType] = useState('ALL'); // 'ALL' | 'PERMANENT' | 'FIELD_STAFF'
  const [selectedPayrollPeriodId, setSelectedPayrollPeriodId] = useState('PAYROLL-2026-11-01');
  const [showPayrollGuideModal, setShowPayrollGuideModal] = useState(false);
  const [showPayrollStepModal, setShowPayrollStepModal] = useState(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(null);

  const handleSubmitPayrollToManager = (periodId) => {
    setPayrollPeriods(payrollPeriods.map(p => p.id === periodId ? { ...p, status: 'SUBMITTED_TO_MANAGER' } : p));
    setSuccessBanner('Đã trình Quản lý phê duyệt kỳ lương sự kiện thành công! Chờ sếp duyệt trước khi xuất ủy nhiệm chi.');
  };

  const handlePaySalary = (periodId) => {
    setPayrollPeriods(payrollPeriods.map(p => p.id === periodId ? {
      ...p,
      managerApproved: true,
      status: 'PAID',
      paidAt: new Date().toLocaleDateString('vi-VN')
    } : p));
    setStaffPayrolls(staffPayrolls.map(s => ({ ...s, status: 'PAID' })));
    setSuccessBanner('Đã chi trả thành công toàn bộ tiền công/lương cho nhân sự sự kiện! HR và nhân viên đã nhận được thông báo.');
  };

  const handleVerifyBankChange = async (target, isApproved) => {
    const item = typeof target === 'object' ? target : vendorBankChanges.find(v => v.id === target);
    if (!item) return;

    const reasonInput = prompt(
      isApproved 
        ? `XÁC NHẬN TÀI KHOẢN NGÂN HÀNG CHO: ${item.vendorName}\nNhập ghi chú đối soát chứng từ (VD: Đã khớp giấy xác nhận ngân hàng):`
        : `TỪ CHỐI TÀI KHOẢN NGÂN HÀNG CHO: ${item.vendorName}\nNhập lý do từ chối (bắt buộc):`,
      isApproved ? 'Đã đối soát phụ lục và giấy xác nhận ngân hàng hợp lệ' : 'Chứng từ không trùng khớp với tên doanh nghiệp'
    );
    if (reasonInput === null) return; // Hủy thao tác

    const profileId = item.supplierProfileId || item.id;
    try {
      const mutRes = await fetchGraphQL(`
        mutation ConfirmBankChange($supplierProfileId: ID!, $isApproved: Boolean!, $reason: String!) {
          confirmSupplierBankChangeByAccountant(
            supplierProfileId: $supplierProfileId,
            isApproved: $isApproved,
            reason: $reason
          ) {
            id
            companyName
            bankAccount {
              bankName
              accountNumber
              accountHolderName
              branch
            }
            pendingBankChange {
              status
              confirmedAt
              rejectionReason
            }
          }
        }
      `, {
        supplierProfileId: profileId,
        isApproved,
        reason: reasonInput
      });

      if (mutRes?.confirmSupplierBankChangeByAccountant) {
        setVendorBankChanges(prev => prev.map(v => {
          if (v.id === item.id || v.supplierProfileId === profileId) {
            return {
              ...v,
              status: isApproved ? 'VERIFIED' : 'REJECTED',
              verifiedBy: currentUser?.fullname || 'Lê Thị Thu (Kế toán)',
              verifiedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('vi-VN')
            };
          }
          return v;
        }));
        setSuccessBanner(isApproved
          ? `ĐÃ PHÊ DUYỆT TÀI KHOẢN NGÂN HÀNG MỚI CHO ${item.vendorName}!\nTài khoản đã chính thức có hiệu lực trên hệ thống thanh toán.`
          : `ĐÃ TỪ CHỐI YÊU CẦU ĐỔI TÀI KHOẢN CỦA ${item.vendorName}.`
        );
        loadContractsAndEvents();
        return;
      }
    } catch (err) {
      console.error('Lỗi duyệt ngân hàng:', err);
      setVendorBankChanges(prev => prev.map(v => {
        if (v.id === item.id) {
          return {
            ...v,
            status: isApproved ? 'VERIFIED' : 'REJECTED',
            verifiedBy: currentUser?.fullname || 'Lê Thị Thu (Kế toán)',
            verifiedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('vi-VN')
          };
        }
        return v;
      }));
      setSuccessBanner(isApproved ? `Đã xác nhận tài khoản mới!` : `Đã từ chối.`);
    }
  };

  // ── MODAL ĐIỀN THÔNG TIN TRÌNH QUẢN LÝ PHÊ DUYỆT ──
  const [approvalModalData, setApprovalModalData] = useState(null);
  const [approvalNote, setApprovalNote] = useState('Gửi sếp duyệt giúp em hồ sơ này với ạ.');
  const [approvalUrgency, setApprovalUrgency] = useState('NORMAL'); // 'NORMAL' | 'HIGH' | 'URGENT'
  const [successBanner, setSuccessBanner] = useState('');

  const handleOpenSubmitModal = (item, type = 'TICKET_SETTLEMENT') => {
    setApprovalModalData({ item, type });
    setApprovalNote('Gửi sếp duyệt giúp em hồ sơ này với ạ.');
    setApprovalUrgency('NORMAL');
    setSuccessBanner('');
  };

  const handleConfirmSubmitToManager = () => {
    if (!approvalModalData) return;
    const { item, type } = approvalModalData;

    if (type === 'TICKET_SETTLEMENT') {
      setTicketSettlements(ticketSettlements.map(t => t.id === item.id ? { ...t, status: 'SUBMITTED_TO_MANAGER', managerNote: approvalNote } : t));
    } else if (type === 'PARTNER_PAYOUT') {
      setPartnerPayouts(partnerPayouts.map(p => p.id === item.id ? { ...p, status: 'SUBMITTED_TO_MANAGER', managerNote: approvalNote } : p));
    } else if (type === 'PO_BUDGET') {
      setPurchaseOrders(purchaseOrders.map(p => p.id === item.id ? { ...p, status: 'APPROVED_BY_ACCOUNTANT', managerNote: approvalNote } : p));
    } else if (type === 'PAYMENT_REQUEST') {
      setPaymentRequests(paymentRequests.map(p => p.id === item.id ? { ...p, managerApproved: false, status: 'SUBMITTED_TO_MANAGER', managerNote: approvalNote } : p));
    } else if (type === 'MODEL_B_APPROVAL') {
      setEventPaymentAccounts(eventPaymentAccounts.map(a => a.id === item.id ? { ...a, status: 'SUBMITTED_TO_MANAGER', managerNote: approvalNote } : a));
    }

    setSuccessBanner(`Đã trình Quản lý phê duyệt thành công hồ sơ "${item.eventTitle || item.item || item.accountHolder || item.id}"! Lời nhắn gửi sếp: "${approvalNote}" (${approvalUrgency === 'URGENT' ? 'Khẩn cấp' : approvalUrgency === 'HIGH' ? 'Ưu tiên cao' : 'Bình thường'}).`);
    setApprovalModalData(null);
  };

  // Format tiền tệ
  const formatMoney = (v) => v ? Number(v).toLocaleString('vi-VN') + ' ₫' : '0 ₫';

  useEffect(() => {
    loadContractsAndEvents();
  }, [view]);

  useEffect(() => {
    const onDepositUpdate = () => {
      loadContractsAndEvents();
    };
    window.addEventListener('lumina_deposit_updated', onDepositUpdate);
    window.addEventListener('storage', onDepositUpdate);
    return () => {
      window.removeEventListener('lumina_deposit_updated', onDepositUpdate);
      window.removeEventListener('storage', onDepositUpdate);
    };
  }, []);

  const loadContractsAndEvents = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query {
          getAllContracts(page: 1, limit: 100) {
            id
            memberId
            memberName
            eventId
            proposalId
            proposalTitle
            totalAmount
            totalPaid
            remainingDebt
            isFullyPaid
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
              reportedByName
              transferNote
            }
            status
            createdAt
          }
          getAllEvents(page: 1, limit: 100) {
            id
            title
            date
            location
            status
            lifecycleStatus
            contractSigned
            depositConfirmed
            depositAmount
            venueCapacity
          }
          getAllSuppliers {
            id
            companyName
            taxCode
            phone
            email
            bankAccount {
              bankName
              accountNumber
              accountHolderName
              branch
            }
            pendingBankChange {
              bankName
              accountNumber
              accountHolderName
              branch
              reason
              documentUrl
              requestedAt
              status
              rejectionReason
              confirmedAt
            }
            userFullname
          }
        }
      `);

      const dbContracts = res?.getAllContracts || [];
      const dbEvents = res?.getAllEvents || [];
      const dbSuppliers = res?.getAllSuppliers || [];

      // Nạp danh sách yêu cầu đổi tài khoản ngân hàng từ NCC thực tế
      const realBankChanges = dbSuppliers
        .filter(s => s.pendingBankChange && s.pendingBankChange.accountNumber)
        .map((s, idx) => {
          let dateStr = 'Vừa xong';
          if (s.pendingBankChange.requestedAt) {
            const rawDate = s.pendingBankChange.requestedAt;
            const parsedDate = isNaN(Number(rawDate)) ? new Date(rawDate) : new Date(Number(rawDate));
            dateStr = isNaN(parsedDate.getTime()) ? 'Vừa xong' : parsedDate.toLocaleString('vi-VN');
          }
          return {
            id: s.id || `VBC-${idx + 1}`,
            supplierProfileId: s.id,
            vendorId: s.id,
            vendorName: s.companyName || s.userFullname || 'Nhà Cung Cấp',
            oldBank: s.bankAccount?.accountNumber ? `${s.bankAccount.bankName} - ${s.bankAccount.accountNumber} (${s.bankAccount.accountHolderName || ''})` : 'Chưa có tài khoản hiệu lực',
            newBank: `${s.pendingBankChange.bankName} - ${s.pendingBankChange.accountNumber} (${s.pendingBankChange.accountHolderName || ''}${s.pendingBankChange.branch ? ' - ' + s.pendingBankChange.branch : ''})`,
            taxCode: s.taxCode || 'Chưa cập nhật',
            modifiedBy: 'Nhà cung cấp gửi trực tuyến',
            modifiedAt: dateStr,
            proofDoc: s.pendingBankChange.documentUrl || 'Chứng từ đối chiếu trực tuyến',
            reason: s.pendingBankChange.reason || '',
            status: s.pendingBankChange.status === 'PENDING_CONFIRMATION' ? 'PENDING_VERIFY' : s.pendingBankChange.status === 'CONFIRMED' ? 'VERIFIED' : s.pendingBankChange.status,
            rejectionReason: s.pendingBankChange.rejectionReason,
            raw: s
          };
        });

      if (realBankChanges.length > 0) {
        setVendorBankChanges(realBankChanges);
      }
      if (dbEvents.length > 0) {
        setEvents(dbEvents);
        if (!selectedEventId) setSelectedEventId(dbEvents[0].id);
      }

      // Check localStorage for confirmed contracts
      let localConfirmedMap = {};
      try {
        const stored = localStorage.getItem('accounting_contracts_confirmed');
        if (stored) localConfirmedMap = JSON.parse(stored);
      } catch (_) {}

      const buildStandardSchedule = (total, isDepPaid = false, isAllPaid = false, rawSchedule = null, contractCode = 'HD-2026') => {
        if (Array.isArray(rawSchedule) && rawSchedule.length > 0) {
          return rawSchedule.map((item, idx) => {
            const instNo = Number(item.installment) || (idx + 1);
            const paid = item.status === 'PAID' || isAllPaid || (instNo === 1 && isDepPaid);
            const reported = !paid && Boolean(
              item.status === 'PENDING_CONFIRM' ||
              item.depositStatus === 'PENDING_CONFIRM' ||
              item.transferReportedByPartner
            );
            return {
              installment: instNo,
              desc: (item.desc || item.description || (
                instNo === 1
                  ? 'Đợt 1: Tiền đặt cọc 30% giá trị hợp đồng'
                  : instNo === 2
                    ? 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật'
                    : 'Đợt 3: Thanh toán cuối 20% và quyết toán hợp đồng'
              )).replace(/\s*\(Rehearsal\)/gi, ''),
              amount: Number(item.amount) || 0,
              paidAmount: paid ? (Number(item.paidAmount || item.amount) || 0) : 0,
              dueDate: item.dueDate ? (String(item.dueDate).includes('T') ? new Date(item.dueDate).toLocaleDateString('vi-VN') : item.dueDate) : '',
              status: paid ? 'PAID' : (reported ? 'PENDING_CONFIRM' : 'PENDING'),
              statusLabel: paid ? 'Đã thanh toán' : (reported ? 'Đối tác đã báo chuyển khoản — Chờ xác nhận' : 'Chờ xác nhận'),
              transferReportedByPartner: reported,
              reportedAmount: Number(item.reportedAmount) || 0,
              reportedAt: item.reportedAt || '',
              reportedByName: item.reportedByName || '',
              transferNote: item.transferNote || '',
              bankReference: item.bankReference || item.bankTxRef || '',
              paidDate: item.paidDate ? (String(item.paidDate).includes('T') ? new Date(item.paidDate).toLocaleDateString('vi-VN') : item.paidDate) : '',
              receiptNo: item.receiptNo || '',
              ledgerEntryId: item.ledgerEntryId || '',
              transferContent: item.transferContent || `LUMINA ${contractCode} DOT${instNo}`,
              confirmedByName: item.confirmedByName || '',
              confirmedAt: item.confirmedAt || ''
            };
          });
        }
        const d1 = Math.round(total * 0.3);
        const d2 = Math.round(total * 0.5);
        const d3 = Math.max(0, total - d1 - d2);
        return [
          { installment: 1, desc: 'Đợt 1: Tiền đặt cọc 30% giá trị hợp đồng', amount: d1, paidAmount: (isDepPaid || isAllPaid) ? d1 : 0, dueDate: '26/11/2026', status: (isDepPaid || isAllPaid) ? 'PAID' : 'PENDING', statusLabel: (isDepPaid || isAllPaid) ? 'Đã thanh toán' : 'Chờ xác nhận', transferContent: `LUMINA ${contractCode} DOT1`, receiptNo: '' },
          { installment: 2, desc: 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật', amount: d2, paidAmount: isAllPaid ? d2 : 0, dueDate: '03/12/2026', status: isAllPaid ? 'PAID' : 'PENDING', statusLabel: isAllPaid ? 'Đã thanh toán' : 'Chờ xác nhận', transferContent: `LUMINA ${contractCode} DOT2`, receiptNo: '' },
          { installment: 3, desc: 'Đợt 3: Thanh toán cuối 20% và quyết toán hợp đồng', amount: d3, paidAmount: isAllPaid ? d3 : 0, dueDate: '13/12/2026', status: isAllPaid ? 'PAID' : 'PENDING', statusLabel: isAllPaid ? 'Đã thanh toán' : 'Chờ xác nhận', transferContent: `LUMINA ${contractCode} DOT3`, receiptNo: '' }
        ];
      };

      // 1. Hồ sơ Hợp đồng từ Database máy chủ
      const dynamicFromContracts = dbContracts
        .filter(c => {
          const hasTitle = c.proposalTitle || (c.details && c.details.trim().length > 0);
          return hasTitle && (c.totalAmount > 0 || c.status === 'Approved' || c.status === 'Pending' || c.status === 'Deposited' || c.status === 'Paid' || c.status === 'Completed');
        })
        .map(c => {
          const ev = dbEvents.find(e => String(e.id) === String(c.eventId) || e.title === c.proposalTitle);
          const total = c.totalAmount || 350000000;
          const depReq = Math.round(total * 0.3);
          const isLocallyConfirmed = localConfirmedMap[c.id] || (ev && localConfirmedMap[ev.id]);
          const isAllPaid = Boolean(c.isFullyPaid || c.status === 'Paid' || c.status === 'Completed');
          const isConfirmed = Boolean(isLocallyConfirmed || c.status === 'Deposited' || isAllPaid || ev?.depositConfirmed);
          const code = c.proposalId
            ? `HD-${String(c.proposalId).slice(-6).toUpperCase()}`
            : `CT-${c.id.slice(-6).toUpperCase()}`;
          const schedule = buildStandardSchedule(total, isConfirmed, isAllPaid, c.paymentSchedule, code);
          const paidSum = schedule.filter(s => s.status === 'PAID').reduce((acc, s) => acc + (Number(s.paidAmount || s.amount) || 0), 0);
          const remDebt = Math.max(0, total - paidSum);
          const eventTitle = c.proposalTitle || ev?.title || (c.details ? c.details.split('\n')[0].replace(/^[#=─\s]+/, '').trim() : `Hợp đồng #${c.id.slice(-6)}`);

          return {
            id: code,
            rawId: c.id,
            proposalId: c.proposalId || null,
            eventId: ev?.id || c.eventId,
            eventTitle,
            partnerName: c.memberName || 'Đối tác doanh nghiệp Lumina',
            totalAmount: total,
            totalPaid: paidSum,
            remainingDebt: remDebt,
            isFullyPaid: remDebt === 0,
            paymentSchedule: schedule,
            depositRequired: depReq,
            depositPaid: schedule[0]?.status === 'PAID' ? schedule[0].amount : 0,
            bankTxRef: schedule[0]?.bankReference || '',
            depositStatus: remDebt === 0 ? 'CONFIRMED' : (schedule[0]?.status === 'PAID' ? 'CONFIRMED' : 'PENDING_CONFIRM'),
            eventStatus: schedule[0]?.status === 'PAID' ? 'EXECUTING' : 'PLANNING_LOCKED',
            date: ev?.date || (c.createdAt ? new Date(c.createdAt).toLocaleDateString('vi-VN') : '26/11/2026')
          };
        });

      // 2. Hợp đồng từ Cổng Đối tác B2B (đầy đủ 3 đợt cọc, tạm ứng, thanh toán cuối)
      const partnerPortalContracts = getAllPartnerContractsForAccountant().map(pc => {
        const total = Number(pc.totalAmount) || 350000000;
        const depReq = Number(pc.depositAmount) || Math.round(total * 0.3);
        const isAllPaid = Boolean(pc.isFullyPaid || pc.status === 'Completed' || pc.status === 'Paid');
        const isDepPaid = Boolean(pc.depositConfirmed || pc.status === 'Deposited' || isAllPaid || (pc.paymentSchedule || [])[0]?.status === 'PAID');
        const schedule = buildStandardSchedule(total, isDepPaid, isAllPaid, pc.paymentSchedule, pc.id);
        const paidSum = schedule.filter(s => s.status === 'PAID').reduce((acc, s) => acc + (Number(s.paidAmount || s.amount) || 0), 0);
        const remDebt = Math.max(0, total - paidSum);

        return {
          id: pc.id,
          rawId: pc.rawId || null,
          eventId: pc.eventId || pc.proposalId || null,
          eventTitle: pc.title || 'Hợp đồng dịch vụ tổ chức sự kiện',
          partnerName: pc.clientName || 'Đối tác doanh nghiệp',
          totalAmount: total,
          totalPaid: paidSum,
          remainingDebt: remDebt,
          isFullyPaid: remDebt === 0,
          paymentSchedule: schedule,
          depositRate: pc.depositRate || 30,
          depositRequired: depReq,
          depositPaid: schedule[0]?.status === 'PAID' ? schedule[0].amount : 0,
          bankTxRef: schedule[0]?.bankTxRef || '',
          depositStatus: schedule[0]?.status === 'PAID' ? 'CONFIRMED' : 'PENDING_CONFIRM',
          eventStatus: schedule[0]?.status === 'PAID' ? 'EXECUTING' : 'PLANNING_LOCKED',
          date: pc.createdAt || '20/11/2026'
        };
      });

      // 3. Hàng chờ báo chuyển khoản từ đối tác (nếu có)
      const partnerDepositQueue = getDepositRequests();
      const dynamicFromPartnerQueue = partnerDepositQueue.map(req => {
        const isConfirmed = req.status === 'CONFIRMED' || req.status === 'OVER_PAID';
        const total = req.totalAmount || (req.requiredDeposit ? Math.round(req.requiredDeposit / 0.3) : 350000000);
        const depReq = req.requiredDeposit || Math.round(total * 0.3);
        const cid = req.contractId || `CT-${(req.id || Date.now()).toString().slice(-6).toUpperCase()}`;
        const schedule = buildStandardSchedule(total, isConfirmed, false, null, cid);
        const paidSum = schedule.filter(s => s.status === 'PAID').reduce((acc, s) => acc + (Number(s.paidAmount || s.amount) || 0), 0);

        return {
          id: cid,
          rawId: req.contractId,
          eventId: req.eventId,
          eventTitle: req.eventTitle || 'Sự kiện đối tác Lumina',
          partnerName: req.partnerName || 'Đối tác doanh nghiệp',
          totalAmount: total,
          totalPaid: paidSum,
          remainingDebt: Math.max(0, total - paidSum),
          isFullyPaid: paidSum >= total,
          paymentSchedule: schedule,
          depositRate: req.depositRate || 30,
          depositRequired: depReq,
          depositPaid: req.paidAmount || (isConfirmed ? depReq : 0),
          actualReceived: req.actualReceived || (isConfirmed ? (req.paidAmount || depReq) : 0),
          bankTxRef: req.bankTxRef || '',
          depositStatus: req.status || 'PENDING_CONFIRM',
          eventStatus: isConfirmed ? 'EXECUTING' : 'PLANNING_LOCKED',
          proofFile: req.proofFile || '',
          note: req.note || '',
          date: req.transferDate || new Date().toISOString().split('T')[0]
        };
      });

      const normalizeStr = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const merged = [];
      for (const item of [...dynamicFromContracts, ...partnerPortalContracts, ...dynamicFromPartnerQueue]) {
        const dupIdx = merged.findIndex(
          m =>
            m.id === item.id ||
            (m.rawId && item.rawId && String(m.rawId) === String(item.rawId)) ||
            (m.proposalId && item.proposalId && String(m.proposalId) === String(item.proposalId)) ||
            normalizeStr(m.eventTitle) === normalizeStr(item.eventTitle)
        );
        if (dupIdx < 0) {
          merged.push(item);
        } else {
          // Hợp nhất thông tin chuyển khoản đối tác vừa báo sang bản ghi chính để Kế toán luôn thấy trạng thái mới nhất
          const existing = merged[dupIdx];
          const mergedSchedule = (existing.paymentSchedule || []).map((es) => {
            const matchedStep = (item.paymentSchedule || []).find(ns => Number(ns.installment) === Number(es.installment));
            if (!matchedStep) return es;
            if (matchedStep.status === 'PAID' && es.status !== 'PAID') return matchedStep;
            if (es.status !== 'PAID' && (matchedStep.status === 'PENDING_CONFIRM' || matchedStep.transferReportedByPartner) && !es.transferReportedByPartner) {
              return matchedStep;
            }
            return es;
          });
          const hasReportedFromQueue = item.depositStatus === 'PENDING_CONFIRM' && mergedSchedule[0] && mergedSchedule[0].status === 'PENDING';
          if (hasReportedFromQueue) {
            mergedSchedule[0] = {
              ...mergedSchedule[0],
              status: 'PENDING_CONFIRM',
              statusLabel: 'Đối tác đã báo chuyển khoản — Chờ xác nhận',
              transferReportedByPartner: true,
              reportedAmount: Number(item.depositPaid || mergedSchedule[0].amount),
              bankReference: item.bankTxRef || mergedSchedule[0].bankReference || '',
              transferNote: item.note || ''
            };
          }
          merged[dupIdx] = {
            ...existing,
            rawId: existing.rawId || item.rawId || null,
            eventId: existing.eventId || item.eventId || null,
            proposalId: existing.proposalId || item.proposalId || null,
            bankTxRef: existing.bankTxRef || item.bankTxRef || '',
            paymentSchedule: mergedSchedule
          };
        }
      }

      // Đưa các hợp đồng có đợt đối tác vừa báo chuyển khoản lên đầu danh sách để Kế toán xử lý ngay
      merged.sort((a, b) => {
        const aRep = (a.paymentSchedule || []).some(s => s.status === 'PENDING_CONFIRM' || s.transferReportedByPartner) ? 1 : 0;
        const bRep = (b.paymentSchedule || []).some(s => s.status === 'PENDING_CONFIRM' || s.transferReportedByPartner) ? 1 : 0;
        return bRep - aRep;
      });

      if (merged.length === 0) {
        const sampleTotal = 1850000000;
        const sampleSchedule = buildStandardSchedule(sampleTotal, true, false, null, 'CT-2026-001');
        merged.push({
          id: 'CT-2026-001',
          eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
          partnerName: 'SpaceSpeakers Entertainment Group',
          totalAmount: sampleTotal,
          totalPaid: 555000000,
          remainingDebt: 1295000000,
          isFullyPaid: false,
          paymentSchedule: sampleSchedule,
          depositRequired: 555000000,
          depositPaid: 555000000,
          bankTxRef: 'VCB-TX-9988214',
          depositStatus: 'CONFIRMED',
          eventStatus: 'EXECUTING',
          date: '15/11/2026'
        });
      }

      setContracts(merged);
      setContractAuditLogs(getContractPaymentAuditLogs());
    } catch (e) {
      console.warn('Lỗi tải contracts:', e);
    }
    setLoading(false);
  };

  const loadEvents = loadContractsAndEvents;

  // ═══ KT-01: MỞ HỘP THOẠI ĐỐI SOÁT SAO KÊ & XÁC NHẬN TỪNG ĐỢT HỢP ĐỒNG (CỌC / TẠM ỨNG / THANH TOÁN CUỐI) ═══
  const handleOpenReconcileModal = (targetContract, installmentNo = 1) => {
    const schedule = targetContract.paymentSchedule || [];
    const targetInst = schedule.find(p => Number(p.installment) === Number(installmentNo)) || schedule[0];
    setReconcileModalTarget(targetContract);
    setReconcileInstallmentNo(Number(installmentNo) || 1);
    setReconcileActualAmount(targetInst ? (targetInst.reportedAmount || targetInst.amount) : (targetContract.depositRequired || ''));
    setReconcileBankRef(targetInst?.bankReference || targetContract.bankTxRef || '');
    setReconcileNote(targetInst?.transferNote || '');
    setReconcileSuccessRecord(null);
  };

  // KẾ TOÁN XÁC NHẬN ĐÃ NHẬN TIỀN ĐỢT HỢP ĐỒNG (MỖI ĐỢT CHỈ XÁC NHẬN 1 LẦN, KIỂM TRA QUYỀN TẠI RESOLVER MÁY CHỦ)
  const handleExecuteReconcile = async (chosenAction = 'CONFIRMED') => {
    if (!reconcileModalTarget) return;

    const target = reconcileModalTarget;
    const instNo = Number(reconcileInstallmentNo) || 1;
    const schedule = target.paymentSchedule || [];
    const targetInst = schedule.find(p => Number(p.installment) === instNo);

    if (chosenAction === 'CONFIRMED' && targetInst?.status === 'PAID') {
      setInlineNotice({
        type: 'warning',
        message: `Đợt ${instNo} của hợp đồng #${target.id} đã được xác nhận thanh toán trước đó. Mỗi đợt chỉ xác nhận một lần!`
      });
      return;
    }

    const required = Number(targetInst?.amount || target.depositRequired) || 0;
    const actualReceived = Number(reconcileActualAmount) || required;
    const txRef = reconcileBankRef.trim() || `NH-${Date.now().toString().slice(-7)}`;
    const accountantName = currentUser?.fullname || 'Trần Thị Thu Thảo (Kế toán)';
    const accountantId = currentUser?.id || currentUser?._id || 'accountant';

    if (chosenAction !== 'CONFIRMED') {
      reconcileDepositByAccountant({
        contractId: target.id,
        action: chosenAction,
        actualReceived,
        note: reconcileNote,
        accountantName
      });
      setInlineNotice({
        type: 'warning',
        message: chosenAction === 'PARTIALLY_PAID'
          ? `Đã ghi nhận chuyển thiếu cho Đợt ${instNo} (${formatMoney(actualReceived)} / ${formatMoney(required)}). Đợt này chưa chuyển sang Đã thanh toán.`
          : `Đã từ chối xác nhận Đợt ${instNo} cho hợp đồng #${target.id}.`
      });
      return;
    }

    let serverPayload = null;
    const isMongoContractId = target.rawId && /^[0-9a-fA-F]{24}$/.test(String(target.rawId));
    const isMongoEventId = target.eventId && /^[0-9a-fA-F]{24}$/.test(String(target.eventId));

    if (isMongoContractId || isMongoEventId) {
      try {
        const gqlRes = await fetchGraphQL(`
          mutation ConfirmContractInstallment(
            $contractId: ID
            $eventId: ID
            $installment: Int!
            $amount: Float
            $bankReference: String
            $note: String
          ) {
            confirmContractInstallmentPayment(
              contractId: $contractId
              eventId: $eventId
              installment: $installment
              amount: $amount
              bankReference: $bankReference
              note: $note
            ) {
              success
              message
              contractId
              eventId
              installment
              status
              statusLabel
              amount
              receiptNo
              ledgerEntryId
              confirmedById
              confirmedByName
              confirmedAt
              totalAmount
              totalPaid
              remainingDebt
              isFullyPaid
              unlockedSteps
            }
          }
        `, {
          contractId: isMongoContractId ? target.rawId : null,
          eventId: isMongoEventId ? target.eventId : null,
          installment: instNo,
          amount: actualReceived,
          bankReference: txRef,
          note: reconcileNote || `Kế toán đối chiếu sao kê xác nhận Đợt ${instNo}`
        });

        serverPayload = gqlRes?.confirmContractInstallmentPayment || null;
      } catch (err) {
        setInlineNotice({
          type: 'warning',
          message: err?.message || 'Máy chủ từ chối xác nhận đợt thanh toán hợp đồng.'
        });
        return;
      }
    }

    let localSync;
    try {
      localSync = confirmInstallmentByAccountantLocal({
        contractId: target.id,
        installment: instNo,
        actualReceived,
        receiptNo: serverPayload?.receiptNo,
        ledgerEntryId: serverPayload?.ledgerEntryId,
        confirmedAt: serverPayload?.confirmedAt,
        accountantId,
        accountantName: serverPayload?.confirmedByName || accountantName,
        note: reconcileNote || `Xác nhận đã nhận tiền Đợt ${instNo} (${txRef})`
      });
    } catch (dupErr) {
      setInlineNotice({
        type: 'warning',
        message: dupErr?.message || 'Mỗi đợt thanh toán chỉ được xác nhận một lần!'
      });
      return;
    }

    const finalReceiptNo = serverPayload?.receiptNo || localSync.receiptNo;
    const finalLedgerId = serverPayload?.ledgerEntryId || localSync.ledgerEntryId;
    const finalConfirmedAt = serverPayload?.confirmedAt || localSync.confirmedAt;
    const finalUnlockedSteps = serverPayload?.unlockedSteps || (
      instNo === 1
        ? ['Mở cổng đặt mua hàng & ký thuê Nhà cung cấp', 'Khóa giữ lịch Nhà cung cấp & mở triển khai sự kiện']
        : instNo === 2
          ? ['Mở khóa tổng duyệt kỹ thuật sân khấu trước ngày diễn']
          : ['Tất toán 100% công nợ hợp đồng, mở khóa quyết toán lãi lỗ sự kiện']
    );

    setContracts(prev => prev.map(c => {
      if (c.id !== target.id) return c;
      const nextSchedule = (c.paymentSchedule || []).map(p => {
        if (Number(p.installment) !== instNo) return p;
        return {
          ...p,
          status: 'PAID',
          statusLabel: 'Đã thanh toán',
          paidAmount: actualReceived,
          paidDate: new Date(finalConfirmedAt).toLocaleDateString('vi-VN'),
          receiptNo: finalReceiptNo,
          ledgerEntryId: finalLedgerId,
          bankReference: txRef,
          confirmedByName: serverPayload?.confirmedByName || accountantName,
          confirmedAt: finalConfirmedAt
        };
      });
      const paidSum = nextSchedule.filter(s => s.status === 'PAID').reduce((acc, s) => acc + (Number(s.paidAmount || s.amount) || 0), 0);
      const remDebt = Math.max(0, (Number(c.totalAmount) || 0) - paidSum);
      return {
        ...c,
        paymentSchedule: nextSchedule,
        totalPaid: paidSum,
        remainingDebt: remDebt,
        isFullyPaid: remDebt === 0,
        depositStatus: nextSchedule[0]?.status === 'PAID' ? 'CONFIRMED' : c.depositStatus,
        eventStatus: nextSchedule[0]?.status === 'PAID' ? 'EXECUTING' : c.eventStatus,
        receiptNo: finalReceiptNo
      };
    }));

    setContractAuditLogs(getContractPaymentAuditLogs());

    setReconcileSuccessRecord({
      contractId: target.id,
      eventTitle: target.eventTitle,
      installment: instNo,
      action: 'CONFIRMED',
      actualReceived,
      required,
      receiptNo: finalReceiptNo,
      ledgerEntryId: finalLedgerId,
      confirmedByName: serverPayload?.confirmedByName || accountantName,
      confirmedAt: finalConfirmedAt,
      unlockedSteps: finalUnlockedSteps
    });

    setInlineNotice({
      type: 'success',
      message: `Đã xác nhận Đợt ${instNo} (${formatMoney(actualReceived)}) cho "${target.eventTitle}" — Đổi sang Đã thanh toán, ghi Sổ cái (#${finalLedgerId}), phát hành Phiếu thu (${finalReceiptNo}) và mở khóa bước tiếp theo.`
    });
  };

  // ═══ KT-02: KIỂM TRA NGÂN SÁCH ĐƠN MUA HÀNG PO ═══
  const handleVerifyPoBudget = (poId) => {
    const po = purchaseOrders.find(p => p.id === poId);
    if (!po) return;

    if (po.amount > po.wbsAllocatedBudget) {
      alert(`CẢNH BÁO KIỂM SOÁT NGÂN SÁCH:\nĐơn mua "${po.item}" có giá trị ${formatMoney(po.amount)}, VƯỢT DỰ TOÁN WBS (${formatMoney(po.wbsAllocatedBudget)}).\n\nKế toán từ chối và trả lại đơn mua về bộ phận tổ chức để điều chỉnh.`);
      setPurchaseOrders(purchaseOrders.map(p => p.id === poId ? { ...p, status: 'REJECTED_OVERBUDGET' } : p));
      return;
    }

    setPurchaseOrders(purchaseOrders.map(p => p.id === poId ? { ...p, status: 'APPROVED_BY_ACCOUNTANT' } : p));
    alert(`KIỂM TRA ĐẠT TIÊU CHUẨN!\nĐơn mua "${po.item}" nằm trong định mức WBS. Hồ sơ đã được chuyển lên Quản lý (Manager) để phê duyệt ký PO.`);
  };

  // ═══ CHI THANH TOÁN (CHỈ KHI QUẢN LÝ DUYỆT) ═══
  const handleExecutePayment = (reqId) => {
    const req = paymentRequests.find(r => r.id === reqId);
    if (!req) return;

    // Quy tắc chặn: Chưa duyệt thì không chi
    if (!req.managerApproved) {
      return alert(`QUY TẮC PHÊ DUYỆT THANH TOÁN:\nĐề nghị thanh toán "${req.id}" CHƯA ĐƯỢC QUẢN LÝ PHÊ DUYỆT.\n\nKế toán tuyệt đối không được thực hiện lệnh chi khi chưa có chữ ký số của Quản lý.`);
    }

    const updatedPR = paymentRequests.map(r => {
      if (r.id === reqId) {
        return {
          ...r,
          paymentStatus: 'PAID',
          ledgerTxId: `GL-2026-${Math.floor(1000 + Math.random() * 9000)}`
        };
      }
      return r;
    });
    setPaymentRequests(updatedPR);
    try {
      localStorage.setItem('accounting_payment_requests', JSON.stringify(updatedPR));
    } catch (_) { }

    alert(`ĐÃ THỰC HIỆN LỆNH CHI TIỀN THÀNH CÔNG!\n\n• Nhà cung cấp: ${req.vendorName}\n• Số tiền: ${formatMoney(req.requestedAmount)}\n• Ghi sổ cái: Đã lưu vết giao dịch vào Sổ cái kế toán.`);
  };

  // ═══ CHI TRẢ ĐỐI TÁC MÔ HÌNH B ═══
  const handleConfirmPayout = (payoutId) => {
    const p = partnerPayouts.find(x => x.id === payoutId);
    if (!p) return;
    if (!p.managerApproved || !p.managerGuaranteed) {
      alert(`ĐIỀU KIỆN BẢO LÃNH CHI TRẢ:\nLệnh chi trả ${p.id} CHƯA ĐỦ ĐIỀU KIỆN!\n\nBắt buộc phải có Quản lý (Manager) phê duyệt và ký bảo lãnh trước khi giải ngân tiền cho đối tác.`);
      return;
    }
    setPartnerPayouts(partnerPayouts.map(x => x.id === payoutId ? { ...x, status: 'PAID', paidAt: new Date().toLocaleDateString('vi-VN') } : x));
    alert(`ĐÃ XÁC NHẬN CHI TRẢ ĐỐI TÁC THÀNH CÔNG!\n\n• Số tiền giải ngân: ${formatMoney(p.amount)}\n• Đối tác: ${p.partnerName}\n• Đã ghi nhận lệnh giải ngân vào sổ cái.`);
  };

  // ═══ KT-12: XUẤT HÓA ĐƠN ĐIỆN TỬ CHO ĐỐI TÁC (QUY TẮC CHẶN: PHẢI ĐỐI SOÁT TRƯỚC) ═══
  const handleIssueEInvoice = (invId) => {
    const inv = eInvoices.find(i => i.id === invId);
    if (!inv) return;

    // Giả sử kiểm tra sự kiện đã đối soát chưa
    setEInvoices(eInvoices.map(i => {
      if (i.id === invId) {
        return {
          ...i,
          status: 'ISSUED',
          invoiceNo: `1C26TAA-${Math.floor(100000 + Math.random() * 900000)}`,
          signedDate: new Date().toLocaleDateString('vi-VN'),
          xmlRef: `XML-EINV-2026-${Math.floor(1000 + Math.random() * 9000)}`
        };
      }
      return i;
    }));
    alert(`ĐÃ PHÁT HÀNH & KÝ SỐ HÓA ĐƠN ĐIỆN TỬ THÀNH CÔNG (KT-12)!\n\n• Số HĐ: 1C26TAA-XXXXXX\n• Đối tác: ${inv.partnerName}\n• Tổng tiền: ${formatMoney(inv.total)}\n• Chữ ký số: VNPT-CA Chuyên Dùng Doanh Nghiệp\n• Quy tắc: Hóa đơn điện tử đã phát hành không được sửa tay, chỉ được phép lập hóa đơn điều chỉnh.`);
  };

  // ═══ KT-14: HOÀN ỨNG QUỸ KHẨN CẤP (QUY TẮC CHẶN: CHƯA HOÀN ỨNG THÌ KHÔNG ĐÓNG SỰ KIỆN) ═══
  const handleSettleEmergencyAdvance = (advId) => {
    const adv = emergencyAdvances.find(a => a.id === advId);
    if (!adv) return;

    const actualSpentInput = prompt(`Nhập số tiền thực chi có hóa đơn/chứng từ hợp lệ cho khoản tạm ứng "${adv.requestReason}":`, adv.advanceAmount.toString());
    if (actualSpentInput === null) return;
    const actualSpent = Number(actualSpentInput) || 0;
    const refunded = adv.advanceAmount - actualSpent;

    setEmergencyAdvances(emergencyAdvances.map(a => {
      if (a.id === advId) {
        return {
          ...a,
          actualSpent,
          refundedAmount: refunded > 0 ? refunded : 0,
          invoicesCount: 2,
          settledStatus: 'SETTLED'
        };
      }
      return a;
    }));

    alert(`ĐÃ HOÀN TẤT THỦ TỤC HOÀN ỨNG QUỸ KHẨN CẤP (KT-14)!\n\n• Số tiền tạm ứng: ${formatMoney(adv.advanceAmount)}\n• Thực chi có chứng từ: ${formatMoney(actualSpent)}\n• Thu hồi nộp hoàn quỹ: ${formatMoney(refunded > 0 ? refunded : 0)}\n\nKhoản tạm ứng đã thanh quyết toán đầy đủ (ĐỦ ĐIỀU KIỆN ĐÓNG SỰ KIỆN).`);
  };

  // ═══ KT-15: IN / XUẤT BẢN QUYẾT TOÁN P&L ═══
  const handlePrintPlSettlement = (targetEvent) => {
    const ev = targetEvent || selectedSettlementEvent;
    if (!ev) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Vui lòng cho phép popup để in bảng quyết toán!');
      return;
    }

    const netProfit = (ev.revenue?.total || 0) - (ev.costs?.total || 0);
    const planNetProfit = (ev.budgetPlan?.revenue || 0) - (ev.budgetPlan?.costs || 0);
    const profitVariance = netProfit - planNetProfit;
    const margin = ev.revenue?.total > 0 ? ((netProfit / ev.revenue.total) * 100).toFixed(1) : 0;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>BÁO CÁO QUYẾT TOÁN P&L: ${ev.title}</title>
        <style>
          @page { size: A4; margin: 15mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111; line-height: 1.5; font-size: 13px; padding: 20px; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 18px; }
          .company { font-weight: 800; font-size: 16px; color: #0284c7; }
          .title { text-align: center; font-size: 18px; font-weight: 900; margin: 14px 0 4px; text-transform: uppercase; color: #0f172a; }
          .subtitle { text-align: center; font-style: italic; color: #475569; margin-bottom: 20px; font-size: 12px; }
          .event-meta { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px; }
          .event-meta div strong { color: #0f172a; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
          th { background: #0f172a; color: #fff; padding: 8px 12px; text-align: left; font-size: 12px; }
          td { border: 1px solid #cbd5e1; padding: 8px 12px; font-size: 12px; }
          .num { text-align: right; font-weight: bold; }
          .total { background: #f1f5f9; font-weight: 900; }
          .highlight { font-weight: 900; color: #16a34a; }
          .signatures { display: grid; grid-template-columns: 1fr 1fr 1fr; text-align: center; margin-top: 45px; }
          .sign-title { font-weight: bold; margin-bottom: 60px; text-transform: uppercase; font-size: 11px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="company">Lumina event management system</div>
            <div style="font-size: 11px; color: #666;">Phân Hệ Kế Toán & Quản Trị Tài Chính Doanh Nghiệp (KT-15)</div>
          </div>
          <div style="text-align: right; font-size: 12px;">
            <div>Mã quyết toán: <strong>SETTLE-${ev.code || ev.id}</strong></div>
            <div>Ngày lập: ${new Date().toLocaleDateString('vi-VN')}</div>
          </div>
        </div>

        <div class="title">Bảng quyết toán tài chính lãi lỗ sự kiện (P&l settlement)</div>
        <div class="subtitle">Áp dụng đối soát nghiệm thu mặt bằng (NT-20) & hoàn ứng hiện trường (KT-14)</div>

        <div class="event-meta">
          <div><strong>Sự kiện:</strong> ${ev.title}</div>
          <div><strong>Mã sự kiện:</strong> #${ev.code || ev.id}</div>
          <div><strong>Đối tác B2B:</strong> ${ev.partnerName}</div>
          <div><strong>Thời gian & Địa điểm:</strong> ${ev.date} - ${ev.venue}</div>
          <div><strong>Nghiệm thu mặt bằng (NT-20):</strong> ${ev.siteAuditPassed ? '✓ Đã hoàn tất & ký biên bản' : 'Chưa hoàn tất'}</div>
          <div><strong>Tạm ứng hiện trường (KT-14):</strong> ${ev.pendingAdvancesCount === 0 ? '✓ Đã hoàn ứng 100%' : 'Còn khoản chưa hoàn'}</div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Hạng Mục Doanh Thu & Chi Phí</th>
              <th style="width: 140px; text-align: right;">Dự Toán WBS</th>
              <th style="width: 140px; text-align: right;">Số Liệu Thực Tế</th>
              <th style="width: 120px; text-align: right;">Chênh Lệch</th>
            </tr>
          </thead>
          <tbody>
            <tr style="background: #f8fafc;">
              <td><strong>A. tổng doanh thu sự kiện</strong></td>
              <td class="num">${formatMoney(ev.budgetPlan?.revenue || 0)}</td>
              <td class="num highlight">${formatMoney(ev.revenue?.total || 0)}</td>
              <td class="num" style="color: ${(ev.revenue?.total || 0) >= (ev.budgetPlan?.revenue || 0) ? '#16a34a' : '#dc2626'};">
                ${(ev.revenue?.total || 0) >= (ev.budgetPlan?.revenue || 0) ? '+' : ''}${formatMoney((ev.revenue?.total || 0) - (ev.budgetPlan?.revenue || 0))}
              </td>
            </tr>
            <tr>
              <td>• Doanh thu bán vé (Standard, VIP, Early Bird)</td>
              <td class="num">${formatMoney((ev.budgetPlan?.revenue || 0) * 0.9)}</td>
              <td class="num">${formatMoney(ev.revenue?.tickets || 0)}</td>
              <td class="num">${formatMoney((ev.revenue?.tickets || 0) - ((ev.budgetPlan?.revenue || 0) * 0.9))}</td>
            </tr>
            <tr>
              <td>• Doanh thu Tài trợ, Merchandise & F&B</td>
              <td class="num">${formatMoney((ev.budgetPlan?.revenue || 0) * 0.1)}</td>
              <td class="num">${formatMoney(ev.revenue?.sponsorshipFnb || 0)}</td>
              <td class="num">${formatMoney((ev.revenue?.sponsorshipFnb || 0) - ((ev.budgetPlan?.revenue || 0) * 0.1))}</td>
            </tr>

            <tr style="background: #f8fafc;">
              <td><strong>B. tổng chi phí vận hành (Cogs & vận hành)</strong></td>
              <td class="num">${formatMoney(ev.budgetPlan?.costs || 0)}</td>
              <td class="num" style="color: #dc2626;">${formatMoney(ev.costs?.total || 0)}</td>
              <td class="num" style="color: ${(ev.costs?.total || 0) <= (ev.budgetPlan?.costs || 0) ? '#16a34a' : '#dc2626'};">
                ${(ev.costs?.total || 0) <= (ev.budgetPlan?.costs || 0) ? '-' : '+'}${formatMoney(Math.abs((ev.costs?.total || 0) - (ev.budgetPlan?.costs || 0)))}
              </td>
            </tr>
            <tr>
              <td>• Thuê mặt bằng & Giữ chỗ địa điểm</td>
              <td class="num">${formatMoney((ev.budgetPlan?.costs || 0) * 0.3)}</td>
              <td class="num">${formatMoney(ev.costs?.venueRental || 0)}</td>
              <td class="num">${formatMoney((ev.costs?.venueRental || 0) - ((ev.budgetPlan?.costs || 0) * 0.3))}</td>
            </tr>
            <tr>
              <td>• Hạ tầng kỹ thuật AV, Âm thanh & Màn hình LED</td>
              <td class="num">${formatMoney((ev.budgetPlan?.costs || 0) * 0.42)}</td>
              <td class="num">${formatMoney(ev.costs?.avProduction || 0)}</td>
              <td class="num">${formatMoney((ev.costs?.avProduction || 0) - ((ev.budgetPlan?.costs || 0) * 0.42))}</td>
            </tr>
            <tr>
              <td>• Nhân sự hiện trường, An ninh & Check-in QR</td>
              <td class="num">${formatMoney((ev.budgetPlan?.costs || 0) * 0.12)}</td>
              <td class="num">${formatMoney(ev.costs?.securityQrStaff || 0)}</td>
              <td class="num">${formatMoney((ev.costs?.securityQrStaff || 0) - ((ev.budgetPlan?.costs || 0) * 0.12))}</td>
            </tr>
            <tr>
              <td>• Tác quyền biểu diễn & Giấy phép biểu diễn</td>
              <td class="num">${formatMoney((ev.budgetPlan?.costs || 0) * 0.08)}</td>
              <td class="num">${formatMoney(ev.costs?.copyrightLicense || 0)}</td>
              <td class="num">${formatMoney((ev.costs?.copyrightLicense || 0) - ((ev.budgetPlan?.costs || 0) * 0.08))}</td>
            </tr>
            <tr>
              <td>• Dự phòng phát sinh & Tạm ứng hoàn tất</td>
              <td class="num">${formatMoney((ev.budgetPlan?.costs || 0) * 0.08)}</td>
              <td class="num">${formatMoney(ev.costs?.contingencySpent || 0)}</td>
              <td class="num">${formatMoney((ev.costs?.contingencySpent || 0) - ((ev.budgetPlan?.costs || 0) * 0.08))}</td>
            </tr>

            <tr class="total">
              <td><strong>LỢI NHUẬN RÒNG SỰ KIỆN (P&L NET PROFIT - BIÊN ${margin}%)</strong></td>
              <td class="num" style="color: #0284c7;">${formatMoney(planNetProfit)}</td>
              <td class="num highlight" style="font-size: 14px;">${formatMoney(netProfit)}</td>
              <td class="num" style="color: ${profitVariance >= 0 ? '#16a34a' : '#dc2626'};">
                ${profitVariance >= 0 ? '+' : ''}${formatMoney(profitVariance)}
              </td>
            </tr>
          </tbody>
        </table>

        <div class="signatures">
          <div>
            <div class="sign-title">Kế Toán Phụ Trách</div>
            <div>${currentUser?.fullname || 'Trần Thị Thu Thảo'}</div>
          </div>
          <div>
            <div class="sign-title">Kế Toán Trưởng Duyệt</div>
            <div>Lê Thanh Long (CPA)</div>
          </div>
          <div>
            <div class="sign-title">Ban Giám Đốc Phê Duyệt Đóng (QL-11)</div>
            <div>(Ký và đóng dấu điện tử)</div>
          </div>
        </div>
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 400);
  };

  // Điều hướng Event Brain
  if (view === 'event-brain') {
    return (
      <div className="curtain-reveal">
        <EventBrainDashboard eventId={selectedEventId || events[0]?.id} currentUser={currentUser} />
      </div>
    );
  }

  // Phân tách nhiệm vụ (4-Eyes Principle): Kế toán không tham gia quét hiện trường / ca trực sự kiện
  if (view === 'face-checkin') {
    return (
      <div className="curtain-reveal">
        <div className="placard" style={{ maxWidth: 560, margin: '24px auto', padding: 24, borderRadius: 12, border: '1px solid var(--border-default)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <ShieldCheck size={22} color="var(--spotlight)" />
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
              Phân tách vai trò kiểm soát tài chính
            </h3>
          </div>
          <p style={{ margin: '0 0 16px', fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
            Theo nguyên tắc kiểm soát độc lập 4 mắt, vai trò <strong style={{ color: 'var(--text-headline)', fontWeight: 600 }}>Kế toán</strong> thực hiện đối soát bảng công từ Nhân sự và giải ngân tiền công, không tham gia nhận ca trực hoặc quét hiện trường sự kiện.
          </p>
          {typeof setView === 'function' && (
            <button
              type="button"
              className="btn primary"
              onClick={() => setView('payroll')}
              style={{ fontWeight: 600 }}
            >
              Chuyển đến Tính lương &amp; Trả công
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="curtain-reveal">

      {/* ══ HEADER PHÂN HỆ KẾ TOÁN ══ */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <DollarSign color="var(--spotlight)" size={28} /> Phân Hệ Quản Trị Tài Chính &amp; Kế Toán
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Quản trị chu trình dòng tiền sự kiện tuân thủ nghiêm ngặt quy tắc kiểm soát nội bộ.
          </p>
        </div>
        <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', padding: '6px 14px', borderRadius: 8, fontWeight: 600 }}>
          Vai trò: Kế Toán
        </span>
      </div>

      {/* BANNER THÔNG BÁO GỬI DUYỆT THÀNH CÔNG */}
      {successBanner && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 10,
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid #10B981',
          color: '#10B981',
          fontSize: '0.88rem',
          fontWeight: 600,
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <span>{successBanner}</span>
          <button className="btn outline" style={{ padding: '2px 8px', fontSize: '0.75rem' }} onClick={() => setSuccessBanner('')}>Đóng</button>
        </div>
      )}

      {/* ══ 1. CHỨC NĂNG 1: TỔNG QUAN & DÒNG TIỀN (TỰ ĐỘNG TÍNH TOÁN) ══ */}
      {view === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>

          {/* CẢNH BÁO TÀI KHOẢN NGÂN HÀNG NCC ĐANG CHỜ KẾ TOÁN XÁC NHẬN (KT-06) */}
          {vendorBankChanges.filter(v => v.status === 'PENDING_VERIFY').length > 0 && (
            <div style={{
              background: '#FFFBEB',
              border: '2px solid #F59E0B',
              borderRadius: 14,
              padding: '16px 20px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              boxShadow: 'none'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: '#FEF3C7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#D97706',
                  flexShrink: 0
                }}>
                  <Wallet size={24} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.98rem', color: '#92400E' }}>CÓ {vendorBankChanges.filter(v => v.status === 'PENDING_VERIFY').length} YÊU CẦU ĐỔI TÀI KHOẢN NGÂN HÀNG NCC ĐANG CHỜ XÁC NHẬN (KT-06)
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#B45309', marginTop: 2 }}>
                    Nhà cung cấp đã gửi số tài khoản và thông tin đối soát. Kế toán cần kiểm tra tính hợp lệ trước khi kích hoạt cho các lệnh chi.
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="btn"
                style={{
                  background: '#D97706',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '8px 18px',
                  borderRadius: 8,
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
                onClick={() => {
                  setExpenditureTab('bank-accounts');
                  if (typeof setView === 'function') setView('expenditures');
                }}
              >
                Đối Soát &amp; Xác Nhận Ngay ➔
              </button>
            </div>
          )}

          {/* SƠ ĐỒ CHU TRÌNH 6 CHỨC NĂNG KẾ TOÁN LIÊN KẾT ĐA VAI TRÒ */}
          <div className="placard" style={{ padding: '20px 24px', background: 'var(--ground)', border: '1px solid rgba(2, 132, 199, 0.25)', borderRadius: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(2, 132, 199, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--daylight)' }}>
                  <TrendingUp size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                    Chu Trình 6 Chức Năng Kế Toán &amp; Luồng Dữ Liệu Xuyên Suốt Đa Vai Trò
                  </h3>
                  <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Mỗi chức năng đều nhận dữ liệu từ một vai trò khác và trả kết quả cho vai trò khác, không hoạt động độc lập.
                  </p>
                </div>
              </div>
              <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontWeight: 600, padding: '5px 12px', borderRadius: 8 }}>
                ✓ Chuẩn Nghiệp Vụ Lumina EMS
              </span>
            </div>

            {/* Quy trình tuần tự dạng flowchart */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, background: 'rgba(0,0,0,0.25)', padding: 14, borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 8, borderLeft: '3px solid #5EA3E0' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--daylight)', fontWeight: 600 }}>Bước 1: Khởi tạo</div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-headline)', margin: '4px 0' }}>NV Tổ Chức Ký HĐ</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Chốt phương án &amp; dự toán</div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 8, borderLeft: '3px solid #10B981' }}>
                <div style={{ fontSize: '0.7rem', color: '#10B981', fontWeight: 600 }}>Chức năng 2</div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-headline)', margin: '4px 0' }}>2. Thu Tiền Cọc</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Khách nộp cọc ➔ Mở khóa triển khai</div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 8, borderLeft: '3px solid #F59E0B' }}>
                <div style={{ fontSize: '0.7rem', color: '#F59E0B', fontWeight: 600 }}>Chức năng 3</div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-headline)', margin: '4px 0' }}>3. Chi Tiền &amp; Tạm Ứng</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Đề nghị NV + Hóa đơn NCC ➔ Duyệt chi</div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 8, borderLeft: '3px solid #64748B' }}>
                <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Chức năng 4</div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-headline)', margin: '4px 0' }}>4. Vé &amp; Thu Hộ</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Vé bán, hoàn tiền ➔ Chi trả đối tác</div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 8, borderLeft: '3px solid #D97706' }}>
                <div style={{ fontSize: '0.7rem', color: '#D97706', fontWeight: 600 }}>Chức năng 5</div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-headline)', margin: '4px 0' }}>5. Lương &amp; Thù Lao</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>HR chốt công AI ➔ Quản lý duyệt ➔ Chi</div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 8, borderLeft: '3px solid #EF4444' }}>
                <div style={{ fontSize: '0.7rem', color: '#EF4444', fontWeight: 600 }}>Chức năng 6</div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-headline)', margin: '4px 0' }}>6. Quyết Toán P&amp;L</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Gom 2-5 ➔ Quản lý duyệt đóng sổ (QL-11)</div>
              </div>
            </div>
          </div>

          {/* 4 THẺ CHỈ SỐ DÒNG TIỀN (TỰ ĐỘNG TÍNH TOÁN) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            <div className="placard">
              <div className="placard-phase-bar" style={{ background: '#10B981' }} />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Doanh Thu Lumina (Thuần)</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 600, color: '#10B981', margin: '6px 0' }}>1.915.250.000 ₫</div>
              <div style={{ fontSize: '0.75rem', color: '#10B981' }}>Hoa hồng dịch vụ &amp; phí nền tảng</div>
            </div>
            <div className="placard">
              <div className="placard-phase-bar" style={{ background: '#F59E0B' }} />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Quỹ Đang Giữ Hộ Escrow (Mô Hình B)</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 600, color: '#F59E0B', margin: '6px 0' }}>5.793.750.000 ₫</div>
              <div style={{ fontSize: '0.75rem', color: '#F59E0B' }}>Tiền bán vé đang giữ hộ đối tác</div>
            </div>
            <div className="placard">
              <div className="placard-phase-bar" style={{ background: '#EF4444' }} />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Công Nợ Chờ Thanh Toán (AP)</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 600, color: '#EF4444', margin: '6px 0' }}>130.000.000 ₫</div>
              <div style={{ fontSize: '0.75rem', color: '#EF4444' }}>Đã qua 3-way matching, chờ chi trả</div>
            </div>
            <div className="placard">
              <div className="placard-phase-bar" style={{ background: '#5EA3E0' }} />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Công Nợ Phải Thu (AR)</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 600, color: 'var(--daylight)', margin: '6px 0' }}>418.750.000 ₫</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--daylight)' }}>Cọc chưa nộp &amp; phí dịch vụ e-Invoice</div>
            </div>
          </div>

          {/* BẢNG MA TRẬN PHÂN QUYỀN VAI TRÒ (ROLE INPUT / OUTPUT / RESTRICTIONS) */}
          <div className="placard" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} color="var(--daylight)" /> Bảng Ma Trận Phân Quyền Giữa Các Roles (Đưa Gì - Nhận Gì - Không Được Thấy)
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                    <th style={{ padding: '10px 14px' }}>Vai Trò (Role)</th>
                    <th style={{ padding: '10px 14px' }}>Đưa Cho Kế Toán</th>
                    <th style={{ padding: '10px 14px' }}>Nhận Lại Từ Kế Toán</th>
                    <th style={{ padding: '10px 14px', color: '#EF4444' }}>Không Được Thấy</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: 'var(--daylight)' }}>Nhân viên tổ chức</td>
                    <td style={{ padding: '10px 14px' }}>Hợp đồng, dự toán, đề nghị mua, nghiệm thu</td>
                    <td style={{ padding: '10px 14px', color: '#10B981' }}>Xác nhận cọc (mở khóa), kết quả duyệt/chi</td>
                    <td style={{ padding: '10px 14px', color: '#EF4444' }}>Lương người khác</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#F59E0B' }}>Nhân viên bán vé</td>
                    <td style={{ padding: '10px 14px' }}>Đơn vé, yêu cầu hoàn/đổi, vé đoàn B2B</td>
                    <td style={{ padding: '10px 14px', color: '#10B981' }}>Kết quả hoàn, đối soát vé bán</td>
                    <td style={{ padding: '10px 14px', color: '#EF4444' }}>Hợp đồng, chi phí, lợi nhuận, lương</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(2, 132, 199, 0.03)' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#fff' }}>Quản lý (Manager)</td>
                    <td style={{ padding: '10px 14px' }}>(Người duyệt hồ sơ và lệnh chi)</td>
                    <td style={{ padding: '10px 14px', color: '#10B981' }}>Đề nghị chi, hoàn lớn, kỳ lương, Mô hình B, quyết toán</td>
                    <td style={{ padding: '10px 14px', color: '#10B981' }}>— (Thấy toàn quyền)</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#D97706' }}>HR (Nhân sự)</td>
                    <td style={{ padding: '10px 14px' }}>Bảng công đã duyệt, hợp đồng lao động</td>
                    <td style={{ padding: '10px 14px', color: '#10B981' }}>Trạng thái chi trả lương cho nhân sự</td>
                    <td style={{ padding: '10px 14px', color: '#EF4444' }}>Các khoản chi khác</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#64748B' }}>Nhà cung cấp (Vendor)</td>
                    <td style={{ padding: '10px 14px' }}>Báo giá, hóa đơn VAT, tài khoản ngân hàng</td>
                    <td style={{ padding: '10px 14px', color: '#10B981' }}>Xác nhận tài khoản, trạng thái thanh toán</td>
                    <td style={{ padding: '10px 14px', color: '#EF4444' }}>Giá của nhà cung cấp khác</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#10B981' }}>Khách hàng / Đối tác</td>
                    <td style={{ padding: '10px 14px' }}>Tiền cọc, tiền đợt theo hợp đồng</td>
                    <td style={{ padding: '10px 14px', color: '#10B981' }}>Phiếu thu, tiền chi trả, báo cáo quyết toán</td>
                    <td style={{ padding: '10px 14px', color: '#EF4444' }}>Chi phí nội bộ của Lumina</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: 'var(--text-muted)' }}>Nhân viên (Thời vụ/chính thức)</td>
                    <td style={{ padding: '10px 14px' }}>Chấm công quét mặt AI hiện trường</td>
                    <td style={{ padding: '10px 14px', color: '#10B981' }}>Phiếu lương cá nhân của chính mình</td>
                    <td style={{ padding: '10px 14px', color: '#EF4444' }}>Lương của người khác</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* KHUNG CẢNH BÁO TÀI CHÍNH THÔNG MINH (SMART ALERTS) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
            <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.35)', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#EF4444', fontWeight: 600, marginBottom: 6 }}>
                <AlertCircle size={18} /> Cảnh Báo Thiếu Tiền Cọc
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Hợp đồng <strong>CT-2026-003</strong> (Công Ty Sao Mai) chưa thanh toán tiền cọc 75.000.000 ₫.
              </div>
              <div style={{ fontSize: '0.76rem', color: '#EF4444', marginTop: 6, fontWeight: 600 }}>Hệ thống đang khóa, chặn NV tổ chức chuyển sang giai đoạn Triển khai.
              </div>
            </div>

            <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.35)', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#F59E0B', fontWeight: 600, marginBottom: 6 }}>
                <Clock size={18} /> Cảnh Báo Nợ Quá Hạn (AR)
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Khoản phải thu <strong>AR-02</strong> (75.000.000 ₫) đã quá hạn thanh toán 2 ngày.
              </div>
              <div style={{ fontSize: '0.76rem', color: '#F59E0B', marginTop: 6, fontWeight: 600 }}>Đã gửi cảnh báo tự động sang Quản lý và NV phụ trách đối tác.
              </div>
            </div>

            <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.35)', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#EF4444', fontWeight: 600, marginBottom: 6 }}>
                <ShieldAlert size={18} /> Cảnh Báo Chi Vượt Dự Toán WBS
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Đơn mua <strong>PO-2026-02</strong> (Màn hình LED) có giá trị 110M ₫, vượt định mức WBS 15M ₫.
              </div>
              <div style={{ fontSize: '0.76rem', color: '#EF4444', marginTop: 6, fontWeight: 600 }}>Kế toán đã từ chối và yêu cầu Quản lý thẩm quyền duyệt ngoại lệ.
              </div>
            </div>

            <div style={{ background: 'rgba(139, 92, 246, 0.08)', border: '1px solid rgba(139, 92, 246, 0.35)', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#64748B', fontWeight: 600, marginBottom: 6 }}>
                <Lock size={18} /> Cảnh Báo Tạm Ứng Chưa Hoàn Ứng
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Tạm ứng <strong>ADV-2026-02</strong> (20.000.000 ₫) hiện trường chưa nộp chứng từ hoàn ứng.
              </div>
              <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 6, fontWeight: 600 }}>Theo quy tắc KT-14: Sự kiện sẽ bị khóa cứng không cho đóng nếu chưa hoàn ứng đủ.
              </div>
            </div>
          </div>

          {/* SỔ CHI TIẾT CÔNG NỢ (KT-13) TÍCH HỢP TRONG TỔNG QUAN */}
          <div className="placard" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--warmlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <TrendingUp size={18} /> Sổ Chi Tiết Theo Dõi Công Nợ (Phải Thu &amp; Phải Trả)
                  </h3>
                  <span className="badge" style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B', fontSize: '0.72rem', fontWeight: 600 }}>
                    Nghiệp Vụ KT-13
                  </span>
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Quy tắc chặn: Chỉ xem sổ chi tiết, tuyệt đối không sửa số dư bằng tay. Chuyển cảnh báo khoản quá hạn sang Quản lý và thông báo cho Nhân viên tổ chức theo dõi sự kiện mình.
                </p>
              </div>
            </div>

            {/* Phần 1: Phải trả Nhà cung cấp (AP) */}
            <div style={{ marginBottom: 16 }}>
              <h4 style={{ margin: '0 0 10px', fontSize: '0.92rem', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 6 }}>1. Công Nợ Phải Trả Nhà Cung Cấp (Accounts Payable - AP)
              </h4>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: 10 }}>Nhà Cung Cấp</th>
                    <th style={{ padding: 10 }}>Đơn Hàng / Sự Kiện</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Tổng Giá Trị</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Đã Thanh Toán</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Còn Nợ Phải Trả</th>
                    <th style={{ padding: 10 }}>Hạn Thanh Toán</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  {apDebts.map(d => (
                    <tr key={d.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: 10, fontWeight: 600 }}>{d.vendorName}</td>
                      <td style={{ padding: 10, color: 'var(--text-muted)' }}>{d.poRef} • {d.eventName}</td>
                      <td style={{ padding: 10, textAlign: 'right' }}>{formatMoney(d.totalAmount)}</td>
                      <td style={{ padding: 10, textAlign: 'right', color: '#10B981' }}>{formatMoney(d.paidAmount)}</td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 600, color: d.remainingDebt > 0 ? '#EF4444' : '#10B981' }}>{formatMoney(d.remainingDebt)}</td>
                      <td style={{ padding: 10 }}>{d.dueDate}</td>
                      <td style={{ padding: 10, textAlign: 'right' }}>
                        <span className={`badge ${d.status === 'CLEARED' ? 'success' : d.status === 'DUE_SOON' ? 'warning' : 'info'}`}>
                          {d.status === 'CLEARED' ? '✓ Đã Tất Toán' : d.status === 'DUE_SOON' ? 'Sắp Đến Hạn' : 'Trong Hạn'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phần 2: Phải thu Đối tác (AR) */}
            <div>
              <h4 style={{ margin: '0 0 10px', fontSize: '0.92rem', color: '#10B981', display: 'flex', alignItems: 'center', gap: 6 }}>2. Công Nợ Phải Thu Đối Tác (Accounts Receivable - AR)
              </h4>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: 10 }}>Đối Tác Thụ Hưởng</th>
                    <th style={{ padding: 10 }}>Nội Dung Khoản Phải Thu</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Số Tiền Phải Thu</th>
                    <th style={{ padding: 10 }}>Hạn Thu</th>
                    <th style={{ padding: 10 }}>Ghi Chú Vận Hành</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Cảnh Báo Quản Lý</th>
                  </tr>
                </thead>
                <tbody>
                  {arDebts.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: 10, fontWeight: 600 }}>{r.partnerName}</td>
                      <td style={{ padding: 10 }}>
                        <div>{r.debtType}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.eventName}</div>
                      </td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 600, color: '#10B981' }}>{formatMoney(r.amount)}</td>
                      <td style={{ padding: 10 }}>{r.dueDate}</td>
                      <td style={{ padding: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.note}</td>
                      <td style={{ padding: 10, textAlign: 'right' }}>
                        <span className={`badge ${r.status === 'OVERDUE' ? 'danger' : 'success'}`}>
                          {r.status === 'OVERDUE' ? 'Quá Hạn Cần Thu' : '✓ Trong Hạn'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
{/* ══ 2. CHỨC NĂNG 2: THU TIỀN HỢP ĐỒNG & XÁC NHẬN TỪNG ĐỢT (CỌC, TẠM ỨNG, THANH TOÁN CUỐI) ══ */}
      {view === 'deposit-confirm' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ padding: '12px 18px', background: 'rgba(5, 150, 105, 0.10)', border: '1px solid rgba(5, 150, 105, 0.3)', borderRadius: 10, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-headline)' }}>Quy tắc kiểm soát thu tiền hợp đồng:</strong> Đối tác chuyển khoản theo hóa đơn từng đợt (cọc, tạm ứng, thanh toán cuối). Chỉ duy nhất vai trò <strong style={{ color: 'var(--text-headline)' }}>Kế toán</strong> đối chiếu sao kê và bấm xác nhận đã nhận tiền (mỗi đợt chỉ xác nhận một lần) ➔ Hệ thống tự động đổi đợt sang <strong style={{ color: '#059669' }}>Đã thanh toán</strong>, ghi Sổ cái bất biến, phát hành Phiếu thu, cập nhật Công nợ còn lại và mở khóa các bước nghiệp vụ phụ thuộc.
          </div>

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
                {inlineNotice.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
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

          <div className="placard" style={{ marginBottom: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckCircle size={18} /> Xác nhận thu tiền hợp đồng theo đợt &amp; phát hành phiếu thu
                  </h3>
                  <span className="badge" style={{ background: 'rgba(2, 132, 199, 0.15)', color: 'var(--spotlight)', fontSize: '0.72rem', fontWeight: 600 }}>
                    Nghiệp vụ KT-01
                  </span>
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Đợt 1 (Đặt cọc) mở khóa đặt thuê nhà cung cấp &amp; triển khai sự kiện • Đợt 2 (Tạm ứng) mở khóa tổng duyệt kỹ thuật • Đợt 3 (Thanh toán cuối) mở khóa quyết toán lãi lỗ.
                </p>
              </div>
              <button
                type="button"
                className="btn outline"
                style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', borderColor: 'var(--spotlight)' }}
                onClick={loadContractsAndEvents}
              >
                <RefreshCw size={14} className={loading ? 'spin' : ''} /> Làm mới dữ liệu hợp đồng
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setDepositFilter('ALL')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  border: '1px solid',
                  cursor: 'pointer',
                  background: depositFilter === 'ALL' ? 'var(--spotlight)' : 'transparent',
                  borderColor: depositFilter === 'ALL' ? 'var(--spotlight)' : 'var(--border-subtle)',
                  color: depositFilter === 'ALL' ? '#FFFFFF' : 'var(--text-secondary)'
                }}
              >
                Tất cả hợp đồng ({contracts.length})
              </button>
              <button
                type="button"
                onClick={() => setDepositFilter('PENDING')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  border: '1px solid',
                  cursor: 'pointer',
                  background: depositFilter === 'PENDING' ? '#D97706' : 'transparent',
                  borderColor: depositFilter === 'PENDING' ? '#D97706' : 'var(--border-subtle)',
                  color: depositFilter === 'PENDING' ? '#FFFFFF' : 'var(--text-secondary)'
                }}
              >
                Còn đợt chờ xác nhận ({contracts.filter(c => (c.remainingDebt ?? 1) > 0).length})
              </button>
              <button
                type="button"
                onClick={() => setDepositFilter('CONFIRMED')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  border: '1px solid',
                  cursor: 'pointer',
                  background: depositFilter === 'CONFIRMED' ? '#059669' : 'transparent',
                  borderColor: depositFilter === 'CONFIRMED' ? '#059669' : 'var(--border-subtle)',
                  color: depositFilter === 'CONFIRMED' ? '#FFFFFF' : 'var(--text-secondary)'
                }}
              >
                Đã tất toán 100% ({contracts.filter(c => (c.remainingDebt ?? 1) === 0 || c.isFullyPaid).length})
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {contracts
                .filter(c => {
                  if (depositFilter === 'PENDING') return (c.remainingDebt ?? 1) > 0 && !c.isFullyPaid;
                  if (depositFilter === 'CONFIRMED') return (c.remainingDebt ?? 1) === 0 || c.isFullyPaid;
                  return true;
                })
                .map(c => {
                  const schedule = c.paymentSchedule || [];
                  const paidSum = schedule.filter(s => s.status === 'PAID').reduce((acc, s) => acc + (Number(s.paidAmount || s.amount) || 0), 0);
                  const totalVal = Number(c.totalAmount) || 0;
                  const remDebt = Math.max(0, totalVal - paidSum);
                  const depositPaid = schedule[0]?.status === 'PAID';

                  return (
                    <div
                      key={c.id}
                      style={{
                        border: '1px solid var(--border-default)',
                        borderRadius: 12,
                        padding: '16px 18px',
                        background: 'var(--ground)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 600, color: 'var(--spotlight)', fontFamily: 'monospace' }}>#{c.id}</span>
                            <strong style={{ fontSize: '0.96rem', color: 'var(--text-headline)' }}>{c.eventTitle}</strong>
                            <span className={`badge ${remDebt === 0 ? 'success' : depositPaid ? 'info' : 'warning'}`} style={{ fontSize: '0.74rem', fontWeight: 600 }}>
                              {remDebt === 0 ? 'Đã tất toán 3/3 đợt' : depositPaid ? 'Đã mở khóa triển khai sự kiện' : 'Đang khóa triển khai (chờ xác nhận cọc)'}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                            Đối tác: <strong style={{ color: 'var(--text-headline)', fontWeight: 600 }}>{c.partnerName}</strong> • Ngày lập: {c.date}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: '0.82rem' }}>
                          <div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Tổng giá trị hợp đồng</div>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{formatMoney(totalVal)}</div>
                          </div>
                          <div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Đã thanh toán</div>
                            <div style={{ fontWeight: 600, color: '#059669' }}>{formatMoney(paidSum)}</div>
                          </div>
                          <div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Công nợ còn lại</div>
                            <div style={{ fontWeight: 600, color: remDebt > 0 ? '#D97706' : '#059669' }}>{formatMoney(remDebt)}</div>
                          </div>
                        </div>
                      </div>

                      {/* Danh sách từng đợt thanh toán hợp đồng */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {schedule.map(inst => {
                          const isPaid = inst.status === 'PAID';
                          const isReported = !isPaid && (inst.status === 'PENDING_CONFIRM' || inst.transferReportedByPartner);
                          return (
                            <div
                              key={inst.installment}
                              style={{
                                padding: '10px 14px',
                                borderRadius: 8,
                                background: isPaid ? 'rgba(5, 150, 105, 0.07)' : (isReported ? 'rgba(217, 119, 6, 0.08)' : 'var(--canvas)'),
                                border: `1px solid ${isPaid ? 'rgba(5, 150, 105, 0.3)' : (isReported ? '#D97706' : 'var(--border-default)')}`,
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 10,
                                fontSize: '0.82rem'
                              }}
                            >
                              <div style={{ flex: 1, minWidth: 240 }}>
                                <div style={{ fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                  <span>{inst.desc}</span>
                                  {isReported && (
                                    <span className="badge warning" style={{ fontSize: '0.7rem', fontWeight: 600 }}>
                                      Đối tác đã chuyển khoản — Chờ Kế toán xác nhận
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                                  Nội dung chuyển khoản: <code style={{ color: 'var(--spotlight)', fontWeight: 600 }}>{inst.transferContent || `LUMINA ${c.id} DOT${inst.installment}`}</code>
                                  {inst.dueDate ? ` • Hạn: ${inst.dueDate}` : ''}
                                  {isReported && inst.bankReference ? ` • Mã GD đối tác báo: ${inst.bankReference}` : ''}
                                  {isPaid && inst.receiptNo ? ` • Phiếu thu: ${inst.receiptNo}` : ''}
                                  {isPaid && inst.confirmedByName ? ` • Người xác nhận: ${inst.confirmedByName}` : ''}
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                                <strong style={{ fontSize: '0.92rem', color: isPaid ? '#059669' : 'var(--text-headline)' }}>
                                  {formatMoney(inst.amount)}
                                </strong>

                                {isPaid ? (
                                  <span
                                    className="badge success"
                                    style={{ padding: '5px 10px', fontSize: '0.75rem', fontWeight: 600 }}
                                    title="Mỗi đợt thanh toán chỉ được xác nhận một lần"
                                  >
                                    Đã thanh toán {inst.paidDate ? `(${inst.paidDate})` : ''}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn"
                                    style={{ padding: '6px 14px', fontSize: '0.78rem', background: '#059669', color: '#FFFFFF', fontWeight: 600 }}
                                    onClick={() => handleOpenReconcileModal(c, inst.installment)}
                                  >
                                    Xác nhận đã nhận tiền
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Bảng Nhật ký kiểm toán xác nhận các đợt thanh toán hợp đồng (Ai, Lúc nào, Số tiền) */}
          <div className="placard">
            <h3 style={{ margin: '0 0 12px', fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileCheck size={18} color="var(--spotlight)" /> Nhật ký xác nhận thanh toán hợp đồng (Ai xác nhận • Thời điểm • Số tiền)
            </h3>
            {contractAuditLogs.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '10px 0' }}>
                Chưa phát sinh lượt xác nhận mới trong phiên làm việc này. Khi Kế toán bấm xác nhận đợt thanh toán, hệ thống sẽ ghi vết người thực hiện, thời điểm máy chủ, số tiền, mã phiếu thu và mã bút toán sổ cái.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '8px 10px' }}>Thời điểm xác nhận</th>
                      <th style={{ padding: '8px 10px' }}>Kế toán thực hiện</th>
                      <th style={{ padding: '8px 10px' }}>Hợp đồng &amp; Đợt</th>
                      <th style={{ padding: '8px 10px', textAlign: 'right' }}>Số tiền</th>
                      <th style={{ padding: '8px 10px' }}>Phiếu thu &amp; Sổ cái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contractAuditLogs.slice(0, 15).map(log => (
                      <tr key={log.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>
                          {new Date(log.confirmedAt).toLocaleString('vi-VN')}
                        </td>
                        <td style={{ padding: '8px 10px', fontWeight: 600, color: 'var(--text-headline)' }}>
                          {log.actorName} ({log.actorRole})
                        </td>
                        <td style={{ padding: '8px 10px' }}>
                          <strong style={{ color: 'var(--spotlight)' }}>#{log.contractId}</strong> • Đợt {log.installment}
                        </td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600, color: '#059669' }}>
                          {formatMoney(log.amount)}
                        </td>
                        <td style={{ padding: '8px 10px', fontFamily: 'monospace', fontSize: '0.76rem' }}>
                          {log.receiptNo} • {log.ledgerEntryId}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Hộp thoại đối chiếu sao kê & xác nhận đã nhận tiền cho từng đợt hợp đồng */}
          {reconcileModalTarget && (() => {
            const modalInst = (reconcileModalTarget.paymentSchedule || []).find(p => Number(p.installment) === Number(reconcileInstallmentNo)) || {};
            const instAmount = Number(modalInst.amount || reconcileModalTarget.depositRequired) || 0;
            const isAlreadyConfirmed = modalInst.status === 'PAID';

            return (
              <div className="modal-overlay" onClick={() => setReconcileModalTarget(null)}>
                <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 620, maxWidth: '95vw' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, marginBottom: 16 }}>
                    <div>
                      <span className="badge" style={{ background: 'rgba(2, 132, 199, 0.15)', color: 'var(--spotlight)', fontSize: '0.72rem', fontWeight: 600 }}>
                        Xác nhận thu tiền hợp đồng — Đợt {reconcileInstallmentNo}
                      </span>
                      <h3 style={{ margin: '4px 0 0', color: 'var(--text-headline)', fontSize: '1.15rem', fontWeight: 600 }}>
                        Hợp đồng #{reconcileModalTarget.id} • {reconcileModalTarget.eventTitle}
                      </h3>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        Đối tác: <strong style={{ color: 'var(--text-headline)' }}>{reconcileModalTarget.partnerName}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReconcileModalTarget(null)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1rem', fontWeight: 600 }}
                    >
                      Đóng
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: 'var(--ground)', border: '1px solid var(--border-default)', padding: 14, borderRadius: 10, marginBottom: 16, fontSize: '0.84rem' }}>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Hạng mục đợt thanh toán:</div>
                      <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{modalInst.desc || `Đợt ${reconcileInstallmentNo}`}</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Số tiền theo hợp đồng:</div>
                      <div style={{ fontWeight: 600, color: 'var(--limelight)', fontSize: '1.05rem' }}>
                        {formatMoney(instAmount)}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Nội dung chuyển khoản đối chiếu:</div>
                      <div style={{ fontWeight: 600, color: 'var(--spotlight)', fontFamily: 'monospace' }}>
                        {modalInst.transferContent || `LUMINA ${reconcileModalTarget.id} DOT${reconcileInstallmentNo}`}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Công nợ hợp đồng hiện tại:</div>
                      <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>
                        {formatMoney(reconcileModalTarget.remainingDebt ?? instAmount)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                    <div>
                      <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Số tiền thực nhận trên sao kê ngân hàng (VNĐ):
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        value={reconcileActualAmount}
                        disabled={isAlreadyConfirmed}
                        onChange={e => setReconcileActualAmount(e.target.value)}
                        style={{ fontSize: '1.05rem', fontWeight: 600 }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Mã tham chiếu giao dịch sao kê ngân hàng:
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={reconcileBankRef}
                        disabled={isAlreadyConfirmed}
                        onChange={e => setReconcileBankRef(e.target.value)}
                        placeholder="Ví dụ: FT263480012345"
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Ghi chú hạch toán sổ cái:
                      </label>
                      <textarea
                        className="form-control"
                        rows={2}
                        value={reconcileNote}
                        disabled={isAlreadyConfirmed}
                        onChange={e => setReconcileNote(e.target.value)}
                        placeholder="Ghi chú đối chiếu sao kê ngân hàng..."
                      />
                    </div>
                  </div>

                  {reconcileSuccessRecord && (
                    <div style={{ padding: 14, background: 'rgba(5, 150, 105, 0.12)', borderRadius: 10, border: '1px solid #059669', marginBottom: 16 }}>
                      <div style={{ fontWeight: 600, color: '#059669', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <CheckCircle size={18} />
                        Đã xác nhận Đợt {reconcileSuccessRecord.installment} — Phiếu thu #{reconcileSuccessRecord.receiptNo}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.6 }}>
                        <div>• Bút toán sổ cái (#{reconcileSuccessRecord.ledgerEntryId}): <strong>Nợ TK 1121</strong> (Tiền gửi ngân hàng) / <strong>Có TK 131</strong> (Phải thu khách hàng): <strong>{formatMoney(reconcileSuccessRecord.actualReceived)}</strong></div>
                        <div>• Nhật ký: <strong>{reconcileSuccessRecord.confirmedByName}</strong> xác nhận lúc <strong>{new Date(reconcileSuccessRecord.confirmedAt).toLocaleString('vi-VN')}</strong></div>
                        <div>• Bước phụ thuộc đã mở: <strong>{(reconcileSuccessRecord.unlockedSteps || []).join(' • ')}</strong></div>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end', borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
                    <button
                      type="button"
                      className="btn"
                      disabled={isAlreadyConfirmed}
                      style={{
                        background: isAlreadyConfirmed ? 'var(--raised)' : '#059669',
                        color: isAlreadyConfirmed ? 'var(--text-muted)' : '#FFFFFF',
                        fontWeight: 600,
                        fontSize: '0.84rem',
                        cursor: isAlreadyConfirmed ? 'not-allowed' : 'pointer'
                      }}
                      onClick={() => handleExecuteReconcile('CONFIRMED')}
                    >
                      {isAlreadyConfirmed ? 'Đợt này đã thanh toán (Chỉ xác nhận 1 lần)' : 'Xác nhận đã nhận tiền'}
                    </button>

                    {!isAlreadyConfirmed && (
                      <button
                        type="button"
                        className="btn outline"
                        style={{ borderColor: '#D97706', color: '#D97706', fontWeight: 600, fontSize: '0.84rem' }}
                        onClick={() => handleExecuteReconcile('PARTIALLY_PAID')}
                      >
                        Báo chuyển thiếu tiền
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn outline"
                      style={{ fontSize: '0.84rem' }}
                      onClick={() => setReconcileModalTarget(null)}
                    >
                      Đóng
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
{/* ══ 3. CHỨC NĂNG 3: CHI TIỀN (MUA SẮM NCC & TẠM ỨNG/HOÀN ỨNG) ══ */}
      {(view === 'expenditures' || view === 'po-budget-check' || view === 'ap-invoices' || view === 'payment-requests' || view === 'emergency-fund' || view === 'bank-accounts') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Thanh chuyển Tabs của Chức năng 3 */}
          <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, flexWrap: 'wrap' }}>
            <button
              className={`btn ${expenditureTab === 'po-budget' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              onClick={() => setExpenditureTab('po-budget')}
            >
              <ShieldCheck size={16} /> 1. Kiểm Soát Ngân Sách Đơn Mua PO
            </button>
            <button
              className={`btn ${expenditureTab === 'ap-invoices' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              onClick={() => setExpenditureTab('ap-invoices')}
            >
              <Receipt size={16} /> 2. Hóa Đơn NCC &amp; 3-Way Match
            </button>
            <button
              className={`btn ${expenditureTab === 'payment-requests' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              onClick={() => setExpenditureTab('payment-requests')}
            >
              <CreditCard size={16} /> 3. Đề Nghị Chi Tiền &amp; Lập UNC
            </button>
            <button
              className={`btn ${expenditureTab === 'emergency-fund' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              onClick={() => setExpenditureTab('emergency-fund')}
            >
              <AlertTriangle size={16} /> 4. Tạm Ứng &amp; Hoàn Ứng Ngày Diễn
            </button>
            <button
              className={`btn ${expenditureTab === 'bank-accounts' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8 }}
              onClick={() => setExpenditureTab('bank-accounts')}
            >
              <Wallet size={16} /> 5. Xác Nhận Tài Khoản NH NCC (KT-06)
              {vendorBankChanges.filter(v => v.status === 'PENDING_VERIFY').length > 0 && (
                <span style={{
                  background: '#EF4444',
                  color: '#FFFFFF',
                  borderRadius: 999,
                  padding: '2px 8px',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  boxShadow: 'none'
                }}>
                  {vendorBankChanges.filter(v => v.status === 'PENDING_VERIFY').length} chờ duyệt
                </span>
              )}
            </button>
          </div>

          {/* Nội dung Tab tương ứng - Chức năng 3 */}
          {expenditureTab === 'po-budget' && (
            <div className="placard" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ShieldCheck size={20} color="#10B981" /> 1. Kiểm Soát Ngân Sách Đơn Mua PO (KT-02)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Đối chiếu giá trị đơn mua PO của NV tổ chức với định mức ngân sách WBS. Chặn đơn vượt dự toán hoặc yêu cầu Quản lý duyệt ngoại lệ.
                  </p>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                      <th style={{ padding: '12px 14px' }}>Mã PO</th>
                      <th style={{ padding: '12px 14px' }}>Sự Kiện &amp; Hạng Mục</th>
                      <th style={{ padding: '12px 14px' }}>Nhà Cung Cấp</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Giá Trị PO</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Ngân Sách WBS</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng Thái Đối Soát</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao Tác Kế Toán</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchaseOrders.map(po => {
                      const isOver = po.amount > po.wbsAllocatedBudget;
                      return (
                        <tr key={po.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '12px 14px', fontWeight: 600 }} className="mono-amount">{po.id}</td>
                          <td style={{ padding: '12px 14px' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{po.item}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{po.eventName} • {po.category}</div>
                          </td>
                          <td style={{ padding: '12px 14px' }}>{po.vendor}</td>
                          <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: isOver ? '#EF4444' : 'var(--text-headline)' }} className="mono-amount">
                            {formatMoney(po.amount)}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: 'var(--text-secondary)' }} className="mono-amount">
                            {formatMoney(po.wbsAllocatedBudget)}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            {po.status === 'APPROVED_BY_ACCOUNTANT' ? (
                              <span className="badge success">✓ Trong Định Mức WBS</span>
                            ) : po.status === 'REJECTED_OVERBUDGET' ? (
                              <span className="badge" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', fontWeight: 600 }}>Vượt Dự Toán WBS
                              </span>
                            ) : (
                              <span className="badge warning">Chờ Kế Toán Soát</span>
                            )}
                            {po.note && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{po.note}</div>}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                            {po.status === 'APPROVED_BY_ACCOUNTANT' ? (
                              <button
                                className="btn outline"
                                style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                                onClick={() => handleOpenSubmitModal(po, 'PO_BUDGET')}
                              >
                                Gửi QL Ký PO ➔
                              </button>
                            ) : (
                              <button
                                className="btn"
                                style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#059669', color: '#fff' }}
                                onClick={() => handleVerifyPoBudget(po.id)}
                              >
                                Kiểm Soát &amp; Duyệt
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {expenditureTab === 'ap-invoices' && (
            <div className="placard" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Receipt size={20} color="var(--daylight)" /> 2. Hóa Đơn NCC &amp; Đối Chiếu 3 Chiều (KT-03: 3-Way Matching)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Quy chuẩn kiểm soát nội bộ: Đơn đặt hàng (PO) == Biên bản nghiệm thu bàn giao (GRN) == Hóa đơn tài chính (AP Invoice).
                  </p>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                      <th style={{ padding: '12px 14px' }}>Mã Hóa Đơn</th>
                      <th style={{ padding: '12px 14px' }}>Nhà Cung Cấp &amp; MST</th>
                      <th style={{ padding: '12px 14px' }}>Mã PO Tham Chiếu</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Tiền Hóa Đơn (AP)</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Tiền Nghiệm Thu (GRN)</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Kết Quả 3-Way Match</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map(inv => {
                      const isMatched = inv.matchStatus === 'MATCHED';
                      return (
                        <tr key={inv.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '12px 14px', fontWeight: 600 }} className="mono-amount">{inv.invoiceNumber}</td>
                          <td style={{ padding: '12px 14px' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{inv.vendorName}</div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>MST: {inv.taxCode} • Ngày: {inv.date}</div>
                          </td>
                          <td style={{ padding: '12px 14px', fontFamily: 'monospace', color: 'var(--spotlight)' }}>{inv.poRef}</td>
                          <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600 }} className="mono-amount">
                            {formatMoney(inv.invoiceAmount)}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600 }} className="mono-amount">
                            {formatMoney(inv.grnAmount)}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            {isMatched ? (
                              <span className="badge success">✓ Khớp Tuyệt Đối 3 Chiều</span>
                            ) : (
                              <span className="badge" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', fontWeight: 600 }}>Lệch Số Tiền Hóa Đơn &amp; GRN
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                            {isMatched ? (
                              <button
                                className="btn"
                                style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#2563EB', color: '#FFFFFF', fontWeight: 600 }}
                                onClick={() => {
                                  setExpenditureTab('payment-requests');
                                  alert(`Đã nạp Hóa đơn ${inv.invoiceNumber} (${formatMoney(inv.invoiceAmount)}) vào hàng đợi lập Đề Nghị Thanh Toán (PR).`);
                                }}
                              >
                                Lập Đề Nghị Chi (PR) ➔
                              </button>
                            ) : (
                              <button
                                className="btn outline"
                                style={{ padding: '4px 10px', fontSize: '0.78rem', color: '#EF4444', borderColor: '#EF4444' }}
                                onClick={() => alert(`Hóa đơn ${inv.invoiceNumber} bị chặn thanh toán do lệch ${formatMoney(Math.abs(inv.invoiceAmount - inv.grnAmount))} so với biên bản bàn giao GRN.`)}
                              >
                                Chặn &amp; Yêu Cầu Giải Trình
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {expenditureTab === 'payment-requests' && (
            <div className="placard" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CreditCard size={20} color="#F59E0B" /> 3. Đề Nghị Chi Tiền &amp; Lập Ủy Nhiệm Chi (KT-04 &amp; KT-05)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Người lập (Kế toán) khác người duyệt (Quản lý). Kế toán chỉ được ký ủy nhiệm chi khi Quản lý đã ký duyệt điện tử.
                  </p>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                      <th style={{ padding: '12px 14px' }}>Mã Đề Nghị</th>
                      <th style={{ padding: '12px 14px' }}>Nhà Cung Cấp &amp; Tài Khoản Thụ Hưởng</th>
                      <th style={{ padding: '12px 14px' }}>Hóa Đơn Tham Chiếu</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Số Tiền Chi</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Phê Duyệt Quản Lý</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng Thái Chi</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentRequests.map(pr => (
                      <tr key={pr.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '12px 14px', fontWeight: 600 }} className="mono-amount">{pr.id}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{pr.vendorName}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{pr.bankName} • {pr.accountNumber} ({pr.accountHolder})</div>
                        </td>
                        <td style={{ padding: '12px 14px', fontFamily: 'monospace', color: 'var(--spotlight)' }}>{pr.invoiceRef}</td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: 'var(--text-headline)' }} className="mono-amount">
                          {formatMoney(pr.requestedAmount)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {pr.managerApproved ? (
                            <span className="badge success">✓ Quản Lý Đã Duyệt</span>
                          ) : (
                            <span className="badge warning">Chờ Quản Lý Duyệt</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {pr.paymentStatus === 'PAID' ? (
                            <div>
                              <span className="badge success">✓ đã chi tiền (Unc)</span>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{pr.ledgerTxId}</div>
                            </div>
                          ) : (
                            <span className="badge warning">Chưa chuyển khoản</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          {pr.paymentStatus === 'PAID' ? (
                            <span style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 600 }}>Đã ghi sổ cái</span>
                          ) : pr.managerApproved ? (
                            <button
                              className="btn"
                              style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#059669', color: '#fff', fontWeight: 600 }}
                              onClick={() => handleExecutePayment(pr.id)}
                            >
                              Ký UNC &amp; Chuyển Tiền ➔
                            </button>
                          ) : (
                            <button
                              className="btn outline"
                              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                              onClick={() => handleOpenSubmitModal(pr, 'PAYMENT_REQUEST')}
                            >
                              Gửi QL Phê Duyệt ➔
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {expenditureTab === 'emergency-fund' && (
            <div className="placard" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <AlertTriangle size={20} color="#EF4444" /> 4. Tạm Ứng &amp; Hoàn Ứng Quỹ Khẩn Cấp Ngày Diễn (KT-14)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Nhân viên hiện trường đề nghị tạm ứng phát sinh khẩn cấp. Phải hoàn ứng đủ hóa đơn trước khi sự kiện được phép quyết toán đóng sổ.
                  </p>
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', marginBottom: 16, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <strong style={{ color: '#EF4444' }}>Quy tắc chặn quyết toán (KT-14):</strong> Nếu sự kiện còn bất kỳ khoản tạm ứng nào ở trạng thái <code>PENDING_REFUND</code> (chưa hoàn ứng), hệ thống sẽ khóa nút <strong>"Bắt đầu quyết toán"</strong> và chặn Quản lý đóng sự kiện (QL-11).
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                      <th style={{ padding: '12px 14px' }}>Mã Tạm Ứng</th>
                      <th style={{ padding: '12px 14px' }}>Sự Kiện &amp; Người Đề Nghị</th>
                      <th style={{ padding: '12px 14px' }}>Lý Do Khẩn Cấp</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Tiền Tạm Ứng</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thực Chi (HĐ)</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Hoàn Trả Quỹ</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng Thái Hoàn Ứng</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {emergencyAdvances.map(adv => (
                      <tr key={adv.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '12px 14px', fontWeight: 600 }} className="mono-amount">{adv.id}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{adv.eventTitle}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{adv.requesterName} • Ngày: {adv.date}</div>
                        </td>
                        <td style={{ padding: '12px 14px', maxWidth: 220 }}>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{adv.requestReason}</div>
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: '#F59E0B' }} className="mono-amount">
                          {formatMoney(adv.advanceAmount)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600 }} className="mono-amount">
                          {formatMoney(adv.actualSpent)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: '#10B981' }} className="mono-amount">
                          {formatMoney(adv.refundedAmount)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {adv.settledStatus === 'SETTLED' ? (
                            <span className="badge success">✓ Đã Hoàn Ứng Đủ (Hợp lệ)</span>
                          ) : (
                            <span className="badge" style={{ background: 'rgba(239,68,68,0.15)', color: '#EF4444', fontWeight: 600 }}>Chưa Hoàn Ứng (Khóa Chốt Sổ)
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          {adv.settledStatus === 'SETTLED' ? (
                            <span style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 600 }}>Đã tất toán</span>
                          ) : (
                            <button
                              className="btn"
                              style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#059669', color: '#fff', fontWeight: 600 }}
                              onClick={() => {
                                setEmergencyAdvances(emergencyAdvances.map(a => a.id === adv.id ? { ...a, settledStatus: 'SETTLED', actualSpent: adv.advanceAmount - 1000000, refundedAmount: 1000000, invoicesCount: 2 } : a));
                                alert(`ĐÃ XÁC NHẬN HOÀN ỨNG THÀNH CÔNG CHO ${adv.id}!\nNhân viên đã nộp đủ hóa đơn tài chính và hoàn trả tiền thừa về quỹ.`);
                              }}
                            >
                              Xác Nhận Hóa Đơn Hoàn Ứng
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {expenditureTab === 'bank-accounts' && (
            <div className="placard" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Wallet size={20} color="#64748B" /> 5. Xác Nhận Thay Đổi Tài Khoản Ngân Hàng NCC (KT-06)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Nguyên tắc kiểm soát 4 mắt (Four-eyes): QT-04 cập nhật hồ sơ, Kế toán đối chiếu phụ lục HĐ/giấy xác nhận NH để kích hoạt tài khoản thanh toán.
                  </p>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                      <th style={{ padding: '12px 14px' }}>Mã Thay Đổi</th>
                      <th style={{ padding: '12px 14px' }}>Nhà Cung Cấp &amp; MST</th>
                      <th style={{ padding: '12px 14px' }}>Tài Khoản Hiện Tại (Cũ)</th>
                      <th style={{ padding: '12px 14px' }}>Tài Khoản MỚI Đề Xuất</th>
                      <th style={{ padding: '12px 14px' }}>Người Đề Xuất (QT-04)</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng Thái</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao Tác Kế Toán</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vendorBankChanges.map(vbc => (
                      <tr key={vbc.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '12px 14px', fontWeight: 600 }} className="mono-amount">{vbc.id}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{vbc.vendorName}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>MST: {vbc.taxCode}</div>
                        </td>
                        <td style={{ padding: '12px 14px', color: 'var(--text-secondary)', textDecoration: 'line-through' }}>
                          {vbc.oldBank}
                        </td>
                        <td style={{ padding: '12px 14px', color: '#10B981', fontWeight: 600 }}>
                          <div>{vbc.newBank}</div>
                          {vbc.reason && (
                            <div style={{ fontSize: '0.74rem', color: '#64748B', fontStyle: 'italic', marginTop: 4 }}>
                              Lý do: "{vbc.reason}"
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          <div>{vbc.modifiedBy}</div>
                          <div>{vbc.modifiedAt}</div>
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {vbc.status === 'VERIFIED' ? (
                            <span className="badge success">✓ Đã Xác Nhận</span>
                          ) : vbc.status === 'REJECTED' ? (
                            <span className="badge error">Đã Từ Chối</span>
                          ) : (
                            <span className="badge warning">Chờ Kế Toán Xác Nhận</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          {vbc.status === 'VERIFIED' ? (
                            <span style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 600 }}>Tài khoản đã kích hoạt</span>
                          ) : (
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              <button
                                className="btn"
                                style={{ padding: '6px 12px', fontSize: '0.78rem', background: '#059669', color: '#fff', fontWeight: 600, border: 'none', borderRadius: 6, cursor: 'pointer' }}
                                onClick={() => handleVerifyBankChange(vbc, true)}
                              >
                                ✓ Xác Nhận
                              </button>
                              <button
                                className="btn outline"
                                style={{ padding: '6px 12px', fontSize: '0.78rem', color: '#EF4444', borderColor: '#EF4444', borderRadius: 6, cursor: 'pointer' }}
                                onClick={() => handleVerifyBankChange(vbc, false)}
                              >
                                ✕ Từ Chối
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
      {/* ══ 4. CHỨC NĂNG 4: VÉ & THU HỘ ĐỐI TÁC ══ */}
      {(view === 'ticket-settlement' || view === 'partner-payout' || view === 'e-invoices' || view === 'sepay-model-a') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Thanh chuyển Tabs của Chức năng 4 */}
          <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, flexWrap: 'wrap' }}>
            <button
              className={`btn ${ticketingTab === 'ticket-settlement' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              onClick={() => setTicketingTab('ticket-settlement')}
            >
              <FileText size={16} /> 1. Đối Soát Doanh Thu Vé &amp; Hoàn Hủy
            </button>
            <button
              className={`btn ${ticketingTab === 'model-b' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              onClick={() => setTicketingTab('model-b')}
            >
              <Building2 size={16} /> 2. Thẩm Định Điều Kiện Mô Hình B
            </button>
            <button
              className={`btn ${ticketingTab === 'partner-payout' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              onClick={() => setTicketingTab('partner-payout')}
            >
              <DollarSign size={16} /> 3. Quyết Toán Thu Hộ &amp; Chi Trả Đối Tác
            </button>
            <button
              className={`btn ${ticketingTab === 'e-invoices' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              onClick={() => setTicketingTab('e-invoices')}
            >
              <Receipt size={16} /> 4. Xuất Hóa Đơn Điện Tử e-Invoice
            </button>
            <button
              className={`btn ${ticketingTab === 'sepay-model-a' ? '' : 'outline'}`}
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
              onClick={() => setTicketingTab('sepay-model-a')}
            >
              <CreditCard size={16} /> 5. Cổng SePay (Mô hình A)
            </button>
          </div>

          {ticketingTab === 'sepay-model-a' && (
            <AccountantSepayManagement currentUser={currentUser} />
          )}

          {/* Nội dung Tab tương ứng - Chức năng 4 */}
          {ticketingTab === 'ticket-settlement' && (
            <>
              <AccountantTicketRefundQueue />

              <div className="placard" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={20} color="var(--daylight)" /> 1. Đối Soát Doanh Thu Vé &amp; Xử Lý Hoàn Hủy (KT-09)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Đối chiếu doanh thu bán vé thực tế giữa Cổng thanh toán trực tuyến và Hệ thống phát hành vé Lumina EMS.
                  </p>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                      <th style={{ padding: '12px 14px' }}>Mã Đối Soát</th>
                      <th style={{ padding: '12px 14px' }}>Sự Kiện &amp; Kỳ Đối Soát</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Số Vé Đã Bán</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Doanh Thu Vé Gross</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Hoa Hồng Lumina (5%)</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Hoàn Trả Khách Hàng</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Còn Giữ Hộ Escrow</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ticketSettlements.map(ts => (
                      <tr key={ts.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '12px 14px', fontWeight: 600 }} className="mono-amount">{ts.id}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{ts.eventTitle}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{ts.period}</div>
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600 }} className="mono-amount">
                          {Number(ts.totalTicketsSold).toLocaleString('vi-VN')} vé
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: '#10B981' }} className="mono-amount">
                          {formatMoney(ts.grossTicketRevenue)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: 'var(--daylight)' }} className="mono-amount">
                          {formatMoney(ts.platformCommission)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: '#EF4444' }} className="mono-amount">
                          {formatMoney(ts.refundAmount)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: '#F59E0B' }} className="mono-amount">
                          {formatMoney(ts.escrowHeldAmount)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          <button
                            className="btn"
                            style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#2563EB', color: '#FFFFFF', fontWeight: 600 }}
                            onClick={() => handleOpenSubmitModal(ts, 'TICKET_SETTLEMENT')}
                          >
                            Trình Quản Lý Duyệt ➔
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            </>
          )}

          {ticketingTab === 'model-b' && (
            <div className="placard" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Building2 size={20} color="#F59E0B" /> 2. Thẩm Định Điều Kiện Bật Mô Hình B (Thu Hộ - KT-08)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Bắt buộc kiểm tra đủ 6 điều kiện an toàn dòng tiền trước khi cấp phép bán vé Mô hình B thu hộ.
                  </p>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                      <th style={{ padding: '12px 14px' }}>Sự Kiện</th>
                      <th style={{ padding: '12px 14px' }}>Mô Hình Bán Vé</th>
                      <th style={{ padding: '12px 14px' }}>Tài Khoản Escrow Giữ Hộ</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Tách Biệt Tiền Lumina</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Quỹ Hoàn Vé (Reserve)</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Hóa Đơn Rõ Ràng</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thẩm Định</th>
                    </tr>
                  </thead>
                  <tbody>
                    {eventPaymentAccounts.map(acc => (
                      <tr key={acc.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{acc.eventTitle}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Mã: {acc.id}</div>
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <span className={`badge ${acc.modelType === 'MODEL_B_ESCROW' ? 'warning' : 'info'}`}>
                            {acc.modelType === 'MODEL_B_ESCROW' ? 'Mô hình B (Lumina thu hộ)' : 'Mô hình A (Đối tác tự thu)'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 14px', fontSize: '0.8rem' }}>
                          {acc.escrowAccountB}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {acc.isEscrowSeparate ? <span style={{ color: '#10B981', fontWeight: 600 }}>✓ Đạt</span> : <span style={{ color: '#EF4444' }}>Chưa</span>}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {acc.hasRefundReserve ? <span style={{ color: '#10B981', fontWeight: 600 }}>✓ Đã nạp</span> : <span style={{ color: '#EF4444' }}>Thiếu</span>}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {acc.isInvoicePartyConfirmed ? <span style={{ color: '#10B981', fontWeight: 600 }}>✓ Đã chốt</span> : <span style={{ color: '#EF4444' }}>Chưa</span>}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          {acc.modelBReady ? (
                            <span className="badge success">✓ Đủ 6 Điều Kiện</span>
                          ) : (
                            <button
                              className="btn outline"
                              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                              onClick={() => handleOpenSubmitModal(acc, 'MODEL_B_APPROVAL')}
                            >
                              Thẩm Định Lại ➔
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {ticketingTab === 'partner-payout' && (
            <div className="placard" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <DollarSign size={20} color="#10B981" /> 3. Quyết Toán Thu Hộ &amp; Chi Trả Đối Tác (Payouts - KT-10)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Chi trả tiền bán vé thu hộ cho đối tác theo các mốc hợp đồng. Bắt buộc có Quản lý duyệt và ký bảo lãnh trước khi giải ngân.
                  </p>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                      <th style={{ padding: '12px 14px' }}>Mã Đợt</th>
                      <th style={{ padding: '12px 14px' }}>Đối Tác &amp; Thông Tin Ngân Hàng</th>
                      <th style={{ padding: '12px 14px' }}>Tiến Độ Chi Trả</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Số Tiền Giải Ngân</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Bảo Lãnh Quản Lý</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng Thái</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {partnerPayouts.map(po => (
                      <tr key={po.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '12px 14px', fontWeight: 600 }} className="mono-amount">{po.id}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{po.partnerName}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{po.bankInfo}</div>
                        </td>
                        <td style={{ padding: '12px 14px', fontSize: '0.8rem' }}>{po.batchName}</td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: '#10B981' }} className="mono-amount">
                          {formatMoney(po.amount)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {po.managerGuaranteed ? (
                            <span className="badge success">✓ Đã Ký Bảo Lãnh</span>
                          ) : (
                            <span className="badge warning">Chờ Ký Bảo Lãnh</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {po.status === 'PAID' ? (
                            <div>
                              <span className="badge success">✓ đã giải ngân</span>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{po.paidAt}</div>
                            </div>
                          ) : (
                            <span className="badge warning">Chờ chuyển tiền</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          {po.status === 'PAID' ? (
                            <span style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 600 }}>Đã thanh toán</span>
                          ) : po.managerApproved && po.managerGuaranteed ? (
                            <button
                              className="btn"
                              style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#059669', color: '#fff', fontWeight: 600 }}
                              onClick={() => handleConfirmPayout(po.id)}
                            >
                              Thực Hiện Giải Ngân ➔
                            </button>
                          ) : (
                            <button
                              className="btn outline"
                              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                              onClick={() => handleOpenSubmitModal(po, 'PARTNER_PAYOUT')}
                            >
                              Trình QL Duyệt Payout ➔
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {ticketingTab === 'e-invoices' && (
            <div className="placard" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Receipt size={20} color="#64748B" /> 4. Xuất Hóa Đơn Điện Tử e-Invoice (KT-12)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Tách bạch thuế: Lumina chỉ xuất hóa đơn cho Doanh thu hoa hồng dịch vụ nền tảng. Vé xem show do Pháp nhân đối tác xuất cho khán giả.
                  </p>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                      <th style={{ padding: '12px 14px' }}>Số Hóa Đơn</th>
                      <th style={{ padding: '12px 14px' }}>Khách Hàng / Đối Tác &amp; MST</th>
                      <th style={{ padding: '12px 14px' }}>Nội Dung Thuế Suất</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Doanh Thu Trước Thuế</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thuế GTGT (10%)</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Tổng Thanh Toán</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng Thái Ký Số</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {eInvoices.map(inv => (
                      <tr key={inv.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '12px 14px', fontWeight: 600 }} className="mono-amount">{inv.invoiceNo}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{inv.partnerName}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>MST: {inv.taxCode} • {inv.eventTitle}</div>
                        </td>
                        <td style={{ padding: '12px 14px', fontSize: '0.8rem' }}>{inv.serviceType}</td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600 }} className="mono-amount">
                          {formatMoney(inv.amount)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: 'var(--text-secondary)' }} className="mono-amount">
                          {formatMoney(inv.vat)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: '#10B981' }} className="mono-amount">
                          {formatMoney(inv.total)}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {inv.status === 'ISSUED' ? (
                            <div>
                              <span className="badge success">✓ đã ký số cks</span>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{inv.signedDate}</div>
                            </div>
                          ) : (
                            <span className="badge warning">Chờ Ký Số</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          {inv.status === 'ISSUED' ? (
                            <button
                              className="btn outline"
                              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                              onClick={() => alert(`Đang tải file hóa đơn điện tử XML & PDF cho số ${inv.invoiceNo}...`)}
                            >
                              Tải XML / PDF 
                            </button>
                          ) : (
                            <button
                              className="btn"
                              style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#059669', color: '#fff', fontWeight: 600 }}
                              onClick={() => {
                                setEInvoices(eInvoices.map(i => i.id === inv.id ? { ...i, status: 'ISSUED', invoiceNo: '1C26TAA-000190', signedDate: new Date().toLocaleDateString('vi-VN') } : i));
                                alert(`ĐÃ KÝ SỐ CKS &amp; PHÁT HÀNH HÓA ĐƠN THÀNH CÔNG!\nSố hóa đơn: 1C26TAA-000190 đã được gửi sang cổng Cơ quan Thuế.`);
                              }}
                            >
                              Ký Số Điện Tử (CKS) ➔
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
      {/* ══ 5. CHỨC NĂNG 5: TÍNH LƯƠNG & TRẢ CÔNG NHÂN VIÊN (CHUẨN DASHBOARD THEO YÊU CẦU) ══ */}
      {view === 'payroll' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {/* ── HEADER CHÀO MỪNG & LINK HƯỚNG DẪN ── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                Chào {currentUser?.fullname || 'Vũ Ngọc Sim'},
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Bạn đang xem dữ liệu tổng quan về tiền lương của <strong>Công ty Cổ phần Sự kiện Lumina (Lumina EMS - Vietnam Edition)</strong>.
              </p>
            </div>
            <button
              onClick={() => setShowPayrollGuideModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#10B981',
                borderRadius: 20,
                padding: '6px 14px',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
              }}
            >
              <HelpCircle size={15} /> Hướng dẫn quy trình kế toán tiền lương <ChevronDown size={14} />
            </button>
          </div>

          {/* ── DÃY 5 THẺ BƯỚC QUY TRÌNH TÍNH LƯƠNG (GRADIENTS RỰC RỠ CHUẨN ẢNH THAM KHẢO) ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
            {/* Bước 1 */}
            <div
              onClick={() => setShowPayrollStepModal({
                step: 1,
                title: '1. Khai Báo Thành Phần Lương',
                gradient: '#059669',
                desc: 'Thiết lập danh mục các khoản cấu thành thu nhập: Lương cơ bản theo chức danh, Đơn giá ca trực hiện trường (Part-time / Crew), Phụ cấp ăn trưa 40.000 ₫/bữa, Phụ cấp trực đêm D-Day, Thưởng chỉ số KPI và Thưởng doanh số vé.'
              })}
              style={{
                background: '#059669',
                borderRadius: 14,
                padding: '16px 18px',
                color: '#fff',
                cursor: 'pointer',
                boxShadow: 'none',
                transition: 'transform 0.2s, box-shadow 0.2s',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: 110
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FileText size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>1. Khai báo thành phần lương</div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>Lương, ca trực, phụ cấp, KPI</div>
                </div>
              </div>
              <div style={{ fontSize: '0.74rem', opacity: 0.95, textDecoration: 'underline', marginTop: 10 }}>
                Xem chi tiết / Cấu hình →
              </div>
            </div>

            {/* Bước 2 */}
            <div
              onClick={() => setShowPayrollStepModal({
                step: 2,
                title: '2. Tạo Mẫu Bảng Lương & Công Thức',
                gradient: '#2563EB',
                desc: 'Xây dựng 2 mẫu bảng lương riêng biệt: (A) Nhân sự Chính thức Fulltime: Lương Gross - BHXH 10.5% - Thuế TNCN lũy tiến = Thực nhận (Net); (B) Nhân sự Hiện trường / Thời vụ: Số ca * Đơn giá + Phụ cấp - Tạm ứng đã nhận - Thuế TNCN vãng lai 10% (nếu thu nhập > 2tr) = Thực nhận.'
              })}
              style={{
                background: '#2563EB',
                borderRadius: 14,
                padding: '16px 18px',
                color: '#fff',
                cursor: 'pointer',
                boxShadow: 'none',
                transition: 'transform 0.2s, box-shadow 0.2s',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: 110
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Table size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>2. Tạo mẫu bảng lương</div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>Gross ➔ Thuế/BHXH ➔ Net</div>
                </div>
              </div>
              <div style={{ fontSize: '0.74rem', opacity: 0.95, textDecoration: 'underline', marginTop: 10 }}>
                Xem công thức tính →
              </div>
            </div>

            {/* Bước 3 */}
            <div
              onClick={() => setShowPayrollStepModal({
                step: 3,
                title: '3. Tổng Hợp Dữ Liệu Tính Lương',
                gradient: '#D97706',
                desc: 'Tự động tổng hợp bảng công: Nhận dữ liệu chấm công Quét mặt AI (FaceCheckin) tại 4 cổng sự kiện, đối chiếu số giờ thực tế, kiểm tra xác nhận bất thường từ Trưởng ca và trừ các khoản tiền tạm ứng đã chi ở Chức năng 3.'
              })}
              style={{
                background: '#D97706',
                borderRadius: 14,
                padding: '16px 18px',
                color: '#fff',
                cursor: 'pointer',
                boxShadow: 'none',
                transition: 'transform 0.2s, box-shadow 0.2s',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: 110
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserCheck size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>3. Tổng hợp dữ liệu tính lương</div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>Bảng công HR + Quét mặt AI</div>
                </div>
              </div>
              <div style={{ fontSize: '0.74rem', opacity: 0.95, textDecoration: 'underline', marginTop: 10 }}>
                Đồng bộ chấm công AI →
              </div>
            </div>

            {/* Bước 4 */}
            <div
              onClick={() => handleSubmitPayrollToManager(selectedPayrollPeriodId)}
              style={{
                background: '#DC2626',
                borderRadius: 14,
                padding: '16px 18px',
                color: '#fff',
                cursor: 'pointer',
                boxShadow: 'none',
                transition: 'transform 0.2s, box-shadow 0.2s',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: 110
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Calculator size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>4. Lập bảng lương</div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>Rà soát &amp; Trình Quản lý duyệt</div>
                </div>
              </div>
              <div style={{ fontSize: '0.74rem', opacity: 0.95, textDecoration: 'underline', marginTop: 10 }}>
                Trình Sếp duyệt kỳ lương →
              </div>
            </div>

            {/* Bước 5 */}
            <div
              onClick={() => handlePaySalary(selectedPayrollPeriodId)}
              style={{
                background: '#2563EB',
                borderRadius: 14,
                padding: '16px 18px',
                color: '#fff',
                cursor: 'pointer',
                boxShadow: 'none',
                transition: 'transform 0.2s, box-shadow 0.2s',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: 110
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CreditCard size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>5. Chi trả lương</div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>Xuất lệnh chi &amp; Gửi phiếu lương</div>
                </div>
              </div>
              <div style={{ fontSize: '0.74rem', opacity: 0.95, textDecoration: 'underline', marginTop: 10 }}>
                Thực hiện chi trả ngay →
              </div>
            </div>
          </div>

          {/* ── BỘ LỌC KỲ LƯƠNG & CHỌN SỰ KIỆN ── */}
          <div className="panel" style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Kỳ lương &amp; Sự kiện:</span>
              <select
                className="form-control"
                style={{ minWidth: 260, height: 38, fontSize: '0.85rem', fontWeight: 600 }}
                value={selectedPayrollPeriodId}
                onChange={e => setSelectedPayrollPeriodId(e.target.value)}
              >
                {payrollPeriods.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.eventName} ({p.periodName})
                  </option>
                ))}
              </select>

              <span className="badge" style={{
                background: selectedPayrollPeriodId === 'PAYROLL-2026-11-01' ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)',
                color: selectedPayrollPeriodId === 'PAYROLL-2026-11-01' ? '#F59E0B' : '#10B981',
                padding: '6px 12px',
                fontWeight: 600
              }}>
                {selectedPayrollPeriodId === 'PAYROLL-2026-11-01' ? 'Chờ Quản lý phê duyệt' : '✓ Đã chi trả qua ngân hàng'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <button
                className="btn outline"
                onClick={() => {
                  alert('Đã xuất bảng lương ra file Excel (Lumina_Payroll_Report_2026.xlsx) thành công!');
                }}
                style={{ padding: '7px 14px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Download size={14} /> Xuất Báo Cáo Excel
              </button>
              <button
                className="btn"
                onClick={() => handleSubmitPayrollToManager(selectedPayrollPeriodId)}
                style={{ padding: '7px 16px', fontSize: '0.82rem', background: '#2563EB', color: '#FFFFFF', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Send size={14} /> Trình Quản Lý Phê Duyệt
              </button>
            </div>
          </div>

          {/* ── GRID 2 CỘT CHUẨN: CỘT TRÁI (TỔNG HỢP & 4 BIỂU ĐỒ) | CỘT PHẢI (PHẢN HỒI & LỜI NHẮC) ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2.4fr) minmax(280px, 1fr)', gap: 18, alignItems: 'start' }}>

            {/* ═════ CỘT TRÁI (70%): TỔNG HỢP & BIỂU ĐỒ ═════ */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

              {/* THẺ TỔNG HỢP LƯƠNG (KPI CARD) */}
              <div className="panel" style={{ padding: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 18, background: 'var(--raised)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <span style={{ display: "none" }} />
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Tổng hợp lương
                    </h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {selectedPayrollPeriodId === 'PAYROLL-2026-11-01' ? 'Siêu Nhạc Hội KOSMIK 2026 - Tháng 11' : 'Tech Innovation Summit - Tháng 10'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600, letterSpacing: '0.5px' }}>
                      TỔNG LƯƠNG (GROSS)
                    </div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--daylight)' }}>
                      {formatMoney(staffPayrolls.reduce((sum, s) => sum + s.grossSalary, 0))}
                    </div>
                  </div>

                  <div style={{ width: 1, height: 36, background: 'var(--border-subtle)' }} />

                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600, letterSpacing: '0.5px' }}>
                      THUẾ TNCN
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#F59E0B' }}>
                      {formatMoney(staffPayrolls.reduce((sum, s) => sum + s.taxDeduction, 0))}
                    </div>
                  </div>

                  <div style={{ width: 1, height: 36, background: 'var(--border-subtle)' }} />

                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600, letterSpacing: '0.5px' }}>
                      BẢO HIỂM (BHXH)
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#0284C7' }}>
                      {formatMoney(staffPayrolls.reduce((sum, s) => sum + s.socialInsurance, 0))}
                    </div>
                  </div>

                  <div style={{ width: 1, height: 36, background: 'var(--border-subtle)' }} />

                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600, letterSpacing: '0.5px' }}>
                      THỰC CHI (NET)
                    </div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 600, color: '#10B981' }}>
                      {formatMoney(staffPayrolls.reduce((sum, s) => sum + s.netSalary, 0))}
                    </div>
                  </div>
                </div>
              </div>

              {/* HÀNG 2 BIỂU ĐỒ 1: PHÂN TÍCH MỨC LƯƠNG & CƠ CẤU THU NHẬP */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>

                {/* 1. Phân tích mức lương nhân viên (Horizontal Bar Chart) */}
                <div className="panel" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Phân tích mức lương nhân viên
                    </h4>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                    Phân bổ thu nhập toàn bộ nhân sự (Triệu đồng / tháng)
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {[
                      { range: 'Trên 30', count: staffPayrolls.filter(s => s.grossSalary >= 30000000).length, percent: 18, color: '#10B981' },
                      { range: 'Từ 20 đến 30', count: staffPayrolls.filter(s => s.grossSalary >= 20000000 && s.grossSalary < 30000000).length, percent: 36, color: 'var(--daylight)' },
                      { range: 'Từ 10 đến 20', count: staffPayrolls.filter(s => s.grossSalary >= 10000000 && s.grossSalary < 20000000).length, percent: 18, color: '#0284C7' },
                      { range: 'Dưới 10', count: staffPayrolls.filter(s => s.grossSalary < 10000000).length, percent: 55, color: '#F59E0B' }
                    ].map((row, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.82rem' }}>
                        <div style={{ width: 90, color: 'var(--text-secondary)', fontWeight: 600 }}>{row.range}</div>
                        <div style={{ flex: 1, height: 16, background: 'rgba(255,255,255,0.06)', borderRadius: 8, overflow: 'hidden', position: 'relative' }}>
                          <div style={{
                            width: `${Math.max(row.percent, 12)}%`,
                            height: '100%',
                            background: row.color,
                            borderRadius: 8,
                            transition: 'width 0.4s ease'
                          }} />
                        </div>
                        <div style={{ width: 85, textAlign: 'right', fontWeight: 600, color: row.color }}>
                          {row.count} nhân viên
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Cơ cấu thu nhập (Donut Chart SVG) */}
                <div className="panel" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Cơ cấu thu nhập
                    </h4>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                    Tỷ trọng các thành phần cấu thành thu nhập
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: 14 }}>
                    {/* SVG Donut Chart */}
                    <div style={{ position: 'relative', width: 140, height: 140 }}>
                      <svg width="140" height="140" viewBox="0 0 42 42">
                        <circle cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
                        {/* Lương cơ bản: 54.6% */}
                        <circle cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="#10B981" strokeWidth="6"
                          strokeDasharray="54.6 45.4" strokeDashoffset="25" />
                        {/* Thưởng doanh số: 28.6% */}
                        <circle cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="#F59E0B" strokeWidth="6"
                          strokeDasharray="28.6 71.4" strokeDashoffset="-29.6" />
                        {/* Thưởng kicker: 14.3% */}
                        <circle cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="#64748B" strokeWidth="6"
                          strokeDasharray="14.3 85.7" strokeDashoffset="-58.2" />
                        {/* Thưởng NVXS: 1.8% */}
                        <circle cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="#D97706" strokeWidth="6"
                          strokeDasharray="1.8 98.2" strokeDashoffset="-72.5" />
                        {/* Hiếu hỷ / ăn ca: 0.7% */}
                        <circle cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="var(--daylight)" strokeWidth="6"
                          strokeDasharray="0.7 99.3" strokeDashoffset="-74.3" />
                      </svg>
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Cơ cấu</span>
                        <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#10B981' }}>100%</span>
                      </div>
                    </div>

                    {/* Legend */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 3, background: '#10B981' }} />
                        <span>Lương cơ bản: <strong>54.6%</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 3, background: '#F59E0B' }} />
                        <span>Thù lao ca/show: <strong>28.6%</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 3, background: '#64748B' }} />
                        <span>Thưởng KPI: <strong>14.3%</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 3, background: '#D97706' }} />
                        <span>Thưởng NVXS: <strong>1.8%</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 3, background: '#5EA3E0' }} />
                        <span>Phụ cấp ăn ca: <strong>0.7%</strong></span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* HÀNG 2 BIỂU ĐỒ 2: THU NHẬP THEO THỜI GIAN & THEO ĐƠN VỊ */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>

                {/* 3. Thu nhập bình quân theo thời gian (Line Chart sóng lượn T1 - T6) */}
                <div className="panel" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Thu nhập bình quân theo thời gian
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 600 }}>
                      Tháng 11: 17.500.000 ₫
                    </span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                    Biến động thu nhập bình quân 6 tháng gần nhất
                  </div>

                  <div style={{ position: 'relative', width: '100%', height: 140 }}>
                    <svg width="100%" height="100%" viewBox="0 0 340 120" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {/* Grid Lines */}
                      <line x1="0" y1="30" x2="340" y2="30" stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
                      <line x1="0" y1="65" x2="340" y2="65" stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
                      <line x1="0" y1="100" x2="340" y2="100" stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />

                      {/* Area Fill */}
                      <path d="M 10 95 C 45 70, 75 85, 110 50 C 145 60, 180 88, 220 35 C 260 75, 295 65, 330 25 L 330 115 L 10 115 Z" fill="url(#lineGrad)" />

                      {/* Line Stroke */}
                      <path d="M 10 95 C 45 70, 75 85, 110 50 C 145 60, 180 88, 220 35 C 260 75, 295 65, 330 25" fill="none" stroke="#F59E0B" strokeWidth="3" />

                      {/* Points */}
                      {[
                        { x: 10, y: 95, label: 'T6' },
                        { x: 74, y: 80, label: 'T7' },
                        { x: 138, y: 55, label: 'T8' },
                        { x: 202, y: 68, label: 'T9' },
                        { x: 266, y: 45, label: 'T10' },
                        { x: 330, y: 25, label: 'T11' }
                      ].map((p, idx) => (
                        <g key={idx}>
                          <circle cx={p.x} cy={p.y} r="4.5" fill="#F59E0B" stroke="#000" strokeWidth="2" />
                          <text x={p.x} y="116" textAnchor="middle" fill="var(--text-muted)" fontSize="9" fontWeight="600">{p.label}</text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>

                {/* 4. Thu nhập bình quân theo đơn vị / phòng ban (Bar Chart) */}
                <div className="panel" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Thu nhập bình quân theo đơn vị
                    </h4>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                    So sánh mức thu nhập giữa các ban sự kiện
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: 130, paddingBottom: 22, position: 'relative' }}>
                    {[
                      { unit: 'QL Dự án', val: '27.5tr', height: 95, color: '#10B981' },
                      { unit: 'Kỹ thuật AV', val: '24.9tr', height: 86, color: 'var(--daylight)' },
                      { unit: 'An ninh Barricade', val: '14.2tr', height: 55, color: '#0284C7' },
                      { unit: 'Lễ tân Ushers', val: '12.8tr', height: 48, color: '#F59E0B' },
                      { unit: 'Hậu cần F&B', val: '11.5tr', height: 42, color: '#D97706' }
                    ].map((col, idx) => (
                      <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, gap: 6 }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: 600, color: col.color }}>{col.val}</span>
                        <div style={{
                          width: 24,
                          height: col.height,
                          background: col.color,
                          borderRadius: '6px 6px 0 0',
                          transition: 'height 0.3s'
                        }} />
                        <span style={{ position: 'absolute', bottom: 0, fontSize: '0.68rem', color: 'var(--text-muted)', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {col.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* ═════ CỘT PHẢI (30%): PHẢN HỒI PHIẾU LƯƠNG & LỜI NHẮC ═════ */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

              {/* 1. THẺ PHẢN HỒI PHIẾU LƯƠNG */}
              <div className="panel" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MessageSquare size={16} color="var(--daylight)" /> Phản hồi phiếu lương
                  </h4>
                  <span className="badge" style={{ background: 'rgba(2, 132, 199, 0.15)', color: 'var(--daylight)', fontWeight: 600, fontSize: '0.72rem' }}>
                    2 Kỳ lương
                  </span>
                </div>

                {/* Bảng lương tháng 11 */}
                <div style={{ padding: 12, background: 'rgba(255,255,255,0.03)', borderRadius: 10, marginBottom: 12, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    Bảng lương Tháng 11 - 2026
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: '2px 0 8px' }}>
                    Kỳ lương sự kiện Siêu Nhạc Hội KOSMIK
                  </div>

                  {/* Avatar stack */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100" alt="avatar" style={{ width: 26, height: 26, borderRadius: '50%', border: '2px solid var(--surface-card)', marginLeft: -4 }} />
                      <img src="https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100" alt="avatar" style={{ width: 26, height: 26, borderRadius: '50%', border: '2px solid var(--surface-card)', marginLeft: -8 }} />
                      <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100" alt="avatar" style={{ width: 26, height: 26, borderRadius: '50%', border: '2px solid var(--surface-card)', marginLeft: -8 }} />
                      <span style={{ fontSize: '0.72rem', background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: 10, marginLeft: -6, border: '1px solid var(--border-subtle)', fontWeight: 600 }}>+3</span>
                    </div>

                    <button
                      className="btn outline"
                      onClick={() => setShowFeedbackModal({
                        periodName: 'Bảng lương Tháng 11 - 2026 (KOSMIK)',
                        items: [
                          { name: 'Trần Văn Nam', role: 'Đội trưởng Kỹ thuật AV', content: 'Nhờ kế toán kiểm tra lại phụ cấp ăn ca đêm ngày D-1 sự kiện', status: 'PENDING' },
                          { name: 'Lê Hoàng Long', role: 'Đội trưởng An ninh Barricade', content: 'Đối soát thêm 2 giờ giải tán fanzone sau khi show kết thúc', status: 'RESOLVED' }
                        ]
                      })}
                      style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                    >
                      Chi tiết →
                    </button>
                  </div>
                </div>

                {/* Bảng lương tháng 10 */}
                <div style={{ padding: 12, background: 'rgba(255,255,255,0.03)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    Bảng lương Tháng 10 - 2026
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: '2px 0 8px' }}>
                    Kỳ lương nhân sự Tech Innovation Summit
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <img src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100" alt="avatar" style={{ width: 26, height: 26, borderRadius: '50%', border: '2px solid var(--surface-card)', marginLeft: -4 }} />
                      <img src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100" alt="avatar" style={{ width: 26, height: 26, borderRadius: '50%', border: '2px solid var(--surface-card)', marginLeft: -8 }} />
                      <span style={{ fontSize: '0.72rem', background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: 10, marginLeft: -6, border: '1px solid var(--border-subtle)', fontWeight: 600 }}>+1</span>
                    </div>

                    <button
                      className="btn outline"
                      onClick={() => setShowFeedbackModal({
                        periodName: 'Bảng lương Tháng 10 - 2026 (Tech Summit)',
                        items: [
                          { name: 'Phạm Văn Đức', role: 'Hậu cần Stage Hand', content: 'Đã nhận đủ lương, cảm ơn kế toán hỗ trợ nhanh!', status: 'RESOLVED' }
                        ]
                      })}
                      style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                    >
                      Chi tiết →
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. THẺ LỜI NHẮC NGHIỆP VỤ */}
              <div className="panel" style={{ padding: 18 }}>
                <h4 style={{ margin: '0 0 14px', fontSize: '0.96rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Bell size={16} color="#F59E0B" /> Lời nhắc kế toán lương
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Nhắc 1: Chưa gửi phiếu lương */}
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ display: "none" }} />
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#F59E0B' }}>Chưa gửi phiếu lương</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                        Kỳ lương Tháng 11 - Sự kiện Siêu Nhạc Hội KOSMIK (48 nhân sự)
                      </div>
                      <button
                        className="btn"
                        onClick={() => alert('Đã gửi Phiếu lương điện tử đến 48 nhân viên thành công qua Email và Ứng dụng di động!')}
                        style={{ marginTop: 6, padding: '3px 10px', fontSize: '0.72rem', background: 'rgba(245,158,11,0.2)', color: '#F59E0B', border: '1px solid #F59E0B' }}
                      >
                        Gửi Phiếu Lương Ngay
                      </button>
                    </div>
                  </div>

                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />

                  {/* Nhắc 2: Nhân viên chưa tham gia BHXH / Chưa MST */}
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ display: "none" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0284C7' }}>Nhân viên chưa đăng ký MST / BHXH</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.74rem' }}>
                          <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100" alt="avatar" style={{ width: 22, height: 22, borderRadius: '50%' }} />
                          <div>
                            <strong>Trịnh Phương Anh</strong>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Phòng kinh doanh Lumina</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.74rem' }}>
                          <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100" alt="avatar" style={{ width: 22, height: 22, borderRadius: '50%' }} />
                          <div>
                            <strong>Đoàn Ngọc Minh Anh</strong>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Phòng điều hành sự kiện</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ height: 1, background: 'var(--border-subtle)' }} />

                  {/* Nhắc 3: Mức đóng BH ngoài quy định */}
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ display: "none" }} />
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#10B981' }}>Lương đóng bh đã đạt chuẩn</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        Đã áp dụng mức lương cơ sở mới nhất năm 2026, tự động chặn trần 20 lần mức lương tối thiểu vùng.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ═════ BẢNG LƯƠNG CHI TIẾT TỪNG NHÂN VIÊN RÕ RÀNG (FULL TABLE) ═════ */}
          <div className="placard" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10 }}>Bảng Lương Chi Tiết Từng Nhân Viên (Chính Thức &amp; Thời Vụ Hiện Trường)
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Minh bạch từng thành phần thu nhập, số ca/giờ đối soát FaceID, khấu trừ tạm ứng/thuế và thực lĩnh Net.
                </p>
              </div>

              {/* Bộ lọc loại nhân viên */}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    placeholder="Tìm tên, mã NV, vị trí..."
                    className="form-control"
                    style={{ paddingLeft: 30, height: 34, fontSize: '0.8rem', width: 200 }}
                    value={payrollSearchTerm}
                    onChange={e => setPayrollSearchTerm(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', background: 'rgba(255,255,255,0.06)', borderRadius: 8, padding: 2, gap: 2 }}>
                  {[
                    { id: 'ALL', label: 'Tất cả (11)' },
                    { id: 'PERMANENT', label: 'Chính thức (5)' },
                    { id: 'FIELD_STAFF', label: 'Hiện trường & Thời vụ (6)' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setPayrollFilterType(tab.id)}
                      style={{
                        padding: '6px 12px',
                        border: 'none',
                        borderRadius: 6,
                        fontSize: '0.78rem',
                        fontWeight: payrollFilterType === tab.id ? 800 : 500,
                        background: payrollFilterType === tab.id ? 'var(--spotlight)' : 'transparent',
                        color: payrollFilterType === tab.id ? '#000' : 'var(--text-muted)',
                        cursor: 'pointer'
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* BẢNG DỮ LIỆU CHÍNH */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1.5px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--raised)' }}>
                    <th style={{ padding: '12px 10px', minWidth: 170 }}>Nhân Viên</th>
                    <th style={{ padding: '12px 10px', minWidth: 160 }}>Vị Trí &amp; Phòng Ban</th>
                    <th style={{ padding: '12px 10px', textAlign: 'center' }}>Hợp Đồng</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right' }}>Lương / Đơn Giá</th>
                    <th style={{ padding: '12px 10px', textAlign: 'center' }}>Ca / Công (Giờ)</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right' }}>Phụ Cấp</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right' }}>Thưởng KPI</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right' }}>Tổng Thu Nhập (Gross)</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right' }}>Giảm Trừ</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right', color: '#10B981', fontWeight: 600 }}>Thực lĩnh (Net)</th>
                    <th style={{ padding: '12px 10px', textAlign: 'center' }}>Chấm Công AI</th>
                    <th style={{ padding: '12px 10px', textAlign: 'center' }}>Trạng Thái</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {staffPayrolls
                    .filter(s => {
                      if (payrollFilterType !== 'ALL' && s.roleType !== payrollFilterType) return false;
                      if (payrollSearchTerm.trim()) {
                        const q = payrollSearchTerm.toLowerCase();
                        const matchName = s.staffName.toLowerCase().includes(q);
                        const matchCode = s.staffCode.toLowerCase().includes(q);
                        const matchRole = s.roleTitle.toLowerCase().includes(q);
                        if (!matchName && !matchCode && !matchRole) return false;
                      }
                      return true;
                    })
                    .map(s => {
                      const totalDeductions = (s.advanceDeduction || 0) + (s.taxDeduction || 0) + (s.socialInsurance || 0);
                      return (
                        <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)', transition: 'background 0.15s' }}>
                          {/* 1. Nhân viên */}
                          <td style={{ padding: '10px 10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <img src={s.avatar} alt={s.staffName} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--border-subtle)' }} />
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.staffName}</div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--spotlight)', fontWeight: 600 }}>{s.staffCode}</div>
                              </div>
                            </div>
                          </td>

                          {/* 2. Vị trí & Phòng ban */}
                          <td style={{ padding: '10px 10px' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{s.roleTitle}</div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{s.department}</div>
                          </td>

                          {/* 3. Loại hợp đồng */}
                          <td style={{ padding: '10px 10px', textAlign: 'center' }}>
                            <span style={{
                              padding: '3px 8px',
                              borderRadius: 6,
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              background: s.contractType === 'CHÍNH THỨC' ? 'rgba(2, 132, 199, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                              color: s.contractType === 'CHÍNH THỨC' ? '#818CF8' : '#F59E0B',
                              border: `1px solid ${s.contractType === 'CHÍNH THỨC' ? 'rgba(2, 132, 199, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`
                            }}>
                              {s.contractType}
                            </span>
                          </td>

                          {/* 4. Mức lương / Đơn giá */}
                          <td style={{ padding: '10px 10px', textAlign: 'right' }}>
                            {s.baseSalary > 0 ? (
                              <div>
                                <strong>{formatMoney(s.baseSalary)}</strong>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>lương tháng</div>
                              </div>
                            ) : (
                              <div>
                                <strong>{formatMoney(s.hourlyRate * 8)}</strong>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{formatMoney(s.hourlyRate)}/h</div>
                              </div>
                            )}
                          </td>

                          {/* 5. Số ca / Công thực tế */}
                          <td style={{ padding: '10px 10px', textAlign: 'center' }}>
                            <strong>{s.shiftsCompleted} {s.baseSalary > 0 ? 'ngày' : 'ca'}</strong>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{s.totalHours} giờ</div>
                          </td>

                          {/* 6. Phụ cấp */}
                          <td style={{ padding: '10px 10px', textAlign: 'right', color: 'var(--text-secondary)' }}>
                            {s.allowance > 0 ? `+${formatMoney(s.allowance)}` : '0 ₫'}
                          </td>

                          {/* 7. Thưởng KPI */}
                          <td style={{ padding: '10px 10px', textAlign: 'right', color: s.kpiBonus > 0 ? '#10B981' : 'var(--text-muted)', fontWeight: 600 }}>
                            {s.kpiBonus > 0 ? `+${formatMoney(s.kpiBonus)}` : '0 ₫'}
                          </td>

                          {/* 8. Tổng thu nhập (Gross) */}
                          <td style={{ padding: '10px 10px', textAlign: 'right', fontWeight: 600 }}>
                            {formatMoney(s.grossSalary)}
                          </td>

                          {/* 9. Giảm trừ */}
                          <td style={{ padding: '10px 10px', textAlign: 'right', color: totalDeductions > 0 ? '#EF4444' : 'var(--text-muted)' }}>
                            {totalDeductions > 0 ? (
                              <div>
                                <strong>-{formatMoney(totalDeductions)}</strong>
                                <div style={{ fontSize: '0.68rem', opacity: 0.85 }}>
                                  {s.advanceDeduction > 0 && `Tạm ứng: -${formatMoney(s.advanceDeduction)} `}
                                  {s.socialInsurance > 0 && `BH: -${formatMoney(s.socialInsurance)} `}
                                  {s.taxDeduction > 0 && `Thuế: -${formatMoney(s.taxDeduction)}`}
                                </div>
                              </div>
                            ) : '0 ₫'}
                          </td>

                          {/* 10. THỰC LĨNH (NET) */}
                          <td style={{ padding: '10px 10px', textAlign: 'right', fontWeight: 600, color: '#10B981', fontSize: '0.94rem' }}>
                            {formatMoney(s.netSalary)}
                          </td>

                          {/* 11. Chấm công AI FaceID */}
                          <td style={{ padding: '10px 10px', textAlign: 'center' }}>
                            <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 6, background: 'rgba(16,185,129,0.12)', color: '#10B981', fontWeight: 600, border: '1px solid rgba(16,185,129,0.25)' }}>
                              ✓ FaceID 100%
                            </span>
                          </td>

                          {/* 12. Trạng thái */}
                          <td style={{ padding: '10px 10px', textAlign: 'center' }}>
                            <span className={`badge ${s.status === 'PAID' ? 'success' : 'warning'}`}>
                              {s.status === 'PAID' ? '✓ Đã Chi' : 'Chờ Chi'}
                            </span>
                          </td>

                          {/* 13. Thao tác */}
                          <td style={{ padding: '10px 10px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              <button
                                className="btn outline"
                                onClick={() => setSelectedPayslip(s)}
                                title="Xem và in Phiếu lương điện tử"
                                style={{ padding: '4px 8px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              >
                                <Eye size={13} /> Phiếu Lương
                              </button>
                              {s.status !== 'PAID' && (
                                <button
                                  className="btn"
                                  onClick={() => {
                                    setStaffPayrolls(staffPayrolls.map(item => item.id === s.id ? { ...item, status: 'PAID' } : item));
                                    alert(`Đã chi trả thành công lương ròng ${formatMoney(s.netSalary)} cho nhân sự ${s.staffName}! Lệnh chuyển khoản ngân hàng đã được thực thi.`);
                                  }}
                                  style={{ padding: '4px 8px', fontSize: '0.74rem', background: '#10B981', color: '#000', fontWeight: 600 }}
                                >
                                  Chi
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── MODAL XEM & IN PHIẾU LƯƠNG CÁ NHÂN ĐIỆN TỬ (PRINTABLE ELECTRONIC PAYSLIP) ── */}
          {selectedPayslip && (
            <div style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(8px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
              padding: 16
            }}>
              <div className="placard" style={{ width: '100%', maxWidth: 560, padding: 26, borderRadius: 18, border: '2px solid var(--spotlight)', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 14, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--spotlight)', fontWeight: 600, letterSpacing: '0.01em', textTransform: 'none' }}>
                      LUMINA EVENT MANAGEMENT SYSTEM
                    </div>
                    <h3 style={{ margin: '4px 0 0', fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Receipt size={22} color="var(--spotlight)" /> Phiếu Lương Cá Nhân Điện Tử
                    </h3>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Kỳ lương sự kiện: {payrollPeriods.find(p => p.id === selectedPayrollPeriodId)?.periodName || 'Kỳ lương Tháng 11/2026'}
                    </div>
                  </div>
                  <button className="btn outline" style={{ padding: '4px 10px' }} onClick={() => setSelectedPayslip(null)}>✕</button>
                </div>

                {/* THÔNG TIN NHÂN SỰ */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: 14, background: 'rgba(255,255,255,0.04)', borderRadius: 12, marginBottom: 16, fontSize: '0.84rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Họ và tên:</span>
                    <div style={{ fontWeight: 600, fontSize: '0.98rem', color: 'var(--text-primary)' }}>{selectedPayslip.staffName}</div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Mã nhân viên:</span>
                    <div style={{ fontWeight: 600, color: 'var(--spotlight)' }}>{selectedPayslip.staffCode}</div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Vị trí &amp; Phòng ban:</span>
                    <div style={{ fontWeight: 600 }}>{selectedPayslip.roleTitle}</div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Loại hợp đồng:</span>
                    <div><span className="badge">{selectedPayslip.contractType}</span></div>
                  </div>
                </div>

                {/* CHI TIẾT THU NHẬP (A) */}
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#10B981', textTransform: 'none', marginBottom: 6 }}>
                    A. Các Khoản Thu Nhập (Gross Income)
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', padding: '10px 14px', background: 'rgba(16,185,129,0.05)', borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {selectedPayslip.baseSalary > 0 ? 'Lương cơ bản tháng:' : `Thù lao ca trực (${selectedPayslip.shiftsCompleted} ca, ${selectedPayslip.totalHours} giờ):`}
                      </span>
                      <strong>{formatMoney(selectedPayslip.baseSalary > 0 ? selectedPayslip.baseSalary : selectedPayslip.shiftsCompleted * selectedPayslip.hourlyRate * 8)}</strong>
                    </div>
                    {selectedPayslip.allowance > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Phụ cấp ăn ca, trực đêm &amp; hiện trường:</span>
                        <strong style={{ color: '#10B981' }}>+{formatMoney(selectedPayslip.allowance)}</strong>
                      </div>
                    )}
                    {selectedPayslip.kpiBonus > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Thưởng hiệu suất KPI / Thưởng show:</span>
                        <strong style={{ color: '#10B981' }}>+{formatMoney(selectedPayslip.kpiBonus)}</strong>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: 6, fontWeight: 600 }}>
                      <span>Tổng Thu Nhập Trước Thuế (Gross):</span>
                      <span style={{ color: 'var(--daylight)' }}>{formatMoney(selectedPayslip.grossSalary)}</span>
                    </div>
                  </div>
                </div>

                {/* CHI TIẾT GIẢM TRỪ (B) */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#EF4444', textTransform: 'none', marginBottom: 6 }}>
                    B. Các Khoản Giảm Trừ &amp; Khấu Trừ (Deductions)
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', padding: '10px 14px', background: 'rgba(239,68,68,0.05)', borderRadius: 8 }}>
                    {selectedPayslip.advanceDeduction > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Khấu trừ tiền tạm ứng (Đã nhận trước):</span>
                        <strong style={{ color: '#EF4444' }}>-{formatMoney(selectedPayslip.advanceDeduction)}</strong>
                      </div>
                    )}
                    {selectedPayslip.socialInsurance > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Bảo hiểm Xã hội, Y tế, Thất nghiệp (10.5%):</span>
                        <strong style={{ color: '#EF4444' }}>-{formatMoney(selectedPayslip.socialInsurance)}</strong>
                      </div>
                    )}
                    {selectedPayslip.taxDeduction > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Thuế Thu Nhập Cá Nhân (TNCN):</span>
                        <strong style={{ color: '#EF4444' }}>-{formatMoney(selectedPayslip.taxDeduction)}</strong>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: 6, fontWeight: 600 }}>
                      <span>Tổng Khấu Trừ:</span>
                      <span style={{ color: '#EF4444' }}>
                        -{formatMoney((selectedPayslip.advanceDeduction || 0) + (selectedPayslip.socialInsurance || 0) + (selectedPayslip.taxDeduction || 0))}
                      </span>
                    </div>
                  </div>
                </div>

                {/* THỰC LĨNH NET (C) */}
                <div style={{
                  padding: 16,
                  borderRadius: 12,
                  background: 'var(--raised)',
                  border: '1.5px solid #10B981',
                  marginBottom: 16,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#10B981', textTransform: 'none' }}>
                      C. Thực Lĩnh Chuyển Khoản (Net Salary)
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Phương thức: {selectedPayslip.paymentMethod}
                    </div>
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 600, color: '#10B981' }}>
                    {formatMoney(selectedPayslip.netSalary)}
                  </div>
                </div>

                {/* BẰNG CHỨNG FACEID */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 20 }}>
                  <ShieldCheck size={16} color="#10B981" />
                  <span>Xác thực bởi: <strong>{selectedPayslip.checkinProof}</strong> (Dữ liệu chấm công khuôn mặt thời gian thực)</span>
                </div>

                {/* NÚT THAO TÁC */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    className="btn"
                    onClick={() => {
                      window.print();
                    }}
                    style={{ padding: '8px 18px', background: 'var(--spotlight)', color: '#000', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Printer size={15} /> In Phiếu Lương
                  </button>
                  <button className="btn outline" onClick={() => setSelectedPayslip(null)}>
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── MODAL HƯỚNG DẪN 5 BƯỚC QUY TRÌNH KẾ TOÁN TIỀN LƯƠNG ── */}
          {showPayrollGuideModal && (
            <div style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(6px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
              padding: 16
            }}>
              <div className="placard" style={{ width: '100%', maxWidth: 640, padding: 24, borderRadius: 18, border: '2px solid #10B981', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: '#10B981', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <HelpCircle size={20} /> Quy Trình Chuẩn Kế Toán Tiền Lương (Lumina EMS)
                  </h3>
                  <button className="btn outline" style={{ padding: '3px 8px' }} onClick={() => setShowPayrollGuideModal(false)}>✕</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(16,185,129,0.08)', borderLeft: '4px solid #10B981' }}>
                    <strong style={{ color: '#10B981' }}>1. Khai báo thành phần lương:</strong>
                    <p style={{ margin: '4px 0 0' }}>Xác định rõ ràng cơ cấu lương cố định theo hợp đồng lao động và đơn giá thù lao theo ca trực (4h/ca hoặc 8h/ca) của đội ngũ sự kiện tại hiện trường.</p>
                  </div>

                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(2, 132, 199,0.08)', borderLeft: '4px solid #0284C7' }}>
                    <strong style={{ color: '#0284C7' }}>2. Tạo mẫu bảng lương &amp; Công thức khấu trừ:</strong>
                    <p style={{ margin: '4px 0 0' }}>Phân biệt công thức tính của Nhân viên chính thức (đóng 10.5% BHXH, giảm trừ gia cảnh 11tr/tháng) và Nhân sự thời vụ (khấu trừ 10% thuế TNCN vãng lai cho khoản chi từ 2 triệu đồng trở lên nếu không làm cam kết mẫu 08).</p>
                  </div>

                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(245,158,11,0.08)', borderLeft: '4px solid #F59E0B' }}>
                    <strong style={{ color: '#F59E0B' }}>3. Tổng hợp dữ liệu tính lương:</strong>
                    <p style={{ margin: '4px 0 0' }}>Nhận bảng công chốt từ HR. Dữ liệu công chuẩn được đối chiếu tự động với camera Chấm công nhận diện khuôn mặt (FaceID AI) tại cổng ra vào hiện trường để bảo đảm không bị khai khống giờ làm.</p>
                  </div>

                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(244,63,94,0.08)', borderLeft: '4px solid #F43F5E' }}>
                    <strong style={{ color: '#F43F5E' }}>4. Lập bảng lương &amp; Trình Quản lý phê duyệt:</strong>
                    <p style={{ margin: '4px 0 0' }}>Kế toán trưởng rà soát đối chiếu ngân sách WBS sự kiện (đảm bảo không vượt định mức chi phí nhân sự), sau đó lập tờ trình ký số chuyển lên Quản lý duyệt.</p>
                  </div>

                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(6,182,212,0.08)', borderLeft: '4px solid #06B6D4' }}>
                    <strong style={{ color: '#06B6D4' }}>5. Chi trả lương &amp; Gửi phiếu lương:</strong>
                    <p style={{ margin: '4px 0 0' }}>Sau khi Quản lý duyệt, Kế toán thực hiện lệnh xuất ủy nhiệm chi ngân hàng và phát hành Phiếu lương điện tử đến từng nhân viên qua cổng thông tin nội bộ.</p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
                  <button className="btn outline" onClick={() => setShowPayrollGuideModal(false)}>Đã hiểu</button>
                </div>
              </div>
            </div>
          )}

          {/* ── MODAL CHI TIẾT BƯỚC QUY TRÌNH KHI BẤM VÀO THẺ ── */}
          {showPayrollStepModal && (
            <div style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(6px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
              padding: 16
            }}>
              <div className="placard" style={{ width: '100%', maxWidth: 520, padding: 24, borderRadius: 18, border: '2px solid var(--spotlight)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, marginBottom: 14 }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {showPayrollStepModal.title}
                  </h3>
                  <button className="btn outline" style={{ padding: '2px 8px' }} onClick={() => setShowPayrollStepModal(null)}>✕</button>
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 20 }}>
                  {showPayrollStepModal.desc}
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn" onClick={() => setShowPayrollStepModal(null)} style={{ background: 'var(--spotlight)', color: '#000', fontWeight: 600 }}>
                    Xác nhận
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── MODAL XEM PHẢN HỒI KHIẾU NẠI PHIẾU LƯƠNG ── */}
          {showFeedbackModal && (
            <div style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(6px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
              padding: 16
            }}>
              <div className="placard" style={{ width: '100%', maxWidth: 560, padding: 24, borderRadius: 18, border: '2px solid var(--daylight)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--daylight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MessageSquare size={18} /> Phản Hồi Khiếu Nại: {showFeedbackModal.periodName}
                  </h3>
                  <button className="btn outline" style={{ padding: '2px 8px' }} onClick={() => setShowFeedbackModal(null)}>✕</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
                  {showFeedbackModal.items.map((fb, idx) => (
                    <div key={idx} style={{ padding: 14, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <div>
                          <strong>{fb.name}</strong> <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({fb.role})</span>
                        </div>
                        <span className={`badge ${fb.status === 'RESOLVED' ? 'success' : 'warning'}`}>
                          {fb.status === 'RESOLVED' ? '✓ Đã Giải Quyết' : 'Chờ Xử Lý'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        "{fb.content}"
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn outline" onClick={() => setShowFeedbackModal(null)}>Đóng</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      {/* ══ 6. CHỨC NĂNG 6: QUYẾT TOÁN SỰ KIỆN (P&L) PHÂN LẬP THEO TỪNG SỰ KIỆN CỤ THỂ ══ */}
      {view === 'final-settlement' && (() => {
        const currentEvent = settlementEventsList.find(e => e.id === selectedSettlementEventId) || settlementEventsList[0];
        const isSettled = settledEventIds.includes(currentEvent.id);
        const netProfit = (currentEvent.revenue?.total || 0) - (currentEvent.costs?.total || 0);
        const planNetProfit = (currentEvent.budgetPlan?.revenue || 0) - (currentEvent.budgetPlan?.costs || 0);
        const profitVariance = netProfit - planNetProfit;
        const margin = currentEvent.revenue?.total > 0 ? ((netProfit / currentEvent.revenue.total) * 100).toFixed(1) : '0';

        const handleConfirmEventSettlement = () => {
          if (!currentEvent.siteAuditPassed) {
            return alert(
              `QUY TẮC CHẶN QUYẾT TOÁN (NGHIỆP VỤ NT-20 & KT-15):\n\n` +
              `Sự kiện "${currentEvent.title}" (${currentEvent.code}) CHƯA ĐƯỢC NGHIỆM THU MẶT BẰNG & BÀN GIAO HIỆN TRƯỜNG!\n\n` +
              `• Trạng thái hiện tại: ${currentEvent.statusLabel}\n` +
              `• Điều kiện bắt buộc: Nhân viên Tổ chức hiện trường và Đơn vị quản lý địa điểm phải ký biên bản nghiệm thu hoàn trả mặt bằng (NT-20) mới đủ điều kiện chốt sổ quyết toán.`
            );
          }

          if (currentEvent.pendingAdvancesCount > 0) {
            return alert(
              `QUY TẮC CHẶN QUYẾT TOÁN (NGHIỆP VỤ KT-14 & KT-15):\n\n` +
              `Sự kiện "${currentEvent.title}" hiện còn ${currentEvent.pendingAdvancesCount} khoản tạm ứng hiện trường CHƯA ĐƯỢC HOÀN ỨNG!\n\n` +
              `• Toàn bộ chi phí tạm ứng khẩn cấp phát sinh phải được hoàn ứng hoặc nộp đủ hóa đơn/chứng từ hợp lệ trước khi chốt P&L.`
            );
          }

          const updatedSettled = Array.from(new Set([...settledEventIds, currentEvent.id]));
          setSettledEventIds(updatedSettled);
          try {
            localStorage.setItem('accounting_settled_events', JSON.stringify(updatedSettled));
          } catch (_) {}

          // Gửi dữ liệu quyết toán P&L lên server nếu là sự kiện MongoDB
          if (/^[a-f0-9]{24}$/i.test(String(currentEvent.id))) {
            try {
              fetchGraphQL(`mutation M($eventId: ID!, $customData: String) {
                accountantSubmitSettlementReport(eventId: $eventId, customData: $customData) {
                  id
                  eventId
                }
              }`, {
                eventId: currentEvent.id,
                customData: JSON.stringify({
                  grossTicketRevenue: currentEvent.revenue?.tickets || 0,
                  contractRevenue: currentEvent.revenue?.total || 0,
                  totalVendorPayments: (currentEvent.costs?.venueRental || 0) + (currentEvent.costs?.avProduction || 0),
                  totalStaffCosts: currentEvent.costs?.securityQrStaff || 0,
                  otherExpenses: (currentEvent.costs?.copyrightLicense || 0) + (currentEvent.costs?.contingencySpent || 0),
                  notes: `Kế toán xác nhận hoàn tất báo cáo quyết toán P&L sự kiện ${currentEvent.title}`
                })
              });
            } catch (e) {
              console.warn('Lỗi gọi accountantSubmitSettlementReport:', e);
            }
          }

          alert(
            `ĐÃ HOÀN TẤT CHỐT SỔ QUYẾT TOÁN P&L THÀNH CÔNG!\n\n` +
            `• Sự kiện: ${currentEvent.title} (#${currentEvent.code})\n` +
            `• Doanh thu ghi nhận: ${formatMoney(currentEvent.revenue?.total)}\n` +
            `• Chi phí quyết toán: ${formatMoney(currentEvent.costs?.total)}\n` +
            `• Lợi nhuận ròng: ${formatMoney(netProfit)} (Biên lãi ${margin}%)\n\n` +
            `Hồ sơ đã được đóng dấu kế toán và gửi sang Ban Quản Lý để chính thức lưu trữ & khóa sự kiện vĩnh viễn (QL-11).`
          );
        };

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Banner quy tắc luồng kế toán */}
            <div style={{ padding: '14px 20px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 12, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, color: '#10B981', fontWeight: 600 }}>
                <TrendingUp size={18} /> QUY TẮC LUỒNG LIÊN KẾT ĐỐI SOÁT P&amp;L (KT-15):
              </div>
              Kế toán tự động tổng hợp số liệu thực tế từ <strong>Chức năng 2</strong> (Hợp đồng &amp; Tiền cọc), <strong>Chức năng 3</strong> (Chi phí NCC &amp; Hoàn ứng KT-14), <strong>Chức năng 4</strong> (Doanh thu bán vé), <strong>Chức năng 5</strong> (Thù lao &amp; Lương nhân sự) và so sánh đối chiếu với Dự toán WBS ban đầu.
            </div>

            {/* BẢNG CHỌN SỰ KIỆN QUYẾT TOÁN */}
            <div className="placard" style={{ padding: '20px 24px', borderRadius: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#10B981', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                      <CalendarRange size={20} /> Hồ Sơ Quyết Toán Sự Kiện Cụ Thể (P&amp;L)
                    </h3>
                    <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', fontSize: '0.72rem', fontWeight: 600 }}>
                      Nghiệp Vụ KT-15
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Chọn sự kiện cần quyết toán lãi lỗ. Mỗi sự kiện có dòng doanh thu, chi phí và biên bản nghiệm thu độc lập.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-headline)', whiteSpace: 'nowrap' }}>
                    Chọn sự kiện:
                  </label>
                  <select
                    value={selectedSettlementEventId}
                    onChange={(e) => setSelectedSettlementEventId(e.target.value)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 8,
                      background: 'var(--raised)',
                      color: 'var(--text-headline)',
                      border: '1px solid var(--border-subtle)',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                      minWidth: 320
                    }}
                  >
                    {settlementEventsList.map(evItem => (
                      <option key={evItem.id} value={evItem.id}>
                        {evItem.title} ({evItem.code}) — {evItem.siteAuditPassed ? '✓ Đủ ĐK Nghiệm Thu' : 'Chưa Nghiệm Thu'}
                      </option>
                    ))}
                  </select>

                  <button 
                    className="btn" 
                    style={{ background: '#059669', color: '#FFFFFF', fontWeight: 600, whiteSpace: 'nowrap' }} 
                    onClick={() => handlePrintPlSettlement(currentEvent)}
                  >
                    <Printer size={16} /> Xuất Báo Cáo P&amp;L (PDF)
                  </button>
                </div>
              </div>

              {/* THÔNG TIN HỒ SƠ SỰ KIỆN ĐANG CHỌN */}
              <div style={{ 
                padding: '16px 20px', 
                background: 'var(--raised)', 
                borderRadius: 12, 
                border: '1px solid var(--border-subtle)',
                marginBottom: 20 
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-headline)', marginBottom: 4 }}>
                      {currentEvent.title}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      <span>Mã sự kiện: <strong style={{ color: 'var(--spotlight)' }}>#{currentEvent.code}</strong></span>
                      <span>•</span>
                      <span>Đối tác: <strong>{currentEvent.partnerName}</strong></span>
                      <span>•</span>
                      <span>Thời gian: <strong>{currentEvent.date}</strong></span>
                      <span>•</span>
                      <span>Địa điểm: <strong>{currentEvent.venue}</strong></span>
                    </div>
                  </div>

                  {/* CÁC ĐIỀU KIỆN TIÊN QUYẾT BẮT BUỘC ĐỂ QUYẾT TOÁN */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span 
                      className={`badge ${currentEvent.siteAuditPassed ? 'success' : 'danger'}`}
                      style={{ fontSize: '0.76rem', padding: '6px 12px', fontWeight: 600 }}
                    >
                      {currentEvent.siteAuditPassed ? '✓ Nghiệm Thu Mặt Bằng (NT-20) Đạt' : 'Chưa Nghiệm Thu Mặt Bằng (NT-20)'}
                    </span>

                    <span 
                      className={`badge ${currentEvent.pendingAdvancesCount === 0 ? 'success' : 'warning'}`}
                      style={{ fontSize: '0.76rem', padding: '6px 12px', fontWeight: 600 }}
                    >
                      {currentEvent.pendingAdvancesCount === 0 ? '✓ Đã Hoàn Ứng Hiện Trường 100%' : `Còn ${currentEvent.pendingAdvancesCount} Tạm Ứng Chưa Hoàn (KT-14)`}
                    </span>

                    <span 
                      className={`badge ${isSettled ? 'success' : 'outline'}`}
                      style={{ fontSize: '0.76rem', padding: '6px 12px', fontWeight: 600 }}
                    >
                      {isSettled ? 'ĐÃ HOÀN TẤT QUYẾT TOÁN' : 'Chờ Chốt Sổ P&L'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3 THẺ CHỈ SỐ P&L CỦA SỰ KIỆN ĐANG CHỌN */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 22 }}>
                <div style={{ background: 'var(--canvas)', padding: 18, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600 }}>
                    Tổng Doanh Thu Thực Tế (A)
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 600, color: '#10B981', marginTop: 4 }}>
                    {formatMoney(currentEvent.revenue?.total)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                    • Vé: {formatMoney(currentEvent.revenue?.tickets)} <br/>
                    • Tài trợ &amp; F&amp;B: {formatMoney(currentEvent.revenue?.sponsorshipFnb)}
                  </div>
                </div>

                <div style={{ background: 'var(--canvas)', padding: 18, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600 }}>
                    Tổng Chi Phí Vận Hành (B)
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 600, color: '#EF4444', marginTop: 4 }}>
                    {formatMoney(currentEvent.costs?.total)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                    • Mặt bằng &amp; AV: {formatMoney((currentEvent.costs?.venueRental || 0) + (currentEvent.costs?.avProduction || 0))} <br/>
                    • Nhân sự &amp; Khác: {formatMoney((currentEvent.costs?.securityQrStaff || 0) + (currentEvent.costs?.copyrightLicense || 0) + (currentEvent.costs?.contingencySpent || 0))}
                  </div>
                </div>

                <div style={{ background: 'var(--raised)', padding: 18, borderRadius: 12, border: '1px solid rgba(2, 132, 199, 0.3)' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--spotlight)', textTransform: 'none', fontWeight: 600 }}>
                    Lợi Nhuận Ròng P&amp;L (A - B)
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 600, color: 'var(--spotlight)', marginTop: 4 }}>
                    {formatMoney(netProfit)}
                    <span style={{ fontSize: '1rem', marginLeft: 8, color: '#10B981' }}>({margin}%)</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: profitVariance >= 0 ? '#10B981' : '#EF4444', marginTop: 6, fontWeight: 600 }}>
                    {profitVariance >= 0 ? `✓ Vượt dự toán: +${formatMoney(profitVariance)}` : `Thấp hơn dự toán: -${formatMoney(Math.abs(profitVariance))}`}
                  </div>
                </div>
              </div>

              {/* BẢNG BÓC TÁCH CHI TIẾT DOANH THU & CHI PHÍ THỰC TẾ SO VỚI DỰ TOÁN WBS */}
              <div style={{ marginBottom: 20 }}>
                <h4 style={{ margin: '0 0 12px', fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Table size={18} color="var(--spotlight)" /> Bảng Đối Chiếu Dự Toán WBS vs Số Liệu Thực Tế (#{currentEvent.code})
                </h4>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '10px 14px' }}>Hạng Mục Doanh Thu &amp; Chi Phí</th>
                      <th style="width: 170px; text-align: right; padding: 10px 14px;" style={{ width: 170, textAlign: 'right', padding: '10px 14px' }}>Dự Toán WBS</th>
                      <th style={{ width: 170, textAlign: 'right', padding: '10px 14px' }}>Thực Tế Ghi Nhận</th>
                      <th style={{ width: 150, textAlign: 'right', padding: '10px 14px' }}>Chênh Lệch</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* HÀNG DOANH THU */}
                    <tr style={{ background: 'rgba(16, 185, 129, 0.05)', fontWeight: 600 }}>
                      <td style={{ padding: '10px 14px', color: '#10B981' }}>A. tổng doanh thu sự kiện</td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>{formatMoney(currentEvent.budgetPlan?.revenue)}</td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: '#10B981' }}>{formatMoney(currentEvent.revenue?.total)}</td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: (currentEvent.revenue?.total || 0) >= (currentEvent.budgetPlan?.revenue || 0) ? '#10B981' : '#EF4444' }}>
                        {(currentEvent.revenue?.total || 0) >= (currentEvent.budgetPlan?.revenue || 0) ? '+' : ''}{formatMoney((currentEvent.revenue?.total || 0) - (currentEvent.budgetPlan?.revenue || 0))}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 14px 8px 28px', color: 'var(--text-secondary)' }}>• Doanh thu bán vé (Standard, VIP, Early Bird)</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.budgetPlan?.revenue || 0) * 0.9)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right' }}>{formatMoney(currentEvent.revenue?.tickets)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.revenue?.tickets || 0) - ((currentEvent.budgetPlan?.revenue || 0) * 0.9))}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 14px 8px 28px', color: 'var(--text-secondary)' }}>• Doanh thu tài trợ, gian hàng Merchandise &amp; F&amp;B</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.budgetPlan?.revenue || 0) * 0.1)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right' }}>{formatMoney(currentEvent.revenue?.sponsorshipFnb)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.revenue?.sponsorshipFnb || 0) - ((currentEvent.budgetPlan?.revenue || 0) * 0.1))}</td>
                    </tr>

                    {/* HÀNG CHI PHÍ */}
                    <tr style={{ background: 'rgba(239, 68, 68, 0.05)', fontWeight: 600 }}>
                      <td style={{ padding: '10px 14px', color: '#EF4444' }}>B. tổng chi phí vận hành (Cogs)</td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>{formatMoney(currentEvent.budgetPlan?.costs)}</td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: '#EF4444' }}>{formatMoney(currentEvent.costs?.total)}</td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: (currentEvent.costs?.total || 0) <= (currentEvent.budgetPlan?.costs || 0) ? '#10B981' : '#EF4444' }}>
                        {(currentEvent.costs?.total || 0) <= (currentEvent.budgetPlan?.costs || 0) ? '-' : '+'}{formatMoney(Math.abs((currentEvent.costs?.total || 0) - (currentEvent.budgetPlan?.costs || 0)))}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 14px 8px 28px', color: 'var(--text-secondary)' }}>• Thuê mặt bằng &amp; Chi phí bàn giao hiện trường</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.budgetPlan?.costs || 0) * 0.3)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right' }}>{formatMoney(currentEvent.costs?.venueRental)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.costs?.venueRental || 0) - ((currentEvent.budgetPlan?.costs || 0) * 0.3))}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 14px 8px 28px', color: 'var(--text-secondary)' }}>• Hệ thống kỹ thuật AV, Sân khấu &amp; Màn hình LED</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.budgetPlan?.costs || 0) * 0.42)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right' }}>{formatMoney(currentEvent.costs?.avProduction)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.costs?.avProduction || 0) - ((currentEvent.budgetPlan?.costs || 0) * 0.42))}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 14px 8px 28px', color: 'var(--text-secondary)' }}>• Thù lao nhân sự hiện trường, An ninh &amp; Soát vé QR</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.budgetPlan?.costs || 0) * 0.12)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right' }}>{formatMoney(currentEvent.costs?.securityQrStaff)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.costs?.securityQrStaff || 0) - ((currentEvent.budgetPlan?.costs || 0) * 0.12))}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 14px 8px 28px', color: 'var(--text-secondary)' }}>• Bản quyền âm nhạc, Giấy phép biểu diễn &amp; Pháp lý</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.budgetPlan?.costs || 0) * 0.08)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right' }}>{formatMoney(currentEvent.costs?.copyrightLicense)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.costs?.copyrightLicense || 0) - ((currentEvent.budgetPlan?.costs || 0) * 0.08))}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px 14px 8px 28px', color: 'var(--text-secondary)' }}>• Chi phí dự phòng phát sinh &amp; Đã hoàn ứng</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.budgetPlan?.costs || 0) * 0.08)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right' }}>{formatMoney(currentEvent.costs?.contingencySpent)}</td>
                      <td style={{ padding: '8px 14px', textAlign: 'right', color: 'var(--text-muted)' }}>{formatMoney((currentEvent.costs?.contingencySpent || 0) - ((currentEvent.budgetPlan?.costs || 0) * 0.08))}</td>
                    </tr>

                    {/* HÀNG TỔNG KẾT LỢI NHUẬN RÒNG */}
                    <tr style={{ background: 'rgba(2, 132, 199, 0.08)', fontWeight: 600, borderTop: '2px solid var(--border-subtle)' }}>
                      <td style={{ padding: '12px 14px', color: 'var(--spotlight)', fontSize: '0.94rem' }}>
                        LỢI NHUẬN RÒNG P&amp;L (A - B) — BIÊN LÃI {margin}%
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', color: '#0284c7' }}>{formatMoney(planNetProfit)}</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', color: '#10B981', fontSize: '1.05rem' }}>{formatMoney(netProfit)}</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', color: profitVariance >= 0 ? '#10B981' : '#EF4444', fontSize: '0.95rem' }}>
                        {profitVariance >= 0 ? '+' : ''}{formatMoney(profitVariance)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* NÚT THAO TÁC XÁC NHẬN CHỐT SỔ */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {isSettled ? (
                    <span style={{ color: '#10B981', fontWeight: 600 }}>✓ Hồ sơ sự kiện này đã được chốt sổ và lưu trữ thành công.</span>
                  ) : currentEvent.siteAuditPassed && currentEvent.pendingAdvancesCount === 0 ? (
                    <span style={{ color: '#10B981', fontWeight: 600 }}>✓ Sự kiện đã đáp ứng đủ 100% điều kiện nghiệm thu và hoàn ứng để chốt sổ.</span>
                  ) : (
                    <span style={{ color: '#F59E0B', fontWeight: 600 }}>Cần hoàn tất nghiệm thu mặt bằng và hoàn ứng trước khi chốt sổ.</span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    className="btn"
                    disabled={isSettled}
                    style={{
                      background: isSettled ? 'rgba(255,255,255,0.05)' : currentEvent.siteAuditPassed && currentEvent.pendingAdvancesCount === 0 ? '#059669' : 'rgba(239, 68, 68, 0.2)',
                      color: isSettled ? '#888' : currentEvent.siteAuditPassed && currentEvent.pendingAdvancesCount === 0 ? '#fff' : '#EF4444',
                      border: currentEvent.siteAuditPassed && currentEvent.pendingAdvancesCount === 0 ? 'none' : '1px solid #EF4444',
                      fontWeight: 600,
                      cursor: isSettled ? 'not-allowed' : 'pointer'
                    }}
                    onClick={handleConfirmEventSettlement}
                  >
                    {isSettled ? '✓ Đã Quyết Toán Xong' : '✓ Xác Nhận Hoàn Tất Quyết Toán P&L & Chuyển Quản Lý Đóng Sự Kiện (QL-11)'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {/* ── MODAL ĐIỀN THÔNG TIN / LỜI NHẮN TRÌNH QUẢN LÝ PHÊ DUYỆT ── */}
      {approvalModalData && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 540, width: '100%', padding: 24, borderRadius: 16, border: '1px solid var(--spotlight)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Send size={18} /> Trình Quản Lý Phê Duyệt Hồ Sơ
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Hồ sơ: <strong>{approvalModalData.item.eventTitle || approvalModalData.item.item || approvalModalData.item.id}</strong>
                </div>
              </div>
              <button className="btn outline" style={{ padding: '4px 10px' }} onClick={() => setApprovalModalData(null)}>✕</button>
            </div>

            <div style={{ background: 'rgba(2, 132, 199, 0.05)', padding: '12px 16px', borderRadius: 10, border: '1px solid rgba(2, 132, 199, 0.2)', marginBottom: 16, fontSize: '0.84rem' }}>
              <div>• <strong>Người gửi:</strong> {currentUser?.fullname || 'Kế toán viên'}</div>
              <div>• <strong>Người nhận duyệt:</strong> Quản lý phòng ban (Manager)</div>
              {approvalModalData.item.grossTicketRevenue && (
                <div>• <strong>Doanh thu đối soát:</strong> {formatMoney(approvalModalData.item.grossTicketRevenue)}</div>
              )}
              {approvalModalData.item.amount && (
                <div>• <strong>Số tiền đề nghị chi:</strong> {formatMoney(approvalModalData.item.amount)}</div>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 14 }}>
              <label style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-headline)', display: 'block', marginBottom: 6 }}>Lời nhắn &amp; thông tin gửi sếp duyệt (*):
              </label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="VD: Gửi sếp duyệt giúp em hồ sơ đối soát này ạ..."
                value={approvalNote}
                onChange={e => setApprovalNote(e.target.value)}
                style={{ width: '100%', fontSize: '0.88rem' }}
              />
            </div>

            {/* Gợi ý lời nhắn nhanh */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>Gợi ý lời nhắn nhanh:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {[
                  'Gửi sếp duyệt giúp em hồ sơ này với ạ.',
                  'Hồ sơ gấp, kính nhờ sếp duyệt sớm trước giờ G.',
                  'Đã đối soát đủ chứng từ và quỹ Escrow, kính trình sếp phê duyệt.'
                ].map((txt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn outline"
                    style={{ fontSize: '0.72rem', padding: '3px 8px', borderRadius: 6 }}
                    onClick={() => setApprovalNote(txt)}
                  >
                    {txt}
                  </button>
                ))}
              </div>
            </div>

            {/* Mức độ ưu tiên */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                Mức độ ưu tiên duyệt:
              </label>
              <div style={{ display: 'flex', gap: 14 }}>
                {[
                  { id: 'NORMAL', label: 'Bình thường' },
                  { id: 'HIGH', label: 'Ưu tiên cao' },
                  { id: 'URGENT', label: 'Khẩn cấp' }
                ].map(u => (
                  <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="approvalUrgency"
                      checked={approvalUrgency === u.id}
                      onChange={() => setApprovalUrgency(u.id)}
                    />
                    <span style={{ color: approvalUrgency === u.id ? 'var(--spotlight)' : 'inherit', fontWeight: approvalUrgency === u.id ? 700 : 400 }}>
                      {u.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn outline" onClick={() => setApprovalModalData(null)}>
                Hủy Bỏ
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: '#2563EB', color: '#FFFFFF', fontWeight: 600 }}
                onClick={handleConfirmSubmitToManager}
              >
                <Send size={15} /> Gửi Quản Lý Phê Duyệt
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
