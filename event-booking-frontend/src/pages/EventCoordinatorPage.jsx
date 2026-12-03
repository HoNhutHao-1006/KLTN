import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import {
  ClipboardList, PlusCircle, CheckCircle, Clock, AlertTriangle, Send,
  DollarSign, Star, Award, Shield, FileText, Users, Building, ChevronRight,
  TrendingDown, TrendingUp, RefreshCw, Eye, Check, X, Bell, UserPlus
} from 'lucide-react';

export default function EventCoordinatorPage({ view, currentUser }) {
  const [activeTab, setActiveTab] = useState(view || 'rfq-list'); // 'rfq-list' | 'comparison' | 'suppliers' | 'review'
  const [rfqs, setRfqs] = useState([]);
  const [allSuppliers, setAllSuppliers] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRfqId, setSelectedRfqId] = useState(null);
  const [comparisonData, setComparisonData] = useState(null);

  // Modal states
  const [showCreateRfqModal, setShowCreateRfqModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showProposeModal, setShowProposeModal] = useState(false);
  const [showCreateSupplierModal, setShowCreateSupplierModal] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);

  // Form states
  const [newRfq, setNewRfq] = useState({
    eventId: '',
    title: '',
    description: '',
    serviceCategory: 'AV',
    quantity: 1,
    requiredDate: '',
    deadline: '',
    referenceBudget: 50000000,
    autoApprovalThreshold: 50000000
  });

  const [selectedSupplierIds, setSelectedSupplierIds] = useState([]);
  const [proposeData, setProposeData] = useState({ quotationId: '', justification: '' });
  const [newSupplier, setNewSupplier] = useState({
    username: '',
    password: '',
    fullname: '',
    email: '',
    phone: '',
    companyName: '',
    serviceCategories: ['AV'],
    taxCode: '',
    address: ''
  });
  const [ratingData, setRatingData] = useState({
    quotationId: '',
    supplierName: '',
    rfqTitle: '',
    qualityRating: 5,
    timelinessRating: 5,
    reviewNote: ''
  });

  const formatMoney = (v) => v ? Number(v).toLocaleString('vi-VN') + ' ₫' : '0 ₫';

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (view) {
      if (view === 'comparison') setActiveTab('comparison');
      else if (view === 'suppliers') setActiveTab('suppliers');
      else if (view === 'review') setActiveTab('review');
      else setActiveTab('rfq-list');
    }
  }, [view]);

  useEffect(() => {
    if (activeTab === 'comparison' && selectedRfqId) {
      loadComparisonTable(selectedRfqId);
    }
  }, [activeTab, selectedRfqId]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      // 1. Load RFQs
      const rfqRes = await fetchGraphQL(`
        query {
          getMyRFQs {
            id
            title
            description
            serviceCategory
            quantity
            requiredDate
            deadline
            referenceBudget
            autoApprovalThreshold
            status
            adminApprovalStatus
            adminRejectReason
            coordinatorJustification
            createdAt
            eventId { id title date location }
            createdBy { id fullname }
            selectedSupplierId { id fullname email phone }
            quotations {
              id
              supplierId { id fullname }
              status
              totalAmount
              depositPercent
              deliveryDays
              submittedAt
            }
          }
        }
      `);
      if (rfqRes?.getMyRFQs) {
        setRfqs(rfqRes.getMyRFQs);
        const firstId = rfqRes.getMyRFQs[0]?.id;
        if (!selectedRfqId && firstId) {
          setSelectedRfqId(firstId);
          loadComparisonTable(firstId);
        }
      }

      // 2. Load Suppliers
      const supRes = await fetchGraphQL(`
        query {
          getAllSuppliers {
            id
            companyName
            serviceCategories
            taxCode
            phone
            email
            address
            avgRating
            totalRatings
            reliabilityScore
            totalRFQsReceived
            totalRFQsResponded
            totalRFQsExpired
            userId { id username fullname }
          }
        }
      `);
      if (supRes?.getAllSuppliers) {
        setAllSuppliers(supRes.getAllSuppliers);
      }

      // 3. Load Events for RFQ dropdown
      const eventRes = await fetchGraphQL(`
        query {
          getAllEvents(page: 1, limit: 50) {
            id
            title
            date
            location
          }
        }
      `);
      if (eventRes?.getAllEvents) {
        setEvents(eventRes.getAllEvents);
        if (eventRes.getAllEvents.length > 0 && !newRfq.eventId) {
          setNewRfq(prev => ({ ...prev, eventId: eventRes.getAllEvents[0].id }));
        }
      }
    } catch (err) {
      console.error('Error loading coordinator data:', err);
    }
    setLoading(false);
  };

  const loadComparisonTable = async (rfqId) => {
    if (!rfqId) return;
    try {
      const res = await fetchGraphQL(`
        query GetComp($rfqId: ID!) {
          getRFQComparisonTable(rfqId: $rfqId) {
            rfq {
              id
              title
              referenceBudget
              autoApprovalThreshold
              status
              adminApprovalStatus
              adminRejectReason
              coordinatorJustification
              selectedSupplierId { id fullname }
              deadline
            }
            rows {
              quotationId
              supplierId
              supplierName
              companyName
              avgRating
              reliabilityScore
              totalAmount
              depositPercent
              deliveryDays
              deliveryNote
              paymentTerms
              notes
              status
              isLowestPrice
              isHighestPrice
              priceDiffVsBudget
              lineItems {
                itemName
                unitPrice
                quantity
                subtotal
              }
            }
          }
        }
      `, { rfqId });
      if (res?.getRFQComparisonTable) {
        setComparisonData(res.getRFQComparisonTable);
      }
    } catch (err) {
      alert('❌ Lỗi tải bảng so sánh: ' + err.message);
    }
  };

  // Bước 1: Tạo RFQ
  const handleCreateRfq = async (e) => {
    e.preventDefault();
    try {
      const res = await fetchGraphQL(`
        mutation CreateRFQ(
          $eventId: ID!, $title: String!, $description: String, $serviceCategory: String!, 
          $quantity: Int, $requiredDate: String, $deadline: String!, 
          $referenceBudget: Float, $autoApprovalThreshold: Float
        ) {
          createRFQ(
            eventId: $eventId, title: $title, description: $description, 
            serviceCategory: $serviceCategory, quantity: $quantity, 
            requiredDate: $requiredDate, deadline: $deadline, 
            referenceBudget: $referenceBudget, autoApprovalThreshold: $autoApprovalThreshold
          ) {
            id
            title
          }
        }
      `, {
        ...newRfq,
        quantity: parseInt(newRfq.quantity) || 1,
        referenceBudget: parseFloat(newRfq.referenceBudget) || 0,
        autoApprovalThreshold: parseFloat(newRfq.autoApprovalThreshold) || 50000000
      });
      alert('✅ Đã tạo RFQ thành công! Hãy chọn các nhà cung cấp để gửi lời mời báo giá.');
      setShowCreateRfqModal(false);
      loadInitialData();
    } catch (err) {
      alert('❌ Lỗi tạo RFQ: ' + err.message);
    }
  };

  // Bước 2: Gửi RFQ cho các nhà cung cấp
  const handleSendRFQ = async () => {
    if (!selectedRfqId || selectedSupplierIds.length === 0) {
      alert('Vui lòng chọn ít nhất 1 nhà cung cấp để gửi!');
      return;
    }
    try {
      const res = await fetchGraphQL(`
        mutation SendRFQ($rfqId: ID!, $supplierIds: [ID!]!) {
          sendRFQToSuppliers(rfqId: $rfqId, supplierIds: $supplierIds) {
            id
            status
          }
        }
      `, { rfqId: selectedRfqId, supplierIds: selectedSupplierIds });
      alert(`✅ Đã gửi RFQ thành công tới ${selectedSupplierIds.length} nhà cung cấp! Mỗi NCC đã nhận bản ghi riêng với trạng thái SENT.`);
      setShowInviteModal(false);
      setSelectedSupplierIds([]);
      loadInitialData();
    } catch (err) {
      alert('❌ Lỗi gửi RFQ: ' + err.message);
    }
  };

  // Bước 5: Quét kiểm tra hết hạn
  const handleCheckExpire = async () => {
    try {
      const res = await fetchGraphQL(`
        mutation {
          checkAndExpireRFQs {
            expiredCount
            message
          }
        }
      `);
      alert(`⏱️ ${res?.checkAndExpireRFQs?.message || 'Đã kiểm tra thời hạn RFQ thành công!'}`);
      loadInitialData();
    } catch (err) {
      alert('❌ Lỗi kiểm tra: ' + err.message);
    }
  };

  // Bước 7 & 8: Đề xuất chọn nhà cung cấp (Kiểm tra tự động ngân sách & ngưỡng)
  const handleProposeSupplier = async () => {
    if (!selectedRfqId || !proposeData.quotationId) {
      alert('Vui lòng chọn báo giá nhà cung cấp!');
      return;
    }
    try {
      const res = await fetchGraphQL(`
        mutation Propose($rfqId: ID!, $quotationId: ID!, $justification: String) {
          proposeSupplier(rfqId: $rfqId, quotationId: $quotationId, justification: $justification) {
            id
            status
            adminApprovalStatus
          }
        }
      `, {
        rfqId: selectedRfqId,
        quotationId: proposeData.quotationId,
        justification: proposeData.justification
      });

      const updated = res?.proposeSupplier;
      if (updated?.status === 'AWARDED') {
        alert('🎉 CHÚC MỪNG! Báo giá nằm trong ngân sách và dưới ngưỡng 50 triệu VNĐ ➔ Hệ thống đã TỰ ĐỘNG CHỐT LỰA CHỌN và sinh hợp đồng nháp thành công!');
      } else if (updated?.status === 'PENDING_ADMIN_APPROVAL') {
        alert('⚠️ Báo giá VƯỢT NGÂN SÁCH hoặc VƯỢT HẠN MỨC 50.000.000đ ➔ Hệ thống đã chuyển trạng thái sang "Chờ Business Admin Phê Duyệt" và gửi thông báo tới Ban Quản Trị!');
      }
      setShowProposeModal(false);
      loadInitialData();
      loadComparisonTable(selectedRfqId);
    } catch (err) {
      alert('❌ Lỗi đề xuất: ' + err.message);
    }
  };

  // Tạo tài khoản nhà cung cấp mới (Admin/Coordinator tạo, không cho public đăng ký)
  const handleCreateSupplierAccount = async (e) => {
    e.preventDefault();
    try {
      const res = await fetchGraphQL(`
        mutation CreateSup(
          $username: String!, $password: String!, $fullname: String!, $email: String!, 
          $phone: String, $companyName: String!, $serviceCategories: [String!]!, 
          $taxCode: String, $address: String
        ) {
          createSupplierAccount(
            username: $username, password: $password, fullname: $fullname, email: $email, 
            phone: $phone, companyName: $companyName, serviceCategories: $serviceCategories, 
            taxCode: $taxCode, address: $address
          ) {
            id
            companyName
            email
          }
        }
      `, newSupplier);
      alert(`✅ Đã tạo tài khoản Nhà cung cấp "${res?.createSupplierAccount?.companyName}" thành công! Mật khẩu tạm đã được cấp và gửi thông báo qua email.`);
      setShowCreateSupplierModal(false);
      setNewSupplier({
        username: '', password: '', fullname: '', email: '', phone: '',
        companyName: '', serviceCategories: ['AV'], taxCode: '', address: ''
      });
      loadInitialData();
    } catch (err) {
      alert('❌ Lỗi tạo tài khoản NCC: ' + err.message);
    }
  };

  // Bước 12: Đánh giá nhà cung cấp sau sự kiện
  const handleRateSupplier = async () => {
    try {
      await fetchGraphQL(`
        mutation RateSup($quotationId: ID!, $qualityRating: Float!, $timelinessRating: Float!, $reviewNote: String) {
          rateSupplierAfterEvent(
            quotationId: $quotationId, qualityRating: $qualityRating, 
            timelinessRating: $timelinessRating, reviewNote: $reviewNote
          ) {
            id
            avgRating
            reliabilityScore
          }
        }
      `, {
        quotationId: ratingData.quotationId,
        qualityRating: parseFloat(ratingData.qualityRating),
        timelinessRating: parseFloat(ratingData.timelinessRating),
        reviewNote: ratingData.reviewNote
      });
      alert('⭐ Đã lưu đánh giá nhà cung cấp thành công! Điểm số đã được tích lũy vào hồ sơ SupplierProfile để phục vụ gợi ý thầu sau này.');
      setShowRateModal(false);
      loadInitialData();
    } catch (err) {
      alert('❌ Lỗi đánh giá: ' + err.message);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'OPEN': return <span className="badge warning">🟢 Đang Mở (Nhận Báo Giá)</span>;
      case 'EVALUATING': return <span className="badge info">⚖️ Đang Đánh Giá</span>;
      case 'PENDING_ADMIN_APPROVAL': return <span className="badge warning" style={{ background: 'rgba(234, 179, 8, 0.2)', color: '#FACC15', borderColor: '#FACC15' }}>⏳ Chờ Admin Duyệt Ngoại Lệ</span>;
      case 'AWARDED': return <span className="badge success">✅ Đã Chốt Nhà Cung Cấp</span>;
      case 'CANCELLED': return <span className="badge error">❌ Đã Hủy</span>;
      default: return <span className="badge">{status}</span>;
    }
  };

  return (
    <div className="curtain-reveal" style={{ paddingBottom: 60 }}>
      {/* ═══ HEADER ═══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, var(--spotlight), #9333EA)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: '0 4px 14px rgba(2, 132, 199, 0.3)' }}>
              <ClipboardList size={24} />
            </div>
            <div>
              <h2 className="page-title" style={{ margin: 0 }}>Trung Tâm Điều Phối RFQ & Nhà Cung Cấp</h2>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Quy trình chuẩn 12 bước: Lập RFQ ➔ Mời đa NCC ➔ Bảng so sánh ma trận ➔ Tự động duyệt / Ngoại lệ Admin ➔ Đánh giá tín nhiệm.
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn outline" onClick={handleCheckExpire} title="Quét hạn chót và chuyển các báo giá trễ hạn sang EXPIRED">
            <Clock size={16} /> Quét Hết Hạn RFQ
          </button>
          <button className="btn outline" onClick={() => setShowCreateSupplierModal(true)}>
            <UserPlus size={16} /> Thêm Hồ Sơ NCC Mới
          </button>
          <button className="btn" onClick={() => setShowCreateRfqModal(true)}>
            <PlusCircle size={16} /> + Tạo RFQ Cho Sự Kiện
          </button>
        </div>
      </div>

      {/* ═══ STATS CARDS ═══ */}
      <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
        <div className="placard">
          <div className="placard-phase-bar" style={{ background: 'var(--spotlight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Tổng Số RFQ Đã Lập</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>{rfqs.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cho các hạng mục sự kiện</div>
        </div>

        <div className="placard">
          <div className="placard-phase-bar" style={{ background: 'var(--limelight)' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>RFQ Đã Chốt Thầu (AWARDED)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--limelight)', margin: '4px 0' }}>
            {rfqs.filter(r => r.status === 'AWARDED').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Đã ký & chuyển sang hợp đồng</div>
        </div>

        <div className="placard">
          <div className="placard-phase-bar" style={{ background: '#FACC15' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Chờ Admin Duyệt Ngoại Lệ</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FACC15', margin: '4px 0' }}>
            {rfqs.filter(r => r.status === 'PENDING_ADMIN_APPROVAL').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Vượt ngân sách / hạn mức 50M</div>
        </div>

        <div className="placard">
          <div className="placard-phase-bar" style={{ background: '#9333EA' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600 }}>Nhà Cung Cấp Đối Tác</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>{allSuppliers.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Đã xác thực & chấm điểm uy tín</div>
        </div>
      </div>

      {/* ═══ NAVIGATION TABS ═══ */}
      <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid var(--border-subtle)', marginBottom: 20 }}>
        <button
          className={`btn ${activeTab === 'rfq-list' ? '' : 'outline'}`}
          style={{ borderRadius: '10px 10px 0 0', borderBottom: 'none' }}
          onClick={() => setActiveTab('rfq-list')}
        >
          📋 Danh Sách RFQ & Tiến Độ (Bước 1-5)
        </button>
        <button
          className={`btn ${activeTab === 'comparison' ? '' : 'outline'}`}
          style={{ borderRadius: '10px 10px 0 0', borderBottom: 'none' }}
          onClick={() => {
            setActiveTab('comparison');
            if (selectedRfqId) loadComparisonTable(selectedRfqId);
          }}
        >
          📊 Bảng So Sánh Báo Giá Ma Trận (Bước 6-8)
        </button>
        <button
          className={`btn ${activeTab === 'suppliers' ? '' : 'outline'}`}
          style={{ borderRadius: '10px 10px 0 0', borderBottom: 'none' }}
          onClick={() => setActiveTab('suppliers')}
        >
          🏢 Danh Bạ & Hồ Sơ Nhà Cung Cấp
        </button>
        <button
          className={`btn ${activeTab === 'review' ? '' : 'outline'}`}
          style={{ borderRadius: '10px 10px 0 0', borderBottom: 'none' }}
          onClick={() => setActiveTab('review')}
        >
          ⭐ Đánh Giá NCC Sau Sự Kiện (Bước 12)
        </button>
      </div>

      {/* ══════════════════════════════════════════════════════════
          TAB 1: DANH SÁCH RFQ & TIẾN ĐỘ
      ══════════════════════════════════════════════════════════ */}
      {activeTab === 'rfq-list' && (
        <div className="placard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Các Yêu Cầu Báo Giá (RFQ) Đang Vận Hành</h3>
            <button className="btn outline" onClick={loadInitialData} style={{ padding: '6px 14px', fontSize: '0.82rem' }}>
              <RefreshCw size={14} /> Làm mới
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {rfqs.map(rfq => {
              const submittedQuotes = (rfq.quotations || []).filter(q => q.status === 'SUBMITTED' || q.status === 'SELECTED');
              const isExpired = new Date(rfq.deadline) < new Date() && rfq.status === 'OPEN';

              return (
                <div key={rfq.id} className="cue-card" style={{ padding: 18, border: selectedRfqId === rfq.id ? '1px solid var(--spotlight)' : undefined }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-headline)' }}>{rfq.title}</span>
                        <span className="tag tag-info">{rfq.serviceCategory}</span>
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--spotlight)', marginTop: 4, fontWeight: 600 }}>
                        🎪 Sự kiện: {rfq.eventId?.title || 'Sự kiện nội bộ'} ({rfq.eventId?.date ? new Date(rfq.eventId.date).toLocaleDateString('vi-VN') : '—'})
                      </div>
                      <p style={{ margin: '8px 0', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {rfq.description || 'Chưa có mô tả chi tiết'}
                      </p>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div>{getStatusBadge(rfq.status)}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 6 }}>
                        Hạn chót: <span style={{ fontWeight: 700, color: isExpired ? 'var(--redlight)' : 'var(--text-primary)' }}>{new Date(rfq.deadline).toLocaleDateString('vi-VN')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Financial & Status Metrics */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)', background: 'var(--ground)', padding: 12, borderRadius: 8 }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Ngân sách tham khảo</div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }} className="mono-amount">{formatMoney(rfq.referenceBudget)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Ngưỡng tự động duyệt</div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--limelight)' }} className="mono-amount">{formatMoney(rfq.autoApprovalThreshold)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Báo giá nhận được</div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                        <span style={{ color: 'var(--spotlight)' }}>{submittedQuotes.length}</span> / {(rfq.quotations || []).length} NCC đã mời
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Nhà cung cấp đã chọn</div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: rfq.selectedSupplierId ? 'var(--limelight)' : 'var(--text-muted)' }}>
                        {rfq.selectedSupplierId?.fullname || 'Chưa chốt'}
                      </div>
                    </div>
                  </div>

                  {/* Admin Rejection or Exception Alert */}
                  {rfq.status === 'PENDING_ADMIN_APPROVAL' && (
                    <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 8, background: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.4)', fontSize: '0.84rem', color: '#FACC15', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <AlertTriangle size={18} />
                      <span>Đang chờ Business Admin phê duyệt ngoại lệ. Lý do đề xuất của bạn: <em>"{rfq.coordinatorJustification || 'Giá tối ưu nhất dù vượt ngưỡng'}"</em></span>
                    </div>
                  )}

                  {rfq.adminApprovalStatus === 'REJECTED' && (
                    <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 8, background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.4)', fontSize: '0.84rem', color: '#EF4444', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <X size={18} />
                      <span>Admin đã từ chối đề xuất này! Lý do: <strong>"{rfq.adminRejectReason || 'Không hợp lý'}"</strong>. Vui lòng chọn lại nhà cung cấp khác hoặc đàm phán lại giá.</span>
                    </div>
                  )}

                  {/* Actions Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Trạng thái các NCC được mời:</span>
                      {(rfq.quotations || []).map((q, idx) => (
                        <span key={idx} className={`tag ${q.status === 'SELECTED' ? 'tag-success' : q.status === 'SUBMITTED' ? 'tag-info' : q.status === 'EXPIRED' ? 'tag-danger' : 'tag-warning'}`} style={{ fontSize: '0.72rem' }}>
                          {q.supplierId?.fullname || 'NCC'}: {q.status}
                        </span>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn outline"
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        onClick={() => {
                          setSelectedRfqId(rfq.id);
                          setShowInviteModal(true);
                        }}
                      >
                        <Send size={14} /> Mời Thêm NCC
                      </button>

                      <button
                        className="btn"
                        style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                        onClick={() => {
                          setSelectedRfqId(rfq.id);
                          setActiveTab('comparison');
                          loadComparisonTable(rfq.id);
                        }}
                      >
                        <Eye size={14} /> Xem Bảng So Sánh Báo Giá
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {rfqs.length === 0 && !loading && (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
                Chưa có RFQ nào được tạo. Hãy bấm nút "+ Tạo RFQ Cho Sự Kiện" phía trên để bắt đầu quy trình mua sắm!
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB 2: BẢNG SO SÁNH BÁO GIÁ MA TRẬN (BƯỚC 6-8)
      ══════════════════════════════════════════════════════════ */}
      {activeTab === 'comparison' && (
        <div>
          {/* RFQ Selector Bar */}
          <div className="placard" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-headline)', whiteSpace: 'nowrap' }}>Chọn RFQ So Sánh:</label>
              <select
                className="form-control"
                style={{ maxWidth: 450 }}
                value={selectedRfqId || ''}
                onChange={(e) => {
                  setSelectedRfqId(e.target.value);
                  loadComparisonTable(e.target.value);
                }}
              >
                {rfqs.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.serviceCategory} - {r.status})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              💡 Bước 6: Xếp các báo giá đã nộp (SUBMITTED) cạnh nhau để so sánh ngay khi có phản hồi, không cần chờ 100%.
            </div>
          </div>

          {comparisonData ? (
            <div className="placard">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{comparisonData.rfq?.title}</h3>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Ngân sách tham khảo: <strong className="mono-amount">{formatMoney(comparisonData.rfq?.referenceBudget)}</strong> •
                    Ngưỡng tự động duyệt: <strong className="mono-amount" style={{ color: 'var(--limelight)' }}>{formatMoney(comparisonData.rfq?.autoApprovalThreshold)}</strong>
                  </div>
                </div>

                <div>
                  {getStatusBadge(comparisonData.rfq?.status)}
                </div>
              </div>

              {comparisonData.rows && comparisonData.rows.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border-default)', background: 'var(--ground)' }}>
                        <th style={{ padding: '14px 16px', minWidth: 200 }}>Tiêu Chí So Sánh</th>
                        {comparisonData.rows.map((row, idx) => (
                          <th key={idx} style={{ padding: '14px 16px', minWidth: 240, borderLeft: '1px solid var(--border-subtle)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--spotlight)' }}>{row.companyName || row.supplierName}</span>
                              {row.status === 'SELECTED' && <span className="badge success">ĐÃ CHỌN</span>}
                            </div>
                            <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                              <span style={{ fontSize: '0.75rem', color: '#FACC15' }}>⭐ {row.avgRating?.toFixed(1) || '0.0'}</span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--limelight)' }}>• Uy tín: {row.reliabilityScore}%</span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {/* Row: Tổng Số Tiền & Highlight Min/Max */}
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--panel)' }}>
                        <td style={{ padding: '14px 16px', fontWeight: 700 }}>
                          Tổng Báo Giá (VND)
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Tô màu rẻ nhất (Xanh) & Đắt nhất (Đỏ)</div>
                        </td>
                        {comparisonData.rows.map((row, idx) => {
                          const isLowest = row.isLowestPrice;
                          const isHighest = row.isHighestPrice;
                          const bg = isLowest ? 'rgba(16, 185, 129, 0.15)' : isHighest ? 'rgba(239, 68, 68, 0.15)' : 'transparent';
                          const color = isLowest ? '#10B981' : isHighest ? '#EF4444' : 'var(--text-headline)';

                          return (
                            <td key={idx} style={{ padding: '14px 16px', borderLeft: '1px solid var(--border-subtle)', background: bg }}>
                              <div style={{ fontSize: '1.25rem', fontWeight: 800, color }} className="mono-amount">
                                {formatMoney(row.totalAmount)}
                              </div>
                              <div style={{ fontSize: '0.75rem', marginTop: 4, color }}>
                                {isLowest && '🟢 Rẻ nhất thị trường'}
                                {isHighest && '🔴 Đắt nhất thị trường'}
                                {!isLowest && !isHighest && 'Mức giá trung bình'}
                              </div>
                            </td>
                          );
                        })}
                      </tr>

                      {/* Row: Chênh Lệch So Với Ngân Sách */}
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '14px 16px', fontWeight: 600 }}>Chênh Lệch Ngân Sách</td>
                        {comparisonData.rows.map((row, idx) => {
                          const diff = row.priceDiffVsBudget || 0;
                          const isOver = diff > 0;
                          return (
                            <td key={idx} style={{ padding: '14px 16px', borderLeft: '1px solid var(--border-subtle)' }}>
                              <span style={{ fontWeight: 700, color: isOver ? '#EF4444' : '#10B981' }}>
                                {isOver ? `+${formatMoney(diff)} (Vượt ngân sách)` : `${formatMoney(diff)} (Tiết kiệm)`}
                              </span>
                            </td>
                          );
                        })}
                      </tr>

                      {/* Row: Điều Kiện Thanh Toán */}
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '14px 16px', fontWeight: 600 }}>Điều Kiện Thanh Toán (% Cọc)</td>
                        {comparisonData.rows.map((row, idx) => (
                          <td key={idx} style={{ padding: '14px 16px', borderLeft: '1px solid var(--border-subtle)' }}>
                            <div style={{ fontWeight: 700, color: 'var(--spotlight)' }}>Cọc {row.depositPercent || 0}%</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                              {row.paymentTerms || 'Theo thỏa thuận'}
                            </div>
                          </td>
                        ))}
                      </tr>

                      {/* Row: Thời Gian Thực Hiện & Giao Hàng */}
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '14px 16px', fontWeight: 600 }}>Thời Gian Thực Hiện</td>
                        {comparisonData.rows.map((row, idx) => (
                          <td key={idx} style={{ padding: '14px 16px', borderLeft: '1px solid var(--border-subtle)' }}>
                            <div style={{ fontWeight: 700 }}>{row.deliveryDays ? `${row.deliveryDays} ngày chuẩn bị` : 'Có sẵn ngay'}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                              {row.deliveryNote || '—'}
                            </div>
                          </td>
                        ))}
                      </tr>

                      {/* Row: Chi Tiết Từng Hạng Mục (Line Items) */}
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '14px 16px', fontWeight: 600 }}>Chi Tiết Hạng Mục Đơn Giá</td>
                        {comparisonData.rows.map((row, idx) => (
                          <td key={idx} style={{ padding: '14px 16px', borderLeft: '1px solid var(--border-subtle)', verticalAlign: 'top' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {(row.lineItems || []).map((item, i) => (
                                <div key={i} style={{ fontSize: '0.8rem', padding: '4px 6px', background: 'var(--ground)', borderRadius: 4 }}>
                                  <div style={{ fontWeight: 600 }}>{item.itemName}</div>
                                  <div style={{ color: 'var(--text-secondary)' }}>
                                    {item.quantity} x {formatMoney(item.unitPrice)} = <strong className="mono-amount">{formatMoney(item.subtotal)}</strong>
                                  </div>
                                </div>
                              ))}
                              {(!row.lineItems || row.lineItems.length === 0) && (
                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Báo giá trọn gói</span>
                              )}
                            </div>
                          </td>
                        ))}
                      </tr>

                      {/* Row: Ghi Chú & Cam Kết */}
                      <tr style={{ borderBottom: '2px solid var(--border-default)' }}>
                        <td style={{ padding: '14px 16px', fontWeight: 600 }}>Cam Kết & Ghi Chú Kỹ Thuật</td>
                        {comparisonData.rows.map((row, idx) => (
                          <td key={idx} style={{ padding: '14px 16px', borderLeft: '1px solid var(--border-subtle)', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            {row.notes || 'Không có ghi chú thêm'}
                          </td>
                        ))}
                      </tr>

                      {/* Row: Thao Tác Chốt Thầu (Bước 7 & 8) */}
                      <tr style={{ background: 'var(--ground)' }}>
                        <td style={{ padding: '16px', fontWeight: 700 }}>
                          Hành Động Coordinator
                        </td>
                        {comparisonData.rows.map((row, idx) => {
                          const isRfqAwarded = comparisonData.rfq?.status === 'AWARDED';
                          const isThisSelected = row.status === 'SELECTED';

                          return (
                            <td key={idx} style={{ padding: '16px', borderLeft: '1px solid var(--border-subtle)' }}>
                              {isThisSelected ? (
                                <button className="btn outline" disabled style={{ width: '100%', borderColor: 'var(--limelight)', color: 'var(--limelight)' }}>
                                  ✅ Đã Chọn Nhà Cung Cấp Này
                                </button>
                              ) : isRfqAwarded ? (
                                <button className="btn outline" disabled style={{ width: '100%', opacity: 0.5 }}>
                                  Đã chốt thầu cho bên khác
                                </button>
                              ) : (
                                <button
                                  className="btn"
                                  style={{ width: '100%', justifyContent: 'center' }}
                                  onClick={() => {
                                    setProposeData({ quotationId: row.quotationId, justification: `Đề xuất chọn ${row.companyName} với mức giá ${formatMoney(row.totalAmount)}.` });
                                    setShowProposeModal(true);
                                  }}
                                >
                                  🎯 Đề Xuất Chọn Nhà Cung Cấp Này
                                </button>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
                  Chưa có nhà cung cấp nào nộp báo giá cho RFQ này. Vui lòng bấm vào "Mời Thêm NCC" để gửi lời mời tham gia!
                </div>
              )}
            </div>
          ) : (
            <div className="placard" style={{ textAlign: 'center', padding: 40 }}>
              Đang tải dữ liệu so sánh hoặc chưa chọn RFQ...
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB 3: DANH BẠ & HỒ SƠ NHÀ CUNG CẤP
      ══════════════════════════════════════════════════════════ */}
      {activeTab === 'suppliers' && (
        <div className="placard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Danh Bạ Nhà Cung Cấp Dịch Vụ Đã Xác Minh</h3>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Tài khoản do Admin hoặc Coordinator tạo (không cho tự đăng ký công khai). Điểm uy tín được tích lũy từ tỷ lệ phản hồi RFQ đúng hạn.
              </div>
            </div>
            <button className="btn" onClick={() => setShowCreateSupplierModal(true)}>
              <UserPlus size={16} /> + Cấp Tài Khoản NCC Mới
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
            {allSuppliers.map(sup => (
              <div key={sup.id} className="cue-card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-headline)' }}>
                      {sup.companyName}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Mã số thuế: {sup.taxCode || 'Chưa cập nhật'} • Liên hệ: {sup.phone || '—'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#FACC15', fontWeight: 800, fontSize: '1.1rem' }}>
                      <Star size={18} fill="#FACC15" /> {sup.avgRating ? sup.avgRating.toFixed(1) : '5.0'}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{sup.totalRatings || 0} lượt đánh giá</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '12px 0' }}>
                  {(sup.serviceCategories || []).map((cat, i) => (
                    <span key={i} className="tag tag-info" style={{ fontSize: '0.75rem' }}>{cat}</span>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, background: 'var(--ground)', padding: 10, borderRadius: 8, marginTop: 8 }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Độ Uy Tín</div>
                    <div style={{ fontWeight: 800, color: 'var(--limelight)', fontSize: '0.95rem' }}>{sup.reliabilityScore}%</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>RFQ Đã Nhận</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{sup.totalRFQsReceived || 0}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Đã Báo Giá</div>
                    <div style={{ fontWeight: 700, color: 'var(--spotlight)', fontSize: '0.95rem' }}>{sup.totalRFQsResponded || 0}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span>Tài khoản: <strong>{sup.userId?.username || '—'}</strong></span>
                  <span>Email: {sup.email}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB 4: ĐÁNH GIÁ NHÀ CUNG CẤP SAU SỰ KIỆN (BƯỚC 12)
      ══════════════════════════════════════════════════════════ */}
      {activeTab === 'review' && (
        <div className="placard">
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem' }}>⭐ Đánh Giá & Xếp Hạng Nhà Cung Cấp Sau Sự Kiện</h3>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Sau khi sự kiện diễn ra, Event Coordinator hoặc Admin đánh giá chất lượng và đúng hẹn. Điểm này sẽ tự động tích lũy vào SupplierProfile để làm dữ liệu gợi ý nhà cung cấp cho các RFQ sau này.
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {rfqs.filter(r => r.status === 'AWARDED' && r.selectedSupplierId).map(rfq => {
              const selectedQuot = (rfq.quotations || []).find(q => q.status === 'SELECTED');

              return (
                <div key={rfq.id} className="cue-card" style={{ padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-headline)' }}>
                        {rfq.title}
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--spotlight)', marginTop: 2 }}>
                        🎪 {rfq.eventId?.title} • Nhà cung cấp đã trúng thầu: <strong>{rfq.selectedSupplierId?.fullname}</strong>
                      </div>
                    </div>
                    <span className="badge success">ĐÃ THỰC HIỆN XONG</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Giá trị gói thầu: <strong className="mono-amount">{formatMoney(selectedQuot?.totalAmount || rfq.referenceBudget)}</strong>
                    </div>

                    <button
                      className="btn"
                      style={{ padding: '7px 16px', fontSize: '0.85rem' }}
                      onClick={() => {
                        setRatingData({
                          quotationId: selectedQuot?.id || '',
                          supplierName: rfq.selectedSupplierId?.fullname || 'Nhà Cung Cấp',
                          rfqTitle: rfq.title,
                          qualityRating: 5,
                          timelinessRating: 5,
                          reviewNote: 'Dịch vụ rất tốt, thiết bị mới đúng chuẩn, giao hàng đúng giờ trước giờ G.'
                        });
                        setShowRateModal(true);
                      }}
                    >
                      ⭐ Chấm Điểm & Đánh Giá NCC Này
                    </button>
                  </div>
                </div>
              );
            })}

            {rfqs.filter(r => r.status === 'AWARDED' && r.selectedSupplierId).length === 0 && (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
                Chưa có RFQ nào hoàn tất và trúng thầu để đánh giá. Hãy thực hiện chốt RFQ ở tab Bảng So Sánh Báo Giá!
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL 1: TẠO RFQ MỚI (BƯỚC 1)
      ══════════════════════════════════════════════════════════ */}
      {showCreateRfqModal && (
        <div className="modal-overlay" onClick={() => setShowCreateRfqModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.25rem', color: 'var(--spotlight)' }}>
              📋 Bước 1: Tạo Yêu Cầu Báo Giá (RFQ) Mới Cho Sự Kiện
            </h3>

            <form onSubmit={handleCreateRfq} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Sự Kiện Áp Dụng *</label>
                <select
                  className="form-control"
                  value={newRfq.eventId}
                  onChange={e => setNewRfq({ ...newRfq, eventId: e.target.value })}
                  required
                >
                  <option value="">-- Chọn sự kiện --</option>
                  {events.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.title} ({ev.date})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Tiêu Đề Hạng Mục RFQ *</label>
                <input
                  className="form-control"
                  placeholder="VD: Hệ thống Âm thanh Ánh sáng & Màn hình LED P3"
                  value={newRfq.title}
                  onChange={e => setNewRfq({ ...newRfq, title: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Nhóm Dịch Vụ / Vật Tư *</label>
                  <select
                    className="form-control"
                    value={newRfq.serviceCategory}
                    onChange={e => setNewRfq({ ...newRfq, serviceCategory: e.target.value })}
                  >
                    <option value="AV">Âm thanh & Ánh sáng (AV)</option>
                    <option value="STAGE">Sân khấu & Khung giàn (STAGE)</option>
                    <option value="CATERING">Tiệc & Ẩm thực (CATERING)</option>
                    <option value="DECORATION">Trang trí & Hoa tươi (DECORATION)</option>
                    <option value="PRINTING">In ấn & Backdrop (PRINTING)</option>
                    <option value="SECURITY">An ninh & Bảo vệ (SECURITY)</option>
                    <option value="PHOTOGRAPHY">Quay phim & Chụp ảnh (PHOTOGRAPHY)</option>
                    <option value="OTHER">Dịch vụ khác (OTHER)</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Số Lượng / Quy Mô</label>
                  <input
                    type="number"
                    className="form-control"
                    value={newRfq.quantity}
                    onChange={e => setNewRfq({ ...newRfq, quantity: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Hạn Chót Nộp Báo Giá *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={newRfq.deadline}
                    onChange={e => setNewRfq({ ...newRfq, deadline: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Ngày Cần Cung Cấp Hàng/DV</label>
                  <input
                    type="date"
                    className="form-control"
                    value={newRfq.requiredDate}
                    onChange={e => setNewRfq({ ...newRfq, requiredDate: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Ngân Sách Tham Khảo (VND)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={newRfq.referenceBudget}
                    onChange={e => setNewRfq({ ...newRfq, referenceBudget: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Ngưỡng Tự Động Duyệt (VND)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={newRfq.autoApprovalThreshold}
                    onChange={e => setNewRfq({ ...newRfq, autoApprovalThreshold: e.target.value })}
                  />
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>Mặc định 50.000.000đ theo quy định</div>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Mô Tả Chi Tiết Yêu Cầu Kỹ Thuật</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Ghi rõ thông số kỹ thuật, yêu cầu chất lượng, thời gian lắp đặt thử nghiệm..."
                  value={newRfq.description}
                  onChange={e => setNewRfq({ ...newRfq, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn outline" onClick={() => setShowCreateRfqModal(false)}>Hủy</button>
                <button type="submit" className="btn">Lưu RFQ & Tiếp Tục Mời NCC</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL 2: MỜI CÁC NHÀ CUNG CẤP (BƯỚC 2)
      ══════════════════════════════════════════════════════════ */}
      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: 'var(--spotlight)' }}>
              ✉️ Bước 2: Chọn Nhà Cung Cấp & Gửi RFQ Đồng Loạt
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Mỗi nhà cung cấp được chọn sẽ nhận một bản ghi RFQ riêng với trạng thái ban đầu là <strong>SENT</strong>.
            </p>

            <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
              {allSuppliers.map(sup => {
                const uId = sup.userId?.id;
                const isChecked = selectedSupplierIds.includes(uId);

                return (
                  <label
                    key={sup.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12, padding: 12,
                      borderRadius: 8, background: isChecked ? 'rgba(2, 132, 199, 0.08)' : 'var(--ground)',
                      border: isChecked ? '1px solid var(--spotlight)' : '1px solid var(--border-subtle)',
                      cursor: 'pointer'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedSupplierIds([...selectedSupplierIds, uId]);
                        else setSelectedSupplierIds(selectedSupplierIds.filter(id => id !== uId));
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{sup.companyName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Lĩnh vực: {(sup.serviceCategories || []).join(', ')} • ⭐ {sup.avgRating?.toFixed(1) || '5.0'} (Uy tín: {sup.reliabilityScore}%)
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--spotlight)' }}>
                Đã chọn <strong>{selectedSupplierIds.length}</strong> nhà cung cấp
              </span>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn outline" onClick={() => setShowInviteModal(false)}>Hủy</button>
                <button className="btn" onClick={handleSendRFQ}>Gửi Lời Mời Ngay</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL 3: ĐỀ XUẤT CHỌN NCC (BƯỚC 7 & 8)
      ══════════════════════════════════════════════════════════ */}
      {showProposeModal && (
        <div className="modal-overlay" onClick={() => setShowProposeModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: 'var(--spotlight)' }}>
              🎯 Bước 7: Đề Xuất Chọn Nhà Cung Cấp
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Hệ thống sẽ <strong>tự động kiểm tra code</strong> 2 điều kiện:
              <br />1. Số tiền báo giá có nằm trong ngân sách tham khảo không?
              <br />2. Có vượt ngưỡng 50.000.000đ không?
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>Lý Do Đề Xuất Chọn *</label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Nhập lý do kỹ thuật, giá cả, thời gian đáp ứng để bảo vệ đề xuất..."
                value={proposeData.justification}
                onChange={e => setProposeData({ ...proposeData, justification: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn outline" onClick={() => setShowProposeModal(false)}>Hủy</button>
              <button className="btn" onClick={handleProposeSupplier}>Xác Nhận & Kiểm Tra Duyệt</button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL 4: TẠO TÀI KHOẢN NCC (ADMIN / COORDINATOR)
      ══════════════════════════════════════════════════════════ */}
      {showCreateSupplierModal && (
        <div className="modal-overlay" onClick={() => setShowCreateSupplierModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: 'var(--spotlight)' }}>
              🏢 Cấp Tài Khoản Nhà Cung Cấp Mới
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Theo quy định: Nhà cung cấp <strong>không cho tự đăng ký công khai</strong>. Tạo xong hệ thống gửi email kèm mật khẩu tạm hoặc link kích hoạt.
            </p>

            <form onSubmit={handleCreateSupplierAccount} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Tên đăng nhập *</label>
                  <input className="form-control" placeholder="supplier_xyz" value={newSupplier.username} onChange={e => setNewSupplier({ ...newSupplier, username: e.target.value })} required />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Mật khẩu tạm *</label>
                  <input className="form-control" placeholder="123" value={newSupplier.password} onChange={e => setNewSupplier({ ...newSupplier, password: e.target.value })} required />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Tên Công Ty / Doanh Nghiệp *</label>
                <input className="form-control" placeholder="Công Ty TNHH Âm Thanh Ánh Sáng..." value={newSupplier.companyName} onChange={e => setNewSupplier({ ...newSupplier, companyName: e.target.value })} required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Họ tên người đại diện *</label>
                  <input className="form-control" placeholder="Nguyễn Văn A" value={newSupplier.fullname} onChange={e => setNewSupplier({ ...newSupplier, fullname: e.target.value })} required />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Email nhận thông báo *</label>
                  <input type="email" className="form-control" placeholder="contact@supplier.vn" value={newSupplier.email} onChange={e => setNewSupplier({ ...newSupplier, email: e.target.value })} required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Số điện thoại</label>
                  <input className="form-control" placeholder="0901234567" value={newSupplier.phone} onChange={e => setNewSupplier({ ...newSupplier, phone: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Mã số thuế</label>
                  <input className="form-control" placeholder="0315888999" value={newSupplier.taxCode} onChange={e => setNewSupplier({ ...newSupplier, taxCode: e.target.value })} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Địa chỉ trụ sở / kho bãi</label>
                <input className="form-control" placeholder="Số nhà, đường, quận, TP..." value={newSupplier.address} onChange={e => setNewSupplier({ ...newSupplier, address: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn outline" onClick={() => setShowCreateSupplierModal(false)}>Hủy</button>
                <button type="submit" className="btn">Tạo Tài Khoản & Gửi Email</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL 5: ĐÁNH GIÁ SAU SỰ KIỆN (BƯỚC 12)
      ══════════════════════════════════════════════════════════ */}
      {showRateModal && (
        <div className="modal-overlay" onClick={() => setShowRateModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: '#FACC15' }}>
              ⭐ Bước 12: Đánh Giá Nhà Cung Cấp Sau Sự Kiện
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
              Hạng mục: <strong>{ratingData.rfqTitle}</strong><br />
              Đơn vị: <strong>{ratingData.supplierName}</strong>
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Điểm chất lượng dịch vụ / thiết bị (1-5 sao)
                </label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      className="btn outline"
                      style={{
                        flex: 1, padding: 8,
                        background: ratingData.qualityRating >= star ? 'rgba(250, 204, 21, 0.2)' : 'transparent',
                        borderColor: ratingData.qualityRating >= star ? '#FACC15' : 'var(--border-subtle)',
                        color: ratingData.qualityRating >= star ? '#FACC15' : 'var(--text-muted)'
                      }}
                      onClick={() => setRatingData({ ...ratingData, qualityRating: star })}
                    >
                      ★ {star}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Điểm đúng hẹn & giao nhận (1-5 sao)
                </label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      className="btn outline"
                      style={{
                        flex: 1, padding: 8,
                        background: ratingData.timelinessRating >= star ? 'rgba(16, 185, 129, 0.2)' : 'transparent',
                        borderColor: ratingData.timelinessRating >= star ? '#10B981' : 'var(--border-subtle)',
                        color: ratingData.timelinessRating >= star ? '#10B981' : 'var(--text-muted)'
                      }}
                      onClick={() => setRatingData({ ...ratingData, timelinessRating: star })}
                    >
                      ★ {star}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Nhận xét & Góp ý cho hồ sơ nhà cung cấp
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={ratingData.reviewNote}
                  onChange={e => setRatingData({ ...ratingData, reviewNote: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn outline" onClick={() => setShowRateModal(false)}>Hủy</button>
                <button type="button" className="btn" onClick={handleRateSupplier}>Lưu Đánh Giá</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
