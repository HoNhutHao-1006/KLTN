import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, CheckCircle2, Clock, AlertTriangle, FileText, Image as ImageIcon, 
  Sparkles, ArrowRight, UserCheck, MessageSquare, ShieldAlert, Check, X, Calendar,
  Download, Eye, Phone, Building, Layers, Zap, CheckSquare, ChevronDown, ChevronUp,
  MapPin, ShieldCheck, Camera, Search, Filter
} from 'lucide-react';
import { getPartnerMilestones, savePartnerMilestones, getPartnerEvents, getPartnerStorageKey } from './partnerDataService';

// Danh sách mốc tiến độ chuẩn hóa theo chu trình vận hành 6 giai đoạn
const DETAILED_CANONICAL_MILESTONES = (evTitle, evDate, evVenue, contract) => [
  // ══ GIAI ĐOẠN 1: KHỞI TẠO, BÁO GIÁ & CỌC HỢP ĐỒNG ══
  {
    id: 'm1_init',
    phase: 'GIAI ĐOẠN 1: KHỞI TẠO & HỢP ĐỒNG',
    title: '1. Tiếp Nhận RFP & Thiết Lập Kế Hoạch Sơ Bộ Kèm Báo Giá 3 Phương Án',
    date: '10/09/2026',
    status: 'DONE',
    statusLabel: 'Đã Hoàn Thành',
    luminaPIC: 'Đặng Hoàng Việt (Trưởng Ban Điều Phối - 0901.112.222)',
    desc: `Đã thẩm định hồ sơ yêu cầu, khảo sát thực địa tại ${evVenue} và phát hành bảng bóc tách 3 phương án báo giá (Cơ bản, Tiêu chuẩn, Cao cấp).`,
    checklist: [
      { text: 'Thẩm định hồ sơ RFP và chỉ số an toàn quy mô khán giả', done: true },
      { text: `Khảo sát mặt bằng địa điểm: ${evVenue}`, done: true },
      { text: 'Lập kế hoạch sơ bộ về concept, tiến độ và cấu hình kỹ thuật AV', done: true },
      { text: 'Bóc tách chi tiết 3 phương án báo giá theo danh mục chuẩn', done: true }
    ],
    deliverables: [
      { name: 'Ho_so_RFP_Tiep_nhan.pdf', type: 'PDF' },
      { name: 'Bang_Bao_gia_3_Phuong_an.pdf', type: 'PDF' }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },
  {
    id: 'm2_contract',
    phase: 'GIAI ĐOẠN 1: KHỞI TẠO & HỢP ĐỒNG',
    title: '2. Ký Kết Hợp Đồng Điện Tử E-Sign & Xác Nhận Tiền Đặt Cọc Đợt 1 (30%)',
    date: contract?.signedDate || '19/09/2026',
    status: 'DONE',
    statusLabel: 'Hoàn Thành — Đã Nhận Cọc 30%',
    luminaPIC: 'Trần Thị Thu Thảo (Kế Toán Trưởng - 0912.888.999)',
    desc: `Hợp đồng dịch vụ tổ chức #${contract?.id || 'HD-2026'} đã hoàn tất ký E-Sign có mộc đỏ. Kế toán Lumina đã kiểm tra sao kê ngân hàng và xác nhận nhận đủ tiền cọc Đợt 1.`,
    isDeposited: true,
    isSigned: true,
    checklist: [
      { text: 'Đối tác xác nhận chốt phương án dịch vụ', done: true },
      { text: 'Hai bên ký kết Hợp đồng điện tử E-Sign có chứng thư số', done: true },
      { text: 'Đối tác nộp Ủy nhiệm chi tiền đặt cọc giữ chỗ đợt 1 (30%)', done: true },
      { text: 'Kế toán đối soát sao kê, xuất phiếu thu và mở khóa triển khai', done: true }
    ],
    deliverables: [
      { name: `Hop_dong_dich_vu_${contract?.id || 'HD-2026'}.pdf`, type: 'PDF' },
      { name: 'Phieu_thu_dat_coc_dot_1_MocDo.pdf', type: 'PDF' }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },

  // ══ GIAI ĐOẠN 2: KẾ HOẠCH CHI TIẾT & THIẾT KẾ KỸ THUẬT ══
  {
    id: 'm3_wbs',
    phase: 'GIAI ĐOẠN 2: KẾ HOẠCH & THIẾT KẾ KỸ THUẬT',
    title: '3. Phân Rã Kế Hoạch Chi Tiết (WBS) & Ban Quản Lý Phê Duyệt',
    date: '25/09/2026',
    status: 'DONE',
    statusLabel: 'Quản Lý Đã Phê Duyệt',
    luminaPIC: 'Nguyễn Thanh Tùng (Quản Lý Dự Án Cấp Cao)',
    desc: 'Bản kế hoạch chi tiết bao gồm tiến độ Gantt Chart, dự toán chi phí NCC, sơ đồ khán đài và 12 kịch bản an toàn rủi ro đã được Quản lý duyệt thông qua.',
    checklist: [
      { text: 'Lập bảng phân rã công việc WBS chi tiết từng đầu mối', done: true },
      { text: 'Dự toán ngân sách kỹ thuật với bảng giá vốn nhà cung cấp', done: true },
      { text: 'Thiết lập ma trận rủi ro dự phòng phương án B', done: true },
      { text: 'Trình Quản lý Lumina thẩm định và ký duyệt kế hoạch', done: true }
    ],
    deliverables: [
      { name: 'Ban_Ke_Hoach_WBS_Chi_Tiet_Approved.pdf', type: 'PDF' }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },
  {
    id: 'm4_design3d',
    phase: 'GIAI ĐOẠN 2: KẾ HOẠCH & THIẾT KẾ KỸ THUẬT',
    title: `4. Duyệt Bản Vẽ Phối Cảnh 3D Sân Khấu & Bố Trí Màn LED Cong: ${evTitle}`,
    date: '02/10/2026',
    status: 'PENDING_REVIEW',
    statusLabel: 'Cần Đối Tác Phê Duyệt',
    luminaPIC: 'Hoàng Thị Mai (Đạo Diễn Kỹ Thuật Sân Khấu - 0988.333.444)',
    desc: `Phối cảnh 3D sân khấu biểu diễn chính (kích thước 18x12m), màn hình LED cong Ultra HD 64m² và bố trí phân khu khán giả VIP/Fanzone.`,
    checklist: [
      { text: 'Dựng mô hình phối cảnh 3D sân khấu chính và góc nhìn khán đài', done: true },
      { text: 'Mô phỏng hiệu ứng visual LED cong và chuyển động ánh sáng', done: true },
      { text: 'Phân luồng khoảng cách an toàn giữa khán giả và bục DJ/Nghệ sĩ', done: true },
      { text: 'Chờ đối tác thẩm định bản vẽ và bấm duyệt thông qua', done: false }
    ],
    requiresPartnerApproval: true,
    attachment: {
      type: 'IMAGE',
      name: `Stage_Design_3D_${evTitle.replace(/[^a-zA-Z0-9]/g, '_')}_Final.jpg`,
      url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1000&auto=format&fit=crop&q=80'
    },
    deliverables: [
      { name: 'Ban_ve_ky_thuat_mat_dung_3D.dwg', type: 'FILE' },
      { name: 'So_do_phan_khu_ghe_VIP_Fanzone.pdf', type: 'PDF' }
    ],
    aiRiskNote: null
  },
  {
    id: 'm5_layout',
    phase: 'GIAI ĐOẠN 2: KẾ HOẠCH & THIẾT KẾ KỸ THUẬT',
    title: '5. Chốt Mặt Bằng Không Gian (Venue Layout) & Luồng Di Chuyển Khán Giả',
    date: '08/10/2026',
    status: 'IN_PROGRESS',
    statusLabel: 'Đang Triển Khai',
    luminaPIC: 'Lê Quốc Hưng (Chuyên Viên Quy Hoạch Mặt Bằng)',
    desc: `Xác lập vị trí cổng check-in an ninh, khu vực y tế cấp cứu, quầy F&B, lối thoát hiểm khẩn cấp và đường xe ưu tiên tại ${evVenue}.`,
    checklist: [
      { text: 'Quy hoạch sơ đồ 6 làn check-in vé QR Code và nhận diện khuôn mặt', done: true },
      { text: 'Định vị 4 cửa thoát hiểm khẩn cấp và đường xe cứu thương', done: true },
      { text: 'Bố trí khu kỹ thuật FOH điều khiển âm thanh ánh sáng giữa sân', done: true },
      { text: 'Lập phương án phân làn hạn chế ùn tắc giao thông cổng vào', done: false }
    ],
    deliverables: [
      { name: 'So_do_mat_bang_tong_the_Master_Layout.pdf', type: 'PDF' }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },

  // ══ GIAI ĐOẠN 3: PHÁP LÝ GIẤY PHÉP & MUA SẮM NCC ══
  {
    id: 'm6_permits',
    phase: 'GIAI ĐOẠN 3: GIẤY PHÉP & ĐẶT HÀNG NCC',
    title: '6. Hoàn Tất Hồ Sơ Giấy Phép Biểu Diễn Sở VHTT & Thẩm Duyệt PCCC',
    date: '15/10/2026',
    status: 'IN_PROGRESS',
    statusLabel: 'Đang Xét Duyệt Pháp Lý',
    luminaPIC: 'Nguyễn Thị Minh Hạnh (Pháp Chế & Quan Hệ Ngoại Giao)',
    desc: 'Nộp hồ sơ xin cấp phép biểu diễn nghệ thuật tại Sở Văn hóa và Thể thao TP.HCM, đăng ký danh sách bài hát và thẩm định phương án PCCC Công an quận.',
    checklist: [
      { text: 'Đăng ký danh mục tác phẩm và hợp đồng quyền tác giả VCPMC', done: true },
      { text: 'Nộp hồ sơ xin cấp phép tổ chức biểu diễn nghệ thuật Sở VHTT', done: true },
      { text: 'Trình phương án đảm bảo an ninh trật tự & an toàn phòng cháy PCCC', done: true },
      { text: 'Nhận văn bản chấp thuận chính thức từ cơ quan quản lý', done: false }
    ],
    deliverables: [
      { name: 'Giay_phep_bieu_dien_So_VHTT_HCM.pdf', type: 'PDF' },
      { name: 'Bien_ban_kiem_tra_PCCC_CongAn.pdf', type: 'PDF' }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },
  {
    id: 'm7_procure',
    phase: 'GIAI ĐOẠN 3: GIẤY PHÉP & ĐẶT HÀNG NCC',
    title: '7. Khóa Đơn Đặt Thuê Nhà Cung Cấp (Địa Điểm, Âm Thanh Line Array & Màn LED)',
    date: '20/10/2026',
    status: 'IN_PROGRESS',
    statusLabel: 'Đang Khóa Hợp Đồng NCC',
    luminaPIC: 'Vũ Đình Cường (Trưởng Ban Mua Sắm & Đấu Thầu NCC)',
    desc: 'Ký kết đơn đặt thuê chính thức với các đối tác cung ứng hàng đầu: Nhà thi đấu Phú Thọ, hệ thống Line Array D&B, Màn hình LED P2.5 Novastar.',
    checklist: [
      { text: `Ký thỏa thuận giữ địa điểm với Ban Quản Lý ${evVenue}`, done: true },
      { text: 'Khóa lịch đội xe chuyên chở và kỹ sư âm thanh ánh sáng FOH', done: true },
      { text: 'Đồng bộ hệ thống bán vé điện tử và kiểm soát cổng QR Code', done: true },
      { text: 'Ký cam kết dịch vụ SLA và chất lượng thiết bị với các NCC', done: false }
    ],
    deliverables: [
      { name: 'Bien_ban_thoa_thuan_NCC_AV.pdf', type: 'PDF' }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },

  // ══ GIAI ĐOẠN 4: THI CÔNG & LẮP DỰNG HIỆN TRƯỜNG (D-3 ĐẾN D-1) ══
  {
    id: 'm8_setup_truss',
    phase: 'GIAI ĐOẠN 4: THI CÔNG HIỆN TRƯỜNG (D-3 ĐẾN D-1)',
    title: '8. Nhận Mặt Bằng & Thi Công Lắp Ráp Khung Giàn Truss Nhôm Đúc',
    date: '24/09/2026',
    status: 'DELAYED',
    statusLabel: 'Có Cảnh Báo Điều Phối',
    luminaPIC: 'Phạm Văn Đức (Chỉ Huy Trưởng Hiện Trường - 0918.555.666)',
    desc: 'Tiếp nhận mặt bằng, tiến hành cẩu lắp khung truss nhôm hợp kim T6082 chịu lực 15 tấn và dựng sàn sân khấu cao 1.5m kháng nước.',
    checklist: [
      { text: 'Bàn giao mốc tim trục và mặt bằng với đơn vị quản lý địa điểm', done: true },
      { text: 'Lắp dựng 4 cột trụ giàn không gian nhôm đúc T6082', done: false },
      { text: 'Thi công sàn ván ép phủ film chống trượt sân khấu biểu diễn', done: false },
      { text: 'Kiểm định tải trọng tĩnh và an toàn kết cấu khung treo loa', done: false }
    ],
    fieldPhotos: [
      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=60',
      'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&auto=format&fit=crop&q=60'
    ],
    requiresPartnerApproval: false,
    aiRiskNote: '⚠️ Cảnh báo AI: Nhà cung cấp xe cẩu 10 tấn báo dời thời gian tiếp cận cổng số 2 thêm 2 giờ do giao thông giờ cao điểm. Đội ngũ Lumina đã chủ động điều phối thợ lắp ráp khung phụ trước để đảm bảo đúng tiến độ tổng.'
  },
  {
    id: 'm9_av_rigging',
    phase: 'GIAI ĐOẠN 4: THI CÔNG HIỆN TRƯỜNG (D-3 ĐẾN D-1)',
    title: '9. Treo Loa Line Array, Lắp Đặt Màn LED Cong & Hòa Đồng Bộ Nguồn Điện 3 Pha',
    date: '26/09/2026',
    status: 'PENDING',
    statusLabel: 'Chờ Triển Khai',
    luminaPIC: 'Hoàng Anh Tuấn (Kỹ Sư Trưởng Hệ Thống Điện & AV)',
    desc: 'Treo 2 cụm loa Line Array D&B (24 tops + 12 subs), ghép 64m² module màn LED cong Ultra HD và hòa mạng 2 máy phát điện dự phòng 500kVA.',
    checklist: [
      { text: 'Kéo cáp nguồn 3 pha bọc cao su chịu tải 1500kVA', done: false },
      { text: 'Treo và cân chỉnh góc bắn âm thanh Line Array phủ đều khán phòng', done: false },
      { text: 'Cân màu và kiểm tra độ phẳng cabinet màn hình LED cong', done: false },
      { text: 'Chạy thử tải máy phát điện dự phòng liên tục 2 giờ', done: false }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },
  {
    id: 'm10_barricade',
    phase: 'GIAI ĐOẠN 4: THI CÔNG HIỆN TRƯỜNG (D-3 ĐẾN D-1)',
    title: '10. Dựng Hàng Rào An Ninh Mojo Barricade & Lắp Đặt 6 Cổng Soát Vé QR',
    date: '27/09/2026',
    status: 'PENDING',
    statusLabel: 'Chờ Triển Khai',
    luminaPIC: 'Trần Văn Mạnh (Chỉ Huy An Ninh & Kiểm Soát Vào Ra)',
    desc: 'Lắp đặt 150m hàng rào Mojo Barricade tiêu chuẩn quốc tế chống chèn ép khu vực Fanzone, dựng 6 cửa xoay soát vé mã QR tự động.',
    checklist: [
      { text: 'Lắp hàng rào Mojo Barricade chịu áp lực đám đông trước sân khấu', done: false },
      { text: 'Thiết lập lối đi riêng VIP và đường tiếp cận nghệ sĩ an toàn', done: false },
      { text: 'Cài đặt và test đường truyền mạng nội bộ 6 máy quét vé QR', done: false },
      { text: 'Tập huấn quy trình an ninh và phân luồng cho 30 vệ sĩ cơ động', done: false }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },

  // ══ GIAI ĐOẠN 5: TỔNG DUYỆT & VẬN HÀNH NGÀY DIỄN (D-DAY) ══
  {
    id: 'm11_rehearsal',
    phase: 'GIAI ĐOẠN 5: TỔNG DUYỆT & NGÀY DIỄN (D-DAY)',
    title: '11. Tổng Duyệt Kỹ Thuật (Soundcheck) & Khớp Kịch Bản Live Rundown Cùng Nghệ Sĩ',
    date: evDate || '28/09/2026',
    status: 'PENDING',
    statusLabel: 'Đúng Kế Hoạch',
    luminaPIC: 'Phạm Văn Đức (Tổng Đạo Diễn Vận Hành Sân Khấu)',
    desc: 'Khớp toàn bộ kịch bản âm nhạc, hiệu ứng laser, pháo sáng lạnh và timeline biểu diễn từng phút cùng ban nhạc và các ca sĩ khách mời.',
    checklist: [
      { text: 'Soundcheck hệ thống micro không dây và tai nghe in-ear nghệ sĩ', done: false },
      { text: 'Khớp kịch bản chuyển bài, visual màn LED và cue ánh sáng', done: false },
      { text: 'Diễn tập phương án ứng phó y tế và xử lý sự cố mất điện', done: false },
      { text: 'Ký biên bản nghiệm thu kỹ thuật nội bộ trước giờ mở cửa', done: false }
    ],
    deliverables: [
      { name: 'Kich_ban_tong_duyet_Master_Rundown_vFinal.pdf', type: 'PDF' }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },
  {
    id: 'm12_dday_show',
    phase: 'GIAI ĐOẠN 5: TỔNG DUYỆT & NGÀY DIỄN (D-DAY)',
    title: `12. Khởi Chạy Show Diễn: Mở Cửa Check-in Vé & Vận Hành Khán Phòng Trực Tiếp`,
    date: evDate || '28/09/2026',
    status: 'PENDING',
    statusLabel: 'Đúng Kế Hoạch',
    luminaPIC: 'Bộ Chỉ Huy Điều Hành Tác Chiến Sự Kiện Lumina EMS Toàn Diện',
    desc: 'Mở cổng đón khách từ 16:30. Khởi chạy 6 luồng soát vé mã QR & Face Check-in. Điều phối an ninh, y tế và vận hành chương trình suốt thời gian biểu diễn.',
    checklist: [
      { text: 'Mở cửa đón khán giả và kiểm tra an ninh túi xách', done: false },
      { text: 'Quét vé tự động tốc độ 0.5 giây/vé và hỗ trợ giải quyết sự cố vé lỗi', done: false },
      { text: 'Vận hành âm thanh ánh sáng và ghi hình biểu diễn chất lượng 4K', done: false },
      { text: 'Hướng dẫn khán giả di chuyển an toàn khi kết thúc chương trình', done: false }
    ],
    requiresPartnerApproval: false,
    aiRiskNote: null
  },

  // ══ GIAI ĐOẠN 6: NGHIỆM THU HIỆN TRƯỜNG & TẤT TOÁN TÀI CHÍNH ══
  {
    id: 'm13_acceptance',
    phase: 'GIAI ĐOẠN 6: NGHIỆM THU & TẤT TOÁN',
    title: '13. Khảo Sát Hiện Trường Hậu Sự Kiện & Đối Tác Ký Biên Bản Nghiệm Thu (Bước 10)',
    date: '29/09/2026',
    status: 'PENDING',
    statusLabel: 'Chờ Sau Sự Kiện',
    luminaPIC: 'Đặng Hoàng Việt & Đại Diện Đối Tác B2B',
    desc: 'Hai bên cùng kiểm tra hiện trường, hoàn trả mặt bằng địa điểm sạch sẽ nguyên trạng và tiến hành ký kết Biên bản nghiệm thu dịch vụ hoàn chỉnh.',
    checklist: [
      { text: 'Tháo dỡ thu hồi thiết bị AV, màn LED và hoàn trả mặt bằng địa điểm', done: false },
      { text: 'Đối soát các hạng mục dịch vụ phát sinh thực tế (nếu có)', done: false },
      { text: 'Đại diện đối tác ký biên bản nghiệm thu chất lượng dịch vụ', done: false }
    ],
    requiresPartnerApproval: false,
    deliverables: [
      { name: 'Bien_ban_nghiem_thu_ban_giao_dich_vu_Mau.pdf', type: 'PDF' }
    ],
    aiRiskNote: null
  },
  {
    id: 'm14_settlement',
    phase: 'GIAI ĐOẠN 6: NGHIỆM THU & TẤT TOÁN',
    title: '14. Thanh Toán Đợt Cuối, Đối Soát NCC & Xuất Hóa Đơn VAT Điện Tử (Bước 11 - 16)',
    date: '02/10/2026',
    status: 'PENDING',
    statusLabel: 'Chờ Tất Toán',
    luminaPIC: 'Trần Thị Thu Thảo (Kế Toán Trưởng Lumina EMS)',
    desc: 'Đối tác thanh toán giá trị còn lại của hợp đồng. Kế toán đối soát chứng từ NCC, xuất hóa đơn GTGT điện tử e-Invoice và đóng hồ sơ sự kiện vĩnh viễn.',
    checklist: [
      { text: 'Đối tác hoàn tất thanh toán số tiền còn lại của hợp đồng', done: false },
      { text: 'Kế toán phát hành hóa đơn VAT điện tử gửi về email đối tác', done: false },
      { text: 'Đối soát 3 chiều hóa đơn các NCC và thanh toán chi phí', done: false },
      { text: 'Lập báo cáo tài chính P&L, trình Quản lý duyệt và khóa sổ', done: false }
    ],
    requiresPartnerApproval: false,
    deliverables: [
      { name: 'Hoa_don_GTGT_eInvoice_Lumina.pdf', type: 'PDF' },
      { name: 'Bao_cao_quyet_toan_tai_chinh_PL.pdf', type: 'PDF' }
    ],
    aiRiskNote: null
  }
];

export default function PartnerMilestonesTracker({ currentUser, onNavigate }) {
  const [selectedMilestone, setSelectedMilestone] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'DONE' | 'IN_PROGRESS' | 'PENDING_REVIEW'
  const [expandedMilestoneIds, setExpandedMilestoneIds] = useState(new Set(['m2_contract', 'm4_design3d', 'm8_setup_truss']));

  const userEvents = getPartnerEvents(currentUser);
  const [selectedEventId, setSelectedEventId] = useState(() => userEvents[0]?.id || 'ev-1');
  const activeEvent = userEvents.find(e => e.id === selectedEventId) || userEvents[0] || {
    id: 'ev-1',
    title: 'SpaceSpeakers National Tour 2026',
    venue: 'Khu Đô Thị Sala - Công Viên Sala Park (Đại Lộ Mai Chí Thọ)',
    date: '28/09/2026'
  };

  const userKey = getPartnerStorageKey(currentUser);

  // Đọc hợp đồng liên kết
  const contract = useMemo(() => {
    let contractList = [];
    try {
      const rawC = localStorage.getItem(`partner_contracts_${userKey}`) || localStorage.getItem('partner_contracts_default');
      if (rawC) contractList = JSON.parse(rawC);
    } catch (_) {}
    return contractList.find(c => c.eventId === selectedEventId || (activeEvent?.title && c.title?.includes(activeEvent.title))) || contractList[0] || null;
  }, [userKey, selectedEventId, activeEvent]);

  // Khởi tạo danh sách mốc chi tiết & đồng bộ trạng thái hợp đồng thật
  const [milestones, setMilestones] = useState(() => {
    const evTitle = activeEvent.title || 'Sự kiện âm nhạc';
    const evDate = activeEvent.date || activeEvent.expectedDate || '28/09/2026';
    const evVenue = activeEvent.venue || activeEvent.location || 'Sân Vận Động Quân Khu 7 (Tân Bình)';

    const list = DETAILED_CANONICAL_MILESTONES(evTitle, evDate, evVenue, contract);
    
    // Kiểm tra xem local storage đã lưu trạng thái duyệt mốc nào chưa
    try {
      const saved = localStorage.getItem(`partner_detailed_milestones_${userKey}_${selectedEventId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge trạng thái đã duyệt
          return list.map(m => {
            const found = parsed.find(p => p.id === m.id);
            return found ? { ...m, ...found } : m;
          });
        }
      }
    } catch (_) {}

    return list;
  });

  useEffect(() => {
    const evTitle = activeEvent.title || 'Sự kiện âm nhạc';
    const evDate = activeEvent.date || activeEvent.expectedDate || '28/09/2026';
    const evVenue = activeEvent.venue || activeEvent.location || 'Sân Vận Động Quân Khu 7 (Tân Bình)';

    const baseList = DETAILED_CANONICAL_MILESTONES(evTitle, evDate, evVenue, contract);
    try {
      const saved = localStorage.getItem(`partner_detailed_milestones_${userKey}_${selectedEventId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMilestones(baseList.map(m => {
            const found = parsed.find(p => p.id === m.id);
            return found ? { ...m, ...found } : m;
          }));
          return;
        }
      }
    } catch (_) {}
    setMilestones(baseList);
  }, [userKey, selectedEventId, activeEvent, contract]);

  // Toggle mở rộng / thu gọn chi tiết mốc
  const toggleExpand = (id) => {
    setExpandedMilestoneIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Duyệt thông qua mốc thiết kế
  const handleApproveMilestone = (id) => {
    const updated = milestones.map(m => {
      if (m.id === id) {
        return {
          ...m,
          status: 'DONE',
          statusLabel: 'Đã Duyệt Thông Qua',
          requiresPartnerApproval: false,
          approvedAt: `${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ngày ${new Date().toLocaleDateString('vi-VN')}`
        };
      }
      return m;
    });

    setMilestones(updated);
    localStorage.setItem(`partner_detailed_milestones_${userKey}_${selectedEventId}`, JSON.stringify(updated));
    setSelectedMilestone(null);
  };

  // Gửi yêu cầu chỉnh sửa mốc thiết kế
  const handleRequestRevision = (id) => {
    if (!reviewNote.trim()) {
      alert('Vui lòng nhập ghi chú yêu cầu chỉnh sửa cho đội ngũ kỹ thuật.');
      return;
    }
    const updated = milestones.map(m => {
      if (m.id === id) {
        return {
          ...m,
          status: 'REVISION_REQUESTED',
          statusLabel: 'Đã Yêu Cầu Chỉnh Sửa',
          requiresPartnerApproval: false,
          partnerFeedback: reviewNote.trim(),
          feedbackAt: `${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ngày ${new Date().toLocaleDateString('vi-VN')}`
        };
      }
      return m;
    });
    setMilestones(updated);
    localStorage.setItem(`partner_detailed_milestones_${userKey}_${selectedEventId}`, JSON.stringify(updated));
    setSelectedMilestone(null);
    setReviewNote('');
  };

  // Thống kê tiến độ tổng quan
  const stats = useMemo(() => {
    const total = milestones.length;
    const done = milestones.filter(m => m.status === 'DONE').length;
    const inProgress = milestones.filter(m => m.status === 'IN_PROGRESS' || m.status === 'DELAYED').length;
    const pendingReview = milestones.filter(m => m.requiresPartnerApproval || m.status === 'PENDING_REVIEW').length;
    const percent = Math.round((done / Math.max(1, total)) * 100);

    // Tính D-Day
    const targetDateStr = activeEvent.date || activeEvent.expectedDate || '2027-01-26';
    let daysRemaining = 45;
    try {
      const parts = targetDateStr.split(/[\/\-]/);
      let targetDate;
      if (parts.length === 3) {
        targetDate = parts[0].length === 4 
          ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
          : new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        const diffMs = targetDate.getTime() - Date.now();
        daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      }
    } catch (_) {}

    return { total, done, inProgress, pendingReview, percent, daysRemaining };
  }, [milestones, activeEvent]);

  // Lọc danh sách mốc
  const filteredMilestones = useMemo(() => {
    if (statusFilter === 'ALL') return milestones;
    if (statusFilter === 'DONE') return milestones.filter(m => m.status === 'DONE');
    if (statusFilter === 'IN_PROGRESS') return milestones.filter(m => m.status === 'IN_PROGRESS' || m.status === 'DELAYED');
    if (statusFilter === 'PENDING_REVIEW') return milestones.filter(m => m.requiresPartnerApproval || m.status === 'PENDING_REVIEW');
    return milestones;
  }, [milestones, statusFilter]);

  // Gom nhóm theo Giai đoạn
  const groupedMilestones = useMemo(() => {
    const groups = {};
    filteredMilestones.forEach(m => {
      const p = m.phase || 'CÁC MỐC KHÁC';
      if (!groups[p]) groups[p] = [];
      groups[p].push(m);
    });
    return groups;
  }, [filteredMilestones]);

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ══ HEADER BẢNG ĐIỀU KHIỂN TIẾN ĐỘ ══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--daylight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
            <Activity size={16} /> Bảng Theo Dõi &amp; Giám Sát Tiến Độ Vận Hành Trực Tuyến (Live Milestones Tracker)
          </div>
          <h2 className="page-title" style={{ margin: 0, fontSize: '1.45rem', fontWeight: 900, color: 'var(--text-headline)' }}>
            Tiến Độ Tổ Chức: {activeEvent.title}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Theo dõi minh bạch toàn bộ 6 giai đoạn vận hành từ khảo sát, hợp đồng cọc, thẩm định kỹ thuật 3D, thi công hiện trường đến tổng duyệt D-Day.
          </p>
        </div>

        {/* Nút hỗ trợ trực tiếp */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Hotline điều phối Lumina:</div>
            <strong style={{ fontSize: '0.95rem', color: 'var(--spotlight)' }}>0901.112.222 (Zalo 24/7)</strong>
          </div>
          <button 
            type="button" 
            className="btn outline"
            style={{ fontSize: '0.82rem', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={() => onNavigate && onNavigate('change-incident')}
          >
            <ShieldAlert size={14} color="#F59E0B" /> Báo Sự Cố / Yêu Cầu Thay Đổi
          </button>
        </div>
      </div>

      {/* ══ THẺ TIẾN ĐỘ TỔNG QUAN (EXECUTIVE PROGRESS CARD) ══ */}
      <div 
        className="panel" 
        style={{ 
          padding: 22, 
          borderRadius: 16, 
          background: 'var(--raised)', 
          border: '1.5px solid var(--border-default)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.06)'
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 18 }}>
          {/* Card 1: % Hoàn Thành */}
          <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800 }}>Tiến Độ Tổng Thể</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
              <span style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--daylight)' }}>{stats.percent}%</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>({stats.done}/{stats.total} mốc)</span>
            </div>
            {/* Visual Progress Bar */}
            <div style={{ width: '100%', height: 7, background: 'var(--overlay)', borderRadius: 999, overflow: 'hidden', marginTop: 8 }}>
              <div 
                style={{ 
                  width: `${stats.percent}%`, 
                  height: '100%', 
                  background: 'linear-gradient(90deg, #0284C7, #10B981)',
                  borderRadius: 999,
                  transition: 'width 0.4s ease'
                }} 
              />
            </div>
          </div>

          {/* Card 2: Đếm ngược D-Day */}
          <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800 }}>Đếm Ngược D-Day Show</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
              <span style={{ fontSize: '1.8rem', fontWeight: 900, color: stats.daysRemaining <= 15 ? '#EF4444' : 'var(--spotlight)' }}>
                D-{stats.daysRemaining}
              </span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>ngày còn lại</span>
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Calendar size={13} /> Ngày diễn: <strong style={{ color: 'var(--text-headline)' }}>{activeEvent.date || activeEvent.expectedDate || '28/09/2026'}</strong>
            </div>
          </div>

          {/* Card 3: Địa điểm đã chốt */}
          <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800 }}>Mặt Bằng &amp; Địa Điểm</div>
            <div style={{ fontSize: '0.98rem', fontWeight: 900, color: 'var(--text-headline)', marginTop: 6, lineHeight: 1.4 }}>
              {activeEvent.venue || activeEvent.location || 'Sân Vận Động Quân Khu 7 (Tân Bình)'}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#10B981', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
              <CheckCircle2 size={13} /> Hợp đồng địa điểm: Đã giữ chỗ &amp; cọc 30%
            </div>
          </div>

          {/* Card 4: Trạng thái chờ bạn duyệt */}
          <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 12, border: stats.pendingReview > 0 ? '1.5px solid #F59E0B' : '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800 }}>Cần Bạn Phê Duyệt</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
              <span style={{ fontSize: '1.8rem', fontWeight: 900, color: stats.pendingReview > 0 ? '#F59E0B' : '#10B981' }}>
                {stats.pendingReview}
              </span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>hồ sơ thiết kế</span>
            </div>
            <div style={{ fontSize: '0.76rem', color: stats.pendingReview > 0 ? '#F59E0B' : 'var(--text-muted)', marginTop: 6 }}>
              {stats.pendingReview > 0 ? '👉 Xem bản vẽ 3D sân khấu bên dưới' : '✓ Mọi mốc thiết kế đã được duyệt'}
            </div>
          </div>
        </div>

        {/* Thanh chọn sự kiện & Bộ lọc trạng thái */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
          {/* Chọn sự kiện */}
          {userEvents.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 700 }}>Sự kiện:</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {userEvents.map(ev => (
                  <button
                    key={ev.id}
                    type="button"
                    className={`btn ${ev.id === activeEvent.id ? '' : 'outline'}`}
                    style={{
                      padding: '5px 12px',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      background: ev.id === activeEvent.id ? 'var(--daylight)' : 'transparent',
                      color: ev.id === activeEvent.id ? '#FFFFFF' : 'var(--text-secondary)',
                      borderColor: ev.id === activeEvent.id ? 'transparent' : 'var(--border-subtle)'
                    }}
                    onClick={() => setSelectedEventId(ev.id)}
                  >
                    {ev.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bộ lọc trạng thái mốc */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Filter size={13} /> Lọc:
            </span>
            {[
              { key: 'ALL', label: `Tất cả (${stats.total})` },
              { key: 'IN_PROGRESS', label: `Đang làm (${stats.inProgress})` },
              { key: 'PENDING_REVIEW', label: `Chờ duyệt (${stats.pendingReview})` },
              { key: 'DONE', label: `Đã xong (${stats.done})` }
            ].map(f => (
              <button
                key={f.key}
                type="button"
                className={`badge ${statusFilter === f.key ? 'blue' : 'outline'}`}
                style={{
                  cursor: 'pointer',
                  padding: '5px 10px',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  background: statusFilter === f.key ? 'var(--daylight)' : 'transparent',
                  color: statusFilter === f.key ? '#FFFFFF' : 'var(--text-secondary)',
                  borderColor: statusFilter === f.key ? 'transparent' : 'var(--border-subtle)'
                }}
                onClick={() => setStatusFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ══ DANH SÁCH 6 GIAI ĐOẠN VẬN HÀNH CHI TIẾT ══ */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {Object.entries(groupedMilestones).map(([phaseTitle, phaseMilestones], phaseIdx) => {
          const phaseDoneCount = phaseMilestones.filter(m => m.status === 'DONE').length;
          const isPhaseComplete = phaseDoneCount === phaseMilestones.length;

          return (
            <div 
              key={phaseTitle}
              className="panel"
              style={{
                padding: '20px 24px',
                borderRadius: 14,
                background: 'var(--ground)',
                border: isPhaseComplete ? '1.5px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--border-subtle)'
              }}
            >
              {/* Header Giai Đoạn */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: isPhaseComplete ? 'rgba(16,185,129,0.15)' : 'var(--daylight-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isPhaseComplete ? '#10B981' : 'var(--daylight)', fontWeight: 900, fontSize: '0.85rem' }}>
                    {phaseIdx + 1}
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                    {phaseTitle}
                  </h3>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={`badge ${isPhaseComplete ? 'success' : 'outline'}`} style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                    {phaseDoneCount}/{phaseMilestones.length} Mốc Hoàn Tất
                  </span>
                </div>
              </div>

              {/* Danh sách mốc bên trong giai đoạn */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {phaseMilestones.map((m) => {
                  const isDone = m.status === 'DONE';
                  const isPendingReview = m.requiresPartnerApproval || m.status === 'PENDING_REVIEW';
                  const isDelayed = m.status === 'DELAYED';
                  const isInProgress = m.status === 'IN_PROGRESS';
                  const isExpanded = expandedMilestoneIds.has(m.id);

                  return (
                    <div 
                      key={m.id}
                      style={{
                        padding: '16px 18px',
                        borderRadius: 12,
                        background: isPendingReview ? 'var(--daylight-soft)' : 'var(--raised)',
                        border: isPendingReview 
                          ? '2px solid var(--daylight)' 
                          : isDelayed 
                          ? '1.5px solid var(--redlight)' 
                          : isDone 
                          ? '1px solid rgba(16, 185, 129, 0.3)' 
                          : '1px solid var(--border-subtle)',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {/* Dòng tóm tắt mốc (Click để thu gọn/mở rộng) */}
                      <div 
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, cursor: 'pointer' }}
                        onClick={() => toggleExpand(m.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1, minWidth: 260 }}>
                          <div style={{ marginTop: 2 }}>
                            {isDone ? (
                              <CheckCircle2 size={20} color="#10B981" />
                            ) : isPendingReview ? (
                              <Sparkles size={20} color="var(--spotlight)" />
                            ) : isDelayed ? (
                              <AlertTriangle size={20} color="#EF4444" />
                            ) : (
                              <Clock size={20} color="var(--text-muted)" />
                            )}
                          </div>
                          <div>
                            <h4 style={{ margin: '0 0 4px', fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                              {m.title}
                            </h4>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span>📅 Ngày: <strong>{m.date}</strong></span>
                              <span>•</span>
                              <span>👤 Phụ trách: <strong>{m.luminaPIC}</strong></span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span 
                            className={`badge ${isDone ? 'success' : isPendingReview ? 'blue' : isDelayed ? 'error' : isInProgress ? 'warning' : 'outline'}`}
                            style={{ fontSize: '0.74rem', fontWeight: 800 }}
                          >
                            {m.statusLabel}
                          </span>
                          <button 
                            type="button" 
                            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 2 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(m.id);
                            }}
                          >
                            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </button>
                        </div>
                      </div>

                      {/* Khối diễn giải ngắn */}
                      <p style={{ margin: '10px 0 0', fontSize: '0.84rem', color: 'var(--text-body)', lineHeight: 1.55 }}>
                        {m.desc}
                      </p>

                      {/* ══ PHẦN MỞ RỘNG CHI TIẾT (KHI EXPANDED) ══ */}
                      {isExpanded && (
                        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {/* 1. Checklist công việc chi tiết */}
                          {m.checklist && m.checklist.length > 0 && (
                            <div style={{ background: 'var(--ground)', padding: 12, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-headline)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <CheckSquare size={14} color="var(--daylight)" /> Hạng Mục Công Việc Chi Tiết (Checklist Vận Hành):
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 6 }}>
                                {m.checklist.map((item, cIdx) => (
                                  <div key={cIdx} style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8, color: item.done ? 'var(--text-headline)' : 'var(--text-muted)' }}>
                                    <span style={{ color: item.done ? '#10B981' : 'var(--text-disabled)', fontWeight: 900 }}>
                                      {item.done ? '✓' : '○'}
                                    </span>
                                    <span>
                                      {item.text}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 2. Tài liệu bàn giao đính kèm (Deliverables) */}
                          {m.deliverables && m.deliverables.length > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700 }}>Hồ sơ bàn giao:</span>
                              {m.deliverables.map((del, dIdx) => (
                                <div 
                                  key={dIdx}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '4px 10px',
                                    borderRadius: 6,
                                    background: 'var(--ground)',
                                    border: '1px solid var(--border-subtle)',
                                    fontSize: '0.75rem',
                                    color: 'var(--text-headline)'
                                  }}
                                >
                                  <FileText size={13} color="var(--daylight)" />
                                  <span>{del.name}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* 3. Ảnh hiện trường thực tế (Field Photos) */}
                          {m.fieldPhotos && m.fieldPhotos.length > 0 && (
                            <div style={{ background: 'var(--ground)', padding: 12, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-headline)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Camera size={14} color="var(--spotlight)" /> Báo Cáo Ảnh Thi Công Hiện Trường (Live Field Photos):
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                                {m.fieldPhotos.map((url, pIdx) => (
                                  <div key={pIdx} style={{ borderRadius: 8, overflow: 'hidden', height: 120, border: '1px solid var(--border-subtle)' }}>
                                    <img 
                                      src={url} 
                                      alt={`Ảnh thi công ${pIdx + 1}`} 
                                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 4. MỐC CẦN ĐỐI TÁC PHÊ DUYỆT BẢN VẼ 3D */}
                          {m.requiresPartnerApproval && (
                            <div style={{ background: 'var(--ground)', border: '1.5px solid var(--daylight)', borderRadius: 12, padding: 16 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <ImageIcon size={18} color="var(--daylight)" />
                                  <strong style={{ fontSize: '0.9rem', color: 'var(--text-headline)' }}>
                                    Hồ Sơ Cần Bạn Duyệt: {m.attachment?.name || 'Phối Cảnh 3D Sân Khấu'}
                                  </strong>
                                </div>
                                <span className="badge blue" style={{ fontSize: '0.75rem', fontWeight: 900 }}>
                                  ⭐ ĐỐI TÁC XÁC NHẬN BẢN VẼ
                                </span>
                              </div>

                              {/* Preview Bản Vẽ 3D */}
                              <div style={{ borderRadius: 10, overflow: 'hidden', maxHeight: 280, border: '1px solid var(--border-subtle)', marginBottom: 12 }}>
                                <img 
                                  src={m.attachment?.url} 
                                  alt="Phối cảnh sân khấu 3D" 
                                  style={{ width: '100%', maxHeight: 280, objectFit: 'cover', display: 'block' }} 
                                />
                              </div>

                              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                <button 
                                  type="button"
                                  className="btn outline" 
                                  style={{ fontSize: '0.82rem', padding: '8px 16px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                                  onClick={() => setSelectedMilestone(m)}
                                >
                                  <MessageSquare size={14} /> Yêu Cầu Chỉnh Sửa Bản Vẽ
                                </button>
                                <button 
                                  type="button"
                                  className="btn" 
                                  style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800, fontSize: '0.84rem', padding: '8px 20px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                                  onClick={() => handleApproveMilestone(m.id)}
                                >
                                  <Check size={15} /> Phê Duyệt Thông Qua Bản Vẽ 3D
                                </button>
                              </div>
                            </div>
                          )}

                          {/* 5. Đã duyệt xong bản vẽ 3D */}
                          {!m.requiresPartnerApproval && (m.status === 'DONE' || m.approvedAt) && m.attachment && (
                            <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 10, padding: 12 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#10B981', fontWeight: 800, fontSize: '0.84rem' }}>
                                  <CheckCircle2 size={16} /> Bản vẽ thiết kế 3D đã được Quý đối tác phê duyệt thông qua
                                </div>
                                {m.approvedAt && (
                                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                    Xác nhận lúc: {m.approvedAt}
                                  </span>
                                )}
                              </div>
                              <div style={{ borderRadius: 8, overflow: 'hidden', maxHeight: 180, border: '1px solid rgba(16,185,129,0.2)' }}>
                                <img 
                                  src={m.attachment?.url} 
                                  alt="Bản vẽ đã duyệt" 
                                  style={{ width: '100%', maxHeight: 180, objectFit: 'cover', display: 'block' }}
                                />
                              </div>
                            </div>
                          )}

                          {/* 6. Đối tác đã gửi phản hồi chỉnh sửa */}
                          {m.partnerFeedback && (
                            <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: 10, padding: 12 }}>
                              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                                <MessageSquare size={16} color="#F59E0B" style={{ flexShrink: 0, marginTop: 2 }} />
                                <div style={{ flex: 1, fontSize: '0.82rem', color: 'var(--text-headline)', lineHeight: 1.5 }}>
                                  <strong>Ghi chú yêu cầu chỉnh sửa của bạn:</strong> &ldquo;{m.partnerFeedback}&rdquo;
                                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>
                                    {m.feedbackAt ? `Gửi lúc: ${m.feedbackAt} • ` : ''}Đội ngũ kiến trúc sư Lumina đang hiệu chỉnh và sẽ cập nhật lại bản vẽ trong 6 giờ.
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* 7. Cảnh báo rủi ro & Phương án dự phòng từ AI */}
                          {m.aiRiskNote && (
                            <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 10, padding: 12 }}>
                              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.82rem', color: 'var(--text-headline)', lineHeight: 1.5 }}>
                                <AlertTriangle size={16} color="#EF4444" style={{ flexShrink: 0, marginTop: 2 }} />
                                <div>
                                  <strong style={{ color: '#EF4444' }}>Cảnh Báo Vận Hành &amp; Phương Án Khắc Phục:</strong>
                                  <div style={{ marginTop: 2 }}>{m.aiRiskNote}</div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal yêu cầu chỉnh sửa mốc thiết kế */}
      {selectedMilestone && (
        <div className="modal-overlay" onClick={() => setSelectedMilestone(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 520, padding: 24, borderRadius: 16 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-headline)' }}>
              Ghi Chú Yêu Cầu Chỉnh Sửa Bản Vẽ Thiết Kế
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
              Hạng mục: <strong>{selectedMilestone.title}</strong>
            </p>
            <textarea
              className="form-control"
              rows={4}
              placeholder="VD: Nhờ nâng cao bục DJ thêm 30cm, mở rộng cánh gà bên trái cho nghệ sĩ và chỉnh màu viền LED sang tông Sapphire..."
              value={reviewNote}
              onChange={e => setReviewNote(e.target.value)}
              style={{ marginBottom: 16, fontSize: '0.85rem' }}
            />
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button 
                type="button"
                className="btn outline" 
                onClick={() => setSelectedMilestone(null)}
              >
                Hủy Bỏ
              </button>
              <button 
                type="button"
                className="btn" 
                style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#fff', fontWeight: 800 }}
                onClick={() => handleRequestRevision(selectedMilestone.id)}
              >
                Gửi Yêu Cầu Hiệu Chỉnh
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
