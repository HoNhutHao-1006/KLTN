import React, { useState, useEffect, useMemo } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  ClipboardList, CheckCircle, XCircle, Printer, Filter, 
  ArrowUpDown, Shield, AlertTriangle, Building, User, Phone, 
  Mail, Calendar, Clock, DollarSign, Award, Star, RefreshCw, 
  PlusCircle, Trash2, Check, ChevronDown, Sparkles, FileText, 
  ExternalLink, Info, CheckSquare
} from 'lucide-react';

export default function RFQComparisonView({ currentUser, rfqId: initialRfqId }) {
  const [rfqs, setRfqs] = useState([]);
  const [selectedRfqId, setSelectedRfqId] = useState(initialRfqId || '');
  const [comparisonData, setComparisonData] = useState(null);
  const [allSuppliers, setAllSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sortOption, setSortOption] = useState('price-asc'); // 'price-asc' | 'price-desc' | 'rating'
  
  // Modals
  const [showSelectModal, setShowSelectModal] = useState(false);
  const [selectedSupplierForAward, setSelectedSupplierForAward] = useState(null);
  const [justification, setJustification] = useState('');
  const [submittingAward, setSubmittingAward] = useState(false);

  const [showInviteMoreModal, setShowInviteMoreModal] = useState(false);
  const [newSupplierIds, setNewSupplierIds] = useState([]);
  const [newDeadline, setNewDeadline] = useState('');

  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const formatMoney = (v) => v != null ? Number(v).toLocaleString('vi-VN') + ' ₫' : '0 ₫';

  useEffect(() => {
    loadRFQs();
    loadSuppliers();
  }, []);

  useEffect(() => {
    if (selectedRfqId) {
      loadComparisonTable(selectedRfqId);
    }
  }, [selectedRfqId]);

  const loadRFQs = async () => {
    try {
      const res = await fetchGraphQL(`
        query {
          getMyRFQs {
            id
            title
            serviceCategory
            status
            deadline
            referenceBudget
            eventId { id title date location }
          }
        }
      `);
      if (res?.getMyRFQs && res.getMyRFQs.length > 0) {
        setRfqs(res.getMyRFQs);
        if (!selectedRfqId) {
          setSelectedRfqId(res.getMyRFQs[0].id);
        }
      }
    } catch (err) {
      console.error('Lỗi tải danh sách RFQ:', err);
    }
  };

  const loadSuppliers = async () => {
    try {
      const res = await fetchGraphQL(`
        query {
          getAllSuppliers {
            id
            companyName
            taxCode
            contactPerson
            phone
            email
            avgRating
            reliabilityScore
            userId { id fullname }
          }
        }
      `);
      if (res?.getAllSuppliers) {
        setAllSuppliers(res.getAllSuppliers);
      }
    } catch (err) {
      console.error('Lỗi tải nhà cung cấp:', err);
    }
  };

  const loadComparisonTable = async (id) => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetComp($rfqId: ID!) {
          getRFQComparisonTable(rfqId: $rfqId) {
            totalInvited
            totalSubmitted
            rfq {
              id
              title
              description
              serviceCategory
              deadline
              requiredDate
              referenceBudget
              autoApprovalThreshold
              status
              expectedQuality
              expectedPackaging
              expectedPaymentMethod
              expectedDeliveryCondition
              expectedDeliveryDate
              eventId { id title date location }
              selectionHistory {
                selectedSupplierId
                selectedSupplierName
                selectedQuotationId
                selectedByName
                selectedAt
                reason
                status
                contractDraftId
              }
            }
            rows {
              quotationId
              supplierId
              supplierName
              companyName
              taxCode
              contactPerson
              avgRating
              reliabilityScore
              totalAmount
              taxPercent
              taxAmount
              grandTotal
              depositPercent
              paymentMethod
              paymentTerms
              qualityCommitment
              packagingSpecification
              deliveryCondition
              deliveryDays
              estimatedDeliveryTime
              deliveryNote
              notes
              status
              isLowestPrice
              isHighestPrice
              priceDiffVsBudget
              lineItems {
                itemCode
                itemName
                unit
                unitPrice
                quantity
                subtotal
              }
            }
          }
        }
      `, { rfqId: id });

      if (res?.getRFQComparisonTable) {
        setComparisonData(res.getRFQComparisonTable);
      }
    } catch (err) {
      console.error('Lỗi tải bảng so sánh:', err);
    }
    setLoading(false);
  };

  // Xác định đơn giá nhỏ nhất và lớn nhất cho từng mặt hàng giữa các nhà cung cấp
  const itemPriceExtremes = useMemo(() => {
    if (!comparisonData?.rows || comparisonData.rows.length === 0) return {};
    const map = {}; // itemName -> { min: Number, max: Number }

    comparisonData.rows.forEach(row => {
      (row.lineItems || []).forEach(item => {
        const name = (item.itemName || '').trim().toLowerCase();
        const price = Number(item.unitPrice) || 0;
        if (!map[name]) {
          map[name] = { min: price, max: price, count: 1 };
        } else {
          if (price < map[name].min) map[name].min = price;
          if (price > map[name].max) map[name].max = price;
          map[name].count += 1;
        }
      });
    });

    return map;
  }, [comparisonData]);

  // Sắp xếp các khối nhà cung cấp
  const sortedRows = useMemo(() => {
    if (!comparisonData?.rows) return [];
    const list = [...comparisonData.rows];
    if (sortOption === 'price-asc') {
      return list.sort((a, b) => a.totalAmount - b.totalAmount);
    } else if (sortOption === 'price-desc') {
      return list.sort((a, b) => b.totalAmount - a.totalAmount);
    } else if (sortOption === 'rating') {
      return list.sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0));
    }
    return list;
  }, [comparisonData, sortOption]);

  // Hành động: Chọn Nhà Cung Cấp Này
  const handleConfirmAward = async () => {
    if (!selectedSupplierForAward || !comparisonData?.rfq?.id) return;
    setSubmittingAward(true);
    try {
      const res = await fetchGraphQL(`
        mutation Propose($rfqId: ID!, $quotationId: ID!, $justification: String) {
          proposeSupplier(rfqId: $rfqId, quotationId: $quotationId, justification: $justification) {
            id
            status
            adminApprovalStatus
            vendorContractId
          }
        }
      `, {
        rfqId: comparisonData.rfq.id,
        quotationId: selectedSupplierForAward.quotationId,
        justification: justification || 'Lựa chọn nhà cung cấp có mức giá và điều kiện tốt nhất trên Bảng So Sánh'
      });

      const updated = res?.proposeSupplier;
      if (updated?.status === 'AWARDED') {
        alert('🎉 XÁC NHẬN CHỌN NHÀ CUNG CẤP THÀNH CÔNG!\n\n• Báo giá đã được phê duyệt tự động (dưới hạn mức 50M & trong ngân sách).\n• Hệ thống đã tự động sao chép toàn bộ điều khoản thành Hợp Đồng Mua Sắm Nháp (VendorContract).\n• Các nhà cung cấp còn lại đã chuyển sang trạng thái "Không Được Chọn".');
      } else {
        alert('⚠️ ĐÃ CHỌN NHÀ CUNG CẤP!\n\nDo giá trị gói thầu vượt hạn mức (≥ 50M) hoặc vượt ngân sách dự toán, đơn hàng nháp đã được gửi sang bước kiểm tra ngân sách để Quản Lý / Ban Giám Đốc phê duyệt.');
      }

      setShowSelectModal(false);
      setSelectedSupplierForAward(null);
      setJustification('');
      loadComparisonTable(comparisonData.rfq.id);
      loadRFQs();
    } catch (err) {
      alert('❌ Lỗi khi chọn nhà cung cấp: ' + err.message);
    }
    setSubmittingAward(false);
  };

  // Hành động: Hủy Yêu Cầu Báo Giá
  const handleCancelRFQ = async () => {
    if (!comparisonData?.rfq?.id) return;
    if (!window.confirm(`Bạn có chắc chắn muốn HỦY Yêu Cầu Báo Giá "${comparisonData.rfq.title}"? Tất cả báo giá hiện tại sẽ được đánh dấu không sử dụng.`)) return;
    try {
      await fetchGraphQL(`
        mutation Cancel($rfqId: ID!) {
          cancelRFQ(rfqId: $rfqId) {
            id
            status
          }
        }
      `, { rfqId: comparisonData.rfq.id });
      alert('✅ Đã hủy yêu cầu báo giá thành công.');
      loadComparisonTable(comparisonData.rfq.id);
      loadRFQs();
    } catch (err) {
      alert('❌ Lỗi hủy RFQ: ' + err.message);
    }
  };

  // Hành động: Mời thêm nhà cung cấp & gia hạn
  const handleExtendAndInvite = async () => {
    if (!comparisonData?.rfq?.id) return;
    if (newSupplierIds.length === 0 && !newDeadline) {
      alert('Vui lòng chọn ít nhất 1 nhà cung cấp mới hoặc chọn hạn chót mới để gia hạn!');
      return;
    }
    try {
      await fetchGraphQL(`
        mutation Extend($rfqId: ID!, $supplierIds: [ID!]!, $newDeadline: String) {
          extendAndInviteMoreSuppliers(rfqId: $rfqId, supplierIds: $supplierIds, newDeadline: $newDeadline) {
            id
            deadline
            status
          }
        }
      `, {
        rfqId: comparisonData.rfq.id,
        supplierIds: newSupplierIds,
        newDeadline: newDeadline || null
      });
      alert('✅ Đã gia hạn và gửi lời mời bổ sung tới các nhà cung cấp được chọn!');
      setShowInviteMoreModal(false);
      setNewSupplierIds([]);
      setNewDeadline('');
      loadComparisonTable(comparisonData.rfq.id);
    } catch (err) {
      alert('❌ Lỗi mời thêm NCC: ' + err.message);
    }
  };

  // In báo cáo so sánh (Print / Export PDF)
  const handlePrintReport = () => {
    window.print();
  };

  const rfq = comparisonData?.rfq;
  const rows = sortedRows;
  const lowestTotal = useMemo(() => {
    if (!rows || rows.length === 0) return 0;
    const totals = rows.map(r => r.totalAmount).filter(t => t > 0);
    return totals.length > 0 ? Math.min(...totals) : 0;
  }, [rows]);

  return (
    <div className="curtain-reveal rfq-comparison-container" style={{ paddingBottom: 60 }}>
      {/* ═══ CSS RIÊNG CHO MÀN HÌNH SO SÁNH & XUẤT IN PDF TRÌNH KÝ ═══ */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .rfq-printable-area, .rfq-printable-area * {
            visibility: visible;
          }
          .rfq-printable-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: #fff !important;
            color: #000 !important;
            font-size: 10pt;
          }
          .no-print {
            display: none !important;
          }
          .supplier-card-block {
            page-break-inside: avoid;
            border: 1px solid #ccc !important;
            margin-bottom: 20px !important;
          }
        }
        .supplier-grid-scroll {
          display: flex;
          gap: 18px;
          overflow-x: auto;
          padding-bottom: 16px;
          scroll-snap-type: x mandatory;
        }
        .supplier-column-card {
          flex: 0 0 380px;
          max-width: 420px;
          scroll-snap-align: start;
          display: flex;
          flex-direction: column;
          background: var(--surface);
          border: 1px solid var(--border-subtle);
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 16px rgba(0,0,0,0.15);
          transition: transform 0.2s ease, border-color 0.2s ease;
        }
        .supplier-column-card:hover {
          border-color: var(--spotlight);
        }
        .supplier-column-card.best-price {
          border: 2px solid #10B981 !important;
          box-shadow: 0 6px 24px rgba(16, 185, 129, 0.25) !important;
        }
        .supplier-column-card.awarded {
          border: 2px solid var(--spotlight) !important;
          background: rgba(2, 132, 199, 0.03);
        }
        .item-lowest-price {
          background: rgba(16, 185, 129, 0.15) !important;
          color: #10B981 !important;
          font-weight: 700;
          border-radius: 4px;
          padding: 2px 6px;
        }
        .item-highest-price {
          background: rgba(239, 68, 68, 0.15) !important;
          color: #EF4444 !important;
          font-weight: 700;
          border-radius: 4px;
          padding: 2px 6px;
        }
        .condition-diff {
          text-decoration: underline;
          color: #F59E0B !important;
          font-weight: 700;
        }
      `}</style>

      {/* ═══ TIÊU ĐỀ & CHỌN RFQ ═══ */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, var(--spotlight), #10B981)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 900 }}>
              <ArrowUpDown size={24} />
            </div>
            <div>
              <h2 className="page-title" style={{ margin: 0 }}>Màn Hình So Sánh Báo Giá Nhà Cung Cấp</h2>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Dành riêng cho <strong>Nhân Viên Tổ Chức (Organizer)</strong> — Đánh giá cạnh tranh, phân tích điều kiện & chốt đơn hàng P2P.
              </div>
            </div>
          </div>
        </div>

        {/* Dropdown chọn RFQ */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Chọn RFQ:</label>
          <select 
            className="form-control" 
            style={{ minWidth: 260, fontWeight: 700 }}
            value={selectedRfqId}
            onChange={(e) => setSelectedRfqId(e.target.value)}
          >
            {rfqs.map(item => (
              <option key={item.id} value={item.id}>
                {item.title} ({item.status})
              </option>
            ))}
          </select>
          <button className="btn outline" onClick={() => loadComparisonTable(selectedRfqId)} title="Tải lại">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* ═══ KHU VỰC IN BÁO CÁO (PRINTABLE AREA) ═══ */}
      <div className="rfq-printable-area">
        {/* ═══ 1. PHẦN ĐẦU TRANG: THÔNG TIN YÊU CẦU BÁO GIÁ GỐC ═══ */}
        {rfq ? (
          <div className="placard" style={{ marginBottom: 20, borderLeft: '4px solid var(--spotlight)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--text-headline)' }}>{rfq.title}</h3>
                  <span className={`badge ${rfq.status === 'AWARDED' ? 'success' : rfq.status === 'CANCELLED' ? 'error' : 'warning'}`}>
                    {rfq.status === 'AWARDED' ? '✅ ĐÃ CHỐT NHÀ CUNG CẤP' : rfq.status === 'CANCELLED' ? '❌ ĐÃ HỦY' : '🟢 ĐANG NHẬN & ĐÁNH GIÁ'}
                  </span>
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--spotlight)', marginTop: 4, fontWeight: 600 }}>
                  🎪 Sự kiện: {rfq.eventId?.title || 'Chưa liên kết sự kiện'} • Hạng mục: <strong>{rfq.serviceCategory}</strong>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {rfq.description || 'Yêu cầu báo giá thiết bị và dịch vụ phục vụ sự kiện trọn gói.'}
                </div>
              </div>

              {/* Tiến độ phản hồi & Ngân sách */}
              <div style={{ display: 'flex', gap: 16, textAlign: 'right' }}>
                <div style={{ background: 'var(--ground)', padding: '10px 16px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Tiến Độ Phản Hồi</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#10B981' }}>
                    Đã nhận {comparisonData?.totalSubmitted || 0}/{comparisonData?.totalInvited || 0} NCC
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {comparisonData?.totalSubmitted < comparisonData?.totalInvited ? 'Đang tiếp tục chờ phản hồi' : '100% NCC đã nộp báo giá'}
                  </div>
                </div>

                <div style={{ background: 'var(--ground)', padding: '10px 16px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Ngân Sách Dự Toán</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--spotlight)' }} className="mono-amount">
                    {formatMoney(rfq.referenceBudget)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Hạn chót: <strong>{rfq.deadline ? new Date(rfq.deadline).toLocaleDateString('vi-VN') : '—'}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Điều kiện ban đầu hệ thống đã mời thầu (Baseline Criteria) */}
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', background: 'rgba(2, 132, 199, 0.02)', padding: 12, borderRadius: 8 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--spotlight)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Shield size={15} /> ĐIỀU KIỆN MỜI THẦU BAN ĐẦU CỦA LUMINA EMS (Chuẩn đối chiếu):
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, fontSize: '0.8rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>• Chất lượng:</span> <strong style={{ color: 'var(--text-headline)' }}>{rfq.expectedQuality || 'Chuẩn ISO/CO-CQ chính hãng mới 100%'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>• Đóng gói:</span> <strong style={{ color: 'var(--text-headline)' }}>{rfq.expectedPackaging || 'Nguyên thùng nguyên seal chống ẩm'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>• Thanh toán:</span> <strong style={{ color: 'var(--text-headline)' }}>{rfq.expectedPaymentMethod || 'Tạm ứng 30%, 70% sau sự kiện'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>• Giao hàng:</span> <strong style={{ color: 'var(--text-headline)' }}>{rfq.expectedDeliveryCondition || 'Tận nơi trước giờ G 12 tiếng'}</strong>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="placard" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            Vui lòng chọn hoặc tạo mới một Yêu Cầu Báo Giá để tiến hành so sánh.
          </div>
        )}

        {/* ═══ 2. THANH CÔNG CỤ PHÍA TRÊN BẢNG (TOOLBAR) ═══ */}
        {rfq && (
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            {/* Lọc & Sắp xếp */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Filter size={15} /> Sắp xếp theo:
              </span>
              <button 
                className={`btn ${sortOption === 'price-asc' ? '' : 'outline'}`} 
                style={{ padding: '5px 12px', fontSize: '0.8rem' }}
                onClick={() => setSortOption('price-asc')}
              >
                Tổng giá: Thấp ➔ Cao
              </button>
              <button 
                className={`btn ${sortOption === 'price-desc' ? '' : 'outline'}`} 
                style={{ padding: '5px 12px', fontSize: '0.8rem' }}
                onClick={() => setSortOption('price-desc')}
              >
                Tổng giá: Cao ➔ Thấp
              </button>
              <button 
                className={`btn ${sortOption === 'rating' ? '' : 'outline'}`} 
                style={{ padding: '5px 12px', fontSize: '0.8rem' }}
                onClick={() => setSortOption('rating')}
              >
                ⭐ Đánh giá uy tín cao nhất
              </button>
            </div>

            {/* Các nút hành động chính */}
            <div style={{ display: 'flex', gap: 10 }}>
              {rfq.selectionHistory && rfq.selectionHistory.length > 0 && (
                <button className="btn outline" style={{ padding: '6px 14px', fontSize: '0.82rem' }} onClick={() => setShowHistoryModal(true)}>
                  📜 Xem Lịch Sử Chọn ({rfq.selectionHistory.length})
                </button>
              )}
              <button className="btn outline" style={{ padding: '6px 14px', fontSize: '0.82rem' }} onClick={() => setShowInviteMoreModal(true)}>
                <PlusCircle size={15} /> Mời Thêm Nhà Cung Cấp
              </button>
              <button className="btn outline" style={{ color: '#EF4444', borderColor: '#EF4444', padding: '6px 14px', fontSize: '0.82rem' }} onClick={handleCancelRFQ}>
                <Trash2 size={15} /> Hủy Yêu Cầu Này
              </button>
              <button className="btn" style={{ padding: '6px 16px', fontSize: '0.82rem', background: 'var(--limelight)', color: '#000', fontWeight: 800 }} onClick={handlePrintReport}>
                <Printer size={15} /> In Báo Cáo So Sánh (PDF)
              </button>
            </div>
          </div>
        )}

        {/* ═══ 3. PHẦN NỘI DUNG CHÍNH: BẢNG SO SÁNH CHIA THEO TỪNG KHỐI NCC XẾP NGANG ═══ */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-secondary)' }}>
            <RefreshCw size={36} className="spin" style={{ margin: '0 auto 12px', display: 'block' }} />
            Đang tổng hợp ma trận so sánh báo giá...
          </div>
        ) : rows.length === 0 ? (
          <div className="placard" style={{ textAlign: 'center', padding: 50 }}>
            <AlertTriangle size={42} color="#F59E0B" style={{ margin: '0 auto 12px', display: 'block' }} />
            <h4 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-headline)' }}>Chưa có báo giá nào được nộp</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 6 }}>
              Hệ thống đã gửi lời mời tới {comparisonData?.totalInvited || 0} nhà cung cấp. Màn hình sẽ tự động hiển thị ngay khi có ít nhất 1 nhà cung cấp nộp báo giá thành công.
            </p>
            <button className="btn outline" style={{ marginTop: 12 }} onClick={() => setShowInviteMoreModal(true)}>
              + Mời thêm nhà cung cấp khác
            </button>
          </div>
        ) : (
          <div className="supplier-grid-scroll">
            {rows.map((sup, idx) => {
              const isBestPrice = sup.totalAmount === lowestTotal && rows.length > 1;
              const isAwarded = sup.status === 'SELECTED';

              return (
                <div 
                  key={sup.quotationId} 
                  className={`supplier-column-card supplier-card-block ${isBestPrice ? 'best-price' : ''} ${isAwarded ? 'awarded' : ''}`}
                >
                  {/* Banner Giá tốt nhất / Đã chọn */}
                  {isAwarded ? (
                    <div style={{ background: 'var(--spotlight)', color: '#000', padding: '6px 12px', fontWeight: 900, fontSize: '0.8rem', textAlign: 'center', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      🎉 ĐÃ ĐƯỢC CHỌN (AWARDED)
                    </div>
                  ) : isBestPrice ? (
                    <div style={{ background: '#10B981', color: '#000', padding: '6px 12px', fontWeight: 900, fontSize: '0.8rem', textAlign: 'center', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      ⭐ GIÁ TỐT NHẤT HỆ THỐNG
                    </div>
                  ) : null}

                  {/* Header Khối: Thông tin NCC */}
                  <div style={{ padding: 16, borderBottom: '1px solid var(--border-subtle)', background: 'var(--ground)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-headline)' }}>
                          {sup.companyName}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                          Mã số thuế: <strong>{sup.taxCode}</strong>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span className="badge" style={{ background: 'rgba(250, 204, 21, 0.15)', color: '#FACC15', border: '1px solid rgba(250, 204, 21, 0.3)' }}>
                          ⭐ {sup.avgRating?.toFixed(1) || '5.0'} ({sup.reliabilityScore}% uy tín)
                        </span>
                      </div>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <div>👤 Liên hệ: <strong>{sup.contactPerson || sup.supplierName}</strong></div>
                    </div>
                  </div>

                  {/* Bảng chi tiết từng mặt hàng */}
                  <div style={{ padding: '12px 14px', flex: 1 }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.04em' }}>
                      📦 Chi Tiết Báo Giá Từng Mặt Hàng:
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                          <th style={{ padding: '6px 4px' }}>Mặt hàng</th>
                          <th style={{ padding: '6px 4px', textAlign: 'center' }}>SL</th>
                          <th style={{ padding: '6px 4px', textAlign: 'right' }}>Đơn giá</th>
                          <th style={{ padding: '6px 4px', textAlign: 'right' }}>Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(sup.lineItems || []).map((item, itemIdx) => {
                          const itemNameKey = (item.itemName || '').trim().toLowerCase();
                          const extremes = itemPriceExtremes[itemNameKey];
                          const itemPrice = Number(item.unitPrice) || 0;
                          const isItemLowest = extremes && extremes.count > 1 && itemPrice === extremes.min;
                          const isItemHighest = extremes && extremes.count > 1 && itemPrice === extremes.max;

                          return (
                            <tr key={itemIdx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                              <td style={{ padding: '8px 4px' }}>
                                <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{item.itemName}</div>
                                {item.itemCode && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Mã: {item.itemCode}</div>}
                              </td>
                              <td style={{ padding: '8px 4px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                {item.quantity} {item.unit || 'gói'}
                              </td>
                              <td style={{ padding: '8px 4px', textAlign: 'right' }}>
                                <span className={isItemLowest ? 'item-lowest-price' : isItemHighest ? 'item-highest-price' : ''}>
                                  {formatMoney(item.unitPrice)}
                                </span>
                              </td>
                              <td style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 700 }} className="mono-amount">
                                {formatMoney(item.subtotal)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {/* Dòng tổng cộng giá trị báo giá (+ thuế nếu áp dụng) */}
                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: '2px solid var(--border-subtle)', background: 'var(--ground)', padding: 10, borderRadius: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <span>Tổng trước thuế:</span>
                        <span className="mono-amount">{formatMoney(sup.totalAmount)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        <span>Thuế VAT ({sup.taxPercent || 8}%):</span>
                        <span className="mono-amount">+{formatMoney(sup.taxAmount)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1rem', fontWeight: 800, marginTop: 6, paddingTop: 6, borderTop: '1px dashed var(--border-subtle)', color: isBestPrice ? '#10B981' : 'var(--spotlight)' }}>
                        <span>TỔNG THANH TOÁN:</span>
                        <span className="mono-amount">{formatMoney(sup.grandTotal || sup.totalAmount)}</span>
                      </div>
                      {sup.priceDiffVsBudget !== 0 && (
                        <div style={{ fontSize: '0.72rem', marginTop: 4, textAlign: 'right', color: sup.priceDiffVsBudget > 0 ? '#EF4444' : '#10B981' }}>
                          {sup.priceDiffVsBudget > 0 ? `▲ Vượt ngân sách +${formatMoney(sup.priceDiffVsBudget)}` : `▼ Tiết kiệm ${formatMoney(Math.abs(sup.priceDiffVsBudget))} so với ngân sách`}
                        </div>
                      )}
                    </div>

                    {/* Khối thông tin điều kiện so sánh với đề bài gốc */}
                    <div style={{ marginTop: 12, padding: 10, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', fontSize: '0.78rem' }}>
                      <div style={{ fontWeight: 800, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        📋 Điều Kiện Thực Tế Đề Xuất:
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>• Chất lượng: </span>
                          <span className={sup.qualityCommitment !== rfq?.expectedQuality ? 'condition-diff' : ''}>
                            {sup.qualityCommitment}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>• Đóng gói: </span>
                          <span className={sup.packagingSpecification !== rfq?.expectedPackaging ? 'condition-diff' : ''}>
                            {sup.packagingSpecification}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>• Thanh toán: </span>
                          <span className={sup.paymentTerms !== rfq?.expectedPaymentMethod ? 'condition-diff' : ''}>
                            {sup.paymentTerms} (Cọc {sup.depositPercent}%)
                          </span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>• Điều kiện giao: </span>
                          <span className={sup.deliveryCondition !== rfq?.expectedDeliveryCondition ? 'condition-diff' : ''}>
                            {sup.deliveryCondition}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>• Thời gian giao: </span>
                          <span>Bàn giao <strong>{sup.deliveryDays} ngày</strong> trước giờ G ({sup.estimatedDeliveryTime || 'Theo kế hoạch'})</span>
                        </div>
                        {sup.deliveryNote && (
                          <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginTop: 2 }}>
                            💬 "{sup.deliveryNote}"
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Nút Hành Động Chọn Nhà Cung Cấp Này */}
                  <div className="no-print" style={{ padding: 14, borderTop: '1px solid var(--border-subtle)', background: 'var(--ground)' }}>
                    {isAwarded ? (
                      <button className="btn" disabled style={{ width: '100%', background: 'rgba(16, 185, 129, 0.2)', color: '#10B981', border: '1px solid #10B981' }}>
                        <Check size={16} /> Đã Được Chọn Vào Hợp Đồng
                      </button>
                    ) : sup.status === 'REJECTED' ? (
                      <button className="btn outline" disabled style={{ width: '100%', color: 'var(--text-muted)' }}>
                        Không Được Chọn
                      </button>
                    ) : (
                      <button 
                        className="btn" 
                        style={{ width: '100%', background: isBestPrice ? '#10B981' : 'var(--spotlight)', color: '#000', fontWeight: 800 }}
                        onClick={() => {
                          setSelectedSupplierForAward(sup);
                          setShowSelectModal(true);
                        }}
                      >
                        <CheckSquare size={16} /> Chọn Nhà Cung Cấp Này
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ═══ MODAL XÁC NHẬN CHỌN NHÀ CUNG CẤP & TỰ ĐỘNG SINH HỢP ĐỒNG NHÁP ═══ */}
      {showSelectModal && selectedSupplierForAward && (
        <div className="modal-overlay" onClick={() => setShowSelectModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.25rem', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle size={24} /> Xác Nhận Chọn Nhà Cung Cấp
            </h3>

            <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 8, marginBottom: 16 }}>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>Nhà cung cấp được chọn:</div>
              <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--text-headline)', margin: '2px 0 6px' }}>
                {selectedSupplierForAward.companyName}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span>Tổng giá trị đơn hàng:</span>
                <strong style={{ color: '#10B981' }} className="mono-amount">{formatMoney(selectedSupplierForAward.totalAmount)}</strong>
              </div>
            </div>

            <div style={{ background: 'rgba(2, 132, 199, 0.05)', padding: 12, borderRadius: 8, border: '1px solid rgba(2, 132, 199, 0.2)', marginBottom: 16, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              ⚡ <strong>Cơ chế tự động hóa P2P:</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                <li>Nhà cung cấp này sẽ chuyển sang trạng thái <strong>"Đã Chọn" (SELECTED)</strong>.</li>
                <li>Tất cả các báo giá còn lại của RFQ này sẽ tự động chuyển sang <strong>"Không Được Chọn" (REJECTED)</strong>.</li>
                <li>Tự động sao chép toàn bộ đơn giá, mặt hàng, điều kiện thanh toán ({selectedSupplierForAward.depositPercent}% cọc) và điều kiện giao hàng sang một <strong>Đơn Đặt Hàng / Hợp Đồng nháp</strong> (không cần nhập tay lại).</li>
                <li>Hệ thống gửi sang kiểm tra ngân sách và phê duyệt theo hạn mức.</li>
              </ul>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Ghi chú lý do lựa chọn (Lưu vào Lịch sử & Audit Trail):
              </label>
              <textarea 
                className="form-control" 
                rows={3} 
                placeholder="VD: Mức giá cạnh tranh nhất, đáp ứng đầy đủ cam kết đóng gói và có kinh nghiệm thực tế tại nhiều sự kiện tương đương..."
                value={justification}
                onChange={e => setJustification(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn outline" onClick={() => setShowSelectModal(false)}>Hủy</button>
              <button 
                className="btn" 
                style={{ background: '#10B981', color: '#000', fontWeight: 800 }}
                onClick={handleConfirmAward}
                disabled={submittingAward}
              >
                {submittingAward ? 'Đang khởi tạo hợp đồng...' : 'Xác Nhận & Chốt Hợp Đồng Nháp'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL MỜI THÊM NHÀ CUNG CẤP & GIA HẠN THỜI GIAN ═══ */}
      {showInviteMoreModal && (
        <div className="modal-overlay" onClick={() => setShowInviteMoreModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.25rem', color: 'var(--spotlight)' }}>
              ➕ Mời Thêm Nhà Cung Cấp & Gia Hạn
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
              Thêm các đơn vị cung ứng mới vào Yêu Cầu Báo Giá hiện tại và thiết lập hạn chót gia hạn nếu cần.
            </p>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Hạn Chót Nộp Bổ Sung (Nếu gia hạn):</label>
              <input 
                type="date" 
                className="form-control" 
                value={newDeadline} 
                onChange={e => setNewDeadline(e.target.value)} 
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Chọn Nhà Cung Cấp Bổ Sung:</label>
              <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: 8 }}>
                {allSuppliers.map(sup => (
                  <label key={sup.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <input 
                      type="checkbox" 
                      checked={newSupplierIds.includes(sup.userId?.id || sup.id)}
                      onChange={e => {
                        const targetId = sup.userId?.id || sup.id;
                        if (e.target.checked) setNewSupplierIds([...newSupplierIds, targetId]);
                        else setNewSupplierIds(newSupplierIds.filter(id => id !== targetId));
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: 700 }}>{sup.companyName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>MST: {sup.taxCode} • ⭐ {sup.avgRating || 5.0}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn outline" onClick={() => setShowInviteMoreModal(false)}>Hủy</button>
              <button className="btn" onClick={handleExtendAndInvite}>
                Gửi Lời Mời Bổ Sung
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL LỊCH SỬ LỰA CHỌN (AUDIT TRAIL) ═══ */}
      {showHistoryModal && rfq?.selectionHistory && (
        <div className="modal-overlay" onClick={() => setShowHistoryModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.25rem', color: 'var(--spotlight)' }}>
              📜 Lịch Sử Lựa Chọn Nhà Cung Cấp
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {rfq.selectionHistory.map((h, i) => (
                <div key={i} style={{ background: 'var(--ground)', padding: 12, borderRadius: 8, borderLeft: '4px solid #10B981' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, color: 'var(--text-headline)' }}>Bản ghi #{i + 1}: {h.status}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {h.selectedAt ? new Date(h.selectedAt).toLocaleString('vi-VN') : '—'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', marginTop: 4 }}>
                    👤 Người thực hiện: <strong>{h.selectedByName || 'Organizer'}</strong>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4, fontStyle: 'italic' }}>
                    💬 Lý do: "{h.reason}"
                  </div>
                  {h.contractDraftId && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--spotlight)', marginTop: 4 }}>
                      📄 Mã Hợp Đồng Nháp Tự Sinh: #{h.contractDraftId}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn outline" onClick={() => setShowHistoryModal(false)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
