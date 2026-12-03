import React from 'react';
import { normalizeRole } from '../../utils/roleUtils';
import { 
  BarChart3, Sparkles, CheckCircle, ClipboardList, FileText, MapPin, Server, Monitor, 
  Users, Activity, Calendar, LayoutGrid, Clock, Settings, LogOut, Ticket, PlusCircle, 
  ShieldCheck, ArrowRight, Briefcase, DollarSign, UserCheck, Truck, Package, 
  Send, Star, TrendingUp, Shield, Wrench, Eye, AlertCircle, CreditCard, Wallet, ShoppingBag, AlertTriangle,
  Radio, RefreshCw, Tag, Building2, ArrowUpDown, CheckSquare, Award, Receipt, LayoutDashboard, ShieldAlert,
  MessageSquare, Bell, Landmark, FileCheck, Lock, X
} from 'lucide-react';

export default function Sidebar({ currentUser, view, setView, onLogout, mobileOpen = false, onCloseMobile }) {
  if (!currentUser) return null;

  const role = normalizeRole(currentUser.role);

  const NavSection = ({ label, children }) => (
    <div style={{ marginBottom: 16 }}>
      <div style={{ padding: '8px 20px', fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
        {label}
      </div>
      {children}
    </div>
  );

  const NavItem = ({ id, icon, label, onClick }) => (
    <div 
      className={`nav-item ${view === id ? 'active' : ''}`}
      onClick={() => {
        if (onClick) onClick();
        else setView(id);
        if (onCloseMobile) onCloseMobile();
      }}
      style={{
        padding: '10px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        fontSize: '0.88rem',
        fontWeight: view === id ? 700 : 500,
        color: view === id ? 'var(--spotlight)' : 'var(--text-body)',
        background: view === id ? 'var(--spotlight-soft)' : 'transparent',
        borderLeft: view === id ? '3px solid var(--spotlight)' : '3px solid transparent',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        margin: '2px 0'
      }}
    >
      {icon}
      <span>{label}</span>
    </div>
  );

  return (
    <div 
      className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}
      style={{
        width: 250,
        minWidth: 250,
        background: 'var(--ground)',
        borderRight: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflowY: 'auto'
      }}
    >
      {/* Sidebar Header */}
      <div 
        style={{
          padding: '20px 22px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}
      >
        <div style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          background: 'linear-gradient(135deg, var(--spotlight), #991B1B)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 10px var(--spotlight-soft)',
          flexShrink: 0
        }}>
          {/* Dong Son star geometric motif */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="#FFE3B3" strokeWidth="1.2" strokeDasharray="2,2"/>
            <polygon points="12,4 14,10 20,12 14,14 12,20 10,14 4,12 10,10" fill="#FFF8E7"/>
            <circle cx="12" cy="12" r="2.5" fill="#991B1B"/>
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 900, fontSize: '1.25rem', color: 'var(--text-headline)', letterSpacing: '-0.02em' }}>
              Lu<span style={{ color: 'var(--spotlight)' }}>mina</span>
            </span>
            <span style={{
              fontSize: '0.62rem',
              fontWeight: 800,
              padding: '1px 6px',
              borderRadius: 4,
              background: 'var(--lacquer-red-soft)',
              color: 'var(--lacquer-red)',
              border: '1px solid rgba(220,38,38,0.2)'
            }}>
              VN
            </span>
          </div>
          <div style={{ fontSize: '0.66rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            Event Management System
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            className="sidebar-close-mobile"
            onClick={onCloseMobile}
            aria-label="Đóng menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation Items grouped by Role */}
      <div style={{ padding: '12px 0', flex: 1 }}>
        {/* ── EXECUTIVE (Ban Điều Hành C-Level / General Manager) ── */}
        {role === 'EXECUTIVE' && (
          <>
            <NavSection label="Executive Command Center">
              <NavItem id="dashboard" icon={<TrendingUp size={18} />} label="Executive Dashboard & P&L" />
              <NavItem id="approvals" icon={<CheckCircle size={18} />} label="Phê Duyệt Vượt Hạn Mức" />
              <NavItem id="ai-insights" icon={<Sparkles size={18} />} label="AI Executive Insights" />
              <NavItem id="event-brain" icon={<Sparkles size={18} />} label="Event Brain (EOS)" />
            </NavSection>

            <NavSection label="Giám Sát Cấp Cao">
              <NavItem id="contracts" icon={<FileText size={18} />} label="Hợp Đồng Lớn & Báo Giá" />
              <NavItem id="incidents" icon={<AlertTriangle size={18} />} label="Quỹ Khẩn Cấp & Incident" />
            </NavSection>
          </>
        )}

        {/* ── SYSTEM ADMIN (Quản trị hệ thống — ONLY accounts/RBAC) ── */}
        {role === 'ADMIN' && (
          <>
            <NavSection label="Quản Trị Hệ Thống & Technical">
              <NavItem id="accounts" icon={<Shield size={18} />} label="Quản Lý Tài Khoản & RBAC" />
              <NavItem id="master-data" icon={<Server size={18} />} label="Cấu Hình Master Data" />
              <NavItem id="audit-log" icon={<Activity size={18} />} label="Audit Log & Giám Sát" />
            </NavSection>
          </>
        )}

        {/* ── QUẢN LÝ (MANAGER / BUSINESS ADMINISTRATOR — GỘP CHUNG VAI TRÒ DUY NHẤT) ── */}
        {(role === 'BUSINESS_ADMINISTRATOR' || role === 'MANAGER') && (
          <>
            <NavSection label="1. Xét Duyệt & Điều Hành Sự Kiện">
              <NavItem id="dashboard" icon={<BarChart3 size={18} />} label="Tổng quan & AI Insights" />
              <NavItem id="approvals" icon={<CheckCircle size={18} />} label="Hàng chờ duyệt tập trung" />
              <NavItem id="event-proposals" icon={<ClipboardList size={18} />} label="Duyệt kế hoạch sự kiện" />
              <NavItem id="quotations-margin" icon={<DollarSign size={18} />} label="Duyệt đơn mua & Báo giá" />
              <NavItem id="rfq-approvals" icon={<ShieldCheck size={18} />} label="Duyệt thanh toán nhà cung cấp" />
              <NavItem id="event-closure" icon={<Lock size={18} />} label="Quyết toán & Đóng sự kiện (QL-11)" />
            </NavSection>

            <NavSection label="2. Quản Trị Danh Mục & Cấu Hình">
              <NavItem id="locations" icon={<MapPin size={18} />} label="Danh mục địa điểm trần vé" />
              <NavItem id="services" icon={<Server size={18} />} label="Danh mục thiết bị & dịch vụ" />
              <NavItem id="tech-pricing" icon={<Monitor size={18} />} label="Bảng giá kỹ thuật TechPriceList" />
              <NavItem id="supplier-eval" icon={<Building2 size={18} />} label="Quản lý hồ sơ nhà cung cấp" />
              <NavItem id="holiday-params" icon={<Calendar size={18} />} label="Ngày lễ VN & Cấu hình tham số" />
            </NavSection>

            <NavSection label="3. Khách Hàng, Hợp Đồng & Nhân Sự">
              <NavItem id="contracts" icon={<FileText size={18} />} label="Hồ sơ hợp đồng đối tác" />
              <NavItem id="partners" icon={<Briefcase size={18} />} label="Quản lý đối tác doanh nghiệp" />
              <NavItem id="members" icon={<Users size={18} />} label="Quản lý khách hàng" />
              <NavItem id="personnel" icon={<Users size={18} />} label="Quản lý nhân viên" />
            </NavSection>
          </>
        )}

        {/* ── ORGANIZER (Nhân viên Tổ chức) — Menu 9 mục chuẩn theo chu trình Concert thực tế ── */}
        {role === 'ORGANIZER' && (
          <>
            <NavSection label="Chu Trình Vận Hành Sự Kiện">
              {/* 1. Việc của tôi */}
              <NavItem id="dashboard" icon={<CheckSquare size={18} />} label="Việc của tôi" />

              {/* 2. Yêu cầu từ đối tác (NT-01, NT-02) */}
              <NavItem id="customer-requests" icon={<ClipboardList size={18} />} label="Yêu cầu từ đối tác" />

              {/* 3. Kế hoạch tổ chức (NT-03 đến NT-06) */}
              <NavItem id="event-plans" icon={<Calendar size={18} />} label="Kế hoạch tổ chức" />

              {/* 4. Báo giá và hợp đồng (NT-07) */}
              <NavItem id="quotations-contracts" icon={<FileText size={18} />} label="Báo giá và hợp đồng" />

              {/* 5. Giấy phép và điều kiện mở bán (NT-16, NT-17) */}
              <NavItem id="permits-readiness" icon={<ShieldCheck size={18} />} label="Giấy phép và điều kiện mở bán" />

              {/* 6. Phân công và tiến độ (NT-08) */}
              <NavItem id="assignment-progress" icon={<Users size={18} />} label="Phân công và tiến độ" />

              {/* 7. Mua sắm và nhà cung cấp (NT-09 đến NT-15) */}
              <NavItem id="procurement-suppliers" icon={<ShoppingBag size={18} />} label="Mua sắm và nhà cung cấp" />

              {/* 8. Lắp dựng và ngày diễn (NT-18, NT-19) */}
              <NavItem id="staging-event-day" icon={<Sparkles size={18} />} label="Lắp dựng và ngày diễn" />

              {/* 9. Nghiệm thu và tổng kết (NT-20) */}
              <NavItem id="handover-summary" icon={<Award size={18} />} label="Nghiệm thu và tổng kết" />
            </NavSection>
          </>
        )}

        {/* ── EMPLOYEE (Nhân viên chuyên môn nội bộ: Kỹ thuật AV, Sân khấu, Pháp lý, An ninh, Y tế, Lễ tân...) ── */}
        {role === 'EMPLOYEE' && (
          <>
            <NavSection label="Nhiệm Vụ Chuyên Trách">
              <NavItem id="my-tasks" icon={<CheckSquare size={18} />} label="Việc của tôi (Được giao)" />
              <NavItem id="my-schedule" icon={<Calendar size={18} />} label="Lịch ca & Sự kiện tham gia" />
              <NavItem id="my-reports" icon={<Award size={18} />} label="Báo cáo tiến độ & Nghiệm thu" />
              <NavItem id="requests" icon={<ClipboardList size={18} />} label="Gửi đề xuất & Nghỉ phép" />
            </NavSection>

            <NavSection label="Thao Tác Hiện Trường">
              <NavItem id="face-checkin" icon={<UserCheck size={18} />} label="Điểm danh hiện trường" />
              <NavItem id="scanner" icon={<Ticket size={18} />} label="Soát vé QR / Face Check-in" />
            </NavSection>
          </>
        )}

        {/* ── SALES STAFF (Nhân viên bán vé) ── */}
        {role === 'SALES' && (
          <>
            <NavSection label="Đăng Bài & Lịch Bán Vé">
              <NavItem id="ticket-schedule" icon={<Calendar size={18} />} label="Lịch đăng bán vé" />
              <NavItem id="ticket-publish" icon={<Tag size={18} />} label="Đăng bài bán vé" />
            </NavSection>

            <NavSection label="Quản Lý & Bán Vé">
              <NavItem id="ticket-management" icon={<Ticket size={18} />} label="Quản lý vé & Điều chỉnh" />
              <NavItem id="b2b-bulk-tickets" icon={<Users size={18} />} label="Bán vé đoàn B2B" />
            </NavSection>

            <NavSection label="Thao Tác Hiện Trường">
              <NavItem id="face-checkin" icon={<UserCheck size={18} />} label="Điểm danh khuôn mặt" />
            </NavSection>
          </>
        )}

        {/* ── ACCOUNTANT (Nhân viên kế toán: 6 Chức năng liên kết đa vai trò) ── */}
        {role === 'ACCOUNTANT' && (
          <>
            <NavSection label="Chu Trình Kế Toán (6 Chức Năng)">
              <NavItem id="dashboard" icon={<BarChart3 size={18} />} label="1. Tổng quan & Cảnh báo" />
              <NavItem id="deposit-confirm" icon={<CheckCircle size={18} />} label="2. Thu tiền hợp đồng & Cọc" />
              <NavItem id="expenditures" icon={<CreditCard size={18} />} label="3. Chi tiền, NCC & Tạm ứng" />
              <NavItem id="bank-accounts" icon={<Wallet size={18} />} label="• Xác nhận TK Ngân Hàng NCC" />
              <NavItem id="ticket-settlement" icon={<FileText size={18} />} label="4. Vé & Thu hộ đối tác" />
              <NavItem id="sepay-model-a" icon={<CreditCard size={18} />} label="• Cổng SePay (Mô Hình A)" />
              <NavItem id="payroll" icon={<Users size={18} />} label="5. Tính lương & Trả công NV" />
              <NavItem id="final-settlement" icon={<Award size={18} />} label="6. Quyết toán sự kiện (P&L)" />
            </NavSection>

            <NavSection label="Tiện Ích Hiện Trường">
              <NavItem id="event-brain" icon={<Sparkles size={18} />} label="Hồ sơ Event Brain" />
              <NavItem id="face-checkin" icon={<UserCheck size={18} />} label="Chấm công khuôn mặt AI" />
            </NavSection>
          </>
        )}

        {/* ── HR (Nhân viên nhân sự: Menu chuẩn 6 mục thuần Việt theo sự kiện) ── */}
        {role === 'HR' && (
          <>
            <NavSection label="Chu Trình Quản Lý Nhân Sự">
              <NavItem id="hr-overview" icon={<LayoutDashboard size={18} />} label="Tổng quan" />
              <NavItem id="hr-seasonal-staff" icon={<Users size={18} />} label="Nhân sự & Hồ sơ nhận việc" />
              <NavItem id="hr-shifts" icon={<Calendar size={18} />} label="Nhu cầu và xếp ca" />
              <NavItem id="hr-attendance" icon={<UserCheck size={18} />} label="Điểm danh" />
              <NavItem id="hr-timesheet-payroll" icon={<DollarSign size={18} />} label="Bảng công và tiền công" />
              <NavItem id="hr-evaluation-blacklist" icon={<ShieldAlert size={18} />} label="Đánh giá và danh sách không nhận" />
            </NavSection>
            <NavSection label="Danh Mục Quản Lý Nhân Sự & Khách Hàng">
              <NavItem id="personnel" icon={<Users size={18} />} label="Quản lý nhân viên" />
              <NavItem id="members" icon={<UserCheck size={18} />} label="Quản lý khách hàng" />
              <NavItem id="partners" icon={<Briefcase size={18} />} label="Quản lý đối tác doanh nghiệp" />
            </NavSection>
          </>
        )}


        {/* ── FIELD_STAFF (Nhân viên hiện trường: thời vụ & kỹ thuật) ── */}
        {(role === 'FIELD_STAFF' || role === 'COLLABORATOR' || role === 'SEASONAL_STAFF') && (
          <>
            <NavSection label="Nhân viên hiện trường">
              <NavItem id="onboarding" icon={<UserCheck size={18} />} label="Hồ sơ nhận việc & Face ID" />
              <NavItem id="shifts" icon={<Calendar size={18} />} label="Lịch ca của tôi" />
              <NavItem id="attendance" icon={<ShieldCheck size={18} />} label="Điểm danh hiện trường" />
              <NavItem id="timesheet" icon={<DollarSign size={18} />} label="Bảng công & Tiền công" />
            </NavSection>
          </>
        )}

        {/* ── EVENT_COORDINATOR (Điều phối viên sự kiện) ── */}
        {role === 'EVENT_COORDINATOR' && (
          <>
            <NavSection label="Điều Phối Mua Sắm RFQ">
              <NavItem id="rfq-list" icon={<ClipboardList size={18} />} label="Danh Sách RFQ Sự Kiện" />
              <NavItem id="comparison" icon={<BarChart3 size={18} />} label="Bảng So Sánh Báo Giá" />
            </NavSection>

            <NavSection label="Quản Lý Nhà Cung Cấp">
              <NavItem id="suppliers" icon={<Building2 size={18} />} label="Danh Bạ Nhà Cung Cấp" />
              <NavItem id="review" icon={<Star size={18} />} label="Đánh Giá Sau Sự Kiện" />
            </NavSection>
          </>
        )}

        {/* ── SUPPLIER (Cổng Nhà Cung Cấp) ── */}
        {role === 'SUPPLIER' && (
          <>
            <NavSection label="Nghiệp Vụ Nhà Cung Cấp">
              <NavItem id="overview" icon={<LayoutDashboard size={18} />} label="Tổng Quan & Việc Cần Làm" />
              <NavItem id="catalog" icon={<Package size={18} />} label="Danh Mục Sân & Thiết Bị Cung Ứng" />
              <NavItem id="rfqs" icon={<FileText size={18} />} label="Yêu Cầu Báo Giá (RFQ)" />
              <NavItem id="orders" icon={<Truck size={18} />} label="Theo Dõi Đơn Hàng & Bàn Giao" />
              <NavItem id="contracts" icon={<FileCheck size={18} />} label="Hợp Đồng & Ký Số Điện Tử" />
              <NavItem id="invoices" icon={<Receipt size={18} />} label="Hóa Đơn & Đề Nghị Thanh Toán" />
            </NavSection>
            <NavSection label="Hồ Sơ & Tương Tác">
              <NavItem id="bank-account" icon={<Landmark size={18} />} label="Tài Khoản Ngân Hàng" />
              <NavItem id="profile" icon={<Building2 size={18} />} label="Hồ Sơ Doanh Nghiệp" />
              <NavItem id="qa" icon={<MessageSquare size={18} />} label="Hỏi Đáp Làm Rõ RFQ" />
              <NavItem id="notifications" icon={<Bell size={18} />} label="Thông Báo Hệ Thống" />
            </NavSection>
          </>
        )}








        {/* ── MEMBER (Khách hàng thành viên) ── */}
        {role === 'MEMBER' && (
          <NavSection label="Dịch Vụ Khách Hàng">
            <NavItem id="dashboard" icon={<Ticket size={18} />} label="Tủ Vé & Thanh Toán Trực Tuyến" />
            <NavItem id="invitations" icon={<Users size={18} />} label="Thư Mời & Phản Hồi RSVP" />
            <NavItem id="explore" icon={<ShoppingBag size={18} />} label="Khám Phá & Mua Vé Sự Kiện" onClick={() => setView('discovery')} />
          </NavSection>
        )}

        {/* ── PARTNER (Đối tác B2B Client / Thuê Tổ Chức) ── */}
        {role === 'PARTNER' && (
          <>
            <NavSection label="Cổng Đối Tác B2B">
              <NavItem id="dashboard" icon={<Briefcase size={18} />} label="1. Tổng Quan Việc Cần Làm" />
              <NavItem id="my-events" icon={<Calendar size={18} />} label="Sự Kiện Của Tôi (Lịch Sử)" />
              <NavItem id="ai-create-request" icon={<Sparkles size={18} />} label="2. Tạo Yêu Cầu (AI RFP)" />
              <NavItem id="quotations" icon={<FileText size={18} />} label="3. Báo Giá & 3 Phương Án" />
              <NavItem id="contracts" icon={<ShieldCheck size={18} />} label="4. Hợp Đồng & Thanh Toán" />
            </NavSection>

            <NavSection label="Vận Hành & Giám Sát">
              <NavItem id="milestones" icon={<Activity size={18} />} label="5. Tiến Độ & Duyệt Mốc" />
              <NavItem id="change-requests" icon={<RefreshCw size={18} />} label="6. Yêu Cầu Đổi & Báo Sự Cố" />
              <NavItem id="live-event-day" icon={<Radio size={18} />} label="7. Trực Tiếp Ngày Sự Kiện" />
              <NavItem id="seating" icon={<LayoutGrid size={18} />} label="Sơ Đồ Xếp Bàn Tiệc" />
              <NavItem id="rundown" icon={<Clock size={18} />} label="Live Rundown & Checklist" />
            </NavSection>

            <NavSection label="Tài Chính & Nghiệm Thu">
              <NavItem id="payment-account" icon={<Landmark size={18} />} label="Tài khoản nhận tiền vé" />
              <NavItem id="revenue-settlement" icon={<TrendingUp size={18} />} label="8. Doanh Thu & Đối Soát" />
              <NavItem id="post-event-report" icon={<Star size={18} />} label="9. Tổng Kết & Đánh Giá DV" />
              <NavItem id="ai-chat" icon={<Sparkles size={18} />} label="10. Trợ Lý AI Copilot 24/7" />
            </NavSection>
          </>
        )}
      </div>

      {/* Footer Navigation */}
      <div style={{ padding: '12px 0', borderTop: '1px solid var(--border-subtle)' }}>
        <NavItem id="settings" icon={<Settings size={18} />} label="Quản Lý Tài Khoản" />
        <div 
          onClick={onLogout}
          style={{
            padding: '10px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: '0.88rem',
            fontWeight: 600,
            color: 'var(--redlight)',
            cursor: 'pointer',
            marginTop: 4
          }}
        >
          <LogOut size={18} />
          <span>Đăng Xuất</span>
        </div>
      </div>
    </div>
  );
}
