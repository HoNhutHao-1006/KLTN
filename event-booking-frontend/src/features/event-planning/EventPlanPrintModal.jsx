import React, { useRef } from 'react';
import { Printer, Download, X, FileText, CheckCircle2, ShieldCheck, Calendar, MapPin, DollarSign, Users, AlertTriangle, ExternalLink } from 'lucide-react';

export default function EventPlanPrintModal({
  event = {},
  ticketSaleDate = '',
  bleacherTemplate = null,
  customStageFileName = '',
  kpis = [],
  personnelTeams = [],
  budgetItems = [],
  risks = [],
  permits = [],
  timelineMilestones = [],
  kanbanTasks = [],
  onClose
}) {
  const printAreaRef = useRef(null);

  const triggerDirectPrint = () => {
    const printElement = document.getElementById('printable-event-plan-doc');
    if (!printElement) {
      alert('Không tìm thấy nội dung văn bản để in!');
      return;
    }

    // Xóa iframe in cũ nếu còn tồn tại
    const existingFrame = document.getElementById('lumina-print-frame');
    if (existingFrame) existingFrame.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'lumina-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('title', 'Lumina Event Plan Print Frame');
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="vi">
        <head>
          <meta charset="utf-8">
          <title>Kế Hoạch Tổ Chức - ${event?.title || 'Lumina EMS'}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm 15mm 15mm 15mm;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html, body {
              margin: 0;
              padding: 0;
              font-family: "Times New Roman", Times, serif;
              font-size: 11.5pt;
              line-height: 1.4;
              color: #111827;
              background: #ffffff;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 12px;
            }
            th {
              background-color: #f3f4f6 !important;
              color: #000000 !important;
              font-weight: bold;
              border: 1px solid #4b5563 !important;
              padding: 5px 8px;
            }
            td {
              border: 1px solid #4b5563 !important;
              color: #111827 !important;
              padding: 5px 8px;
            }
            .page-break-avoid {
              break-inside: avoid;
              page-break-inside: avoid;
            }
            h1, h2, h3 {
              margin: 0;
            }
          </style>
        </head>
        <body>
          <div style="padding: 0; margin: 0;">
            ${printElement.innerHTML}
          </div>
        </body>
      </html>
    `);
    doc.close();

    // Đợi tài nguyên sẵn sàng rồi gọi print
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (err) {
        console.error('Lỗi khi kích hoạt lệnh in iframe, thử mở tab mới:', err);
        handleOpenInNewTab();
      }
    }, 400);
  };

  const handleOpenInNewTab = () => {
    const printElement = document.getElementById('printable-event-plan-doc');
    if (!printElement) return;

    const win = window.open('', '_blank');
    if (!win) {
      triggerDirectPrint();
      return;
    }
    win.document.write(`
      <!DOCTYPE html>
      <html lang="vi">
        <head>
          <meta charset="utf-8">
          <title>Bản Kế Hoạch Tổ Chức Sự Kiện - ${event?.title || 'Lumina EMS'}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 15mm;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: "Times New Roman", Times, serif;
              font-size: 12pt;
              line-height: 1.45;
              color: #111827;
              background: #fff;
              padding: 20px 40px;
              max-width: 900px;
              margin: 0 auto;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 14px;
            }
            th {
              background-color: #f3f4f6 !important;
              color: #000 !important;
              font-weight: bold;
              border: 1px solid #4b5563 !important;
              padding: 6px 8px;
            }
            td {
              border: 1px solid #4b5563 !important;
              color: #111827 !important;
              padding: 6px 8px;
            }
            .page-break-avoid {
              break-inside: avoid;
              page-break-inside: avoid;
            }
            @media print {
              body { padding: 0; max-width: none; }
              .no-print-toolbar { display: none !important; }
            }
          </style>
        </head>
        <body>
          <div class="no-print-toolbar" style="padding: 10px 0; margin-bottom: 20px; border-bottom: 1px dashed #ccc; display: flex; justify-content: space-between; align-items: center;">
            <span style="color: #666; font-size: 11pt;">Trang in khổ A4 chính thức Lumina EMS</span>
            <button onclick="window.print()" style="padding: 8px 18px; background: #00F0FF; color: #000; border: none; font-weight: bold; border-radius: 6px; cursor: pointer;">
              🖨️ Bấm Vào Đây Để In / Lưu PDF
            </button>
          </div>
          ${printElement.innerHTML}
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 400);
            };
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handlePrint = () => {
    triggerDirectPrint();
  };

  const handleExportPDF = () => {
    triggerDirectPrint();
  };

  const todayStr = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const totalPlanBudget = budgetItems.reduce((sum, item) => sum + (Number(item.planCost) || 0), 0);
  const totalActualBudget = budgetItems.reduce((sum, item) => sum + (Number(item.actualCost) || 0), 0);
  const totalPersonnelCount = personnelTeams.reduce((sum, team) => sum + (Number(team.count) || 0), 0);

  return (
    <div 
      className="modal-overlay" 
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        overflowY: 'auto'
      }}
    >
      {/* ══ CSS DỰ PHÒNG KHI NGƯỜI DÙNG BẤM CTRL+P TRỰC TIẾP TRÊN TRANG ══ */}
      <style>{`
        @media print {
          /* Ẩn các thanh công cụ, giữ lại khung in sạch */
          .no-print {
            display: none !important;
          }
          #lumina-print-frame {
            display: block !important;
          }
        }
      `}</style>

      <div 
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '960px',
          maxHeight: '94vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#181b20',
          borderRadius: 16,
          border: '1px solid rgba(255, 255, 255, 0.15)',
          boxShadow: '0 25px 60px rgba(0,0,0,0.8)',
          overflow: 'hidden'
        }}
      >
        {/* MODAL TOOLBAR HEADER */}
        <div 
          className="no-print"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            background: '#121418',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              background: 'rgba(2, 132, 199, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--daylight)'
            }}>
              <Printer size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.08rem', color: '#fff', fontWeight: 800 }}>
                Xuất & In Kế Hoạch Tổ Chức Sự Kiện
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#888' }}>
                Hồ sơ phương án vận hành toàn diện • Khổ giấy A4 chuẩn lưu trữ & ký duyệt
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              onClick={handlePrint}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 18px',
                borderRadius: 8,
                background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                color: '#FFFFFF',
                border: 'none',
                fontWeight: 800,
                fontSize: '0.86rem',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(2, 132, 199, 0.35)',
                transition: 'all 0.2s'
              }}
            >
              <Printer size={16} /> In Ngay (Print A4)
            </button>

            <button
              onClick={handleExportPDF}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 16px',
                borderRadius: 8,
                background: '#242a33',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.25)',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer'
              }}
              title="Chọn 'Lưu dưới dạng PDF' (Save as PDF) tại ô Máy in đích trong hộp thoại in"
            >
              <Download size={16} /> Lưu File PDF
            </button>

            <button
              onClick={handleOpenInNewTab}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 14px',
                borderRadius: 8,
                background: 'rgba(255, 255, 255, 0.08)',
                color: '#93C5FD',
                border: '1px solid rgba(147, 197, 253, 0.3)',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer'
              }}
              title="Mở toàn bộ bản kế hoạch sang tab trình duyệt mới độc lập để in hoặc tải về"
            >
              <ExternalLink size={15} /> Mở Tab Riêng
            </button>

            <button
              onClick={onClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 36,
                height: 36,
                borderRadius: 8,
                background: 'rgba(255, 255, 255, 0.08)',
                color: '#ccc',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* NOTICE BAR */}
        <div 
          className="no-print"
          style={{
            padding: '8px 24px',
            background: 'rgba(245, 158, 11, 0.1)',
            borderBottom: '1px solid rgba(245, 158, 11, 0.25)',
            fontSize: '0.78rem',
            color: '#F59E0B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span>💡 <strong>Hướng dẫn xuất file PDF:</strong> Bấm <strong>In Ngay</strong> hoặc <strong>Xuất PDF</strong> &rarr; Chọn mục Đích đến (Destination): <strong>"Lưu dưới dạng PDF" (Save as PDF)</strong> để tải về máy.</span>
          <span style={{ color: '#aaa' }}>Khổ giấy: A4 dọc • Tỷ lệ: 100%</span>
        </div>

        {/* MODAL BODY (CONTAINING A4 DOCUMENT SHEET) */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', background: '#0d0f12' }}>
          
          {/* ══ KHỔ GIẤY A4 CHÍNH THỨC ══ */}
          <div 
            id="printable-event-plan-doc"
            className="paper-document"
            ref={printAreaRef}
            style={{
              maxWidth: '820px',
              margin: '0 auto',
              background: '#ffffff',
              color: '#111827',
              padding: '48px 56px',
              borderRadius: 4,
              boxShadow: '0 4px 25px rgba(0,0,0,0.4)',
              fontFamily: '"Times New Roman", Times, serif',
              lineHeight: 1.45,
              fontSize: '13pt'
            }}
          >
            {/* QUỐC HIỆU & TIÊU NGỮ / HEADER ĐƠN VỊ */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #111827', paddingBottom: 16, marginBottom: 24 }}>
              <div style={{ textAlign: 'left', width: '48%' }}>
                <div style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 0.5, color: '#111827' }}>
                  CÔNG TY CỔ PHẦN LUMINA EMS
                </div>
                <div style={{ fontSize: '10pt', color: '#4B5563', textTransform: 'uppercase', marginTop: 2 }}>
                  BAN QUẢN LÝ DỰ ÁN & VẬN HÀNH SỰ KIỆN
                </div>
                <div style={{ fontSize: '9.5pt', color: '#4B5563', marginTop: 4, fontStyle: 'italic' }}>
                  Số: KH-{event?.eventCode || 'EVT-2027-8899'}/LUMINA
                </div>
              </div>

              <div style={{ textAlign: 'center', width: '50%' }}>
                <div style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 0.5, color: '#111827' }}>
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                </div>
                <div style={{ fontSize: '10.5pt', fontWeight: 'bold', borderBottom: '1px solid #111827', display: 'inline-block', paddingBottom: 2, marginTop: 2 }}>
                  Độc lập - Tự do - Hạnh phúc
                </div>
                <div style={{ fontSize: '9.5pt', color: '#4B5563', fontStyle: 'italic', marginTop: 6 }}>
                  TP. Hồ Chí Minh, ngày {todayStr}
                </div>
              </div>
            </div>

            {/* TIÊU ĐỀ BẢN KẾ HOẠCH */}
            <div style={{ textAlign: 'center', margin: '24px 0 28px' }}>
              <h1 style={{ margin: 0, fontSize: '16pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#111827', letterSpacing: 0.5 }}>
                BẢN KẾ HOẠCH TỔ CHỨC SỰ KIỆN & PHƯƠNG ÁN TRIỂN KHAI TOÀN DIỆN
              </h1>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', color: '#1F2937', marginTop: 6, fontStyle: 'italic' }}>
                Dự án: {event?.title || 'Hòa nhạc mừng xuân năm 2027'}
              </div>
              <div style={{ fontSize: '10pt', color: '#4B5563', marginTop: 4 }}>
                (Ban hành kèm theo Quyết định giao nhiệm vụ vận hành hiện trường của Ban Giám đốc Lumina EMS)
              </div>
            </div>

            {/* MỤC I: THÔNG TIN TỔNG QUAN */}
            <div className="page-break-avoid" style={{ marginBottom: 22 }}>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#111827', borderBottom: '1px dashed #6B7280', paddingBottom: 4, marginBottom: 10 }}>
                I. THÔNG TIN CHUNG & QUY MÔ SỰ KIỆN
              </div>
              
              <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5pt', marginBottom: 12 }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', width: '25%', fontWeight: 'bold', background: '#F9FAFB' }}>Tên sự kiện:</td>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', width: '75%', fontWeight: 'bold' }}>{event?.title || 'Hòa nhạc mừng xuân năm 2027'}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', background: '#F9FAFB' }}>Mã kế hoạch:</td>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF' }}>{event?.eventCode || 'EVT-2027-8899'}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', background: '#F9FAFB' }}>Địa điểm tổ chức:</td>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF' }}>{event?.location || 'Sân Vận Động Quân Khu 7, Tân Bình, TP.HCM'}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', background: '#F9FAFB' }}>Ngày diễn D-Day:</td>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', color: '#047857' }}>{event?.date || '12/02/2027'}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', background: '#F9FAFB' }}>Ngày mở bán vé:</td>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', color: '#B45309' }}>
                      {ticketSaleDate || event?.ticketSaleDate || '05/01/2027'}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', background: '#F9FAFB' }}>Quy mô khán giả:</td>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF' }}>
                      <strong>{Number(event?.guestCount || 3000).toLocaleString()}</strong> khán giả mục tiêu (Sức chứa tối đa địa điểm: 3.500 chỗ)
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', background: '#F9FAFB' }}>Tổng dự toán gói:</td>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', color: '#1D4ED8' }}>
                      {(Number(event?.budgetTotal || totalPlanBudget || 350000000)).toLocaleString('vi-VN')} VNĐ
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontWeight: 'bold', background: '#F9FAFB' }}>Mô tả định vị:</td>
                    <td style={{ padding: '6px 10px', border: '1px solid #9CA3AF', fontStyle: 'italic' }}>
                      {event?.description || 'Kế hoạch tổ chức đại nhạc hội xuân 2027, bóc tách chi tiết kỹ thuật, khán đài và nhân sự.'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* MỤC II: MỤC TIÊU & KPI */}
            <div className="page-break-avoid" style={{ marginBottom: 22 }}>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#111827', borderBottom: '1px dashed #6B7280', paddingBottom: 4, marginBottom: 10 }}>
                II. MỤC TIÊU & CHỈ SỐ KPI VẬN HÀNH TRỌNG YẾU
              </div>
              <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10pt', marginBottom: 12 }}>
                <thead>
                  <tr style={{ background: '#F3F4F6' }}>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', width: '12%', textAlign: 'center' }}>Mã KPI</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', width: '40%', textAlign: 'left' }}>Tên Chỉ Số Vận Hành</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', width: '24%', textAlign: 'center' }}>Chỉ Tiêu Cam Kết</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', width: '24%', textAlign: 'center' }}>Tiến Độ Dự Kiến</th>
                  </tr>
                </thead>
                <tbody>
                  {kpis.map((kpi, idx) => (
                    <tr key={kpi.id || idx}>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold' }}>{kpi.id}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF' }}>{kpi.name}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold' }}>{kpi.target}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', color: '#047857' }}>{kpi.actual}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MỤC III: BỐ TRÍ KHÔNG GIAN, KHÁN ĐÀI & SÂN KHẤU */}
            <div className="page-break-avoid" style={{ marginBottom: 22 }}>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#111827', borderBottom: '1px dashed #6B7280', paddingBottom: 4, marginBottom: 10 }}>
                III. PHƯƠNG ÁN KHÔNG GIAN, KHÁN ĐÀI & BẢN VẼ SÂN KHẤU
              </div>
              <div style={{ fontSize: '10.5pt', marginBottom: 8 }}>
                - <strong>Mô hình sân khấu áp dụng:</strong> {bleacherTemplate?.name || 'Mẫu 1: End-Stage Sân Vận Động (Mega Concert)'}
              </div>
              <div style={{ fontSize: '10.5pt', marginBottom: 10 }}>
                - <strong>Bản vẽ số hóa 2D / Vector:</strong> File đính kèm <code>{customStageFileName || 'so_do_khan_dai_san_khau_kosmik.jpg'}</code> đã được thẩm định tải trọng giàn khung Truss và luồng di chuyển an toàn của khán giả.
              </div>

              {bleacherTemplate?.zones && bleacherTemplate.zones.length > 0 && (
                <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10pt', marginBottom: 12 }}>
                  <thead>
                    <tr style={{ background: '#F3F4F6' }}>
                      <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', width: '8%' }}>STT</th>
                      <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '42%' }}>Phân Khu Khán Đài / Vé</th>
                      <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', width: '25%' }}>Sức Chứa Khu</th>
                      <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'right', width: '25%' }}>Giá Vé Dự Kiến</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bleacherTemplate.zones.map((zone, idx) => (
                      <tr key={idx}>
                        <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', fontWeight: 'bold' }}>{zone.name}</td>
                        <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center' }}>{zone.capacity.toLocaleString()} khán giả</td>
                        <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'right', fontWeight: 'bold', color: '#1D4ED8' }}>
                          {zone.price?.toLocaleString('vi-VN')} đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* MỤC IV: BÓC TÁCH DỰ TOÁN KỸ THUẬT & NGÂN SÁCH */}
            <div className="page-break-avoid" style={{ marginBottom: 22 }}>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#111827', borderBottom: '1px dashed #6B7280', paddingBottom: 4, marginBottom: 10 }}>
                IV. BÓC TÁCH DỰ TOÁN KỸ THUẬT & NGÂN SÁCH CHI TIẾT
              </div>
              <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5pt', marginBottom: 12 }}>
                <thead>
                  <tr style={{ background: '#F3F4F6' }}>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', width: '8%' }}>Mã</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '36%' }}>Hạng Mục Kỹ Thuật / Vận Hành</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '24%' }}>Đơn Vị Cung Cấp / Nhà Thầu</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'right', width: '16%' }}>Dự Toán (VNĐ)</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'right', width: '16%' }}>Thực Tế (VNĐ)</th>
                  </tr>
                </thead>
                <tbody>
                  {budgetItems.map((b, idx) => (
                    <tr key={b.id || idx}>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold' }}>{b.id}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', fontWeight: '500' }}>{b.category}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF' }}>{b.vendor || 'Đội ngũ Lumina'}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'right' }}>
                        {Number(b.planCost).toLocaleString('vi-VN')} đ
                      </td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'right', fontWeight: 'bold', color: b.actualCost > b.planCost ? '#B91C1C' : '#047857' }}>
                        {Number(b.actualCost || 0).toLocaleString('vi-VN')} đ
                      </td>
                    </tr>
                  ))}
                  <tr style={{ background: '#F3F4F6', fontWeight: 'bold' }}>
                    <td colSpan={3} style={{ padding: '8px 10px', border: '1px solid #9CA3AF', textAlign: 'right', textTransform: 'uppercase' }}>
                      Tổng Cộng Dự Toán Chi Phí:
                    </td>
                    <td style={{ padding: '8px 8px', border: '1px solid #9CA3AF', textAlign: 'right', color: '#1D4ED8' }}>
                      {totalPlanBudget.toLocaleString('vi-VN')} đ
                    </td>
                    <td style={{ padding: '8px 8px', border: '1px solid #9CA3AF', textAlign: 'right', color: '#047857' }}>
                      {totalActualBudget.toLocaleString('vi-VN')} đ
                    </td>
                  </tr>
                </tbody>
              </table>
              <div style={{ fontSize: '9.5pt', fontStyle: 'italic', color: '#4B5563' }}>
                * Ghi chú: Đã trích lập Quỹ dự phòng rủi ro kỹ thuật 10% theo quy chuẩn an toàn lưu diễn quốc tế.
              </div>
            </div>

            {/* MỤC V: MA TRẬN NHÂN SỰ & ĐIỀU PHỐI */}
            <div className="page-break-avoid" style={{ marginBottom: 22 }}>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#111827', borderBottom: '1px dashed #6B7280', paddingBottom: 4, marginBottom: 10 }}>
                V. MA TRẬN PHÂN CÔNG ĐỘI NGŨ NHÂN SỰ ĐIỀU PHỐI (TỔNG: {totalPersonnelCount} NHÂN SỰ)
              </div>
              <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5pt', marginBottom: 12 }}>
                <thead>
                  <tr style={{ background: '#F3F4F6' }}>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', width: '8%' }}>Mã</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '34%' }}>Đội Ngũ Chuyên Trách</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '22%' }}>Trưởng Nhóm (Lead)</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', width: '12%' }}>Quân Số</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '24%' }}>Nhiệm Vụ Trọng Tâm</th>
                  </tr>
                </thead>
                <tbody>
                  {personnelTeams.map((team, idx) => (
                    <tr key={team.id || idx}>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold' }}>{team.id}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', fontWeight: 'bold' }}>{team.teamName}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF' }}>{team.leadName}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold' }}>{team.count} người</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', fontSize: '9pt', color: '#374151' }}>{team.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MỤC VI: TIẾN ĐỘ WBS & CÁC MỐC MILESTONE */}
            <div className="page-break-avoid" style={{ marginBottom: 22 }}>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#111827', borderBottom: '1px dashed #6B7280', paddingBottom: 4, marginBottom: 10 }}>
                VI. TIẾN ĐỘ THỰC HIỆN & PHÂN RÃ CÔNG VIỆC WBS
              </div>
              
              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', marginBottom: 6 }}>1. Các mốc Milestone trọng điểm:</div>
              <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5pt', marginBottom: 12 }}>
                <thead>
                  <tr style={{ background: '#F3F4F6' }}>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', width: '12%', textAlign: 'center' }}>Mã Mốc</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', width: '40%', textAlign: 'left' }}>Nội Dung Công Tác</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', width: '28%', textAlign: 'left' }}>Địa Điểm / Nhân Sự</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', width: '20%', textAlign: 'center' }}>Hạn Hoàn Thành</th>
                  </tr>
                </thead>
                <tbody>
                  {timelineMilestones.map((ml, idx) => (
                    <tr key={ml.id || idx}>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold' }}>{ml.id}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', fontWeight: '500' }}>
                        [{ml.phase}] {ml.title}
                      </td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF' }}>{ml.location} - {ml.assignees}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold', color: '#047857' }}>{ml.targetDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', marginBottom: 6 }}>2. Hạng mục công việc WBS tiêu biểu:</div>
              <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5pt', marginBottom: 12 }}>
                <thead>
                  <tr style={{ background: '#F3F4F6' }}>
                    <th style={{ padding: '5px 8px', border: '1px solid #9CA3AF', width: '10%', textAlign: 'center' }}>Mã Việc</th>
                    <th style={{ padding: '5px 8px', border: '1px solid #9CA3AF', width: '45%', textAlign: 'left' }}>Tên Nhiệm Vụ WBS</th>
                    <th style={{ padding: '5px 8px', border: '1px solid #9CA3AF', width: '20%', textAlign: 'left' }}>Người Phụ Trách</th>
                    <th style={{ padding: '5px 8px', border: '1px solid #9CA3AF', width: '12%', textAlign: 'center' }}>Hạn Chót</th>
                    <th style={{ padding: '5px 8px', border: '1px solid #9CA3AF', width: '13%', textAlign: 'center' }}>Tình Trạng</th>
                  </tr>
                </thead>
                <tbody>
                  {kanbanTasks.slice(0, 7).map((tsk, idx) => (
                    <tr key={tsk.id || idx}>
                      <td style={{ padding: '5px 8px', border: '1px solid #9CA3AF', textAlign: 'center' }}>{tsk.id}</td>
                      <td style={{ padding: '5px 8px', border: '1px solid #9CA3AF' }}>{tsk.title}</td>
                      <td style={{ padding: '5px 8px', border: '1px solid #9CA3AF' }}>{tsk.assignee}</td>
                      <td style={{ padding: '5px 8px', border: '1px solid #9CA3AF', textAlign: 'center' }}>{tsk.dueDate}</td>
                      <td style={{ padding: '5px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold' }}>
                        {tsk.column === 'DONE' ? 'Hoàn thành' : tsk.column === 'IN_PROGRESS' ? 'Đang làm' : 'Chưa chạy'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MỤC VII: MA TRẬN RỦI RO & PHƯƠNG ÁN DỰ PHÒNG B */}
            <div className="page-break-avoid" style={{ marginBottom: 22 }}>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#111827', borderBottom: '1px dashed #6B7280', paddingBottom: 4, marginBottom: 10 }}>
                VII. MA TRẬN QUẢN TRỊ RỦI RO & PHƯƠNG ÁN DỰ PHÒNG (PLAN B)
              </div>
              <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9pt', marginBottom: 12 }}>
                <thead>
                  <tr style={{ background: '#F3F4F6' }}>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', width: '8%' }}>Mã</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '26%' }}>Kịch Bản Rủi Ro Tiềm Ẩn</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', width: '12%' }}>Xác Suất / Tác Động</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '38%' }}>Phương Án Dự Phòng B (Kích hoạt ngay)</th>
                    <th style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '16%' }}>Người Chịu Trách Nhiệm</th>
                  </tr>
                </thead>
                <tbody>
                  {risks.map((r, idx) => (
                    <tr key={r.id || idx}>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold' }}>{r.id}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', fontWeight: '500' }}>{r.title}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', textAlign: 'center' }}>{r.probability} / <strong>{r.impact}</strong></td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF' }}>{r.planB}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #9CA3AF', fontWeight: '500' }}>{r.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MỤC VIII: HỒ SƠ PHÁP LÝ & GIẤY PHÉP */}
            <div className="page-break-avoid" style={{ marginBottom: 28 }}>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#111827', borderBottom: '1px dashed #6B7280', paddingBottom: 4, marginBottom: 10 }}>
                VIII. HỒ SƠ PHÁP LÝ & GIẤY PHÉP ĐÃ PHÊ DUYỆT
              </div>
              <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5pt', marginBottom: 12 }}>
                <thead>
                  <tr style={{ background: '#F3F4F6' }}>
                    <th style={{ padding: '5px 8px', border: '1px solid #9CA3AF', textAlign: 'center', width: '10%' }}>Mã HS</th>
                    <th style={{ padding: '5px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '40%' }}>Loại Giấy Phép / Hợp Đồng</th>
                    <th style={{ padding: '5px 8px', border: '1px solid #9CA3AF', textAlign: 'left', width: '30%' }}>Cơ Quan / Đơn Vị Cấp Phép</th>
                    <th style={{ padding: '5px 8px', border: '1px solid #9CA3AF', textAlign: 'center', width: '20%' }}>Tình Trạng</th>
                  </tr>
                </thead>
                <tbody>
                  {permits.map((pm, idx) => (
                    <tr key={pm.id || idx}>
                      <td style={{ padding: '5px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold' }}>{pm.id}</td>
                      <td style={{ padding: '5px 8px', border: '1px solid #9CA3AF' }}>{pm.type}</td>
                      <td style={{ padding: '5px 8px', border: '1px solid #9CA3AF' }}>{pm.authority}</td>
                      <td style={{ padding: '5px 8px', border: '1px solid #9CA3AF', textAlign: 'center', fontWeight: 'bold', color: '#047857' }}>
                        ✔ ĐÃ PHÊ DUYỆT
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* CHỮ KÝ 3 BÊN ĐẠI DIỆN & CON DẤU PHÊ DUYỆT */}
            <div className="page-break-avoid" style={{ marginTop: 32, paddingTop: 16, borderTop: '2px solid #111827' }}>
              <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase', marginBottom: 20 }}>
                XÁC NHẬN PHÊ DUYỆT KẾ HOẠCH TỔ CHỨC CỦA CÁC BÊN LIÊN QUAN
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', textAlign: 'center', fontSize: '10pt' }}>
                
                {/* CỘT 1: ĐƠN VỊ TỔ CHỨC */}
                <div style={{ width: '32%', position: 'relative' }}>
                  <div style={{ fontWeight: 'bold', textTransform: 'uppercase', color: '#111827' }}>
                    ĐẠI DIỆN ĐƠN VỊ TỔ CHỨC
                  </div>
                  <div style={{ fontSize: '9pt', color: '#4B5563', fontStyle: 'italic', marginBottom: 40 }}>
                    (Ký, ghi rõ họ tên & Đóng dấu)
                  </div>
                  
                  {/* CON DẤU MỘC ĐỎ MÔ PHỎNG */}
                  <div style={{
                    position: 'absolute',
                    top: 25,
                    left: '50%',
                    transform: 'translateX(-50%) rotate(-8deg)',
                    width: 110,
                    height: 110,
                    borderRadius: '50%',
                    border: '3px solid #DC2626',
                    color: '#DC2626',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    fontSize: '7.5pt',
                    textTransform: 'uppercase',
                    textAlign: 'center',
                    padding: 4,
                    opacity: 0.85,
                    pointerEvents: 'none'
                  }}>
                    <span>★ LUMINA EMS ★</span>
                    <span style={{ fontSize: '8.5pt', margin: '2px 0' }}>ĐÃ PHÊ DUYỆT</span>
                    <span style={{ fontSize: '6.5pt' }}>BAN QUẢN LÝ DỰ ÁN</span>
                  </div>

                  <div style={{ fontWeight: 'bold', fontSize: '11pt', marginTop: 24, color: '#111827' }}>
                    Nguyễn Thành Nam
                  </div>
                  <div style={{ fontSize: '9pt', color: '#4B5563' }}>Event Director - Lumina EMS</div>
                </div>

                {/* CỘT 2: TRƯỞNG BAN KỸ THUẬT */}
                <div style={{ width: '32%' }}>
                  <div style={{ fontWeight: 'bold', textTransform: 'uppercase', color: '#111827' }}>
                    TRƯỞNG BAN KỸ THUẬT & SẢN XUẤT
                  </div>
                  <div style={{ fontSize: '9pt', color: '#4B5563', fontStyle: 'italic', marginBottom: 65 }}>
                    (Ký và ghi rõ họ tên)
                  </div>
                  <div style={{ fontWeight: 'bold', fontSize: '11pt', color: '#111827' }}>
                    Trần Văn Nam
                  </div>
                  <div style={{ fontSize: '9pt', color: '#4B5563' }}>Production & Technical Lead</div>
                </div>

                {/* CỘT 3: ĐẠI DIỆN ĐỐI TÁC */}
                <div style={{ width: '32%' }}>
                  <div style={{ fontWeight: 'bold', textTransform: 'uppercase', color: '#111827' }}>
                    ĐẠI DIỆN ĐỐI TÁC / KHÁCH HÀNG (B2B)
                  </div>
                  <div style={{ fontSize: '9pt', color: '#4B5563', fontStyle: 'italic', marginBottom: 65 }}>
                    (Ký, ghi rõ họ tên & Đóng dấu)
                  </div>
                  <div style={{ fontWeight: 'bold', fontSize: '11pt', color: '#111827' }}>
                    Lê Hoàng Long
                  </div>
                  <div style={{ fontSize: '9pt', color: '#4B5563' }}>Client Project Manager</div>
                </div>

              </div>
            </div>

            {/* FOOTER BẢN IN */}
            <div style={{ marginTop: 32, paddingTop: 8, borderTop: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', fontSize: '8.5pt', color: '#6B7280', fontStyle: 'italic' }}>
              <span>Lumina Event Management System • Bản in lưu hành nội bộ và trình đối tác phê duyệt</span>
              <span>Trang 1/1 • Mã hash: {event?.id ? event.id.slice(-8) : 'LUM-SEC-2027'}</span>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
