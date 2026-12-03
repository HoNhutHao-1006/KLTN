import React, { useState, useEffect, useMemo } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import { 
  Truck, FileText, Send, DollarSign, Package, CheckCircle, Clock, 
  CreditCard, AlertTriangle, Star, Shield, RefreshCw, Plus, Trash2, 
  Check, FileCheck, Activity, HelpCircle, Building2, Bell, Lock,
  ChevronRight, ArrowUpRight, Search, Filter, ShieldCheck, AlertCircle,
  Eye, MessageSquare, Landmark, Receipt, Calendar, Info
} from 'lucide-react';

export default function SupplierPage({ view, setView, currentUser }) {
  // Navigation: đồng bộ với menu bên trái (Bỏ hàng tab ngang trùng lặp)
  const [activeSection, setActiveSection] = useState(view || 'overview');
  
  // Data states
  const [dashboardData, setDashboardData] = useState(null);
  const [supplierRFQs, setSupplierRFQs] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [clarifications, setClarifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rfqFilter, setRfqFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'SUBMITTED' | 'SELECTED' | 'REJECTED' | 'EXPIRED'
  const [selectedRfqForQA, setSelectedRfqForQA] = useState(null);

  // Catalog & Inventory States (Mục 1 Đặc tả: NCC tự quản lý danh mục và giá)
  const [catalogItems, setCatalogItems] = useState([]);
  const [catalogFilter, setCatalogFilter] = useState('ALL');
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [editingCatalogItem, setEditingCatalogItem] = useState(null);
  const [viewingHistoryItem, setViewingHistoryItem] = useState(null);
  const [viewingScheduleItem, setViewingScheduleItem] = useState(null);
  const [newScheduleDate, setNewScheduleDate] = useState('');
  const [newScheduleStatus, setNewScheduleStatus] = useState('BUSY');
  const [newScheduleReason, setNewScheduleReason] = useState('Bận lịch bảo dưỡng / sự kiện khác');
  const [catalogForm, setCatalogForm] = useState({
    name: '',
    itemType: 'EQUIPMENT',
    category: 'SOUND',
    specs: '',
    capacity: 0,
    unit: 'Ngày',
    unitPrice: '',
    effectiveDate: new Date().toISOString().split('T')[0],
    reason: ''
  });
  const [rejectOrderTarget, setRejectOrderTarget] = useState(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');

  // Modals
  const [quotingRfq, setQuotingRfq] = useState(null);
  const [signingContract, setSigningContract] = useState(null);
  const [deliveryContract, setDeliveryContract] = useState(null);
  const [invoicingContract, setInvoicingContract] = useState(null);
  const [showBankModal, setShowBankModal] = useState(false);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [showQAModal, setShowQAModal] = useState(false);

  // Quotation form states
  const [lineItems, setLineItems] = useState([
    { itemName: '', unitPrice: 0, quantity: 1, subtotal: 0 }
  ]);
  const [depositPercent, setDepositPercent] = useState(30);
  const [paymentTerms, setPaymentTerms] = useState('30% tạm ứng sau khi ký HĐ, 70% quyết toán sau sự kiện');
  const [deliveryDays, setDeliveryDays] = useState(2);
  const [deliveryNote, setDeliveryNote] = useState('');
  const [notes, setNotes] = useState('');

  // Digital Signature form states
  const [signerName, setSignerName] = useState('');
  const [signerPosition, setSignerPosition] = useState('Đại diện theo pháp luật');
  const [pinCode, setPinCode] = useState('123456');

  // Delivery progress form states
  const [orderStage, setOrderStage] = useState('IN_DELIVERY');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Invoice form states
  const [invoiceForm, setInvoiceForm] = useState({
    invoiceNumber: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    invoicePreTax: 0,
    invoiceVat: 0,
    invoiceTotal: 0,
    invoiceLegalName: '',
    invoiceUrl: ''
  });

  // Bank change form states
  const [bankForm, setBankForm] = useState({
    bankName: '',
    accountNumber: '',
    accountHolderName: '',
    branch: '',
    reason: '',
    documentUrl: ''
  });

  // Legal change form states
  const [legalForm, setLegalForm] = useState({
    taxCode: '',
    companyName: '',
    reason: '',
    documentUrl: ''
  });

  // QA question form
  const [qaQuestion, setQaQuestion] = useState('');

  const formatMoney = (v) => v ? Number(v).toLocaleString('vi-VN') + ' ₫' : '0 ₫';

  useEffect(() => {
    if (view) {
      if (view === 'dashboard' || view === 'overview') {
        setActiveSection('overview');
      } else {
        setActiveSection(view);
      }
    }
  }, [view]);

  useEffect(() => {
    loadAllData();
  }, [currentUser]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const supId = currentUser?.id || currentUser?._id;

      // 1. Load Dashboard Data (KPIs nhất quán, đếm ngược việc cần làm, điểm uy tín)
      const dRes = await fetchGraphQL(`
        query GetSupplierDash($supplierId: ID) {
          getSupplierDashboard(supplierId: $supplierId) {
            totalRFQs
            pendingRFQs
            submittedRFQs
            selectedRFQs
            rejectedRFQs
            expiredRFQs
            hasRatingData
            reliabilityScore
            avgRating
            responseRate
            timelinessRate
            qualityRate
            formulaExplanation
            todoList {
              id
              quotationId
              rfqId
              eventTitle
              eventDate
              serviceCategory
              title
              deadline
              deadlineDate
              remainingTimeText
              isExpired
              status
            }
            profile {
              id
              companyName
              serviceCategories
              taxCode
              phone
              email
              address
              contactPerson
              licenseNumber
              legalRepresentative
              legalPosition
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
                status
                rejectionReason
              }
              pendingLegalChange {
                taxCode
                companyName
                reason
                documentUrl
                status
                rejectionReason
              }
              avgRating
              reliabilityScore
            }
          }
        }
      `, { supplierId: supId });

      if (dRes?.getSupplierDashboard) {
        setDashboardData(dRes.getSupplierDashboard);
        // Pre-fill profile forms if needed
        const p = dRes.getSupplierDashboard.profile;
        if (p) {
          setSignerName(p.legalRepresentative || p.contactPerson || currentUser?.fullname || '');
          setSignerPosition(p.legalPosition || 'Đại diện theo pháp luật');
          setLegalForm({
            taxCode: p.taxCode || '',
            companyName: p.companyName || '',
            reason: '',
            documentUrl: ''
          });
          if (p.bankAccount) {
            setBankForm({
              bankName: p.bankAccount.bankName || '',
              accountNumber: p.bankAccount.accountNumber || '',
              accountHolderName: p.bankAccount.accountHolderName || '',
              branch: p.bankAccount.branch || '',
              reason: '',
              documentUrl: ''
            });
          }
        }
      }

      // 2. Load RFQs (Bảo mật: chỉ của chính mình, ẩn ngân sách tham khảo nội bộ)
      const rfqRes = await fetchGraphQL(`
        query GetSupplierRFQs($supplierId: ID) {
          getSupplierRFQs(supplierId: $supplierId) {
            id
            quotationId
            status
            statusLabel
            isExpired
            isLocked
            totalAmount
            grandTotal
            depositPercent
            paymentTerms
            deliveryDays
            deliveryNote
            notes
            submittedAt
            qualityRating
            timelinessRating
            reviewNote
            lineItems {
              itemName
              unitPrice
              quantity
              subtotal
            }
            rfqId {
              id
              title
              description
              serviceCategory
              quantity
              requiredDate
              deadline
              status
              expectedQuality
              expectedPackaging
              expectedDeliveryCondition
              eventId {
                id
                title
                date
                location
              }
            }
          }
        }
      `, { supplierId: supId });

      if (rfqRes?.getSupplierRFQs) {
        setSupplierRFQs(rfqRes.getSupplierRFQs);
      }

      // 3. Load Contracts & Orders
      const orderRes = await fetchGraphQL(`
        query GetContracts($supplierId: ID) {
          getSupplierOrdersAndContracts(supplierId: $supplierId) {
            id
            contractNumber
            eventId
            vendorId
            vendorName
            eventTitle
            eventDate
            eventLocation
            serviceCategory
            description
            amount
            paymentTerms
            orderStage
            deliveryNotes
            deliveryStatus
            paymentStatus
            goodsReceiptNumber
            goodsReceiptPassed
            goodsReceiptNotes
            invoiceNumber
            invoiceDate
            invoiceTotal
            invoiceMatching3Way
            isLocked
            signedBySupplier
            signedAt
            signerName
            signerIp
            qualityRating
            deliveryRating
          }
        }
      `, { supplierId: supId });

      if (orderRes?.getSupplierOrdersAndContracts) {
        setContracts(orderRes.getSupplierOrdersAndContracts);
      }

      // 4. Load Notifications
      const notifRes = await fetchGraphQL(`
        query GetNotifs($supplierId: ID) {
          getSupplierNotifications(supplierId: $supplierId) {
            id
            title
            message
            type
            isRead
            createdAt
          }
        }
      `, { supplierId: supId });

      if (notifRes?.getSupplierNotifications) {
        setNotifications(notifRes.getSupplierNotifications);
      }

      // 5. Load Catalog (Sân bãi & thiết bị do NCC tự quản lý)
      const catalogRes = await fetchGraphQL(`
        query GetMyCatalog {
          getMySupplierCatalog {
            id
            supplierId
            supplierName
            name
            itemType
            category
            specs
            capacity
            unit
            unitPrice
            effectiveDate
            isAnomalyFlagged
            anomalyReason
            priceHistory {
              price
              unit
              effectiveDate
              changedAt
              reason
            }
            schedule {
              id
              date
              status
              reason
              eventId
              holdExpiresAt
            }
            isActive
          }
        }
      `);
      if (catalogRes?.getMySupplierCatalog) {
        setCatalogItems(catalogRes.getMySupplierCatalog);
      }

    } catch (err) {
      console.error('Lỗi tải dữ liệu Supplier Portal:', err);
    }
    setLoading(false);
  };

  // Switch filter from KPI cards
  const handleKpiCardClick = (filterType) => {
    setRfqFilter(filterType);
    setActiveSection('rfqs');
    if (setView) setView('rfqs');
  };

  // ═══ CATALOG HANDLERS (MỤC 1 ĐẶC TẢ: QUẢN LÝ DANH MỤC & GIÁ) ═══
  const handleOpenCreateCatalog = () => {
    setEditingCatalogItem(null);
    setCatalogForm({
      name: '',
      itemType: 'EQUIPMENT',
      category: 'SOUND',
      specs: '',
      capacity: 0,
      unit: 'Ngày',
      unitPrice: '',
      effectiveDate: new Date().toISOString().split('T')[0],
      reason: 'Khởi tạo mục mới'
    });
    setShowCatalogModal(true);
  };

  const handleOpenEditCatalog = (item) => {
    setEditingCatalogItem(item);
    setCatalogForm({
      name: item.name,
      itemType: item.itemType || 'EQUIPMENT',
      category: item.category || 'OTHER',
      specs: item.specs || '',
      capacity: item.capacity || 0,
      unit: item.unit || 'Ngày',
      unitPrice: item.unitPrice || '',
      effectiveDate: item.effectiveDate ? item.effectiveDate.split('T')[0] : new Date().toISOString().split('T')[0],
      reason: ''
    });
    setShowCatalogModal(true);
  };

  const handleSaveCatalogSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetchGraphQL(`
        mutation SaveCatalog($input: SupplierCatalogItemInput!) {
          saveSupplierCatalogItem(input: $input) {
            id
            name
            unitPrice
            isAnomalyFlagged
            anomalyReason
          }
        }
      `, {
        input: {
          id: editingCatalogItem?.id || null,
          name: catalogForm.name,
          itemType: catalogForm.itemType,
          category: catalogForm.category,
          specs: catalogForm.specs,
          capacity: parseInt(catalogForm.capacity) || 0,
          unit: catalogForm.unit,
          unitPrice: parseFloat(catalogForm.unitPrice) || 0,
          effectiveDate: catalogForm.effectiveDate,
          reason: catalogForm.reason || 'Cập nhật giá niêm yết'
        }
      });
      if (res?.saveSupplierCatalogItem) {
        alert('✅ Đã lưu sân / thiết bị vào danh mục thành công!');
        setShowCatalogModal(false);
        setEditingCatalogItem(null);
        loadAllData();
      }
    } catch (err) {
      alert('Lỗi lưu danh mục: ' + err.message);
    }
  };

  const handleUpdateScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!viewingScheduleItem || !newScheduleDate) return;
    try {
      const res = await fetchGraphQL(`
        mutation UpdateSched($itemId: ID!, $date: String!, $status: String!, $reason: String) {
          updateSupplierItemSchedule(itemId: $itemId, date: $date, status: $status, reason: $reason) {
            id
            name
            schedule {
              id
              date
              status
              reason
            }
          }
        }
      `, {
        itemId: viewingScheduleItem.id,
        date: newScheduleDate,
        status: newScheduleStatus,
        reason: newScheduleReason
      });
      if (res?.updateSupplierItemSchedule) {
        alert('✅ Đã cập nhật trạng thái lịch cho ngày ' + newScheduleDate);
        setNewScheduleDate('');
        setViewingScheduleItem(res.updateSupplierItemSchedule);
        loadAllData();
      }
    } catch (err) {
      alert('Lỗi cập nhật lịch: ' + err.message);
    }
  };

  const handleRespondRentalOrder = async (orderId, action, rejectionReason = '') => {
    try {
      const res = await fetchGraphQL(`
        mutation RespondOrder($orderId: ID!, $action: String!, $rejectionReason: String) {
          supplierRespondRentalOrder(orderId: $orderId, action: $action, rejectionReason: $rejectionReason) {
            success
            message
            status
          }
        }
      `, { orderId, action, rejectionReason });
      if (res?.supplierRespondRentalOrder?.success) {
        alert('✅ ' + res.supplierRespondRentalOrder.message);
        setRejectOrderTarget(null);
        setRejectionReasonInput('');
        loadAllData();
      }
    } catch (err) {
      alert('Lỗi phản hồi đơn thuê: ' + err.message);
    }
  };

  // Open Quoting Form
  const handleOpenQuoteModal = (rfqItem) => {
    setQuotingRfq(rfqItem);
    if (rfqItem.lineItems && rfqItem.lineItems.length > 0) {
      setLineItems(rfqItem.lineItems.map(li => ({ ...li })));
    } else {
      setLineItems([{ itemName: rfqItem.rfqId?.title || 'Hạng mục dịch vụ', unitPrice: 0, quantity: 1, subtotal: 0 }]);
    }
    setDepositPercent(rfqItem.depositPercent || 30);
    setPaymentTerms(rfqItem.paymentTerms || '30% tạm ứng sau khi ký HĐ, 70% quyết toán sau sự kiện');
    setDeliveryDays(rfqItem.deliveryDays || 2);
    setDeliveryNote(rfqItem.deliveryNote || '');
    setNotes(rfqItem.notes || '');
  };

  // Line item handlers
  const handleLineItemChange = (index, field, value) => {
    const updated = [...lineItems];
    updated[index][field] = value;
    if (field === 'unitPrice' || field === 'quantity') {
      const q = parseFloat(field === 'quantity' ? value : updated[index].quantity) || 0;
      const p = parseFloat(field === 'unitPrice' ? value : updated[index].unitPrice) || 0;
      updated[index].subtotal = q * p;
    }
    setLineItems(updated);
  };

  const addLineItem = () => {
    setLineItems([...lineItems, { itemName: '', unitPrice: 0, quantity: 1, subtotal: 0 }]);
  };

  const removeLineItem = (index) => {
    if (lineItems.length === 1) return;
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const calculatedTotal = lineItems.reduce((sum, item) => sum + (item.subtotal || 0), 0);

  // Submit Quotation (Kiểm tra hạn chót ở cả FE và BE)
  const handleSubmitQuotation = async (e) => {
    e.preventDefault();
    if (!quotingRfq) return;

    if (calculatedTotal <= 0) {
      alert('Vui lòng nhập đơn giá hợp lệ cho các hạng mục báo giá!');
      return;
    }

    try {
      await fetchGraphQL(`
        mutation SubmitQuote(
          $quotationId: ID!, $lineItems: [RFQLineItemInput!]!, $totalAmount: Float!,
          $depositPercent: Float, $paymentTerms: String, $deliveryDays: Int,
          $deliveryNote: String, $notes: String
        ) {
          submitQuotation(
            quotationId: $quotationId, lineItems: $lineItems, totalAmount: $totalAmount,
            depositPercent: $depositPercent, paymentTerms: $paymentTerms,
            deliveryDays: $deliveryDays, deliveryNote: $deliveryNote, notes: $notes
          ) {
            id
            status
            totalAmount
          }
        }
      `, {
        quotationId: quotingRfq.id || quotingRfq.quotationId,
        lineItems: lineItems.map(li => ({
          itemName: li.itemName,
          unitPrice: parseFloat(li.unitPrice) || 0,
          quantity: parseInt(li.quantity) || 1,
          subtotal: parseFloat(li.subtotal) || 0
        })),
        totalAmount: calculatedTotal,
        depositPercent: parseFloat(depositPercent) || 0,
        paymentTerms,
        deliveryDays: parseInt(deliveryDays) || 2,
        deliveryNote,
        notes
      });

      alert('✅ Nộp báo giá thành công! Trạng thái chuyển sang "Đang được xem xét". Ban tổ chức đã nhận được thông tin để thẩm định.');
      setQuotingRfq(null);
      loadAllData();
    } catch (err) {
      alert('❌ Lỗi: ' + (err.message || 'Không thể nộp báo giá'));
    }
  };

  // Ký số hợp đồng
  const handleSignContract = async (e) => {
    e.preventDefault();
    if (!signingContract) return;

    try {
      await fetchGraphQL(`
        mutation SignContract($contractId: ID!, $signerName: String!, $signerPosition: String, $pinCode: String) {
          signSupplierContract(contractId: $contractId, signerName: $signerName, signerPosition: $signerPosition, pinCode: $pinCode) {
            id
            isLocked
            signedBySupplier
            signedAt
            signatureCertificate
          }
        }
      `, {
        contractId: signingContract.id,
        signerName,
        signerPosition,
        pinCode
      });

      alert(`🎉 Ký số điện tử thành công! Hợp đồng đã được khóa cứng bảo mật và gửi tới Ban Tổ Chức.`);
      setSigningContract(null);
      loadAllData();
    } catch (err) {
      alert('❌ Lỗi ký hợp đồng: ' + err.message);
    }
  };

  // Cập nhật tiến độ giao hàng / hiện trường
  const handleUpdateDelivery = async (e) => {
    e.preventDefault();
    if (!deliveryContract) return;

    try {
      await fetchGraphQL(`
        mutation UpdateDelivery($contractId: ID!, $orderStage: String!, $deliveryNotes: String!) {
          updateSupplierDeliveryProgress(contractId: $contractId, orderStage: $orderStage, deliveryNotes: $deliveryNotes) {
            id
            orderStage
            deliveryNotes
          }
        }
      `, {
        contractId: deliveryContract.id,
        orderStage,
        deliveryNotes
      });

      alert('✅ Đã cập nhật tiến độ bàn giao thành công! Nhân viên tổ chức sự kiện đã nhận được thông tin.');
      setDeliveryContract(null);
      loadAllData();
    } catch (err) {
      alert('❌ Lỗi cập nhật: ' + err.message);
    }
  };

  // Gửi hóa đơn điện tử
  const handleSubmitInvoice = async (e) => {
    e.preventDefault();
    if (!invoicingContract) return;

    try {
      await fetchGraphQL(`
        mutation SendInvoice(
          $contractId: ID!, $invoiceNumber: String!, $invoiceDate: String,
          $invoicePreTax: Float, $invoiceVat: Float, $invoiceTotal: Float!,
          $invoiceLegalName: String, $invoiceUrl: String
        ) {
          submitSupplierInvoice(
            contractId: $contractId, invoiceNumber: $invoiceNumber, invoiceDate: $invoiceDate,
            invoicePreTax: $invoicePreTax, invoiceVat: $invoiceVat, invoiceTotal: $invoiceTotal,
            invoiceLegalName: $invoiceLegalName, invoiceUrl: $invoiceUrl
          ) {
            id
            invoiceNumber
            invoiceMatching3Way
            orderStage
          }
        }
      `, {
        contractId: invoicingContract.id,
        invoiceNumber: invoiceForm.invoiceNumber,
        invoiceDate: invoiceForm.invoiceDate,
        invoicePreTax: parseFloat(invoiceForm.invoicePreTax) || 0,
        invoiceVat: parseFloat(invoiceForm.invoiceVat) || 0,
        invoiceTotal: parseFloat(invoiceForm.invoiceTotal) || 0,
        invoiceLegalName: invoiceForm.invoiceLegalName || dashboardData?.profile?.companyName,
        invoiceUrl: invoiceForm.invoiceUrl
      });

      alert('✅ Gửi hóa đơn thành công! Hệ thống đã tự động đối chiếu 3 bên (Đơn mua PO - Nghiệm thu GR - Hóa đơn). Kế toán đã nhận được hồ sơ thanh toán.');
      setInvoicingContract(null);
      loadAllData();
    } catch (err) {
      alert('❌ Lỗi gửi hóa đơn: ' + err.message);
    }
  };

  // Yêu cầu đổi tài khoản ngân hàng
  const handleRequestBankChange = async (e) => {
    e.preventDefault();
    if (!bankForm.accountNumber || !bankForm.bankName || !bankForm.reason) {
      alert('Vui lòng điền đầy đủ số tài khoản, ngân hàng và lý do thay đổi!');
      return;
    }

    try {
      const supId = currentUser?.id || currentUser?._id;
      await fetchGraphQL(`
        mutation RequestBank($supplierId: ID, $newBankData: String!, $reason: String!, $documentUrl: String) {
          requestSupplierBankChange(
            supplierId: $supplierId, newBankData: $newBankData, reason: $reason, documentUrl: $documentUrl
          ) {
            id
            pendingBankChange {
              status
              bankName
              accountNumber
            }
          }
        }
      `, {
        supplierId: supId,
        newBankData: JSON.stringify({
          bankName: bankForm.bankName,
          accountNumber: bankForm.accountNumber,
          accountHolderName: bankForm.accountHolderName.toUpperCase(),
          branch: bankForm.branch
        }),
        reason: bankForm.reason,
        documentUrl: bankForm.documentUrl
      });

      alert('✅ Đã gửi yêu cầu thay đổi tài khoản ngân hàng! Trạng thái: "Chờ kế toán xác nhận". Chưa xác nhận thì hệ thống sẽ KHÔNG chi vào tài khoản mới.');
      setShowBankModal(false);
      loadAllData();
    } catch (err) {
      alert('❌ Lỗi: ' + err.message);
    }
  };

  // Yêu cầu đổi thông tin pháp nhân (MST / Tên công ty)
  const handleRequestLegalChange = async (e) => {
    e.preventDefault();
    if (!legalForm.taxCode || !legalForm.companyName || !legalForm.reason) {
      alert('Vui lòng điền đầy đủ MST, tên doanh nghiệp và lý do thay đổi!');
      return;
    }

    try {
      const supId = currentUser?.id || currentUser?._id;
      await fetchGraphQL(`
        mutation RequestLegal($supplierId: ID, $taxCode: String, $companyName: String, $reason: String!, $documentUrl: String) {
          requestSupplierLegalChange(
            supplierId: $supplierId, taxCode: $taxCode, companyName: $companyName, reason: $reason, documentUrl: $documentUrl
          ) {
            id
            pendingLegalChange {
              status
              taxCode
              companyName
            }
          }
        }
      `, {
        supplierId: supId,
        taxCode: legalForm.taxCode,
        companyName: legalForm.companyName,
        reason: legalForm.reason,
        documentUrl: legalForm.documentUrl
      });

      alert('✅ Đã gửi yêu cầu thay đổi thông tin pháp lý! Hồ sơ đang chờ Ban quản lý xét duyệt.');
      setShowLegalModal(false);
      loadAllData();
    } catch (err) {
      alert('❌ Lỗi: ' + err.message);
    }
  };

  // Gửi câu hỏi làm rõ RFQ (Ẩn danh người hỏi)
  const handleSendClarification = async (e) => {
    e.preventDefault();
    if (!selectedRfqForQA || !qaQuestion.trim()) return;

    try {
      await fetchGraphQL(`
        mutation AskQA($rfqId: ID!, $question: String!) {
          askRFQClarification(rfqId: $rfqId, question: $question) {
            id
            question
            askerName
          }
        }
      `, {
        rfqId: selectedRfqForQA.rfqId.id,
        question: qaQuestion
      });

      alert('✅ Đã gửi câu hỏi làm rõ thành công! Tên công ty của bạn đã được ẩn danh bảo mật. Câu trả lời của Ban tổ chức sẽ được hiển thị tại đây.');
      setQaQuestion('');
      // Reload clarifications
      loadClarifications(selectedRfqForQA.rfqId.id);
    } catch (err) {
      alert('❌ Lỗi: ' + err.message);
    }
  };

  const loadClarifications = async (rfqId) => {
    try {
      const res = await fetchGraphQL(`
        query GetQA($rfqId: ID!) {
          getRFQClarifications(rfqId: $rfqId) {
            id
            question
            askerName
            askedAt
            answer
            answeredByName
            answeredAt
            affectsQuotation
          }
        }
      `, { rfqId });
      if (res?.getRFQClarifications) {
        setClarifications(res.getRFQClarifications);
      }
    } catch (err) {
      console.error('Lỗi tải hỏi đáp:', err);
    }
  };

  const openQAModal = (rfqItem) => {
    setSelectedRfqForQA(rfqItem);
    loadClarifications(rfqItem.rfqId.id);
    setShowQAModal(true);
  };

  // Mark notification read
  const handleMarkNotifRead = async (id) => {
    try {
      await fetchGraphQL(`mutation MarkRead($id: ID!) { markSupplierNotificationRead(notificationId: $id) }`, { id });
      setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  // Lọc danh sách RFQ
  const filteredRFQs = useMemo(() => {
    if (rfqFilter === 'ALL') return supplierRFQs;
    if (rfqFilter === 'PENDING') return supplierRFQs.filter(q => q.status === 'SENT' && !q.isExpired);
    if (rfqFilter === 'SUBMITTED') return supplierRFQs.filter(q => q.status === 'SUBMITTED');
    if (rfqFilter === 'SELECTED') return supplierRFQs.filter(q => q.status === 'SELECTED');
    if (rfqFilter === 'REJECTED') return supplierRFQs.filter(q => q.status === 'REJECTED');
    if (rfqFilter === 'EXPIRED') return supplierRFQs.filter(q => q.status === 'EXPIRED' || q.isExpired);
    return supplierRFQs;
  }, [supplierRFQs, rfqFilter]);

  const profile = dashboardData?.profile;
  const kpis = dashboardData || {
    totalRFQs: 0, pendingRFQs: 0, submittedRFQs: 0, selectedRFQs: 0, rejectedRFQs: 0, expiredRFQs: 0
  };

  return (
    <div className="curtain-reveal" style={{ paddingBottom: 60, maxWidth: 1300, margin: '0 auto' }}>
      
      {/* ══════════════════════════════════════════════════════════
          1. HEADER CHÍNH XÁC: THÔNG TIN DOANH NGHIỆP & ĐIỂM UY TÍN
          ══════════════════════════════════════════════════════════ */}
      <div className="supplier-header-card" style={{
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
        borderRadius: 16,
        padding: '24px 28px',
        color: '#FFFFFF',
        marginBottom: 24,
        boxShadow: '0 8px 30px rgba(15,23,42,0.15)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 20
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            boxShadow: '0 4px 14px rgba(37,99,235,0.35)',
            flexShrink: 0
          }}>
            <Truck size={28} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 className="supplier-header-title" style={{ margin: 0, fontSize: '1.4rem', fontWeight: 900, color: '#FFFFFF', letterSpacing: '-0.02em', textShadow: '0 2px 4px rgba(0,0,0,0.4)' }}>
                {profile?.companyName || currentUser?.fullname || 'Nhà Cung Cấp Đối Tác'}
              </h2>
              <span className="supplier-badge-text" style={{
                background: 'rgba(37,99,235,0.35)',
                color: '#BAE6FD',
                border: '1px solid rgba(186,230,253,0.4)',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: '0.74rem',
                fontWeight: 700
              }}>
                {catalogItems.some(i => i.itemType === 'VENUE') ? '🏟️ Cung Ứng Sân Bãi & Địa Điểm Sự Kiện' : 'Đối tác Âm Nhạc & Sự Kiện'}
              </span>
            </div>
            <div className="supplier-meta-text" style={{ fontSize: '0.84rem', color: '#CBD5E1', marginTop: 6, lineHeight: 1.5 }}>
              MST: <strong style={{ color: '#FFFFFF', fontWeight: 700 }}>{profile?.taxCode || '0318991122'}</strong> • Người đại diện: <strong style={{ color: '#FFFFFF', fontWeight: 700 }}>{profile?.legalRepresentative || profile?.contactPerson || 'Nguyễn Hữu Thắng'}</strong> • Hotline: <strong className="supplier-meta-hotline" style={{ color: '#38BDF8', fontWeight: 700 }}>{profile?.phone || '0908666888'}</strong>
            </div>
            <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('catalog');
                  if (setView) setView('catalog');
                }}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#FFFFFF',
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.2s'
                }}
              >
                <Package size={15} color="#38BDF8" />
                <span>Xem & Quản Lý {catalogItems.length} Sân Bãi / Thiết Bị Cung Ứng ➔</span>
              </button>
            </div>
          </div>
        </div>

        {/* Điểm uy tín tính từ dữ liệu thật (Yêu cầu 5) */}
        <div style={{
          background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.16)',
          borderRadius: 12,
          padding: '12px 18px',
          textAlign: 'right',
          cursor: 'pointer'
        }}
        onClick={() => setShowScoreModal(true)}
        title="Bấm để xem công thức tính điểm chi tiết"
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6, marginBottom: 2 }}>
            <Star size={18} fill="#FACC15" color="#FACC15" />
            <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FACC15' }}>
              {dashboardData?.hasRatingData && dashboardData?.avgRating ? dashboardData.avgRating.toFixed(1) : 'Chưa có đánh giá'}
            </span>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#CBD5E1', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
            Điểm uy tín: <strong style={{ color: dashboardData?.reliabilityScore ? '#34D399' : '#94A3B8' }}>
              {dashboardData?.hasRatingData && dashboardData?.reliabilityScore ? `${dashboardData.reliabilityScore}/100` : 'Chưa có đánh giá'}
            </strong>
            <Info size={13} color="#94A3B8" />
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          2. THẺ KPI NHẤT QUÁN 100% (MỖI THẺ BẤM ĐƯỢC ĐỂ LỌC DANH SÁCH)
          ══════════════════════════════════════════════════════════ */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: 12,
        marginBottom: 24
      }}>
        {/* Thẻ 0: Danh Mục Cung Ứng */}
        <div 
          onClick={() => {
            setActiveSection('catalog');
            if (setView) setView('catalog');
          }}
          style={{
            background: activeSection === 'catalog' ? '#EFF6FF' : '#FFFFFF',
            border: activeSection === 'catalog' ? '2px solid #2563EB' : '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '16px 14px',
            cursor: 'pointer',
            transition: 'all 0.15s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Package size={13} /> Sân & Thiết Bị
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0F172A', margin: '4px 0' }}>
            {catalogItems.length}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#2563EB', fontWeight: 600 }}>Quản lý danh mục ➔</div>
        </div>

        {/* Thẻ 1: Tổng RFQ */}
        <div 
          onClick={() => handleKpiCardClick('ALL')}
          style={{
            background: rfqFilter === 'ALL' && activeSection === 'rfqs' ? '#EFF6FF' : '#FFFFFF',
            border: rfqFilter === 'ALL' && activeSection === 'rfqs' ? '2px solid #2563EB' : '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '16px 14px',
            cursor: 'pointer',
            transition: 'all 0.15s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Tổng RFQ Mời</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0F172A', margin: '4px 0' }}>
            {kpis.totalRFQs}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#2563EB', fontWeight: 600 }}>Tất cả gói thầu ➔</div>
        </div>

        {/* Thẻ 2: Chờ Nộp Báo Giá */}
        <div 
          onClick={() => handleKpiCardClick('PENDING')}
          style={{
            background: rfqFilter === 'PENDING' && activeSection === 'rfqs' ? '#FFFBEB' : '#FFFFFF',
            border: rfqFilter === 'PENDING' && activeSection === 'rfqs' ? '2px solid #D97706' : '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '16px 14px',
            cursor: 'pointer',
            transition: 'all 0.15s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#D97706', textTransform: 'uppercase' }}>Chờ Nộp Báo Giá</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#D97706', margin: '4px 0' }}>
            {kpis.pendingRFQs}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Còn hạn phản hồi</div>
        </div>

        {/* Thẻ 3: Đang Được Xem Xét (Thay cho Bảng so sánh) */}
        <div 
          onClick={() => handleKpiCardClick('SUBMITTED')}
          style={{
            background: rfqFilter === 'SUBMITTED' && activeSection === 'rfqs' ? '#EFF6FF' : '#FFFFFF',
            border: rfqFilter === 'SUBMITTED' && activeSection === 'rfqs' ? '2px solid #2563EB' : '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '16px 14px',
            cursor: 'pointer',
            transition: 'all 0.15s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#2563EB', textTransform: 'uppercase' }}>Đang Được Xem Xét</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#2563EB', margin: '4px 0' }}>
            {kpis.submittedRFQs}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>BTC đang thẩm định</div>
        </div>

        {/* Thẻ 4: Trúng Thầu (SELECTED) */}
        <div 
          onClick={() => handleKpiCardClick('SELECTED')}
          style={{
            background: rfqFilter === 'SELECTED' && activeSection === 'rfqs' ? '#ECFDF5' : '#FFFFFF',
            border: rfqFilter === 'SELECTED' && activeSection === 'rfqs' ? '2px solid #10B981' : '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '16px 14px',
            cursor: 'pointer',
            transition: 'all 0.15s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#10B981', textTransform: 'uppercase' }}>Gói Thầu Trúng</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#10B981', margin: '4px 0' }}>
            {kpis.selectedRFQs}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#059669' }}>Ký HĐ & cung ứng</div>
        </div>

        {/* Thẻ 5: Không Trúng */}
        <div 
          onClick={() => handleKpiCardClick('REJECTED')}
          style={{
            background: rfqFilter === 'REJECTED' && activeSection === 'rfqs' ? '#F8FAFC' : '#FFFFFF',
            border: rfqFilter === 'REJECTED' && activeSection === 'rfqs' ? '2px solid #64748B' : '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '16px 14px',
            cursor: 'pointer',
            transition: 'all 0.15s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Không Trúng</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#64748B', margin: '4px 0' }}>
            {kpis.rejectedRFQs}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Đã hoàn tất chọn</div>
        </div>

        {/* Thẻ 6: Quá Hạn */}
        <div 
          onClick={() => handleKpiCardClick('EXPIRED')}
          style={{
            background: rfqFilter === 'EXPIRED' && activeSection === 'rfqs' ? '#FEF2F2' : '#FFFFFF',
            border: rfqFilter === 'EXPIRED' && activeSection === 'rfqs' ? '2px solid #DC2626' : '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '16px 14px',
            cursor: 'pointer',
            transition: 'all 0.15s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#DC2626', textTransform: 'uppercase' }}>Đã Quá Hạn</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#DC2626', margin: '4px 0' }}>
            {kpis.expiredRFQs}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#EF4444' }}>Đã khóa nộp</div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          3. NỘI DUNG TƯƠNG ỨNG VỚI MENU ĐANG CHỌN (KHÔNG TAB TRÙNG)
          ══════════════════════════════════════════════════════════ */}

      {/* MỤC 1: TỔNG QUAN & DANH SÁCH VIỆC CẦN LÀM (YÊU CẦU 2) */}
      {activeSection === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          {/* Box Việc Cần Làm */}
          <div style={{
            background: '#FFFFFF',
            borderRadius: 16,
            border: '1px solid #E2E8F0',
            padding: '24px 28px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={20} color="#D97706" />
                  Việc Cần Xử Lý Ngay (Đếm Ngược Thời Gian Thực)
                </h3>
                <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
                  Tự động xếp theo mức độ khẩn cấp theo múi giờ chuẩn Asia/Ho_Chi_Minh. Quá hạn hệ thống sẽ tự khóa nộp báo giá.
                </div>
              </div>
              <button 
                onClick={loadAllData}
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  color: '#334155',
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <RefreshCw size={14} /> Làm mới
              </button>
            </div>

            {kpis.todoList && kpis.todoList.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {kpis.todoList.map(item => (
                  <div key={item.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 18px',
                    borderRadius: 10,
                    background: item.isExpired ? '#FEF2F2' : '#FFFBEB',
                    border: item.isExpired ? '1px solid #FCA5A5' : '1px solid #FDE68A',
                    flexWrap: 'wrap',
                    gap: 14
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span style={{
                        background: item.isExpired ? '#DC2626' : '#EA580C',
                        color: '#FFFFFF',
                        padding: '4px 10px',
                        borderRadius: 6,
                        fontSize: '0.72rem',
                        fontWeight: 800
                      }}>
                        {item.isExpired ? 'QUÁ HẠN' : 'CẦN BÁO GIÁ'}
                      </span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#0F172A' }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: 2 }}>
                          🎪 Sự kiện: <strong style={{ color: '#1E293B' }}>{item.eventTitle}</strong> ({item.eventDate}) • Hạng mục: <strong>{item.serviceCategory}</strong>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{ textAlign: 'right', fontSize: '0.8rem' }}>
                        <div style={{ color: '#64748B', fontWeight: 600 }}>Hạn chót (Asia/Ho_Chi_Minh):</div>
                        <div style={{ color: item.isExpired ? '#DC2626' : '#D97706', fontWeight: 800 }}>
                          {item.deadline} ({item.remainingTimeText})
                        </div>
                      </div>

                      {item.isExpired ? (
                        <button
                          disabled
                          style={{
                            background: '#F1F5F9',
                            color: 'var(--text-muted)',
                            border: '1px solid #CBD5E1',
                            padding: '8px 16px',
                            borderRadius: 8,
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'not-allowed',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6
                          }}
                        >
                          <Lock size={14} /> Đã Khóa Nộp
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            const found = supplierRFQs.find(q => q.id === item.quotationId);
                            if (found) handleOpenQuoteModal(found);
                          }}
                          style={{
                            background: '#2563EB',
                            color: '#FFFFFF',
                            border: 'none',
                            padding: '8px 18px',
                            borderRadius: 8,
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            boxShadow: '0 2px 6px rgba(37,99,235,0.3)'
                          }}
                        >
                          <Send size={14} color="#FFFFFF" /> Báo Giá Ngay
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                <CheckCircle size={36} color="#10B981" style={{ margin: '0 auto 10px' }} />
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0F172A' }}>Tuyệt vời! Không có yêu cầu báo giá nào cần xử lý khẩn</div>
                <div style={{ fontSize: '0.82rem', marginTop: 4 }}>Tất cả các RFQ đã được nộp báo giá đúng hạn hoặc chưa có lời mời mới.</div>
              </div>
            )}
          </div>

          {/* Hợp Đồng Chờ Ký Số Ngay Tại Trang Chủ */}
          {contracts.filter(c => !c.signedBySupplier && c.amount > 0).length > 0 && (
            <div style={{
              background: '#FFFFFF',
              borderRadius: 16,
              border: '1px solid #BFDBFE',
              padding: '22px 26px',
              boxShadow: '0 2px 10px rgba(37,99,235,0.06)'
            }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0 0 14px', color: '#1D4ED8', display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileCheck size={20} color="#1D4ED8" />
                Hợp Đồng Đã Chốt Thầu Chờ Ký Số Điện Tử (Yêu cầu 12)
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {contracts.filter(c => !c.signedBySupplier && c.amount > 0).map(c => (
                  <div key={c.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 16px',
                    borderRadius: 8,
                    background: '#EFF6FF',
                    border: '1px solid #DBEAFE'
                  }}>
                    <div>
                      <div style={{ fontWeight: 800, color: '#0F172A' }}>{c.description || 'Gói thầu âm nhạc trúng chọn'}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748B' }}>Sự kiện: {c.eventTitle} • Giá trị: <strong style={{ color: '#1D4ED8' }}>{formatMoney(c.amount)}</strong></div>
                    </div>
                    <button
                      onClick={() => setSigningContract(c)}
                      style={{
                        background: '#10B981',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '8px 18px',
                        borderRadius: 8,
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <FileCheck size={15} color="#FFFFFF" /> Xem & Ký Số Ngay
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Danh mục Sân bãi & Thiết bị Đang Cung Ứng (Tóm Tắt) */}
          <div style={{
            background: '#FFFFFF',
            borderRadius: 16,
            border: '1px solid #E2E8F0',
            padding: '24px 28px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Package size={20} color="#2563EB" />
                  Danh Mục Sân Bãi &amp; Thiết Bị Của Đơn Vị ({catalogItems.length} hạng mục)
                </h3>
                <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
                  Tất cả các sân vận động, trung tâm sự kiện và thiết bị kỹ thuật do đơn vị sở hữu và quản lý trên hệ thống Lumina.
                </div>
              </div>
              <button
                onClick={() => {
                  setActiveSection('catalog');
                  if (setView) setView('catalog');
                }}
                style={{
                  background: '#2563EB',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: 8,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                Vào Quản Lý Chi Tiết ➔
              </button>
            </div>

            {catalogItems.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 14 }}>
                {catalogItems.map(item => (
                  <div key={item.id} style={{
                    padding: '16px 18px',
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12
                  }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0F172A' }}>{item.name}</div>
                        <span style={{
                          background: item.itemType === 'VENUE' ? '#EFF6FF' : '#F1F5F9',
                          color: item.itemType === 'VENUE' ? '#2563EB' : '#475569',
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          flexShrink: 0
                        }}>
                          {item.itemType === 'VENUE' ? '🏟️ Sân bãi' : '⚡ Thiết bị'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: 6, lineHeight: 1.45 }}>
                        {item.specs || (item.capacity ? `Sức chứa: ${item.capacity.toLocaleString('vi-VN')} người` : '')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                        Đơn giá: <strong style={{ color: '#0F172A', fontSize: '0.94rem' }}>{formatMoney(item.unitPrice)}</strong> /{item.unit}
                      </div>
                      <button
                        onClick={() => {
                          setActiveSection('catalog');
                          if (setView) setView('catalog');
                        }}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          color: '#1D4ED8',
                          padding: '4px 12px',
                          borderRadius: 6,
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Chi tiết &amp; Lịch ➔
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '24px 20px', color: '#64748B' }}>
                <Package size={32} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>Chưa có sân hoặc thiết bị trong danh mục</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MỤC 1.5: DANH MỤC SÂN BÃI & THIẾT BỊ DO NCC TỰ QUẢN LÝ (MỤC 1 ĐẶC TẢ)
         ══════════════════════════════════════════════════════════════════ */}
      {activeSection === 'catalog' && (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Package size={24} color="#2563EB" /> Danh Mục Sân &amp; Thiết Bị Cung Ứng
              </h3>
              <div style={{ fontSize: '0.84rem', color: '#64748B', marginTop: 4 }}>
                Nhà cung cấp chủ động quản lý thông số, đơn vị tính, đơn giá niêm yết và lịch rảnh/bận. Sửa giá chỉ áp dụng cho đơn và báo giá MỚI.
              </div>
            </div>

            <button
              onClick={handleOpenCreateCatalog}
              style={{
                background: '#2563EB',
                color: '#FFFFFF',
                border: 'none',
                padding: '10px 18px',
                borderRadius: 8,
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 2px 8px rgba(37,99,235,0.25)'
              }}
            >
              <Plus size={16} /> + Thêm Sân / Thiết Bị Mới
            </button>
          </div>

          {/* Filter Pills */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: `Tất cả (${catalogItems.length})` },
              { id: 'VENUE', label: `Sân tổ chức (${catalogItems.filter(i => i.itemType === 'VENUE').length})` },
              { id: 'SOUND', label: `Âm thanh (${catalogItems.filter(i => i.category === 'SOUND').length})` },
              { id: 'LIGHTING', label: `Ánh sáng (${catalogItems.filter(i => i.category === 'LIGHTING').length})` },
              { id: 'LED_SCREEN', label: `Màn hình LED (${catalogItems.filter(i => i.category === 'LED_SCREEN').length})` },
              { id: 'STAGE', label: `Sân khấu & Truss (${catalogItems.filter(i => i.category === 'STAGE').length})` },
              { id: 'FLAGGED', label: `⚠️ Cảnh báo giá bất thường (${catalogItems.filter(i => i.isAnomalyFlagged).length})` }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setCatalogFilter(f.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: 20,
                  fontSize: '0.82rem',
                  fontWeight: catalogFilter === f.id ? 800 : 600,
                  border: catalogFilter === f.id ? '2px solid #2563EB' : '1px solid #CBD5E1',
                  background: catalogFilter === f.id ? '#EFF6FF' : '#F8FAFC',
                  color: catalogFilter === f.id ? '#1D4ED8' : '#475569',
                  cursor: 'pointer'
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Items Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#475569' }}>
                  <th style={{ padding: '12px 14px' }}>TÊN SÂN / THIẾT BỊ</th>
                  <th style={{ padding: '12px 14px' }}>PHÂN LOẠI</th>
                  <th style={{ padding: '12px 14px' }}>THÔNG SỐ &amp; QUY MÔ</th>
                  <th style={{ padding: '12px 14px' }}>ĐƠN VỊ TÍNH</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>ĐƠN GIÁ NIÊM YẾT</th>
                  <th style={{ padding: '12px 14px', textAlign: 'center' }}>TRẠNG THÁI GIÁ</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>THAO TÁC</th>
                </tr>
              </thead>
              <tbody>
                {catalogItems
                  .filter(item => {
                    if (catalogFilter === 'ALL') return true;
                    if (catalogFilter === 'VENUE') return item.itemType === 'VENUE';
                    if (catalogFilter === 'FLAGGED') return item.isAnomalyFlagged;
                    return item.category === catalogFilter;
                  })
                  .map(item => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.9rem' }}>{item.name}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 2 }}>
                          Hiệu lực từ: {item.effectiveDate ? new Date(item.effectiveDate).toLocaleDateString('vi-VN') : 'Đang áp dụng'}
                        </div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{
                          background: item.itemType === 'VENUE' ? '#EFF6FF' : '#F1F5F9',
                          color: item.itemType === 'VENUE' ? '#2563EB' : '#475569',
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontWeight: 700,
                          fontSize: '0.74rem'
                        }}>
                          {item.itemType === 'VENUE' ? '🏟️ Sân tổ chức' : '⚡ ' + item.category}
                        </span>
                      </td>
                      <td style={{ padding: '14px', maxWidth: 220 }}>
                        <div style={{ color: '#334155', fontSize: '0.8rem', lineHeight: 1.4 }}>
                          {item.specs || (item.capacity ? `Sức chứa: ${item.capacity.toLocaleString('vi-VN')} người` : '--')}
                        </div>
                      </td>
                      <td style={{ padding: '14px', fontWeight: 600, color: '#475569' }}>
                        {item.unit}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'right' }}>
                        <strong style={{ color: '#0F172A', fontSize: '0.95rem' }}>
                          {formatMoney(item.unitPrice)}
                        </strong>
                      </td>
                      <td style={{ padding: '14px', textAlign: 'center' }}>
                        {item.isAnomalyFlagged ? (
                          <span style={{
                            background: '#FEF2F2',
                            color: '#DC2626',
                            border: '1px solid #FCA5A5',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontWeight: 800,
                            fontSize: '0.72rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }} title={item.anomalyReason}>
                            <AlertTriangle size={12} /> Bất Thường
                          </span>
                        ) : (
                          <span style={{
                            background: '#ECFDF5',
                            color: '#059669',
                            border: '1px solid #A7F3D0',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontWeight: 700,
                            fontSize: '0.72rem'
                          }}>
                            ✓ Chuẩn niêm yết
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setViewingScheduleItem(item)}
                            style={{
                              background: '#F0FDF4',
                              border: '1px solid #BBF7D0',
                              color: '#16A34A',
                              padding: '5px 10px',
                              borderRadius: 6,
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                            title="Quản lý lịch rảnh / bận"
                          >
                            📅 Lịch ({item.schedule?.length || 0})
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewingHistoryItem(item)}
                            style={{
                              background: '#F8FAFC',
                              border: '1px solid #CBD5E1',
                              color: '#475569',
                              padding: '5px 10px',
                              borderRadius: 6,
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                            title="Xem lịch sử thay đổi giá"
                          >
                            📜 Lịch sử ({item.priceHistory?.length || 1})
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditCatalog(item)}
                            style={{
                              background: '#EFF6FF',
                              border: '1px solid #BFDBFE',
                              color: '#1D4ED8',
                              padding: '5px 10px',
                              borderRadius: 6,
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Sửa Giá
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>

            {catalogItems.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
                <Package size={40} color="#94A3B8" style={{ margin: '0 auto 10px' }} />
                <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0F172A' }}>Chưa có sân hoặc thiết bị nào trong danh mục</div>
                <div style={{ fontSize: '0.84rem', marginTop: 4, marginBottom: 14 }}>Hãy thêm các thiết bị âm thanh, ánh sáng hoặc sân bãi của đơn vị bạn để sẵn sàng nhận báo giá.</div>
                <button
                  onClick={handleOpenCreateCatalog}
                  style={{
                    background: '#2563EB',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '8px 18px',
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  + Thêm Mục Đầu Tiên
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MỤC 2: DANH SÁCH YÊU CẦU BÁO GIÁ (RFQ) */}
      {activeSection === 'rfqs' && (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                Danh Sách Yêu Cầu Báo Giá Được Mời (RFQ)
              </h3>
              <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
                🔒 Phân quyền bảo mật backend: Nhà cung cấp chỉ thấy RFQ được mời và báo giá của chính mình.
              </div>
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {[
                { key: 'ALL', label: `Tất cả (${kpis.totalRFQs})` },
                { key: 'PENDING', label: `Chờ nộp (${kpis.pendingRFQs})` },
                { key: 'SUBMITTED', label: `Đang xem xét (${kpis.submittedRFQs})` },
                { key: 'SELECTED', label: `Trúng thầu (${kpis.selectedRFQs})` },
                { key: 'REJECTED', label: `Không trúng (${kpis.rejectedRFQs})` },
                { key: 'EXPIRED', label: `Quá hạn (${kpis.expiredRFQs})` }
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => setRfqFilter(f.key)}
                  style={{
                    background: rfqFilter === f.key ? '#0F172A' : '#F1F5F9',
                    color: rfqFilter === f.key ? '#FFFFFF' : '#475569',
                    border: 'none',
                    padding: '5px 12px',
                    borderRadius: 999,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRFQs.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {filteredRFQs.map(item => {
                const rfq = item.rfqId;
                if (!rfq) return null;

                const isExpired = item.isExpired;
                const isSubmitted = item.status === 'SUBMITTED';
                const isSelected = item.status === 'SELECTED';
                const isRejected = item.status === 'REJECTED';

                return (
                  <div key={item.id} style={{
                    border: isSelected ? '1.5px solid #10B981' : isSubmitted ? '1px solid #BFDBFE' : isExpired ? '1px solid #FCA5A5' : '1px solid #E2E8F0',
                    borderRadius: 12,
                    padding: 18,
                    background: isSelected ? '#F0FDF4' : isSubmitted ? '#F8FAFC' : isExpired ? '#FEF2F2' : '#FFFFFF'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>{rfq.title}</span>
                          <span style={{
                            background: '#EFF6FF',
                            color: '#1D4ED8',
                            border: '1px solid #BFDBFE',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: '0.74rem',
                            fontWeight: 700
                          }}>
                            {rfq.serviceCategory}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.84rem', color: '#2563EB', marginTop: 4, fontWeight: 600 }}>
                          🎪 Sự kiện: {rfq.eventId?.title || 'Sự kiện âm nhạc'} ({rfq.eventId?.date ? new Date(rfq.eventId.date).toLocaleDateString('vi-VN') : '—'})
                        </div>
                        <p style={{ margin: '8px 0 0', fontSize: '0.84rem', color: '#475569', lineHeight: 1.5 }}>
                          {rfq.description || 'Chưa có mô tả yêu cầu kỹ thuật'}
                        </p>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <span style={{
                          background: isSelected ? '#10B981' : isSubmitted ? '#2563EB' : isExpired ? '#DC2626' : isRejected ? '#64748B' : '#EA580C',
                          color: '#FFFFFF',
                          padding: '4px 10px',
                          borderRadius: 6,
                          fontSize: '0.74rem',
                          fontWeight: 800
                        }}>
                          {item.statusLabel}
                        </span>
                        <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 6 }}>
                          Hạn chót: <strong style={{ color: isExpired ? '#DC2626' : '#0F172A' }}>
                            {rfq.deadline ? new Date(rfq.deadline).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—'}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Bar */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderTop: '1px solid #E2E8F0',
                      paddingTop: 12,
                      marginTop: 14,
                      flexWrap: 'wrap',
                      gap: 10
                    }}>
                      <div>
                        <span style={{ fontSize: '0.84rem', color: '#64748B' }}>
                          Giá bạn đã báo: <strong style={{ color: '#0F172A', fontSize: '0.95rem' }}>{item.totalAmount > 0 ? formatMoney(item.totalAmount) : 'Chưa nộp báo giá'}</strong>
                        </span>
                        {item.submittedAt && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 10 }}>
                            (Nộp lúc {new Date(item.submittedAt).toLocaleString('vi-VN')})
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {/* Nút Hỏi đáp làm rõ RFQ (Yêu cầu 10) */}
                        <button
                          onClick={() => openQAModal(item)}
                          style={{
                            background: '#F8FAFC',
                            border: '1px solid #CBD5E1',
                            color: '#475569',
                            padding: '6px 12px',
                            borderRadius: 7,
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                        >
                          <HelpCircle size={14} /> Hỏi đáp làm rõ
                        </button>

                        {!isExpired && item.status === 'SENT' && (
                          <button
                            onClick={() => handleOpenQuoteModal(item)}
                            style={{
                              background: '#2563EB',
                              color: '#FFFFFF',
                              border: 'none',
                              padding: '7px 16px',
                              borderRadius: 7,
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6
                            }}
                          >
                            <Send size={14} color="#FFFFFF" /> Báo Giá Ngay
                          </button>
                        )}

                        {!isExpired && isSubmitted && (
                          <button
                            onClick={() => handleOpenQuoteModal(item)}
                            style={{
                              background: '#EFF6FF',
                              border: '1px solid #BFDBFE',
                              color: '#1D4ED8',
                              padding: '6px 14px',
                              borderRadius: 7,
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Chỉnh Sửa Báo Giá (Trước Hạn)
                          </button>
                        )}

                        {isExpired && !isSelected && (
                          <span style={{ fontSize: '0.8rem', color: '#DC2626', fontWeight: 600 }}>
                            ⛔ Đã qua hạn chót. Hệ thống đã khóa nộp báo giá.
                          </span>
                        )}

                        {isSelected && (
                          <button
                            onClick={() => {
                              setActiveSection('contracts');
                              if (setView) setView('contracts');
                            }}
                            style={{
                              background: '#10B981',
                              color: '#FFFFFF',
                              border: 'none',
                              padding: '6px 14px',
                              borderRadius: 7,
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6
                            }}
                          >
                            <FileCheck size={14} color="#FFFFFF" /> Xem Hợp Đồng Trúng Thầu ➔
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
              <Package size={40} color="#94A3B8" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0F172A' }}>Không tìm thấy RFQ nào trong mục này</div>
              <div style={{ fontSize: '0.82rem', marginTop: 4 }}>Khi Ban tổ chức các sự kiện âm nhạc gửi thư mời báo giá, thông tin sẽ xuất hiện tại đây.</div>
            </div>
          )}
        </div>
      )}

      {/* MỤC 3: THEO DÕI ĐƠN HÀNG & BÀN GIAO HIỆN TRƯỜNG (YÊU CẦU 8) */}
      {activeSection === 'orders' && (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
              Theo Dõi Đơn Hàng & Tiến Độ Bàn Giao Hiện Trường
            </h3>
            <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
              Chu trình 6 bước: Đã đặt ➔ Đang giao ➔ Bàn giao hiện trường ➔ Nghiệm thu đạt chuẩn ➔ Xuất hóa đơn ➔ Đã thanh toán
            </div>
          </div>

          {contracts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {contracts.map(c => {
                const stages = [
                  { key: 'ORDERED', label: '1. Đã đặt' },
                  { key: 'IN_DELIVERY', label: '2. Đang giao' },
                  { key: 'DELIVERED', label: '3. Bàn giao' },
                  { key: 'INSPECTED', label: '4. Nghiệm thu' },
                  { key: 'INVOICED', label: '5. Hóa đơn' },
                  { key: 'PAID', label: '6. Đã thanh toán' }
                ];
                const stageIndex = stages.findIndex(s => s.key === c.orderStage);
                const currentIdx = stageIndex >= 0 ? stageIndex : 0;

                return (
                  <div key={c.id} style={{
                    border: '1px solid #CBD5E1',
                    borderRadius: 12,
                    padding: 20,
                    background: '#FFFFFF'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0F172A' }}>
                            {c.description || 'Gói thầu âm thanh / ánh sáng'}
                          </span>
                          <span style={{
                            background: '#ECFDF5',
                            color: '#059669',
                            border: '1px solid #A7F3D0',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: '0.72rem',
                            fontWeight: 800
                          }}>
                            {c.contractNumber || 'HỢP ĐỒNG ĐÃ DUYỆT'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.84rem', color: '#2563EB', marginTop: 4 }}>
                          🎪 Sự kiện: {c.eventTitle} ({c.eventDate}) • Địa điểm: {c.eventLocation}
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Giá trị gói thầu</div>
                        <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#0F172A' }}>
                          {formatMoney(c.amount)}
                        </div>
                      </div>
                    </div>

                    {/* Stage Progress Bar (6 bước) */}
                    <div style={{ margin: '18px 0', background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
                        {stages.map((st, idx) => {
                          const isDone = idx <= currentIdx;
                          const isCurrent = idx === currentIdx;
                          return (
                            <div key={st.key} style={{ textAlign: 'center' }}>
                              <div style={{
                                height: 6,
                                borderRadius: 999,
                                background: isDone ? '#10B981' : '#E2E8F0',
                                marginBottom: 6
                              }} />
                              <span style={{
                                fontSize: '0.72rem',
                                fontWeight: isCurrent ? 800 : 600,
                                color: isCurrent ? '#0F172A' : isDone ? '#059669' : '#94A3B8'
                              }}>
                                {st.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Delivery & Inspection Notes */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, fontSize: '0.82rem', background: '#F8FAFC', padding: 12, borderRadius: 8 }}>
                      <div>
                        <div style={{ color: '#64748B', fontSize: '0.74rem' }}>Tiến độ bàn giao:</div>
                        <div style={{ fontWeight: 700, color: '#0F172A', marginTop: 2 }}>
                          {c.deliveryNotes || 'Đang chuẩn bị trang thiết bị'}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: '#64748B', fontSize: '0.74rem' }}>Biên bản nghiệm thu (GR):</div>
                        <div style={{ fontWeight: 700, color: c.goodsReceiptPassed ? '#059669' : '#D97706', marginTop: 2 }}>
                          {c.goodsReceiptPassed ? `✅ Đạt (${c.goodsReceiptNumber})` : '⏳ Chờ kiểm tra tại sự kiện'}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: '#64748B', fontSize: '0.74rem' }}>Hóa đơn điện tử:</div>
                        <div style={{ fontWeight: 700, color: c.invoiceNumber ? '#2563EB' : '#94A3B8', marginTop: 2 }}>
                          {c.invoiceNumber ? `Đã gửi (${c.invoiceNumber})` : 'Chưa gửi hóa đơn'}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                      {/* XÁC NHẬN / TỪ CHỐI ĐƠN THUÊ CHÍNH THỨC (MỤC 5 ĐẶC TẢ) */}
                      {c.status === 'PENDING_SIGN' && (
                        <>
                          <button
                            onClick={() => handleRespondRentalOrder(c.id, 'CONFIRM')}
                            style={{
                              background: '#10B981',
                              color: '#FFFFFF',
                              border: 'none',
                              padding: '7px 16px',
                              borderRadius: 7,
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6
                            }}
                          >
                            <CheckCircle size={14} /> Xác Nhận Cho Thuê (Chốt Giá)
                          </button>
                          <button
                            onClick={() => {
                              setRejectOrderTarget(c);
                              setRejectionReasonInput('');
                            }}
                            style={{
                              background: '#FEF2F2',
                              border: '1px solid #FCA5A5',
                              color: '#DC2626',
                              padding: '7px 16px',
                              borderRadius: 7,
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Từ Chối Cung Cấp
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => {
                          setDeliveryContract(c);
                          setDeliveryNotes(c.deliveryNotes || '');
                          setOrderStage(c.orderStage || 'IN_DELIVERY');
                        }}
                        style={{
                          background: '#EFF6FF',
                          border: '1px solid #BFDBFE',
                          color: '#1D4ED8',
                          padding: '7px 16px',
                          borderRadius: 7,
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        <Activity size={14} /> Cập Nhật Tiến Độ Bàn Giao
                      </button>

                      {c.orderStage === 'INSPECTED' && !c.invoiceNumber && (
                        <button
                          onClick={() => {
                            setInvoicingContract(c);
                            setInvoiceForm({
                              invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
                              invoiceDate: new Date().toISOString().split('T')[0],
                              invoicePreTax: Math.round(c.amount / 1.08),
                              invoiceVat: Math.round(c.amount - (c.amount / 1.08)),
                              invoiceTotal: c.amount,
                              invoiceLegalName: profile?.companyName || '',
                              invoiceUrl: ''
                            });
                          }}
                          style={{
                            background: '#2563EB',
                            color: '#FFFFFF',
                            border: 'none',
                            padding: '7px 16px',
                            borderRadius: 7,
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6
                          }}
                        >
                          <Receipt size={14} color="#FFFFFF" /> Gửi Hóa Đơn Cho PO Này
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
              <Truck size={40} color="#94A3B8" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0F172A' }}>Chưa có đơn hàng nào đang thực hiện</div>
              <div style={{ fontSize: '0.82rem', marginTop: 4 }}>Khi gói thầu được trúng chọn (SELECTED) và ký hợp đồng, tiến độ bàn giao sẽ hiển thị tại đây.</div>
            </div>
          )}
        </div>
      )}

      {/* MỤC 4: HỢP ĐỒNG & KÝ SỐ ĐIỆN TỬ (YÊU CẦU 12) */}
      {activeSection === 'contracts' && (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
              Hợp Đồng Kinh Tế & Ký Số Điện Tử
            </h3>
            <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
              Hợp đồng sau khi ký số sẽ được khóa cứng pháp lý, ghi nhận nhật ký (người ký, thời điểm, địa chỉ IP).
            </div>
          </div>

          {contracts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {contracts.map(c => (
                <div key={c.id} style={{
                  border: c.signedBySupplier ? '1px solid #CBD5E1' : '1.5px solid #F59E0B',
                  borderRadius: 12,
                  padding: 18,
                  background: c.signedBySupplier ? '#F8FAFC' : '#FFFBEB'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>{c.description || 'Hợp đồng cung ứng thiết bị'}</span>
                        <span style={{
                          background: c.signedBySupplier ? '#ECFDF5' : '#FEF3C7',
                          color: c.signedBySupplier ? '#059669' : '#D97706',
                          border: c.signedBySupplier ? '1px solid #A7F3D0' : '1px solid #FDE68A',
                          padding: '2px 8px',
                          borderRadius: 6,
                          fontSize: '0.74rem',
                          fontWeight: 800
                        }}>
                          {c.signedBySupplier ? '✅ ĐÃ KÝ SỐ (LOCKED)' : '⏳ CHỜ KÝ SỐ'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: '#2563EB', marginTop: 4 }}>
                        Sự kiện: {c.eventTitle} ({c.eventDate})
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
                        Điều khoản thanh toán: {c.paymentTerms || '30% tạm ứng, 70% tất toán sau nghiệm thu'}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Giá trị hợp đồng</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A' }}>{formatMoney(c.amount)}</div>
                    </div>
                  </div>

                  {c.signedBySupplier && (
                    <div style={{
                      marginTop: 12,
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 8,
                      padding: '10px 14px',
                      fontSize: '0.78rem',
                      color: '#475569'
                    }}>
                      🔒 Đã ký số bởi: <strong>{c.signerName}</strong> ({c.signerPosition || 'Đại diện theo pháp luật'}) • Thời điểm: <strong>{c.signedAt ? new Date(c.signedAt).toLocaleString('vi-VN') : '—'}</strong> • IP: <code>{c.signerIp || '127.0.0.1'}</code>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                    {!c.signedBySupplier ? (
                      <button
                        onClick={() => setSigningContract(c)}
                        style={{
                          background: '#10B981',
                          color: '#FFFFFF',
                          border: 'none',
                          padding: '7px 18px',
                          borderRadius: 7,
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        <FileCheck size={15} color="#FFFFFF" /> Xem Văn Bản & Ký Số
                      </button>
                    ) : (
                      <button
                        onClick={() => alert(`Chứng chỉ số Lumina EMS: CERT-LUMINA-${c.id}\nHợp đồng đã có hiệu lực pháp lý và khóa sửa đổi.`)}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          color: '#334155',
                          padding: '6px 14px',
                          borderRadius: 7,
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Xem Chứng Chỉ Số Ký Điện Tử
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
              Chưa có hợp đồng nào cần ký.
            </div>
          )}
        </div>
      )}

      {/* MỤC 5: HÓA ĐƠN & ĐỐI SOÁT 3 BÊN (YÊU CẦU 9) */}
      {activeSection === 'invoices' && (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
              Hóa Đơn Điện Tử & Đối Chiếu 3 Bên (3-Way Matching)
            </h3>
            <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
              Hệ thống tự động so khớp: Đơn đặt hàng (PO) ↔ Biên bản nghiệm thu hiện trường (GR) ↔ Hóa đơn điện tử của nhà cung cấp.
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#64748B', fontSize: '0.76rem', textTransform: 'uppercase' }}>
                <th style={{ padding: '12px 14px' }}>Số Hóa Đơn</th>
                <th style={{ padding: '12px 14px' }}>Sự Kiện</th>
                <th style={{ padding: '12px 14px' }}>Tổng Tiền</th>
                <th style={{ padding: '12px 14px' }}>Ngày Xuất</th>
                <th style={{ padding: '12px 14px' }}>Đối Soát 3 Bên</th>
                <th style={{ padding: '12px 14px' }}>Trạng Thái Chi</th>
              </tr>
            </thead>
            <tbody>
              {contracts.filter(c => c.invoiceNumber).map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '14px', fontWeight: 700, color: '#0F172A' }}>{c.invoiceNumber}</td>
                  <td style={{ padding: '14px' }}>{c.eventTitle}</td>
                  <td style={{ padding: '14px', fontWeight: 800, color: '#0F172A' }}>{formatMoney(c.invoiceTotal || c.amount)}</td>
                  <td style={{ padding: '14px', color: '#64748B' }}>{c.invoiceDate ? new Date(c.invoiceDate).toLocaleDateString('vi-VN') : '—'}</td>
                  <td style={{ padding: '14px' }}>
                    <span style={{
                      background: c.invoiceMatching3Way === 'MATCHED' ? '#ECFDF5' : '#FFFBEB',
                      color: c.invoiceMatching3Way === 'MATCHED' ? '#059669' : '#D97706',
                      padding: '3px 8px',
                      borderRadius: 6,
                      fontSize: '0.72rem',
                      fontWeight: 700
                    }}>
                      {c.invoiceMatching3Way === 'MATCHED' ? '✅ Khớp 3 Bên' : '⏳ Cần Đối Soát'}
                    </span>
                  </td>
                  <td style={{ padding: '14px' }}>
                    <span style={{
                      background: c.orderStage === 'PAID' ? '#ECFDF5' : '#EFF6FF',
                      color: c.orderStage === 'PAID' ? '#059669' : '#1D4ED8',
                      padding: '3px 8px',
                      borderRadius: 6,
                      fontSize: '0.72rem',
                      fontWeight: 700
                    }}>
                      {c.orderStage === 'PAID' ? 'Đã thanh toán' : 'Chờ kế toán chi'}
                    </span>
                  </td>
                </tr>
              ))}
              {contracts.filter(c => c.invoiceNumber).length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    Chưa có hóa đơn nào được gửi. Sau khi nghiệm thu hiện trường đạt chuẩn, hãy vào mục "Theo Dõi Đơn Hàng" để gửi hóa đơn.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MỤC 6: TÀI KHOẢN NGÂN HÀNG (YÊU CẦU 7) */}
      {activeSection === 'bank-account' && (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                Tài Khoản Ngân Hàng Nhận Tiền Thanh Toán
              </h3>
              <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
                Nguyên tắc kiểm soát tài chính: Chỉ chi vào tài khoản ĐÃ HIỆU LỰC sau khi Kế toán kiểm tra chứng từ.
              </div>
            </div>
            <button
              onClick={() => setShowBankModal(true)}
              style={{
                background: '#2563EB',
                color: '#FFFFFF',
                border: 'none',
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <CreditCard size={15} color="#FFFFFF" /> Yêu Cầu Thay Đổi Tài Khoản
            </button>
          </div>

          {/* Current Active Bank Account */}
          <div style={{
            background: '#F8FAFC',
            border: '1.5px solid #CBD5E1',
            borderRadius: 12,
            padding: 20,
            marginBottom: 20
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748B' }}>TÀI KHOẢN ĐANG HIỆU LỰC (ACTIVE)</span>
              <span style={{ background: '#ECFDF5', color: '#059669', padding: '3px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 800 }}>
                ✅ ĐÃ HIỆU LỰC
              </span>
            </div>
            {profile?.bankAccount?.accountNumber ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
                <div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Ngân Hàng:</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>{profile.bankAccount.bankName}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Số Tài Khoản:</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#2563EB', letterSpacing: '0.04em' }}>{profile.bankAccount.accountNumber}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Tên Chủ Tài Khoản:</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0F172A' }}>{profile.bankAccount.accountHolderName}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Chi Nhánh:</div>
                  <div style={{ fontSize: '0.95rem', color: '#475569' }}>{profile.bankAccount.branch || 'Hội sở chính'}</div>
                </div>
              </div>
            ) : (
              <div style={{ color: '#D97706', fontWeight: 600, fontSize: '0.88rem' }}>
                ⚠️ Chưa thiết lập tài khoản ngân hàng nhận tiền. Vui lòng gửi yêu cầu bổ sung.
              </div>
            )}
          </div>

          {/* Pending Bank Change Request if any */}
          {profile?.pendingBankChange && profile.pendingBankChange.status === 'PENDING_CONFIRMATION' && (
            <div style={{
              background: '#FFFBEB',
              border: '1.5px solid #FDE68A',
              borderRadius: 12,
              padding: 18
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#D97706' }}>YÊU CẦU ĐANG CHỜ KẾ TOÁN XÁC NHẬN</span>
                <span style={{ background: '#FEF3C7', color: '#B45309', padding: '3px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 800 }}>
                  ⏳ CHỜ XÁC NHẬN
                </span>
              </div>
              <div style={{ fontSize: '0.84rem', color: '#475569', lineHeight: 1.6 }}>
                Số tài khoản đề xuất: <strong>{profile.pendingBankChange.accountNumber}</strong> ({profile.pendingBankChange.bankName} - {profile.pendingBankChange.accountHolderName})<br />
                Lý do thay đổi: <em>"{profile.pendingBankChange.reason}"</em><br />
                <span style={{ color: '#DC2626', fontWeight: 600 }}>* Lưu ý: Trong lúc chờ Kế toán duyệt, các khoản chi vẫn áp dụng tài khoản cũ để đảm bảo an toàn.</span>
              </div>
            </div>
          )}

          {profile?.pendingBankChange && profile.pendingBankChange.status === 'REJECTED' && (
            <div style={{
              background: '#FEF2F2',
              border: '1.5px solid #FCA5A5',
              borderRadius: 12,
              padding: 18
            }}>
              <span style={{ background: '#DC2626', color: '#FFFFFF', padding: '3px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 800 }}>
                BỊ TỪ CHỐI
              </span>
              <div style={{ fontSize: '0.84rem', color: '#991B1B', marginTop: 8 }}>
                Yêu cầu thay đổi tài khoản gần nhất bị từ chối với lý do: <em>"{profile.pendingBankChange.rejectionReason || 'Chứng từ chưa hợp lệ'}"</em>. Bạn có thể gửi lại yêu cầu kèm chứng từ xác nhận từ ngân hàng.
              </div>
            </div>
          )}
        </div>
      )}

      {/* MỤC 7: HỒ SƠ DOANH NGHIỆP (YÊU CẦU 6) */}
      {activeSection === 'profile' && (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                Hồ Sơ Pháp Lý & Năng Lực Cung Ứng Doanh Nghiệp
              </h3>
              <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
                Sửa Mã số thuế (MST) và Tên pháp nhân bắt buộc phải qua phê duyệt của Ban quản lý.
              </div>
            </div>
            <button
              onClick={() => setShowLegalModal(true)}
              style={{
                background: '#2563EB',
                color: '#FFFFFF',
                border: 'none',
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Building2 size={15} color="#FFFFFF" /> Yêu Cầu Thay Đổi Thông Tin Pháp Nhân
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, fontSize: '0.86rem' }}>
            <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Tên Doanh Nghiệp Pháp Nhân:</div>
              <div style={{ fontWeight: 800, color: '#0F172A', marginTop: 3 }}>{profile?.companyName}</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Mã Số Thuế (MST):</div>
              <div style={{ fontWeight: 800, color: '#2563EB', marginTop: 3 }}>{profile?.taxCode || 'Chưa cập nhật'}</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Người Đại Diện Pháp Luật:</div>
              <div style={{ fontWeight: 700, color: '#0F172A', marginTop: 3 }}>{profile?.legalRepresentative || '—'} ({profile?.legalPosition || 'Đại diện pháp luật'})</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Số Giấy Phép ĐKKD:</div>
              <div style={{ fontWeight: 700, color: '#0F172A', marginTop: 3 }}>{profile?.licenseNumber || '0314892345-SỞ KHĐT TP.HCM'}</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Số Điện Thoại Liên Hệ:</div>
              <div style={{ fontWeight: 700, color: '#0F172A', marginTop: 3 }}>{profile?.phone || '—'}</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Email Doanh Nghiệp:</div>
              <div style={{ fontWeight: 700, color: '#0F172A', marginTop: 3 }}>{profile?.email || '—'}</div>
            </div>
          </div>

          <div style={{ marginTop: 16, background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0' }}>
            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Danh Mục Năng Lực Dịch Vụ Cung Ứng:</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              {(profile?.serviceCategories || ['AV', 'STAGE', 'LIGHTING']).map(cat => (
                <span key={cat} style={{ background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', padding: '3px 10px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 700 }}>
                  {cat}
                </span>
              ))}
            </div>
          </div>

          {profile?.pendingLegalChange && profile.pendingLegalChange.status === 'PENDING' && (
            <div style={{ marginTop: 16, background: '#FFFBEB', border: '1px solid #FDE68A', padding: 14, borderRadius: 10 }}>
              <span style={{ background: '#D97706', color: '#FFFFFF', padding: '2px 8px', borderRadius: 4, fontSize: '0.72rem', fontWeight: 800 }}>CHỜ DUYỆT ĐỔI PHÁP NHÂN</span>
              <div style={{ fontSize: '0.84rem', color: '#92400E', marginTop: 6 }}>
                Yêu cầu đổi sang: <strong>{profile.pendingLegalChange.companyName}</strong> (MST: <strong>{profile.pendingLegalChange.taxCode}</strong>) đang được Ban quản lý thẩm định giấy phép.
              </div>
            </div>
          )}
        </div>
      )}

      {/* MỤC 8: HỎI ĐÁP LÀM RÕ RFQ (YÊU CẦU 10) */}
      {activeSection === 'qa' && (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
              Hỏi Đáp Làm Rõ Yêu Cầu Kỹ Thuật RFQ
            </h3>
            <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
              Nhà cung cấp gửi câu hỏi ẩn danh. Khi Ban tổ chức trả lời, nội dung sẽ được công khai cho tất cả các nhà cung cấp được mời để đảm bảo minh bạch và công bằng.
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {supplierRFQs.map(q => (
              <div key={q.id} style={{
                border: '1px solid #E2E8F0',
                borderRadius: 10,
                padding: 16,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontWeight: 800, color: '#0F172A' }}>{q.rfqId?.title}</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748B' }}>Sự kiện: {q.rfqId?.eventId?.title} • Hạn nộp: {new Date(q.rfqId?.deadline).toLocaleDateString('vi-VN')}</div>
                </div>
                <button
                  onClick={() => openQAModal(q)}
                  style={{
                    background: '#2563EB',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '7px 16px',
                    borderRadius: 7,
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <MessageSquare size={14} color="#FFFFFF" /> Xem / Đặt Câu Hỏi Làm Rõ
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MỤC 9: TRUNG TÂM THÔNG BÁO (YÊU CẦU 11) */}
      {activeSection === 'notifications' && (
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
              Trung Tâm Thông Báo Hệ Thống
            </h3>
            <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 4 }}>
              Cập nhật tức thời: Lời mời RFQ mới, sắp hết hạn, trúng thầu, hợp đồng cần ký, giải ngân tạm ứng.
            </div>
          </div>

          {notifications.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notifications.map(n => (
                <div key={n.id} style={{
                  padding: '14px 18px',
                  borderRadius: 10,
                  background: n.isRead ? '#F8FAFC' : '#EFF6FF',
                  border: n.isRead ? '1px solid #E2E8F0' : '1px solid #BFDBFE',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontWeight: n.isRead ? 600 : 800, color: '#0F172A' }}>{n.title}</div>
                    <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: 2 }}>{n.message}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      {n.createdAt ? new Date(n.createdAt).toLocaleString('vi-VN') : 'Vừa xong'}
                    </div>
                  </div>
                  {!n.isRead && (
                    <button
                      onClick={() => handleMarkNotifRead(n.id)}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        color: '#334155',
                        padding: '4px 10px',
                        borderRadius: 6,
                        fontSize: '0.76rem',
                        cursor: 'pointer'
                      }}
                    >
                      Đã đọc
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
              <Bell size={36} color="#94A3B8" style={{ margin: '0 auto 10px' }} />
              <div>Chưa có thông báo mới nào.</div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL 1: NỘP BÁO GIÁ CHI TIẾT (KHÓA NẾU QUÁ HẠN)
          ══════════════════════════════════════════════════════════ */}
      {quotingRfq && (
        <div className="modal-overlay" onClick={() => setQuotingRfq(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 760, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0F172A', fontWeight: 800 }}>
                  Nộp Báo Giá Cho Gói Thầu
                </h3>
                <div style={{ fontSize: '0.84rem', color: '#64748B', marginTop: 2 }}>
                  Sự kiện: <strong>{quotingRfq.rfqId?.eventId?.title}</strong> • Hạn chót: <strong>{new Date(quotingRfq.rfqId?.deadline).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</strong>
                </div>
              </div>
              <button onClick={() => setQuotingRfq(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#64748B' }}>✕</button>
            </div>

            <form onSubmit={handleSubmitQuotation} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A' }}>Bảng Báo Giá Chi Tiết Từng Hạng Mục *</label>
                  <button type="button" onClick={addLineItem} style={{
                    background: '#EFF6FF',
                    color: '#1D4ED8',
                    border: '1px solid #BFDBFE',
                    padding: '4px 10px',
                    borderRadius: 6,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4
                  }}>
                    <Plus size={13} /> Thêm Dòng
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {lineItems.map((item, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 0.8fr 1.5fr auto', gap: 8, alignItems: 'center' }}>
                      <input 
                        className="form-control" 
                        placeholder="Tên hạng mục thiết bị / dịch vụ" 
                        value={item.itemName} 
                        onChange={e => handleLineItemChange(idx, 'itemName', e.target.value)} 
                        required 
                      />
                      <input 
                        type="number" 
                        className="form-control" 
                        placeholder="Đơn giá (VND)" 
                        value={item.unitPrice} 
                        onChange={e => handleLineItemChange(idx, 'unitPrice', e.target.value)} 
                        required 
                      />
                      <input 
                        type="number" 
                        className="form-control" 
                        placeholder="SL" 
                        value={item.quantity} 
                        onChange={e => handleLineItemChange(idx, 'quantity', e.target.value)} 
                        required 
                      />
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', textAlign: 'right', color: '#0F172A' }}>
                        {formatMoney(item.subtotal)}
                      </div>
                      <button 
                        type="button" 
                        onClick={() => removeLineItem(idx)}
                        style={{ padding: 6, color: '#EF4444', border: '1px solid #FCA5A5', background: '#FEF2F2', borderRadius: 6, cursor: 'pointer' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <div style={{ textAlign: 'right', marginTop: 12, paddingTop: 10, borderTop: '2px solid #E2E8F0' }}>
                  <span style={{ fontSize: '0.9rem', color: '#64748B' }}>Tổng Giá Trị Báo Giá: </span>
                  <span style={{ fontSize: '1.35rem', fontWeight: 900, color: '#2563EB', marginLeft: 8 }}>
                    {formatMoney(calculatedTotal)}
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Yêu Cầu Tạm Ứng (% Cọc)</label>
                  <input type="number" className="form-control" value={depositPercent} onChange={e => setDepositPercent(e.target.value)} required />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Thời Gian Bàn Giao Trước Sự Kiện (Số Ngày)</label>
                  <input type="number" className="form-control" value={deliveryDays} onChange={e => setDeliveryDays(e.target.value)} required />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Điều Khoản Thanh Toán Đề Xuất</label>
                <input className="form-control" value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} required />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Cam Kết Kỹ Thuật & Bàn Giao Hiện Trường</label>
                <input className="form-control" placeholder="Lắp đặt hoàn thiện trước giờ G 12 tiếng, có kỹ sư AV trực test soundcheck..." value={deliveryNote} onChange={e => setDeliveryNote(e.target.value)} />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Ghi Chú Kèm Theo</label>
                <textarea className="form-control" rows={2} placeholder="Cam kết thiết bị chính hãng, máy phát điện dự phòng riêng..." value={notes} onChange={e => setNotes(e.target.value)} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" onClick={() => setQuotingRfq(null)} style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '8px 16px', borderRadius: 8, cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Gửi Báo Giá</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: KÝ SỐ HỢP ĐỒNG (YÊU CẦU 12) */}
      {signingContract && (
        <div className="modal-overlay" onClick={() => setSigningContract(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: '#0F172A', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileCheck size={22} color="#10B981" /> Xác Nhận Ký Số Hợp Đồng Kinh Tế
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#64748B', lineHeight: 1.5 }}>
              Hợp đồng cho gói thầu <strong>"{signingContract.description}"</strong> thuộc sự kiện <strong>{signingContract.eventTitle}</strong>.<br />
              Giá trị hợp đồng: <strong style={{ color: '#2563EB', fontSize: '1.05rem' }}>{formatMoney(signingContract.amount)}</strong>.
            </p>

            <form onSubmit={handleSignContract} style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Họ Tên Người Ký (Người đại diện pháp luật) *</label>
                <input className="form-control" value={signerName} onChange={e => setSignerName(e.target.value)} required />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Chức Vụ</label>
                <input className="form-control" value={signerPosition} onChange={e => setSignerPosition(e.target.value)} required />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Mã PIN Xác Thực Chữ Ký Số *</label>
                <input type="password" className="form-control" value={pinCode} onChange={e => setPinCode(e.target.value)} placeholder="Nhập mã PIN..." required />
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', padding: 12, borderRadius: 8, fontSize: '0.78rem', color: '#64748B' }}>
                🛡️ Sau khi xác nhận ký số, hợp đồng sẽ được đóng dấu điện tử và <strong>khóa cứng (LOCKED)</strong>, ghi nhận IP và thời điểm ký vào AuditLog hệ thống.
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setSigningContract(null)} style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '8px 16px', borderRadius: 8, cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ background: '#10B981', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>
                  Xác Nhận Ký Điện Tử
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CẬP NHẬT TIẾN ĐỘ BÀN GIAO */}
      {deliveryContract && (
        <div className="modal-overlay" onClick={() => setDeliveryContract(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.2rem', color: '#0F172A', fontWeight: 800 }}>
              Cập Nhật Tiến Độ Bàn Giao Hiện Trường
            </h3>
            <form onSubmit={handleUpdateDelivery} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Giai Đoạn Bàn Giao</label>
                <select className="form-control" value={orderStage} onChange={e => setOrderStage(e.target.value)}>
                  <option value="IN_DELIVERY">Đang vận chuyển / Tập kết thiết bị tại hiện trường</option>
                  <option value="DELIVERED">Đã bàn giao hoàn tất tại sân khấu / Chờ nghiệm thu</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Nhật Ký & Ghi Chú Hiện Trường *</label>
                <textarea 
                  className="form-control" 
                  rows={3} 
                  placeholder="VD: Đã đưa 2 xe tải chở loa Line Array đến cổng SVĐ; Đã dựng xong khung truss; Kỹ sư đang test soundcheck..."
                  value={deliveryNotes}
                  onChange={e => setDeliveryNotes(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setDeliveryContract(null)} style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '8px 16px', borderRadius: 8, cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Lưu Cập Nhật</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: GỬI HÓA ĐƠN ĐIỆN TỬ (YÊU CẦU 9) */}
      {invoicingContract && (
        <div className="modal-overlay" onClick={() => setInvoicingContract(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 580 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: '#0F172A', fontWeight: 800 }}>
              Gửi Hóa Đơn Điện Tử Cho Đơn Hàng (PO)
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 14 }}>
              Hệ thống sẽ đối chiếu 3 bên với giá trị PO: <strong>{formatMoney(invoicingContract.amount)}</strong> và Biên bản nghiệm thu <strong>{invoicingContract.goodsReceiptNumber}</strong>.
            </p>

            <form onSubmit={handleSubmitInvoice} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Số Hóa Đơn (Invoice No) *</label>
                  <input className="form-control" value={invoiceForm.invoiceNumber} onChange={e => setInvoiceForm({ ...invoiceForm, invoiceNumber: e.target.value })} required />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Ngày Xuất Hóa Đơn *</label>
                  <input type="date" className="form-control" value={invoiceForm.invoiceDate} onChange={e => setInvoiceForm({ ...invoiceForm, invoiceDate: e.target.value })} required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Tổng Tiền Trước Thuế (VNĐ)</label>
                  <input type="number" className="form-control" value={invoiceForm.invoicePreTax} onChange={e => setInvoiceForm({ ...invoiceForm, invoicePreTax: e.target.value })} required />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Thuế GTGT (VAT) (VNĐ)</label>
                  <input type="number" className="form-control" value={invoiceForm.invoiceVat} onChange={e => setInvoiceForm({ ...invoiceForm, invoiceVat: e.target.value })} required />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Tổng Cộng Thanh Toán (VNĐ) *</label>
                <input type="number" className="form-control" value={invoiceForm.invoiceTotal} onChange={e => setInvoiceForm({ ...invoiceForm, invoiceTotal: e.target.value })} required />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Tên Pháp Nhân Trên Hóa Đơn *</label>
                <input className="form-control" value={invoiceForm.invoiceLegalName} onChange={e => setInvoiceForm({ ...invoiceForm, invoiceLegalName: e.target.value })} required />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Đường Dẫn / File Tra Cứu Hóa Đơn Điện Tử</label>
                <input className="form-control" placeholder="https://tracuuhoadon.gdt.gov.vn/..." value={invoiceForm.invoiceUrl} onChange={e => setInvoiceForm({ ...invoiceForm, invoiceUrl: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setInvoicingContract(null)} style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '8px 16px', borderRadius: 8, cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Gửi Hóa Đơn</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: ĐỔI TÀI KHOẢN NGÂN HÀNG (YÊU CẦU 7) */}
      {showBankModal && (
        <div className="modal-overlay" onClick={() => setShowBankModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: '#0F172A', fontWeight: 800 }}>
              Yêu Cầu Thay Đổi Tài Khoản Ngân Hàng
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 14 }}>
              Yêu cầu phải được Kế toán kiểm tra chứng từ và xác nhận. Trong thời gian chờ duyệt, hệ thống sẽ KHÔNG chi vào tài khoản mới.
            </p>

            <form onSubmit={handleRequestBankChange} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Tên Ngân Hàng *</label>
                <input className="form-control" placeholder="VD: Vietcombank, Techcombank, MB Bank..." value={bankForm.bankName} onChange={e => setBankForm({ ...bankForm, bankName: e.target.value })} required />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Số Tài Khoản Mới *</label>
                <input className="form-control" placeholder="Nhập số tài khoản..." value={bankForm.accountNumber} onChange={e => setBankForm({ ...bankForm, accountNumber: e.target.value })} required />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Tên Chủ Tài Khoản (In hoa không dấu) *</label>
                <input className="form-control" placeholder="VD: CONG TY TNHH AM THANH ANH SANG VIET" value={bankForm.accountHolderName} onChange={e => setBankForm({ ...bankForm, accountHolderName: e.target.value })} required />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Chi Nhánh</label>
                <input className="form-control" placeholder="VD: Chi nhánh Tân Định, TP.HCM" value={bankForm.branch} onChange={e => setBankForm({ ...bankForm, branch: e.target.value })} />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Lý Do Thay Đổi Tài Khoản *</label>
                <input className="form-control" placeholder="VD: Mở tài khoản chuyên thu chi sự kiện tại Vietcombank..." value={bankForm.reason} onChange={e => setBankForm({ ...bankForm, reason: e.target.value })} required />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Đường Dẫn Chứng Từ Xác Nhận Ngân Hàng / Giấy Ủy Quyền</label>
                <input className="form-control" placeholder="https://..." value={bankForm.documentUrl} onChange={e => setBankForm({ ...bankForm, documentUrl: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setShowBankModal(false)} style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '8px 16px', borderRadius: 8, cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Gửi Yêu Cầu</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: ĐỔI THÔNG TIN PHÁP NHÂN (YÊU CẦU 6) */}
      {showLegalModal && (
        <div className="modal-overlay" onClick={() => setShowLegalModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: '#0F172A', fontWeight: 800 }}>
              Yêu Cầu Thay Đổi Thông Tin Pháp Nhân (MST / Tên Công Ty)
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 14 }}>
              Theo quy định của Lumina EMS, việc sửa MST và tên pháp nhân bắt buộc phải được Ban quản lý thẩm định giấy phép kinh doanh mới.
            </p>

            <form onSubmit={handleRequestLegalChange} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Tên Pháp Nhân Mới *</label>
                <input className="form-control" value={legalForm.companyName} onChange={e => setLegalForm({ ...legalForm, companyName: e.target.value })} required />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Mã Số Thuế (MST) Mới *</label>
                <input className="form-control" value={legalForm.taxCode} onChange={e => setLegalForm({ ...legalForm, taxCode: e.target.value })} required />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Lý Do Thay Đổi *</label>
                <input className="form-control" placeholder="VD: Thay đổi giấy phép ĐKKD lần 3 do đổi tên công ty..." value={legalForm.reason} onChange={e => setLegalForm({ ...legalForm, reason: e.target.value })} required />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>Đường Dẫn File ĐKKD Mới (PDF / Scan)</label>
                <input className="form-control" placeholder="https://..." value={legalForm.documentUrl} onChange={e => setLegalForm({ ...legalForm, documentUrl: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setShowLegalModal(false)} style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '8px 16px', borderRadius: 8, cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Gửi Yêu Cầu Duyệt</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 7: GIẢI THÍCH ĐIỂM UY TÍN (YÊU CẦU 5) */}
      {showScoreModal && (
        <div className="modal-overlay" onClick={() => setShowScoreModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: '#0F172A', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Star size={22} color="#FACC15" fill="#FACC15" /> Giải Thích Công Thức Điểm Uy Tín
            </h3>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 16, marginBottom: 16, fontSize: '0.86rem', lineHeight: 1.6 }}>
              <div style={{ fontWeight: 800, color: '#0F172A', marginBottom: 6 }}>Công thức tính điểm (Thang điểm 100):</div>
              <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '8px 12px', borderRadius: 6, color: '#1D4ED8', fontWeight: 700, fontSize: '0.82rem', marginBottom: 10 }}>
                Điểm uy tín = (40% × Tỷ lệ phản hồi đúng hạn) + (30% × Tỷ lệ giao đúng hẹn) + (30% × Chất lượng nghiệm thu hiện trường)
              </div>
              
              <ul style={{ paddingLeft: 20, margin: 0, color: '#475569' }}>
                <li><strong>Tỷ lệ phản hồi đúng hạn ({dashboardData?.responseRate != null ? `${dashboardData.responseRate}%` : 'Chưa có dữ liệu'}):</strong> Dựa trên số RFQ bạn đã nộp báo giá đúng hạn so với tổng RFQ nhận được.</li>
                <li><strong>Giao hàng đúng hẹn ({dashboardData?.timelinessRate != null ? `${dashboardData.timelinessRate}%` : 'Chưa có dữ liệu'}):</strong> Đánh giá từ Ban tổ chức tại hiện trường sự kiện.</li>
                <li><strong>Chất lượng nghiệm thu ({dashboardData?.qualityRate != null ? `${dashboardData.qualityRate}%` : 'Chưa có dữ liệu'}):</strong> Biên bản kiểm tra kỹ thuật âm thanh, ánh sáng, an toàn.</li>
              </ul>
            </div>

            <div style={{ textAlign: 'right' }}>
              <button onClick={() => setShowScoreModal(false)} style={{ background: 'var(--ground)', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Đã Hiểu</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 8: HỎI ĐÁP LÀM RÕ RFQ (YÊU CẦU 10) */}
      {showQAModal && selectedRfqForQA && (
        <div className="modal-overlay" onClick={() => setShowQAModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 660, maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.2rem', color: '#0F172A', fontWeight: 800 }}>
              Hỏi Đáp Làm Rõ RFQ: {selectedRfqForQA.rfqId?.title}
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 16 }}>
              🔒 Người hỏi được <strong>ẨN DANH 100%</strong>. Câu trả lời của Ban tổ chức sẽ hiển thị công khai cho tất cả nhà cung cấp được mời trong RFQ này để đảm bảo cạnh tranh công bằng.
            </p>

            {/* List of Q&As */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18, maxHeight: 300, overflowY: 'auto' }}>
              {clarifications.map(c => (
                <div key={c.id} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: 12, fontSize: '0.84rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, color: '#1E293B' }}>❓ {c.askerName} hỏi:</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{c.askedAt ? new Date(c.askedAt).toLocaleDateString('vi-VN') : ''}</span>
                  </div>
                  <div style={{ color: '#0F172A', paddingLeft: 14 }}>"{c.question}"</div>

                  {c.answer ? (
                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #E2E8F0', color: '#059669', paddingLeft: 14 }}>
                      <strong>💬 Trả lời từ {c.answeredByName || 'Ban Điều Phối'}:</strong> {c.answer}
                    </div>
                  ) : (
                    <div style={{ marginTop: 6, fontSize: '0.74rem', color: '#D97706', paddingLeft: 14 }}>
                      ⏳ Đang chờ Ban tổ chức phản hồi...
                    </div>
                  )}
                </div>
              ))}
              {clarifications.length === 0 && (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                  Chưa có câu hỏi làm rõ nào cho RFQ này.
                </div>
              )}
            </div>

            {/* Ask form */}
            <form onSubmit={handleSendClarification} style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid #E2E8F0', paddingTop: 14 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>Gửi Câu Hỏi Làm Rõ Yêu Cầu Kỹ Thuật (Ẩn danh)</label>
              <textarea 
                className="form-control" 
                rows={3} 
                placeholder="VD: Cho hỏi nguồn điện 3 pha tại vị trí FOH cách sân khấu bao nhiêu mét? Có sẵn tủ nguồn phụ không?..."
                value={qaQuestion}
                onChange={e => setQaQuestion(e.target.value)}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowQAModal(false)} style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '8px 16px', borderRadius: 8, cursor: 'pointer' }}>Đóng</button>
                <button type="submit" style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Gửi Câu Hỏi</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 9: THÊM / SỬA SÂN & THIẾT BỊ VÀO DANH MỤC (MỤC 1 ĐẶC TẢ)
         ══════════════════════════════════════════════════════════════════ */}
      {showCatalogModal && (
        <div className="modal-overlay" onClick={() => setShowCatalogModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.25rem', color: '#0F172A', fontWeight: 800 }}>
              {editingCatalogItem ? 'Sửa Đơn Giá & Thông Số Sân/Thiết Bị' : '+ Thêm Sân / Thiết Bị Mới Vào Danh Mục'}
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 16 }}>
              Quy tắc cứng: Sửa giá chỉ áp dụng cho báo giá và đơn MỚI. Báo giá và đơn đã chốt trước đó giữ nguyên giá cũ trong lịch sử.
            </p>

            <form onSubmit={handleSaveCatalogSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                  Tên Sân / Thiết Bị *
                </label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="VD: Sân Vận Động Quân Khu 7 / Hệ thống Line Array d&b J-Series"
                  value={catalogForm.name}
                  onChange={e => setCatalogForm({ ...catalogForm, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                    Phân Loại Mục *
                  </label>
                  <select
                    className="form-control"
                    value={catalogForm.itemType}
                    onChange={e => setCatalogForm({ ...catalogForm, itemType: e.target.value })}
                  >
                    <option value="EQUIPMENT">Thiết bị sự kiện (EQUIPMENT)</option>
                    <option value="VENUE">Sân bãi / Địa điểm (VENUE)</option>
                    <option value="SERVICE">Dịch vụ kỹ thuật (SERVICE)</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                    Danh Mục Nghiệp Vụ *
                  </label>
                  <select
                    className="form-control"
                    value={catalogForm.category}
                    onChange={e => setCatalogForm({ ...catalogForm, category: e.target.value })}
                  >
                    <option value="SOUND">Âm thanh (SOUND)</option>
                    <option value="LIGHTING">Ánh sáng (LIGHTING)</option>
                    <option value="LED_SCREEN">Màn hình LED (LED_SCREEN)</option>
                    <option value="STAGE">Sân khấu &amp; Khung Truss (STAGE)</option>
                    <option value="VENUE">Địa điểm / Sân vận động (VENUE)</option>
                    <option value="POWER_GENERATOR">Máy phát điện &amp; Tủ nguồn (POWER)</option>
                    <option value="EFFECTS">Hiệu ứng pháo sáng / Khói lạnh (EFFECTS)</option>
                    <option value="OTHER">Hạng mục khác (OTHER)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                  Thông Số Kỹ Thuật / Quy Mô Chi Tiết
                </label>
                <textarea
                  rows={2}
                  className="form-control"
                  placeholder="VD: Công suất 40.000W RMS, góc phủ âm 120 độ, cabinet nhôm đúc P3.91 ngoài trời..."
                  value={catalogForm.specs}
                  onChange={e => setCatalogForm({ ...catalogForm, specs: e.target.value })}
                />
              </div>

              {catalogForm.itemType === 'VENUE' && (
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                    Sức Chứa Khán Giả Tối Đa (Người)
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="VD: 25000"
                    value={catalogForm.capacity}
                    onChange={e => setCatalogForm({ ...catalogForm, capacity: e.target.value })}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                    Đơn Vị Tính *
                  </label>
                  <select
                    className="form-control"
                    value={catalogForm.unit}
                    onChange={e => setCatalogForm({ ...catalogForm, unit: e.target.value })}
                  >
                    <option value="Ngày">Ngày</option>
                    <option value="Sự kiện">Sự kiện</option>
                    <option value="m²">m² (Mét vuông)</option>
                    <option value="Bộ">Bộ</option>
                    <option value="Chiếc">Chiếc</option>
                    <option value="Gói">Gói</option>
                    <option value="Giờ">Giờ</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                    Đơn Giá Niêm Yết (VND) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    className="form-control"
                    placeholder="VD: 35000000"
                    value={catalogForm.unitPrice}
                    onChange={e => setCatalogForm({ ...catalogForm, unitPrice: e.target.value })}
                  />
                </div>
              </div>

              {/* Cảnh báo thay đổi giá bất thường */}
              {editingCatalogItem && catalogForm.unitPrice && Math.abs(parseFloat(catalogForm.unitPrice) - editingCatalogItem.unitPrice) / editingCatalogItem.unitPrice >= 0.3 && (
                <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', padding: 12, borderRadius: 8, fontSize: '0.8rem', color: '#DC2626' }}>
                  <strong>⚠️ CẢNH BÁO BIẾN ĐỘNG GIÁ:</strong> Đơn giá mới chênh lệch trên 30% so với giá cũ ({formatMoney(editingCatalogItem.unitPrice)}). Hệ thống sẽ tự động gắn cờ cảnh báo bất thường để nhân viên tổ chức rà soát.
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                    Ngày Bắt Đầu Hiệu Lực
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={catalogForm.effectiveDate}
                    onChange={e => setCatalogForm({ ...catalogForm, effectiveDate: e.target.value })}
                  />
                </div>

                {editingCatalogItem && (
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                      Lý Do Thay Đổi Giá (Ghi Sổ)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="VD: Nâng cấp thiết bị, điều chỉnh tỷ giá linh kiện..."
                      value={catalogForm.reason}
                      onChange={e => setCatalogForm({ ...catalogForm, reason: e.target.value })}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowCatalogModal(false)}
                  style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '9px 18px', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '9px 24px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}
                >
                  {editingCatalogItem ? 'Lưu Cập Nhật Giá' : 'Thêm Vào Danh Mục'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 10: XEM LỊCH SỬ BIẾN ĐỘNG GIÁ (MỤC 1 ĐẶC TẢ)
         ══════════════════════════════════════════════════════════════════ */}
      {viewingHistoryItem && (
        <div className="modal-overlay" onClick={() => setViewingHistoryItem(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 660 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.2rem', color: '#0F172A', fontWeight: 800 }}>
              📜 Lịch Sử Biến Động Giá: {viewingHistoryItem.name}
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 14 }}>
              Nguyên tắc bảo toàn giá: Sửa giá chỉ áp dụng cho báo giá và đơn MỚI. Toàn bộ mức giá cũ được lưu vết minh bạch để đối soát hợp đồng.
            </p>

            <div style={{ maxHeight: 320, overflowY: 'auto', marginBottom: 16 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '10px 12px' }}>LẦN THAY ĐỔI</th>
                    <th style={{ padding: '10px 12px', textAlign: 'right' }}>MỨC GIÁ CŨ</th>
                    <th style={{ padding: '10px 12px' }}>ĐƠN VỊ</th>
                    <th style={{ padding: '10px 12px' }}>NGÀY GHI SỔ</th>
                    <th style={{ padding: '10px 12px' }}>LÝ DO ĐIỀU CHỈNH</th>
                  </tr>
                </thead>
                <tbody>
                  {(viewingHistoryItem.priceHistory || []).map((h, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: '#2563EB' }}>
                        #{idx + 1}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800 }}>
                        {formatMoney(h.price)}
                      </td>
                      <td style={{ padding: '10px 12px' }}>{h.unit}</td>
                      <td style={{ padding: '10px 12px', color: '#64748B' }}>
                        {h.changedAt ? new Date(h.changedAt).toLocaleDateString('vi-VN') : 'Ban đầu'}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#334155' }}>
                        {h.reason || 'Cập nhật giá'}
                      </td>
                    </tr>
                  ))}
                  {(!viewingHistoryItem.priceHistory || viewingHistoryItem.priceHistory.length === 0) && (
                    <tr>
                      <td colSpan={5} style={{ padding: 20, textAlign: 'center', color: '#94A3B8' }}>
                        Chưa có lịch sử sửa đổi giá.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setViewingHistoryItem(null)}
                style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 11: QUẢN LÝ LỊCH RẢNH / BẬN CỦA SÂN & THIẾT BỊ (MỤC 1 & 3 ĐẶC TẢ)
         ══════════════════════════════════════════════════════════════════ */}
      {viewingScheduleItem && (
        <div className="modal-overlay" onClick={() => setViewingScheduleItem(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.2rem', color: '#0F172A', fontWeight: 800 }}>
              📅 Quản Lý Lịch Rảnh / Bận: {viewingScheduleItem.name}
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 14 }}>
              Quy tắc cứng: Báo giá chỉ kiểm tra lịch rảnh (không khóa lịch). Trạng thái <strong>Giữ chỗ tạm</strong> kích hoạt khi đối tác đã chọn phương án, có thời hạn và tự động nhả nếu chưa cọc.
            </p>

            {/* Form thêm slot ngày */}
            <form onSubmit={handleUpdateScheduleSubmit} style={{ background: '#F8FAFC', padding: 14, borderRadius: 8, border: '1px solid #E2E8F0', marginBottom: 16 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0F172A', marginBottom: 8 }}>
                + Đánh Dấu Ngày Bận Hoặc Mở Rảnh Lại
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '150px 160px 1fr auto', gap: 10, alignItems: 'center' }}>
                <input
                  type="date"
                  required
                  className="form-control"
                  value={newScheduleDate}
                  onChange={e => setNewScheduleDate(e.target.value)}
                />
                <select
                  className="form-control"
                  value={newScheduleStatus}
                  onChange={e => setNewScheduleStatus(e.target.value)}
                >
                  <option value="BUSY">🚫 Bận nội bộ (Khóa)</option>
                  <option value="AVAILABLE">✅ Rảnh (Mở nhận việc)</option>
                </select>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Lý do bận (vd: Bảo dưỡng hệ thống âm thanh...)"
                  value={newScheduleReason}
                  onChange={e => setNewScheduleReason(e.target.value)}
                />
                <button
                  type="submit"
                  style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '8px 14px', borderRadius: 7, fontWeight: 700, cursor: 'pointer' }}
                >
                  Cập Nhật
                </button>
              </div>
            </form>

            {/* Danh sách các ngày bận/giữ chỗ */}
            <div style={{ maxHeight: 250, overflowY: 'auto', marginBottom: 16 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '8px 10px' }}>NGÀY</th>
                    <th style={{ padding: '8px 10px' }}>TRẠNG THÁI</th>
                    <th style={{ padding: '8px 10px' }}>LÝ DO / GHI CHÚ</th>
                    <th style={{ padding: '8px 10px' }}>HẠN GIỮ CHỖ</th>
                  </tr>
                </thead>
                <tbody>
                  {(viewingScheduleItem.schedule || []).map((s, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '8px 10px', fontWeight: 800 }}>{s.date}</td>
                      <td style={{ padding: '8px 10px' }}>
                        <span style={{
                          background: s.status === 'CONFIRMED_BOOKED' ? '#ECFDF5' : s.status === 'TENTATIVE_HOLD' ? '#FFFBEB' : '#FEF2F2',
                          color: s.status === 'CONFIRMED_BOOKED' ? '#059669' : s.status === 'TENTATIVE_HOLD' ? '#D97706' : '#DC2626',
                          padding: '2px 8px',
                          borderRadius: 6,
                          fontSize: '0.74rem',
                          fontWeight: 800
                        }}>
                          {s.status === 'CONFIRMED_BOOKED' ? '🔒 ĐÃ CHỐT THUÊ' : s.status === 'TENTATIVE_HOLD' ? '⏳ GIỮ CHỖ TẠM (CHỜ CỌC)' : '🚫 BẬN NỘI BỘ'}
                        </span>
                      </td>
                      <td style={{ padding: '8px 10px', color: '#334155' }}>{s.reason}</td>
                      <td style={{ padding: '8px 10px', fontSize: '0.76rem', color: '#64748B' }}>
                        {s.holdExpiresAt ? new Date(s.holdExpiresAt).toLocaleTimeString('vi-VN') + ' ' + new Date(s.holdExpiresAt).toLocaleDateString('vi-VN') : '--'}
                      </td>
                    </tr>
                  ))}
                  {(!viewingScheduleItem.schedule || viewingScheduleItem.schedule.length === 0) && (
                    <tr>
                      <td colSpan={4} style={{ padding: 20, textAlign: 'center', color: '#059669', fontWeight: 600 }}>
                        Thiết bị/sân đang rảnh toàn bộ lịch. Sẵn sàng cho mọi sự kiện!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setViewingScheduleItem(null)}
                style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL 12: TỪ CHỐI ĐƠN THUÊ CHÍNH THỨC (BẮT BUỘC LÝ DO - MỤC 5 ĐẶC TẢ)
         ══════════════════════════════════════════════════════════════════ */}
      {rejectOrderTarget && (
        <div className="modal-overlay" onClick={() => setRejectOrderTarget(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 480, border: '2px solid #EF4444' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem', color: '#EF4444', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={20} /> Từ Chối Cung Cấp Đơn Thuê
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#64748B', marginBottom: 14 }}>
              Bạn đang từ chối đơn thuê <strong>{rejectOrderTarget.contractNumber}</strong> ({rejectOrderTarget.eventTitle}).
              <br />
              Theo quy chế bắt buộc, bạn phải cung cấp lý do từ chối để hệ thống gửi cảnh báo cho Ban tổ chức điều phối nhà cung cấp thay thế.
            </p>

            <form onSubmit={(e) => {
              e.preventDefault();
              handleRespondRentalOrder(rejectOrderTarget.id, 'REJECT', rejectionReasonInput);
            }}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 4 }}>
                  Lý do từ chối cung cấp *
                </label>
                <textarea
                  rows={3}
                  required
                  className="form-control"
                  placeholder="VD: Thiết bị chính đang bảo dưỡng đột xuất tại hãng; hoặc nhân sự kỹ thuật trùng lịch show lớn khác..."
                  value={rejectionReasonInput}
                  onChange={e => setRejectionReasonInput(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setRejectOrderTarget(null)}
                  style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '8px 16px', borderRadius: 8, cursor: 'pointer' }}
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', padding: '8px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}
                >
                  Xác Nhận Từ Chối
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
