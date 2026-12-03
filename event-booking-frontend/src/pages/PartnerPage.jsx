import React, { useState } from 'react';
import { 
  Briefcase, FileText, Activity, Star, Sparkles, TrendingUp, 
  ShieldCheck, Radio, RefreshCw, LayoutGrid, Clock
} from 'lucide-react';

// Import 10 phân hệ chuyên biệt
import PartnerDashboard from '../features/partner/PartnerDashboard';
import PartnerAIRequestWizard from '../features/partner/PartnerAIRequestWizard';
import PartnerQuotationsView from '../features/partner/PartnerQuotationsView';
import PartnerContractsPayments from '../features/partner/PartnerContractsPayments';
import PartnerMilestonesTracker from '../features/partner/PartnerMilestonesTracker';
import PartnerChangeAndIncident from '../features/partner/PartnerChangeAndIncident';
import PartnerLiveEventDay from '../features/partner/PartnerLiveEventDay';
import PartnerRevenueSettlement from '../features/partner/PartnerRevenueSettlement';
import PartnerPostEventAudit from '../features/partner/PartnerPostEventAudit';
import PartnerFloatingAICopilot from '../features/partner/PartnerFloatingAICopilot';
import PartnerMyEventsHistory from '../features/partner/PartnerMyEventsHistory';
import PartnerPaymentAccountView from '../features/partner/PartnerPaymentAccountView';

// Các phân hệ bổ trợ hiện hữu
import SmartSeatingStudio from '../features/b2b/SmartSeatingStudio';
import LiveRundownAndChecklist from '../features/b2b/LiveRundownAndChecklist';
import SettingsPage from './SettingsPage';

export default function PartnerPage({ view, setView, currentUser, onUserUpdate }) {
  // Điều hướng nội bộ mượt mà
  const handleNavigate = (targetView) => {
    if (setView) {
      setView(targetView);
    } else {
      window.location.search = `?view=${targetView}`;
    }
  };

  const renderContent = () => {
    switch (view) {
      case 'dashboard':
        return <PartnerDashboard currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'ai-create-request':
      case 'proposals':
      case 'create-event':
        return <PartnerAIRequestWizard currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'quotations':
        return <PartnerQuotationsView currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'contracts':
        return <PartnerContractsPayments currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'my-events':
      case 'history':
      case 'events-history':
        return <PartnerMyEventsHistory currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'milestones':
      case 'event-progress':
        return <PartnerMilestonesTracker currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'change-requests':
        return <PartnerChangeAndIncident currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'live-event-day':
        return <PartnerLiveEventDay currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'seating':
      case 'smart-seating':
        return <SmartSeatingStudio currentUser={currentUser} />;

      case 'rundown':
      case 'timeline':
        return <LiveRundownAndChecklist currentUser={currentUser} />;

      case 'revenue-settlement':
      case 'my-revenue':
        return <PartnerRevenueSettlement currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'payment-account':
      case 'sepay-account':
        return <PartnerPaymentAccountView currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'post-event-report':
      case 'service-review':
        return <PartnerPostEventAudit currentUser={currentUser} onNavigate={handleNavigate} />;

      case 'ai-chat':
        return (
          <div className="curtain-reveal">
            <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Sparkles color="var(--spotlight)" size={28} /> Trợ Lý Đối Tác Lumina (Phân Tích Số Liệu &amp; Cố Vấn 24/7)
            </h2>
            <div style={{ maxWidth: 920, margin: '0 auto' }}>
              <PartnerFloatingAICopilot
                embedded
                currentUser={currentUser}
                currentView={view}
                onNavigate={handleNavigate}
              />
            </div>
          </div>
        );

      case 'company-profile':
      case 'settings':
        return <SettingsPage currentUser={currentUser} onUserUpdate={onUserUpdate} />;

      default:
        return <PartnerDashboard currentUser={currentUser} onNavigate={handleNavigate} />;
    }
  };

  return (
    <div style={{ position: 'relative', minHeight: '100%' }}>
      {/* Nội dung phân hệ đang kích hoạt */}
      {renderContent()}

      {/* Phân hệ 10: Trợ lý AI B2B Copilot nổi cố định mọi góc màn hình */}
      <PartnerFloatingAICopilot 
        currentUser={currentUser} 
        currentView={view} 
        onNavigate={handleNavigate} 
      />
    </div>
  );
}
