import React, { useState, useEffect } from 'react';
import DiscoveryHub from './features/discovery/DiscoveryHub';
import EventDetail from './features/ticketing/EventDetail';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import SystemAdminPage from './pages/SystemAdminPage';
import ExecutivePage from './pages/ExecutivePage';

import BusinessAdminPage from './pages/BusinessAdminPage';
import DepartmentManagerPage from './pages/DepartmentManagerPage';
import OrganizerPage from './pages/OrganizerPage';
import PartnerPage from './pages/PartnerPage';
import EmployeePage from './pages/EmployeePage';
import SalesPage from './pages/SalesPage';
import AccountantPage from './pages/AccountantPage';
import HRPage from './pages/HRPage';
import CollaboratorPage from './pages/CollaboratorPage';
import SeasonalStaffPage from './pages/SeasonalStaffPage';
import FieldStaffPage from './pages/FieldStaffPage';
import SupplierPage from './pages/SupplierPage';
import EventCoordinatorPage from './pages/EventCoordinatorPage';
import RsvpPage from './pages/RsvpPage';
import MemberExperience from './pages/MemberExperience';
import TicketVerifyView from './features/ticketing/TicketVerifyView';
import SettingsPage from './pages/SettingsPage';
import ErrorBoundary from './components/common/ErrorBoundary';
import LuminaNotificationContainer from './components/common/LuminaNotificationContainer';
import { ThemeProvider } from './context/ThemeContext';
import { normalizeRole } from './utils/roleUtils';
import './assets/styles/global.css';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [view, setView] = useState('tickets');
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [rsvpEventId, setRsvpEventId] = useState(null);
  const [ticketVerifyCode, setTicketVerifyCode] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('currentUser');
    if (saved) {
      try {
        const u = JSON.parse(saved);
        setCurrentUser(u);
        const r = normalizeRole(u?.role);
        if (r === 'ORGANIZER') {
          setView('dashboard');
        } else if (r === 'EMPLOYEE') {
          setView('my-tasks');
        } else if (r === 'HR') {
          setView('hr-overview');
        } else if (r === 'SUPPLIER') {
          setView('overview');
        }
      } catch (e) {
        console.error('Lỗi parse currentUser:', e);
      }
    }
    
    const params = new URLSearchParams(window.location.search);
    if (params.has('rsvp')) setRsvpEventId(params.get('rsvp'));
    if (params.has('ticket')) setTicketVerifyCode(params.get('ticket'));
  }, []);

  if (ticketVerifyCode) {
    return (
      <TicketVerifyView
        ticketCode={ticketVerifyCode}
        currentUser={currentUser}
        onClose={() => {
          setTicketVerifyCode(null);
          const url = new URL(window.location.href);
          url.searchParams.delete('ticket');
          window.history.replaceState({}, '', url.pathname + url.search);
        }}
      />
    );
  }

  if (rsvpEventId) return <RsvpPage eventId={rsvpEventId} />;

  const handleLogin = (user) => {
    setCurrentUser(user);
    localStorage.setItem('currentUser', JSON.stringify(user));
    const r = normalizeRole(user?.role);
    if (r === 'MEMBER') {
      setView('tickets');
    } else if (r === 'ADMIN') {
      setView('accounts');
    } else if (r === 'HR') {
      setView('hr-overview');
    } else if (r === 'EMPLOYEE') {
      setView('my-tasks');
    } else if (r === 'SUPPLIER') {
      setView('overview');
    } else {
      setView('dashboard');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
    setView('discovery');
    setSelectedEventId(null);
  };

  const renderContent = () => {
    // 1. Nếu chưa đăng nhập: Hiển thị Khám phá hoặc Chi tiết sự kiện
    if (!currentUser) {
      if (selectedEventId) {
        return <EventDetail eventId={selectedEventId} onBack={() => setSelectedEventId(null)} currentUser={null} />;
      }
      return <DiscoveryHub currentUser={null} onLogin={handleLogin} onSelectEvent={setSelectedEventId} setView={setView} onLogout={handleLogout} />;
    }

    const role = normalizeRole(currentUser.role);

    // 2. KHÁCH HÀNG THÀNH VIÊN (MEMBER): Trải nghiệm Portal cao cấp, tự nhiên, không Sidebar quản trị
    if (role === 'MEMBER') {
      return (
        <MemberExperience
          currentUser={currentUser}
          view={view}
          setView={setView}
          selectedEventId={selectedEventId}
          setSelectedEventId={setSelectedEventId}
          onLogout={handleLogout}
          onUserUpdate={(updated) => { 
            setCurrentUser(updated); 
            localStorage.setItem('currentUser', JSON.stringify(updated)); 
          }}
        />
      );
    }

    // 2.1. NHÂN VIÊN HIỆN TRƯỜNG (FIELD_STAFF): Cổng di động chuyên biệt, chỉ thấy dữ liệu của chính mình
    if (role === 'FIELD_STAFF' || role === 'SEASONAL_STAFF' || role === 'COLLABORATOR') {
      return (
        <FieldStaffPage 
          currentUser={currentUser} 
          onLogout={handleLogout} 
        />
      );
    }

    // 3. VAI TRÒ NỘI BỘ & QUẢN TRỊ VIÊN: Bố cục Dashboard Quản Trị với Sidebar & Topbar
    return (
      <ErrorBoundary onReset={() => setView('dashboard')}>
        <div className="dashboard-layout">
          <div className={`sidebar-backdrop ${mobileSidebarOpen ? 'mobile-open' : ''}`} onClick={() => setMobileSidebarOpen(false)} />
          <Sidebar
            currentUser={currentUser}
            view={view}
            setView={setView}
            onLogout={handleLogout}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
          />
          <div className="main-content" style={{ flex: 1, overflowY: 'auto', minWidth: 0 }}>
            <Topbar
              currentUser={currentUser}
              onToggleMobileSidebar={() => setMobileSidebarOpen(v => !v)}
              onUserUpdate={(updated) => { setCurrentUser(updated); localStorage.setItem('currentUser', JSON.stringify(updated)); }}
            />
            <div className="page-wrapper">
              <ErrorBoundary onReset={() => setView('dashboard')}>
                {(view === 'settings' || view === 'company-profile') ? (
                  <SettingsPage currentUser={currentUser} onUserUpdate={(updated) => { setCurrentUser(updated); localStorage.setItem('currentUser', JSON.stringify(updated)); }} />
                ) : (
                  <>
                    {role === 'ADMIN' && <SystemAdminPage view={view} currentUser={currentUser} />}
                    {(role === 'BUSINESS_ADMINISTRATOR' || role === 'MANAGER') && <BusinessAdminPage view={view} setView={setView} currentUser={currentUser} onSelectEvent={setSelectedEventId} />}
                    {role === 'EXECUTIVE' && <ExecutivePage view={view} currentUser={currentUser} />}
                    {role === 'ORGANIZER' && <OrganizerPage view={view} setView={setView} currentUser={currentUser} onUserUpdate={(updated) => { setCurrentUser(updated); localStorage.setItem('currentUser', JSON.stringify(updated)); }} />}
                    {role === 'EVENT_COORDINATOR' && <EventCoordinatorPage view={view} currentUser={currentUser} />}
                    {role === 'SALES' && <SalesPage view={view} currentUser={currentUser} />}
                    {role === 'ACCOUNTANT' && <AccountantPage view={view} setView={setView} currentUser={currentUser} />}
                    {role === 'HR' && <HRPage view={view} currentUser={currentUser} />}
                    {role === 'SUPPLIER' && <SupplierPage view={view} setView={setView} currentUser={currentUser} />}
                    {role === 'EMPLOYEE' && <EmployeePage view={view} setView={setView} currentUser={currentUser} onUserUpdate={(updated) => { setCurrentUser(updated); localStorage.setItem('currentUser', JSON.stringify(updated)); }} />}
                    {role === 'PARTNER' && <PartnerPage view={view} setView={setView} currentUser={currentUser} onUserUpdate={(updated) => { setCurrentUser(updated); localStorage.setItem('currentUser', JSON.stringify(updated)); }} />}
                  </>
                )}
              </ErrorBoundary>
            </div>
          </div>
        </div>
      </ErrorBoundary>
    );
  };

  return (
    <ThemeProvider>
      <div className="app-container" style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
        {renderContent()}
        <LuminaNotificationContainer />
      </div>
    </ThemeProvider>
  );
}
