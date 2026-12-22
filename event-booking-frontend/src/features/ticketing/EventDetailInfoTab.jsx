import React from 'react';
import { Clock, ShieldAlert, Cpu, Users, Award, Ticket, MapPin, CheckCircle2, XCircle, Info, PhoneCall, Mail, Building2, Car, Shirt, AlertTriangle, HelpCircle, ExternalLink } from 'lucide-react';
import { parsePostContent } from './ticketPostContent';

// Fallback thông minh theo loại sự kiện khi sự kiện chưa được sales soạn bài đăng riêng
function getFallbackContent(event) {
  const title = event?.title || '';
  const isKpop = title.toLowerCase().includes('smtown') || title.toLowerCase().includes('k-pop');
  const isTour = title.toLowerCase().includes('spacespeakers') || title.toLowerCase().includes('tour');
  const isFestival = title.toLowerCase().includes('nhạc hội') || title.toLowerCase().includes('kosmik') || title.toLowerCase().includes('festival');

  if (isKpop) {
    return {
      summary: 'Đại nhạc hội K-Pop thế giới quy tụ dàn thần tượng đình đám hàng đầu Châu Á, hệ thống âm thanh L-Acoustics K1 chuẩn quốc tế và sân khấu chữ T dài nhất khu vực.',
      fullDescription: `${event?.description || ''}\n\nSMTOWN LIVE VIETNAM 2026 là siêu sự kiện âm nhạc đỉnh cao đưa trải nghiệm concert quốc tế đến với người hâm mộ Việt Nam. Với tổng thời lượng biểu diễn hơn 4 giờ đồng hồ, sự kiện mang tới sân khấu hoành tráng được đầu tư hàng triệu USD với dàn âm thanh Line Array tiêu chuẩn thế vận hội, màn hình LED P2.5 siêu nét cùng hiệu ứng pháo hoa, laser mapping 3D đỉnh cao. Khán giả sẽ được hòa mình vào những bản hit tỷ view cùng dàn thần tượng huyền thoại trong không gian âm nhạc sống động chưa từng có.`,
      highlights: [
        'Dàn line-up hơn 30 thần tượng K-Pop huyền thoại biểu diễn trực tiếp cùng ban nhạc sống',
        'Hệ thống âm thanh Line Array L-Acoustics K1/K2 chuẩn lưu diễn sân vận động thế giới',
        'Màn hình LED P2.5 cong 360 độ và hiệu ứng visual mapping 3D đa chiều',
        'Khu vực Fanzone và thảm đỏ đón nghệ sĩ dành riêng cho hạng vé VIP',
        'Hệ thống soát vé Face ID và QR điện tử chống vé giả tuyệt đối'
      ],
      lineup: [
        { name: 'TVXQ! & Super Junior', role: 'Legendary Headliner • Sân khấu hội ngộ đặc biệt' },
        { name: 'Taeyeon (Girls\' Generation)', role: 'Special Vocal Stage • Trình diễn cùng Live Band' },
        { name: 'NCT 127 & NCT DREAM', role: 'Main Headliner • Vũ đạo đồng đều chuẩn K-Pop' },
        { name: 'aespa & RIIZE', role: 'Next-Gen Stage • Hiệu ứng visual Metaverse' },
        { name: 'Dàn vũ công & Band nhạc SM Classics', role: 'Live Band & Dàn nhạc giao hưởng hòa âm' }
      ],
      program: [
        { time: '14:00', title: 'Mở cửa khu vực Check-in & Foyer trải nghiệm Fandom Zone' },
        { time: '15:30', title: 'Đón khách VIP vào khu vực Soundcheck Rehearsal riêng' },
        { time: '17:00', title: 'Mở toàn bộ 12 cửa khán đài đón khán giả vào vị trí ghế' },
        { time: '18:30', title: 'Khai mạc chương trình — Opening Act & Visual Hologram Countdown' },
        { time: '19:00', title: 'Phần 1: Hit Smash Stage — Các bản hit huyền thoại thế hệ Gen 2 & 3' },
        { time: '20:15', title: 'Phần 2: Collab Special — Màn kết hợp độc quyền chưa từng diễn ra' },
        { time: '21:15', title: 'Phần 3: Grand Finale — Toàn bộ nghệ sĩ kết màn với ca khúc chủ đề' },
        { time: '22:30', title: 'Bế mạc, bắn pháo hoa chào kết & hướng dẫn ra về an toàn' }
      ],
      doorsOpenTime: '14:00',
      startTime: '18:30',
      endTime: '22:30',
      ageLimit: 'Từ 12 tuổi trở lên (dưới 16 tuổi cần phụ huynh đi kèm)',
      dressCode: 'Màu sắc Fandom chính thức (Hồng pastel, Xanh neon, Bạc kim loại)',
      maxTicketsPerOrder: 4,
      refundPolicy: 'Vé đã mua không hỗ trợ hoàn tiền hoặc hủy vé dưới mọi hình thức, trừ trường hợp bất khả kháng do Ban Tổ Chức thông báo hoãn hoặc hủy sự kiện (hoàn trả 100% qua cổng thanh toán trong 7-10 ngày làm việc).',
      transferPolicy: 'Khách hàng có thể chuyển nhượng vé chính chủ an toàn 01 lần duy nhất thông qua tính năng "Chuyển Nhượng Vé" tại Tủ Vé cá nhân trên ứng dụng Lumina EMS trước giờ mở cổng 24 giờ.',
      entryRules: 'Mỗi vé điện tử gắn liền với 01 mã QR bảo mật động hoặc Face ID đã đăng ký. Vui lòng mang theo CCCD/Hộ chiếu bản gốc để đối soát khi có yêu cầu. Khách hàng rời khỏi khu vực kiểm soát vé sẽ không được phép quay trở lại.',
      prohibitedItems: 'Nghiêm cấm mang vũ khí, chất cháy nổ, gậy selfie, tripod, máy quay phim chuyên nghiệp (ống kính rời), flycam/drone, chai thủy tinh, đồ ăn thức uống từ bên ngoài, banner đèn LED kích thước lớn hơn khổ A3.',
      parkingInfo: 'Bãi đỗ xe máy tại Cổng số 2 & Cổng số 4 SVĐ Mỹ Đình (Phí: 10.000đ/lượt). Bãi đỗ xe ô tô tại Quảng trường phía Tây SVĐ (Phí: 50.000đ/lượt). Khuyến khích sử dụng phương tiện công cộng.',
      transportInfo: 'Tuyến xe buýt: Tuyến số 26, 50, 104 dừng tại trạm SVĐ Mỹ Đình (cách cổng 150m). Điểm đón trả taxi & xe công nghệ bố trí dọc đường Lê Đức Thọ.',
      organizerName: 'Lumina Entertainment & SM Entertainment Global',
      hotline: '1900 6868 (Phím 1) • 0988 123 456',
      supportEmail: 'ticket-support@lumina.vn',
      sponsors: 'Vietcombank, MB Bank, Samsung Galaxy, Bamboo Airways, Heineken Silver'
    };
  }

  // Mặc định cho Festival / Liveshow âm nhạc
  return {
    summary: event?.description ? event.description.slice(0, 180) + '...' : 'Sự kiện âm nhạc biểu diễn quy mô lớn với sân khấu đầu tư chuyên nghiệp, dàn âm thanh ánh sáng hiện đại và trải nghiệm trọn vẹn dành cho khán giả.',
    fullDescription: event?.description || 'Chương trình được dàn dựng công phu với hệ thống âm thanh, ánh sáng và kỹ xảo đạt chuẩn biểu diễn chuyên nghiệp, mang đến cho khán giả một đêm diễn thăng hoa và đáng nhớ.',
    highlights: [
      'Sân khấu thiết kế hiện đại với hệ thống âm thanh Line Array tiêu chuẩn',
      'Đội ngũ an ninh chuyên nghiệp và đội ngũ y tế túc trực xuyên suốt chương trình',
      'Khu vực check-in QR điện tử thông minh, vào cửa nhanh chóng không ùn tắc',
      'Hạng vé đa dạng phù hợp với mọi nhu cầu trải nghiệm của khán giả'
    ],
    lineup: [
      { name: 'Nghệ sĩ biểu diễn & Khách mời', role: 'Dàn nghệ sĩ chính thức theo hợp đồng biểu diễn' }
    ],
    program: [
      { time: '17:00', title: 'Mở cửa đón khách & Hoạt động trải nghiệm tại Foyer' },
      { time: '19:00', title: 'Khai mạc chương trình & Tiết mục mở màn' },
      { time: '20:00', title: 'Các phần trình diễn chính theo kịch bản tổng duyệt' },
      { time: '21:45', title: 'Tiết mục kết thúc, chào khán giả & Bế mạc sự kiện' }
    ],
    doorsOpenTime: '17:00',
    startTime: '19:00',
    endTime: '22:00',
    ageLimit: 'Từ 12 tuổi trở lên',
    dressCode: 'Trang phục lịch sự, năng động',
    maxTicketsPerOrder: 6,
    refundPolicy: 'Vé không hoàn trả sau khi thanh toán, trừ trường hợp sự kiện bị hủy bỏ do nguyên nhân từ phía Ban Tổ Chức.',
    transferPolicy: 'Hỗ trợ chuyển nhượng vé chính chủ thông qua Tủ Vé cá nhân trên ứng dụng Lumina EMS.',
    entryRules: 'Xuất trình vé QR hợp lệ trên điện thoại hoặc bản in rõ nét. Mỗi vé chỉ có giá trị cho một người tham dự duy nhất.',
    prohibitedItems: 'Vũ khí, chất gây cháy nổ, đồ ăn thức uống mang từ ngoài vào, chai lọ thủy tinh, máy quay phim chuyên nghiệp.',
    parkingInfo: 'Bãi gửi xe bố trí tại khuôn viên địa điểm tổ chức. Khán giả vui lòng tuân thủ hướng dẫn của nhân viên điều phối.',
    transportInfo: 'Địa điểm nằm ở trục đường chính, thuận tiện di chuyển bằng xe cá nhân, taxi hoặc xe buýt công cộng.',
    organizerName: 'Lumina Event Management & Ban Tổ Chức',
    hotline: '0988 123 456',
    supportEmail: 'support@lumina.vn',
    sponsors: 'Các đối tác đồng hành chính thức'
  };
}

export default function EventDetailInfoTab({ event, isTicketable, onSelectTicketTab, seatHoldMinutes = 10 }) {
  // Ưu tiên đọc nội dung đã được Sales biên tập lưu trong event.salesPostContent
  const postData = React.useMemo(() => {
    let parsed = parsePostContent(event?.salesPostContent);
    if (!parsed || (!parsed.highlights?.length && !parsed.lineup?.length)) {
      parsed = getFallbackContent(event);
    }
    return parsed;
  }, [event]);

  const textColor = 'var(--text-color, #0f172a)';
  const textMuted = 'var(--text-secondary, #475569)';
  const panelBg = 'var(--panel-bg, #ffffff)';
  const borderColor = 'var(--border-color, #cbd5e1)';

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '30px 24px 60px', color: textColor }}>
      
      {/* ═══ 1. BANNER THÔNG SỐ VẬN HÀNH NHANH (QUICK SPECS STRIP) ═══ */}
      <div 
        style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
          gap: 14, 
          marginBottom: 28 
        }}
      >
        <div style={{ padding: '16px 20px', borderRadius: 12, background: panelBg, border: `1.5px solid ${borderColor}`, boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: textMuted, fontWeight: 600, textTransform: 'none' }}>
            <Clock size={16} color="var(--spotlight, #f59e0b)" /> Khung giờ diễn ra
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 600, color: textColor, marginTop: 6 }}>
            {postData.startTime} — {postData.endTime}
          </div>
          <div style={{ fontSize: '0.78rem', color: textMuted, marginTop: 2 }}>
            Mở cửa đón khách từ: <strong>{postData.doorsOpenTime}</strong>
          </div>
        </div>

        <div style={{ padding: '16px 20px', borderRadius: 12, background: panelBg, border: `1.5px solid ${borderColor}`, boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: textMuted, fontWeight: 600, textTransform: 'none' }}>
            <ShieldAlert size={16} color="#DC2626" /> Giới hạn độ tuổi
          </div>
          <div style={{ fontSize: '1.15rem', fontWeight: 600, color: textColor, marginTop: 6, lineHeight: 1.3 }}>
            {postData.ageLimit || 'Mọi lứa tuổi'}
          </div>
          <div style={{ fontSize: '0.78rem', color: textMuted, marginTop: 2 }}>
            Kiểm tra CCCD / Giấy tờ tại cổng
          </div>
        </div>

        <div style={{ padding: '16px 20px', borderRadius: 12, background: panelBg, border: `1.5px solid ${borderColor}`, boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: textMuted, fontWeight: 600, textTransform: 'none' }}>
            <Shirt size={16} color="#0284C7" /> Trang phục (Dress Code)
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 600, color: textColor, marginTop: 6 }}>
            {postData.dressCode || 'Tự do, thoải mái'}
          </div>
          <div style={{ fontSize: '0.78rem', color: textMuted, marginTop: 2 }}>
            Khuyến khích theo màu sự kiện
          </div>
        </div>

        <div style={{ padding: '16px 20px', borderRadius: 12, background: panelBg, border: `1.5px solid ${borderColor}`, boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: textMuted, fontWeight: 600, textTransform: 'none' }}>
            <Ticket size={16} color="#059669" /> Giới hạn đặt vé
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 600, color: textColor, marginTop: 6 }}>
            Tối đa {postData.maxTicketsPerOrder || 4} vé
          </div>
          <div style={{ fontSize: '0.78rem', color: textMuted, marginTop: 2 }}>
            Thời gian giữ chỗ: <strong>{seatHoldMinutes} phút</strong>
          </div>
        </div>
      </div>

      {/* ═══ 2. TỔNG QUAN & NỘI DUNG GIỚI THIỆU SỰ KIỆN ═══ */}
      <section style={{ marginBottom: 36 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Cpu size={22} color="var(--spotlight, #f59e0b)" />
          <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600, color: textColor }}>
            Giới Thiệu & Điểm Nhấn Sự Kiện
          </h3>
        </div>

        <div 
          style={{ 
            padding: 24, 
            borderRadius: 14, 
            background: panelBg, 
            border: `1.5px solid ${borderColor}`, 
            boxShadow: '0 2px 10px rgba(0,0,0,0.03)' 
          }}
        >
          {postData.summary && (
            <div 
              style={{ 
                fontSize: '1.08rem', 
                fontWeight: 600, 
                color: textColor, 
                lineHeight: 1.6, 
                marginBottom: 16, 
                padding: '12px 16px', 
                borderRadius: 10, 
                background: 'rgba(245, 158, 11, 0.08)', 
                borderLeft: '4px solid var(--spotlight, #f59e0b)' 
              }}
            >
              {postData.summary}
            </div>
          )}

          <div 
            style={{ 
              fontSize: '0.98rem', 
              color: textColor, 
              lineHeight: 1.85, 
              whiteSpace: 'pre-line',
              textAlign: 'justify'
            }}
          >
            {postData.fullDescription}
          </div>

          {/* Highlights checklist */}
          {postData.highlights && postData.highlights.length > 0 && (
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: `1px solid ${borderColor}` }}>
              <div style={{ fontSize: '0.92rem', fontWeight: 600, color: textColor, marginBottom: 12, textTransform: 'none', letterSpacing: 0.5 }}>Điểm nổi bật không thể bỏ lỡ:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
                {postData.highlights.map((h, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.9rem', color: textColor, lineHeight: 1.5 }}>
                    <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ═══ 3. DÀN NGHỆ SĨ & KHÁCH MỜI (LINE-UP SHOWCASE) ═══ */}
      {postData.lineup && postData.lineup.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <Users size={22} color="#0284C7" />
            <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600, color: textColor }}>
              Dàn Nghệ Sĩ & Khách Mời Chính Thức (Official Line-up)
            </h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
            {postData.lineup.map((artist, idx) => (
              <div 
                key={idx} 
                style={{ 
                  padding: '18px 20px', 
                  borderRadius: 14, 
                  background: panelBg, 
                  border: `1.5px solid ${borderColor}`,
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 14,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                }}
              >
                <div 
                  style={{ 
                    width: 50, 
                    height: 50, 
                    borderRadius: '50%', 
                    background: '#2563EB', 
                    color: '#fff', 
                    fontWeight: 600, 
                    fontSize: '1.25rem', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  {artist.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '1.02rem', color: textColor, lineHeight: 1.3 }}>
                    {artist.name}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#0284C7', fontWeight: 600, marginTop: 4 }}>
                    {artist.role}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ═══ 4. LỊCH TRÌNH CHƯƠNG TRÌNH (OFFICIAL RUNDOWN) ═══ */}
      {postData.program && postData.program.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <Clock size={22} color="#059669" />
            <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600, color: textColor }}>
              Lịch Trình Chương Trình (Official Schedule & Rundown)
            </h3>
          </div>

          <div 
            style={{ 
              padding: 24, 
              borderRadius: 14, 
              background: panelBg, 
              border: `1.5px solid ${borderColor}`,
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {postData.program.map((item, idx) => (
                <div 
                  key={idx} 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 16, 
                    padding: '12px 16px', 
                    borderRadius: 10, 
                    background: idx % 2 === 0 ? 'rgba(0,0,0,0.02)' : 'transparent',
                    border: `1px solid ${borderColor}`
                  }}
                >
                  <span 
                    style={{ 
                      fontFamily: 'monospace', 
                      fontWeight: 600, 
                      fontSize: '1.1rem', 
                      color: 'var(--spotlight, #f59e0b)',
                      minWidth: 70,
                      padding: '4px 8px',
                      background: 'rgba(0,0,0,0.05)',
                      borderRadius: 6,
                      textAlign: 'center'
                    }}
                  >
                    {item.time}
                  </span>
                  <span style={{ fontSize: '0.96rem', fontWeight: 600, color: textColor, flex: 1 }}>
                    {item.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══ 5. CÁC HẠNG VÉ & QUYỀN LỢI CHI TIẾT ═══ */}
      {event?.ticketTiers && event.ticketTiers.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Ticket size={22} color="var(--spotlight, #f59e0b)" />
              <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600, color: textColor }}>
                Các Hạng Vé & Quyền Lợi
              </h3>
            </div>
            {isTicketable && onSelectTicketTab && (
              <button 
                className="btn" 
                style={{ padding: '8px 18px', fontSize: '0.85rem', fontWeight: 600, background: 'var(--spotlight, #f59e0b)', color: '#000' }}
                onClick={onSelectTicketTab}
              >Đến Trang Đặt Vé & Chọn Ghế
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            {event.ticketTiers.map(t => {
              const isAvailable = t.availableQuantity > 0;
              return (
                <div 
                  key={t.id} 
                  style={{ 
                    padding: '24px 22px', 
                    borderRadius: 14, 
                    background: panelBg, 
                    border: `1.5px solid ${borderColor}`,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: isAvailable ? 'var(--spotlight, #f59e0b)' : '#94a3b8' }} />
                  
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: '1.15rem', fontWeight: 600, color: textColor }}>{t.tierName}</span>
                      <span 
                        style={{ 
                          fontSize: '0.75rem', 
                          fontWeight: 600, 
                          padding: '3px 8px', 
                          borderRadius: 12, 
                          background: isAvailable ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: isAvailable ? '#059669' : '#DC2626'
                        }}
                      >
                        {isAvailable ? `Còn ${t.availableQuantity.toLocaleString('vi-VN')} vé` : 'Đã hết vé'}
                      </span>
                    </div>

                    <div style={{ margin: '10px 0 14px' }}>
                      {Number(t.discountPercent) > 0 && Number(t.originalPrice) > Number(t.price) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: '0.92rem', color: textMuted, textDecoration: 'line-through', fontVariantNumeric: 'tabular-nums' }}>
                            {Number(t.originalPrice).toLocaleString('vi-VN')} ₫
                          </span>
                          <span style={{ fontSize: '0.74rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(245, 158, 11, 0.16)', color: 'var(--spotlight, #d97706)' }}>
                            -{Number(t.discountPercent)}% {t.discountRule ? `• ${t.discountRule}` : ''}
                          </span>
                        </div>
                      )}
                      <div style={{ fontSize: '1.8rem', fontWeight: 600, color: 'var(--spotlight, #d97706)', fontFamily: 'Outfit, sans-serif' }}>
                        {Number(t.price || 0).toLocaleString('vi-VN')} ₫
                      </div>
                    </div>

                    {/* Quyền lợi mẫu tương ứng từng hạng */}
                    <div style={{ fontSize: '0.82rem', color: textMuted, lineHeight: 1.6, paddingTop: 12, borderTop: `1px dashed ${borderColor}` }}>
                      <div style={{ fontWeight: 600, color: textColor, marginBottom: 4 }}>Quyền lợi kèm theo:</div>
                      <div>✓ Vé điện tử QR định danh chính chủ</div>
                      <div>✓ Quyền truy cập khán đài tương ứng</div>
                      {t.tierName?.toLowerCase().includes('vip') && (
                        <>
                          <div style={{ color: '#059669', fontWeight: 600 }}>✓ Lối đi check-in ưu tiên VIP lane</div>
                          <div style={{ color: '#059669', fontWeight: 600 }}>✓ Bộ quà tặng Fandom Kit độc quyền</div>
                        </>
                      )}
                    </div>
                  </div>

                  {isTicketable && onSelectTicketTab && (
                    <button 
                      className="btn outline" 
                      style={{ marginTop: 18, width: '100%', justifyContent: 'center', fontWeight: 600, padding: '10px' }}
                      onClick={onSelectTicketTab}
                      disabled={!isAvailable}
                    >
                      {isAvailable ? 'Chọn Hạng Vé Này' : 'Hết Vé'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ═══ 6. QUY ĐỊNH THAM DỰ & VẬT DỤNG CẤM (RULES & POLICIES) ═══ */}
      <section style={{ marginBottom: 36 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <ShieldAlert size={22} color="#DC2626" />
          <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600, color: textColor }}>
            Quy Định Vào Cửa & An Toàn Sự Kiện
          </h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          {/* Quy định vào cửa */}
          <div style={{ padding: 22, borderRadius: 14, background: panelBg, border: `1.5px solid ${borderColor}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem', fontWeight: 600, color: '#059669', marginBottom: 10 }}>
              <CheckCircle2 size={18} /> Quy Định Vào Cửa (Entry Policy)
            </div>
            <div style={{ fontSize: '0.88rem', color: textColor, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
              {postData.entryRules}
            </div>
          </div>

          {/* Vật dụng bị cấm */}
          <div style={{ padding: 22, borderRadius: 14, background: panelBg, border: '1.5px solid rgba(220, 38, 38, 0.4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem', fontWeight: 600, color: '#DC2626', marginBottom: 10 }}>
              <XCircle size={18} /> Danh Sách Vật Dụng Bị Cấm (Prohibited Items)
            </div>
            <div style={{ fontSize: '0.88rem', color: textColor, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
              {postData.prohibitedItems}
            </div>
          </div>
        </div>
      </section>

      {/* ═══ 7. CHÍNH SÁCH VÉ & CHUYỂN NHƯỢNG ═══ */}
      <section style={{ marginBottom: 36 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Info size={22} color="#0284C7" />
          <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600, color: textColor }}>
            Chính Sách Hoàn Hủy & Chuyển Nhượng Vé
          </h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          <div style={{ padding: 20, borderRadius: 12, background: panelBg, border: `1.5px solid ${borderColor}` }}>
            <div style={{ fontWeight: 600, color: textColor, marginBottom: 8 }}>Chính Sách Hoàn / Hủy Vé
            </div>
            <div style={{ fontSize: '0.88rem', color: textMuted, lineHeight: 1.7 }}>
              {postData.refundPolicy}
            </div>
          </div>

          <div style={{ padding: 20, borderRadius: 12, background: panelBg, border: `1.5px solid ${borderColor}` }}>
            <div style={{ fontWeight: 600, color: textColor, marginBottom: 8 }}>Chuyển Nhượng Vé Điện Tử
            </div>
            <div style={{ fontSize: '0.88rem', color: textMuted, lineHeight: 1.7 }}>
              {postData.transferPolicy}
            </div>
          </div>
        </div>
      </section>

      {/* ═══ 8. HƯỚNG DẪN DI CHUYỂN & GỬI XE ═══ */}
      {(postData.parkingInfo || postData.transportInfo) && (
        <section style={{ marginBottom: 36 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <Car size={22} color="#059669" />
            <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600, color: textColor }}>
              Chỉ Dẫn Di Chuyển & Điểm Gửi Xe
            </h3>
          </div>

          <div 
            style={{ 
              padding: 22, 
              borderRadius: 14, 
              background: panelBg, 
              border: `1.5px solid ${borderColor}`,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16
            }}
          >
            {postData.parkingInfo && (
              <div>
                <div style={{ fontWeight: 600, color: textColor, marginBottom: 6 }}>🅿️ Bãi Gửi Xe (Parking):</div>
                <div style={{ fontSize: '0.88rem', color: textMuted, lineHeight: 1.7 }}>{postData.parkingInfo}</div>
              </div>
            )}
            {postData.transportInfo && (
              <div>
                <div style={{ fontWeight: 600, color: textColor, marginBottom: 6 }}>Phương Tiện Di Chuyển (Transit):</div>
                <div style={{ fontSize: '0.88rem', color: textMuted, lineHeight: 1.7 }}>{postData.transportInfo}</div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ═══ 9. ĐƠN VỊ TỔ CHỨC & KÊNH HỖ TRỢ ═══ */}
      <section>
        <div 
          style={{ 
            padding: 24, 
            borderRadius: 14, 
            background: 'var(--raised)', 
            border: `1.5px solid ${borderColor}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 20
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: textMuted, fontWeight: 600, textTransform: 'none' }}>
              <Building2 size={16} color="#0284C7" /> Đơn vị tổ chức & bảo trợ
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 600, color: textColor, marginTop: 4 }}>
              {postData.organizerName}
            </div>
            {postData.sponsors && (
              <div style={{ fontSize: '0.82rem', color: textMuted, marginTop: 4 }}>
                Đối tác đồng hành: {postData.sponsors}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            {postData.hotline && (
              <a 
                href={`tel:${postData.hotline.replace(/[^0-9]/g, '')}`} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8, 
                  padding: '10px 18px', 
                  borderRadius: 10, 
                  background: '#059669', 
                  color: '#fff', 
                  fontWeight: 600, 
                  textDecoration: 'none',
                  fontSize: '0.88rem' 
                }}
              >
                <PhoneCall size={16} /> Hotline: {postData.hotline}
              </a>
            )}

            {postData.supportEmail && (
              <a 
                href={`mailto:${postData.supportEmail}`} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8, 
                  padding: '10px 18px', 
                  borderRadius: 10, 
                  background: panelBg, 
                  color: textColor, 
                  border: `1.5px solid ${borderColor}`,
                  fontWeight: 600, 
                  textDecoration: 'none',
                  fontSize: '0.88rem' 
                }}
              >
                <Mail size={16} color="#0284C7" /> Email: {postData.supportEmail}
              </a>
            )}
          </div>
        </div>
      </section>

    </div>
  );
}
