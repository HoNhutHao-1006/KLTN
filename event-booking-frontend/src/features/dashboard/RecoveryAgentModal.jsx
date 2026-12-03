import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { ShieldAlert, Zap, CheckCircle2, Clock, Check, ArrowRight, Sparkles, RefreshCw, X, FileText, Users, DollarSign, Layers } from 'lucide-react';

export default function RecoveryAgentModal({ isOpen, onClose, eventId = 'demo-kosmik-2026', eventTitle = 'Siêu Nhạc Hội KOSMIK 2026' }) {
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState(null);
  const [executingStepId, setExecutingStepId] = useState(null);
  const [executingAll, setExecutingAll] = useState(false);
  const [executionMessage, setExecutionMessage] = useState('');

  const loadPlan = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetRecoveryPlan($eventId: ID!) {
          getAutonomousRecoveryPlan(eventId: $eventId) {
            planId
            eventId
            triggeredByRiskScore
            summary
            status
            createdAt
            steps {
              stepId
              order
              module
              actionType
              title
              description
              targetEntityId
              payload
              status
              executedAt
            }
          }
        }
      `, { eventId: eventId || 'demo-kosmik-2026' });

      if (res?.getAutonomousRecoveryPlan) {
        setPlan(res.getAutonomousRecoveryPlan);
      }
    } catch (err) {
      console.error('Lỗi tải kế hoạch khôi phục AI:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadPlan();
    }
  }, [isOpen, eventId]);

  const handleExecuteStep = async (stepId) => {
    if (!plan?.planId) return;
    setExecutingStepId(stepId);
    try {
      const res = await fetchGraphQL(`
        mutation ExecuteStep($planId: String!, $stepId: String!) {
          executeRecoveryPlanStep(planId: $planId, stepId: $stepId) {
            planId
            status
            steps {
              stepId
              order
              module
              actionType
              title
              description
              status
              executedAt
            }
          }
        }
      `, { planId: plan.planId, stepId });

      if (res?.executeRecoveryPlanStep) {
        setPlan(res.executeRecoveryPlanStep);
        setExecutionMessage(`✅ Đã phê duyệt và thực thi bước thành công! Bản nháp P2P đã tự động tạo vào CSDL.`);
        setTimeout(() => setExecutionMessage(''), 4000);
      }
    } catch (err) {
      alert('Lỗi thực thi bước: ' + err.message);
    } finally {
      setExecutingStepId(null);
    }
  };

  const handleExecuteAll = async () => {
    if (!plan?.planId) return;
    setExecutingAll(true);
    try {
      const res = await fetchGraphQL(`
        mutation ExecuteAll($planId: String!) {
          executeAllRecoverySteps(planId: $planId) {
            planId
            status
            steps {
              stepId
              order
              module
              actionType
              title
              description
              status
              executedAt
            }
          }
        }
      `, { planId: plan.planId });

      if (res?.executeAllRecoverySteps) {
        setPlan(res.executeAllRecoverySteps);
        setExecutionMessage(`🎉 Toàn bộ 4 bước khôi phục liên module đã được AI tự động thực thi và đồng bộ sang hệ thống!`);
        setTimeout(() => setExecutionMessage(''), 5000);
      }
    } catch (err) {
      alert('Lỗi thực thi hàng loạt: ' + err.message);
    } finally {
      setExecutingAll(false);
    }
  };

  if (!isOpen) return null;

  const steps = plan?.steps || [];
  const completedCount = steps.filter(s => s.status === 'EXECUTED').length;
  const isAllCompleted = completedCount === steps.length && steps.length > 0;

  const getModuleIcon = (module) => {
    if (module.includes('Nhà Cung Cấp') || module.includes('Dịch vụ')) return <Layers size={16} color="var(--daylight)" />;
    if (module.includes('Mua Sắm') || module.includes('Ngân Sách')) return <FileText size={16} color="#FBBF24" />;
    if (module.includes('Nhân Sự')) return <Users size={16} color="#A78BFA" />;
    return <DollarSign size={16} color="#10B981" />;
  };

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
          border: '1px solid rgba(239, 68, 68, 0.4)',
          width: '95%', maxWidth: '900px', maxHeight: '90vh',
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          boxShadow: '0 25px 60px rgba(0,0,0,0.9), 0 0 40px rgba(239,68,68,0.15)'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'linear-gradient(90deg, rgba(239,68,68,0.15), rgba(245,158,11,0.08))'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: 42, height: 42, borderRadius: 10,
              background: 'rgba(239,68,68,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid rgba(239,68,68,0.5)'
            }}>
              <ShieldAlert size={24} color="#EF4444" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ margin: 0, fontFamily: 'Outfit', fontSize: '1.2rem', color: '#fff' }}>
                  Trợ Lý Khôi Phục Sự Cố Kiểu Agent
                </h3>
                <span style={{
                  padding: '2px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 800,
                  background: isAllCompleted ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)',
                  color: isAllCompleted ? '#10B981' : '#EF4444',
                  border: `1px solid ${isAllCompleted ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`
                }}>
                  {isAllCompleted ? 'ĐÃ HOÀN TẤT CỨU NGUY' : 'CROSS-MODULE AUTONOMOUS'}
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#aaa', marginTop: '2px' }}>
                Chuỗi hành động 4 bước liên module cứu nguy sự cố: <strong style={{ color: '#fff' }}>{eventTitle}</strong>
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

        {/* Banner Alert & Notification */}
        {executionMessage && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.2)', borderBottom: '1px solid rgba(16, 185, 129, 0.4)',
            padding: '10px 24px', color: '#10B981', fontSize: '0.8rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: '8px'
          }}>
            <Sparkles size={16} /> {executionMessage}
          </div>
        )}

        {/* Body */}
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
          
          {/* Summary Card */}
          <div style={{
            background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px', padding: '16px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>
                Kế Hoạch Khôi Phục #{(plan?.planId || 'PLAN-AUTO').slice(-10)}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#ddd', marginTop: '4px', maxWidth: '580px' }}>
                {plan?.summary || 'Tự động kích hoạt chuỗi hành động 4 bước xuyên module nhằm triệt tiêu rủi ro nhà cung cấp và thâm hụt tài chính.'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.7rem', color: '#888' }}>Tiến độ thực thi</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 900, fontFamily: 'Outfit', color: isAllCompleted ? '#10B981' : '#F59E0B' }}>
                {completedCount} / {steps.length} Bước
              </div>
            </div>
          </div>

          {/* 4 Sequential Steps */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {steps.map((step, idx) => {
              const isExecuted = step.status === 'EXECUTED';
              const isCurrentExecuting = executingStepId === step.stepId;

              return (
                <div 
                  key={step.stepId}
                  style={{
                    background: isExecuted ? 'rgba(16, 185, 129, 0.04)' : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${isExecuted ? 'rgba(16, 185, 129, 0.3)' : 'rgba(255,255,255,0.08)'}`,
                    borderRadius: '12px', padding: '16px', position: 'relative',
                    transition: 'all 0.3s'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                    
                    {/* Left: Step indicator and details */}
                    <div style={{ display: 'flex', gap: '14px', flex: 1 }}>
                      {/* Step Number Badge */}
                      <div style={{
                        width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                        background: isExecuted ? '#10B981' : '#1c1c28',
                        border: `2px solid ${isExecuted ? '#10B981' : '#444'}`,
                        color: isExecuted ? '#000' : '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 900, fontFamily: 'Outfit', fontSize: '0.9rem'
                      }}>
                        {isExecuted ? <Check size={18} strokeWidth={3} /> : idx + 1}
                      </div>

                      {/* Content */}
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span style={{
                            fontSize: '0.68rem', padding: '2px 8px', borderRadius: '4px',
                            background: 'rgba(255,255,255,0.05)', color: '#aaa',
                            display: 'flex', alignItems: 'center', gap: '4px'
                          }}>
                            {getModuleIcon(step.module)} {step.module}
                          </span>
                          <span style={{
                            fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px',
                            background: isExecuted ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)',
                            color: isExecuted ? '#10B981' : '#F59E0B', fontWeight: 700
                          }}>
                            {isExecuted ? 'ĐÃ THỰC THI' : 'BẢN NHÁP CHỜ DUYỆT'}
                          </span>
                          {step.executedAt && (
                            <span style={{ fontSize: '0.65rem', color: '#666' }}>
                              {new Date(step.executedAt).toLocaleTimeString('vi-VN')}
                            </span>
                          )}
                        </div>

                        <h4 style={{ margin: '0 0 6px 0', fontSize: '0.92rem', color: isExecuted ? '#10B981' : '#fff' }}>
                          {step.title}
                        </h4>
                        <p style={{ margin: 0, fontSize: '0.78rem', color: '#aaa', lineHeight: '1.5' }}>
                          {step.description}
                        </p>
                      </div>
                    </div>

                    {/* Right: Action Button */}
                    <div style={{ flexShrink: 0 }}>
                      {isExecuted ? (
                        <div style={{
                          display: 'flex', alignItems: 'center', gap: '4px',
                          color: '#10B981', fontSize: '0.75rem', fontWeight: 700, padding: '6px 12px'
                        }}>
                          <CheckCircle2 size={16} /> Đã áp dụng
                        </div>
                      ) : (
                        <button
                          onClick={() => handleExecuteStep(step.stepId)}
                          disabled={isCurrentExecuting || executingAll}
                          style={{
                            padding: '8px 16px', borderRadius: '8px',
                            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.2), rgba(2, 132, 199, 0.1))',
                            border: '1px solid rgba(2, 132, 199, 0.4)', color: 'var(--daylight)',
                            fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
                            display: 'flex', alignItems: 'center', gap: '6px',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(2, 132, 199, 0.3)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(2, 132, 199, 0.15)'; }}
                        >
                          {isCurrentExecuting ? (
                            <>
                              <RefreshCw size={14} className="spin" /> Đang áp dụng...
                            </>
                          ) : (
                            <>
                              Phê duyệt bước này <ArrowRight size={14} />
                            </>
                          )}
                        </button>
                      )}
                    </div>

                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px', borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0a0a12'
        }}>
          <div style={{ fontSize: '0.72rem', color: '#888' }}>
            💡 Mỗi bước được lập trình dưới dạng bản nháp và tự động tạo chứng từ P2P thật vào hệ thống khi phê duyệt.
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            {!isAllCompleted && (
              <button
                onClick={handleExecuteAll}
                disabled={executingAll}
                style={{
                  padding: '9px 20px', borderRadius: '8px',
                  background: 'linear-gradient(135deg, #10B981, #059669)',
                  border: 'none', color: '#000', fontWeight: 800, fontSize: '0.8rem',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                }}
              >
                {executingAll ? (
                  <>
                    <RefreshCw size={14} className="spin" /> Đang thực thi toàn bộ...
                  </>
                ) : (
                  <>
                    <Zap size={16} /> Tự động thực thi toàn bộ chuỗi (Batch)
                  </>
                )}
              </button>
            )}
            <button
              onClick={onClose}
              style={{
                padding: '9px 18px', borderRadius: '8px', border: 'none',
                background: '#222', color: '#eee', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600
              }}
            >
              Đóng
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
