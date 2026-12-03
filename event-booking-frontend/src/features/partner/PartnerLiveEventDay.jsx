import React, { useState, useEffect, useMemo } from 'react';
import { Radio, PhoneCall, Clock, Sparkles, Zap, Calendar, MapPin } from 'lucide-react';
import { getPartnerEvents } from './partnerDataService';

// Chuyển chuỗi ngày (dd/mm/yyyy hoặc yyyy-mm-dd) thành Date (00:00 địa phương)
function parseEventDate(value) {
  if (!value) return null;
  const s = String(value).trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return null;
}

function startOfToday() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

const textMain = 'var(--text-color, #0f172a)';
const textSub = 'var(--text-secondary, #334155)';

export default function PartnerLiveEventDay({ currentUser, onNavigate }) {
  const userEvents = getPartnerEvents(currentUser);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('vi-VN'));

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date().toLocaleTimeString('vi-VN')), 1000);
    return () => clearInterval(timer);
  }, []);

  const today = startOfToday();

  // Chỉ những sự kiện có ngày tổ chức = hôm nay mới được mở bảng trực tiếp
  const liveEvents = useMemo(() => userEvents.filter(ev => {
    const d = parseEventDate(ev.date);
    return d && d.getTime() === today.getTime();
  }), [userEvents, today.getTime()]);

  // Các sự kiện sắp diễn ra (sắp xếp theo ngày gần nhất)
  const upcomingEvents = useMemo(() => userEvents
    .map(ev => ({ ev, d: parseEventDate(ev.date) }))
    .filter(x => x.d && x.d.getTime() > today.getTime())
    .sort((a, b) => a.d - b.d), [userEvents, today.getTime()]);

  const [selectedEventId, setSelectedEventId] = useState(null);
  const activeEvent = liveEvents.find(e => e.id === selectedEventId) || liveEvents[0];

  const header = (
    <div>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#DC2626', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
        <Radio size={16} /> Vận hành ngày sự kiện
      </div>
      <h2 className="page-title" style={{ margin: 0, color: textMain }}>Giám Sát Trực Tiếp Ngày Sự Kiện</h2>
      <p style={{ color: textSub, fontSize: '0.88rem', margin: '4px 0 0' }}>
        Bảng điều khiển chỉ mở vào đúng ngày tổ chức chính thức của sự kiện. Đồng hồ hiện tại:{' '}
        <strong style={{ fontFamily: 'var(--font-mono)' }}>{currentTime}</strong>
      </p>
    </div>
  );

  // ── KHÔNG CÓ SỰ KIỆN NÀO DIỄN RA HÔM NAY ──
  if (!activeEvent) {
    return (
      <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {header}

        <div className="panel" style={{ padding: '40px 28px', textAlign: 'center', borderRadius: 16, border: '1.5px dashed var(--border-color, #cbd5e1)', background: 'var(--panel-bg, #ffffff)' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(220, 38, 38, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <Radio size={30} color="#DC2626" />
          </div>
          <h3 style={{ color: textMain, fontSize: '1.2rem', fontWeight: 900, margin: '0 0 8px' }}>
            Hôm nay ({today.toLocaleDateString('vi-VN')}) chưa có sự kiện nào diễn ra
          </h3>
          <p style={{ color: textSub, fontSize: '0.9rem', maxWidth: 560, margin: '0 auto 20px', lineHeight: 1.6 }}>
            Số liệu check-in, trạng thái cổng soát vé và Live Rundown sẽ được cập nhật từ hiện trường
            khi sự kiện của bạn bước vào ngày tổ chức. Hiện chưa có dữ liệu trực tiếp.
          </p>
          {userEvents.length === 0 && (
            <button className="btn" style={{ background: 'var(--spotlight)', color: '#000', fontWeight: 800, padding: '10px 22px' }} onClick={() => onNavigate && onNavigate('ai-create-request')}>
              <Sparkles size={16} style={{ marginRight: 6 }} /> Tạo Yêu Cầu RFP Sự Kiện Mới
            </button>
          )}
        </div>

        {upcomingEvents.length > 0 && (
          <div className="panel" style={{ padding: 24, borderRadius: 14, background: 'var(--panel-bg, #ffffff)', border: '1.5px solid var(--border-color, #cbd5e1)' }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 900, color: textMain, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={20} color="#059669" /> Sự kiện sắp diễn ra
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {upcomingEvents.map(({ ev, d }) => {
                const daysLeft = Math.round((d - today) / 86400000);
                return (
                  <div key={ev.id} style={{ padding: '14px 18px', borderRadius: 10, border: '1px solid var(--border-color, #cbd5e1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 900, color: textMain, fontSize: '0.98rem' }}>{ev.title}</div>
                      <div style={{ fontSize: '0.84rem', color: textSub, display: 'flex', gap: 14, marginTop: 4, flexWrap: 'wrap', fontWeight: 600 }}>
                        <span><Calendar size={13} style={{ verticalAlign: -2 }} /> {d.toLocaleDateString('vi-VN')}</span>
                        <span><MapPin size={13} style={{ verticalAlign: -2 }} /> {ev.venue || ev.location || 'Chưa có địa điểm'}</span>
                      </div>
                    </div>
                    <span style={{ padding: '5px 12px', borderRadius: 20, background: 'rgba(5,150,105,0.1)', color: '#047857', fontWeight: 800, fontSize: '0.8rem', border: '1px solid rgba(5,150,105,0.3)' }}>
                      Còn {daysLeft} ngày
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── CÓ SỰ KIỆN DIỄN RA HÔM NAY ──
  const totalTickets = Number(activeEvent.totalTickets) || 0;
  const checkedIn = Number(activeEvent.checkedInCount) || 0; // chỉ lấy từ dữ liệu hiện trường
  const hasCheckinData = activeEvent.checkedInCount !== undefined && activeEvent.checkedInCount !== null;
  const checkinRate = totalTickets > 0 && hasCheckinData ? Math.round((checkedIn / totalTickets) * 100) : null;
  const rundown = Array.isArray(activeEvent.rundown) ? activeEvent.rundown : [];

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {header}

      {liveEvents.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.84rem', color: textSub, fontWeight: 700 }}>Chọn sự kiện:</span>
          {liveEvents.map(ev => (
            <button key={ev.id} className={`btn ${ev.id === activeEvent.id ? '' : 'outline'}`} style={{ padding: '6px 14px', fontSize: '0.8rem', fontWeight: 800 }} onClick={() => setSelectedEventId(ev.id)}>
              {ev.title}
            </button>
          ))}
        </div>
      )}

      <div className="panel" style={{ padding: '22px 26px', borderRadius: 16, border: '1.5px solid #DC2626', background: 'var(--panel-bg, #ffffff)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 20, background: 'rgba(220,38,38,0.1)', color: '#DC2626', fontSize: '0.8rem', fontWeight: 900, marginBottom: 8 }}>
            <Radio size={14} /> ĐANG DIỄN RA HÔM NAY
          </div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, color: textMain }}>{activeEvent.title}</h2>
          <p style={{ margin: '6px 0 0', color: textSub, fontSize: '0.88rem', fontWeight: 600 }}>Địa điểm: {activeEvent.venue || activeEvent.location || 'Chưa có địa điểm'}</p>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn" style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#DC2626', color: '#fff', fontWeight: 900, padding: '10px 18px' }} onClick={() => onNavigate && onNavigate('change-requests')}>
            <Zap size={16} /> Báo Sự Cố Nhanh
          </button>
          <a href="tel:0988123456" className="btn outline" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', textDecoration: 'none', color: textMain }}>
            <PhoneCall size={16} color="#059669" /> Gọi Hotline PIC Lumina
          </a>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
        <div className="panel" style={{ padding: 20, borderLeft: '4px solid #0284C7', background: 'var(--panel-bg, #ffffff)' }}>
          <div style={{ fontSize: '0.78rem', color: textSub, textTransform: 'uppercase', fontWeight: 700 }}>Số khách đã check-in</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: textMain, marginTop: 4 }}>
            {hasCheckinData ? `${checkedIn.toLocaleString('vi-VN')} / ${totalTickets.toLocaleString('vi-VN')}` : 'Chưa đủ dữ liệu'}
          </div>
        </div>
        <div className="panel" style={{ padding: 20, borderLeft: '4px solid #059669', background: 'var(--panel-bg, #ffffff)' }}>
          <div style={{ fontSize: '0.78rem', color: textSub, textTransform: 'uppercase', fontWeight: 700 }}>Tỷ lệ vào cửa</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: textMain, marginTop: 4 }}>
            {checkinRate !== null ? `${checkinRate}%` : 'Chưa đủ dữ liệu'}
          </div>
        </div>
      </div>

      <div className="panel" style={{ padding: 24, borderRadius: 14, background: 'var(--panel-bg, #ffffff)' }}>
        <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 900, color: textMain, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={20} color="#0284C7" /> Kịch bản & tiến độ thời gian (Live Rundown)
        </h3>
        {rundown.length === 0 ? (
          <p style={{ color: textSub, margin: 0 }}>Chưa đủ dữ liệu — Nhân viên tổ chức chưa cập nhật Rundown cho sự kiện này.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {rundown.map((item, idx) => (
              <div key={idx} style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid var(--border-color, #cbd5e1)', display: 'flex', gap: 14, color: textMain }}>
                <strong style={{ fontFamily: 'var(--font-mono)', width: 60 }}>{item.time}</strong>
                <span>{item.title}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
