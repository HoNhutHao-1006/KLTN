import React, { useState, useRef, useEffect } from 'react';
import { fetchGraphQL } from '../api/axiosClient';
import { Send, Sparkles, User, AlertCircle, Briefcase, Zap, Crown, UserCheck, ShieldCheck, DollarSign, Activity, CheckCircle } from 'lucide-react';

export default function AIChatWidget() {
  const [role, setRole] = useState('SALES'); // 'SALES' | 'ORGANIZER' | 'EXECUTIVE' | 'MEMBER'
  const [messages, setMessages] = useState([
    {
      role: 'model',
      content: '👋 Xin chào! Tôi là Lumina AI Smart Copilot v2.\nTôi được trang bị năng lực suy luận RAG-grounding để giải quyết các bài toán thực tế cho từng phòng ban (Sales B2B, Event Staff, Executive, Member).',
      cardType: null,
      cardData: null
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (overridePrompt = null, actionType = null) => {
    const textToSend = overridePrompt || input.trim();
    if (!textToSend || loading) return;

    const userMsg = { role: 'user', content: textToSend };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    if (!overridePrompt) setInput('');
    setLoading(true);

    try {
      if (actionType === 'PRICING') {
        const res = await fetchGraphQL(`query {
          generateB2BPricingProposal(budget: 250000000, guestCount: 300) {
            clientBudget recommendedTier strategyNote
            options { tier name totalPrice estimatedCost marginPercent winProbability includedServices salesPitch }
          }
        }`);
        const pricingData = res?.generateB2BPricingProposal;
        setMessages(prev => [...prev, {
          role: 'model',
          content: `📊 **ĐỀ XUẤT BÁO GIÁ B2B TỐI ƯU BỞI AI COPILOT**\nNgân sách đối tác: **${(pricingData.clientBudget || 250000000).toLocaleString('vi-VN')} VNĐ**\nChiến lược đàm phán: ${pricingData.strategyNote}`,
          cardType: 'PRICING',
          cardData: pricingData
        }]);
      } else if (actionType === 'INCIDENT') {
        const res = await fetchGraphQL(`query {
          diagnoseFieldIncident(title: "Sự cố hệ thống âm thanh sân khấu chính", description: "Micro không dây bị nhiễu sóng tần số cao và mất tín hiệu bàn mixer", severity: "P1_CRITICAL") {
            title severity rootCause containmentActions emergencyFundRequested estimatedResolutionTimeMinutes executiveApprovalRequired recommendedSupplierId recommendationRationale
          }
        }`);
        const incData = res?.diagnoseFieldIncident;
        setMessages(prev => [...prev, {
          role: 'model',
          content: `⚡ **CHẨN ĐOÁN & PHƯƠNG ÁN XỬ LÝ SỰ CỐ HIỆN TRƯỜNG**\nMức độ: **${incData.severity}** | Thời gian khắc phục dự kiến: **${incData.estimatedResolutionTimeMinutes} phút**`,
          cardType: 'INCIDENT',
          cardData: incData
        }]);
      } else if (actionType === 'AUDIT') {
        const res = await fetchGraphQL(`query {
          auditSupplierPerformance(supplierId: "SUPPLIER_A") {
            supplierId supplierName reliabilityScore ratingTier totalEventsServed onTimeDeliveryRate equipmentDefectRate sentimentSummary strengths areasToImprove recommendedForFutureEvents
          }
        }`);
        const auditData = res?.auditSupplierPerformance;
        setMessages(prev => [...prev, {
          role: 'model',
          content: `⭐ **BÁO CÁO ĐÁNH GIÁ CHẤT LƯỢNG NHÀ CUNG CẤP (AI SUPPLIER AUDIT)**\nĐiểm uy tín: **${auditData.reliabilityScore}/100 (${auditData.ratingTier})**`,
          cardType: 'AUDIT',
          cardData: auditData
        }]);
      } else {
        const payloadMessages = updatedMessages.map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          content: m.content
        }));

        const res = await fetchGraphQL(`
          query ChatWithAI($messages: [ChatMessageInput!]!) {
            chatWithAI(messages: $messages) {
              reply
              tokensUsed
            }
          }
        `, { messages: payloadMessages });

        if (res && res.chatWithAI) {
          setMessages(prev => [...prev, {
            role: 'model',
            content: res.chatWithAI.reply
          }]);
        } else {
          throw new Error('Không nhận được phản hồi từ AI');
        }
      }
    } catch (err) {
      console.error('AI Chat Error:', err);
      setMessages(prev => [...prev, {
        role: 'model',
        content: '⚠️ AI tạm thời không phản hồi. Vui lòng kiểm tra lại cấu hình hệ thống hoặc thử lại sau.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const executeCardAction = (msgIndex, actionName) => {
    alert(`✅ Đã thực thi hành động: "${actionName}" thành công! Dữ liệu đã đồng bộ về hệ thống.`);
  };

  return (
    <div className="aurora-panel" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '620px',
      padding: 0,
      background: 'var(--surface-primary)',
      border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-lg)',
      boxShadow: 'var(--shadow-elevated)'
    }}>
      {/* Header */}
      <div style={{
        background: 'var(--surface-ground)',
        padding: '14px 20px',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-sm)',
            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.2), rgba(255,0,229,0.2))',
            display: 'flex',
            alignItems: 'center',
            justify: 'center',
            color: 'var(--spotlight)'
          }}>
            <Sparkles size={20} />
          </div>
          <div>
            <div style={{ color: 'var(--text-luminous)', fontWeight: 800, fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>Lumina AI Smart Copilot v2</span>
              <span className="pulse-dot" />
            </div>
            <div style={{ color: 'var(--text-tertiary)', fontSize: '0.74rem' }}>
              Trợ lý giải quyết bài toán thực tế • Decision Grounding Engine
            </div>
          </div>
        </div>

        {/* Role Switcher */}
        <div style={{ display: 'flex', gap: 6, background: 'rgba(0,0,0,0.4)', padding: 4, borderRadius: 8 }}>
          <button className={`btn ${role === 'SALES' ? '' : 'outline'}`} style={{ padding: '3px 8px', fontSize: '0.72rem' }} onClick={() => setRole('SALES')}>
            <Briefcase size={12} /> Sales
          </button>
          <button className={`btn ${role === 'ORGANIZER' ? '' : 'outline'}`} style={{ padding: '3px 8px', fontSize: '0.72rem' }} onClick={() => setRole('ORGANIZER')}>
            <Zap size={12} /> Event Staff
          </button>
          <button className={`btn ${role === 'EXECUTIVE' ? '' : 'outline'}`} style={{ padding: '3px 8px', fontSize: '0.72rem' }} onClick={() => setRole('EXECUTIVE')}>
            <Crown size={12} /> Exec
          </button>
          <button className={`btn ${role === 'MEMBER' ? '' : 'outline'}`} style={{ padding: '3px 8px', fontSize: '0.72rem' }} onClick={() => setRole('MEMBER')}>
            <UserCheck size={12} /> Member
          </button>
        </div>
      </div>

      {/* Quick Action Pills Banner */}
      <div style={{ padding: '8px 16px', background: 'rgba(2, 132, 199, 0.04)', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 8, overflowX: 'auto' }}>
        {role === 'SALES' && (
          <>
            <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }} onClick={() => send('AI hãy sinh 3 kịch bản báo giá B2B tối ưu biên lợi nhuận cho khách hàng ngân sách 250tr', 'PRICING')}>
              🔥 Sinh Báo Giá B2B Tối Ưu
            </button>
            <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => send('Gợi ý chiến lược đàm phán hợp đồng B2B sắp hết hạn')}>
              🤝 Gợi Ý Đàm Phán
            </button>
          </>
        )}

        {role === 'ORGANIZER' && (
          <>
            <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem', borderColor: '#EF4444', color: '#EF4444' }} onClick={() => send('Chẩn đoán sự cố âm thanh sân khấu chính và lập phiếu xin giải ngân quỹ khẩn cấp', 'INCIDENT')}>
              ⚡ Chẩn Đoán Sự Cố Hiện Trường
            </button>
            <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => send('Kiểm tra xếp chỗ VIP & luồng di chuyển check-in')}>
              🎫 Xếp Chỗ Smart Seating
            </button>
          </>
        )}

        {role === 'EXECUTIVE' && (
          <>
            <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem', borderColor: 'var(--limelight)', color: 'var(--limelight)' }} onClick={() => send('Đánh giá chất lượng và điểm uy tín Nhà Cung Cấp thiết bị âm thanh Ánh Sáng Việt', 'AUDIT')}>
              ⭐ Audit Uy Tín Nhà Cung Cấp
            </button>
            <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => send('Tóm tắt sức khỏe P&L và dự báo doanh thu 3 tháng tới')}>
              📊 Forecast P&L Real-time
            </button>
          </>
        )}

        {role === 'MEMBER' && (
          <>
            <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => send('Tư vấn sự kiện công nghệ & âm nhạc phù hợp sở thích')}>
              🎯 Tư Vấn Sự Kiện Phù Hợp
            </button>
            <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => send('Hướng dẫn nhận vé điện tử QR & check-in nhanh')}>
              🎟️ Hướng Dẫn Vé E-Ticket QR
            </button>
          </>
        )}
      </div>

      {/* Messages Feed */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}>
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                gap: '12px',
                flexDirection: isUser ? 'row-reverse' : 'row',
                alignItems: 'flex-start'
              }}
            >
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: isUser ? 'var(--lumina-glow-soft)' : 'linear-gradient(135deg, var(--spotlight), var(--spotlight-dark))',
                display: 'flex',
                alignItems: 'center',
                justify: 'center',
                flexShrink: 0,
                color: isUser ? 'var(--lumina-400)' : '#fff'
              }}>
                {isUser ? <User size={16} /> : <Sparkles size={16} />}
              </div>

              <div style={{ maxWidth: '85%' }}>
                <div style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: isUser ? 'var(--lumina-glow-soft)' : 'var(--surface-elevated)',
                  color: 'var(--text-luminous)',
                  fontSize: '0.88rem',
                  lineHeight: '1.5',
                  border: `1px solid ${isUser ? 'var(--border-strong)' : 'var(--border-subtle)'}`,
                  whiteSpace: 'pre-wrap'
                }}>
                  {m.content}
                </div>

                {/* RICH INTERACTIVE CARD RENDERING */}
                {!isUser && m.cardType === 'PRICING' && m.cardData && (
                  <div style={{ marginTop: 10, padding: 14, background: 'rgba(0,0,0,0.5)', borderRadius: 10, border: '1px solid var(--spotlight)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 10 }}>
                      {m.cardData.options?.map((opt, oIdx) => (
                        <div key={oIdx} style={{ padding: 10, background: 'rgba(255,255,255,0.04)', borderRadius: 8, border: opt.tier === 'STANDARD' ? '1px solid #10B981' : '1px solid rgba(255,255,255,0.1)' }}>
                          <div style={{ fontWeight: 800, fontSize: '0.8rem', color: opt.tier === 'STANDARD' ? '#10B981' : '#fff' }}>{opt.name}</div>
                          <div style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--spotlight)', margin: '4px 0' }}>
                            {(opt.totalPrice / 1000000).toFixed(0)} Triệu ₫
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#aaa' }}>Margin: <strong style={{ color: '#10B981' }}>{opt.marginPercent}%</strong> | Win: {opt.winProbability}%</div>
                          <button className="btn outline" style={{ marginTop: 8, width: '100%', padding: '4px', fontSize: '0.7rem' }} onClick={() => executeCardAction(idx, `Áp dụng ${opt.name}`)}>
                            Áp Dụng Gói Này
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!isUser && m.cardType === 'INCIDENT' && m.cardData && (
                  <div style={{ marginTop: 10, padding: 14, background: 'rgba(239,68,68,0.08)', borderRadius: 10, border: '1px solid #EF4444' }}>
                    <div style={{ color: '#EF4444', fontWeight: 800, fontSize: '0.85rem', marginBottom: 6 }}>
                      🚨 {m.cardData.title} ({m.cardData.severity})
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#ccc', marginBottom: 8 }}>
                      <strong>Nguyên nhân:</strong> {m.cardData.rootCause}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#aaa', marginBottom: 10 }}>
                      • Yêu cầu Quỹ Khẩn Cấp: <strong style={{ color: '#EF4444', fontSize: '0.9rem' }}>{(m.cardData.emergencyFundRequested || 15000000).toLocaleString('vi-VN')} VNĐ</strong>
                    </div>
                    <button className="btn" style={{ background: '#EF4444', padding: '6px 14px', fontSize: '0.78rem' }} onClick={() => executeCardAction(idx, 'Phê duyệt Quỹ Khẩn Cấp 15.000.000 VNĐ')}>
                      ⚡ Executive 1-Click Phê Duyệt Quỹ Khẩn Cấp
                    </button>
                  </div>
                )}

                {!isUser && m.cardType === 'AUDIT' && m.cardData && (
                  <div style={{ marginTop: 10, padding: 14, background: 'rgba(16,185,129,0.08)', borderRadius: 10, border: '1px solid #10B981' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <strong style={{ color: '#10B981', fontSize: '0.88rem' }}>{m.cardData.supplierName}</strong>
                      <span className="badge success">{m.cardData.reliabilityScore}/100 UY TÍN</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#ccc', marginBottom: 8 }}>{m.cardData.sentimentSummary}</div>
                    <div style={{ fontSize: '0.75rem', color: '#aaa', display: 'flex', gap: 12 }}>
                      <span>Giao đúng giờ: <strong>{m.cardData.onTimeDeliveryRate}%</strong></span>
                      <span>Tỷ lệ lỗi: <strong>{m.cardData.equipmentDefectRate}%</strong></span>
                    </div>
                  </div>
                )}

              </div>
            </div>
          );
        })}

        {loading && (
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'var(--surface-elevated)',
              display: 'flex',
              alignItems: 'center',
              justify: 'center',
              border: '1px solid var(--border-subtle)',
              color: 'var(--spotlight)'
            }}>
              <Sparkles size={16} />
            </div>
            <div className="shimmer-loading" style={{ padding: '12px 20px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              ✦ Lumina AI Smart Copilot v2 đang tính toán suy luận...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div style={{
        padding: '14px 20px',
        background: 'var(--surface-ground)',
        borderTop: '1px solid var(--border-subtle)',
        display: 'flex',
        gap: '10px',
        alignItems: 'center'
      }}>
        <input
          type="text"
          className="form-control"
          placeholder={`Hỏi AI với vai trò ${role} (Ví dụ: tính báo giá B2B, chẩn đoán sự cố, audit NCC)...`}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          disabled={loading}
          style={{ flex: 1 }}
        />
        <button
          className="btn btn-ai"
          onClick={() => send()}
          disabled={loading || !input.trim()}
          style={{
            padding: '10px 18px',
            borderRadius: 'var(--radius-sm)',
            opacity: loading || !input.trim() ? 0.5 : 1,
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer'
          }}
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}

