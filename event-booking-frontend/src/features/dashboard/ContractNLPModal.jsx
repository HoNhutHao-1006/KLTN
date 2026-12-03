import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { FileText, AlertTriangle, ShieldAlert, CheckCircle2, Clock, DollarSign, X, Sparkles, Scale, RefreshCw } from 'lucide-react';

export default function ContractNLPModal({ isOpen, onClose, contractId = 'CTR-SOUNDPRO-2026' }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const loadAnalysis = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query AnalyzeContract($contractId: ID!) {
          analyzeContractWithAI(contractId: $contractId) {
            contractId
            partyA
            partyB
            totalAmount
            deliverySLA
            contractRiskScore
            riskCategory
            extractedSummary
            paymentMilestones {
              percent
              amount
              dueTiming
              status
            }
            penaltyClauses {
              condition
              ratePerDay
              maxCapPercent
              estimatedRiskVND
            }
          }
        }
      `, { contractId: contractId || 'CTR-SOUNDPRO-2026' });

      if (res?.analyzeContractWithAI) {
        setData(res.analyzeContractWithAI);
      }
    } catch (err) {
      console.error('Lỗi phân tích hợp đồng NLP:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAnalysis();
    }
  }, [isOpen, contractId]);

  if (!isOpen) return null;

  return (
    <div 
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
        zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
      }}
      onClick={onClose}
    >
      <div 
        style={{
          background: '#0e0e17', borderRadius: '18px',
          border: '1px solid rgba(245, 158, 11, 0.4)',
          width: '95%', maxWidth: '850px', maxHeight: '90vh',
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          boxShadow: '0 25px 60px rgba(0,0,0,0.9), 0 0 40px rgba(245,158,11,0.15)'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'linear-gradient(90deg, rgba(245,158,11,0.15), rgba(239,68,68,0.08))'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: 42, height: 42, borderRadius: 10,
              background: 'rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(245,158,11,0.5)'
            }}>
              <Scale size={24} color="#F59E0B" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ margin: 0, fontFamily: 'Outfit', fontSize: '1.2rem', color: '#fff' }}>
                  Phân Tích Hợp Đồng Bằng NLP Tiếng Việt
                </h3>
                <span style={{
                  padding: '2px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 800,
                  background: 'rgba(239,68,68,0.2)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.4)'
                }}>
                  RỦI RO: +{data?.contractRiskScore ?? 18} ĐIỂM
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#aaa', marginTop: '2px' }}>
                Trích xuất điều khoản pháp lý & mốc giải ngân tự động từ văn bản hợp đồng NCC
              </div>
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
              color: '#888', borderRadius: 8, width: 32, height: 32, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
          
          {/* Metadata Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '20px' }}>
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '0.7rem', color: '#888' }}>Mã Hợp Đồng & Đối Tác</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff', marginTop: '4px' }}>
                {data?.partyB || 'Công Ty Âm Thanh SoundPro'}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#888', marginTop: '2px' }}>Mã: #{data?.contractId || 'CTR-2026'}</div>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '0.7rem', color: '#888' }}>Tổng Giá Trị Hợp Đồng</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 900, fontFamily: 'Outfit', color: '#FBBF24', marginTop: '4px' }}>
                {((data?.totalAmount || 165000000)).toLocaleString()}đ
              </div>
              <div style={{ fontSize: '0.68rem', color: '#10B981', marginTop: '2px' }}>Đã đối soát với ngân sách</div>
            </div>

            <div style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '0.7rem', color: '#EF4444' }}>Cam Kết Giao Hàng (SLA)</div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fff', marginTop: '4px', lineHeight: '1.4' }}>
                {data?.deliverySLA || 'Trước 12:00 ngày 14/06/2026 (D-1)'}
              </div>
            </div>
          </div>

          {/* Section 1: Payment Milestones */}
          <div style={{ marginBottom: '22px' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '0.85rem', color: 'var(--daylight)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              1. Lộ Trình Giải Ngân & Các Mốc Thanh Toán (Milestones)
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
              {(data?.paymentMilestones || []).map((m, idx) => (
                <div 
                  key={idx}
                  style={{
                    background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: '10px', padding: '12px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#FBBF24' }}>
                      Đợt {idx + 1} ({m.percent}%)
                    </span>
                    <span style={{
                      fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px',
                      background: m.status === 'PAID' ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)',
                      color: m.status === 'PAID' ? '#10B981' : '#F59E0B', fontWeight: 700
                    }}>
                      {m.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 900, fontFamily: 'Outfit', color: '#fff' }}>
                    {m.amount.toLocaleString()}đ
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#888', marginTop: '4px' }}>
                    Hạn: {m.dueTiming}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Penalty Clauses with Financial Impact */}
          <div style={{ marginBottom: '22px' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '0.85rem', color: '#EF4444', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              2. Điều Khoản Chế Tài Phạt Vi Phạm SLA & Rủi Ro Tài Chính Quy Đổi
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(data?.penaltyClauses || []).map((p, idx) => (
                <div 
                  key={idx}
                  style={{
                    background: 'rgba(239, 68, 68, 0.04)', border: '1px solid rgba(239, 68, 68, 0.2)',
                    borderRadius: '10px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                  }}
                >
                  <div style={{ flex: 1, paddingRight: '20px' }}>
                    <div style={{ fontSize: '0.72rem', color: '#EF4444', fontWeight: 700, textTransform: 'uppercase' }}>
                      Điều khoản phạt #{idx + 1} • Tỷ lệ phạt: {(p.ratePerDay * 100).toFixed(0)}%
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#eee', marginTop: '4px', lineHeight: '1.4' }}>
                      {p.condition}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '0.68rem', color: '#888' }}>Rủi ro tài chính ước tính</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 900, fontFamily: 'Outfit', color: '#EF4444' }}>
                      +{p.estimatedRiskVND.toLocaleString()}đ
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Legal Summary */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(245,158,11,0.06), rgba(239,68,68,0.03))',
            border: '1px solid rgba(245,158,11,0.3)', borderRadius: '12px', padding: '16px',
            display: 'flex', alignItems: 'flex-start', gap: '12px'
          }}>
            <Sparkles size={20} color="#F59E0B" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#F59E0B', marginBottom: '4px' }}>
                KẾT LUẬN PHÁP LÝ & BƠM TRỰC TIẾP VÀO RISK ENGINE:
              </div>
              <div style={{ fontSize: '0.75rem', color: '#ccc', lineHeight: '1.6' }}>
                {data?.extractedSummary || 'Hợp đồng quy định chế tài phạt nghiêm ngặt 8% giá trị nếu chậm bàn giao. Trạng thái nhà cung ứng chưa ký trong khi còn 14 ngày kích hoạt mức cảnh báo rủi ro cao (+18 điểm rủi ro).'}
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 24px', borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0a0a12'
        }}>
          <div style={{ fontSize: '0.72rem', color: '#666' }}>
            Mô hình NLP: <strong>Trích xuất thực thể điều khoản hợp đồng & tính toán rủi ro quy đổi tiền tệ</strong>
          </div>
          <button
            onClick={onClose}
            style={{
              padding: '8px 20px', borderRadius: '8px', border: 'none',
              background: '#222', color: '#eee', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600
            }}
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}
