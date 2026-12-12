import React, { useState } from 'react';
import LuminaBrand from '../../components/common/LuminaBrand';
import {
  X, MapPin, Building2, Phone, Mail, Award, Users, ShieldCheck,
  Cpu, CheckCircle2, Compass, Layers, FileText, Lock, Ticket, CreditCard
} from 'lucide-react';

export default function AboutCompanyModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'tech' | 'security' | 'team'

  if (!isOpen) return null;

  const tabs = [
    { id: 'overview', label: 'Tổng quan nền tảng', icon: Compass },
    { id: 'tech', label: 'Kiến trúc & Công nghệ', icon: Cpu },
    { id: 'security', label: 'Bảo mật & Quy tắc kiểm soát', icon: ShieldCheck },
    { id: 'team', label: 'Nhóm thực hiện & Liên hệ', icon: Users }
  ];

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(10, 11, 13, 0.72)',
        backdropFilter: 'blur(6px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px'
      }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--ground)',
          border: '1px solid var(--border-default)',
          borderRadius: 16,
          maxWidth: 960,
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: 'var(--shadow-modal)',
          position: 'relative',
          color: 'var(--text-body)',
          padding: 0
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ"
          style={{
            position: 'absolute',
            top: 20,
            right: 20,
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'var(--raised)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
            transition: 'background-color 140ms ease, color 140ms ease'
          }}
        >
          <X size={18} strokeWidth={1.5} />
        </button>

        {/* Header */}
        <div
          style={{
            padding: '28px 32px 20px',
            background: 'var(--ground)',
            borderBottom: '1px solid var(--border-subtle)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, marginBottom: 14, paddingRight: 44 }}>
            <LuminaBrand size="lg" showSubtitle={true} />
            <div style={{ fontSize: '0.76rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              Hồ sơ hệ thống · Khóa luận tốt nghiệp Hệ thống Thông tin
            </div>
          </div>

          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.65rem',
              fontWeight: 600,
              margin: '0 0 8px',
              letterSpacing: '-0.01em',
              color: 'var(--text-headline)'
            }}
          >
            Lumina EMS — Hệ thống quản lý tổ chức đại nhạc hội & đặt vé trực tuyến
          </h2>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: '0 0 20px', maxWidth: 780, lineHeight: 1.65 }}>
            Nền tảng Web hợp nhất phục vụ toàn bộ vòng đời sự kiện âm nhạc từ tiếp nhận yêu cầu đối tác B2B, đấu thầu thiết bị nhà cung cấp, phân ca và chấm công nhận diện khuôn mặt hiện trường đến mở bán sơ đồ ghế 3D và quyết toán tài chính.
          </p>

          {/* Segmented Navigation Tabs */}
          <div
            style={{
              display: 'inline-flex',
              gap: 4,
              padding: 4,
              borderRadius: 10,
              background: 'var(--canvas)',
              border: '1px solid var(--border-subtle)',
              flexWrap: 'wrap'
            }}
          >
            {tabs.map((tab) => {
              const IconComp = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 14px',
                    borderRadius: 6,
                    fontSize: '0.84rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    border: active ? '1px solid var(--border-default)' : '1px solid transparent',
                    background: active ? 'var(--ground)' : 'transparent',
                    color: active ? 'var(--text-headline)' : 'var(--text-secondary)',
                    transition: 'background-color 140ms ease, color 140ms ease'
                  }}
                >
                  <IconComp size={15} strokeWidth={1.5} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '28px 32px' }}>
          {/* TAB 1: TỔNG QUAN */}
          {activeTab === 'overview' && (
            <div>
              {/* 4 Compact Stat Cards (Numbers only, tabular figures) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
                {[
                  { num: '10', label: 'Vai trò phân quyền RBAC', sub: 'Khán giả, B2B, NCC & 7 vai trò nội bộ' },
                  { num: '92', label: 'Lược đồ dữ liệu Mongoose', sub: 'Lưu trữ xuyên suốt vòng đời sự kiện' },
                  { num: '10:00', label: 'Khóa giữ chỗ nguyên tử', sub: 'Tự động thu hồi vé quá hạn mỗi 60 giây' },
                  { num: '128-D', label: 'Vector khuôn mặt hiện trường', sub: 'Trích xuất trực tiếp trên trình duyệt' }
                ].map((stat, i) => (
                  <div
                    key={i}
                    style={{
                      background: 'var(--canvas)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 12,
                      padding: '18px 20px'
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 6 }}>{stat.label}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', fontSize: '1.65rem', fontWeight: 600, color: 'var(--text-headline)', lineHeight: 1.15 }}>
                      {stat.num}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 6 }}>{stat.sub}</div>
                  </div>
                ))}
              </div>

              {/* Scope description */}
              <div
                style={{
                  background: 'var(--canvas)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  padding: '20px 24px',
                  marginBottom: 24
                }}
              >
                <h3 style={{ margin: '0 0 8px', fontSize: '1.02rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                  Mục tiêu giải quyết bài toán thực tiễn
                </h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.65 }}>
                  Lumina EMS khắc phục tình trạng phân mảnh công cụ trong tổ chức sự kiện truyền thống bằng cách gom bốn không gian tác nghiệp (Khán giả mua vé B2C, Đối tác thuê sự kiện B2B, Nhà cung cấp thiết bị và Đội ngũ điều hành – kế toán – hiện trường) vào một cơ sở dữ liệu tập trung, đảm bảo đồng bộ kho vé theo thời gian thực và minh bạch hóa sổ cái thu chi.
                </p>
              </div>

              {/* 4 Core Pillars */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
                {[
                  {
                    icon: Layers,
                    title: 'Chu trình B2B & Mua sắm P2P',
                    desc: 'Thẩm định yêu cầu, lập 3 phương án báo giá sơ bộ từ TechPriceList, đấu thầu RFQ nhà cung cấp độc lập và theo dõi mốc nghiệm thu.'
                  },
                  {
                    icon: Ticket,
                    title: 'Phòng vé 3D & Vé QR động',
                    desc: 'Trực quan hóa sơ đồ khán đài bằng Three.js, giữ ghế tạm thời 10 phút đồng bộ qua Socket.IO và phát hành vé QR xoay vòng TOTP.'
                  },
                  {
                    icon: CreditCard,
                    title: 'Đối soát tự động VietQR SePay',
                    desc: 'Tự động nhận diện biến động số dư theo mã định danh giao dịch, gạch nợ tiền cọc hợp đồng và đơn vé trên sổ cái bất biến LedgerEntry.'
                  },
                  {
                    icon: Users,
                    title: 'Nhân sự phân ca & Khuôn mặt',
                    desc: 'Xếp ca kiểm tra chống trùng lịch tự động, chấm công nhận diện khuôn mặt tại sân bãi theo đúng khung giờ ca trực và kết chuyển bảng lương.'
                  }
                ].map((pillar, idx) => {
                  const IconComp = pillar.icon;
                  return (
                    <div
                      key={idx}
                      style={{
                        background: 'var(--canvas)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 12,
                        padding: 20
                      }}
                    >
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', marginBottom: 12 }}>
                        <IconComp size={16} strokeWidth={1.5} />
                      </div>
                      <h4 style={{ margin: '0 0 6px', fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-headline)' }}>{pillar.title}</h4>
                      <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{pillar.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: KIẾN TRÚC & CÔNG NGHỆ */}
          {activeTab === 'tech' && (
            <div>
              <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 12 }}>
                1. Nền tảng kỹ thuật & hạ tầng phần mềm
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 16, marginBottom: 28 }}>
                {[
                  {
                    tag: 'Frontend SPA',
                    title: 'React 19.2, Vite 8.0 & Three.js',
                    desc: 'Giao diện đáp ứng đa vai trò kết hợp Apollo Client 4.1, dựng không gian sân khấu và khán đài 3D tương tác bằng React Three Fiber.'
                  },
                  {
                    tag: 'Backend & Realtime',
                    title: 'Node.js 22, Express & Apollo GraphQL',
                    desc: 'Máy chủ hợp nhất cổng truy vấn kiểu tĩnh /graphql, điểm cuối RESTful Webhook và 22 kênh sự kiện thời gian thực qua Socket.IO 4.8.'
                  },
                  {
                    tag: 'Cơ sở dữ liệu',
                    title: 'MongoDB 8.0 & Mongoose 9.5',
                    desc: 'Mô hình hóa 92 lược đồ nghiệp vụ, kiểm soát khóa giữ vé nguyên tử findOneAndUpdate và tiến trình đối soát nền chu kỳ 60 giây.'
                  },
                  {
                    tag: 'Sinh trắc học trình duyệt',
                    title: 'face-api.js (TensorFlow.js WebGL)',
                    desc: 'Tải trọng số mạng nơ-ron trực tiếp trên trình duyệt thiết bị hiện trường từ thư mục /models mà không cần gửi ảnh sinh trắc thô lên đám mây.'
                  },
                  {
                    tag: 'Thanh toán tự động',
                    title: 'VietQR động & SePay Webhook',
                    desc: 'Sinh mã QR thanh toán gắn mã đơn LMN..., xác thực Webhook chống cộng trùng giao dịch và hạch toán 3 mô hình bán vé A/B/C.'
                  },
                  {
                    tag: 'Trí tuệ nhân tạo',
                    title: 'Google Gemini API & B2B Copilot',
                    desc: 'Bóc tách yêu cầu sự kiện ngôn ngữ tự nhiên, đánh giá rủi ro kế hoạch chi tiết và vận hành 13 công cụ tra cứu số liệu cô lập theo tổ chức.'
                  }
                ].map((t, i) => (
                  <div
                    key={i}
                    style={{
                      background: 'var(--canvas)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 12,
                      padding: 20
                    }}
                  >
                    <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--spotlight)', marginBottom: 6 }}>
                      {t.tag}
                    </div>
                    <h4 style={{ margin: '0 0 8px', fontSize: '0.96rem', fontWeight: 600, color: 'var(--text-headline)' }}>{t.title}</h4>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{t.desc}</p>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 12 }}>
                2. Các thuật toán cốt lõi đã triển khai
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 16 }}>
                {[
                  {
                    code: 'SSD MobileNet V1 · ResNet-34 · Euclidean L2 & EAR',
                    title: 'Nhận diện khuôn mặt 128 chiều & Chống ảnh tĩnh',
                    desc: 'Định vị hộp giới hạn khuôn mặt bằng SSD MobileNet V1, đo tỷ lệ mở mắt EAR trên 68 điểm mốc để kiểm tra chớp mắt thực thể sống, trích xuất vector 128 chiều qua ResNet-34 và tính khoảng cách Euclid L2 (ngưỡng khớp >= 89%).'
                  },
                  {
                    code: 'Haversine Great-Circle Distance',
                    title: 'Khoảng cách mặt cầu kiểm soát vùng chấm công GPS',
                    desc: 'Áp dụng công thức lượng giác cầu Haversine tính khoảng cách thực tế (mét) giữa tọa độ GPS của nhân sự hiện trường và tâm sân bãi sự kiện để xác thực vị trí điểm danh hợp lệ.'
                  },
                  {
                    code: 'TOTP (RFC 6238 · HMAC-SHA1)',
                    title: 'Sinh mã vé điện tử QR động xoay vòng theo thời gian',
                    desc: 'Kết hợp khóa bí mật riêng của từng vé (qrSecret) với cửa sổ thời gian hiện hành để tạo mã xác thực một lần tự động thay đổi định kỳ, chống chụp ảnh màn hình dùng lại vé tại cổng soát vé.'
                  },
                  {
                    code: 'Atomic CAS (OCC) & Idempotent TTL Reconciler',
                    title: 'Khóa giữ ghế nguyên tử 10 phút chống tranh chấp',
                    desc: 'Thực thi cập nhật nguyên tử có điều kiện trạng thái (Compare-And-Swap) ngăn hai khán giả khóa trùng một ghế cùng thời điểm, kết hợp tiến trình quét nền chu kỳ 60 giây thu hồi vé quá hạn không cộng trùng kho.'
                  },
                  {
                    code: 'Interval Overlap & Heuristic Constraint Solver',
                    title: 'Kiểm tra xung đột lịch ca & Phân bổ nguồn lực',
                    desc: 'Kiểm định giao nhau đoạn thời gian (startA < endB && startB < endA) kèm khoảng nghỉ tối thiểu khi xếp ca trực, kết hợp bộ giải ràng buộc heuristic tối ưu phân bổ kỹ thuật viên và thiết bị giữa các sự kiện.'
                  },
                  {
                    code: 'Bcrypt Salt Hash · HMAC-SHA256 · Idempotency Key',
                    title: 'Mã hóa xác thực & Chống cộng trùng sổ cái thanh toán',
                    desc: 'Băm mật khẩu một chiều có muối bằng Bcrypt, ký xác thực phiên JWT bằng HMAC-SHA256 và đối chiếu khóa giao dịch bất biến trên luồng SePay Webhook trước khi ghi sổ cái chỉ thêm mới LedgerEntry.'
                  }
                ].map((alg, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: 'var(--canvas)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 12,
                      padding: 20
                    }}
                  >
                    <div style={{ fontSize: '0.73rem', fontFamily: 'var(--font-mono)', color: 'var(--spotlight)', marginBottom: 6 }}>
                      {alg.code}
                    </div>
                    <h4 style={{ margin: '0 0 8px', fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-headline)' }}>{alg.title}</h4>
                    <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{alg.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: BẢO MẬT & QUY TẮC */}
          {activeTab === 'security' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 16 }}>
              {[
                {
                  icon: Lock,
                  title: 'Xác thực JWT & Phân quyền RBAC máy chủ',
                  desc: 'Mật khẩu băm bcrypt, phiên đăng nhập ký JWT và chuẩn hóa 10 vai trò trực tiếp từ hồ sơ tài khoản trên máy chủ qua middleware authGuard.js.'
                },
                {
                  icon: CheckCircle2,
                  title: 'Nguyên tắc kiểm soát 4 mắt (Segregation of Duties)',
                  desc: 'Chặn người lập kế hoạch, đơn mua hàng hoặc đề nghị thanh toán tự phê duyệt chính chứng từ do mình khởi tạo (enforceNotCreator, enforceManagerOnly).'
                },
                {
                  icon: FileText,
                  title: 'Nhật ký kiểm toán bắt buộc (AuditLog)',
                  desc: 'Mọi quyết định phê duyệt, từ chối hoặc chuyển trạng thái đều bắt buộc kèm lý do; tự động hủy thao tác nếu không ghi được vết kiểm toán.'
                },
                {
                  icon: Building2,
                  title: 'Cô lập dữ liệu đối tác & nhà cung cấp',
                  desc: 'Chặn truy cập chéo báo giá mời thầu RFQ giữa các nhà cung cấp (enforceSupplierOwnership) và giới hạn phạm vi công cụ AI theo tổ chức đăng nhập.'
                }
              ].map((sec, idx) => {
                const IconComp = sec.icon;
                return (
                  <div
                    key={idx}
                    style={{
                      background: 'var(--canvas)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 12,
                      padding: 20
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', marginBottom: 12 }}>
                      <IconComp size={16} strokeWidth={1.5} />
                    </div>
                    <h4 style={{ margin: '0 0 6px', fontSize: '0.96rem', fontWeight: 600, color: 'var(--text-headline)' }}>{sec.title}</h4>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{sec.desc}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: NHÓM THỰC HIỆN & LIÊN HỆ */}
          {activeTab === 'team' && (
            <div>
              <div
                style={{
                  background: 'var(--canvas)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  padding: 24,
                  marginBottom: 16
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--ground)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--spotlight)' }}>
                    <Award size={18} strokeWidth={1.5} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Đơn vị đào tạo & hướng dẫn khoa học</div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                      Khoa Công nghệ Thông tin — Trường Đại học Công nghiệp TP. Hồ Chí Minh (IUH)
                    </h3>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                  <div style={{ background: 'var(--ground)', borderRadius: 10, padding: '16px 18px', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 4 }}>Giảng viên hướng dẫn</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>ThS. Trần Thị Kim Chi</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>Bộ môn Hệ thống Thông tin</div>
                  </div>

                  <div style={{ background: 'var(--ground)', borderRadius: 10, padding: '16px 18px', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 4 }}>Nhóm sinh viên thực hiện</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>Cao Hoàng Minh Cơ & Hồ Nhựt Hào</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>Khóa 2022 – 2026 · Ngành Hệ thống Thông tin</div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                <div style={{ background: 'var(--canvas)', borderRadius: 12, padding: '16px 18px', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <MapPin size={16} strokeWidth={1.5} style={{ color: 'var(--text-muted)', marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Địa chỉ</div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 500, color: 'var(--text-headline)', marginTop: 2 }}>12 Nguyễn Văn Bảo, Phường 4, Quận Gò Vấp, TP. Hồ Chí Minh</div>
                  </div>
                </div>

                <div style={{ background: 'var(--canvas)', borderRadius: 12, padding: '16px 18px', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <Phone size={16} strokeWidth={1.5} style={{ color: 'var(--text-muted)', marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Điện thoại hỗ trợ</div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 500, color: 'var(--text-headline)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>1900 6868</div>
                  </div>
                </div>

                <div style={{ background: 'var(--canvas)', borderRadius: 12, padding: '16px 18px', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <Mail size={16} strokeWidth={1.5} style={{ color: 'var(--text-muted)', marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Thư điện tử</div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 500, color: 'var(--text-headline)', marginTop: 2 }}>Lumina102.event@gmail.com</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div
            style={{
              marginTop: 28,
              paddingTop: 18,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Lumina EMS · Tuân thủ bảo vệ dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP
            </div>

            <button
              type="button"
              className="btn outline"
              onClick={onClose}
              style={{ borderRadius: 8, padding: '8px 16px', minHeight: 36, fontSize: '0.85rem' }}
            >
              Đóng hồ sơ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
