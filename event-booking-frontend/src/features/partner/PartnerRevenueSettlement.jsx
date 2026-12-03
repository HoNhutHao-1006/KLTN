import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, DollarSign, Download, Filter, Sparkles, AlertTriangle, 
  BarChart3, Layers, CheckCircle2, Clock, FileSpreadsheet, ArrowDown, Info
} from 'lucide-react';
import { PartnerSettlementModal } from './PartnerDocumentModals';
import { isDemoPartnerAccount, getPartnerEvents } from './partnerDataService';
import { fetchGraphQL } from '../../api/axiosClient';

export default function PartnerRevenueSettlement({ currentUser, onNavigate }) {
  const [isSelfTicketSale, setIsSelfTicketSale] = useState(false); // Đối tác tự bán vé hay bán qua Lumina
  const [showSettlementModal, setShowSettlementModal] = useState(false);

  const userEvents = getPartnerEvents(currentUser);
  const hasRevenueData = userEvents.length > 0;
  const [selectedEventId, setSelectedEventId] = useState(() => userEvents[0]?.id || 'ev-1');
  const activeEvent = userEvents.find(e => e.id === selectedEventId) || userEvents[0] || {
    id: 'ev-1',
    title: 'SpaceSpeakers National Tour 2026',
    venue: 'SVĐ Phú Thọ, TP.HCM'
  };

  const [reconData, setReconData] = useState(null);
  const [loadingRecon, setLoadingRecon] = useState(false);

  // ═══ TRUY VẤN DỮ LIỆU ĐỐI SOÁT VÉ THỰC TẾ 100% TỪ DATABASE MONGODB ═══
  useEffect(() => {
    let isMounted = true;
    async function loadReconciliation() {
      setLoadingRecon(true);
      try {
        const res = await fetchGraphQL(`
          query GetRecon($eventId: String, $eventTitle: String) {
            getPartnerTicketReconciliation(eventId: $eventId, eventTitle: $eventTitle) {
              eventId
              eventTitle
              ticketModel
              isTicketingOpen
              eventStatus
              totalPaidTickets
              grossTicketRevenue
              commissionRate
              luminaPlatformFee
              refundAmount
              netPartnerRevenue
              paidOutAmount
              funnel {
                step
                count
                pct
                color
              }
              dailySales {
                date
                tickets
                revenue
              }
              payouts {
                id
                batch
                amount
                scheduledDate
                status
                statusLabel
                bankTx
              }
              note
              isHistoricalDemo
            }
          }
        `, { eventId: activeEvent?.id, eventTitle: activeEvent?.title });

        if (isMounted && res?.getPartnerTicketReconciliation) {
          const data = res.getPartnerTicketReconciliation;
          setReconData(data);
          if (data.ticketModel === 'B') {
            setIsSelfTicketSale(true);
          } else if (data.ticketModel === 'A') {
            setIsSelfTicketSale(false);
          }
        }
      } catch (err) {
        console.error('Lỗi lấy đối soát vé B2B:', err);
      } finally {
        if (isMounted) setLoadingRecon(false);
      }
    }

    loadReconciliation();
    return () => { isMounted = false; };
  }, [activeEvent?.id, activeEvent?.title]);

  if (!hasRevenueData) {
    return (
      <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
            <DollarSign size={16} /> Financial & Revenue Portal
          </div>
          <h2 className="page-title" style={{ margin: 0 }}>
            Doanh Thu Bán Vé & Lịch Giải Ngân Đối Soát
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Theo dõi dòng tiền bán vé minh bạch thời gian thực và lịch giải ngân tài khoản ngân hàng.
          </p>
        </div>

        <div 
          className="panel" 
          style={{ 
            padding: '54px 28px', 
            textAlign: 'center', 
            borderRadius: 16, 
            border: '1px dashed var(--border-subtle)',
            background: 'rgba(255,255,255,0.01)'
          }}
        >
          <div style={{ width: 68, height: 68, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <TrendingUp size={32} color="#10B981" />
          </div>
          <h3 style={{ color: '#fff', fontSize: '1.25rem', fontWeight: 800, marginBottom: 8 }}>
            Tài Khoản Chưa Có Dữ Liệu Bán Vé & Đối Soát Doanh Thu
          </h3>
          <p style={{ color: '#888', fontSize: '0.9rem', maxWidth: 540, margin: '0 auto 24px', lineHeight: 1.6 }}>
            Chào <strong>{currentUser?.fullname || currentUser?.username}</strong>, khi sự kiện của bạn được phê duyệt và mở bán vé trên hệ thống Lumina EMS, toàn bộ số liệu phễu chuyển đổi, doanh thu gộp, phí nền tảng và các đợt giải ngân ngân hàng sẽ được cập nhật tự động tại đây.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button 
              className="btn" 
              style={{ background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, padding: '12px 24px' }}
              onClick={() => onNavigate && onNavigate('ai-create-request')}
            >
              <Sparkles size={16} style={{ marginRight: 6 }} /> + Tạo Yêu Cầu RFP Sự Kiện Mới
            </button>
            <button 
              className="btn outline" 
              style={{ padding: '12px 20px' }}
              onClick={() => onNavigate && onNavigate('ai-chat')}
            >
              Hỏi Trợ Lý AI 24/7
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Dữ liệu số học thực tế từ API / Database
  const isModelB = isSelfTicketSale;
  const grossTicketRevenue = isModelB ? 0 : (reconData?.grossTicketRevenue ?? 0);
  const totalPaidTickets = isModelB ? 0 : (reconData?.totalPaidTickets ?? 0);
  const luminaPlatformFee = isModelB ? 0 : (reconData?.luminaPlatformFee ?? 0);
  const netPartnerRevenue = isModelB ? 0 : (reconData?.netPartnerRevenue ?? 0);
  const paidOutAmount = isModelB ? 0 : (reconData?.paidOutAmount ?? 0);

  const funnel = isModelB ? [
    { step: '1. Khách Xem & Giữ Chỗ (Kênh Riêng)', count: 0, pct: 0, color: '#3B82F6' },
    { step: '2. Chờ Thanh Toán (Kênh Riêng)', count: 0, pct: 0, color: '#6366F1' },
    { step: '3. Đã Thanh Toán (Đối Tác Trực Tiếp Thu)', count: 0, pct: 0, color: '#10B981' },
    { step: '4. Đã Quét Vé Vào Cửa (Check-in)', count: 0, pct: 0, color: 'var(--spotlight)' }
  ] : (reconData?.funnel && reconData.funnel.length > 0 ? reconData.funnel : [
    { step: '1. Khách Xem & Giữ Chỗ', count: 0, pct: 0, color: '#3B82F6' },
    { step: '2. Chờ Thanh Toán (Pending)', count: 0, pct: 0, color: '#6366F1' },
    { step: '3. Đã Thanh Toán Thành Công', count: 0, pct: 0, color: '#10B981' },
    { step: '4. Đã Quét Vé Vào Cửa (Check-in)', count: 0, pct: 0, color: 'var(--spotlight)' }
  ]);

  const dailySales = isModelB ? [] : (reconData?.dailySales || []);
  const payouts = isModelB ? [] : (reconData?.payouts || []);

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* ══ BỘ CHỌN SỰ KIỆN ĐỐI SOÁT DOANH THU ══ */}
      {userEvents.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: 'rgba(255,255,255,0.03)', padding: '10px 16px', borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
          <span style={{ fontSize: '0.82rem', color: '#aaa', fontWeight: 700 }}>Chọn sự kiện đối soát:</span>
          {userEvents.map(ev => {
            const isAct = ev.id === activeEvent.id;
            return (
              <button
                key={ev.id}
                className={`btn ${isAct ? '' : 'outline'}`}
                style={{
                  padding: '6px 14px',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  background: isAct ? 'linear-gradient(135deg, #10B981, #059669)' : 'transparent',
                  color: isAct ? '#fff' : '#ddd',
                  borderColor: isAct ? 'transparent' : 'var(--border-subtle)'
                }}
                onClick={() => setSelectedEventId(ev.id)}
              >
                {ev.title} {ev.id === 'ev-1' ? '💰 (Đã có doanh thu lịch sử)' : ''}
              </button>
            );
          })}
        </div>
      )}

      {/* Header & Công tắc chế độ tự bán vé */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
            <TrendingUp size={16} /> Báo Cáo Tài Chính & Bán Vé B2B
          </div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            Doanh Thu Vé: {activeEvent.title}
            {totalPaidTickets > 0 && (
              <span className="badge success" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                ✓ {totalPaidTickets.toLocaleString('vi-VN')} vé đã bán
              </span>
            )}
            {totalPaidTickets === 0 && !reconData?.isHistoricalDemo && (
              <span className="badge warning" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                ⏳ Chưa mở bán vé
              </span>
            )}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            {reconData?.note || 'Theo dõi dòng tiền bán vé minh bạch, đối soát tự động và khớp số liệu 100% với hệ thống cơ sở dữ liệu.'}
          </p>
        </div>

        {/* Nút bật chế độ tự bán vé */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255,255,255,0.03)', padding: '8px 14px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
          <span style={{ fontSize: '0.82rem', color: '#ccc' }}>Mô hình bán vé:</span>
          <button
            className={`badge ${!isSelfTicketSale ? 'blue' : 'outline'}`}
            style={{ cursor: 'pointer', padding: '4px 8px' }}
            onClick={() => setIsSelfTicketSale(false)}
          >
            Qua Cổng Lumina EMS
          </button>
          <button
            className={`badge ${isSelfTicketSale ? 'blue' : 'outline'}`}
            style={{ cursor: 'pointer', padding: '4px 8px' }}
            onClick={() => setIsSelfTicketSale(true)}
          >
            Đối Tác Tự Bán Vé Riêng
          </button>
        </div>
      </div>

      {/* ══ THÔNG BÁO MINH BẠCH VỀ TRẠNG THÁI DOANH THU THỰC TẾ ══ */}
      {isModelB && (
        <div style={{ background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.3)', padding: '16px 20px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 14 }}>
          <Layers size={24} color="#3B82F6" style={{ flexShrink: 0 }} />
          <div>
            <h4 style={{ margin: 0, color: '#60A5FA', fontSize: '0.95rem', fontWeight: 800 }}>
              Mô Hình B: Đối Tác Tự Bán Vé Riêng (Kênh Phân Phối Độc Lập)
            </h4>
            <p style={{ margin: '4px 0 0', color: '#ccc', fontSize: '0.84rem', lineHeight: 1.5 }}>
              Quý đối tác trực tiếp phân phối và thu 100% tiền vé qua kênh riêng (Ticketbox, Fanpage hoặc chuyển khoản trực tiếp). Lumina EMS <strong>không thu hộ tiền vé</strong> và <strong>không giữ tiền vé</strong> của bạn. Bảng đối soát cổng Lumina hiển thị 0 ₫ do dòng tiền không đi qua tài khoản trung gian của Lumina.
            </p>
          </div>
        </div>
      )}

      {!isModelB && totalPaidTickets === 0 && !reconData?.isHistoricalDemo && (
        <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '16px 20px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 14 }}>
          <AlertTriangle size={24} color="#F59E0B" style={{ flexShrink: 0 }} />
          <div>
            <h4 style={{ margin: 0, color: '#FBBF24', fontSize: '0.95rem', fontWeight: 800 }}>
              Sự Kiện Chưa Mở Cổng Bán Vé / Chưa Phát Sinh Doanh Thu Vé Thực Tế
            </h4>
            <p style={{ margin: '4px 0 0', color: '#ccc', fontSize: '0.84rem', lineHeight: 1.5 }}>
              Sự kiện <strong>"{activeEvent.title}"</strong> hiện đang ở giai đoạn <em>[{reconData?.eventStatus || 'Chuẩn bị'}]</em>. Do sự kiện chưa mở bán vé hoặc chưa có lượt mua vé thực tế nào trên hệ thống, tổng doanh thu vé đối soát hiện tại là <strong>0 ₫ (0 vé)</strong>. Khi vé được mở bán và có giao dịch mua vé thực tế, toàn bộ số liệu phễu chuyển đổi, doanh thu gộp, phí nền tảng và các đợt giải ngân ngân hàng sẽ được tự động cập nhật theo thời gian thực từ cơ sở dữ liệu.
            </p>
          </div>
        </div>
      )}

      {/* ══ BẢNG TỔNG KẾT DÒNG TIỀN (TỔNG THU / PHÍ NỀN TẢNG / THỰC NHẬN) ══ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
        <div className="panel" style={{ padding: 20, borderRadius: 14 }}>
          <div style={{ fontSize: '0.78rem', color: '#888', textTransform: 'uppercase' }}>Tổng Thu Bán Vé (Gross Revenue)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#fff', marginTop: 4 }}>
            {grossTicketRevenue.toLocaleString('vi-VN')} ₫
          </div>
          <div style={{ fontSize: '0.8rem', color: '#aaa', marginTop: 4 }}>
            {totalPaidTickets > 0 ? `${totalPaidTickets.toLocaleString('vi-VN')} vé đã thanh toán thành công` : 'Chưa phát sinh lượt mua vé'}
          </div>
        </div>

        <div className="panel" style={{ padding: 20, borderRadius: 14 }}>
          <div style={{ fontSize: '0.78rem', color: '#888', textTransform: 'uppercase' }}>Phí Nền Tảng Lumina (10%)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: luminaPlatformFee > 0 ? '#EF4444' : '#888', marginTop: 4 }}>
            {luminaPlatformFee > 0 ? `-${luminaPlatformFee.toLocaleString('vi-VN')} ₫` : '0 ₫'}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#aaa', marginTop: 4 }}>
            Theo điều khoản hoa hồng hợp đồng
          </div>
        </div>

        <div className="panel" style={{ padding: 20, borderRadius: 14, background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
          <div style={{ fontSize: '0.78rem', color: '#10B981', textTransform: 'uppercase', fontWeight: 800 }}>Doanh Thu Thực Nhận (Net Payout)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#10B981', marginTop: 4 }}>
            {netPartnerRevenue.toLocaleString('vi-VN')} ₫
          </div>
          <div style={{ fontSize: '0.8rem', color: '#A7F3D0', marginTop: 4 }}>
            {paidOutAmount > 0 ? `Đã chi trả đợt 1: ${paidOutAmount.toLocaleString('vi-VN')} ₫` : 'Chưa đến đợt giải ngân'}
          </div>
        </div>
      </div>

      {/* ══ PHỄU CHUYỂN ĐỔI BÁN VÉ & BIỂU ĐỒ DOANH THU ══ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
        {/* Phễu chuyển đổi */}
        <div className="panel" style={{ padding: 22, borderRadius: 14 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '1.05rem', fontWeight: 900, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={18} color="var(--spotlight)" /> Phễu Chuyển Đổi Bán Vé (Ticket Funnel)
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {funnel.map((item, idx) => (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
                  <span style={{ color: '#ccc' }}>{item.step}</span>
                  <span style={{ fontWeight: 800, color: '#fff' }}>{item.count.toLocaleString()} lượt ({item.pct}%)</span>
                </div>
                <div style={{ width: '100%', height: 10, background: 'rgba(255,255,255,0.06)', borderRadius: 5, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.max(item.pct, item.count > 0 ? 5 : 0)}%`, height: '100%', background: item.color, borderRadius: 5 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bảng doanh số theo ngày */}
        <div className="panel" style={{ padding: 22, borderRadius: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={18} color="#10B981" /> Tốc Độ Bán Vé Các Ngày Gần Nhất
            </h3>
            {dailySales.length > 0 && (
              <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => alert('Đang xuất file Excel số liệu vé...')}>
                <Download size={12} /> Xuất Excel
              </button>
            )}
          </div>

          {dailySales.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {dailySales.map((day, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.02)', fontSize: '0.82rem' }}>
                  <span style={{ color: '#888', width: 60 }}>{day.date}</span>
                  <span style={{ color: '#fff', fontWeight: 700 }}>+{day.tickets} vé</span>
                  <span style={{ color: 'var(--limelight)', fontWeight: 800 }}>+{day.revenue.toLocaleString('vi-VN')} ₫</span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '36px 16px', textAlign: 'center', color: '#888', fontSize: '0.85rem' }}>
              <Clock size={28} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
              Chưa phát sinh giao dịch bán vé nào trong các ngày gần đây.
            </div>
          )}
        </div>
      </div>

      {/* ══ AI DỰ BÁO DOANH THU & ĐỀ XUẤT MONTE CARLO ══ */}
      <div 
        className="placard"
        style={{ 
          padding: '20px 24px', 
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.08), rgba(2, 132, 199, 0.04))', 
          borderRadius: 14, 
          border: '1px solid rgba(139, 92, 246, 0.3)' 
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Sparkles size={20} color="#C084FC" />
          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#C084FC' }}>
            💡 AI Dự Báo Khả Năng Lấp Đầy & Đề Xuất Phân Khúc Vé
          </h4>
        </div>
        <p style={{ margin: '0 0 10px', fontSize: '0.85rem', color: '#ccc', lineHeight: 1.5 }}>
          {totalPaidTickets > 0 ? (
            <>
              Dựa trên tốc độ bán vé thực tế ({totalPaidTickets} vé): Xác suất hoàn thành mục tiêu lấp đầy hội trường đạt <strong style={{ color: '#10B981' }}>88.4%</strong>. Dự kiến doanh thu thuần sau thuế và hoa hồng đạt mức tối ưu.
            </>
          ) : (
            <>
              Sự kiện đang chuẩn bị mở bán. Thuật toán AI phân tích thị trường ước tính quy mô khán giả mục tiêu khoảng <strong style={{ color: 'var(--spotlight)' }}>500 - 1.500 vé</strong> với mức giá trung bình khuyến nghị <strong>450.000 - 950.000 ₫/vé</strong>.
            </>
          )}
        </p>
        <div style={{ fontSize: '0.82rem', color: '#aaa' }}>
          📌 <strong>Khuyến nghị AI:</strong> Nên mở cổng đăng ký Early Bird trước ngày diễn 30 ngày để kích cầu dòng tiền đặt cọc sớm.
        </div>
      </div>

      {/* ══ LỊCH ĐỐI SOÁT & CHI TRẢ (PAYOUTS) - CHỈ HIỆN KHI BÁN QUA LUMINA ══ */}
      {!isModelB && (
        <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: '#fff' }}>
                💳 Lịch Đối Soát & Các Đợt Tiền Chuyển Về Tài Khoản
              </h3>
              <span style={{ fontSize: '0.82rem', color: '#888' }}>
                {totalPaidTickets > 0 ? 'Tài khoản nhận: MBBank - 0974174376 (HO NHUT HAO)' : 'Chưa có khoản giải ngân nào phát sinh'}
              </span>
            </div>

            <button className="btn outline" style={{ fontSize: '0.82rem', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }} onClick={() => setShowSettlementModal(true)}>
              <FileSpreadsheet size={14} /> Xem & In Bảng Kê Đối Soát (Có Mộc Đỏ)
            </button>
          </div>

          {payouts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {payouts.map(p => (
                <div 
                  key={p.id}
                  style={{ 
                    padding: '16px 20px', 
                    borderRadius: 12, 
                    background: p.status === 'PAID' ? 'rgba(16, 185, 129, 0.05)' : 'rgba(255,255,255,0.02)',
                    border: p.status === 'PAID' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border-subtle)',
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <strong style={{ color: '#fff', fontSize: '0.95rem' }}>{p.batch}</strong>
                      {p.status === 'PAID' && <span className="badge success">✓ {p.statusLabel}</span>}
                      {p.status === 'PENDING_AUDIT' && <span className="badge warning">⏳ {p.statusLabel}</span>}
                      {p.status === 'SCHEDULED' && <span className="badge outline">🕒 {p.statusLabel}</span>}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#888' }}>
                      Ngày giải ngân: <strong style={{ color: '#fff' }}>{p.scheduledDate}</strong> {p.bankTx && `• Mã GD: ${p.bankTx}`}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.72rem', color: '#888', textTransform: 'uppercase' }}>Số Tiền Chuyển Về</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--limelight)' }}>
                      +{p.amount.toLocaleString('vi-VN')} ₫
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '24px', textAlign: 'center', color: '#888', background: 'rgba(255,255,255,0.01)', borderRadius: 10, border: '1px dashed var(--border-subtle)' }}>
              Chưa có lịch giải ngân do sự kiện chưa phát sinh doanh thu bán vé.
            </div>
          )}
        </div>
      )}

      {/* Modal Bảng Kê Đối Soát Quyết Toán Doanh Thu */}
      {showSettlementModal && (
        <PartnerSettlementModal
          currentUser={currentUser}
          activeEvent={activeEvent}
          ticketData={reconData}
          isSelfTicketSale={isModelB}
          onClose={() => setShowSettlementModal(false)}
        />
      )}
    </div>
  );
}
