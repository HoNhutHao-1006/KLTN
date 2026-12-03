import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  ShieldCheck, AlertTriangle, CheckCircle, XCircle, Eye, 
  FileText, RefreshCw, Star, ArrowRight, DollarSign, Building 
} from 'lucide-react';

export default function AdminRFQApprovals() {
  const [pendingRFQs, setPendingRFQs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRfqForModal, setSelectedRfqForModal] = useState(null);
  const [comparisonData, setComparisonData] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingRfqId, setRejectingRfqId] = useState(null);

  const formatMoney = (v) => v ? Number(v).toLocaleString('vi-VN') + ' ₫' : '0 ₫';

  useEffect(() => {
    loadPendingRFQs();
  }, []);

  const loadPendingRFQs = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query {
          getPendingAdminRFQs {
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
            createdBy { id fullname email }
            selectedSupplierId { id fullname email phone }
            selectedQuotationId {
              id
              totalAmount
              depositPercent
              paymentTerms
              deliveryDays
              deliveryNote
              notes
            }
          }
        }
      `);
      if (res?.getPendingAdminRFQs) {
        setPendingRFQs(res.getPendingAdminRFQs);
      }
    } catch (err) {
      console.error('Lỗi tải RFQ chờ duyệt:', err);
    }
    setLoading(false);
  };

  const handleOpenComparison = async (rfq) => {
    setSelectedRfqForModal(rfq);
    try {
      const res = await fetchGraphQL(`
        query GetComp($rfqId: ID!) {
          getRFQComparisonTable(rfqId: $rfqId) {
            rfq {
              id
              title
              referenceBudget
              autoApprovalThreshold
              coordinatorJustification
            }
            rows {
              quotationId
              supplierName
              companyName
              avgRating
              reliabilityScore
              totalAmount
              depositPercent
              deliveryDays
              paymentTerms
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
      `, { rfqId: rfq.id });
      if (res?.getRFQComparisonTable) {
        setComparisonData(res.getRFQComparisonTable);
      }
    } catch (err) {
      alert('❌ Lỗi tải bảng so sánh: ' + err.message);
    }
  };

  const handleApprove = async (rfqId) => {
    if (!window.confirm('Bạn có chắc chắn muốn phê duyệt ngoại lệ cho RFQ này? Gói thầu sẽ được chốt và tự động sinh hợp đồng nháp.')) return;
    try {
      await fetchGraphQL(`
        mutation AdminApprove($rfqId: ID!) {
          adminApproveRFQ(rfqId: $rfqId) {
            id
            status
            adminApprovalStatus
          }
        }
      `, { rfqId });
      alert('✅ ĐÃ PHÊ DUYỆT NGOẠI LỆ THÀNH CÔNG! Trạng thái chuyển sang AWARDED & đã khởi tạo hợp đồng nháp.');
      setSelectedRfqForModal(null);
      loadPendingRFQs();
    } catch (err) {
      alert('❌ Lỗi phê duyệt: ' + err.message);
    }
  };

  const handleReject = async () => {
    if (!rejectingRfqId || !rejectReason) {
      alert('Vui lòng nhập lý do từ chối phê duyệt!');
      return;
    }
    try {
      await fetchGraphQL(`
        mutation AdminReject($rfqId: ID!, $reason: String!) {
          adminRejectRFQ(rfqId: $rfqId, reason: $reason) {
            id
            status
            adminApprovalStatus
          }
        }
      `, { rfqId: rejectingRfqId, reason: rejectReason });
      alert('🚫 ĐÃ TỪ CHỐI PHÊ DUYỆT! Coordinator đã nhận được thông báo kèm lý do để chọn lại nhà cung cấp khác hoặc thương lượng giá.');
      setShowRejectModal(false);
      setRejectReason('');
      setRejectingRfqId(null);
      setSelectedRfqForModal(null);
      loadPendingRFQs();
    } catch (err) {
      alert('❌ Lỗi từ chối: ' + err.message);
    }
  };

  return (
    <div className="curtain-reveal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck color="var(--limelight)" size={28} /> Phê Duyệt RFQ Ngoại Lệ (Bước 8b)
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Quy tắc nghiệp vụ: Các báo giá vượt ngân sách đã duyệt HOẶC vượt hạn mức tự động 50.000.000đ sẽ được chuyển lên Business Admin thẩm định.
          </p>
        </div>
        <button className="btn outline" onClick={loadPendingRFQs} style={{ padding: '8px 16px' }}>
          <RefreshCw size={16} /> Làm mới
        </button>
      </div>

      <div className="placard">
        {pendingRFQs.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {pendingRFQs.map(rfq => {
              const quote = rfq.selectedQuotationId;
              const isOverBudget = quote?.totalAmount > rfq.referenceBudget;
              const isOverThreshold = quote?.totalAmount > rfq.autoApprovalThreshold;

              return (
                <div key={rfq.id} className="cue-card" style={{ padding: 20, border: '1px solid rgba(250, 204, 21, 0.4)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--text-headline)' }}>{rfq.title}</span>
                        <span className="badge warning">⏳ CHỜ ADMIN DUYỆT NGOẠI LỆ</span>
                      </div>
                      <div style={{ fontSize: '0.86rem', color: 'var(--spotlight)', marginTop: 4, fontWeight: 600 }}>
                        🎪 Sự kiện: {rfq.eventId?.title} • Coordinator phụ trách: <strong>{rfq.createdBy?.fullname || 'Coordinator'}</strong>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Giá đề xuất của NCC</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#EF4444' }} className="mono-amount">
                        {formatMoney(quote?.totalAmount)}
                      </div>
                    </div>
                  </div>

                  {/* Exception Trigger Explanations */}
                  <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                    {isOverBudget && (
                      <span className="tag tag-danger" style={{ fontSize: '0.8rem' }}>
                        ⚠️ Vượt ngân sách tham khảo ({formatMoney(rfq.referenceBudget)})
                      </span>
                    )}
                    {isOverThreshold && (
                      <span className="tag tag-warning" style={{ fontSize: '0.8rem' }}>
                        ⚠️ Vượt hạn mức tự duyệt 50.000.000đ
                      </span>
                    )}
                    <span className="tag tag-info" style={{ fontSize: '0.8rem' }}>
                      Đơn vị đề xuất: {rfq.selectedSupplierId?.fullname || 'Nhà Cung Cấp'}
                    </span>
                  </div>

                  {/* Coordinator Justification */}
                  <div style={{ marginTop: 14, padding: 12, borderRadius: 8, background: 'var(--ground)', borderLeft: '4px solid var(--spotlight)' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Lý do bảo vệ đề xuất từ Event Coordinator:
                    </div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-headline)', marginTop: 4, fontStyle: 'italic' }}>
                      "{rfq.coordinatorJustification || 'Nhà cung cấp có trang thiết bị đồng bộ và độ uy tín cao nhất.'}"
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                    <button className="btn outline" onClick={() => handleOpenComparison(rfq)}>
                      <Eye size={16} /> Xem Bảng So Sánh Chi Tiết (Matrix)
                    </button>

                    <div style={{ display: 'flex', gap: 10 }}>
                      <button 
                        className="btn outline" 
                        style={{ color: '#EF4444', borderColor: '#EF4444' }}
                        onClick={() => {
                          setRejectingRfqId(rfq.id);
                          setShowRejectModal(true);
                        }}
                      >
                        <XCircle size={16} /> Từ Chối Ngoại Lệ
                      </button>

                      <button 
                        className="btn" 
                        style={{ background: 'var(--limelight)', color: '#000' }}
                        onClick={() => handleApprove(rfq.id)}
                      >
                        <CheckCircle size={16} /> Phê Duyệt & Khởi Tạo HĐ
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 50, color: 'var(--text-secondary)' }}>
            <CheckCircle size={40} color="var(--limelight)" style={{ margin: '0 auto 12px', display: 'block' }} />
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-headline)' }}>
              Không có RFQ nào chờ duyệt ngoại lệ!
            </div>
            <div style={{ fontSize: '0.85rem', marginTop: 4 }}>
              Tất cả các báo giá nằm trong ngân sách và dưới 50 triệu đã được hệ thống tự động chốt (auto-approved).
            </div>
          </div>
        )}
      </div>

      {/* ═══ MODAL BẢNG SO SÁNH MA TRẬN ═══ */}
      {selectedRfqForModal && comparisonData && (
        <div className="modal-overlay" onClick={() => setSelectedRfqForModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 900, maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.25rem', color: 'var(--spotlight)' }}>
              📊 Thẩm Định Bảng So Sánh Báo Giá RFQ
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Hạng mục: <strong>{selectedRfqForModal.title}</strong> • Ngân sách: {formatMoney(selectedRfqForModal.referenceBudget)}
            </p>

            <div style={{ overflowX: 'auto', marginBottom: 20 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: 'var(--ground)', borderBottom: '2px solid var(--border-default)' }}>
                    <th style={{ padding: 12 }}>Tiêu Chí</th>
                    {(comparisonData.rows || []).map((row, i) => (
                      <th key={i} style={{ padding: 12, borderLeft: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontWeight: 800 }}>{row.companyName || row.supplierName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#FACC15' }}>⭐ {row.avgRating?.toFixed(1) || '5.0'} (Uy tín: {row.reliabilityScore}%)</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 12, fontWeight: 700 }}>Tổng Báo Giá</td>
                    {(comparisonData.rows || []).map((row, i) => (
                      <td key={i} style={{ padding: 12, borderLeft: '1px solid var(--border-subtle)' }}>
                        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: row.isLowestPrice ? '#10B981' : row.isHighestPrice ? '#EF4444' : 'var(--text-headline)' }} className="mono-amount">
                          {formatMoney(row.totalAmount)}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {row.isLowestPrice && '🟢 Rẻ nhất'}
                          {row.isHighestPrice && '🔴 Đắt nhất'}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 12, fontWeight: 600 }}>Cọc & Điều Khoản</td>
                    {(comparisonData.rows || []).map((row, i) => (
                      <td key={i} style={{ padding: 12, borderLeft: '1px solid var(--border-subtle)', fontSize: '0.85rem' }}>
                        Cọc {row.depositPercent}% • {row.paymentTerms || '—'}
                      </td>
                    ))}
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 12, fontWeight: 600 }}>Thời Gian Thực Hiện</td>
                    {(comparisonData.rows || []).map((row, i) => (
                      <td key={i} style={{ padding: 12, borderLeft: '1px solid var(--border-subtle)', fontSize: '0.85rem' }}>
                        {row.deliveryDays} ngày chuẩn bị
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn outline" onClick={() => setSelectedRfqForModal(null)}>Đóng</button>
              <button 
                className="btn outline" 
                style={{ color: '#EF4444', borderColor: '#EF4444' }}
                onClick={() => {
                  setRejectingRfqId(selectedRfqForModal.id);
                  setShowRejectModal(true);
                }}
              >
                Từ Chối Đề Xuất
              </button>
              <button 
                className="btn" 
                style={{ background: 'var(--limelight)', color: '#000' }}
                onClick={() => handleApprove(selectedRfqForModal.id)}
              >
                Phê Duyệt Ngoại Lệ Ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL TỪ CHỐI KÈM LÝ DO ═══ */}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.2rem', color: '#EF4444' }}>
              ❌ Từ Chối Phê Duyệt RFQ Ngoại Lệ
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
              Vui lòng nhập lý do từ chối. Event Coordinator sẽ nhận được lý do này để đàm phán lại giá hoặc chọn nhà cung cấp khác trong bảng so sánh.
            </p>

            <textarea 
              className="form-control" 
              rows={3} 
              placeholder="VD: Mức giá vượt quá 20% ngân sách dự toán, yêu cầu Coordinator thương lượng giảm 15% hoặc chọn NCC thứ hai..."
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              style={{ marginBottom: 16 }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn outline" onClick={() => setShowRejectModal(false)}>Hủy</button>
              <button className="btn" style={{ background: '#EF4444' }} onClick={handleReject}>
                Xác Nhận Từ Chối
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
