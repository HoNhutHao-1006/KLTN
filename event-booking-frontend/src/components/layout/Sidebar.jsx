import React from 'react';
import { normalizeRole } from '../../utils/roleUtils';
import {
  BarChart3, CheckCircle, ClipboardList, FileText, MapPin, Server, Monitor,
  Users, Activity, Calendar, LayoutGrid, Clock, Settings, LogOut, Ticket,
  ShieldCheck, Briefcase, DollarSign, UserCheck, Truck, Package,
  Star, TrendingUp, Shield, CreditCard, Wallet, ShoppingBag, AlertTriangle,
  Radio, RefreshCw, Tag, Building2, CheckSquare, Award, Receipt, LayoutDashboard, ShieldAlert,
  MessageSquare, Bell, Landmark, FileCheck, Lock, Cpu, LineChart, FilePlus, X
} from 'lucide-react';

export default function Sidebar({ currentUser, view, setView, onLogout, mobileOpen = false, onCloseMobile }) {
  if (!currentUser) return null;

  const role = normalizeRole(currentUser.role);

  const NavSection = ({ label, children }) => (
    <div style={{ marginTop: 16, marginBottom: 4 }}>
      <div style={{ padding: '4px 16px 6px', fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)' }}>
        {label}
      </div>
      {children}
    </div>
  );

  const NavItem = ({ id, icon, label, onClick }) => {
    const isActive = view === id;
    const styledIcon = React.isValidElement(icon)
      ? React.cloneElement(icon, { size: 16, strokeWidth: 1.5 })
      : icon;

    return (
      <div
        className={`nav-item ${isActive ? 'active' : ''}`}
        onClick={() => {
          if (onClick) onClick();
          else setView(id);
          if (onCloseMobile) onCloseMobile();
        }}
        style={{
          height: 36,
          padding: '0 12px',
          margin: '2px 8px',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: '0.88rem',
          fontWeight: isActive ? 500 : 400,
          color: isActive ? 'var(--text-headline)' : 'var(--text-secondary)',
          background: isActive ? 'var(--raised)' : 'transparent',
          cursor: 'pointer'
        }}
      >
        <span style={{ width: 18, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: isActive ? 'var(--spotlight)' : 'var(--text-muted)', flexShrink: 0 }}>
          {styledIcon}
        </span>
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
      </div>
    );
  };

  return (
    <div
      className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}
      style={{
        width: 256,
        minWidth: 256,
        background: 'var(--surface-ground)',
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
          height: 56,
          padding: '0 16px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexShrink: 0
        }}
      >
        <div style={{
          width: 28,
          height: 28,
          borderRadius: 6,
          background: 'var(--raised)',
          border: '1px solid var(--border-default)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <polygon points="12,3 14.2,9.8 21,12 14.2,14.2 12,21 9.8,14.2 3,12 9.8,9.8" fill="var(--spotlight)" />
            <circle cx="12" cy="12" r="2" fill="var(--surface-ground)" />
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: '1rem', color: 'var(--text-headline)', letterSpacing: '-0.01em' }}>
            Lumina EMS
          </span>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            className="sidebar-close-mobile"
            onClick={onCloseMobile}
            aria-label="Đóng menu"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Navigation Items grouped by Role */}
      <div style={{ padding: '4px 0 16px', flex: 1 }}>
        {/* ── EXECUTIVE ── */}
        {role === 'EXECUTIVE' && (
          <>
            <NavSection label="Điều hành cấp cao">
              <NavItem id="dashboard" icon={<TrendingUp />} label="Tổng quan & P&L" />
              <NavItem id="approvals" icon={<CheckCircle />} label="Phê duyệt vượt hạn mức" />
              <NavItem id="ai-insights" icon={<LineChart />} label="Phân tích điều hành" />
              <NavItem id="event-brain" icon={<Cpu />} label="Trung tâm dữ liệu sự kiện" />
            </NavSection>

            <NavSection label="Giám sát rủi ro">
              <NavItem id="contracts" icon={<FileText />} label="Hợp đồng lớn & Báo giá" />
              <NavItem id="incidents" icon={<AlertTriangle />} label="Quỹ khẩn cấp & Sự cố" />
            </NavSection>
          </>
        )}

        {/* ── SYSTEM ADMIN ── */}
        {role === 'ADMIN' && (
          <>
            <NavSection label="Quản trị hệ thống">
              <NavItem id="accounts" icon={<Shield />} label="Quản lý tài khoản & RBAC" />
              <NavItem id="master-data" icon={<Server />} label="Cấu hình danh mục gốc" />
              <NavItem id="audit-log" icon={<Activity />} label="Nhật ký kiểm toán" />
            </NavSection>
          </>
        )}

        {/* ── QUẢN LÝ ── */}
        {(role === 'BUSINESS_ADMINISTRATOR' || role === 'MANAGER') && (
          <>
            <NavSection label="Xét duyệt & Điều hành">
              <NavItem id="dashboard" icon={<BarChart3 />} label="Tổng quan vận hành" />
              <NavItem id="approvals" icon={<CheckCircle />} label="Hàng chờ duyệt tập trung" />
              <NavItem id="event-proposals" icon={<ClipboardList />} label="Duyệt kế hoạch sự kiện" />
              <NavItem id="quotations-margin" icon={<DollarSign />} label="Duyệt đơn mua & Báo giá" />
              <NavItem id="rfq-approvals" icon={<ShieldCheck />} label="Duyệt thanh toán NCC" />
              <NavItem id="event-closure" icon={<Lock />} label="Quyết toán & Đóng sự kiện" />
            </NavSection>

            <NavSection label="Danh mục & Cấu hình">
              <NavItem id="locations" icon={<MapPin />} label="Danh mục địa điểm trần vé" />
              <NavItem id="services" icon={<Server />} label="Danh mục thiết bị & dịch vụ" />
              <NavItem id="tech-pricing" icon={<Monitor />} label="Bảng giá kỹ thuật" />
              <NavItem id="supplier-eval" icon={<Building2 />} label="Hồ sơ nhà cung cấp" />
              <NavItem id="holiday-params" icon={<Calendar />} label="Ngày lễ & Tham số hệ thống" />
            </NavSection>

            <NavSection label="Đối tác & Nhân sự">
              <NavItem id="contracts" icon={<FileText />} label="Hồ sơ hợp đồng đối tác" />
              <NavItem id="partners" icon={<Briefcase />} label="Đối tác doanh nghiệp" />
              <NavItem id="members" icon={<Users />} label="Danh sách khách hàng" />
              <NavItem id="personnel" icon={<Users />} label="Danh sách nhân viên" />
            </NavSection>
          </>
        )}

        {/* ── ORGANIZER ── */}
        {role === 'ORGANIZER' && (
          <>
            <NavSection label="Chu trình vận hành sự kiện">
              <NavItem id="dashboard" icon={<CheckSquare />} label="Việc của tôi" />
              <NavItem id="customer-requests" icon={<ClipboardList />} label="Yêu cầu từ đối tác" />
              <NavItem id="event-plans" icon={<Calendar />} label="Kế hoạch tổ chức" />
              <NavItem id="quotations-contracts" icon={<FileText />} label="Báo giá và hợp đồng" />
              <NavItem id="permits-readiness" icon={<ShieldCheck />} label="Giấy phép & điều kiện mở bán" />
              <NavItem id="assignment-progress" icon={<Users />} label="Phân công và tiến độ" />
              <NavItem id="procurement-suppliers" icon={<ShoppingBag />} label="Mua sắm và nhà cung cấp" />
              <NavItem id="staging-event-day" icon={<Radio />} label="Lắp dựng và ngày diễn" />
              <NavItem id="handover-summary" icon={<Award />} label="Nghiệm thu và tổng kết" />
            </NavSection>
          </>
        )}

        {/* ── EMPLOYEE ── */}
        {role === 'EMPLOYEE' && (
          <>
            <NavSection label="Nhiệm vụ chuyên trách">
              <NavItem id="my-tasks" icon={<CheckSquare />} label="Việc được giao" />
              <NavItem id="my-schedule" icon={<Calendar />} label="Lịch ca & Sự kiện tham gia" />
              <NavItem id="my-reports" icon={<Award />} label="Báo cáo tiến độ & Nghiệm thu" />
              <NavItem id="requests" icon={<ClipboardList />} label="Đề xuất & Nghỉ phép" />
            </NavSection>

            <NavSection label="Thao tác hiện trường">
              <NavItem id="face-checkin" icon={<UserCheck />} label="Điểm danh hiện trường" />
              <NavItem id="scanner" icon={<Ticket />} label="Soát vé QR cổng vào" />
            </NavSection>
          </>
        )}

        {/* ── SALES STAFF ── */}
        {role === 'SALES' && (
          <>
            <NavSection label="Đăng bài & Lịch bán vé">
              <NavItem id="ticket-schedule" icon={<Calendar />} label="Lịch đăng bán vé" />
              <NavItem id="ticket-publish" icon={<Tag />} label="Đăng bài bán vé" />
            </NavSection>

            <NavSection label="Quản lý & Bán vé">
              <NavItem id="ticket-management" icon={<Ticket />} label="Quản lý vé & Điều chỉnh" />
              <NavItem id="b2b-bulk-tickets" icon={<Users />} label="Bán vé đoàn B2B" />
            </NavSection>

            <NavSection label="Thao tác hiện trường">
              <NavItem id="face-checkin" icon={<UserCheck />} label="Điểm danh khuôn mặt" />
            </NavSection>
          </>
        )}

        {/* ── ACCOUNTANT ── */}
        {role === 'ACCOUNTANT' && (
          <>
            <NavSection label="Chu trình kế toán">
              <NavItem id="dashboard" icon={<BarChart3 />} label="Tổng quan & Cảnh báo" />
              <NavItem id="deposit-confirm" icon={<CheckCircle />} label="Thu tiền hợp đồng & Cọc" />
              <NavItem id="expenditures" icon={<CreditCard />} label="Chi tiền, NCC & Tạm ứng" />
              <NavItem id="bank-accounts" icon={<Wallet />} label="Tài khoản ngân hàng NCC" />
              <NavItem id="ticket-settlement" icon={<FileText />} label="Vé & Thu hộ đối tác" />
              <NavItem id="sepay-model-a" icon={<Landmark />} label="Đối soát cổng SePay" />
              <NavItem id="payroll" icon={<Users />} label="Tính lương & Trả công" />
              <NavItem id="final-settlement" icon={<Award />} label="Quyết toán sự kiện (P&L)" />
            </NavSection>

            <NavSection label="Tiện ích nội bộ">
              <NavItem id="event-brain" icon={<Cpu />} label="Hồ sơ dữ liệu sự kiện" />
              <NavItem id="face-checkin" icon={<UserCheck />} label="Chấm công khuôn mặt" />
            </NavSection>
          </>
        )}

        {/* ── HR ── */}
        {role === 'HR' && (
          <>
            <NavSection label="Chu trình nhân sự">
              <NavItem id="hr-overview" icon={<LayoutDashboard />} label="Tổng quan nhân sự" />
              <NavItem id="hr-seasonal-staff" icon={<Users />} label="Nhân sự & Hồ sơ nhận việc" />
              <NavItem id="hr-shifts" icon={<Calendar />} label="Nhu cầu và xếp ca" />
              <NavItem id="hr-attendance" icon={<UserCheck />} label="Điểm danh ca trực" />
              <NavItem id="hr-timesheet-payroll" icon={<DollarSign />} label="Bảng công và tiền công" />
              <NavItem id="hr-evaluation-blacklist" icon={<ShieldAlert />} label="Đánh giá & Danh sách hạn chế" />
            </NavSection>
            <NavSection label="Danh mục quản lý">
              <NavItem id="personnel" icon={<Users />} label="Quản lý nhân viên" />
              <NavItem id="members" icon={<UserCheck />} label="Quản lý khách hàng" />
              <NavItem id="partners" icon={<Briefcase />} label="Đối tác doanh nghiệp" />
            </NavSection>
          </>
        )}

        {/* ── FIELD_STAFF ── */}
        {(role === 'FIELD_STAFF' || role === 'COLLABORATOR' || role === 'SEASONAL_STAFF') && (
          <>
            <NavSection label="Nhân viên hiện trường">
              <NavItem id="onboarding" icon={<UserCheck />} label="Hồ sơ nhận việc & Khuôn mặt" />
              <NavItem id="shifts" icon={<Calendar />} label="Lịch ca của tôi" />
              <NavItem id="attendance" icon={<ShieldCheck />} label="Điểm danh hiện trường" />
              <NavItem id="timesheet" icon={<DollarSign />} label="Bảng công & Tiền công" />
            </NavSection>
          </>
        )}

        {/* ── EVENT_COORDINATOR ── */}
        {role === 'EVENT_COORDINATOR' && (
          <>
            <NavSection label="Điều phối mua sắm RFQ">
              <NavItem id="rfq-list" icon={<ClipboardList />} label="Danh sách RFQ sự kiện" />
              <NavItem id="comparison" icon={<BarChart3 />} label="Bảng so sánh báo giá" />
            </NavSection>

            <NavSection label="Quản lý nhà cung cấp">
              <NavItem id="suppliers" icon={<Building2 />} label="Danh bạ nhà cung cấp" />
              <NavItem id="review" icon={<Star />} label="Đánh giá sau sự kiện" />
            </NavSection>
          </>
        )}

        {/* ── SUPPLIER ── */}
        {role === 'SUPPLIER' && (
          <>
            <NavSection label="Nghiệp vụ nhà cung cấp">
              <NavItem id="overview" icon={<LayoutDashboard />} label="Tổng quan & Việc cần làm" />
              <NavItem id="catalog" icon={<Package />} label="Danh mục sân & thiết bị" />
              <NavItem id="rfqs" icon={<FileText />} label="Yêu cầu báo giá (RFQ)" />
              <NavItem id="orders" icon={<Truck />} label="Theo dõi đơn hàng & Bàn giao" />
              <NavItem id="contracts" icon={<FileCheck />} label="Hợp đồng & Ký số điện tử" />
              <NavItem id="invoices" icon={<Receipt />} label="Hóa đơn & Đề nghị thanh toán" />
            </NavSection>
            <NavSection label="Hồ sơ & Tương tác">
              <NavItem id="bank-account" icon={<Landmark />} label="Tài khoản ngân hàng" />
              <NavItem id="profile" icon={<Building2 />} label="Hồ sơ doanh nghiệp" />
              <NavItem id="qa" icon={<MessageSquare />} label="Làm rõ hồ sơ RFQ" />
              <NavItem id="notifications" icon={<Bell />} label="Thông báo hệ thống" />
            </NavSection>
          </>
        )}

        {/* ── MEMBER ── */}
        {role === 'MEMBER' && (
          <NavSection label="Dịch vụ khách hàng">
            <NavItem id="dashboard" icon={<Ticket />} label="Tủ vé & Thanh toán" />
            <NavItem id="invitations" icon={<Users />} label="Thư mời & Phản hồi RSVP" />
            <NavItem id="explore" icon={<ShoppingBag />} label="Khám phá & Mua vé" onClick={() => setView('discovery')} />
          </NavSection>
        )}

        {/* ── PARTNER ── */}
        {role === 'PARTNER' && (
          <>
            <NavSection label="Cổng đối tác B2B">
              <NavItem id="dashboard" icon={<Briefcase />} label="Tổng quan việc cần làm" />
              <NavItem id="my-events" icon={<Calendar />} label="Sự kiện của tôi" />
              <NavItem id="ai-create-request" icon={<FilePlus />} label="Tạo yêu cầu tổ chức" />
              <NavItem id="quotations" icon={<FileText />} label="Báo giá & 3 phương án" />
              <NavItem id="contracts" icon={<ShieldCheck />} label="Hợp đồng & Thanh toán" />
            </NavSection>

            <NavSection label="Vận hành & Giám sát">
              <NavItem id="milestones" icon={<Activity />} label="Tiến độ & Duyệt mốc" />
              <NavItem id="change-requests" icon={<RefreshCw />} label="Yêu cầu đổi & Báo sự cố" />
              <NavItem id="live-event-day" icon={<Radio />} label="Trực tiếp ngày sự kiện" />
              <NavItem id="seating" icon={<LayoutGrid />} label="Sơ đồ xếp bàn khách" />
              <NavItem id="rundown" icon={<Clock />} label="Kịch bản & Danh mục kiểm tra" />
            </NavSection>

            <NavSection label="Tài chính & Nghiệm thu">
              <NavItem id="payment-account" icon={<Landmark />} label="Tài khoản nhận tiền vé" />
              <NavItem id="revenue-settlement" icon={<TrendingUp />} label="Doanh thu & Đối soát" />
              <NavItem id="post-event-report" icon={<Star />} label="Tổng kết & Đánh giá" />
              <NavItem id="ai-chat" icon={<MessageSquare />} label="Trợ lý tra cứu B2B" />
            </NavSection>
          </>
        )}
      </div>

      {/* Footer Navigation */}
      <div style={{ padding: '8px 0 12px', borderTop: '1px solid var(--border-subtle)' }}>
        <NavItem id="settings" icon={<Settings />} label="Quản lý tài khoản" />
        <div
          onClick={onLogout}
          style={{
            height: 36,
            padding: '0 12px',
            margin: '2px 8px',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: '0.88rem',
            fontWeight: 500,
            color: 'var(--redlight)',
            cursor: 'pointer'
          }}
        >
          <span style={{ width: 18, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <LogOut size={16} strokeWidth={1.5} />
          </span>
          <span>Đăng xuất</span>
        </div>
      </div>
    </div>
  );
}
