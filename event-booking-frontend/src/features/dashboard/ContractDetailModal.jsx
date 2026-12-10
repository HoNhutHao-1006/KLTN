import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { X, FileText, ClipboardList, CheckSquare, FileCheck, CreditCard, Printer } from 'lucide-react';
import { ServiceContract, ContractAppendix, AcceptanceReport, LiquidationReport, PaymentRequest } from './ContractDocuments';

const TABS = [
  { key: 'contract', label: 'Hợp đồng dịch vụ', icon: FileText, color: 'var(--daylight)' },
  { key: 'appendix', label: 'Phụ lục hợp đồng', icon: ClipboardList, color: '#FF00E5' },
  { key: 'acceptance', label: 'BB Nghiệm thu', icon: CheckSquare, color: '#10B981' },
  { key: 'liquidation', label: 'BB Thanh lý', icon: FileCheck, color: '#F59E0B' },
  { key: 'payment', label: 'Đề nghị thanh toán', icon: CreditCard, color: '#64748B' },
];

export default function ContractDetailModal({ contract, onClose }) {
  const [activeTab, setActiveTab] = useState('contract');
  const [fullData, setFullData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!contract) return;
    fetchGraphQL(`query($id: ID!) { getContractFull(contractId: $id) {
      id details totalAmount status createdAt fileUrl fileName
      memberId memberName memberEmail memberPhone memberBankName memberBankAccount
      proposalId proposalTitle proposalDescription proposalEventType proposalExpectedDate proposalExpectedLocation proposalBudget
      eventTitle services { id name description price } devices { id name quantity price image }
    }}`, { id: contract.id })
      .then(d => { setFullData(d.getContractFull); setLoading(false); })
      .catch(() => { setFullData(contract); setLoading(false); });
  }, [contract]);

  if (!contract) return null;
  const d = fullData || contract;

  const handlePrint = () => {
    const content = document.getElementById('contract-doc-content');
    if (!content) return;
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>Hợp Đồng</title><style>body{font-family:'Times New Roman',serif;padding:40px;color:#1a1a1a}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:8px}</style></head><body>${content.innerHTML}</body></html>`);
    w.document.close();
    w.print();
  };

  const renderDoc = () => {
    switch (activeTab) {
      case 'contract': return <ServiceContract d={d} />;
      case 'appendix': return <ContractAppendix d={d} />;
      case 'acceptance': return <AcceptanceReport d={d} />;
      case 'liquidation': return <LiquidationReport d={d} />;
      case 'payment': return <PaymentRequest d={d} />;
      default: return null;
    }
  };

  return (
    <div className="modal-overlay" style={{ position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.82)',zIndex:9999,display:'flex',alignItems:'center',justifyContent:'center',backdropFilter:'blur(8px)' }} onClick={onClose}>
      <div className="responsive-modal-container" style={{ width:'95vw',maxWidth:1200,height:'90vh',background:'var(--surface-card)',borderRadius:16,border:'1px solid var(--border-default)',display:'flex',overflow:'hidden',boxShadow:'0 25px 60px rgba(0,0,0,0.5)' }} onClick={e=>e.stopPropagation()}>
        {/* Sidebar tabs */}
        <div className="responsive-modal-sidebar" style={{ width:220,background:'var(--surface-panel)',borderRight:'1px solid var(--border-subtle)',padding:'20px 0',display:'flex',flexDirection:'column' }}>
          <div style={{ padding:'10px 20px 25px',borderBottom:'1px solid var(--border-subtle)' }}>
            <h3 style={{ color:'var(--text-headline)',fontSize:'1rem',fontFamily:'Outfit',margin:0 }}>Chi Tiết Hợp Đồng</h3>
            <div style={{ fontSize:'0.8rem',color:'var(--text-muted)',marginTop:4 }}>HD-{(d.id||'').slice(-6).toUpperCase()}</div>
            <div style={{ marginTop:8 }}>
              <span style={{ padding:'3px 10px',borderRadius:20,fontSize:'0.75rem',fontWeight:600,background: d.status==='Paid'?'rgba(16,185,129,0.2)':d.status==='Approved'?'rgba(2, 132, 199, 0.2)':'rgba(245,158,11,0.2)',color: d.status==='Paid'?'#10B981':d.status==='Approved'?'var(--daylight)':'#F59E0B' }}>{d.status}</span>
            </div>
          </div>
          <div style={{ flex:1,padding:'10px 0',overflowY:'auto' }}>
            {TABS.map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <div key={tab.key} onClick={() => setActiveTab(tab.key)}
                  style={{ display:'flex',alignItems:'center',gap:10,padding:'12px 20px',cursor:'pointer',transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
                    background: active ? `${tab.color}15` : 'transparent',
                    borderLeft: active ? `3px solid ${tab.color}` : '3px solid transparent',
                    color: active ? tab.color : 'var(--text-secondary)' }}>
                  <Icon size={16} />
                  <span style={{ fontSize:'0.85rem',fontWeight: active?700:500 }}>{tab.label}</span>
                </div>
              );
            })}
          </div>
          <div style={{ padding:'15px 20px',borderTop:'1px solid var(--border-subtle)',display:'flex',gap:8 }}>
            <button onClick={handlePrint} style={{ flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:6,padding:'8px',borderRadius:8,border:'1px solid rgba(2, 132, 199, 0.35)',background:'rgba(2, 132, 199, 0.12)',color: 'var(--daylight)',cursor:'pointer',fontSize:'0.8rem',fontWeight: 600 }}>
              <Printer size={14}/> In
            </button>
          </div>
        </div>
        {/* Content */}
        <div style={{ flex:1,display:'flex',flexDirection:'column',background:'var(--surface-card)' }}>
          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'15px 25px',borderBottom:'1px solid var(--border-subtle)',background:'var(--surface-panel)' }}>
            <h3 style={{ margin:0,fontFamily:'Outfit',color:'var(--text-headline)',fontSize:'1rem' }}>{TABS.find(t=>t.key===activeTab)?.label}</h3>
            <button onClick={onClose} style={{ background:'var(--raised)',border:'1px solid var(--border-subtle)',borderRadius:8,padding:6,cursor:'pointer',color:'var(--text-headline)',display:'flex' }}><X size={18}/></button>
          </div>
          <div id="contract-doc-content" style={{ flex:1,overflowY:'auto',padding:25,background:'var(--surface-subtle)' }}>
            {loading ? <div style={{ textAlign:'center',padding:60,color:'var(--text-muted)' }}>Đang tải dữ liệu...</div> : renderDoc()}
          </div>
        </div>
      </div>
    </div>
  );
}
