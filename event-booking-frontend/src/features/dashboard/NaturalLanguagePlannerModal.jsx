import React, { useState } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { Sparkles, Calendar, DollarSign, Users, CheckSquare, Clock, MapPin, X, ArrowRight, RefreshCw, Layers } from 'lucide-react';

export default function NaturalLanguagePlannerModal({ isOpen, onClose }) {
  const [prompt, setPrompt] = useState('Workshop 150 sinh viên ĐH KHTN tại TP.HCM ngân sách 30 triệu');
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState(null);

  const samplePrompts = [
    'Workshop 150 sinh viên ĐH KHTN tại TP.HCM ngân sách 30 triệu',
    'Hội thảo 350 chủ doanh nghiệp F&B tại The Adora Tân Bình ngân sách 180 triệu',
    'Tiệc cưới 500 khách tại White Palace TP.HCM ngân sách 250 triệu'
  ];

  const handleGenerate = async (customPrompt = prompt) => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GenerateEventFromNL($prompt: String!) {
          generateEventFromNaturalLanguage(prompt: $prompt) {
            title
            eventType
            estimatedBudgetVND
            expectedCapacity
            recommendedVenueType
            explanation
            budgetBreakdown {
              category
              percent
              amountVND
              note
            }
            checklist {
              phase
              task
              deadline
              assignedRole
            }
            vietnamLocalization {
              seasonAlert
              paymentMethods
              contingencyNotice
            }
          }
        }
      `, { prompt: customPrompt });

      if (res?.generateEventFromNaturalLanguage) {
        setPlan(res.generateEventFromNaturalLanguage);
      }
    } catch (err) {
      console.error('Lỗi lập kế hoạch bằng AI:', err);
    } finally {
      setLoading(false);
    }
  };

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
          border: '1px solid rgba(16, 185, 129, 0.4)',
          width: '95%', maxWidth: '900px', maxHeight: '90vh',
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          boxShadow: '0 25px 60px rgba(0,0,0,0.9), 0 0 40px rgba(16,185,129,0.15)'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'linear-gradient(90deg, rgba(16,185,129,0.15), rgba(2, 132, 199, 0.08))'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: 42, height: 42, borderRadius: 10,
              background: 'rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(16,185,129,0.5)'
            }}>
              <Sparkles size={24} color="#10B981" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ margin: 0, fontFamily: 'Outfit', fontSize: '1.2rem', color: '#fff' }}>
                  Lập Kế Hoạch Sự Kiện Tự Động (Vietnam Edition)
                </h3>
                <span style={{
                  padding: '2px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 800,
                  background: 'rgba(16,185,129,0.2)', color: '#10B981', border: '1px solid rgba(16,185,129,0.4)'
                }}>
                  NLP ENGINE
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#aaa', marginTop: '2px' }}>
                Nhập yêu cầu bằng tiếng Việt tự nhiên ➔ AI tự động bóc tách ngân sách VNĐ & checklist D-30 đến D-Day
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
          
          {/* Prompt input card */}
          <div style={{
            background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px', padding: '16px', marginBottom: '20px'
          }}>
            <div style={{ fontSize: '0.75rem', color: '#ccc', marginBottom: '8px', fontWeight: 600 }}>
              Nhập mô tả sự kiện bằng tiếng Việt:
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input 
                type="text"
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="Ví dụ: Workshop 150 sinh viên ĐH KHTN tại TP.HCM ngân sách 30 triệu..."
                style={{
                  flex: 1, padding: '10px 14px', background: '#1c1c28',
                  border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px',
                  color: '#fff', fontSize: '0.85rem'
                }}
                onKeyDown={e => { if (e.key === 'Enter') handleGenerate(); }}
              />
              <button
                onClick={() => handleGenerate()}
                disabled={loading}
                style={{
                  padding: '10px 20px', borderRadius: '8px',
                  background: 'linear-gradient(135deg, #10B981, #059669)',
                  border: 'none', color: '#000', fontWeight: 800, fontSize: '0.8rem',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                }}
              >
                {loading ? <RefreshCw size={16} className="spin" /> : <Sparkles size={16} />}
                Lập Kế Hoạch
              </button>
            </div>

            {/* Quick sample chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
              <span style={{ fontSize: '0.7rem', color: '#777', alignSelf: 'center' }}>Mẫu thử:</span>
              {samplePrompts.map((p, i) => (
                <button
                  key={i}
                  onClick={() => { setPrompt(p); handleGenerate(p); }}
                  style={{
                    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '6px', padding: '4px 10px', color: '#bbb', fontSize: '0.7rem',
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = '#10B981'; e.currentTarget.style.borderColor = 'rgba(16,185,129,0.3)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = '#bbb'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Generated Plan View */}
          {plan ? (
            <div>
              {/* Event Overview Hero Card */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(2, 132, 199, 0.04))',
                border: '1px solid rgba(16,185,129,0.3)', borderRadius: '14px', padding: '18px',
                marginBottom: '20px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span style={{
                      fontSize: '0.68rem', padding: '2px 8px', borderRadius: '4px',
                      background: 'rgba(16,185,129,0.2)', color: '#10B981', fontWeight: 800
                    }}>
                      {plan.eventType}
                    </span>
                    <h3 style={{ margin: '8px 0 4px 0', fontSize: '1.25rem', color: '#fff', fontFamily: 'Outfit' }}>
                      {plan.title}
                    </h3>
                    <div style={{ display: 'flex', gap: '16px', fontSize: '0.78rem', color: '#aaa', marginTop: '6px' }}>
                      <span>👥 Dự kiến: <strong style={{ color: '#fff' }}>{plan.expectedCapacity} người</strong></span>
                      <span>🏛️ Địa điểm: <strong style={{ color: '#fff' }}>{plan.recommendedVenueType}</strong></span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.72rem', color: '#888', textTransform: 'uppercase' }}>Tổng Ngân Sách Định Mức</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, fontFamily: 'Outfit', color: '#10B981', marginTop: '2px' }}>
                      {(plan.estimatedBudgetVND).toLocaleString()}đ
                    </div>
                  </div>
                </div>

                {/* Vietnam Edition Localization Highlights */}
                <div style={{
                  marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.06)',
                  display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '0.72rem'
                }}>
                  <div style={{ color: '#FBBF24' }}>
                    ⚡ <strong>Kênh thanh toán:</strong> {plan.vietnamLocalization?.paymentMethods?.join(' • ')}
                  </div>
                  <div style={{ color: 'var(--daylight)' }}>
                    🌧️ <strong>Lưu ý thời tiết / văn hóa:</strong> {plan.vietnamLocalization?.seasonAlert}
                  </div>
                  <div style={{ color: '#A78BFA' }}>
                    🛡️ <strong>Dự phòng:</strong> {plan.vietnamLocalization?.contingencyNotice}
                  </div>
                </div>
              </div>

              {/* Section 1: Budget Breakdown in VNĐ */}
              <div style={{ marginBottom: '22px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: 'var(--daylight)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  1. Phân Bổ Ngân Sách Định Mức Việt Nam (Budget Breakdown)
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {plan.budgetBreakdown.map((b, idx) => (
                    <div 
                      key={idx}
                      style={{
                        background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                        borderRadius: '10px', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                      }}
                    >
                      <div style={{ flex: 1, paddingRight: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fff' }}>{b.category}</span>
                          <span style={{
                            fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px',
                            background: 'rgba(2, 132, 199, 0.15)', color: 'var(--daylight)', fontWeight: 800
                          }}>
                            {b.percent}%
                          </span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#888', marginTop: '3px' }}>
                          {b.note}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: '1.05rem', fontWeight: 900, fontFamily: 'Outfit', color: '#10B981' }}>
                          {b.amountVND.toLocaleString()}đ
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 2: Chronological Timeline Checklist */}
              <div style={{ marginBottom: '14px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: '#A78BFA', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  2. Lộ Trình Vận Hành D-30 Đến D-Day (Timeline Checklist)
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
                  {plan.checklist.map((c, idx) => (
                    <div 
                      key={idx}
                      style={{
                        background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                        borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column'
                      }}
                    >
                      <div style={{
                        fontSize: '0.72rem', fontWeight: 800, color: '#A78BFA',
                        paddingBottom: '6px', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: '6px'
                      }}>
                        {c.phase}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#eee', flex: 1, lineHeight: '1.4' }}>
                        {c.task}
                      </div>
                      <div style={{ fontSize: '0.65rem', color: '#888', marginTop: '8px' }}>
                        Phụ trách: <strong style={{ color: '#10B981' }}>{c.assignedRole}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ) : (
            <div style={{
              padding: '50px 20px', textAlign: 'center', background: 'rgba(255,255,255,0.01)',
              borderRadius: '14px', border: '1px dashed rgba(255,255,255,0.1)'
            }}>
              <Sparkles size={36} color="#10B981" style={{ margin: '0 auto 12px auto', opacity: 0.7 }} />
              <div style={{ fontSize: '0.9rem', color: '#ccc', fontWeight: 600 }}>
                Nhấn "Lập Kế Hoạch" để AI tính toán ngân sách và lộ trình tự động
              </div>
              <div style={{ fontSize: '0.75rem', color: '#777', marginTop: '4px' }}>
                Hỗ trợ phân bổ teabreak với 15% đệm no-show và các cổng thanh toán Việt Nam
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 24px', borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0a0a12'
        }}>
          <div style={{ fontSize: '0.72rem', color: '#666' }}>
            Vietnam Edition: Tự động trích lập <strong>10% Quỹ dự phòng phát sinh</strong> và <strong>15% Đệm no-show Teabreak</strong>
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
