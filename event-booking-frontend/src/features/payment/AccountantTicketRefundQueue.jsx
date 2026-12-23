import React, { useState, useEffect, useMemo } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  XCircle,
  Landmark,
  AlertCircle,
  QrCode,
  X,
  Printer,
  Download,
  Search,
  CheckSquare,
  AlertTriangle
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import { createAppSocket } from '../../api/config';

const HIGH_VALUE_SINGLE_VND = 5000000; // >= 5.000.000 ₫ / đơn lẻ
const HIGH_VALUE_BATCH_VND = 20000000; // >= 20.000.000 ₫ / tổng lô hoặc danh sách chi

const fmtMoney = (v) => `${Number(v || 0).toLocaleString('vi-VN')}\u00A0₫`;
const fmtPlainNumber = (v) => Number(v || 0).toLocaleString('vi-VN');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Đọc số tiền VND thành chữ tiếng Việt phục vụ Bảng kê / Ủy nhiệm chi Kế toán
 */
function readVndToVietnameseWords(amount) {
  const num = Math.round(Math.abs(Number(amount || 0)));
  if (num === 0) return 'Không đồng';
  const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ'];

  const readTriple = (triple, showZeroHundred) => {
    const h = Math.floor(triple / 100);
    const t = Math.floor((triple % 100) / 10);
    const u = triple % 10;
    const parts = [];

    if (h > 0 || showZeroHundred) {
      parts.push(`${digits[h]} trăm`);
    }
    if (t > 1) {
      parts.push(`${digits[t]} mươi`);
      if (u === 1) parts.push('mốt');
      else if (u === 4) parts.push('tư');
      else if (u === 5) parts.push('lăm');
      else if (u > 0) parts.push(digits[u]);
    } else if (t === 1) {
      parts.push('mười');
      if (u === 5) parts.push('lăm');
      else if (u > 0) parts.push(digits[u]);
    } else if (t === 0 && u > 0) {
      if (h > 0 || showZeroHundred) parts.push('lẻ');
      parts.push(digits[u]);
    }
    return parts.join(' ');
  };

  const groups = [];
  let remaining = num;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const words = [];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    const g = groups[i];
    if (g > 0) {
      const showZeroHundred = i < groups.length - 1;
      const chunk = readTriple(g, showZeroHundred);
      words.push(units[i] ? `${chunk} ${units[i]}` : chunk);
    }
  }

  const sentence = words.join(' ').replace(/\s+/g, ' ').trim();
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ' đồng chẵn.';
}

function buildRefundVietQrUrl(item) {
  const bankMap = {
    vietcombank: 'VCB',
    mbbank: 'MB',
    mb: 'MB',
    techcombank: 'TCB',
    acb: 'ACB',
    bidv: 'BIDV',
    vietinbank: 'ICB',
    vpbank: 'VPB',
    tpbank: 'TPB',
    sacombank: 'STB',
    agribank: 'VBA',
    vib: 'VIB',
    hdbank: 'HDB'
  };
  const key = String(item.bankName || 'MBBank').toLowerCase().replace(/[\s\-_.]+/g, '');
  const code = bankMap[key] || encodeURIComponent(item.bankName || 'MB');
  const acc = encodeURIComponent(String(item.bankAccount || '').trim());
  const amt = Math.round(Number(item.amount || 0));
  const info = encodeURIComponent(`HOANVE ${String(item.orderId || '').slice(-6).toUpperCase()}`);
  const holder = encodeURIComponent(String(item.accountHolder || '').toUpperCase());
  return `https://img.vietqr.io/image/${code}-${acc}-compact2.png?amount=${amt}&addInfo=${info}&accountName=${holder}`;
}

export default function AccountantTicketRefundQueue() {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [amountFilter, setAmountFilter] = useState('ALL'); // ALL | HIGH_VALUE
  const [searchQuery, setSearchQuery] = useState('');
  const [pageSize, setPageSize] = useState(15);
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  // Modal xử lý đơn lẻ
  const [activeModal, setActiveModal] = useState(null); // { item, mode: 'APPROVE' | 'REJECT' }
  const [bankRefInput, setBankRefInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [singleHighValChecked, setSingleHighValChecked] = useState(false);

  // Modal xử lý theo lô (Batch)
  const [batchModalMode, setBatchModalMode] = useState(null); // 'APPROVE' | 'REJECT' | null
  const [batchRefInput, setBatchRefInput] = useState('');
  const [batchNoteInput, setBatchNoteInput] = useState('');
  const [batchApprovalChecked, setBatchApprovalChecked] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`query {
        getTicketRefundRequests {
          id
          orderId
          eventId
          eventTitle
          eventDate
          memberName
          memberEmail
          zoneName
          seatLabel
          quantity
          orderAmount
          refundPercent
          amount
          feeAmount
          daysBeforeEvent
          policyLabel
          bankName
          bankAccount
          accountHolder
          reason
          status
          bankReference
          adminNote
          processedByName
          processedAt
          createdAt
        }
      }`);
      const loaded = res?.getTicketRefundRequests || [];
      setRequests(loaded);
      // Giữ lại các lựa chọn vẫn còn đang ở trạng thái Pending
      const stillPendingSet = new Set(loaded.filter(r => r.status === 'Pending').map(r => r.id));
      setSelectedIds(prev => prev.filter(id => stillPendingSet.has(id)));
    } catch (err) {
      setNotice({ type: 'error', text: 'Không thể tải danh sách yêu cầu hoàn vé: ' + err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
    const socket = createAppSocket();
    socket.on('ticket-refund-requested', () => loadRequests());
    socket.on('ticket-refund-updated', () => loadRequests());
    return () => socket.disconnect();
  }, []);

  // Danh mục sự kiện có phát sinh yêu cầu hoàn vé
  const eventOptions = useMemo(() => {
    const map = new Map();
    requests.forEach(r => {
      const key = r.eventId || r.eventTitle || 'OTHER';
      if (!map.has(key)) {
        map.set(key, { id: key, title: r.eventTitle || 'Sự kiện khác', count: 0 });
      }
      map.get(key).count += 1;
    });
    return Array.from(map.values());
  }, [requests]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter(r => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (eventFilter !== 'ALL' && (r.eventId || r.eventTitle || 'OTHER') !== eventFilter) return false;
      if (amountFilter === 'HIGH_VALUE' && Number(r.amount || 0) < HIGH_VALUE_SINGLE_VND) return false;
      if (q) {
        const hay = [
          r.orderId,
          r.orderId?.slice(-6),
          r.eventTitle,
          r.memberName,
          r.accountHolder,
          r.bankName,
          r.bankAccount,
          r.seatLabel,
          r.bankReference,
          r.reason
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, statusFilter, eventFilter, amountFilter, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, eventFilter, amountFilter, searchQuery, pageSize]);

  const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedItems = useMemo(() => {
    if (pageSize === 0) return filtered;
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const pendingList = requests.filter(r => r.status === 'Pending');
  const processedList = requests.filter(r => r.status === 'Processed');
  const pendingTotalVnd = pendingList.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalRefundedVnd = processedList.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalRetainedFeeVnd = processedList.reduce((s, r) => s + Number(r.feeAmount || 0), 0);
  const highValuePendingCount = pendingList.filter(r => Number(r.amount || 0) >= HIGH_VALUE_SINGLE_VND).length;

  const filteredPendingIds = useMemo(
    () => filtered.filter(r => r.status === 'Pending').map(r => r.id),
    [filtered]
  );

  const selectedItems = useMemo(() => {
    const idSet = new Set(selectedIds);
    return requests.filter(r => idSet.has(r.id) && r.status === 'Pending');
  }, [requests, selectedIds]);

  const selectedTotalVnd = selectedItems.reduce((s, r) => s + Number(r.amount || 0), 0);
  const isSelectedHighValue =
    selectedTotalVnd >= HIGH_VALUE_BATCH_VND ||
    selectedItems.some(r => Number(r.amount || 0) >= HIGH_VALUE_SINGLE_VND);

  const allFilteredPendingSelected =
    filteredPendingIds.length > 0 && filteredPendingIds.every(id => selectedIds.includes(id));

  const toggleSelectOne = (id) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const toggleSelectAllFilteredPending = () => {
    if (allFilteredPendingSelected) {
      const removeSet = new Set(filteredPendingIds);
      setSelectedIds(prev => prev.filter(id => !removeSet.has(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...filteredPendingIds])));
    }
  };

  // Danh sách dùng để In bảng kê / Xuất CSV: ưu tiên các đơn đang tích chọn; nếu không tích chọn thì lấy toàn bộ danh sách đang lọc
  const exportTargetItems = selectedItems.length > 0 ? selectedItems : filtered;

  /**
   * XUẤT FILE EXCEL / CSV ỦY NHIỆM CHI LÔ NGÂN HÀNG (UTF-8 BOM)
   */
  const handleExportCsv = () => {
    if (exportTargetItems.length === 0) {
      setNotice({ type: 'error', text: 'Không có dòng dữ liệu hoàn vé nào để xuất file.' });
      return;
    }

    const statusVi = {
      Pending: 'Chờ chi hoàn',
      Processed: 'Đã hoàn tiền',
      Rejected: 'Đã từ chối',
      Cancelled: 'Khách tự rút'
    };

    const headers = [
      'STT',
      'Mã đơn vé',
      'Sự kiện',
      'Ngày diễn',
      'Hạng vé / Khán đài',
      'Vị trí ghế',
      'Số lượng vé',
      'Khách hàng',
      'Ngân hàng nhận',
      'Số tài khoản nhận',
      'Chủ tài khoản',
      'Giá trị đơn gốc (VND)',
      'Tỷ lệ hoàn (%)',
      'Phí hủy giữ lại (VND)',
      'Số tiền thực hoàn (VND)',
      'Nội dung chuyển khoản gợi ý',
      'Trạng thái',
      'Mã giao dịch NH',
      'Người xử lý',
      'Lý do khách hoàn'
    ];

    const escapeCsv = (val) => {
      const str = String(val ?? '').replace(/\r?\n/g, ' ').trim();
      if (/[",]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
      return str;
    };

    const rows = exportTargetItems.map((r, idx) => {
      const shortOrder = String(r.orderId || '').slice(-6).toUpperCase();
      // Giữ số 0 đầu của số tài khoản khi mở bằng Microsoft Excel
      const safeBankAcc = r.bankAccount ? `="${String(r.bankAccount).trim()}"` : '';
      return [
        idx + 1,
        `#${shortOrder}`,
        r.eventTitle || '',
        r.eventDate || '',
        r.zoneName || '',
        r.seatLabel || '',
        r.quantity || 1,
        r.memberName || '',
        r.bankName || '',
        safeBankAcc,
        r.accountHolder || '',
        Math.round(Number(r.orderAmount || 0)),
        r.refundPercent ?? 100,
        Math.round(Number(r.feeAmount || 0)),
        Math.round(Number(r.amount || 0)),
        `HOANVE ${shortOrder}`,
        statusVi[r.status] || r.status,
        r.bankReference || '',
        r.processedByName || '',
        r.reason || ''
      ].map(escapeCsv).join(',');
    });

    const totalOrderAmt = exportTargetItems.reduce((s, r) => s + Math.round(Number(r.orderAmount || 0)), 0);
    const totalFeeAmt = exportTargetItems.reduce((s, r) => s + Math.round(Number(r.feeAmount || 0)), 0);
    const totalRefundAmt = exportTargetItems.reduce((s, r) => s + Math.round(Number(r.amount || 0)), 0);

    rows.push(
      [
        '',
        'TỔNG CỘNG',
        `${exportTargetItems.length} đơn vé`,
        '',
        '',
        '',
        exportTargetItems.reduce((s, r) => s + Number(r.quantity || 1), 0),
        '',
        '',
        '',
        '',
        totalOrderAmt,
        '',
        totalFeeAmt,
        totalRefundAmt,
        '',
        '',
        '',
        '',
        ''
      ].map(escapeCsv).join(',')
    );

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `Bang_Ke_Hoan_Ve_Lumina_${stamp}_${exportTargetItems.length}don.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setNotice({
      type: 'success',
      text: `Đã xuất file bảng kê Excel/CSV gồm ${exportTargetItems.length} đơn hoàn vé (Tổng thực hoàn: ${fmtMoney(totalRefundAmt)}) để nộp ngân hàng chi lô hoặc lưu chứng từ.`
    });
  };

  /**
   * IN BẢNG KÊ ĐỐI SOÁT & ỦY NHIỆM CHI HOÀN VÉ CHUẨN A4 (CÓ TỔNG HỢP NGÂN HÀNG, ĐỌC SỐ BẰNG CHỮ & 3 CHỮ KÝ DUYỆT CHI)
   */
  const handlePrintRefundSchedule = () => {
    if (exportTargetItems.length === 0) {
      setNotice({ type: 'error', text: 'Không có đơn hoàn vé nào trong danh sách để in bảng kê.' });
      return;
    }

    const now = new Date();
    const docCode = `BK-HV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    const totalOrderVnd = exportTargetItems.reduce((s, r) => s + Number(r.orderAmount || 0), 0);
    const totalFeeVnd = exportTargetItems.reduce((s, r) => s + Number(r.feeAmount || 0), 0);
    const totalPayoutVnd = exportTargetItems.reduce((s, r) => s + Number(r.amount || 0), 0);
    const totalTickets = exportTargetItems.reduce((s, r) => s + Number(r.quantity || 1), 0);
    const isLargeReport =
      totalPayoutVnd >= HIGH_VALUE_BATCH_VND ||
      exportTargetItems.some(r => Number(r.amount || 0) >= HIGH_VALUE_SINGLE_VND);

    // Tổng hợp theo từng ngân hàng thụ hưởng để Kế toán đối chiếu lệnh chi lô
    const bankSummaryMap = new Map();
    exportTargetItems.forEach(r => {
      const bName = (r.bankName || 'Chưa rõ NH').trim();
      if (!bankSummaryMap.has(bName)) {
        bankSummaryMap.set(bName, { bankName: bName, count: 0, amount: 0 });
      }
      const entry = bankSummaryMap.get(bName);
      entry.count += 1;
      entry.amount += Number(r.amount || 0);
    });
    const bankSummaryRows = Array.from(bankSummaryMap.values()).sort((a, b) => b.amount - a.amount);

    const statusVi = {
      Pending: 'Chờ chi hoàn',
      Processed: 'Đã chi hoàn',
      Rejected: 'Từ chối',
      Cancelled: 'Khách rút'
    };

    const selectedEventLabel =
      eventFilter === 'ALL'
        ? 'Tất cả sự kiện trong danh sách lọc'
        : (eventOptions.find(e => e.id === eventFilter)?.title || 'Sự kiện chọn lọc');

    const rowsHtml = exportTargetItems
      .map((r, idx) => {
        const shortOrder = String(r.orderId || '').slice(-6).toUpperCase();
        const isHighRow = Number(r.amount || 0) >= HIGH_VALUE_SINGLE_VND;
        return `
          <tr${isHighRow ? ' class="high-row"' : ''}>
            <td class="center">${idx + 1}</td>
            <td class="mono">#${escapeHtml(shortOrder)}</td>
            <td>
              <strong>${escapeHtml(r.eventTitle)}</strong><br/>
              <span class="sub">Ghế: ${escapeHtml(r.seatLabel)} (${escapeHtml(r.zoneName)}) · SL: ${Number(r.quantity || 1)}</span>
            </td>
            <td>
              ${escapeHtml(r.memberName)}<br/>
              <span class="sub">Lý do: ${escapeHtml(r.reason)}</span>
            </td>
            <td>
              <strong>${escapeHtml(r.bankName)}</strong><br/>
              <span class="mono">${escapeHtml(r.bankAccount)}</span><br/>
              <span class="sub">${escapeHtml(r.accountHolder)}</span>
            </td>
            <td class="num">${fmtPlainNumber(r.orderAmount)}</td>
            <td class="center">${escapeHtml(r.refundPercent)}%</td>
            <td class="num">${fmtPlainNumber(r.feeAmount)}</td>
            <td class="num bold">${fmtPlainNumber(r.amount)}${isHighRow ? ' *' : ''}</td>
            <td>
              ${escapeHtml(statusVi[r.status] || r.status)}
              ${r.bankReference ? `<br/><span class="mono sub">${escapeHtml(r.bankReference)}</span>` : ''}
            </td>
          </tr>
        `;
      })
      .join('');

    const bankSummaryHtml = bankSummaryRows
      .map(
        (b, i) => `
        <tr>
          <td class="center">${i + 1}</td>
          <td><strong>${escapeHtml(b.bankName)}</strong></td>
          <td class="center">${b.count} lệnh</td>
          <td class="num bold">${fmtPlainNumber(b.amount)} ₫</td>
        </tr>
      `
      )
      .join('');

    const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Bảng kê chi hoàn tiền vé - ${escapeHtml(docCode)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Times New Roman", Times, serif;
      color: #111827;
      margin: 0;
      padding: 16px 20px;
      font-size: 12.5px;
      line-height: 1.4;
      background: #ffffff;
    }
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      margin-bottom: 16px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .toolbar button {
      padding: 7px 16px;
      border-radius: 5px;
      border: 1px solid #0f172a;
      background: #0f172a;
      color: #ffffff;
      font-weight: 600;
      cursor: pointer;
      font-size: 13px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #111827;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .org-name { font-weight: 700; font-size: 13.5px; text-transform: uppercase; }
    .doc-meta { text-align: right; font-size: 12px; }
    .title-block { text-align: center; margin: 10px 0 14px; }
    .title-block h1 { margin: 0; font-size: 18px; text-transform: uppercase; letter-spacing: 0.3px; }
    .title-block p { margin: 4px 0 0; font-size: 12.5px; color: #374151; }
    .control-banner {
      border: 1.5px solid #b45309;
      background: #fffbeb;
      padding: 8px 12px;
      margin-bottom: 12px;
      font-size: 12px;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    th, td { border: 1px solid #374151; padding: 6px 7px; vertical-align: top; }
    th { background: #f3f4f6; font-weight: 700; text-align: center; font-size: 11.8px; }
    td.center { text-align: center; }
    td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    td.bold { font-weight: 700; }
    .mono { font-family: "Courier New", Courier, monospace; font-size: 11.5px; }
    .sub { font-size: 11px; color: #4b5563; }
    tr.high-row td { background: #fffbeb; }
    tr.total-row td { background: #f3f4f6; font-weight: 700; font-size: 12.8px; }
    .summary-grid {
      display: grid;
      grid-template-columns: 1.1fr 1fr;
      gap: 18px;
      margin-top: 6px;
      margin-bottom: 18px;
      page-break-inside: avoid;
    }
    .words-box {
      border: 1px solid #374151;
      padding: 10px 12px;
      background: #fafafa;
    }
    .signatures {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      text-align: center;
      margin-top: 18px;
      page-break-inside: avoid;
    }
    .sig-role { font-weight: 700; text-transform: uppercase; font-size: 12px; }
    .sig-note { font-style: italic; font-size: 11.5px; color: #4b5563; margin-bottom: 64px; }
    @media print {
      .toolbar { display: none !important; }
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>Xem trước Bảng kê chi hoàn vé (${exportTargetItems.length} đơn · ${fmtPlainNumber(totalPayoutVnd)} ₫)</strong>
      — Khổ giấy chuẩn A4 ngang (Landscape), hỗ trợ Lưu PDF hoặc In ra giấy ký duyệt.
    </div>
    <button onclick="window.print()">In bảng kê / Lưu PDF</button>
  </div>

  <div class="header">
    <div>
      <div class="org-name">HỆ THỐNG QUẢN LÝ &amp; TỔ CHỨC SỰ KIỆN LUMINA EMS</div>
      <div>Bộ phận: Phòng Kế toán Thanh toán &amp; Đối soát Vé</div>
      <div>Phạm vi: ${escapeHtml(selectedEventLabel)}</div>
    </div>
    <div class="doc-meta">
      <div><strong>Mã chứng từ:</strong> ${escapeHtml(docCode)}</div>
      <div><strong>Ngày lập bảng kê:</strong> ${now.toLocaleString('vi-VN')}</div>
      <div><strong>Chế độ kết xuất:</strong> ${selectedItems.length > 0 ? `Theo lô đã chọn (${selectedItems.length} đơn)` : `Theo bộ lọc (${exportTargetItems.length} đơn)`}</div>
    </div>
  </div>

  <div class="title-block">
    <h1>BẢNG KÊ ĐỐI SOÁT &amp; ĐỀ NGHỊ CHI HOÀN TIỀN VÉ KHÁN GIẢ</h1>
    <p>Căn cứ chính sách hoàn vé sự kiện (100% trước ≥ 7 ngày; 50% trước 3–6 ngày) và sổ phụ tài khoản thu vé</p>
  </div>

  ${
    isLargeReport
      ? `<div class="control-banner">
          <strong>KIỂM SOÁT HẠN MỨC CHI TIỀN LỚN:</strong> Bảng kê có tổng giá trị chi hoàn <strong>${fmtPlainNumber(totalPayoutVnd)} ₫</strong> (hoặc chứa đơn lẻ ≥ ${fmtPlainNumber(HIGH_VALUE_SINGLE_VND)} ₫, đánh dấu *). Yêu cầu đối chiếu Ủy nhiệm chi ngân hàng và đủ chữ ký Kế toán trưởng + Ban Giám đốc trước khi giải ngân.
        </div>`
      : ''
  }

  <table>
    <thead>
      <tr>
        <th style="width: 34px;">STT</th>
        <th style="width: 72px;">Mã đơn</th>
        <th>Sự kiện &amp; Vị trí ghế</th>
        <th>Khách hàng &amp; Lý do hoàn</th>
        <th>Tài khoản ngân hàng thụ hưởng</th>
        <th style="width: 88px;">Giá gốc (₫)</th>
        <th style="width: 48px;">Mức</th>
        <th style="width: 82px;">Phí giữ (₫)</th>
        <th style="width: 96px;">Thực hoàn (₫)</th>
        <th style="width: 105px;">Trạng thái / Mã GD</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr class="total-row">
        <td colspan="5" class="center">TỔNG CỘNG (${exportTargetItems.length} ĐƠN · ${totalTickets} VÉ)</td>
        <td class="num">${fmtPlainNumber(totalOrderVnd)}</td>
        <td class="center">—</td>
        <td class="num">${fmtPlainNumber(totalFeeVnd)}</td>
        <td class="num">${fmtPlainNumber(totalPayoutVnd)}</td>
        <td></td>
      </tr>
    </tbody>
  </table>

  <div class="summary-grid">
    <div class="words-box">
      <div><strong>Tổng số đơn hoàn vé:</strong> ${exportTargetItems.length} đơn (${totalTickets} vé)</div>
      <div><strong>Tổng phí hủy cận ngày giữ lại:</strong> ${fmtPlainNumber(totalFeeVnd)} ₫</div>
      <div style="margin-top: 4px; font-size: 13.5px;"><strong>Tổng số tiền thực chi hoàn: ${fmtPlainNumber(totalPayoutVnd)} ₫</strong></div>
      <div style="margin-top: 4px;"><strong>Viết bằng chữ:</strong> <em>${escapeHtml(readVndToVietnameseWords(totalPayoutVnd))}</em></div>
    </div>

    <div>
      <table style="margin-bottom: 0;">
        <thead>
          <tr>
            <th style="width: 36px;">#</th>
            <th>Tổng hợp theo Ngân hàng nhận</th>
            <th style="width: 75px;">Số lệnh</th>
            <th style="width: 115px;">Tổng tiền</th>
          </tr>
        </thead>
        <tbody>
          ${bankSummaryHtml}
        </tbody>
      </table>
    </div>
  </div>

  <div class="signatures">
    <div>
      <div class="sig-role">Người lập bảng kê</div>
      <div class="sig-note">(Kế toán thanh toán ký, ghi rõ họ tên)</div>
      <div>................................................</div>
    </div>
    <div>
      <div class="sig-role">Kế toán trưởng kiểm soát</div>
      <div class="sig-note">(Đối chiếu sao kê &amp; sổ cái HOAN_VE)</div>
      <div>................................................</div>
    </div>
    <div>
      <div class="sig-role">Ban Giám đốc phê duyệt chi</div>
      <div class="sig-note">(Ký duyệt Ủy nhiệm chi / Lô chuyển khoản)</div>
      <div>................................................</div>
    </div>
  </div>
</body>
</html>`;

    const printWin = window.open('', '_blank', 'width=1120,height=780');
    if (!printWin) {
      setNotice({
        type: 'error',
        text: 'Trình duyệt đang chặn cửa sổ bật lên (Pop-up). Vui lòng cho phép mở cửa sổ để in bảng kê A4.'
      });
      return;
    }
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
  };

  const openActionModal = (item, mode) => {
    setActiveModal({ item, mode });
    setBankRefInput(mode === 'APPROVE' ? `FT${Date.now().toString().slice(-8)}` : '');
    setNoteInput(
      mode === 'APPROVE'
        ? `Đã chuyển khoản hoàn ${item.refundPercent}% vé đơn #${item.orderId.slice(-6).toUpperCase()}`
        : ''
    );
    setSingleHighValChecked(false);
    setNotice(null);
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!activeModal) return;
    const { item, mode } = activeModal;
    const isSingleHighValue = Number(item.amount || 0) >= HIGH_VALUE_SINGLE_VND;

    if (mode === 'APPROVE' && isSingleHighValue && !singleHighValChecked) {
      setNotice({
        type: 'error',
        text: 'Đơn hoàn vé giá trị lớn (≥ 5.000.000 ₫): vui lòng tích xác nhận đã đối chiếu chứng từ Ủy nhiệm chi được phê duyệt.'
      });
      return;
    }

    if (mode === 'REJECT' && noteInput.trim().length < 5) {
      setNotice({ type: 'error', text: 'Từ chối hoàn vé bắt buộc nhập rõ lý do phản hồi cho khách hàng.' });
      return;
    }

    setSubmitting(true);
    try {
      await fetchGraphQL(
        `mutation ProcessRefund($requestId: ID!, $action: String!, $bankReference: String, $adminNote: String) {
          processTicketRefundRequest(
            requestId: $requestId,
            action: $action,
            bankReference: $bankReference,
            adminNote: $adminNote
          ) {
            id
            status
            bankReference
            processedByName
            processedAt
          }
        }`,
        {
          requestId: item.id,
          action: mode,
          bankReference: bankRefInput.trim(),
          adminNote: noteInput.trim()
        }
      );

      setNotice({
        type: 'success',
        text:
          mode === 'APPROVE'
            ? `Đã xác nhận chuyển khoản hoàn ${fmtMoney(item.amount)} cho khách "${item.accountHolder || item.memberName}", ghi âm sổ cái và mở lại ghế "${item.seatLabel}" lên sơ đồ bán vé!`
            : `Đã từ chối yêu cầu hoàn vé đơn #${item.orderId.slice(-6).toUpperCase()} (vé QR của khách giữ nguyên hiệu lực).`
      });
      setActiveModal(null);
      await loadRequests();
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Xử lý yêu cầu hoàn vé thất bại.' });
    } finally {
      setSubmitting(false);
    }
  };

  const openBatchModal = (mode) => {
    if (selectedItems.length === 0) return;
    setBatchModalMode(mode);
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    setBatchRefInput(mode === 'APPROVE' ? `UNC-LO-${dateStamp}-${String(selectedItems.length).padStart(2, '0')}D` : '');
    setBatchNoteInput(
      mode === 'APPROVE'
        ? `Chi hoàn vé theo lô Ủy nhiệm chi ngân hàng (${selectedItems.length} đơn · ${fmtPlainNumber(selectedTotalVnd)} ₫)`
        : ''
    );
    setBatchApprovalChecked(false);
    setNotice(null);
  };

  const handleConfirmBatch = async (e) => {
    e.preventDefault();
    if (!batchModalMode || selectedItems.length === 0) return;

    if (batchModalMode === 'APPROVE' && !batchRefInput.trim()) {
      setNotice({ type: 'error', text: 'Vui lòng nhập Mã lô Ủy nhiệm chi ngân hàng.' });
      return;
    }
    if (batchModalMode === 'APPROVE' && isSelectedHighValue && !batchApprovalChecked) {
      setNotice({
        type: 'error',
        text: 'Lô chi hoàn có giá trị lớn: vui lòng tích xác nhận đã in bảng kê và có chữ ký phê duyệt Ủy nhiệm chi.'
      });
      return;
    }
    if (batchModalMode === 'REJECT' && batchNoteInput.trim().length < 5) {
      setNotice({ type: 'error', text: 'Từ chối theo lô bắt buộc nhập rõ lý do thông báo cho khách hàng.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetchGraphQL(
        `mutation BatchRefund($requestIds: [ID!]!, $action: String!, $batchBankReference: String, $adminNote: String) {
          batchProcessTicketRefundRequests(
            requestIds: $requestIds,
            action: $action,
            batchBankReference: $batchBankReference,
            adminNote: $adminNote
          ) {
            batchReference
            action
            requestedCount
            processedCount
            skippedCount
            totalAmount
            isHighValueBatch
            errors
          }
        }`,
        {
          requestIds: selectedItems.map(r => r.id),
          action: batchModalMode,
          batchBankReference: batchRefInput.trim(),
          adminNote: batchNoteInput.trim()
        }
      );

      const out = res?.batchProcessTicketRefundRequests;
      setNotice({
        type: out?.skippedCount > 0 && out?.processedCount === 0 ? 'error' : 'success',
        text:
          batchModalMode === 'APPROVE'
            ? `Đã chốt lô hoàn vé ${out?.batchReference}: thành công ${out?.processedCount}/${out?.requestedCount} đơn (Tổng thực hoàn: ${fmtMoney(out?.totalAmount)}), đã ghi sổ cái âm HOAN_VE và nhả toàn bộ ghế!`
            : `Đã từ chối theo lô ${out?.processedCount}/${out?.requestedCount} yêu cầu hoàn vé.`
      });
      setBatchModalMode(null);
      setSelectedIds([]);
      await loadRequests();
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Xử lý lô hoàn vé thất bại.' });
    } finally {
      setSubmitting(false);
    }
  };

  const renderStatusPill = (st) => {
    const map = {
      Pending: { label: 'Chờ chi hoàn', dot: '#E08A1E', bg: 'rgba(224,138,30,0.13)', color: '#E9A246' },
      Processed: { label: 'Đã hoàn tiền', dot: '#4CC38A', bg: 'rgba(76,195,138,0.12)', color: '#6BD4A2' },
      Rejected: { label: 'Từ chối', dot: '#EC6A6E', bg: 'rgba(229,72,77,0.12)', color: '#EC6A6E' },
      Cancelled: { label: 'Khách tự rút', dot: '#85858D', bg: 'rgba(237,237,238,0.07)', color: 'var(--text-secondary)' }
    };
    const s = map[st] || map.Pending;
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 9px', borderRadius: 6, background: s.bg, color: s.color, fontSize: '0.75rem', fontWeight: 500, whiteSpace: 'nowrap' }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot }} />
        {s.label}
      </span>
    );
  };

  return (
    <div className="placard" style={{ padding: 20 }}>
      {/* Tiêu đề + Cụm nút In bảng kê A4 & Xuất Excel ngân hàng */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div style={{ maxWidth: 680 }}>
          <h3 style={{ margin: 0, fontSize: '1.04rem', fontWeight: 600, color: 'var(--text-headline)' }}>
            Hàng chờ đối soát &amp; chi hoàn tiền vé cho khán giả
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.81rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Hỗ trợ duyệt lẻ qua VietQR hoặc <strong>tích chọn theo lô</strong> để xuất file Excel chi lô ngân hàng, in <strong>Bảng kê đề nghị chi hoàn A4</strong> trình ký duyệt số tiền lớn và chốt sổ cái hàng loạt.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn outline"
            onClick={handlePrintRefundSchedule}
            disabled={exportTargetItems.length === 0}
            title="In bảng kê A4 có tổng hợp ngân hàng, số tiền bằng chữ và 3 chữ ký phê duyệt"
            style={{ height: 34, padding: '0 12px', fontSize: '0.8rem', borderRadius: 8 }}
          >
            <Printer size={14} />{' '}
            {selectedItems.length > 0
              ? `In bảng kê lô đã chọn (${selectedItems.length})`
              : `In danh sách (${filtered.length})`}
          </button>

          <button
            type="button"
            className="btn outline"
            onClick={handleExportCsv}
            disabled={exportTargetItems.length === 0}
            title="Xuất file CSV chuẩn UTF-8 mở bằng Excel để đẩy lệnh chi lô ngân hàng"
            style={{ height: 34, padding: '0 12px', fontSize: '0.8rem', borderRadius: 8 }}
          >
            <Download size={14} />{' '}
            {selectedItems.length > 0
              ? `Xuất Excel/CSV lô (${selectedItems.length})`
              : 'Xuất Excel/CSV NH'}
          </button>

          <button
            type="button"
            className="btn outline"
            onClick={loadRequests}
            disabled={loading}
            style={{ height: 34, padding: '0 12px', fontSize: '0.8rem', borderRadius: 8 }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Làm mới
          </button>
        </div>
      </div>

      {/* 4 thẻ số liệu thật + cảnh báo hạn mức tiền lớn */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: 12, marginBottom: 16 }}>
        {[
          {
            label: 'Chờ chi hoàn (cần giải ngân)',
            val: `${pendingList.length} đơn · ${fmtMoney(pendingTotalVnd)}`,
            sub: highValuePendingCount > 0 ? `${highValuePendingCount} đơn giá trị lớn ≥ 5tr` : 'Chưa có đơn vượt ngưỡng 5tr',
            color: 'var(--spotlight)'
          },
          {
            label: 'Đơn đã hoàn tất chi hoàn',
            val: `${processedList.length} đơn`,
            sub: 'Đã ghi sổ cái âm & nhả ghế',
            color: 'var(--limelight)'
          },
          {
            label: 'Tổng tiền đã chi hoàn',
            val: fmtMoney(totalRefundedVnd),
            sub: 'Đối khớp bút toán HOAN_VE',
            color: 'var(--text-headline)'
          },
          {
            label: 'Phí hủy cận ngày giữ lại',
            val: fmtMoney(totalRetainedFeeVnd),
            sub: 'Từ các đơn hoàn mức 50%',
            color: 'var(--daylight)'
          }
        ].map((m, i) => (
          <div key={i} style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--ground)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{m.label}</div>
            <div style={{ fontSize: '1.12rem', fontWeight: 600, color: m.color, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{m.val}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 3 }}>{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Cảnh báo tự động khi tổng tiền chờ hoàn lớn hoặc nhiều đơn tồn đọng */}
      {(pendingTotalVnd >= HIGH_VALUE_BATCH_VND || pendingList.length >= 10 || highValuePendingCount > 0) && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 8,
          marginBottom: 14,
          background: 'rgba(245, 158, 11, 0.09)',
          border: '1px solid rgba(245, 158, 11, 0.32)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          fontSize: '0.8rem',
          color: 'var(--text-body)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={16} color="var(--spotlight)" style={{ flexShrink: 0 }} />
            <span>
              <strong>Gợi ý kiểm soát khối lượng &amp; tiền lớn:</strong> Hiện có <strong>{pendingList.length} đơn</strong> chờ hoàn (tổng <strong>{fmtMoney(pendingTotalVnd)}</strong>). Kế toán nên bấm <strong>In danh sách</strong> để ký duyệt chứng từ, xuất <strong>Excel/CSV NH</strong> để chuyển khoản lô trên Internet Banking rồi dùng <strong>Xác nhận hoàn tiền theo lô</strong>.
            </span>
          </div>
        </div>
      )}

      {notice && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 8,
          marginBottom: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: '0.82rem',
          background: notice.type === 'success' ? 'var(--status-success-bg)' : 'var(--status-danger-bg)',
          border: `1px solid ${notice.type === 'success' ? 'rgba(76, 195, 138, 0.3)' : 'rgba(229, 72, 77, 0.3)'}`,
          color: notice.type === 'success' ? 'var(--status-success-text)' : 'var(--status-danger-text)'
        }}>
          {notice.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Thanh bộ lọc trạng thái + Tìm kiếm + Lọc theo Sự kiện + Lọc đơn tiền lớn */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
        <div style={{ display: 'inline-flex', padding: 3, background: 'var(--ground)', border: '1px solid var(--border-subtle)', borderRadius: 8, gap: 2, flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: `Tất cả (${requests.length})` },
            { id: 'Pending', label: `Chờ chi hoàn (${pendingList.length})` },
            { id: 'Processed', label: `Đã hoàn tiền (${processedList.length})` },
            { id: 'Rejected', label: 'Đã từ chối' }
          ].map(f => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                style={{
                  height: 28,
                  padding: '0 12px',
                  borderRadius: 6,
                  border: 'none',
                  background: active ? 'var(--raised)' : 'transparent',
                  color: active ? 'var(--text-headline)' : 'var(--text-secondary)',
                  fontSize: '0.78rem',
                  fontWeight: active ? 500 : 400,
                  cursor: 'pointer'
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Tìm mã đơn, tên khách, số TK, ghế..."
              style={{ height: 32, paddingLeft: 30, paddingRight: 10, fontSize: '0.79rem', width: 230, borderRadius: 8 }}
            />
          </div>

          <select
            className="form-control"
            value={eventFilter}
            onChange={e => setEventFilter(e.target.value)}
            style={{ height: 32, padding: '0 10px', fontSize: '0.79rem', borderRadius: 8, width: 'auto', maxWidth: 220 }}
          >
            <option value="ALL">Tất cả sự kiện ({eventOptions.length})</option>
            {eventOptions.map(ev => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.count})
              </option>
            ))}
          </select>

          <select
            className="form-control"
            value={amountFilter}
            onChange={e => setAmountFilter(e.target.value)}
            style={{ height: 32, padding: '0 10px', fontSize: '0.79rem', borderRadius: 8, width: 'auto' }}
          >
            <option value="ALL">Mọi hạn mức tiền</option>
            <option value="HIGH_VALUE">Đơn tiền lớn (≥ 5.000.000 ₫)</option>
          </select>
        </div>
      </div>

      {/* Thanh hành động Lô (xuất hiện ngay khi Kế toán tích chọn >= 1 đơn Chờ chi hoàn) */}
      {selectedItems.length > 0 && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 9,
          marginBottom: 12,
          background: 'var(--ground)',
          border: '1px solid var(--spotlight)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem', fontVariantNumeric: 'tabular-nums' }}>
            <CheckSquare size={16} color="var(--spotlight)" />
            <span>
              Đã chọn <strong>{selectedItems.length} đơn</strong> chờ hoàn · Tổng tiền lô:{' '}
              <strong style={{ color: 'var(--spotlight)', fontSize: '0.92rem' }}>{fmtMoney(selectedTotalVnd)}</strong>
            </span>
            {isSelectedHighValue && (
              <span style={{
                padding: '2px 8px',
                borderRadius: 5,
                background: 'rgba(245, 158, 11, 0.16)',
                color: 'var(--spotlight)',
                fontSize: '0.73rem',
                fontWeight: 600
              }}>
                Lô tiền lớn · Cần mã UNC phê duyệt
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn outline"
              onClick={handlePrintRefundSchedule}
              style={{ height: 30, padding: '0 10px', fontSize: '0.77rem', borderRadius: 6 }}
            >
              <Printer size={13} /> In bảng kê lô này
            </button>
            <button
              type="button"
              className="btn outline"
              onClick={handleExportCsv}
              style={{ height: 30, padding: '0 10px', fontSize: '0.77rem', borderRadius: 6 }}
            >
              <Download size={13} /> Tải CSV ngân hàng
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => openBatchModal('APPROVE')}
              style={{ height: 30, padding: '0 12px', fontSize: '0.77rem', borderRadius: 6 }}
            >
              <CheckCircle2 size={13} /> Xác nhận hoàn tiền theo lô ({selectedItems.length})
            </button>
            <button
              type="button"
              className="btn outline"
              onClick={() => openBatchModal('REJECT')}
              style={{ height: 30, padding: '0 10px', fontSize: '0.77rem', borderRadius: 6, color: 'var(--status-danger-text)' }}
            >
              <XCircle size={13} /> Từ chối lô
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.76rem', cursor: 'pointer', padding: '0 6px' }}
            >
              Bỏ chọn
            </button>
          </div>
        </div>
      )}

      {/* Bảng yêu cầu hoàn vé */}
      <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', background: 'var(--table-header-bg)', fontSize: '0.76rem' }}>
              <th style={{ padding: '10px 10px 10px 14px', width: 34 }}>
                <input
                  type="checkbox"
                  checked={allFilteredPendingSelected}
                  disabled={filteredPendingIds.length === 0}
                  onChange={toggleSelectAllFilteredPending}
                  title="Chọn tất cả đơn Chờ chi hoàn trong danh sách lọc"
                  style={{ cursor: filteredPendingIds.length > 0 ? 'pointer' : 'not-allowed' }}
                />
              </th>
              <th style={{ padding: '10px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Đơn vé &amp; sự kiện</th>
              <th style={{ padding: '10px 12px', fontWeight: 500 }}>Khách hàng &amp; lý do</th>
              <th style={{ padding: '10px 12px', fontWeight: 500 }}>Tài khoản nhận hoàn</th>
              <th style={{ padding: '10px 12px', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>Mức hoàn</th>
              <th style={{ padding: '10px 12px', fontWeight: 500, whiteSpace: 'nowrap' }}>Trạng thái</th>
              <th style={{ padding: '10px 14px', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>Thao tác Kế toán</th>
            </tr>
          </thead>
          <tbody>
            {pagedItems.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Chưa có yêu cầu hoàn vé nào khớp điều kiện lọc hiện tại.
                </td>
              </tr>
            ) : (
              pagedItems.map(item => {
                const isPending = item.status === 'Pending';
                const isChecked = selectedIds.includes(item.id);
                const isHighValueRow = Number(item.amount || 0) >= HIGH_VALUE_SINGLE_VND;

                return (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      background: isChecked ? 'rgba(245, 158, 11, 0.06)' : 'transparent'
                    }}
                  >
                    <td style={{ padding: '12px 10px 12px 14px', verticalAlign: 'middle' }}>
                      {isPending ? (
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(item.id)}
                          style={{ cursor: 'pointer' }}
                        />
                      ) : (
                        <span style={{ display: 'inline-block', width: 13 }} />
                      )}
                    </td>

                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-headline)' }}>{item.eventTitle}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        Đơn <code style={{ fontFamily: 'var(--font-mono)' }}>#{item.orderId.slice(-6).toUpperCase()}</code> · Ghế <strong style={{ color: 'var(--text-body)' }}>{item.seatLabel}</strong> ({item.zoneName})
                      </div>
                      {item.eventDate && (
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 1 }}>
                          Ngày diễn: {item.eventDate} (trước {item.daysBeforeEvent} ngày)
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: 500, color: 'var(--text-body)' }}>{item.memberName}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>Lý do: "{item.reason}"</div>
                    </td>

                    <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Landmark size={13} color="var(--daylight)" /> {item.bankName} · {item.bankAccount}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>{item.accountHolder}</div>
                    </td>

                    <td style={{ padding: '12px', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      <div style={{ fontWeight: 700, color: 'var(--spotlight)', fontSize: '0.92rem' }}>{fmtMoney(item.amount)}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        {item.refundPercent}% của {fmtMoney(item.orderAmount)}
                      </div>
                      {isHighValueRow && (
                        <div style={{
                          display: 'inline-block',
                          marginTop: 3,
                          padding: '1px 6px',
                          borderRadius: 4,
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          background: 'rgba(245, 158, 11, 0.16)',
                          color: 'var(--spotlight)'
                        }}>
                          Khoản chi lớn
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                      {renderStatusPill(item.status)}
                      {item.bankReference && (
                        <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
                          Mã GD: {item.bankReference}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {isPending ? (
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn"
                            style={{ height: 30, padding: '0 10px', fontSize: '0.77rem', borderRadius: 6 }}
                            onClick={() => openActionModal(item, 'APPROVE')}
                          >
                            <QrCode size={13} /> Xác nhận đã hoàn tiền
                          </button>
                          <button
                            type="button"
                            className="btn outline"
                            style={{ height: 30, padding: '0 10px', fontSize: '0.77rem', borderRadius: 6, color: 'var(--status-danger-text)' }}
                            onClick={() => openActionModal(item, 'REJECT')}
                          >
                            <XCircle size={13} /> Từ chối
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {item.processedByName ? `Bởi ${item.processedByName}` : 'Đã đóng'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Chân bảng: Tổng hợp nhanh danh sách đang lọc + Phân trang cho số lượng lớn */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 12,
        fontSize: '0.78rem',
        color: 'var(--text-secondary)',
        fontVariantNumeric: 'tabular-nums'
      }}>
        <div>
          Hiển thị <strong>{pagedItems.length}</strong> / <strong>{filtered.length}</strong> đơn trong bộ lọc · Tổng tiền thực hoàn bộ lọc:{' '}
          <strong style={{ color: 'var(--text-headline)' }}>
            {fmtMoney(filtered.reduce((s, r) => s + Number(r.amount || 0), 0))}
          </strong>
          {filteredPendingIds.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAllFilteredPending}
              style={{
                marginLeft: 10,
                background: 'transparent',
                border: 'none',
                color: 'var(--spotlight)',
                cursor: 'pointer',
                fontSize: '0.78rem',
                fontWeight: 500,
                padding: 0
              }}
            >
              {allFilteredPendingSelected
                ? `Bỏ chọn ${filteredPendingIds.length} đơn chờ hoàn`
                : `Chọn tất cả ${filteredPendingIds.length} đơn chờ hoàn`}
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>Số dòng/trang:</span>
          <select
            className="form-control"
            value={pageSize}
            onChange={e => setPageSize(Number(e.target.value))}
            style={{ height: 28, padding: '0 8px', fontSize: '0.76rem', width: 'auto', borderRadius: 6 }}
          >
            <option value={15}>15</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
            <option value={0}>Tất cả</option>
          </select>

          {pageSize > 0 && totalPages > 1 && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                className="btn outline"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                style={{ height: 28, padding: '0 9px', fontSize: '0.75rem', borderRadius: 6 }}
              >
                Trước
              </button>
              <span style={{ padding: '0 6px' }}>
                Trang {currentPage}/{totalPages}
              </span>
              <button
                type="button"
                className="btn outline"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                style={{ height: 28, padding: '0 9px', fontSize: '0.75rem', borderRadius: 6 }}
              >
                Sau
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hộp thoại xử lý ĐƠN LẺ: Kế toán quét VietQR chuyển hoàn hoặc Từ chối */}
      {activeModal && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: 490, width: '95%', padding: 24, borderRadius: 12 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                {activeModal.mode === 'APPROVE'
                  ? 'Xác nhận chuyển khoản hoàn vé cho khách hàng'
                  : 'Từ chối yêu cầu hoàn vé'}
              </h4>
              <button type="button" onClick={() => setActiveModal(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmAction}>
              {activeModal.mode === 'APPROVE' && (
                <>
                  <div style={{ textAlign: 'center', background: '#fff', borderRadius: 12, padding: 14, marginBottom: 14 }}>
                    <img
                      src={buildRefundVietQrUrl(activeModal.item)}
                      alt="VietQR hoàn tiền cho khách"
                      style={{ width: 185, height: 185, objectFit: 'contain', display: 'block', margin: '0 auto' }}
                    />
                    <div style={{ color: '#0f172a', fontSize: '0.82rem', fontWeight: 600, marginTop: 8 }}>
                      Chuyển hoàn {fmtMoney(activeModal.item.amount)} → {activeModal.item.bankName} · {activeModal.item.bankAccount}
                    </div>
                    <div style={{ color: '#475569', fontSize: '0.75rem', marginTop: 2 }}>
                      Chủ TK: <strong>{activeModal.item.accountHolder}</strong>
                    </div>
                  </div>

                  {Number(activeModal.item.amount || 0) >= HIGH_VALUE_SINGLE_VND && (
                    <label style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 8,
                      marginBottom: 12,
                      background: 'rgba(245, 158, 11, 0.1)',
                      border: '1px solid rgba(245, 158, 11, 0.35)',
                      fontSize: '0.79rem',
                      color: 'var(--text-body)',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="checkbox"
                        checked={singleHighValChecked}
                        onChange={e => setSingleHighValChecked(e.target.checked)}
                        style={{ marginTop: 3 }}
                      />
                      <span>
                        <strong>Kiểm soát khoản chi lớn (≥ 5.000.000 ₫):</strong> Tôi xác nhận đã in bảng kê đề nghị chi hoàn và có chữ ký phê duyệt Ủy nhiệm chi trước khi giải ngân.
                      </span>
                    </label>
                  )}

                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                      Mã giao dịch chuyển khoản ngân hàng (lưu sổ cái) *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={bankRefInput}
                      onChange={e => setBankRefInput(e.target.value)}
                      placeholder="Nhập mã FT / UNC chuyển khoản hoàn tiền..."
                      required
                    />
                  </div>
                </>
              )}

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                  {activeModal.mode === 'APPROVE' ? 'Ghi chú chứng từ chi hoàn' : 'Lý do từ chối hoàn vé (gửi thông báo cho khách) *'}
                </label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={noteInput}
                  onChange={e => setNoteInput(e.target.value)}
                  placeholder={activeModal.mode === 'REJECT' ? 'Ví dụ: Sai thông tin số tài khoản ngân hàng nhận hoàn...' : ''}
                  required={activeModal.mode === 'REJECT'}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn outline" onClick={() => setActiveModal(null)} disabled={submitting} style={{ height: 34, padding: '0 14px', borderRadius: 8 }}>
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn"
                  disabled={submitting}
                  style={{
                    height: 34,
                    padding: '0 16px',
                    borderRadius: 8,
                    background: activeModal.mode === 'REJECT' ? 'var(--redlight)' : undefined
                  }}
                >
                  {submitting
                    ? 'Đang lưu...'
                    : activeModal.mode === 'APPROVE'
                      ? 'Xác nhận đã chuyển hoàn & ghi sổ cái'
                      : 'Xác nhận từ chối'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hộp thoại xử lý HÀNG LOẠT THEO LÔ (ỦY NHIỆM CHI LÔ NGÂN HÀNG) */}
      {batchModalMode && (
        <div className="modal-overlay" onClick={() => setBatchModalMode(null)}>
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: 540, width: '95%', padding: 24, borderRadius: 12 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                  {batchModalMode === 'APPROVE'
                    ? `Xác nhận chi hoàn vé theo lô (${selectedItems.length} đơn)`
                    : `Từ chối theo lô (${selectedItems.length} yêu cầu)`}
                </h4>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                  Dùng sau khi Kế toán đã tải file CSV/Bảng kê và chạy lệnh Ủy nhiệm chi lô trên Internet Banking doanh nghiệp.
                </div>
              </div>
              <button type="button" onClick={() => setBatchModalMode(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmBatch}>
              <div style={{
                padding: '12px 14px',
                borderRadius: 10,
                background: 'var(--ground)',
                border: '1px solid var(--border-subtle)',
                marginBottom: 14,
                fontSize: '0.82rem',
                fontVariantNumeric: 'tabular-nums'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Số lượng đơn trong lô:</span>
                  <strong>{selectedItems.length} đơn vé</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Tổng tiền thực chi hoàn:</span>
                  <strong style={{ color: 'var(--spotlight)', fontSize: '0.98rem' }}>{fmtMoney(selectedTotalVnd)}</strong>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  Bằng chữ: {readVndToVietnameseWords(selectedTotalVnd)}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn outline"
                    onClick={handlePrintRefundSchedule}
                    style={{ height: 28, padding: '0 10px', fontSize: '0.75rem', borderRadius: 6 }}
                  >
                    <Printer size={12} /> In bảng kê A4 trình ký
                  </button>
                  <button
                    type="button"
                    className="btn outline"
                    onClick={handleExportCsv}
                    style={{ height: 28, padding: '0 10px', fontSize: '0.75rem', borderRadius: 6 }}
                  >
                    <Download size={12} /> Xuất file CSV ngân hàng
                  </button>
                </div>
              </div>

              {batchModalMode === 'APPROVE' && (
                <>
                  {isSelectedHighValue && (
                    <label style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 8,
                      marginBottom: 12,
                      background: 'rgba(245, 158, 11, 0.1)',
                      border: '1px solid rgba(245, 158, 11, 0.35)',
                      fontSize: '0.79rem',
                      color: 'var(--text-body)',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="checkbox"
                        checked={batchApprovalChecked}
                        onChange={e => setBatchApprovalChecked(e.target.checked)}
                        style={{ marginTop: 3 }}
                      />
                      <span>
                        <strong>Kiểm soát lô chi tiền lớn:</strong> Tôi xác nhận đã in Bảng kê chi hoàn A4, đối chiếu danh sách tài khoản thụ hưởng và đã có chữ ký duyệt Ủy nhiệm chi của Kế toán trưởng / Ban Giám đốc.
                      </span>
                    </label>
                  )}

                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                      Mã lô Ủy nhiệm chi / Mã tham chiếu sao kê ngân hàng *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={batchRefInput}
                      onChange={e => setBatchRefInput(e.target.value)}
                      placeholder="Ví dụ: UNC-LO-20261223-01"
                      required
                    />
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Hệ thống tự gắn số thứ tự từng dòng (`-001`, `-002`, ...) vào từng bút toán sổ cái `HOAN_VE`.
                    </div>
                  </div>
                </>
              )}

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                  {batchModalMode === 'APPROVE'
                    ? 'Ghi chú chứng từ lô hoàn vé'
                    : 'Lý do từ chối lô hoàn vé (gửi cho khách hàng) *'}
                </label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={batchNoteInput}
                  onChange={e => setBatchNoteInput(e.target.value)}
                  placeholder={batchModalMode === 'REJECT' ? 'Nhập rõ lý do từ chối...' : ''}
                  required={batchModalMode === 'REJECT'}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn outline" onClick={() => setBatchModalMode(null)} disabled={submitting} style={{ height: 34, padding: '0 14px', borderRadius: 8 }}>
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn"
                  disabled={submitting}
                  style={{
                    height: 34,
                    padding: '0 16px',
                    borderRadius: 8,
                    background: batchModalMode === 'REJECT' ? 'var(--redlight)' : undefined
                  }}
                >
                  {submitting
                    ? 'Đang xử lý lô...'
                    : batchModalMode === 'APPROVE'
                      ? `Chốt chi hoàn ${selectedItems.length} đơn & ghi sổ cái`
                      : `Xác nhận từ chối ${selectedItems.length} đơn`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
