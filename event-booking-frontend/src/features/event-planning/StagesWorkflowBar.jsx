import React, { useState, useEffect } from 'react';
import {
  CheckCircle, Clock, Lock, RefreshCw
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';

/**
 * 10 Giai đoạn chuẩn hóa của Lumina EMS & 2 Luồng song song
 */
const DEFAULT_STAGES = [
  {
    index: 0,
    code: 'STAGE_0_REQUEST',
    name: 'Tiếp nhận yêu cầu',
    primaryOwnerLabel: 'Nhân viên tổ chức (phân công theo yêu cầu)',
    collaboratorsLabel: 'Khách hàng B2B',
    gateCode: 'GATE_0_REQUEST',
    gateLabel: 'Đủ thông tin tối thiểu, ngày hợp lệ'
  },
  {
    index: 1,
    code: 'STAGE_1_SCREENING',
    name: 'Sàng lọc khả thi',
    primaryOwnerLabel: 'Nhân viên tổ chức',
    collaboratorsLabel: 'Quản lý (nếu vượt ngưỡng), Pháp chế',
    gateCode: 'GATE_1_SCREENING',
    gateLabel: 'Đạt địa điểm, nghệ sĩ, ngân sách, thời gian xin phép; không đạt thì báo khách thẳng'
  },
  {
    index: 2,
    code: 'STAGE_2_PROPOSAL_CONTRACT',
    name: 'Báo giá và hợp đồng',
    primaryOwnerLabel: 'Nhân viên tổ chức (làm việc với khách, chọn mô hình A hoặc B)',
    collaboratorsLabel: 'Tài chính (giá, cọc), Pháp chế (hợp đồng), Quản lý duyệt',
    gateCode: 'GATE_2_CONTRACT_DEPOSIT',
    gateLabel: 'Đã ký và đã cọc; đã chốt mô hình bán vé và người bán'
  },
  {
    index: 3,
    code: 'STAGE_3_DETAILED_PLAN',
    name: 'Kế hoạch chi tiết và duyệt',
    primaryOwnerLabel: 'Nhân viên tổ chức (cả hạng vé và giá)',
    collaboratorsLabel: 'Quản lý duyệt',
    gateCode: 'GATE_3_DETAILED_PLAN',
    gateLabel: 'Quản lý duyệt, ngân sách khóa'
  },
  {
    index: 5,
    code: 'STAGE_5_TICKET_LAUNCH',
    name: 'Mở bán',
    primaryOwnerLabel: 'Nhân viên bán vé (đăng bài, lịch mở bán, đợt bán)',
    collaboratorsLabel: 'Nhân viên tổ chức xác nhận "đủ điều kiện mở bán"',
    gateCode: 'GATE_5_TICKET_LAUNCH',
    gateLabel: 'Đủ điều kiện mở bán'
  },
  {
    index: 6,
    code: 'STAGE_6_PRODUCTION_PREP',
    name: 'Sản xuất và chuẩn bị',
    primaryOwnerLabel: 'Nhân viên tổ chức (điều phối)',
    collaboratorsLabel: 'Production/nhà cung cấp, HR',
    gateCode: 'GATE_6_CHECKLIST_D7',
    gateLabel: 'Checklist D-7'
  },
  {
    index: 7,
    code: 'STAGE_7_SETUP_REHEARSAL',
    name: 'Lắp dựng và tổng duyệt',
    primaryOwnerLabel: 'Nhân viên tổ chức',
    collaboratorsLabel: 'Production',
    gateCode: 'GATE_7_CHECKLIST_D1',
    gateLabel: 'Checklist D-1, nghiệm thu an toàn'
  },
  {
    index: 8,
    code: 'STAGE_8_EVENT_DAY',
    name: 'Ngày diễn',
    primaryOwnerLabel: 'Nhân viên tổ chức (chỉ huy hiện trường)',
    collaboratorsLabel: 'Trưởng ca, nhân sự thời vụ; nhân viên bán vé hỗ trợ quầy vé nếu có',
    gateCode: 'GATE_8_GO_NO_GO',
    gateLabel: 'Go/No-go ở giờ cố định'
  },
  {
    index: 9,
    code: 'STAGE_9_POST_EVENT',
    name: 'Hậu kỳ',
    primaryOwnerLabel: 'Nhân viên tổ chức (nghiệm thu, báo cáo cho khách)',
    collaboratorsLabel: 'Tài chính (đối soát, quyết toán); nhân viên bán vé chốt vé & hoàn tiền',
    gateCode: 'GATE_9_POST_EVENT',
    gateLabel: 'Đóng sự kiện'
  }
];

/**
 * Xác định giai đoạn tuần tự tiếp theo (Giai đoạn 4 là luồng Pháp lý song song, nên từ 3 sẽ tiến lên 5)
 */
function getNextStageIndex(currentIdx) {
  if (currentIdx === 3) return 5;
  return currentIdx + 1;
}

export default function StagesWorkflowBar({
  event,
  currentUser,
  onRefresh
}) {
  const [stagesOverview, setStagesOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedStage, setSelectedStage] = useState(null);
  const [advancing, setAdvancing] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);

  // Form states cho xử lý cổng
  const [contractForm, setContractForm] = useState({
    contractSigned: false,
    depositConfirmed: false,
    depositAmount: 0,
    salesModelSelected: 'MODEL_A',
    sellerTaxId: '',
    sellerName: ''
  });
  const [legalForm, setLegalForm] = useState({
    status: 'IN_PROGRESS',
    permitNumber: '',
    notes: ''
  });
  const [salesAlertForm, setSalesAlertForm] = useState({
    slowSalesAlert: false,
    slowSalesReason: ''
  });

  const loadStagesOverview = async () => {
    if (!event?._id && !event?.id) return;
    const eventId = event._id || event.id;
    setLoading(true);
    try {
      const q = `
        query GetOverview($id: ID!) {
          getEventStagesOverview(eventId: $id) {
            currentStageIndex
            currentStageCode
            organizerConfirmedLaunch
            stages {
              index
              code
              name
              primaryOwnerRole
              primaryOwnerLabel
              collaboratorsLabel
              gateCode
              gateLabel
              isParallel
              parallelSpan
              gatePassed
              gateErrors
              gateWarnings
              isCurrent
              isCompleted
            }
            legalStream {
              status
              permitNumber
              fileUrl
              approvedAt
              notes
            }
            ticketingSalesStream {
              status
              ticketsSold
              ticketsRevenue
              refundRequestsCount
              groupSalesCount
              salesPacePercent
              slowSalesAlert
              slowSalesReason
              lastReportedAt
            }
            checklistD7 {
              key
              title
              isDone
              notes
            }
            dDayChecklist {
              key
              title
              isDone
              notes
            }
            goNoGoChecklist {
              key
              title
              isPassed
              notes
            }
            goNoGoDecision {
              decision
              decisionTime
              decidedAt
              notes
            }
          }
        }
      `;
      const res = await fetchGraphQL(q, { id: eventId });
      if (res?.data?.getEventStagesOverview) {
        setStagesOverview(res.data.getEventStagesOverview);
      }
    } catch (err) {
      console.warn('Lỗi khi tải tổng quan 10 giai đoạn:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStagesOverview();
  }, [event?._id, event?.id, event?.currentStageIndex, event?.status, event?.lifecycleStatus]);

  // Đồng bộ form khi có event/stagesOverview
  useEffect(() => {
    if (event) {
      setContractForm({
        contractSigned: Boolean(event.contractSigned || event.status !== 'Draft'),
        depositConfirmed: Boolean(event.depositConfirmed || (event.depositAmount || 0) > 0),
        depositAmount: event.depositAmount || 0,
        salesModelSelected: event.salesModelSelected || 'MODEL_A',
        sellerTaxId: event.sellerTaxId || '',
        sellerName: event.sellerName || event.customerName || ''
      });
    }
    if (stagesOverview?.legalStream) {
      setLegalForm({
        status: stagesOverview.legalStream.status || 'IN_PROGRESS',
        permitNumber: stagesOverview.legalStream.permitNumber || '',
        notes: stagesOverview.legalStream.notes || ''
      });
    }
    if (stagesOverview?.ticketingSalesStream) {
      setSalesAlertForm({
        slowSalesAlert: Boolean(stagesOverview.ticketingSalesStream.slowSalesAlert),
        slowSalesReason: stagesOverview.ticketingSalesStream.slowSalesReason || ''
      });
    }
  }, [event, stagesOverview]);

  const currentIdx = stagesOverview?.currentStageIndex !== undefined 
    ? stagesOverview.currentStageIndex 
    : (event?.currentStageIndex || 0);

  // Chuyển sang giai đoạn tiếp theo
  const handleAdvanceStage = async (targetIndex) => {
    if (!window.confirm(`Bạn có chắc chắn muốn chuyển sang Giai đoạn ${targetIndex} không? Hệ thống sẽ kiểm tra nghiêm ngặt Cổng kiểm soát của giai đoạn hiện tại.`)) {
      return;
    }
    setAdvancing(true);
    setActionMessage(null);
    try {
      const eventId = event._id || event.id;
      const mutation = `
        mutation Advance($eventId: ID!, $targetIndex: Int!, $reason: String) {
          advanceEventStage(eventId: $eventId, targetStageIndex: $targetIndex, reason: $reason) {
            id
            currentStageIndex
            currentStageCode
            lifecycleStatus
            status
          }
        }
      `;
      const res = await fetchGraphQL(mutation, {
        eventId,
        targetIndex,
        reason: `Chuyển sang Giai đoạn ${targetIndex} bởi ${currentUser?.fullname || currentUser?.username || 'nhân sự Lumina'}`
      });

      if (res?.errors && res.errors.length > 0) {
        throw new Error(res.errors[0].message);
      }

      setActionMessage({ type: 'success', text: `✅ Đã chuyển thành công sang Giai đoạn ${targetIndex}!` });
      await loadStagesOverview();
      if (onRefresh) onRefresh();
    } catch (err) {
      setActionMessage({ type: 'error', text: `❌ ${err.message}` });
    } finally {
      setAdvancing(false);
    }
  };

  // Cập nhật hợp đồng & cọc (Giai đoạn 2)
  const handleSaveContractDeposit = async () => {
    try {
      const eventId = event._id || event.id;
      const mutation = `
        mutation UpdateCD($eventId: ID!, $contractSigned: Boolean, $depositConfirmed: Boolean, $depositAmount: Float, $salesModelSelected: String, $sellerTaxId: String, $sellerName: String) {
          updateEventContractDeposit(
            eventId: $eventId
            contractSigned: $contractSigned
            depositConfirmed: $depositConfirmed
            depositAmount: $depositAmount
            salesModelSelected: $salesModelSelected
            sellerTaxId: $sellerTaxId
            sellerName: $sellerName
          ) {
            id
            contractSigned
            depositConfirmed
            depositAmount
            salesModelSelected
            sellerTaxId
            sellerName
          }
        }
      `;
      await fetchGraphQL(mutation, {
        eventId,
        ...contractForm,
        depositAmount: parseFloat(contractForm.depositAmount) || 0
      });
      setActionMessage({ type: 'success', text: '✅ Đã lưu thông tin Hợp đồng, Cọc & MST người bán!' });
      await loadStagesOverview();
      if (onRefresh) onRefresh();
    } catch (err) {
      setActionMessage({ type: 'error', text: `❌ ${err.message}` });
    }
  };

  // Cập nhật pháp lý (Giai đoạn 4)
  const handleSaveLegalStream = async () => {
    try {
      const eventId = event._id || event.id;
      const mutation = `
        mutation UpdateLegal($eventId: ID!, $status: String!, $permitNumber: String, $notes: String) {
          updateLegalPermitStream(eventId: $eventId, status: $status, permitNumber: $permitNumber, notes: $notes) {
            id
            legalStream {
              status
              permitNumber
              notes
            }
          }
        }
      `;
      await fetchGraphQL(mutation, {
        eventId,
        status: legalForm.status,
        permitNumber: legalForm.permitNumber,
        notes: legalForm.notes
      });
      setActionMessage({ type: 'success', text: '✅ Đã cập nhật văn bản chấp thuận Pháp lý!' });
      await loadStagesOverview();
      if (onRefresh) onRefresh();
    } catch (err) {
      setActionMessage({ type: 'error', text: `❌ ${err.message}` });
    }
  };

  // Xác nhận mở bán từ nhân viên tổ chức (Giai đoạn 5)
  const handleConfirmLaunch = async () => {
    try {
      const eventId = event._id || event.id;
      const mutation = `
        mutation ConfirmLaunch($eventId: ID!, $confirmed: Boolean!) {
          confirmOrganizerTicketLaunch(eventId: $eventId, confirmed: $confirmed) {
            id
            organizerConfirmedLaunch
          }
        }
      `;
      await fetchGraphQL(mutation, { eventId, confirmed: true });
      setActionMessage({ type: 'success', text: '✅ Nhân viên tổ chức đã xác nhận "Đủ điều kiện mở bán"!' });
      await loadStagesOverview();
      if (onRefresh) onRefresh();
    } catch (err) {
      setActionMessage({ type: 'error', text: `❌ ${err.message}` });
    }
  };

  // Toggle Checklist D-7 (Giai đoạn 6)
  const handleToggleD7 = async (key, currentStatus) => {
    try {
      const eventId = event._id || event.id;
      const mutation = `
        mutation ToggleD7($eventId: ID!, $key: String!, $isDone: Boolean!) {
          toggleChecklistD7Item(eventId: $eventId, key: $key, isDone: $isDone) {
            id
            checklistD7 {
              key
              title
              isDone
            }
          }
        }
      `;
      await fetchGraphQL(mutation, { eventId, key, isDone: !currentStatus });
      await loadStagesOverview();
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(`Lỗi: ${err.message}`);
    }
  };

  // Toggle Checklist D-1 (Giai đoạn 7)
  const handleToggleD1 = async (key, currentStatus) => {
    try {
      const eventId = event._id || event.id;
      const mutation = `
        mutation ToggleD1($eventId: ID!, $key: String!, $isDone: Boolean!) {
          toggleChecklistD1Item(eventId: $eventId, key: $key, isDone: $isDone) {
            id
            dDayChecklist {
              key
              title
              isDone
            }
          }
        }
      `;
      await fetchGraphQL(mutation, { eventId, key, isDone: !currentStatus });
      await loadStagesOverview();
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(`Lỗi: ${err.message}`);
    }
  };

  // Chốt quyết định Go / No-Go (Giai đoạn 8)
  const handleSubmitGoNoGo = async (decision) => {
    try {
      const eventId = event._id || event.id;
      const checklistKeys = (stagesOverview?.goNoGoChecklist || []).map(c => c.key);
      const mutation = `
        mutation GNG($eventId: ID!, $decision: String!, $checklistKeys: [String]!, $notes: String) {
          submitGoNoGoDecision(eventId: $eventId, decision: $decision, checklistKeys: $checklistKeys, notes: $notes) {
            id
            goNoGoDecision {
              decision
              decisionTime
              decidedAt
              notes
            }
          }
        }
      `;
      await fetchGraphQL(mutation, {
        eventId,
        decision,
        checklistKeys,
        notes: `Chốt quyết định ${decision} bởi ${currentUser?.fullname || 'Chỉ huy hiện trường'}`
      });
      setActionMessage({ type: 'success', text: `✅ Đã chốt quyết định "${decision}" tại giờ cố định!` });
      await loadStagesOverview();
      if (onRefresh) onRefresh();
    } catch (err) {
      setActionMessage({ type: 'error', text: `❌ ${err.message}` });
    }
  };

  // Bật/tắt cảnh báo bán chậm (Giai đoạn 5b)
  const handleToggleSalesAlert = async () => {
    try {
      const eventId = event._id || event.id;
      const mutation = `
        mutation ReportSales($eventId: ID!, $slowSalesAlert: Boolean, $notes: String) {
          reportTicketingSalesStream(eventId: $eventId, slowSalesAlert: $slowSalesAlert, notes: $notes) {
            id
            ticketingSalesStream {
              status
              slowSalesAlert
              slowSalesReason
            }
          }
        }
      `;
      await fetchGraphQL(mutation, {
        eventId,
        slowSalesAlert: !salesAlertForm.slowSalesAlert,
        notes: salesAlertForm.slowSalesReason || 'Cần điều chỉnh chiến dịch truyền thông và chính sách giá vé'
      });
      setActionMessage({ type: 'success', text: '✅ Đã cập nhật cảnh báo bán vé!' });
      await loadStagesOverview();
      if (onRefresh) onRefresh();
    } catch (err) {
      setActionMessage({ type: 'error', text: `❌ ${err.message}` });
    }
  };

  const stagesList = stagesOverview?.stages?.filter(s => !s.isParallel) || DEFAULT_STAGES;
  const legalStream = stagesOverview?.legalStream || {};
  const ticketingStream = stagesOverview?.ticketingSalesStream || {};

  return (
    <div className="panel" style={{ padding: '16px 20px', borderRadius: 14, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', marginBottom: 18 }}>
      {/* ── HEADER TIẾN TRÌNH ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#00F0FF', boxShadow: '0 0 10px #00F0FF' }} />
          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Quy Trình 10 Giai Đoạn & 2 Luồng Song Song (Vietnam Edition)
          </h3>
          <span style={{ fontSize: '0.74rem', padding: '3px 9px', borderRadius: 12, background: 'rgba(2, 132, 199, 0.12)', color: 'var(--daylight)', fontWeight: 700 }}>
            Giai đoạn hiện tại: #{currentIdx}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="btn outline"
            onClick={loadStagesOverview}
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', fontSize: '0.78rem' }}
          >
            <RefreshCw size={12} className={loading ? 'spin' : ''} /> Kiểm tra lại cổng
          </button>
        </div>
      </div>

      {actionMessage && (
        <div style={{
          padding: '8px 14px', borderRadius: 8, marginBottom: 12, fontSize: '0.82rem',
          background: actionMessage.type === 'success' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
          color: actionMessage.type === 'success' ? '#10B981' : '#EF4444',
          border: `1px solid ${actionMessage.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`
        }}>
          {actionMessage.text}
        </div>
      )}

      {/* ── DẢI 10 GIAI ĐOẠN CHUẨN (TUẦN TỰ) ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))',
        gap: 8,
        paddingBottom: 8
      }}>
        {stagesList.map((st) => {
          const isDone = st.index < currentIdx;
          const isCurrent = st.index === currentIdx;
          const isUpcoming = st.index > currentIdx;
          const hasGateErrors = st.gateErrors && st.gateErrors.length > 0;

          let badgeColor = '#6B7280';
          let badgeBg = 'rgba(107,114,128,0.1)';
          let borderCol = 'var(--border-color)';
          if (isDone) {
            badgeColor = '#10B981';
            badgeBg = 'rgba(16,185,129,0.12)';
            borderCol = 'rgba(16,185,129,0.3)';
          } else if (isCurrent) {
            badgeColor = hasGateErrors ? '#F59E0B' : '#00F0FF';
            badgeBg = hasGateErrors ? 'rgba(245,158,11,0.15)' : 'rgba(2, 132, 199, 0.15)';
            borderCol = hasGateErrors ? '#F59E0B' : '#00F0FF';
          }

          return (
            <div
              key={st.index}
              onClick={() => setSelectedStage(st)}
              style={{
                padding: '10px 8px',
                borderRadius: 10,
                background: badgeBg,
                border: `1px solid ${borderCol}`,
                cursor: 'pointer',
                transition: 'all 0.2s',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: 86
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 900, color: badgeColor }}>
                    #{st.index}
                  </span>
                  {isDone ? (
                    <CheckCircle size={13} color="#10B981" />
                  ) : isCurrent ? (
                    <Clock size={13} color={hasGateErrors ? '#F59E0B' : '#00F0FF'} className="spin-slow" />
                  ) : (
                    <Lock size={12} color="#6B7280" />
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: isCurrent ? 800 : 600, color: isUpcoming ? 'var(--text-muted)' : '#fff', lineHeight: 1.25 }}>
                  {st.name}
                </div>
              </div>

              <div style={{ marginTop: 6, fontSize: '0.68rem', color: isDone ? '#10B981' : isCurrent ? badgeColor : 'var(--text-muted)', fontWeight: 700 }}>
                {isDone ? 'Đã qua cổng' : isCurrent ? (hasGateErrors ? '⚠️ Chưa đủ cổng' : '⚡ Đủ điều kiện') : 'Chờ mở'}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── 2 LUỒNG CHẠY SONG SONG (PARALLEL TRACKS) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
        {/* Luồng 4: Pháp lý (Song song 3 đến 5) */}
        <div style={{
          padding: '10px 14px', borderRadius: 10,
          background: legalStream.status === 'APPROVED' ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.08)',
          border: `1px solid ${legalStream.status === 'APPROVED' ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.3)'}`,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '0.7rem', padding: '1px 6px', borderRadius: 4, background: '#3B82F6', color: '#fff', fontWeight: 800 }}>
                LUỒNG 4 (SONG SONG 3-5)
              </span>
              <strong style={{ fontSize: '0.84rem' }}>Pháp lý & Giấy phép biểu diễn</strong>
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Cổng: Có văn bản chấp thuận trước khi thi công lớn (GĐ 6) • Số: <strong>{legalStream.permitNumber || 'Chưa nộp'}</strong>
            </div>
          </div>
          <button
            className="btn outline"
            onClick={() => setSelectedStage({
              index: 4,
              code: 'STAGE_4_LEGAL_PERMITS',
              name: 'Pháp lý (chạy song song 3 đến 5)',
              primaryOwnerLabel: 'Nhân viên tổ chức',
              collaboratorsLabel: 'Pháp chế',
              gateLabel: 'Có văn bản chấp thuận trước khi thi công lớn'
            })}
            style={{ fontSize: '0.74rem', padding: '4px 10px', borderColor: legalStream.status === 'APPROVED' ? '#10B981' : '#F59E0B', color: legalStream.status === 'APPROVED' ? '#10B981' : '#F59E0B' }}
          >
            {legalStream.status === 'APPROVED' ? '✅ Đã chấp thuận' : '⏳ Cập nhật pháp lý'}
          </button>
        </div>

        {/* Luồng 5b: Bán vé và theo dõi (Song song 5 đến 9) */}
        <div style={{
          padding: '10px 14px', borderRadius: 10,
          background: ticketingStream.slowSalesAlert ? 'rgba(239,68,68,0.1)' : 'rgba(2, 132, 199, 0.08)',
          border: `1px solid ${ticketingStream.slowSalesAlert ? 'rgba(239,68,68,0.3)' : 'rgba(2, 132, 199, 0.3)'}`,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '0.7rem', padding: '1px 6px', borderRadius: 4, background: '#8B5CF6', color: '#fff', fontWeight: 800 }}>
                LUỒNG 5B (SONG SONG 5-9)
              </span>
              <strong style={{ fontSize: '0.84rem' }}>Bán vé & Theo dõi tiến độ</strong>
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Đã bán: <strong>{(ticketingStream.ticketsSold || event?.ticketsSold || 0).toLocaleString('vi-VN')} vé</strong> • 
              Doanh thu: <strong>{((ticketingStream.ticketsRevenue || event?.actualRevenue || 0) / 1000000).toFixed(1)} tr</strong>
              {ticketingStream.slowSalesAlert && <span style={{ color: '#EF4444', fontWeight: 800, marginLeft: 6 }}>⚠️ BÁN CHẬM</span>}
            </div>
          </div>
          <button
            className="btn outline"
            onClick={() => setSelectedStage({
              index: 55,
              code: 'STAGE_5B_TICKET_SALES_MONITORING',
              name: 'Bán vé và theo dõi (song song 5 đến 9)',
              primaryOwnerLabel: 'Nhân viên bán vé (doanh thu vé, tiến độ bán, hoàn và đổi vé)',
              collaboratorsLabel: 'Báo cáo định kỳ cho nhân viên tổ chức',
              gateLabel: 'Không có cổng; có ngưỡng cảnh báo'
            })}
            style={{ fontSize: '0.74rem', padding: '4px 10px', borderColor: '#8B5CF6', color: '#8B5CF6' }}
          >
            📊 Theo dõi vé
          </button>
        </div>
      </div>

      {/* ── CHI TIẾT GIAI ĐOẠN ĐANG CHỌN (STAGE GATE INSPECTOR) ── */}
      {selectedStage && (
        <div style={{
          marginTop: 16,
          padding: '16px 20px',
          borderRadius: 12,
          background: 'rgba(0,0,0,0.3)',
          border: '1px solid var(--daylight)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, borderBottom: '1px solid var(--border-color)', paddingBottom: 12, marginBottom: 14 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.76rem', padding: '2px 8px', borderRadius: 4, background: '#00F0FF', color: '#000', fontWeight: 900 }}>
                  GIAI ĐOẠN {selectedStage.index === 55 ? '5B' : `#${selectedStage.index}`}
                </span>
                <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>{selectedStage.name}</h4>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                👤 <strong>Phụ trách chính:</strong> {selectedStage.primaryOwnerLabel} • 
                🤝 <strong>Phối hợp:</strong> {selectedStage.collaboratorsLabel || 'Không có'}
              </div>
            </div>

            <button
              className="btn outline"
              onClick={() => setSelectedStage(null)}
              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
            >
              Đóng lại
            </button>
          </div>

          {/* CỔNG KIỂM SOÁT (GATE) */}
          <div style={{
            padding: 12, borderRadius: 8,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--border-color)',
            marginBottom: 14
          }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--daylight)', marginBottom: 4 }}>
              🚪 Cổng để qua (Gate): {selectedStage.gateLabel}
            </div>
            {selectedStage.gateErrors && selectedStage.gateErrors.length > 0 ? (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: '0.78rem', color: '#EF4444', fontWeight: 700, marginBottom: 4 }}>
                  Chưa đủ điều kiện qua cổng (Còn {selectedStage.gateErrors.length} điều kiện):
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.78rem', color: '#FCA5A5' }}>
                  {selectedStage.gateErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : selectedStage.gateWarnings && selectedStage.gateWarnings.length > 0 ? (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: '0.78rem', color: '#F59E0B', fontWeight: 700, marginBottom: 4 }}>
                  Lưu ý / Cảnh báo:
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.78rem', color: '#FCD34D' }}>
                  {selectedStage.gateWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 700, marginTop: 4 }}>
                ✅ Đã đáp ứng đầy đủ điều kiện của Cổng kiểm soát này!
              </div>
            )}
          </div>

          {/* ── KHU VỰC THAO TÁC THEO TỪNG GIAI ĐOẠN ── */}

          {/* Giai đoạn 2: Hợp đồng & Cọc & MST */}
          {selectedStage.index === 2 && (
            <div style={{ padding: 14, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 10, color: '#F59E0B' }}>
                📝 Xác nhận Hợp đồng, Đặt cọc & Người bán (Giai đoạn 2)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, fontSize: '0.82rem' }}>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={contractForm.contractSigned}
                      onChange={(e) => setContractForm(prev => ({ ...prev, contractSigned: e.target.checked }))}
                    />
                    <strong>Hợp đồng đã ký</strong>
                  </label>
                </div>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={contractForm.depositConfirmed}
                      onChange={(e) => setContractForm(prev => ({ ...prev, depositConfirmed: e.target.checked }))}
                    />
                    <strong>Kế toán đã xác nhận cọc</strong>
                  </label>
                </div>
                <div>
                  <label style={{ color: 'var(--text-muted)' }}>Mô hình bán vé:</label>
                  <select
                    className="input"
                    value={contractForm.salesModelSelected}
                    onChange={(e) => setContractForm(prev => ({ ...prev, salesModelSelected: e.target.value }))}
                    style={{ width: '100%', marginTop: 4, padding: 6, fontSize: '0.82rem' }}
                  >
                    <option value="MODEL_A">Mô hình A (Khách tự bán & nhận tiền)</option>
                    <option value="MODEL_B">Mô hình B (Lumina bán hộ, hưởng hoa hồng)</option>
                  </select>
                </div>
                <div>
                  <label style={{ color: 'var(--text-muted)' }}>Mã số thuế người bán (MST 10 hoặc 14 số):</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="VD: 0312345678"
                    value={contractForm.sellerTaxId}
                    onChange={(e) => setContractForm(prev => ({ ...prev, sellerTaxId: e.target.value }))}
                    style={{ width: '100%', marginTop: 4, padding: 6, fontSize: '0.82rem' }}
                  >
                  </input>
                </div>
              </div>
              <div style={{ marginTop: 10, textAlign: 'right' }}>
                <button className="btn" onClick={handleSaveContractDeposit} style={{ padding: '6px 14px', fontSize: '0.8rem' }}>
                  Lưu dữ liệu Giai đoạn 2
                </button>
              </div>
            </div>
          )}

          {/* Giai đoạn 4: Luồng Pháp lý song song */}
          {selectedStage.index === 4 && (
            <div style={{ padding: 14, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 10, color: '#3B82F6' }}>
                ⚖️ Luồng Pháp lý & Giấy phép biểu diễn (Chạy song song 3 đến 5)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: '0.82rem' }}>
                <div>
                  <label style={{ color: 'var(--text-muted)' }}>Trạng thái văn bản chấp thuận:</label>
                  <select
                    className="input"
                    value={legalForm.status}
                    onChange={(e) => setLegalForm(prev => ({ ...prev, status: e.target.value }))}
                    style={{ width: '100%', marginTop: 4, padding: 6, fontSize: '0.82rem' }}
                  >
                    <option value="NOT_STARTED">Chưa nộp hồ sơ</option>
                    <option value="IN_PROGRESS">Đang xử lý tại Sở VH-TT</option>
                    <option value="APPROVED">✅ ĐÃ CẤP VĂN BẢN CHẤP THUẬN</option>
                    <option value="REJECTED">Bị từ chối</option>
                  </select>
                </div>
                <div>
                  <label style={{ color: 'var(--text-muted)' }}>Số văn bản / Số giấy phép:</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="VD: GP-128/SVHTT-BDNT"
                    value={legalForm.permitNumber}
                    onChange={(e) => setLegalForm(prev => ({ ...prev, permitNumber: e.target.value }))}
                    style={{ width: '100%', marginTop: 4, padding: 6, fontSize: '0.82rem' }}
                  />
                </div>
              </div>
              <div style={{ marginTop: 10, textAlign: 'right' }}>
                <button className="btn" onClick={handleSaveLegalStream} style={{ padding: '6px 14px', fontSize: '0.8rem' }}>
                  Lưu văn bản Pháp lý
                </button>
              </div>
            </div>
          )}

          {/* Giai đoạn 5: Xác nhận mở bán */}
          {selectedStage.index === 5 && (
            <div style={{ padding: 14, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 6, color: 'var(--daylight)' }}>
                🎟️ Cổng Mở bán (Nhân viên tổ chức xác nhận)
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                Nhân viên tổ chức cần xác nhận sự kiện đã hoàn tất khâu chuẩn bị để Nhân viên bán vé được phép đăng bài & mở cổng bán vé.
              </div>
              {stagesOverview?.organizerConfirmedLaunch ? (
                <div style={{ color: '#10B981', fontWeight: 800, fontSize: '0.85rem' }}>
                  ✅ Nhân viên tổ chức đã xác nhận "Đủ điều kiện mở bán"!
                </div>
              ) : (
                <button className="btn" onClick={handleConfirmLaunch} style={{ padding: '7px 16px', fontSize: '0.82rem' }}>
                  ✍️ Xác Nhận "Đủ Điều Kiện Mở Bán"
                </button>
              )}
            </div>
          )}

          {/* Giai đoạn 5b: Bán vé và theo dõi song song */}
          {selectedStage.index === 55 && (
            <div style={{ padding: 14, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 6, color: '#8B5CF6' }}>
                📊 Theo dõi Bán vé & Cảnh báo bán chậm (Giai đoạn 5b)
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                Nhân viên bán vé theo dõi doanh thu vé, tiến độ bán, hoàn và đổi vé, vé đoàn và báo cáo định kỳ cho nhân viên tổ chức.
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  className="btn"
                  onClick={handleToggleSalesAlert}
                  style={{
                    padding: '7px 16px', fontSize: '0.82rem',
                    background: salesAlertForm.slowSalesAlert ? '#10B981' : '#EF4444',
                    color: '#fff'
                  }}
                >
                  {salesAlertForm.slowSalesAlert ? 'Tắt cờ cảnh báo bán chậm' : '⚠️ Bật cờ CẢNH BÁO BÁN CHẬM'}
                </button>
                <input
                  type="text"
                  className="input"
                  placeholder="Ghi chú lý do bán chậm (nếu có)..."
                  value={salesAlertForm.slowSalesReason}
                  onChange={(e) => setSalesAlertForm(prev => ({ ...prev, slowSalesReason: e.target.value }))}
                  style={{ flex: 1, padding: 6, fontSize: '0.82rem' }}
                />
              </div>
            </div>
          )}

          {/* Giai đoạn 6: Checklist D-7 */}
          {selectedStage.index === 6 && (
            <div style={{ padding: 14, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 10, color: '#10B981' }}>
                📋 Danh mục Checklist D-7 (Cổng qua Giai đoạn 6)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(stagesOverview?.checklistD7 || []).map((item) => (
                  <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.83rem' }}>
                    <input
                      type="checkbox"
                      checked={item.isDone}
                      onChange={() => handleToggleD7(item.key, item.isDone)}
                      style={{ width: 16, height: 16 }}
                    />
                    <span style={{ textDecoration: item.isDone ? 'line-through' : 'none', color: item.isDone ? 'var(--text-muted)' : '#fff' }}>
                      {item.title}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Giai đoạn 7: Checklist D-1 */}
          {selectedStage.index === 7 && (
            <div style={{ padding: 14, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 10, color: '#10B981' }}>
                📋 Danh mục Checklist D-1 (8 việc tiêu chuẩn & nghiệm thu an toàn)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(stagesOverview?.dDayChecklist || []).map((item) => (
                  <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.83rem' }}>
                    <input
                      type="checkbox"
                      checked={item.isDone}
                      onChange={() => handleToggleD1(item.key, item.isDone)}
                      style={{ width: 16, height: 16 }}
                    />
                    <span style={{ textDecoration: item.isDone ? 'line-through' : 'none', color: item.isDone ? 'var(--text-muted)' : '#fff' }}>
                      {item.title}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Giai đoạn 8: Quyết định Go / No-Go */}
          {selectedStage.index === 8 && (
            <div style={{ padding: 14, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 6, color: '#EC4899' }}>
                ⚡ Điểm kiểm soát Go / No-Go ở giờ cố định (14:00 Ngày diễn)
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                Chỉ huy hiện trường cùng các trưởng ca chốt kiểm tra an ninh, PCCC, kỹ thuật âm thanh/ánh sáng, thời tiết và hệ thống quét vé QR.
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  className="btn"
                  onClick={() => handleSubmitGoNoGo('GO')}
                  style={{ padding: '8px 20px', background: '#10B981', color: '#fff', fontWeight: 800, fontSize: '0.85rem' }}
                >
                  🚀 CHỐT "GO" (SẴN SÀNG KHAI MẠC SHOW)
                </button>
                <button
                  className="btn outline"
                  onClick={() => handleSubmitGoNoGo('NO_GO')}
                  style={{ padding: '8px 20px', borderColor: '#EF4444', color: '#EF4444', fontWeight: 800, fontSize: '0.85rem' }}
                >
                  🛑 CHỐT "NO-GO" (TẠM HOÃN DO RỦI RO)
                </button>
                {stagesOverview?.goNoGoDecision?.decision && stagesOverview.goNoGoDecision.decision !== 'PENDING' && (
                  <span style={{ fontSize: '0.84rem', fontWeight: 800, color: stagesOverview.goNoGoDecision.decision === 'GO' ? '#10B981' : '#EF4444' }}>
                    Trạng thái hiện tại: {stagesOverview.goNoGoDecision.decision}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* NÚT CHUYỂN GIAI ĐOẠN TIẾP THEO */}
          {selectedStage.index === currentIdx && currentIdx < 9 && (
            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                className="btn"
                disabled={advancing}
                onClick={() => handleAdvanceStage(getNextStageIndex(currentIdx))}
                style={{
                  padding: '9px 24px',
                  fontSize: '0.88rem',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                  color: '#FFFFFF'
                }}
              >
                {advancing ? 'Đang kiểm tra cổng...' : `Tiến Lên Giai Đoạn #${getNextStageIndex(currentIdx)} →`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

