import React, { useState } from 'react';
import {
  X, Printer, Download, ShieldCheck, CheckCircle2, FileText,
  Building2, CreditCard, Receipt, ExternalLink, Award, Copy, Check
} from 'lucide-react';

// ══════════════════════════════════════════════════════════════════
// 1. CON DẤU MỘC ĐỎ PHÁP NHÂN & CHỮ KÝ SỐ (AUTHENTIC CORPORATE RED SEAL)
// ══════════════════════════════════════════════════════════════════
export function CorporateRedSeal({ companyName = 'CÔNG TY CP CÔNG NGHỆ LUMINA EMS', signer = 'Lê Hoàng Nam', date = '19/09/2026' }) {
  return (
    <div className="corporate-red-seal" style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
      {/* Khung dấu mộc đỏ tròn */}
      <div
        style={{
          width: 140,
          height: 140,
          borderRadius: '50%',
          border: '3px solid #dc2626',
          outline: '1.5px dashed #dc2626',
          outlineOffset: -6,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#dc2626',
          fontFamily: "'Times New Roman', serif",
          textAlign: 'center',
          padding: 8,
          transform: 'rotate(-6deg)',
          background: 'rgba(239, 68, 68, 0.04)',
          boxShadow: 'inset 0 0 10px rgba(220, 38, 38, 0.15)',
          userSelect: 'none'
        }}
      >
        <div style={{ fontSize: '8.5px', fontWeight: 600, textTransform: 'none', letterSpacing: '0.2px', lineHeight: 1.15, maxWidth: 120 }}>
          {companyName}
        </div>
        <span style={{ display: "none" }} />
        <div style={{ fontSize: '8px', fontWeight: 600, textTransform: 'none', lineHeight: 1.2 }}>
          M.S.T: 0317898989
        </div>
        <div style={{ fontSize: '7.5px', fontWeight: 600, marginTop: 2, textTransform: 'none' }}>
          TP. HỒ CHÍ MINH
        </div>
      </div>

      {/* Dòng chữ ký số điện tử */}
      <div style={{ marginTop: 8, textAlign: 'center', fontSize: '11px', color: '#b91c1c', fontWeight: 600 }}>
        <div>Ký bởi: {signer}</div>
        <div style={{ fontSize: '10px', color: '#475569', fontWeight: 'normal' }}>Ngày ký: {date} (E-Sign Valid)</div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 2. MODAL XEM CHI TIẾT HỢP ĐỒNG TOÀN VĂN & TẢI PDF (B2B LEGAL CONTRACT)
// ══════════════════════════════════════════════════════════════════
export function PartnerContractFullModal({ contract, currentUser, onClose }) {
  const [activeTab, setActiveTab] = useState('contract'); // contract | appendix | payment

  if (!contract) return null;

  const handlePrint = () => {
    const printContent = document.getElementById('b2b-contract-print-content');
    if (!printContent) return;
    const printWindow = window.open('', '_blank', 'width=900,height=1100');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${contract.title} - Bản In Chính Thức</title>
          <style>
            body { font-family: 'Times New Roman', Times, serif; color: #111; padding: 40px; line-height: 1.6; background: #fff; }
            table { width: 100%; border-collapse: collapse; margin: 16px 0; }
            th, td { border: 1px solid #444; padding: 8px 10px; font-size: 13px; text-align: left; }
            th { background-color: #f3f4f6; font-weight: bold; }
            .header-center { text-align: center; margin-bottom: 25px; }
            .section-title { font-weight: bold; font-size: 14px; text-transform: uppercase; margin: 20px 0 8px; border-bottom: 1px solid #999; padding-bottom: 4px; }
            @media print {
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          <div style="text-align: right; margin-bottom: 15px;" class="no-print">
            <button onclick="window.print()" style="padding: 8px 20px; background: #000; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">Tiến Hành In / Lưu PDF</button>
          </div>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDownloadDoc = () => {
    const printContent = document.getElementById('b2b-contract-print-content');
    if (!printContent) return;
    const html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><title>${contract.title}</title><meta charset='utf-8'></head>
      <body style="font-family:'Times New Roman'; font-size:14pt;">
        ${printContent.innerHTML}
      </body>
      </html>
    `;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${contract.id}_Hop_Dong_Dich_Vu_Chinh_Thuc.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          width: '95vw',
          maxWidth: 1100,
          height: '90vh',
          background: 'var(--surface-card)',
          borderRadius: 16,
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-modal)'
        }}
      >
        {/* Modal Top Bar */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-panel)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={22} color="var(--spotlight)" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                Văn Bản Hợp Đồng Pháp Lý: #{contract.id}
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {contract.title} • Trạng thái: <strong style={{ color: contract.status === 'Deposited' ? '#10B981' : 'var(--spotlight)' }}>{contract.status === 'Deposited' ? 'Đã Ký & Đặt Cọc' : 'Chờ Ký Điện Tử'}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="btn"
              style={{ background: '#D97706', color: '#000', fontWeight: 600, fontSize: '0.82rem', padding: '8px 16px' }}
              onClick={handlePrint}
            >
              <Printer size={15} style={{ marginRight: 6 }} /> In Hợp Đồng (Print / PDF)
            </button>
            <button
              className="btn outline"
              style={{ fontSize: '0.82rem', padding: '8px 14px' }}
              onClick={handleDownloadDoc}
            >
              <Download size={15} style={{ marginRight: 6 }} /> Tải Bản Word (!!doc)
            </button>
            <button
              className="btn outline"
              style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', background: 'var(--surface-subtle)', borderBottom: '1px solid var(--border-subtle)', padding: '0 24px' }}>
          {[
            { id: 'contract', label: '1. Toàn Văn Hợp Đồng Kinh Tế', icon: FileText },
            { id: 'appendix', label: '2. Phụ Lục Kỹ Thuật & Bóc Tách Chi Phí', icon: Receipt },
            { id: 'payment', label: '3. Điều Khoản Thanh Toán Đa Đợt', icon: CreditCard },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '12px 18px',
                background: 'transparent',
                border: 'none',
                borderBottom: activeTab === tab.id ? '2px solid var(--spotlight)' : '2px solid transparent',
                color: activeTab === tab.id ? 'var(--spotlight)' : 'var(--text-secondary)',
                fontWeight: activeTab === tab.id ? 800 : 500,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease'
              }}
            >
              <tab.icon size={15} /> {tab.label}
            </button>
          ))}
        </div>

        {/* Document Content Paper View (Trang A4 trắng trang trọng) */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '30px 20px', background: 'var(--surface-panel)' }}>
          <div
            id="b2b-contract-print-content"
            className="paper-document"
            style={{
              maxWidth: 860,
              margin: '0 auto',
              background: '#fff',
              color: '#111',
              padding: '60px 70px',
              borderRadius: 8,
              boxShadow: '0 8px 30px rgba(0,0,0,0.22)',
              fontFamily: "'Times New Roman', Times, serif",
              fontSize: '14px',
              lineHeight: 1.7
            }}
          >
            {/* Quốc Hiệu & Tiêu Ngữ */}
            <div style={{ textAlign: 'center', marginBottom: 28 }}>
              <div style={{ fontSize: '13px', fontWeight: 600, letterSpacing: '0.5px' }}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
              <div style={{ fontSize: '14px', fontWeight: 600, marginTop: 2 }}>Độc lập - Tự do - Hạnh phúc</div>
              <div style={{ width: 120, height: 1.5, background: '#111', margin: '8px auto 20px' }}></div>

              <h2 style={{ fontSize: '20px', fontWeight: 600, margin: '0 0 6px', textTransform: 'none', color: '#000' }}>
                HỢP ĐỒNG KINH TẾ DỊCH VỤ TỔ CHỨC SỰ KIỆN TRỌN GÓI
              </h2>
              <div style={{ fontSize: '13px', fontStyle: 'italic', color: '#444' }}>
                Số: {contract.id}/2026/HĐKT-LUMINA • Ngày lập: {contract.createdAt}
              </div>
            </div>

            {activeTab === 'contract' && (
              <>
                <p style={{ fontStyle: 'italic', fontSize: '13px', margin: '0 0 16px' }}>
                  - Căn cứ Bộ luật Dân sự số 91/2015/QH13 đã được Quốc hội nước CHXHCN Việt Nam thông qua ngày 24/11/2015;<br />
                  - Căn cứ Luật Thương mại số 36/2005/QH11 ngày 14/06/2005;<br />
                  - Căn cứ vào nhu cầu tổ chức sự kiện và năng lực cung cấp dịch vụ chuyên nghiệp của hai bên.
                </p>

                <p style={{ fontWeight: 600, margin: '14px 0 6px' }}>Hôm nay, ngày {contract.createdAt}, tại trụ sở Lumina EMS, chúng tôi gồm có:</p>

                {/* BÊN A */}
                <div style={{ background: '#f8fafc', padding: '12px 16px', border: '1px solid #cbd5e1', borderRadius: 6, marginBottom: 14 }}>
                  <div style={{ fontWeight: 600, fontSize: '14px', color: '#0f172a' }}>
                    BÊN A: CÔNG TY CỔ PHẦN CÔNG NGHỆ VÀ TỔ CHỨC SỰ KIỆN LUMINA EMS (Bên Cung Cấp Dịch Vụ)
                  </div>
                  <table style={{ width: '100%', border: 'none', margin: '6px 0 0', fontSize: '13px' }}>
                    <tbody>
                      <tr>
                        <td style={{ border: 'none', padding: '3px 0', width: '50%' }}><strong>Mã số thuế:</strong> 0317898989</td>
                        <td style={{ border: 'none', padding: '3px 0' }}><strong>Đại diện pháp luật:</strong> Ông Lê Hoàng Nam</td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '3px 0' }}><strong>Chức vụ:</strong> Tổng Giám Đốc</td>
                        <td style={{ border: 'none', padding: '3px 0' }}><strong>Hotline:</strong> 1900 888 999 - (028) 7300 8888</td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '3px 0' }} colSpan={2}><strong>Địa chỉ:</strong> Tầng 18, Tòa nhà Landmark 81, 720A Điện Biên Phủ, Phường 22, Q. Bình Thạnh, TP.HCM</td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '3px 0' }} colSpan={2}><strong>Số tài khoản:</strong> 1903 6688 9999 tại Ngân hàng TMCP Quân Đội (MB Bank) - CN TP. Hồ Chí Minh</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* BÊN B */}
                <div style={{ background: '#f8fafc', padding: '12px 16px', border: '1px solid #cbd5e1', borderRadius: 6, marginBottom: 18 }}>
                  <div style={{ fontWeight: 600, fontSize: '14px', color: '#0f172a' }}>
                    BÊN B: CÔNG TY CỔ PHẦN GIẢI TRÍ SPACESPEAKERS (Bên Thuê Dịch Vụ / Khách Hàng B2B)
                  </div>
                  <table style={{ width: '100%', border: 'none', margin: '6px 0 0', fontSize: '13px' }}>
                    <tbody>
                      <tr>
                        <td style={{ border: 'none', padding: '3px 0', width: '50%' }}><strong>Mã số thuế:</strong> 0108999888</td>
                        <td style={{ border: 'none', padding: '3px 0' }}><strong>Người đại diện:</strong> {(contract?.signedBy && !contract.signedBy.includes('Entertainment')) ? contract.signedBy : (currentUser?.fullname && currentUser.fullname !== 'SpaceSpeakers Entertainment' ? currentUser.fullname : 'Nguyễn Hoàng')}</td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '3px 0' }}><strong>Chức vụ:</strong> Tổng Giám Đốc / Giám Đốc Điều Hành</td>
                        <td style={{ border: 'none', padding: '3px 0' }}><strong>Email:</strong> {currentUser?.email || 'contact@spacespeakers.vn'}</td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '3px 0' }} colSpan={2}><strong>Địa chỉ trụ sở:</strong> 58 Trúc Khê, Phường Láng Hạ, Quận Đống Đa, TP. Hà Nội</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ fontWeight: 600, fontSize: '14px', margin: '16px 0 8px', borderBottom: '1.5px solid #333', paddingBottom: 4 }}>
                  ĐIỀU 1: PHẠM VI DỊCH VỤ VÀ QUY MÔ SỰ KIỆN
                </div>
                <p>
                  1.1. Bên B giao kết và Bên A đồng ý nhận cung cấp dịch vụ tổ chức trọn gói dự án: <strong>{contract.title}</strong>.<br />
                  1.2. Hạng mục triển khai bao gồm: Thiết kế và lắp dựng sân khấu biểu diễn tiêu chuẩn quốc tế; Giàn khung nhôm Truss chịu lực; Màn hình LED P2.5 cong; Hệ thống âm thanh Line Array L-Acoustics K2; Ánh sáng DMX 512 lập trình visual; Hệ thống cổng soát vé và bảo mật QR Code; Đội ngũ kỹ thuật viên điều phối hiện trường.
                </p>

                <div style={{ fontWeight: 600, fontSize: '14px', margin: '16px 0 8px', borderBottom: '1.5px solid #333', paddingBottom: 4 }}>
                  ĐIỀU 2: GIÁ TRỊ HỢP ĐỒNG VÀ PHƯƠNG THỨC THANH TOÁN
                </div>
                <p>
                  2.1. Tổng giá trị hợp đồng trọn gói (đã bao gồm thuế GTGT và toàn bộ phí nhân sự kỹ thuật):<br />
                  <span style={{ fontSize: '16px', fontWeight: 600, color: '#b91c1c' }}>
                    {contract.totalAmount.toLocaleString('vi-VN')} VNĐ (Bằng chữ: Một tỷ tám trăm năm mươi triệu đồng chẵn).
                  </span><br />
                  2.2. Lộ trình giải ngân thanh toán chia làm 03 đợt theo Phụ lục đính kèm: Đợt 1 Cọc 30% khi ký kết; Đợt 2 Tạm ứng 50% trước tổng duyệt; Đợt 3 Quyết toán 20% còn lại sau khi hoàn thành nghiệm thu.
                </p>

                <div style={{ fontWeight: 600, fontSize: '14px', margin: '16px 0 8px', borderBottom: '1.5px solid #333', paddingBottom: 4 }}>
                  ĐIỀU 3: CAM KẾT CHẤT LƯỢNG & BỒI THƯỜNG VI PHẠM
                </div>
                <p>
                  3.1. <strong>Bên A cam kết:</strong> Bàn giao toàn bộ hệ thống sân khấu, âm thanh, ánh sáng hoàn tất chạy thử nghiệm kỹ thuật (Rehearsal) đúng thời gian quy định. Trường hợp chậm trễ gây ảnh hưởng đến lịch diễn, Bên A chịu phạt 100% các chi phí phát sinh thực tế.<br />
                  3.2. <strong>Bên B cam kết:</strong> Cung cấp danh sách nghệ sĩ, kịch bản chương trình và thanh toán đầy đủ các đợt đúng tiến độ. Trường hợp Bên B chậm thanh toán, lãi suất phạt chậm trả là 0.05%/ngày tính trên số tiền quá hạn.<br />
                  3.3. <strong>Hủy bỏ hợp đồng:</strong> Nếu một trong hai bên đơn phương chấm dứt hợp đồng trước ngày diễn ra sự kiện 15 ngày mà không do lỗi bất khả kháng, bên vi phạm sẽ chịu phạt 20% tổng giá trị hợp đồng.
                </p>

                <div style={{ fontWeight: 600, fontSize: '14px', margin: '16px 0 8px', borderBottom: '1.5px solid #333', paddingBottom: 4 }}>
                  ĐIỀU 4: HIỆU LỰC HỢP ĐỒNG & CHỮ KÝ PHÁP LÝ
                </div>
                <p>
                  Hợp đồng này được lập dưới dạng văn bản điện tử có giá trị pháp lý tương đương văn bản giấy theo Luật Giao dịch điện tử số 20/2023/QH15. Các bên đã đọc, hiểu rõ quyền lợi và trách nhiệm, ký tên điện tử bằng chứng thư số xác thực.
                </p>

                {/* Phần Ký Tên & Con Dấu Mộc Đỏ */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 40, paddingTop: 20, borderTop: '1px dashed #ccc' }}>
                  <div style={{ textAlign: 'center', width: '45%' }}>
                    <div style={{ fontWeight: 600, textTransform: 'none', fontSize: '13px' }}>ĐẠI DIỆN BÊN B (KHÁCH HÀNG)</div>
                    <div style={{ fontStyle: 'italic', fontSize: '11px', color: 'var(--text-muted)', marginBottom: 12 }}>(Ký điện tử E-Sign, ghi rõ họ tên)</div>

                    <div style={{ height: 90, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ fontFamily: "'Dancing Script', cursive, serif", fontSize: '24px', color: '#0369a1', fontWeight: 600 }}>
                        {(contract?.signedBy && !contract.signedBy.includes('Entertainment')) ? contract.signedBy.split('(')[0].trim() : (currentUser?.fullname && currentUser.fullname !== 'SpaceSpeakers Entertainment' ? currentUser.fullname : 'Nguyễn Hoàng')}
                      </div>
                      <div style={{ fontSize: '10px', color: '#10B981', fontWeight: 600, marginTop: 4 }}>
                        ✓ Chữ Ký Số E-Sign Đã Xác Thực OTP (19/09/2026)
                      </div>
                    </div>

                    <div style={{ fontWeight: 600, fontSize: '13px' }}>
                      {(contract?.signedBy && !contract.signedBy.includes('Entertainment')) ? contract.signedBy : (currentUser?.fullname && currentUser.fullname !== 'SpaceSpeakers Entertainment' ? currentUser.fullname : 'Nguyễn Hoàng')}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Tổng Giám Đốc SpaceSpeakers Group</div>
                  </div>

                  <div style={{ textAlign: 'center', width: '45%' }}>
                    <div style={{ fontWeight: 600, textTransform: 'none', fontSize: '13px' }}>ĐẠI DIỆN BÊN A (LUMINA EMS)</div>
                    <div style={{ fontStyle: 'italic', fontSize: '11px', color: 'var(--text-muted)', marginBottom: 12 }}>(Ký điện tử & đóng dấu tròn pháp nhân)</div>

                    {/* Mộc đỏ công ty */}
                    <CorporateRedSeal companyName="CÔNG TY CP CÔNG NGHỆ LUMINA EMS" signer="Lê Hoàng Nam" date={contract.createdAt} />

                    <div style={{ fontWeight: 600, fontSize: '13px', marginTop: 6 }}>
                      Lê Hoàng Nam
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Tổng Giám Đốc Lumina EMS JSC</div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'appendix' && (
              <>
                <h3 style={{ fontSize: '16px', fontWeight: 600, textAlign: 'center', margin: '0 0 4px', textTransform: 'none' }}>
                  PHỤ LỤC 01: BẢNG BÓC TÁCH DỰ TOÁN THIẾT BỊ & HẠNG MỤC DỊCH VỤ
                </h3>
                <div style={{ textAlign: 'center', fontSize: '12px', fontStyle: 'italic', marginBottom: 16 }}>
                  (Kèm theo Hợp đồng số: {contract.id}/2026/HĐKT-LUMINA)
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center', width: 40 }}>STT</th>
                      <th style={{ border: '1px solid #444', padding: '8px' }}>Hạng Mục Kỹ Thuật / Thiết Bị</th>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center', width: 60 }}>ĐVT</th>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center', width: 50 }}>SL</th>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'right', width: 110 }}>Đơn Giá (VNĐ)</th>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'right', width: 120 }}>Thành Tiền (VNĐ)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(contract?.items && contract.items.length > 0 ? contract.items : [
                      { category: 'Hệ thống Sân khấu', name: 'Khung giàn Truss nhôm, sân khấu tiêu chuẩn', qty: 1, unitPrice: 320000000, total: 320000000 },
                      { category: 'Màn hình LED', name: 'Màn hình LED cong P2.5 Outdoor', qty: 96, unitPrice: 4500000, total: 432000000 },
                      { category: 'Âm Thanh', name: 'Hệ thống Âm thanh Biểu diễn L-Acoustics K2', qty: 1, unitPrice: 450000000, total: 450000000 },
                      { category: 'Ánh Sáng', name: 'Hệ thống Ánh sáng Moving Head Beam & Laser', qty: 1, unitPrice: 280000000, total: 280000000 },
                      { category: 'Nhân Sự', name: 'Ekip Đạo Diễn, Stage Manager & Kỹ thuật', qty: 1, unitPrice: 180000000, total: 180000000 },
                      { category: 'Vận Hành', name: 'Hệ thống Check-in QR Barcode Tốc Độ Cao & An Ninh', qty: 1, unitPrice: 188000000, total: 188000000 }
                    ]).map((item, idx) => (
                      <tr key={idx}>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ border: '1px solid #666', padding: '8px' }}>
                          <strong>{item.name}</strong><br />
                          <small style={{ color: '#555' }}>Nhóm: {item.category || 'Dịch vụ'}</small>
                        </td>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>Gói</td>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>{item.qty || 1}</td>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'right' }}>{(item.unitPrice || 0).toLocaleString('vi-VN')}</td>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'right', fontWeight: 600 }}>{(item.total || 0).toLocaleString('vi-VN')}</td>
                      </tr>
                    ))}
                    <tr style={{ background: '#f8fafc', fontWeight: 600 }}>
                      <td colSpan={5} style={{ border: '1px solid #444', padding: '10px', textAlign: 'right' }}>TỔNG CỘNG GIÁ TRỊ PHỤ LỤC (ĐÃ GỒM THUẾ GTGT):</td>
                      <td style={{ border: '1px solid #444', padding: '10px', textAlign: 'right', color: '#b91c1c', fontSize: '15px' }}>
                        {(contract?.totalAmount || 0).toLocaleString('vi-VN')} VNĐ
                      </td>
                    </tr>
                  </tbody>
                </table>
              </>
            )}

            {activeTab === 'payment' && (
              <>
                <h3 style={{ fontSize: '16px', fontWeight: 600, textAlign: 'center', margin: '0 0 4px', textTransform: 'none' }}>
                  PHỤ LỤC 02: KẾ HOẠCH THANH TOÁN & ĐIỀU KIỆN KÍCH HOẠT ĐỢT TIỀN
                </h3>
                <div style={{ textAlign: 'center', fontSize: '12px', fontStyle: 'italic', marginBottom: 16 }}>
                  (Kèm theo Hợp đồng số: {contract.id}/2026/HĐKT-LUMINA)
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', marginBottom: 20 }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center' }}>Đợt</th>
                      <th style={{ border: '1px solid #444', padding: '8px' }}>Nội Dung Đợt Thanh Toán</th>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center' }}>Tỷ Lệ</th>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'right' }}>Số Tiền (VNĐ)</th>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center' }}>Hạn Định</th>
                      <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center' }}>Trạng Thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(contract?.paymentSchedule || []).map(p => (
                      <tr key={p.installment}>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center', fontWeight: 600 }}>Đợt {p.installment}</td>
                        <td style={{ border: '1px solid #666', padding: '8px' }}>
                          {p.desc || p.description || p.title || (
                            p.installment === 1
                              ? 'Đợt 1: Tiền cọc đầu (30% giá trị HĐ) - Khóa hội trường & giữ thiết bị'
                              : p.installment === 2
                                ? 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật'
                                : 'Đợt 3: Thanh toán tất toán 20% còn lại sau nghiệm thu'
                          )}
                        </td>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>{p.installment === 1 ? '30%' : p.installment === 2 ? '50%' : '20%'}</td>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'right', fontWeight: 600, color: '#b91c1c' }}>{p.amount.toLocaleString('vi-VN')} ₫</td>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>{p.dueDate}</td>
                        <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '11px', fontWeight: 600, background: p.status === 'PAID' ? '#dcfce7' : '#fef3c7', color: p.status === 'PAID' ? '#166534' : '#92400e' }}>
                            {p.status === 'PAID' ? 'Đã Thanh Toán' : 'Chờ Chuyển Khoản'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div style={{ background: '#f8fafc', padding: '12px 16px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: '12.5px' }}>
                  <strong>Quy định chứng từ đối ứng cho từng đợt giải ngân:</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
                    <li><strong>Đợt 1 (Đặt cọc):</strong> Lumina EMS xuất Hóa đơn GTGT điện tử (VAT) kèm Phiếu thu và Giấy báo có tài khoản ngân hàng ngay khi nhận được tiền.</li>
                    <li><strong>Đợt 2 (Tạm ứng):</strong> Lumina EMS gửi Giấy đề nghị tạm ứng kèm Biên bản kiểm tra tiến độ vật tư sân khấu trước 03 ngày làm việc.</li>
                    <li><strong>Đợt 3 (Quyết toán):</strong> Hai bên cùng ký Biên bản nghiệm thu hoàn thành sự kiện và Biên bản thanh lý hợp đồng trước khi chi trả 20% còn lại.</li>
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 3. MODAL HÓA ĐƠN GIÁ TRỊ GIA TĂNG & THÔNG TIN CHUYỂN KHOẢN ĐỢT HỢP ĐỒNG
// ══════════════════════════════════════════════════════════════════
export function PartnerVatInvoiceModal({ payment, contract, currentUser, bankConfig, transferContent, displayDueDate, onClose }) {
  if (!payment) return null;

  const invoiceNo = `000148${payment.installment || 1}9`;
  const amountNum = Number(payment.amount) || 0;
  const subtotal = Math.round(amountNum / 1.08);
  const vatAmount = amountNum - subtotal;
  const activeBank = bankConfig || {
    bankName: 'Ngân hàng TMCP Quân Đội (MBBank)',
    accountNumber: '0974174376',
    accountHolder: 'HO NHUT HAO',
    branch: 'Chi nhánh TP.HCM'
  };
  const cleanContractCode = contract?.id || 'HD-2026';
  const finalTransferContent = transferContent || payment.transferContent || `LUMINA ${cleanContractCode} DOT${payment.installment || 1}`;
  const finalDueDate = displayDueDate || payment.dueDate || 'Theo hợp đồng';
  const isPaid = payment.status === 'PAID';

  const handlePrintInvoice = () => {
    const printContent = document.getElementById('b2b-vat-invoice-content');
    if (!printContent) return;
    const w = window.open('', '_blank', 'width=900,height=1100');
    w.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Hóa đơn thanh toán đợt ${payment.installment || 1} - Số ${invoiceNo}</title>
          <style>
            body { font-family: 'Times New Roman', serif; padding: 30px; color: #111; line-height: 1.5; background: #fff; }
            table { width: 100%; border-collapse: collapse; margin: 12px 0; }
            th, td { border: 1px solid #444; padding: 6px 8px; font-size: 13px; }
            th { background: #f3f4f6; }
            @media print { .no-print { display: none !important; } }
          </style>
        </head>
        <body>
          <div style="text-align: right; margin-bottom: 12px;" class="no-print">
            <button onclick="window.print()" style="padding: 8px 18px; background: #000; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">In hóa đơn</button>
          </div>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    w.document.close();
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          width: '95vw',
          maxWidth: 960,
          height: '90vh',
          background: 'var(--surface-card)',
          borderRadius: 16,
          border: '1px solid rgba(16, 185, 129, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-modal)'
        }}
      >
        {/* Top Header */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-panel)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Receipt size={22} color="#10B981" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                Hóa đơn giá trị gia tăng — Đợt {payment.installment || 1}
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Ký hiệu: <strong>1C26TAA</strong> • Số hóa đơn: <strong style={{ color: 'var(--limelight)' }}>#{invoiceNo}</strong> • Trạng thái: <strong style={{ color: isPaid ? '#059669' : '#D97706' }}>{isPaid ? 'Đã thanh toán' : 'Chờ chuyển khoản'}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="btn"
              style={{ background: '#059669', color: '#fff', fontWeight: 600, fontSize: '0.82rem', padding: '8px 16px' }}
              onClick={handlePrintInvoice}
            >
              <Printer size={15} style={{ marginRight: 6 }} /> In hóa đơn
            </button>
            <button
              className="btn outline"
              style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Invoice Body Paper */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 16px', background: 'var(--surface-panel)' }}>
          <div
            id="b2b-vat-invoice-content"
            className="paper-document"
            style={{
              maxWidth: 820,
              margin: '0 auto',
              background: '#fff',
              color: '#111',
              padding: '40px 50px',
              borderRadius: 8,
              border: '2px solid #059669',
              fontFamily: "'Times New Roman', Times, serif",
              fontSize: '13.5px',
              lineHeight: 1.6,
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)'
            }}
          >
            {/* Header hóa đơn */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #059669', paddingBottom: 16, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: '#059669', letterSpacing: '0.5px' }}>
                  CÔNG TY CỔ PHẦN CÔNG NGHỆ VÀ TỔ CHỨC SỰ KIỆN LUMINA EMS
                </div>
                <div style={{ fontSize: '12px', color: '#444' }}>Hệ thống quản lý sự kiện và chứng từ điện tử doanh nghiệp</div>
                <div style={{ fontSize: '11px', color: '#555', marginTop: 4 }}>Cổng thông tin: lumina-ems.id.vn • Mã số thuế: 0317898989</div>
              </div>

              <div style={{ textAlign: 'right', fontSize: '12.5px' }}>
                <div>Mẫu số: <strong>1C26TAA</strong></div>
                <div>Ký hiệu: <strong>C26TLM</strong></div>
                <div>Số hóa đơn: <strong style={{ color: '#dc2626', fontSize: '15px' }}>{invoiceNo}</strong></div>
                <div style={{ fontSize: '11px', color: '#555', marginTop: 2 }}>Mã cơ quan thuế: <strong>00-26-CQT-{invoiceNo}-LM</strong></div>
              </div>
            </div>

            {/* Tiêu đề chính */}
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: '22px', fontWeight: 600, margin: '0 0 4px', textTransform: 'none', color: '#b91c1c' }}>
                HÓA ĐƠN GIÁ TRỊ GIA TĂNG
              </h2>
              <div style={{ fontSize: '12.5px', fontStyle: 'italic' }}>
                (Bản thể hiện của hóa đơn điện tử theo Nghị định 123/2020/NĐ-CP)
              </div>
              <div style={{ fontSize: '13px', marginTop: 4 }}>
                Hạn thanh toán đợt {payment.installment || 1}: <strong>{finalDueDate}</strong>
                {isPaid && payment.paidDate ? ` • Đã thanh toán ngày ${payment.paidDate}` : ''}
              </div>
            </div>

            {/* Thông tin Bên Bán */}
            <div style={{ borderBottom: '1px solid #ccc', paddingBottom: 10, marginBottom: 10 }}>
              <div><strong>Đơn vị cung cấp dịch vụ:</strong> CÔNG TY CỔ PHẦN CÔNG NGHỆ VÀ TỔ CHỨC SỰ KIỆN LUMINA EMS</div>
              <div><strong>Mã số thuế:</strong> <span style={{ color: '#b91c1c', fontWeight: 600 }}>0317898989</span></div>
              <div><strong>Địa chỉ:</strong> Tầng 18, Tòa nhà Landmark 81, 720A Điện Biên Phủ, Phường 22, Quận Bình Thạnh, TP.HCM</div>
              <div><strong>Tài khoản nhận thanh toán:</strong> <strong>{activeBank.accountNumber}</strong> — <strong>{activeBank.accountHolder}</strong> tại <strong>{activeBank.bankName}</strong> ({activeBank.branch})</div>
            </div>

            {/* Thông tin Bên Mua */}
            <div style={{ borderBottom: '1px solid #ccc', paddingBottom: 10, marginBottom: 16 }}>
              <div><strong>Người đại diện bên thuê:</strong> {contract?.signedBy ? contract.signedBy.split('(')[0].trim() : (currentUser?.fullname || currentUser?.username || 'Đại diện đối tác')}</div>
              <div><strong>Tên đơn vị đối tác:</strong> {contract?.clientName || currentUser?.companyName || 'Đơn vị đối tác thuê tổ chức sự kiện'}</div>
              <div><strong>Mã số thuế:</strong> <span style={{ color: '#b91c1c', fontWeight: 600 }}>0108999888</span></div>
              <div><strong>Hình thức thanh toán:</strong> Chuyển khoản ngân hàng (đối chiếu sao kê bởi Kế toán Lumina)</div>
            </div>

            {/* Khung thông tin chuyển khoản bắt buộc của đợt */}
            <div style={{ background: '#f8fafc', border: '1px solid #94a3b8', borderRadius: 6, padding: '12px 14px', marginBottom: 16, fontSize: '13px' }}>
              <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>Thông tin chuyển khoản thanh toán Đợt {payment.installment || 1}:</div>
              <div>• <strong>Số tiền cần chuyển:</strong> <span style={{ color: '#b91c1c', fontWeight: 600 }}>{amountNum.toLocaleString('vi-VN')} ₫</span></div>
              <div>• <strong>Hạn thanh toán:</strong> <strong>{finalDueDate}</strong></div>
              <div>• <strong>Tài khoản nhận:</strong> <strong>{activeBank.bankName}</strong> — Số TK: <strong>{activeBank.accountNumber}</strong> — Chủ TK: <strong>{activeBank.accountHolder}</strong> ({activeBank.branch})</div>
              <div>• <strong>Nội dung chuyển khoản:</strong> <strong style={{ color: '#0369a1' }}>{finalTransferContent}</strong></div>
              {payment.receiptNo && (
                <div>• <strong>Trạng thái xác nhận của Kế toán:</strong> <strong style={{ color: '#059669' }}>Đã thanh toán (Mã phiếu thu: {payment.receiptNo})</strong></div>
              )}
            </div>

            {/* Bảng kê hàng hóa dịch vụ */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  <th style={{ border: '1px solid #444', padding: '6px', textAlign: 'center', width: 40 }}>STT</th>
                  <th style={{ border: '1px solid #444', padding: '6px' }}>Nội dung đợt thanh toán dịch vụ</th>
                  <th style={{ border: '1px solid #444', padding: '6px', textAlign: 'center', width: 60 }}>ĐVT</th>
                  <th style={{ border: '1px solid #444', padding: '6px', textAlign: 'center', width: 50 }}>SL</th>
                  <th style={{ border: '1px solid #444', padding: '6px', textAlign: 'right', width: 110 }}>Đơn giá</th>
                  <th style={{ border: '1px solid #444', padding: '6px', textAlign: 'right', width: 130 }}>Thành tiền (VNĐ)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>1</td>
                  <td style={{ border: '1px solid #666', padding: '8px' }}>
                    <strong>{payment.desc || payment.description || `Thanh toán Đợt ${payment.installment || 1}`}</strong><br />
                    <small style={{ color: '#555' }}>Căn cứ theo Hợp đồng kinh tế số #{cleanContractCode}/2026/HĐKT-LUMINA</small>
                  </td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>Đợt</td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>1</td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'right' }}>{subtotal.toLocaleString('vi-VN')}</td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'right', fontWeight: 600 }}>{subtotal.toLocaleString('vi-VN')}</td>
                </tr>

                <tr>
                  <td colSpan={5} style={{ border: '1px solid #666', padding: '6px 8px', textAlign: 'right' }}>Cộng tiền dịch vụ trước thuế:</td>
                  <td style={{ border: '1px solid #666', padding: '6px 8px', textAlign: 'right', fontWeight: 600 }}>{subtotal.toLocaleString('vi-VN')} ₫</td>
                </tr>
                <tr>
                  <td colSpan={5} style={{ border: '1px solid #666', padding: '6px 8px', textAlign: 'right' }}>
                    Thuế suất GTGT: <strong>8%</strong> &nbsp;|&nbsp; Tiền thuế GTGT:
                  </td>
                  <td style={{ border: '1px solid #666', padding: '6px 8px', textAlign: 'right', fontWeight: 600 }}>{vatAmount.toLocaleString('vi-VN')} ₫</td>
                </tr>
                <tr style={{ background: '#fef2f2' }}>
                  <td colSpan={5} style={{ border: '1px solid #444', padding: '8px', textAlign: 'right', fontWeight: 600, fontSize: '14px' }}>
                    Tổng cộng tiền thanh toán đợt này:
                  </td>
                  <td style={{ border: '1px solid #444', padding: '8px', textAlign: 'right', fontWeight: 600, color: '#b91c1c', fontSize: '15px' }}>
                    {amountNum.toLocaleString('vi-VN')} ₫
                  </td>
                </tr>
              </tbody>
            </table>

            <div style={{ fontStyle: 'italic', marginBottom: 20 }}>
              <strong>Số tiền ghi trên hóa đơn:</strong> {amountNum.toLocaleString('vi-VN')} đồng (đã bao gồm thuế GTGT 8%).
            </div>

            {/* Chữ ký số điện tử của Tổng cục Thuế & Đơn vị bán */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 20, paddingTop: 16, borderTop: '1px solid #eee' }}>
              <div style={{ textAlign: 'center', width: '45%' }}>
                <div style={{ fontWeight: 600, fontSize: '13px' }}>ĐẠI DIỆN BÊN MUA</div>
                <div style={{ fontStyle: 'italic', fontSize: '11px', color: '#666' }}>(Ký, ghi rõ họ tên)</div>
                <div style={{ height: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7', fontWeight: 600 }}>
                  {isPaid ? 'Đã hoàn tất thanh toán' : 'Xác nhận đề nghị thanh toán'}
                </div>
                <div style={{ fontWeight: 600, fontSize: '12px' }}>{contract?.signedBy ? contract.signedBy.split('(')[0].trim() : 'Đại diện đối tác'}</div>
              </div>

              <div style={{ textAlign: 'center', width: '48%' }}>
                <div style={{ fontWeight: 600, fontSize: '13px' }}>ĐẠI DIỆN ĐƠN VỊ PHÁT HÀNH</div>
                <div style={{ fontStyle: 'italic', fontSize: '11px', color: '#666', marginBottom: 8 }}>(Chữ ký số pháp nhân hợp lệ)</div>

                <div style={{ border: '2px solid #dc2626', background: '#fef2f2', padding: '8px 12px', borderRadius: 6, textAlign: 'left', fontSize: '11.5px', color: '#991b1b' }}>
                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    Ký số bởi: CÔNG TY CP CÔNG NGHỆ LUMINA EMS
                  </div>
                  <div>Đại diện pháp luật: Lê Hoàng Nam (Tổng Giám Đốc)</div>
                  <div>Mã số thuế: 0317898989</div>
                  <div style={{ fontSize: '10px', color: '#666', marginTop: 2 }}>
                    Chứng thư số doanh nghiệp hợp lệ
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 4. MODAL CHỨNG TỪ THANH TOÁN: GIẤY BÁO CÓ NGÂN HÀNG & PHIẾU THU
// ══════════════════════════════════════════════════════════════════
export function PartnerBankSlipModal({ payment, contract, currentUser, onClose }) {
  const [docTab, setDocTab] = useState('receipt');

  if (!payment) return null;

  const handlePrintDoc = () => {
    const printContent = document.getElementById('b2b-bank-slip-content');
    if (!printContent) return;
    const w = window.open('', '_blank', 'width=900,height=1000');
    w.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Chứng Từ Thanh Toán - Đợt ${payment.installment}</title>
          <style>
            body { font-family: 'Times New Roman', serif; padding: 30px; color: #111; line-height: 1.6; background: #fff; }
            table { width: 100%; border-collapse: collapse; margin: 12px 0; }
            th, td { border: 1px solid #444; padding: 6px 8px; font-size: 13px; }
            @media print { .no-print { display: none !important; } }
          </style>
        </head>
        <body>
          <div style="text-align: right; margin-bottom: 12px;" class="no-print">
            <button onclick="window.print()" style="padding: 8px 18px; background: #000; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">In Chứng Từ</button>
          </div>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    w.document.close();
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          width: '95vw',
          maxWidth: 900,
          height: '88vh',
          background: 'var(--surface-card)',
          borderRadius: 16,
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-panel)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CreditCard size={22} color="var(--spotlight)" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                Hồ Sơ Chứng Từ Thanh Toán Hợp Lệ
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Đợt {payment.installment}: {payment.amount.toLocaleString('vi-VN')} ₫ • Hợp đồng #{contract.id}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="btn"
              style={{ background: '#D97706', color: '#000', fontWeight: 600, fontSize: '0.82rem', padding: '8px 16px' }}
              onClick={handlePrintDoc}
            >
              <Printer size={15} style={{ marginRight: 6 }} /> In Chứng Từ
            </button>
            <button
              className="btn outline"
              style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tab switch */}
        <div style={{ display: 'flex', background: 'var(--surface-subtle)', borderBottom: '1px solid var(--border-subtle)', padding: '0 24px' }}>
          <button
            onClick={() => setDocTab('receipt')}
            style={{
              padding: '12px 18px',
              background: 'transparent',
              border: 'none',
              borderBottom: docTab === 'receipt' ? '2px solid var(--spotlight)' : '2px solid transparent',
              color: docTab === 'receipt' ? 'var(--spotlight)' : 'var(--text-secondary)',
              fontWeight: docTab === 'receipt' ? 600 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer'
            }}
          >Phiếu thu tiền doanh nghiệp (Mẫu 01-TT)
          </button>
          <button
            onClick={() => setDocTab('bank')}
            style={{
              padding: '12px 18px',
              background: 'transparent',
              border: 'none',
              borderBottom: docTab === 'bank' ? '2px solid var(--spotlight)' : '2px solid transparent',
              color: docTab === 'bank' ? 'var(--spotlight)' : 'var(--text-secondary)',
              fontWeight: docTab === 'bank' ? 600 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer'
            }}
          >Giấy báo có ngân hàng
          </button>
        </div>

        {/* Paper Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 16px', background: 'var(--surface-panel)' }}>
          <div
            id="b2b-bank-slip-content"
            className="paper-document"
            style={{
              maxWidth: 780,
              margin: '0 auto',
              background: '#fff',
              color: '#111',
              padding: '40px 50px',
              borderRadius: 8,
              fontFamily: "'Times New Roman', Times, serif",
              fontSize: '13.5px',
              lineHeight: 1.6,
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)'
            }}
          >
            {docTab === 'bank' ? (
              <>
                {/* Giấy Báo Có MB Bank */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #002D72', paddingBottom: 12, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: '18px', fontWeight: 600, color: '#002D72' }}>
                      NGÂN HÀNG THƯƠNG MẠI CỔ PHẦN QUÂN ĐỘI (MB BANK)
                    </div>
                    <div style={{ fontSize: '12px', color: '#555' }}>Chi nhánh: TP. Hồ Chí Minh • Hệ thống giao dịch tự động Core-Banking</div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '12px' }}>
                    <div>Mã GD: <strong style={{ color: '#002D72' }}>FT26091900889955</strong></div>
                    <div>Thời gian: <strong>19/09/2026 10:15:32</strong></div>
                  </div>
                </div>

                <div style={{ textAlign: 'center', margin: '20px 0' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: 600, margin: '0 0 4px', color: '#002D72', textTransform: 'none' }}>
                    GIẤY BÁO CÓ (CREDIT ADVICE)
                  </h2>
                  <div style={{ fontSize: '13px', fontStyle: 'italic', color: 'var(--text-muted)' }}>
                    Chứng từ điện tử xác nhận tiền đã vào tài khoản đơn vị thụ hưởng
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: 8, border: '1px solid #cbd5e1', marginBottom: 20 }}>
                  <table style={{ width: '100%', border: 'none', fontSize: '13px' }}>
                    <tbody>
                      <tr>
                        <td style={{ border: 'none', padding: '6px 0', width: '35%', color: '#555' }}>Tài khoản ghi nợ (Bên chuyển):</td>
                        <td style={{ border: 'none', padding: '6px 0', fontWeight: 600 }}>0912345678 (CÔNG TY CP GIẢI TRÍ SPACESPEAKERS)</td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '6px 0', color: '#555' }}>Tài khoản ghi có (Bên nhận):</td>
                        <td style={{ border: 'none', padding: '6px 0', fontWeight: 600, color: '#002D72' }}>1903 6688 9999 (CONG TY CP CONG NGHE LUMINA EMS)</td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '6px 0', color: '#555' }}>Số tiền ghi có:</td>
                        <td style={{ border: 'none', padding: '6px 0', fontWeight: 600, fontSize: '17px', color: '#059669' }}>
                          +{payment.amount.toLocaleString('vi-VN')} VNĐ
                        </td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '6px 0', color: '#555' }}>Bằng chữ:</td>
                        <td style={{ border: 'none', padding: '6px 0', fontStyle: 'italic' }}>
                          Năm trăm năm mươi lăm triệu đồng chẵn.
                        </td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '6px 0', color: '#555' }}>Nội dung chuyển tiền:</td>
                        <td style={{ border: 'none', padding: '6px 0', fontWeight: 600 }}>
                          LUMINA {contract.id} DOT1 THANH TOAN COC TOUR SPACESPEAKERS
                        </td>
                      </tr>
                      <tr>
                        <td style={{ border: 'none', padding: '6px 0', color: '#555' }}>Trạng thái giao dịch:</td>
                        <td style={{ border: 'none', padding: '6px 0', color: '#059669', fontWeight: 600 }}>
                          ✓ HẠCH TOÁN THÀNH CÔNG (SUCCESSFUL)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Dấu mộc ngân hàng */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 30 }}>
                  <div style={{ textAlign: 'center', width: 220 }}>
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>MB BANK - HỆ THỐNG GIAO DỊCH SỐ</div>
                    <div style={{ border: '2px solid #002D72', color: '#002D72', padding: '8px', borderRadius: 8, marginTop: 8, fontSize: '11px', fontWeight: 600, transform: 'rotate(-3deg)' }}>
                      NGÂN HÀNG TMCP QUÂN ĐỘI<br />
                      ĐÃ HẠCH TOÁN TỰ ĐỘNG<br />
                      19/09/2026 10:15:32
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Phiếu Thu Tiền */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #ccc', paddingBottom: 10, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '14px' }}>CÔNG TY CỔ PHẦN CÔNG NGHỆ LUMINA EMS</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Landmark 81, P.22, Q.Bình Thạnh, TP.HCM • MST: 0317898989</div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '12px' }}>
                    <div style={{ fontWeight: 600 }}>Mẫu số: 01 - TT</div>
                    <div>(Ban hành theo TT số 200/2014/TT-BTC)</div>
                    <div>Số: <strong style={{ color: '#b91c1c' }}>{payment.receiptNo || 'PT-2026-09-0142'}</strong></div>
                  </div>
                </div>

                <div style={{ textAlign: 'center', margin: '20px 0' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: 600, margin: '0 0 4px', textTransform: 'none' }}>
                    PHIẾU THU TIỀN ĐIỆN TỬ
                  </h2>
                  <div style={{ fontSize: '13px' }}>{payment.paidDate ? `Ngày xác nhận: ${payment.paidDate}` : 'Chứng từ xác nhận bởi Phòng Kế toán'}</div>
                </div>

                <div style={{ fontSize: '13.5px', lineHeight: 1.8 }}>
                  <div>- Họ và tên người nộp tiền: <strong>{contract?.signedBy ? contract.signedBy.split('(')[0].trim() : (currentUser?.fullname || currentUser?.username || 'Đại diện đối tác')}</strong></div>
                  <div>- Địa chỉ: {contract?.clientName || currentUser?.companyName || 'Đơn vị đối tác khách hàng'}</div>
                  <div>- Lý do thu: <strong>{payment.desc || payment.description || `Thanh toán Đợt ${payment.installment || 1}`} — Hợp đồng #{contract?.id}</strong></div>
                  <div>- Số tiền: <strong style={{ color: '#b91c1c', fontSize: '16px' }}>{(Number(payment?.paidAmount || payment?.amount) || 0).toLocaleString('vi-VN')} VNĐ</strong></div>
                  <div>- Người xác nhận hạch toán: <strong>{payment.confirmedByName || 'Trần Thị Thu Thảo (Kế toán)'}</strong></div>
                  <div>- Kèm theo: Sao kê chuyển khoản ngân hàng và Hợp đồng kinh tế #{contract?.id}.</div>
                </div>

                {/* Chữ ký phiếu thu */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 40, textAlign: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>Giám Đốc</div>
                    <div style={{ fontStyle: 'italic', fontSize: '11px', color: 'var(--text-muted)' }}>(Ký, đóng dấu)</div>
                    <div style={{ height: 50 }}></div>
                    <div style={{ fontWeight: 600 }}>Lê Hoàng Nam</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>Kế Toán Trưởng</div>
                    <div style={{ fontStyle: 'italic', fontSize: '11px', color: 'var(--text-muted)' }}>(Ký, họ tên)</div>
                    <div style={{ height: 50 }}></div>
                    <div style={{ fontWeight: 600 }}>Trần Thị Thu Thảo</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>Người Nộp Tiền</div>
                    <div style={{ fontStyle: 'italic', fontSize: '11px', color: 'var(--text-muted)' }}>(Ký, họ tên)</div>
                    <div style={{ height: 50 }}></div>
                    <div style={{ fontWeight: 600 }}>{contract?.signedBy ? contract.signedBy.split('(')[0].trim() : (currentUser?.fullname || currentUser?.username || 'Nguyễn Hoàng')}</div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 5. MODAL ĐỀ NGHỊ THANH TOÁN TẠM ỨNG ĐỢT 2 (PAYMENT NOTICE)
// ══════════════════════════════════════════════════════════════════
export function PartnerPaymentNoticeModal({ payment, contract, onClose }) {
  if (!payment) return null;

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          width: '95vw',
          maxWidth: 820,
          height: '85vh',
          background: 'var(--surface-card)',
          borderRadius: 16,
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-panel)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>Giấy Đề Nghị Thanh Toán & Tạm Ứng Đợt {payment.installment}
          </h3>
          <button className="btn outline" style={{ padding: '6px 10px' }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 16px', background: 'var(--surface-panel)' }}>
          <div
            className="paper-document"
            style={{
              maxWidth: 720,
              margin: '0 auto',
              background: '#fff',
              color: '#111',
              padding: '40px 50px',
              borderRadius: 8,
              fontFamily: "'Times New Roman', Times, serif",
              fontSize: '13.5px',
              lineHeight: 1.7
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>Độc lập - Tự do - Hạnh phúc</div>
              <div style={{ width: 100, height: 1, background: '#111', margin: '6px auto 16px' }}></div>
              <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 4px', textTransform: 'none' }}>
                GIẤY ĐỀ NGHỊ THANH TOÁN TẠM ỨNG
              </h2>
              <div style={{ fontSize: '13px', fontStyle: 'italic', color: '#555' }}>
                Số: ĐNTT-{contract.id}-0{payment.installment} • Ngày: 19/09/2026
              </div>
            </div>

            <p>Kính gửi: <strong>BAN GIÁM ĐỐC & PHÒNG KẾ TOÁN — CÔNG TY CP GIẢI TRÍ SPACESPEAKERS</strong></p>
            <p>
              Căn cứ Hợp đồng dịch vụ tổ chức sự kiện số <strong>#{contract.id}/2026/HĐKT-LUMINA</strong> ký ngày {contract.createdAt};<br />
              Căn cứ tiến độ chuẩn bị vật tư, thiết bị âm thanh ánh sáng và lịch tổng duyệt kỹ thuật sân khấu (Rehearsal).
            </p>

            <p>Công ty Cổ phần Lumina EMS trân trọng đề nghị Quý công ty giải ngân thanh toán đợt tiếp theo như sau:</p>

            <div style={{ background: '#f8fafc', padding: '14px', borderRadius: 8, border: '1px solid #cbd5e1', margin: '14px 0' }}>
              <div>- Hạng mục: <strong>{payment.desc}</strong></div>
              <div>- Tỷ lệ tạm ứng: <strong>50% giá trị hợp đồng</strong></div>
              <div>- Số tiền đề nghị: <strong style={{ color: '#b91c1c', fontSize: '16px' }}>{payment.amount.toLocaleString('vi-VN')} VNĐ</strong></div>
              <div>- Bằng chữ: <em>Chín trăm hai mươi lăm triệu đồng chẵn.</em></div>
              <div>- Thời hạn thanh toán: <strong>Trước ngày {payment.dueDate}</strong></div>
            </div>

            <p><strong>Thông tin tài khoản nhận thanh toán:</strong></p>
            <ul>
              <li>Đơn vị thụ hưởng: <strong>HO NHUT HAO</strong></li>
              <li>Số tài khoản: <strong>0974174376</strong></li>
              <li>Tại ngân hàng: <strong>MBBank (Ngân hàng TMCP Quân Đội)</strong></li>
              <li>Nội dung chuyển khoản: <strong>LUMINA {contract.id} DOT{payment.installment}</strong></li>
            </ul>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 30 }}>
              <div style={{ textAlign: 'center', width: 220 }}>
                <div style={{ fontWeight: 600 }}>LUMINA EMS CORPORATION</div>
                <div style={{ fontStyle: 'italic', fontSize: '12px', color: 'var(--text-muted)' }}>Trưởng Ban Tài Chính - Kế Toán</div>
                <div style={{ height: 20 }}></div>
                <CorporateRedSeal companyName="CÔNG TY CP CÔNG NGHỆ LUMINA EMS" signer="Trần Thị Thu Thảo" date="19/09/2026" />
                <div style={{ fontWeight: 600, fontSize: '13px', marginTop: 6 }}>Trần Thị Thu Thảo</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Kế Toán Trưởng Lumina EMS</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 6. MODAL BÁO GIÁ DỰ TOÁN CÓ DẤU MỘC PHÁP NHÂN (OFFICIAL QUOTATION)
// ══════════════════════════════════════════════════════════════════
export function PartnerQuotationDocModal({ plan, currentUser, onClose }) {
  if (!plan) return null;

  const handlePrintQuote = () => {
    const printContent = document.getElementById('b2b-quotation-print-content');
    if (!printContent) return;
    const w = window.open('', '_blank', 'width=900,height=1000');
    w.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bản Báo Giá Dự Toán Chính Thức</title>
          <style>
            body { font-family: 'Times New Roman', serif; padding: 30px; color: #111; line-height: 1.6; background: #fff; }
            table { width: 100%; border-collapse: collapse; margin: 12px 0; }
            th, td { border: 1px solid #444; padding: 6px 8px; font-size: 13px; }
            th { background: #f3f4f6; }
            @media print { .no-print { display: none !important; } }
          </style>
        </head>
        <body>
          <div style="text-align: right; margin-bottom: 12px;" class="no-print">
            <button onclick="window.print()" style="padding: 8px 18px; background: #000; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">In Báo Giá</button>
          </div>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    w.document.close();
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          width: '95vw',
          maxWidth: 950,
          height: '90vh',
          background: 'var(--surface-card)',
          borderRadius: 16,
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-panel)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={22} color="var(--spotlight)" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                Bản Báo Giá Dự Toán Chi Tiết Có Dấu Mộc Pháp Nhân
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {plan?.name} • Tổng chi phí: <strong style={{ color: 'var(--limelight)' }}>{(Number(plan?.total) || 0).toLocaleString('vi-VN')} ₫</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="btn"
              style={{ background: '#D97706', color: '#000', fontWeight: 600, fontSize: '0.82rem', padding: '8px 16px' }}
              onClick={handlePrintQuote}
            >
              <Printer size={15} style={{ marginRight: 6 }} /> In Báo Giá (Print / PDF)
            </button>
            <button className="btn outline" style={{ padding: '8px 10px', color: 'var(--text-secondary)' }} onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 16px', background: 'var(--surface-panel)' }}>
          <div
            id="b2b-quotation-print-content"
            className="paper-document"
            style={{
              maxWidth: 820,
              margin: '0 auto',
              background: '#fff',
              color: '#111',
              padding: '40px 50px',
              borderRadius: 8,
              fontFamily: "'Times New Roman', Times, serif",
              fontSize: '13.5px',
              lineHeight: 1.6,
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: 12, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: '17px', fontWeight: 600, color: '#002D72' }}>CÔNG TY CỔ PHẦN CÔNG NGHỆ LUMINA EMS</div>
                <div style={{ fontSize: '12px', color: '#555' }}>Tầng 18, Landmark 81, 720A Điện Biên Phủ, P. 22, Q. Bình Thạnh, TP.HCM</div>
                <div style={{ fontSize: '12px', color: '#555' }}>Hotline: 1900 888 999 • MST: 0317898989</div>
              </div>
              <div style={{ textAlign: 'right', fontSize: '12px' }}>
                <div>Số: <strong>BG-2026/LUMINA-03</strong></div>
                <div>Ngày: <strong>19/09/2026</strong></div>
                <div>Hiệu lực báo giá: <strong>15 ngày</strong></div>
              </div>
            </div>

            <div style={{ textAlign: 'center', margin: '20px 0' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 600, margin: '0 0 4px', textTransform: 'none' }}>
                BẢNG BÁO GIÁ DỰ TOÁN CHI PHÍ SỰ KIỆN
              </h2>
              <div style={{ fontSize: '13px', fontStyle: 'italic', color: 'var(--text-muted)' }}>
                Kính gửi: <strong>{plan?.companyName || currentUser?.companyName || 'CÔNG TY CỔ PHẦN GIẢI TRÍ SPACESPEAKERS'}</strong>
              </div>
              {plan?.eventTitle && (
                <div style={{ fontSize: '13px', color: '#0369a1', fontWeight: 600, marginTop: 4 }}>
                  Dự án: {plan.eventTitle} {plan.location ? `• Địa điểm dự kiến: ${plan.location}` : ''}
                </div>
              )}
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16, fontSize: '12.5px' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center', width: 40 }}>STT</th>
                  <th style={{ border: '1px solid #444', padding: '8px' }}>Hạng Mục Triển Khai</th>
                  <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center', width: 50 }}>SL</th>
                  <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'right', width: 120 }}>Đơn Giá (VNĐ)</th>
                  <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'right', width: 130 }}>Thành Tiền (VNĐ)</th>
                </tr>
              </thead>
              <tbody>
                {(plan?.items || []).map((it, idx) => (
                  <tr key={idx}>
                    <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>{idx + 1}</td>
                    <td style={{ border: '1px solid #666', padding: '8px' }}>
                      <strong>{it.category}:</strong> {it.name}
                    </td>
                    <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>{it.qty || 1}</td>
                    <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'right' }}>{(Number(it.unitPrice) || 0).toLocaleString('vi-VN')}</td>
                    <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'right', fontWeight: 600 }}>{(Number(it.total) || 0).toLocaleString('vi-VN')}</td>
                  </tr>
                ))}
                <tr style={{ background: '#f8fafc', fontWeight: 600 }}>
                  <td colSpan={4} style={{ border: '1px solid #444', padding: '8px', textAlign: 'right' }}>TỔNG CHI PHÍ DỰ TOÁN TRỌN GÓI:</td>
                  <td style={{ border: '1px solid #444', padding: '8px', textAlign: 'right', color: '#b91c1c', fontSize: '15px' }}>
                    {(Number(plan?.total) || 0).toLocaleString('vi-VN')} ₫
                  </td>
                </tr>
              </tbody>
            </table>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 30 }}>
              <div>
                <div style={{ fontSize: '12px', color: '#555' }}>
                  * Báo giá đã bao gồm thuế GTGT và toàn bộ chi phí kỹ thuật hiện trường.<br />
                  * Miễn phí gói khảo sát địa điểm và hỗ trợ kịch bản tổng duyệt.
                </div>
              </div>
              <div style={{ textAlign: 'center', width: 220 }}>
                <div style={{ fontWeight: 600 }}>ĐẠI DIỆN LUMINA EMS</div>
                <div style={{ fontStyle: 'italic', fontSize: '11px', color: 'var(--text-muted)', marginBottom: 8 }}>Phòng Kinh Doanh & Dự Án B2B</div>
                <CorporateRedSeal companyName="CÔNG TY CP CÔNG NGHỆ LUMINA EMS" signer="Nguyễn Văn Thành" date="19/09/2026" />
                <div style={{ fontWeight: 600, fontSize: '13px', marginTop: 6 }}>Nguyễn Văn Thành</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Trưởng Nhóm Kinh Doanh B2B</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 7. MODAL BẢNG KÊ ĐỐI SOÁT & QUYẾT TOÁN TÀI CHÍNH (SETTLEMENT STATEMENT)
// ══════════════════════════════════════════════════════════════════
export function PartnerSettlementModal({ currentUser, activeEvent, ticketData, isSelfTicketSale, onClose }) {
  const evTitle = activeEvent?.title || ticketData?.eventTitle || 'SpaceSpeakers National Tour 2026';
  const gross = isSelfTicketSale ? 0 : (ticketData?.grossTicketRevenue ?? 0);
  const fee = isSelfTicketSale ? 0 : (ticketData?.luminaPlatformFee ?? 0);
  const net = isSelfTicketSale ? 0 : (ticketData?.netPartnerRevenue ?? 0);
  const ticketsCount = isSelfTicketSale ? 0 : (ticketData?.totalPaidTickets ?? 0);
  const todayStr = new Date().toLocaleDateString('vi-VN');

  const handlePrintSettlement = () => {
    const printContent = document.getElementById('b2b-settlement-print-content');
    if (!printContent) return;
    const w = window.open('', '_blank', 'width=900,height=1000');
    w.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bản Kê Đối Soát Quyết Toán Doanh Thu Vé - ${evTitle}</title>
          <style>
            body { font-family: 'Times New Roman', serif; padding: 30px; color: #111; line-height: 1.6; background: #fff; }
            table { width: 100%; border-collapse: collapse; margin: 12px 0; }
            th, td { border: 1px solid #444; padding: 6px 8px; font-size: 13px; }
            th { background: #f3f4f6; }
            @media print { .no-print { display: none !important; } }
          </style>
        </head>
        <body>
          <div style="text-align: right; margin-bottom: 12px;" class="no-print">
            <button onclick="window.print()" style="padding: 8px 18px; background: #000; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">In Bảng Kê Đối Soát</button>
          </div>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    w.document.close();
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          width: '95vw',
          maxWidth: 950,
          height: '90vh',
          background: 'var(--surface-card)',
          borderRadius: 16,
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-panel)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>Biên Bản Đối Soát Quyết Toán Doanh Thu Vé: {evTitle}
          </h3>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              className="btn"
              style={{ background: '#D97706', color: '#000', fontWeight: 600, fontSize: '0.82rem', padding: '8px 16px' }}
              onClick={handlePrintSettlement}
            >
              <Printer size={15} style={{ marginRight: 6 }} /> In Bản Kê (Print / PDF)
            </button>
            <button className="btn outline" style={{ padding: '6px 10px', color: 'var(--text-secondary)' }} onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 16px', background: 'var(--surface-panel)' }}>
          <div
            id="b2b-settlement-print-content"
            className="paper-document"
            style={{
              maxWidth: 820,
              margin: '0 auto',
              background: '#fff',
              color: '#111',
              padding: '40px 50px',
              borderRadius: 8,
              fontFamily: "'Times New Roman', Times, serif",
              fontSize: '13.5px',
              lineHeight: 1.6,
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)'
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>Độc lập - Tự do - Hạnh phúc</div>
              <div style={{ width: 100, height: 1, background: '#111', margin: '6px auto 16px' }}></div>
              <h2 style={{ fontSize: '19px', fontWeight: 600, margin: '0 0 4px', textTransform: 'none' }}>
                BIÊN BẢN ĐỐI SOÁT & QUYẾT TOÁN DOANH THU VÉ
              </h2>
              <div style={{ fontSize: '13px', fontStyle: 'italic', color: '#555' }}>
                Kỳ đối soát: Ngày {todayStr} • Sự kiện: <strong>{evTitle}</strong>
              </div>
            </div>

            <p>Hôm nay, ngày {todayStr}, hai bên tiến hành đối soát số liệu vé bán qua cổng thanh toán Lumina Ticket Gateway và hệ thống cơ sở dữ liệu:</p>

            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16, fontSize: '12.5px' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ border: '1px solid #444', padding: '8px' }}>Khoản Mục Tài Chính</th>
                  <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center', width: 90 }}>Số Lượng</th>
                  <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'right', width: 160 }}>Số Tiền (VNĐ)</th>
                  <th style={{ border: '1px solid #444', padding: '8px', textAlign: 'center', width: 140 }}>Tỷ Lệ / Ghi Chú</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ border: '1px solid #666', padding: '8px' }}><strong>1. Tổng Doanh Thu Bán Vé Gộp (Gross)</strong></td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center', fontWeight: 600 }}>{ticketsCount.toLocaleString('vi-VN')} vé</td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'right', fontWeight: 600, color: '#059669' }}>+{gross.toLocaleString('vi-VN')} ₫</td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>{gross > 0 ? '100%' : 'Chưa có doanh thu'}</td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid #666', padding: '8px' }}><strong>2. Phí Dịch Vụ Cổng Lumina Ticket (Khấu trừ)</strong></td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>-</td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'right', color: '#b91c1c' }}>-{fee.toLocaleString('vi-VN')} ₫</td>
                  <td style={{ border: '1px solid #666', padding: '8px', textAlign: 'center' }}>10% theo hợp đồng</td>
                </tr>
                <tr style={{ background: '#f8fafc', fontWeight: 600 }}>
                  <td style={{ border: '1px solid #444', padding: '8px' }}>3. DOANH THU THỰC NHẬN CHUYỂN VỀ TÀI KHOẢN:</td>
                  <td style={{ border: '1px solid #444', padding: '8px', textAlign: 'center' }}>-</td>
                  <td style={{ border: '1px solid #444', padding: '8px', textAlign: 'right', color: '#059669', fontSize: '15px' }}>
                    +{net.toLocaleString('vi-VN')} ₫
                  </td>
                  <td style={{ border: '1px solid #444', padding: '8px', textAlign: 'center', fontSize: '11px', color: '#555' }}>
                    {isSelfTicketSale ? 'Đối tác tự thu tiền vé riêng' : (ticketsCount > 0 ? 'Đã đối soát khớp DB' : 'Chưa mở bán vé')}
                  </td>
                </tr>
              </tbody>
            </table>

            {gross === 0 && (
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '12px 16px', borderRadius: 6, marginBottom: 16, fontSize: '12px', color: '#92400e' }}><strong>Xác nhận số liệu hiện tại:</strong> Sự kiện "{evTitle}" hiện tại chưa phát sinh giao dịch mua vé thực tế nào trên hệ thống Lumina EMS (Tổng thu vé: 0 ₫). Biên bản đối soát hiển thị số liệu 0 ₫ đúng theo hiện trạng thực tế.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 36, fontSize: '12.5px' }}>
              <div style={{ textAlign: 'center', width: 220 }}>
                <strong>ĐẠI DIỆN ĐỐI TÁC B2B</strong><br />
                <em>(Ký, ghi rõ họ tên & đóng dấu)</em><br /><br /><br /><br />
                <strong>{currentUser?.fullname || currentUser?.username || 'Đại diện Đối tác'}</strong>
              </div>
              <div style={{ textAlign: 'center', width: 220 }}>
                <strong>CÔNG TY CP CÔNG NGHỆ LUMINA EMS</strong><br />
                <em>(Kế toán trưởng ký duyệt)</em><br /><br /><br /><br />
                <strong>Nguyễn Kim Ngân</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
