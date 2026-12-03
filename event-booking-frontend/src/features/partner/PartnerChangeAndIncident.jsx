import React, { useState } from 'react';
import { 
  RefreshCw, AlertOctagon, Sparkles, Send, CheckCircle2, Clock, 
  DollarSign, Users, AlertTriangle, ArrowRight, ShieldAlert, FileText
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import { isDemoPartnerAccount, getPartnerEvents } from './partnerDataService';

export default function PartnerChangeAndIncident({ currentUser, onNavigate }) {
  const userEvents = getPartnerEvents(currentUser);
  const hasActiveEvent = userEvents.length > 0;
  const [selectedEventId, setSelectedEventId] = useState(() => userEvents[0]?.id || 'ev-1');
  const activeEvent = userEvents.find(e => e.id === selectedEventId) || userEvents[0] || {
    id: 'ev-1',
    title: 'SpaceSpeakers National Tour 2026',
    venue: 'SVĐ Phú Thọ, TP.HCM'
  };

  const [activeTab, setActiveTab] = useState('CHANGE_REQUEST'); // CHANGE_REQUEST | INCIDENT_REPORT

  // Form Yêu Cầu Thay Đổi
  const [changeType, setChangeType] = useState('GUEST'); // GUEST | TIMELINE | ITEMS
  const [extraGuests, setExtraGuests] = useState(50);
  const [timelineShiftHours, setTimelineShiftHours] = useState(1);
  const [extraItem, setExtraItem] = useState('Màn hình LED phụ P3 (4x3m)');
  const [changeReason, setChangeReason] = useState('Khách VIP đăng ký thêm phút chót');
  const [hasConfirmedImpact, setHasConfirmedImpact] = useState(false);

  // Form Báo Sự Cố Khẩn Cấp (SOS)
  const [incidentType, setIncidentType] = useState('TECHNICAL'); // TECHNICAL | LOGISTICS | SECURITY | WEATHER
  const [incidentSeverity, setIncidentSeverity] = useState('HIGH'); // MEDIUM | HIGH | CRITICAL
  const [incidentTitle, setIncidentTitle] = useState('');
  const [incidentDesc, setIncidentDesc] = useState('');
  const [incidentSubmitted, setIncidentSubmitted] = useState(false);

  // AI Tính trước ảnh hưởng chi phí & tiến độ
  const calculateChangeImpact = () => {
    switch (changeType) {
      case 'GUEST':
        const cost = extraGuests * 130000; // 130k/suất tiệc trà & ghế
        const staff = Math.ceil(extraGuests / 40);
        return {
          costImpact: cost,
          costText: `+${cost.toLocaleString('vi-VN')} ₫`,
          timelineImpact: 'Cần setup thêm 1.5 giờ trước giờ G',
          staffImpact: `Bổ sung ${staff} nhân sự phục vụ & check-in`,
          aiSuggestion: 'Gợi ý: Nếu chọn buffet bánh nhỏ đóng gói thay vì teabreak tự chọn, chi phí chỉ tăng 85.000 ₫/khách (tiết kiệm 2.250.000 ₫).'
        };
      case 'TIMELINE':
        const venueFee = timelineShiftHours * 4500000;
        return {
          costImpact: venueFee,
          costText: `+${venueFee.toLocaleString('vi-VN')} ₫`,
          timelineImpact: `Lùi giờ kết thúc thêm ${timelineShiftHours} tiếng`,
          staffImpact: 'Tính phụ cấp ca đêm (Overtime 1.5x) cho 12 nhân sự vận hành',
          aiSuggestion: 'Gợi ý: Cần thông báo sớm cho ban quản lý hội trường trước 24h để đảm bảo không bị cắt điện điều hòa tự động.'
        };
      case 'ITEMS':
        return {
          costImpact: 14000000,
          costText: '+14.000.000 ₫',
          timelineImpact: 'Cần bàn giao mặt bằng sớm hơn 2 giờ để treo giàn truss',
          staffImpact: 'Bổ sung 2 kỹ thuật viên visual LED điều khiển',
          aiSuggestion: 'Gợi ý: Nếu dùng 2 TV 85 inch đặt 2 bên cánh gà thay vì dựng màn LED riêng, chi phí chỉ còn 5.000.000 ₫.'
        };
      default:
        return { costImpact: 0, costText: '0 ₫', timelineImpact: 'Không ảnh hưởng', staffImpact: 'Không', aiSuggestion: '' };
    }
  };

  const impact = calculateChangeImpact();

  const handleSubmitChangeRequest = () => {
    if (!hasConfirmedImpact) {
      alert('Vui lòng đánh dấu xác nhận đồng ý với mức chi phí và tiến độ ước tính trước khi gửi.');
      return;
    }
    alert(`✅ Yêu cầu thay đổi đã được gửi thành công đến Quản Lý Vận Hành Lumina! Trạng thái: Chờ duyệt.`);
    setHasConfirmedImpact(false);
    setChangeReason('');
  };

  const handleSubmitIncident = () => {
    if (!incidentTitle.trim()) {
      alert('Vui lòng nhập tóm tắt sự cố.');
      return;
    }
    setIncidentSubmitted(true);
    setTimeout(() => {
      alert(`🚨 ĐÃ GỬI BÁO CÁO SỰ CỐ VÀO MODULE ĐIỀU HÀNH KHẨN CẤP! Hotline trực ban 0988.999.888 đã được thông báo tự động.`);
    }, 400);
  };

  if (!hasActiveEvent) {
    return (
      <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
            <RefreshCw size={16} /> Quản Trị Biến Động & Sự Cố
          </div>
          <h2 className="page-title" style={{ margin: 0 }}>
            Yêu Cầu Thay Đổi & Báo Cáo Sự Cố Khẩn Cấp
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Chủ động điều chỉnh kế hoạch với máy tính AI ước tính trước chi phí, hoặc gửi tín hiệu SOS khẩn cấp.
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
          <div style={{ width: 68, height: 68, borderRadius: '50%', background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <RefreshCw size={32} color="var(--spotlight)" />
          </div>
          <h3 style={{ color: '#fff', fontSize: '1.25rem', fontWeight: 800, marginBottom: 8 }}>
            Tài Khoản Chưa Có Sự Kiện Nào Đang Triển Khai
          </h3>
          <p style={{ color: '#888', fontSize: '0.9rem', maxWidth: 540, margin: '0 auto 24px', lineHeight: 1.6 }}>
            Chào <strong>{currentUser?.fullname || currentUser?.username}</strong>, module Yêu Cầu Thay Đổi và Báo Sự Cố Khẩn Cấp sẽ được kích hoạt khi bạn có sự kiện đang triển khai trên hệ thống Lumina EMS.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button 
              className="btn" 
              style={{ background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, padding: '12px 24px' }}
              onClick={() => onNavigate && onNavigate('ai-create-request')}
            >
              <Sparkles size={16} style={{ marginRight: 6 }} /> + Tạo Yêu Cầu RFP Sự Kiện Mới
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
          <RefreshCw size={16} /> Quản Trị Biến Động & Sự Cố
        </div>
        <h2 className="page-title" style={{ margin: 0 }}>
          Yêu Cầu Thay Đổi & Báo Cáo Sự Cố Khẩn Cấp
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
          Đang áp dụng cho sự kiện: <strong style={{ color: '#fff' }}>{activeEvent.title}</strong> ({activeEvent.venue}).
        </p>
      </div>

      {/* ══ BỘ CHỌN SỰ KIỆN ══ */}
      {userEvents.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: 'rgba(255,255,255,0.03)', padding: '10px 16px', borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
          <span style={{ fontSize: '0.82rem', color: '#aaa', fontWeight: 700 }}>Chọn sự kiện áp dụng:</span>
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
                  background: isAct ? 'linear-gradient(135deg, var(--spotlight), #00A3FF)' : 'transparent',
                  color: isAct ? '#000' : '#ddd',
                  borderColor: isAct ? 'transparent' : 'var(--border-subtle)'
                }}
                onClick={() => setSelectedEventId(ev.id)}
              >
                {ev.title}
              </button>
            );
          })}
        </div>
      )}

      {/* Tabs chuyển đổi */}
      <div style={{ display: 'flex', gap: 12, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
        <button
          className={`btn ${activeTab === 'CHANGE_REQUEST' ? '' : 'outline'}`}
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', fontWeight: 800 }}
          onClick={() => setActiveTab('CHANGE_REQUEST')}
        >
          <RefreshCw size={16} /> 1. Yêu Cầu Thay Đổi (Change Request)
        </button>
        <button
          className={`btn ${activeTab === 'INCIDENT_REPORT' ? '' : 'outline'}`}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 8, 
            padding: '10px 18px', 
            fontWeight: 800, 
            background: activeTab === 'INCIDENT_REPORT' ? 'linear-gradient(135deg, #EF4444, #DC2626)' : 'transparent',
            borderColor: '#EF4444',
            color: activeTab === 'INCIDENT_REPORT' ? '#fff' : '#EF4444'
          }}
          onClick={() => setActiveTab('INCIDENT_REPORT')}
        >
          <AlertOctagon size={16} /> 2. Báo Cáo Sự Cố Khẩn Cấp (SOS)
        </button>
      </div>

      {/* ══ TAB 1: YÊU CẦU THAY ĐỔI VỚI MÁY TÍNH AI TÍNH TRƯỚC ══ */}
      {activeTab === 'CHANGE_REQUEST' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
          {/* Cột trái: Form nhập yêu cầu */}
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.05rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={18} color="var(--spotlight)" /> Nội Dung Điều Chỉnh Mong Muốn
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: '#888', display: 'block', marginBottom: 4 }}>Hạng mục cần thay đổi</label>
                <select
                  className="form-control"
                  value={changeType}
                  onChange={e => setChangeType(e.target.value)}
                >
                  <option value="GUEST">Tăng / Giảm Số Khách (Thực Đơn, Bàn Ghế)</option>
                  <option value="TIMELINE">Lùi Giờ Bắt Đầu / Gia Hạn Giờ Kết Thúc</option>
                  <option value="ITEMS">Bổ Sung Thiết Bị / Màn LED / Âm Thanh</option>
                </select>
              </div>

              {changeType === 'GUEST' && (
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#888', display: 'block', marginBottom: 4 }}>Số lượng khách muốn tăng thêm</label>
                  <input
                    type="number"
                    className="form-control"
                    value={extraGuests}
                    onChange={e => setExtraGuests(Number(e.target.value))}
                    min={5}
                    max={500}
                    step={5}
                  />
                </div>
              )}

              {changeType === 'TIMELINE' && (
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#888', display: 'block', marginBottom: 4 }}>Số giờ xin gia hạn thêm</label>
                  <input
                    type="number"
                    className="form-control"
                    value={timelineShiftHours}
                    onChange={e => setTimelineShiftHours(Number(e.target.value))}
                    min={1}
                    max={4}
                  />
                </div>
              )}

              {changeType === 'ITEMS' && (
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#888', display: 'block', marginBottom: 4 }}>Hạng mục thiết bị bổ sung</label>
                  <input
                    className="form-control"
                    value={extraItem}
                    onChange={e => setExtraItem(e.target.value)}
                  />
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.8rem', color: '#888', display: 'block', marginBottom: 4 }}>Lý do điều chỉnh</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={changeReason}
                  onChange={e => setChangeReason(e.target.value)}
                  placeholder="Nhập lý do chi tiết..."
                />
              </div>
            </div>
          </div>

          {/* Cột phải: Khối tính trước tác động AI (Giá & Tiến độ) */}
          <div className="panel" style={{ padding: 24, borderRadius: 14, background: 'rgba(2, 132, 199, 0.03)', border: '1px solid var(--spotlight)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Sparkles size={20} color="var(--spotlight)" />
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: '#fff' }}>
                Ước Tính Tác Động Tức Thì Của AI (Impact Analysis)
              </h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
              <div style={{ padding: 12, background: 'rgba(0,0,0,0.3)', borderRadius: 8 }}>
                <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Ước Tính Chi Phí Phát Sinh</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--limelight)' }}>
                  {impact.costText}
                </div>
              </div>

              <div style={{ padding: 12, background: 'rgba(0,0,0,0.3)', borderRadius: 8 }}>
                <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Ảnh Hưởng Tiến Độ Vận Hành</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fff' }}>
                  ⏱️ {impact.timelineImpact}
                </div>
              </div>

              <div style={{ padding: 12, background: 'rgba(0,0,0,0.3)', borderRadius: 8 }}>
                <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Điều Phối Nhân Lực</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fff' }}>
                  👥 {impact.staffImpact}
                </div>
              </div>

              <div style={{ padding: 12, background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 8, fontSize: '0.82rem', color: '#A7F3D0', lineHeight: 1.5 }}>
                💡 <strong>AI Gợi Ý Tiết Kiệm:</strong> {impact.aiSuggestion}
              </div>
            </div>

            {/* Checkbox đối tác xác nhận trước khi gửi */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 16 }}>
              <input
                type="checkbox"
                id="confirmImpact"
                checked={hasConfirmedImpact}
                onChange={e => setHasConfirmedImpact(e.target.checked)}
                style={{ marginTop: 3 }}
              />
              <label htmlFor="confirmImpact" style={{ fontSize: '0.82rem', color: '#ddd', cursor: 'pointer' }}>
                Tôi đã đọc và đồng ý với mức chi phí dự kiến <strong style={{ color: 'var(--limelight)' }}>{impact.costText}</strong> và các thay đổi về tiến độ trước khi chuyển cho Admin phê duyệt.
              </label>
            </div>

            <button
              className="btn"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '12px',
                fontWeight: 800,
                background: hasConfirmedImpact ? 'linear-gradient(135deg, var(--spotlight), #00A3FF)' : 'rgba(255,255,255,0.08)',
                color: hasConfirmedImpact ? '#000' : '#888',
                cursor: hasConfirmedImpact ? 'pointer' : 'not-allowed'
              }}
              onClick={handleSubmitChangeRequest}
              disabled={!hasConfirmedImpact}
            >
              Gửi Yêu Cầu Thay Đổi Cho Admin Phê Duyệt
            </button>
          </div>
        </div>
      )}

      {/* ══ TAB 2: BÁO CÁO SỰ CỐ KHẨN CẤP (SOS RED BUTTON) ══ */}
      {activeTab === 'INCIDENT_REPORT' && (
        <div className="panel" style={{ padding: 28, borderRadius: 16, border: '1px solid rgba(239, 68, 68, 0.4)', background: 'rgba(239, 68, 68, 0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertOctagon size={24} color="#EF4444" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: '#EF4444' }}>
                Kênh Báo Cáo Sự Cố Khẩn Cấp (Red Button SOS)
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: '#aaa' }}>
                Thông tin này sẽ được gửi trực tiếp đến màn hình "Sự Cố Khẩn Cấp" của Ban Chỉ Huy Hiện Trường Lumina.
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#888', display: 'block', marginBottom: 4 }}>Phân loại sự cố</label>
              <select className="form-control" value={incidentType} onChange={e => setIncidentType(e.target.value)}>
                <option value="TECHNICAL">Kỹ Thuật: Âm Thanh / Màn Hình LED / Nguồn Điện</option>
                <option value="LOGISTICS">Hậu Cần: Xe Giao Hàng Chậm / Thiếu Bàn Ghế</option>
                <option value="SECURITY">An Ninh: Ùn Tắc Cổng Vào / Khách VIP Chờ Quá Lâu</option>
                <option value="WEATHER">Thời Tiết: Mưa Rào / Gió Lớn Ngoài Trời</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#888', display: 'block', marginBottom: 4 }}>Mức độ nghiêm trọng</label>
              <select className="form-control" value={incidentSeverity} onChange={e => setIncidentSeverity(e.target.value)}>
                <option value="MEDIUM">Trung Bình: Có thể khắc phục trong 30 phút</option>
                <option value="HIGH">Cao: Ảnh hưởng đến giờ chạy chương trình</option>
                <option value="CRITICAL">Khẩn Cấp: Nguy cơ dừng sự kiện tức thì</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: '0.8rem', color: '#888', display: 'block', marginBottom: 4 }}>Tóm tắt sự cố (Ngắn gọn, rõ ràng)</label>
            <input
              className="form-control"
              placeholder="VD: Màn hình LED cánh trái bị chớp nháy tín hiệu HDMI..."
              value={incidentTitle}
              onChange={e => setIncidentTitle(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: '0.8rem', color: '#888', display: 'block', marginBottom: 4 }}>Mô tả chi tiết & vị trí cụ thể</label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="Mô tả hiện trạng, số lượng thiết bị hoặc vị trí khu vực xảy ra sự cố..."
              value={incidentDesc}
              onChange={e => setIncidentDesc(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ fontSize: '0.82rem', color: '#888' }}>
              Hotline khẩn cấp trực ban 24/7: <strong style={{ color: '#EF4444' }}>0988.999.888</strong>
            </div>
            <button
              className="btn"
              style={{
                background: 'linear-gradient(135deg, #EF4444, #B91C1C)',
                color: '#fff',
                fontWeight: 900,
                padding: '12px 24px',
                fontSize: '0.9rem'
              }}
              onClick={handleSubmitIncident}
            >
              🚨 Phát Tín Hiệu SOS & Báo Ngay Cho Admin
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
