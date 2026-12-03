import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  Users, UserCheck, ShieldCheck, AlertTriangle, FileText, 
  DollarSign, Sliders, Calendar, Clock, Download, Plus, 
  CheckCircle, XCircle, Search, Edit3, Trash2, ShieldAlert,
  FileSpreadsheet, Lock, Unlock, Award, Briefcase, Eye, ScanFace
} from 'lucide-react';

export default function SeasonalStaffPoolHub({ currentUser }) {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('pool'); // 'pool' | 'tax-rules' | 'insurance-tasks' | 'vouchers'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);

  // Modal tạo / sửa hồ sơ nhân sự
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    userId: '',
    fullName: '',
    phone: '',
    idNumber: '',
    idIssueDate: '',
    idIssuePlace: 'Cục Cảnh sát QLHC về TTXH',
    dateOfBirth: '2002-01-01',
    address: '',
    taxCode: '',
    bankAccount: '',
    bankName: 'Vietcombank',
    faceCheckinConsent: false
  });

  // Modal thêm Hợp đồng lao động
  const [showContractModal, setShowContractModal] = useState(false);
  const [contractForm, setContractForm] = useState({
    contractType: 'DEFINITE_TERM', // 'DEFINITE_TERM' | 'INDEFINITE_TERM' | 'SERVICE'
    eventId: '',
    eventTitle: 'Lễ Hội Âm Nhạc Lumina Wave',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 20 * 24 * 3600 * 1000).toISOString().split('T')[0],
    fileUrl: '/contracts/hdld_mau.pdf',
    salaryRate: 35000,
    note: ''
  });

  // Modal Cam kết Mẫu 08
  const [showCommitmentModal, setShowCommitmentModal] = useState(false);
  const [commitmentForm, setCommitmentForm] = useState({
    fileUrl: '/commitments/mau08_tncn.pdf',
    taxCode: '',
    validUntil: '2026-12-31'
  });

  // Quy tắc cấu hình Thuế & Bảo hiểm (Tài chính)
  const [taxRule, setTaxRule] = useState(null);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    taxThresholdPerPayment: 2000000,
    taxWithholdingRate: 10,
    shortTermInsuranceAllowanceRate: 21.5,
    note: 'Điều chỉnh quy định tài chính nội bộ'
  });

  // Modal chi trả thù lao & gợi ý thuế
  const [paymentModal, setPaymentModal] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: 2500000,
    suggestion: null
  });

  const [message, setMessage] = useState(null);

  // Tải danh sách hồ sơ & cấu hình thuế
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetPoolData {
          getSeasonalStaffProfiles {
            id
            userId
            fullName
            phone
            idNumber
            idIssueDate
            idIssuePlace
            dateOfBirth
            age
            underageWarning
            contractLimitWarning
            status
            address
            taxCode
            bankAccount
            bankName
            faceCheckinConsent
            faceConsentGiven
            faceEnrolled
            faceApprovalStatus
            faceApprovedBy
            cumulativeWorkDays
            activeContractsCount
            contracts {
              id
              contractNumber
              contractType
              eventId
              eventTitle
              startDate
              endDate
              durationMonths
              durationCategory
              fileUrl
              salaryRate
              status
            }
            taxCommitmentForm08 {
              hasValidCommitment
              fileUrl
              taxCode
              validUntil
              verifiedBy
              verifiedAt
            }
            attendanceHistory {
              id
              shiftId
              checkInTime
              checkOutTime
              actualWorkHours
              grossPay
              withholdingTax
              netPay
              rating {
                punctuality
                attitude
                performance
                totalScore
                note
                evaluatedBy
              }
            }
          }
          getTaxInsuranceRuleConfig {
            id
            taxThresholdPerPayment
            taxWithholdingRate
            shortTermInsuranceAllowanceRate
            updatedBy
            updatedAt
            history {
              field
              oldValue
              newValue
              reason
              changedBy
              changedAt
            }
          }
        }
      `);

      const profs = res?.getSeasonalStaffProfiles || [];
      setProfiles(profs);
      if (profs.length > 0 && !selectedProfile) {
        setSelectedProfile(profs[0]);
      } else if (selectedProfile) {
        setSelectedProfile(profs.find(p => p.id === selectedProfile.id) || profs[0]);
      }

      const rule = res?.getTaxInsuranceRuleConfig;
      if (rule) {
        setTaxRule(rule);
        setRuleForm({
          taxThresholdPerPayment: rule.taxThresholdPerPayment || 2000000,
          taxWithholdingRate: rule.taxWithholdingRate || 10,
          shortTermInsuranceAllowanceRate: rule.shortTermInsuranceAllowanceRate || 21.5,
          note: ''
        });
      }
    } catch (err) {
      console.error('Lỗi tải kho nhân sự:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Lưu hồ sơ nhân sự (Kiểm tra chặn < 15 tuổi, cảnh báo < 18 tuổi)
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const birth = new Date(profileForm.dateOfBirth);
      const now = new Date();
      let age = now.getFullYear() - birth.getFullYear();
      const m = now.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;

      if (age < 15) {
        alert('VI PHẠM BỘ LUẬT LAO ĐỘNG: Hệ thống chặn không cho phép đăng ký người dưới 15 tuổi!');
        return;
      }

      await fetchGraphQL(`
        mutation CreateProfile($input: SeasonalStaffProfileInput!) {
          createSeasonalStaffProfile(input: $input) {
            id
            fullName
            age
            underageWarning
          }
        }
      `, {
        input: {
          ...profileForm,
          underageWarning: age < 18
        }
      });

      setShowProfileModal(false);
      loadData();
      setMessage({ type: 'success', text: `Đã tạo hồ sơ nhân sự thời vụ thành công! ${age < 18 ? '(Đã gắn cờ cảnh báo dưới 18 tuổi)' : ''}` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi lưu hồ sơ' });
    }
  };

  // Ký / Thêm HĐLĐ mới
  const handleAddContract = async (e) => {
    e.preventDefault();
    if (!selectedProfile) return;
    try {
      await fetchGraphQL(`
        mutation AddContract($id: ID!, $input: ContractInput!) {
          addContractToStaff(profileId: $id, input: $input) {
            id
            contractLimitWarning
            contracts {
              id
              contractNumber
              durationCategory
            }
          }
        }
      `, {
        id: selectedProfile.id,
        input: {
          ...contractForm,
          salaryRate: Number(contractForm.salaryRate)
        }
      });

      setShowContractModal(false);
      loadData();
      setMessage({ type: 'success', text: 'Đã thêm hợp đồng lao động và tự động phân loại thời hạn!' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi thêm hợp đồng' });
    }
  };

  // Cập nhật cam kết thu nhập thấp Mẫu 08
  const handleSaveCommitment = async (e) => {
    e.preventDefault();
    if (!selectedProfile) return;
    try {
      await fetchGraphQL(`
        mutation UpdateCommitment($id: ID!, $input: TaxCommitmentInput!) {
          updateTaxCommitmentForm08(profileId: $id, input: $input) {
            id
            taxCommitmentForm08 {
              hasValidCommitment
              validUntil
            }
          }
        }
      `, {
        id: selectedProfile.id,
        input: {
          ...commitmentForm,
          verifiedBy: currentUser?.name || 'Kế toán trưởng'
        }
      });

      setShowCommitmentModal(false);
      loadData();
      setMessage({ type: 'success', text: 'Đã cập nhật cam kết thu nhập thấp Mẫu 08/CK-TNCN hợp lệ!' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Lỗi cập nhật cam kết Mẫu 08' });
    }
  };

  // Chuyển trạng thái nghỉ việc / khóa tài khoản
  const handleToggleStatus = async (profileId, newStatus) => {
    try {
      await fetchGraphQL(`
        mutation SetStatus($id: ID!, $status: String!, $reason: String) {
          updateStaffStatus(profileId: $id, status: $status, reason: $reason) {
            id
            status
          }
        }
      `, {
        id: profileId,
        status: newStatus,
        reason: newStatus === 'TERMINATED' ? 'HR chuyển trạng thái Đã Nghỉ - Khóa tài khoản' : 'Khôi phục hoạt động'
      });
      loadData();
      setMessage({ 
        type: 'success', 
        text: newStatus === 'TERMINATED' ? 'Đã chuyển trạng thái ĐÃ NGHỈ và tự động KHÓA TÀI KHOẢN (Đã xóa vĩnh viễn vector khuôn mặt theo NĐ 13/2023)!' : 'Đã mở khóa tài khoản!' 
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  // Nhân sự duyệt khuôn mặt đăng ký (Quy tắc NS-TV-01b)
  const handleApproveFace = async (staffId, action) => {
    let reason = '';
    if (action === 'REJECT') {
      reason = window.prompt('Nhập lý do yêu cầu nhân sự chụp lại khuôn mặt (VD: Ảnh mờ, chụp nghiêng góc):', 'Ảnh chụp khuôn mặt chưa đạt tiêu chuẩn rõ nét, vui lòng quay góc thẳng và đủ sáng.');
      if (!reason) return;
    }
    try {
      await fetchGraphQL(`
        mutation ApproveFace($staffId: ID!, $action: String!, $reason: String) {
          approveStaffFace(staffId: $staffId, action: $action, reason: $reason)
        }
      `, { staffId, action, reason });
      setMessage({
        type: 'success',
        text: action === 'APPROVE' 
          ? '🎉 Đã duyệt khuôn mặt nhân sự! Hồ sơ đủ điều kiện hợp lệ để xếp ca (NS-TV-04).' 
          : 'Đã yêu cầu nhân sự chụp lại khuôn mặt.'
      });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: 'Lỗi duyệt khuôn mặt: ' + err.message });
    }
  };

  // Lưu cấu hình Quy tắc Thuế & Bảo hiểm (Tài chính)
  const handleSaveTaxRule = async (e) => {
    e.preventDefault();
    try {
      await fetchGraphQL(`
        mutation UpdateRule($input: TaxRuleInput!) {
          updateTaxInsuranceRule(input: $input) {
            id
            taxThresholdPerPayment
            taxWithholdingRate
            shortTermInsuranceAllowanceRate
            updatedBy
            history {
              field
              oldValue
              newValue
              reason
              changedBy
            }
          }
        }
      `, {
        input: {
          taxThresholdPerPayment: Number(ruleForm.taxThresholdPerPayment),
          taxWithholdingRate: Number(ruleForm.taxWithholdingRate),
          shortTermInsuranceAllowanceRate: Number(ruleForm.shortTermInsuranceAllowanceRate),
          updatedBy: currentUser?.name || 'Tài chính - Kế toán',
          reason: ruleForm.note || 'Cập nhật định kỳ quy chế tài chính'
        }
      });

      setShowRuleModal(false);
      loadData();
      setMessage({ type: 'success', text: 'Đã cập nhật Quy tắc Thuế & Bảo hiểm và lưu lịch sử thay đổi!' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  // Tính thử khấu trừ thuế cho một lần chi
  const checkTaxSuggestion = (amount) => {
    if (!taxRule || !selectedProfile) return;
    const threshold = taxRule.taxThresholdPerPayment || 2000000;
    const rate = taxRule.taxWithholdingRate || 10;
    const hasCommitment = selectedProfile.taxCommitmentForm08?.hasValidCommitment;

    if (amount < threshold) {
      return {
        shouldDeduct: false,
        reason: `Số tiền chi (${amount.toLocaleString('vi-VN')} đ) nhỏ hơn ngưỡng khấu trừ (${threshold.toLocaleString('vi-VN')} đ).`,
        taxAmount: 0,
        netPay: amount
      };
    }

    if (hasCommitment) {
      return {
        shouldDeduct: false,
        reason: `Có Cam kết Mẫu 08/CK-TNCN còn hiệu lực đến ${selectedProfile.taxCommitmentForm08.validUntil} kèm MST cá nhân hợp lệ. Tạm không khấu trừ 10%.`,
        taxAmount: 0,
        netPay: amount
      };
    }

    const tax = Math.round(amount * (rate / 100));
    return {
      shouldDeduct: true,
      reason: `Chi từ ${threshold.toLocaleString('vi-VN')} đ trở lên và không có Cam kết Mẫu 08 hợp lệ. Gợi ý khấu trừ ${rate}% thuế TNCN theo Thông tư 111/2013/TT-BTC.`,
      taxAmount: tax,
      netPay: amount - tax
    };
  };

  // Xuất trọn bộ hồ sơ chứng từ ra file
  const handleExportVouchers = (profile) => {
    const content = `
===================================================================
BỘ HỒ SƠ CHỨNG TỪ NHÂN SỰ THỜI VỤ & QUYẾT TOÁN LAO ĐỘNG
Họ và Tên: ${profile.fullName}
Số CCCD: ${profile.idNumber} (Ngày cấp: ${profile.idIssueDate} - Nơi cấp: ${profile.idIssuePlace})
Mã Số Thuế Cá Nhân: ${profile.taxCode || 'Chưa đăng ký'}
Tài Khoản Ngân Hàng: ${profile.bankAccount} (${profile.bankName})
Tích Lũy Công: ${profile.cumulativeWorkDays} ngày làm
Số Hợp Đồng Đã Ký: ${profile.contracts?.length || 0}
Trạng Thái Cam Kết Thuế Mẫu 08: ${profile.taxCommitmentForm08?.hasValidCommitment ? 'HỢP LỆ (Có MST + File đính kèm)' : 'CHƯA NỘP'}
-------------------------------------------------------------------
DANH SÁCH HỢP ĐỒNG LAO ĐỘNG:
${profile.contracts?.map(c => `• Số HĐ: ${c.contractNumber} | Loại: ${c.contractType} | Sự kiện: ${c.eventTitle} | Thời hạn: ${c.durationCategory} (${c.startDate} -> ${c.endDate})`).join('\n') || 'Chưa có hợp đồng'}
-------------------------------------------------------------------
LỊCH SỬ CHẤM ĐIỂM NĂNG LỰC CỦA TRƯỞNG CA:
${profile.attendanceHistory?.filter(a => a.rating?.totalScore).map(a => `• Ngày: ${new Date(a.checkInTime).toLocaleDateString('vi-VN')} | Điểm: ${a.rating.totalScore}/5 Sao | Đánh giá bởi: ${a.rating.evaluatedBy} | Ghi chú: ${a.rating.note || 'Không có'}`).join('\n') || 'Chưa có lịch sử chấm điểm'}
===================================================================
    `;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ChungTu_${profile.fullName.replace(/\s+/g, '_')}_${profile.idNumber}.txt`;
    link.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Banner Tiêu Đề */}
      <div style={{
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
        borderRadius: 16,
        padding: '24px 28px',
        color: '#fff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16,
        boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.4)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span style={{
              background: '#3B82F6', color: '#EFF6FF',
              padding: '4px 10px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700
            }}>
              KHO NHÂN SỰ THỜI VỤ & QUẢN TRỊ LAO ĐỘNG
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Tuân thủ Bộ Luật Lao Động 2019 & Luật Thuế TNCN
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>
            Quản Lý Hồ Sơ Hợp Đồng & Quy Tắc Thuế / BHXH
          </h2>
          <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Tự phân loại hợp đồng, cộng dồn số ngày/HĐ liên tiếp, cảnh báo độ tuổi, quy tắc khấu trừ thuế động và danh mục bảo hiểm.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => setShowRuleModal(true)}
            style={{
              background: '#6366F1',
              color: '#fff',
              border: 'none',
              padding: '10px 16px',
              borderRadius: 10,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
            }}
          >
            <Sliders size={18} /> Cấu Hình Quy Tắc Thuế & BHXH
          </button>
          <button
            onClick={() => setShowProfileModal(true)}
            style={{
              background: '#10B981',
              color: '#fff',
              border: 'none',
              padding: '10px 18px',
              borderRadius: 10,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
            }}
          >
            <Plus size={18} /> Thêm Hồ Sơ Nhân Sự
          </button>
        </div>
      </div>

      {/* Thông báo thao tác */}
      {message && (
        <div style={{
          padding: '12px 18px',
          borderRadius: 10,
          background: message.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          border: `1px solid ${message.type === 'success' ? '#10B981' : '#EF4444'}`,
          color: message.type === 'success' ? '#065F46' : '#991B1B',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{ fontWeight: 600 }}>{message.text}</span>
          <button onClick={() => setMessage(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* Tab Điều Hướng */}
      <div style={{ display: 'flex', gap: 12, borderBottom: '2px solid #E2E8F0', paddingBottom: 8 }}>
        <button
          onClick={() => setActiveTab('pool')}
          style={{
            padding: '8px 18px',
            borderRadius: 8,
            border: 'none',
            background: activeTab === 'pool' ? '#4F46E5' : 'transparent',
            color: activeTab === 'pool' ? '#fff' : '#64748B',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <Users size={16} /> Danh Sách Kho Nhân Sự ({profiles.length})
        </button>
        <button
          onClick={() => setActiveTab('insurance-tasks')}
          style={{
            padding: '8px 18px',
            borderRadius: 8,
            border: 'none',
            background: activeTab === 'insurance-tasks' ? '#4F46E5' : 'transparent',
            color: activeTab === 'insurance-tasks' ? '#fff' : '#64748B',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <Briefcase size={16} /> Danh Mục BHXH Cần Tăng/Giảm
        </button>
      </div>

      {/* TAB 1: DANH SÁCH KHO NHÂN SỰ & CHI TIẾT HỒ SƠ */}
      {activeTab === 'pool' && (
        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20, alignItems: 'start' }}>
          
          {/* Cột trái: Tìm kiếm & Danh sách nhân sự */}
          <div style={{
            background: 'var(--surface-color, #fff)',
            borderRadius: 16,
            border: '1px solid var(--border-color, #E2E8F0)',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#F8FAFC', padding: '6px 12px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <Search size={16} color="#94A3B8" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Tìm họ tên, CCCD, SĐT..."
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '0.85rem' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 600, overflowY: 'auto' }}>
              {profiles
                .filter(p => !searchTerm || p.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || p.idNumber?.includes(searchTerm) || p.phone?.includes(searchTerm))
                .map(profile => {
                  const isSelected = selectedProfile?.id === profile.id;
                  const isTerminated = profile.status === 'TERMINATED';

                  return (
                    <div
                      key={profile.id}
                      onClick={() => setSelectedProfile(profile)}
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        border: `2px solid ${isSelected ? '#4F46E5' : '#F1F5F9'}`,
                        background: isSelected ? 'rgba(79, 70, 229, 0.04)' : isTerminated ? '#FEF2F2' : '#fff',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontWeight: 800, color: isSelected ? '#4F46E5' : '#1E293B', fontSize: '0.9rem' }}>
                          {profile.fullName}
                        </span>
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: 6,
                          background: isTerminated ? '#FEE2E2' : '#DEF7EC',
                          color: isTerminated ? '#DC2626' : '#03543F'
                        }}>
                          {isTerminated ? 'ĐÃ NGHỈ (KHÓA)' : 'HOẠT ĐỘNG'}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.78rem', color: '#64748B', display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div>CCCD: {profile.idNumber} • Tuổi: {profile.age || '-'}</div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                          {profile.underageWarning && (
                            <span style={{ fontSize: '0.65rem', background: '#FEF3C7', color: '#B45309', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>
                              ⚠️ 15-17 tuổi
                            </span>
                          )}
                          {profile.contractLimitWarning && (
                            <span style={{ fontSize: '0.65rem', background: '#FEE2E2', color: '#B91C1C', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>
                              🚨 ≥2 HĐ liên tiếp
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Cột phải: Hồ sơ chi tiết, Hợp đồng, Cam kết thuế, Điểm trưởng ca */}
          {selectedProfile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Header Profile */}
              <div style={{
                background: 'var(--surface-color, #fff)',
                borderRadius: 16,
                border: '1px solid var(--border-color, #E2E8F0)',
                padding: 20
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#1E293B' }}>
                        {selectedProfile.fullName}
                      </h3>
                      {selectedProfile.underageWarning && (
                        <span style={{ padding: '3px 8px', borderRadius: 8, background: '#FEF3C7', color: '#B45309', fontSize: '0.75rem', fontWeight: 700 }}>
                          Lao động 15 - 17 tuổi (Có cảnh báo)
                        </span>
                      )}
                      {selectedProfile.contractLimitWarning && (
                        <span style={{ padding: '3px 8px', borderRadius: 8, background: '#FEE2E2', color: '#B91C1C', fontSize: '0.75rem', fontWeight: 700 }}>
                          Nguy cơ quá hạn: Đã ký ≥2 HĐ có thời hạn
                        </span>
                      )}
                    </div>
                    <div style={{ marginTop: 8, display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.85rem', color: '#475569' }}>
                      <span>💳 <strong>CCCD:</strong> {selectedProfile.idNumber} ({selectedProfile.idIssuePlace})</span>
                      <span>🎂 <strong>Ngày sinh:</strong> {selectedProfile.dateOfBirth} ({selectedProfile.age} tuổi)</span>
                      <span>📞 <strong>SĐT:</strong> {selectedProfile.phone}</span>
                      <span>🏦 <strong>Ngân hàng:</strong> {selectedProfile.bankAccount} - {selectedProfile.bankName}</span>
                    </div>

                    {/* Trạng thái Sinh trắc học & Duyệt Face ID (Quy tắc NS-TV-01b & NĐ 13/2023) */}
                    <div style={{
                      marginTop: 12,
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: selectedProfile.faceApprovalStatus === 'APPROVED' ? '#DEF7EC' : selectedProfile.faceApprovalStatus === 'PENDING_APPROVAL' ? '#FEF3C7' : '#F1F5F9',
                      border: `1px solid ${selectedProfile.faceApprovalStatus === 'APPROVED' ? '#31C48D' : selectedProfile.faceApprovalStatus === 'PENDING_APPROVAL' ? '#F59E0B' : '#CBD5E1'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ScanFace size={18} color={selectedProfile.faceApprovalStatus === 'APPROVED' ? '#0E9F6E' : selectedProfile.faceApprovalStatus === 'PENDING_APPROVAL' ? '#D97706' : '#64748B'} />
                        <span style={{ fontSize: '0.84rem' }}>
                          <strong>Trạng thái Face ID (NĐ 13/2023):</strong>{' '}
                          {selectedProfile.faceApprovalStatus === 'APPROVED' ? (
                            <span style={{ color: '#0E9F6E', fontWeight: 800 }}>✓ ĐÃ DUYỆT (Đủ điều kiện xếp ca NS-TV-04)</span>
                          ) : selectedProfile.faceApprovalStatus === 'PENDING_APPROVAL' ? (
                            <span style={{ color: '#D97706', fontWeight: 800 }}>⏳ Đang chờ Nhân sự duyệt khuôn mặt (NS-TV-01b)</span>
                          ) : selectedProfile.faceApprovalStatus === 'REJECTED' ? (
                            <span style={{ color: '#E02424', fontWeight: 800 }}>✕ Đã từ chối (Yêu cầu nhân sự chụp lại)</span>
                          ) : (
                            <span style={{ color: '#64748B' }}>Chưa đăng ký khuôn mặt</span>
                          )}
                        </span>
                      </div>

                      {selectedProfile.faceApprovalStatus === 'PENDING_APPROVAL' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={() => handleApproveFace(selectedProfile.userId, 'APPROVE')}
                            style={{ background: '#10B981', color: '#fff', border: 'none', padding: '5px 12px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            ✓ Duyệt Khuôn Mặt
                          </button>
                          <button
                            onClick={() => handleApproveFace(selectedProfile.userId, 'REJECT')}
                            style={{ background: '#EF4444', color: '#fff', border: 'none', padding: '5px 12px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            ✕ Yêu Cầu Chụp Lại
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {selectedProfile.status === 'TERMINATED' ? (
                      <button
                        onClick={() => handleToggleStatus(selectedProfile.id, 'ACTIVE')}
                        style={{
                          background: '#10B981', color: '#fff', border: 'none', padding: '6px 12px',
                          borderRadius: 8, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700,
                          display: 'flex', alignItems: 'center', gap: 6
                        }}
                      >
                        <Unlock size={14} /> Mở Khóa Tài Khoản
                      </button>
                    ) : (
                      <button
                        onClick={() => handleToggleStatus(selectedProfile.id, 'TERMINATED')}
                        style={{
                          background: '#EF4444', color: '#fff', border: 'none', padding: '6px 12px',
                          borderRadius: 8, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700,
                          display: 'flex', alignItems: 'center', gap: 6
                        }}
                      >
                        <Lock size={14} /> Chuyển Đã Nghỉ & Khóa
                      </button>
                    )}
                    <button
                      onClick={() => handleExportVouchers(selectedProfile)}
                      style={{
                        background: 'var(--ground)', color: '#fff', border: 'none', padding: '6px 14px',
                        borderRadius: 8, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700,
                        display: 'flex', alignItems: 'center', gap: 6
                      }}
                    >
                      <Download size={14} /> Xuất Bộ Chứng Từ
                    </button>
                  </div>
                </div>

                {/* Thống kê cộng dồn */}
                <div style={{
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: '1px solid #F1F5F9',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: 12
                }}>
                  <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>TỔNG NGÀY LÀM TÍCH LŨY</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#4F46E5', marginTop: 2 }}>
                      {selectedProfile.cumulativeWorkDays || 0} ngày
                    </div>
                  </div>

                  <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>HỢP ĐỒNG LIÊN TIẾP</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: selectedProfile.contractLimitWarning ? '#DC2626' : '#059669', marginTop: 2 }}>
                      {selectedProfile.activeContractsCount || 0} / 2 lần tối đa
                    </div>
                  </div>

                  <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>CAM KẾT THUẾ MẪU 08</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, color: selectedProfile.taxCommitmentForm08?.hasValidCommitment ? '#059669' : '#D97706', marginTop: 4 }}>
                      {selectedProfile.taxCommitmentForm08?.hasValidCommitment ? '✓ Đã nộp hợp lệ' : '✗ Chưa nộp'}
                    </div>
                  </div>

                  <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>ĐIỂM ĐÁNH GIÁ TRUNG BÌNH</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#D97706', marginTop: 2 }}>
                      ⭐ 4.8 / 5.0
                    </div>
                  </div>
                </div>
              </div>

              {/* KHỐI 1: HỢP ĐỒNG LAO ĐỘNG THẬT & TỰ PHÂN LOẠI THỜI HẠN */}
              <div style={{
                background: 'var(--surface-color, #fff)',
                borderRadius: 16,
                border: '1px solid var(--border-color, #E2E8F0)',
                padding: 20
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#1E293B', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <FileText size={18} color="#4F46E5" /> HỢP ĐỒNG LAO ĐỘNG THẬT THEO BLLĐ 2019
                    </h4>
                    <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#64748B' }}>
                      Phân loại tự động: Dưới 1 tháng (hưởng phụ cấp 21.5% thay BHXH), 1-3 tháng, từ 3 tháng trở lên (bắt buộc BHXH).
                    </p>
                  </div>
                  <button
                    onClick={() => setShowContractModal(true)}
                    style={{
                      background: '#4F46E5', color: '#fff', border: 'none', padding: '6px 14px',
                      borderRadius: 8, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700,
                      display: 'flex', alignItems: 'center', gap: 6
                    }}
                  >
                    <Plus size={14} /> Thêm Hợp Đồng
                  </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#475569', textAlign: 'left' }}>
                        <th style={{ padding: '8px 10px' }}>Số Hợp Đồng</th>
                        <th style={{ padding: '8px 10px' }}>Loại Hợp Đồng</th>
                        <th style={{ padding: '8px 10px' }}>Sự Kiện Gắn Liền</th>
                        <th style={{ padding: '8px 10px' }}>Thời Hạn (Bắt đầu - Kết thúc)</th>
                        <th style={{ padding: '8px 10px' }}>Phân Loại Thời Hạn</th>
                        <th style={{ padding: '8px 10px' }}>Đơn Giá</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Chứng Từ File</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedProfile.contracts || []).map(c => (
                        <tr key={c.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '10px', fontWeight: 700, color: '#1E293B' }}>{c.contractNumber}</td>
                          <td style={{ padding: '10px' }}>
                            {c.contractType === 'DEFINITE_TERM' ? 'Xác định thời hạn' : c.contractType === 'INDEFINITE_TERM' ? 'Không xác định thời hạn' : 'Hợp đồng dịch vụ'}
                          </td>
                          <td style={{ padding: '10px' }}>{c.eventTitle}</td>
                          <td style={{ padding: '10px' }}>{c.startDate} ➔ {c.endDate}</td>
                          <td style={{ padding: '10px' }}>
                            <span style={{
                              padding: '2px 8px', borderRadius: 8, fontSize: '0.75rem', fontWeight: 700,
                              background: c.durationCategory === 'UNDER_1_MONTH' ? '#FEF3C7' : c.durationCategory === 'FROM_1_TO_3_MONTHS' ? '#DBEAFE' : '#DEF7EC',
                              color: c.durationCategory === 'UNDER_1_MONTH' ? '#B45309' : c.durationCategory === 'FROM_1_TO_3_MONTHS' ? '#1D4ED8' : '#03543F'
                            }}>
                              {c.durationCategory === 'UNDER_1_MONTH' ? '< 1 tháng (+21.5% BH)' : c.durationCategory === 'FROM_1_TO_3_MONTHS' ? '1 - 3 tháng' : '≥ 3 tháng'}
                            </span>
                          </td>
                          <td style={{ padding: '10px', fontWeight: 700 }}>{c.salaryRate?.toLocaleString('vi-VN')} đ/h</td>
                          <td style={{ padding: '10px', textAlign: 'right' }}>
                            <a href={c.fileUrl} target="_blank" rel="noreferrer" style={{ color: '#4F46E5', fontWeight: 600, textDecoration: 'none' }}>
                              📄 Xem File
                            </a>
                          </td>
                        </tr>
                      ))}
                      {(selectedProfile.contracts || []).length === 0 && (
                        <tr>
                          <td colSpan={7} style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                            Chưa có hợp đồng nào được ký kết. Hãy bấm "Thêm Hợp Đồng".
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* KHỐI 2: CAM KẾT MẪU 08/CK-TNCN & GỢI Ý KHẤU TRỪ THUẾ KHI CHI */}
              <div style={{
                background: 'var(--surface-color, #fff)',
                borderRadius: 16,
                border: '1px solid var(--border-color, #E2E8F0)',
                padding: 20
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#1E293B', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <DollarSign size={18} color="#10B981" /> CAM KẾT MẪU 08/CK-TNCN & GỢI Ý KHẤU TRỪ THUẾ
                    </h4>
                    <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#64748B' }}>
                      Căn cứ Thông tư 111/2013/TT-BTC: Thu nhập $\ge$ 2.000.000đ/lần chi khấu trừ 10%, trừ khi có cam kết Mẫu 08 còn hiệu lực.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setCommitmentForm({
                        fileUrl: selectedProfile.taxCommitmentForm08?.fileUrl || '/commitments/mau08_tncn.pdf',
                        taxCode: selectedProfile.taxCode || '',
                        validUntil: selectedProfile.taxCommitmentForm08?.validUntil || '2026-12-31'
                      });
                      setShowCommitmentModal(true);
                    }}
                    style={{
                      background: '#10B981', color: '#fff', border: 'none', padding: '6px 14px',
                      borderRadius: 8, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700,
                      display: 'flex', alignItems: 'center', gap: 6
                    }}
                  >
                    <Edit3 size={14} /> Cập Nhật Cam Kết Mẫu 08
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 12 }}>
                  <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 12, border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                      TÌNH TRẠNG CAM KẾT MẪU 08 CỦA NHÂN SỰ
                    </div>
                    {selectedProfile.taxCommitmentForm08?.hasValidCommitment ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.82rem' }}>
                        <div style={{ color: '#059669', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <CheckCircle size={16} /> ĐÃ CÓ CAM KẾT THU NHẬP THẤP HỢP LỆ
                        </div>
                        <div>Mã số thuế: <strong>{selectedProfile.taxCommitmentForm08.taxCode || selectedProfile.taxCode}</strong></div>
                        <div>Thời hạn hiệu lực: đến hết <strong>{selectedProfile.taxCommitmentForm08.validUntil}</strong></div>
                        <div>Kiểm duyệt bởi: {selectedProfile.taxCommitmentForm08.verifiedBy}</div>
                        <a href={selectedProfile.taxCommitmentForm08.fileUrl} target="_blank" rel="noreferrer" style={{ color: '#4F46E5', fontWeight: 600, marginTop: 4 }}>
                          📄 Xem bản scan cam kết có chữ ký
                        </a>
                      </div>
                    ) : (
                      <div style={{ color: '#DC2626', fontSize: '0.82rem', fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                          <AlertTriangle size={16} /> Chưa có cam kết thu nhập thấp Mẫu 08
                        </div>
                        <p style={{ margin: 0, color: '#64748B', fontWeight: 400 }}>
                          Khi chi trả từ 2.000.000đ trở lên, hệ thống sẽ tự động khấu trừ 10% thuế TNCN và xuất biên lai khấu trừ.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Hộp thử nghiệm gợi ý chi trả của Kế toán */}
                  <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 12, border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                      CÔNG CỤ GỢI Ý KHẤU TRỪ THUẾ THEO LẦN CHI (KẾ TOÁN XÁC NHẬN)
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input
                        type="number"
                        step="100000"
                        value={paymentForm.amount}
                        onChange={e => {
                          const val = Number(e.target.value);
                          setPaymentForm({ amount: val, suggestion: checkTaxSuggestion(val) });
                        }}
                        placeholder="Nhập số tiền chi..."
                        style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem', width: 140 }}
                      />
                      <button
                        onClick={() => setPaymentForm({ ...paymentForm, suggestion: checkTaxSuggestion(paymentForm.amount) })}
                        style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: '#4F46E5', color: '#fff', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Kiểm Tra Quy Tắc
                      </button>
                    </div>

                    {paymentForm.suggestion && (
                      <div style={{
                        marginTop: 10, padding: 10, borderRadius: 8, fontSize: '0.8rem',
                        background: paymentForm.suggestion.shouldDeduct ? '#FEF2F2' : '#DEF7EC',
                        border: `1px solid ${paymentForm.suggestion.shouldDeduct ? '#F87171' : '#34D399'}`
                      }}>
                        <div style={{ fontWeight: 800, color: paymentForm.suggestion.shouldDeduct ? '#991B1B' : '#065F46' }}>
                          {paymentForm.suggestion.shouldDeduct ? '⚠️ GỢI Ý: KHẤU TRỪ 10% THUẾ TNCN' : '✓ GỢI Ý: KHÔNG KHẤU TRỪ THUẾ'}
                        </div>
                        <div style={{ marginTop: 4, color: '#334155' }}>{paymentForm.suggestion.reason}</div>
                        <div style={{ marginTop: 4, fontWeight: 700, display: 'flex', gap: 12 }}>
                          <span>Thuế: {paymentForm.suggestion.taxAmount.toLocaleString('vi-VN')} đ</span>
                          <span style={{ color: '#059669' }}>Thực nhận (NET): {paymentForm.suggestion.netPay.toLocaleString('vi-VN')} đ</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* KHỐI 3: LỊCH SỬ ĐIỂM ĐÁNH GIÁ CỦA CÁC TRƯỞNG CA */}
              <div style={{
                background: 'var(--surface-color, #fff)',
                borderRadius: 16,
                border: '1px solid var(--border-color, #E2E8F0)',
                padding: 20
              }}>
                <h4 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800, color: '#1E293B', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Award size={18} color="#D97706" /> LỊCH SỬ CHẤM ĐIỂM NĂNG LỰC CỦA TRƯỞNG CA
                </h4>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#475569', textAlign: 'left' }}>
                        <th style={{ padding: '8px 10px' }}>Thời Gian Ca</th>
                        <th style={{ padding: '8px 10px' }}>Số Giờ Công</th>
                        <th style={{ padding: '8px 10px' }}>Chuyên Cần</th>
                        <th style={{ padding: '8px 10px' }}>Thái Độ</th>
                        <th style={{ padding: '8px 10px' }}>Hiệu Quả</th>
                        <th style={{ padding: '8px 10px' }}>Điểm Tổng</th>
                        <th style={{ padding: '8px 10px' }}>Người Đánh Giá & Nhận Xét</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedProfile.attendanceHistory || [])
                        .filter(a => a.rating?.totalScore)
                        .map(a => (
                          <tr key={a.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                            <td style={{ padding: '10px' }}>{new Date(a.checkInTime).toLocaleString('vi-VN')}</td>
                            <td style={{ padding: '10px', fontWeight: 700 }}>{a.actualWorkHours}h</td>
                            <td style={{ padding: '10px' }}>⭐ {a.rating.punctuality}/5</td>
                            <td style={{ padding: '10px' }}>⭐ {a.rating.attitude}/5</td>
                            <td style={{ padding: '10px' }}>⭐ {a.rating.performance}/5</td>
                            <td style={{ padding: '10px', fontWeight: 800, color: '#D97706' }}>⭐ {a.rating.totalScore}/5</td>
                            <td style={{ padding: '10px' }}>
                              <strong>{a.rating.evaluatedBy}:</strong> {a.rating.note || 'Không có ghi chú'}
                            </td>
                          </tr>
                        ))}
                      {(selectedProfile.attendanceHistory || []).filter(a => a.rating?.totalScore).length === 0 && (
                        <tr>
                          <td colSpan={7} style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                            Chưa có lịch sử chấm điểm từ trưởng ca.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>
              Vui lòng chọn một hồ sơ nhân sự từ danh sách bên trái.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DANH MỤC BHXH CẦN TĂNG / GIẢM CHO HR */}
      {activeTab === 'insurance-tasks' && (
        <div style={{
          background: 'var(--surface-color, #fff)',
          borderRadius: 16,
          border: '1px solid var(--border-color, #E2E8F0)',
          padding: 24
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#1E293B' }}>
                📋 Danh Sách Việc Bảo Hiểm Cần Đăng Ký Tăng / Giảm Với Cơ Quan BHXH
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748B' }}>
                Tự động lọc những nhân sự có Hợp đồng lao động $\ge$ 1 tháng (bắt buộc báo tăng) hoặc chuyển trạng thái "Đã nghỉ" (bắt buộc báo giảm).
              </p>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#475569', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Họ và Tên</th>
                  <th style={{ padding: '10px 12px' }}>Số CCCD</th>
                  <th style={{ padding: '10px 12px' }}>Loại Biến Động</th>
                  <th style={{ padding: '10px 12px' }}>Căn Cứ Hợp Đồng / Sự Kiện</th>
                  <th style={{ padding: '10px 12px' }}>Thời Gian</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Chứng Từ Kèm Theo</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map(p => {
                  const longContracts = (p.contracts || []).filter(c => c.durationCategory !== 'UNDER_1_MONTH');
                  const isTerminated = p.status === 'TERMINATED';

                  if (longContracts.length === 0 && !isTerminated) return null;

                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '12px', fontWeight: 700, color: '#1E293B' }}>{p.fullName}</td>
                      <td style={{ padding: '12px' }}>{p.idNumber}</td>
                      <td style={{ padding: '12px' }}>
                        {isTerminated ? (
                          <span style={{ padding: '3px 8px', borderRadius: 8, background: '#FEE2E2', color: '#DC2626', fontWeight: 700, fontSize: '0.75rem' }}>
                            BÁO GIẢM BHXH (Nghỉ việc)
                          </span>
                        ) : (
                          <span style={{ padding: '3px 8px', borderRadius: 8, background: '#DEF7EC', color: '#03543F', fontWeight: 700, fontSize: '0.75rem' }}>
                            BÁO TĂNG BHXH (HĐ ≥ 1 tháng)
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px' }}>
                        {longContracts.length > 0 ? `${longContracts[0].contractNumber} (${longContracts[0].eventTitle})` : 'Chấm dứt thỏa thuận'}
                      </td>
                      <td style={{ padding: '12px' }}>
                        {longContracts.length > 0 ? `${longContracts[0].startDate} -> ${longContracts[0].endDate}` : 'Hiện tại'}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        <button
                          onClick={() => handleExportVouchers(p)}
                          style={{
                            background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '4px 10px',
                            borderRadius: 6, fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600
                          }}
                        >
                          📄 Xuất Hồ Sơ BHXH
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL CẤU HÌNH QUY TẮC THUẾ & BẢO HIỂM (DO TÀI CHÍNH CHỈNH, CÓ LỊCH SỬ THAY ĐỔI) */}
      {showRuleModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 540,
            maxHeight: '90vh', overflowY: 'auto'
          }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.25rem', fontWeight: 800, color: '#1E293B' }}>
              ⚙️ Cấu Hình Bộ Quy Tắc Thuế & Bảo Hiểm (Bộ Phận Tài Chính)
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: '#64748B' }}>
              Tuyệt đối KHÔNG viết cứng số liệu. Mọi thay đổi sẽ được lưu vào nhật ký kiểm toán phục vụ thanh tra thuế.
            </p>

            <form onSubmit={handleSaveTaxRule} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                  Ngưỡng khấu trừ thuế TNCN theo lần chi (VNĐ) *
                </label>
                <input
                  type="number"
                  required
                  step="100000"
                  value={ruleForm.taxThresholdPerPayment}
                  onChange={e => setRuleForm({ ...ruleForm, taxThresholdPerPayment: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
                <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Mặc định theo TT 111/2013/TT-BTC: 2.000.000 đ</span>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                  Tỷ lệ khấu trừ thuế TNCN (%) *
                </label>
                <input
                  type="number"
                  required
                  step="0.5"
                  min="0"
                  max="100"
                  value={ruleForm.taxWithholdingRate}
                  onChange={e => setRuleForm({ ...ruleForm, taxWithholdingRate: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
                <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Mặc định áp dụng cho vãng lai/thời vụ không làm cam kết: 10%</span>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                  Khoản trả thêm thay cho bảo hiểm với HĐ dưới 1 tháng (% lương) *
                </label>
                <input
                  type="number"
                  required
                  step="0.1"
                  min="0"
                  max="50"
                  value={ruleForm.shortTermInsuranceAllowanceRate}
                  onChange={e => setRuleForm({ ...ruleForm, shortTermInsuranceAllowanceRate: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
                <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Theo Điều 168 BLLĐ 2019: 21.5% (BHXH 17.5% + BHYT 3% + BHTN 1%)</span>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Lý do điều chỉnh quy tắc *</label>
                <textarea
                  rows={2}
                  required
                  value={ruleForm.note}
                  onChange={e => setRuleForm({ ...ruleForm, note: e.target.value })}
                  placeholder="Ghi rõ căn cứ văn bản hoặc quyết định nội bộ của Tài chính..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              {/* Lịch sử điều chỉnh trước đó */}
              {taxRule?.history?.length > 0 && (
                <div style={{ background: '#F8FAFC', padding: 10, borderRadius: 8, fontSize: '0.75rem', maxHeight: 120, overflowY: 'auto' }}>
                  <strong style={{ color: '#475569' }}>Lịch sử thay đổi quy tắc:</strong>
                  {taxRule.history.map((h, i) => (
                    <div key={i} style={{ marginTop: 4, color: '#64748B' }}>
                      • {h.field}: {h.oldValue} ➔ {h.newValue} (bởi {h.changedBy} - {h.reason})
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setShowRuleModal(false)}
                  style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#6366F1', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Lưu & Áp Dụng Quy Tắc Mới
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TẠO HỒ SƠ NHÂN SỰ MỚI (CHẶN < 15, CẢNH BÁO < 18) */}
      {showProfileModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 540,
            maxHeight: '90vh', overflowY: 'auto'
          }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 800 }}>
              Thêm Mới Hồ Sơ Nhân Sự Thời Vụ
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: '#64748B' }}>
              Hệ thống tự động kiểm tra độ tuổi: Chặn hoàn toàn người dưới 15 tuổi; Cảnh báo người từ 15 đến dưới 18 tuổi.
            </p>

            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={profileForm.fullName}
                    onChange={e => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Số điện thoại *</label>
                  <input
                    type="text"
                    required
                    value={profileForm.phone}
                    onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Số CCCD (12 số) *</label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={profileForm.idNumber}
                    onChange={e => setProfileForm({ ...profileForm, idNumber: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Ngày sinh *</label>
                  <input
                    type="date"
                    required
                    value={profileForm.dateOfBirth}
                    onChange={e => setProfileForm({ ...profileForm, dateOfBirth: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Mã số thuế cá nhân</label>
                  <input
                    type="text"
                    value={profileForm.taxCode}
                    onChange={e => setProfileForm({ ...profileForm, taxCode: e.target.value })}
                    placeholder="MST 10 chữ số..."
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Số tài khoản ngân hàng *</label>
                  <input
                    type="text"
                    required
                    value={profileForm.bankAccount}
                    onChange={e => setProfileForm({ ...profileForm, bankAccount: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Địa chỉ thường trú *</label>
                <input
                  type="text"
                  required
                  value={profileForm.address}
                  onChange={e => setProfileForm({ ...profileForm, address: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <input
                  type="checkbox"
                  id="faceConsent"
                  checked={profileForm.faceCheckinConsent}
                  onChange={e => setProfileForm({ ...profileForm, faceCheckinConsent: e.target.checked })}
                />
                <label htmlFor="faceConsent" style={{ fontSize: '0.8rem', color: '#334155', cursor: 'pointer' }}>
                  Đồng ý cung cấp dữ liệu sinh trắc học khuôn mặt cho tính năng "Điểm danh FaceID"
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#10B981', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Lưu Hồ Sơ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL THÊM HỢP ĐỒNG LAO ĐỘNG THẬT */}
      {showContractModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{
            background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 500,
            maxHeight: '90vh', overflowY: 'auto'
          }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.2rem', fontWeight: 800 }}>
              Ký Hợp Đồng Lao Động Mới
            </h3>
            <form onSubmit={handleAddContract} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Loại Hợp Đồng Lao Động *</label>
                <select
                  value={contractForm.contractType}
                  onChange={e => setContractForm({ ...contractForm, contractType: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                >
                  <option value="DEFINITE_TERM">Xác định thời hạn (Cộng dồn tối đa 2 lần)</option>
                  <option value="INDEFINITE_TERM">Không xác định thời hạn</option>
                  <option value="SERVICE">Hợp đồng dịch vụ chuyên môn</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Tên Sự Kiện Gắn Liền *</label>
                <input
                  type="text"
                  required
                  value={contractForm.eventTitle}
                  onChange={e => setContractForm({ ...contractForm, eventTitle: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Ngày bắt đầu *</label>
                  <input
                    type="date"
                    required
                    value={contractForm.startDate}
                    onChange={e => setContractForm({ ...contractForm, startDate: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Ngày kết thúc *</label>
                  <input
                    type="date"
                    required
                    value={contractForm.endDate}
                    onChange={e => setContractForm({ ...contractForm, endDate: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Mức lương / Đơn giá (đ/h) *</label>
                  <input
                    type="number"
                    required
                    value={contractForm.salaryRate}
                    onChange={e => setContractForm({ ...contractForm, salaryRate: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Đường dẫn file hợp đồng *</label>
                  <input
                    type="text"
                    required
                    value={contractForm.fileUrl}
                    onChange={e => setContractForm({ ...contractForm, fileUrl: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setShowContractModal(false)}
                  style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#4F46E5', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Lưu Hợp Đồng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CẬP NHẬT CAM KẾT MẪU 08 */}
      {showCommitmentModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 16
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 440 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.2rem', fontWeight: 800 }}>
              Cập Nhật Cam Kết Mẫu 08/CK-TNCN
            </h3>
            <form onSubmit={handleSaveCommitment} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Mã số thuế cá nhân *</label>
                <input
                  type="text"
                  required
                  value={commitmentForm.taxCode}
                  onChange={e => setCommitmentForm({ ...commitmentForm, taxCode: e.target.value })}
                  placeholder="Bắt buộc phải có MST cá nhân..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Ngày hết hạn cam kết *</label>
                <input
                  type="date"
                  required
                  value={commitmentForm.validUntil}
                  onChange={e => setCommitmentForm({ ...commitmentForm, validUntil: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Đường dẫn file scan cam kết *</label>
                <input
                  type="text"
                  required
                  value={commitmentForm.fileUrl}
                  onChange={e => setCommitmentForm({ ...commitmentForm, fileUrl: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', marginTop: 4 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setShowCommitmentModal(false)}
                  style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#10B981', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Xác Nhận Hợp Lệ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
