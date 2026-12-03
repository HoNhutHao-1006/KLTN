import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, Package, ShieldCheck, DollarSign, CheckCircle2, XCircle, ArrowRight, 
  FileText, Send, Building2, Wallet, Users, Printer, 
  Eye, Check, Clock, Star, Plus, Edit, Search, 
  ChevronRight, Layers, Receipt
} from 'lucide-react';

// ═════════════════════════════════════════════════════════════════════════════════
// 1. DẤU MỘC ĐỎ VÀ CHỮ KÝ SỐ PHÁP NHÂN CHO BẢN IN CHỨNG TỪ (PRINTABLE RED SEAL)
// ═════════════════════════════════════════════════════════════════════════════════
function CorporateRedSealMini({ companyName = 'CÔNG TY CP CÔNG NGHỆ LUMINA EMS', signer = 'Lê Hoàng Nam (General Manager)', date = '25/10/2026' }) {
  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
      <div 
        style={{ 
          width: 125, 
          height: 125, 
          borderRadius: '50%', 
          border: '2.5px solid #dc2626', 
          outline: '1.5px dashed #dc2626', 
          outlineOffset: -5,
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center', 
          color: '#dc2626', 
          fontFamily: "'Times New Roman', serif", 
          textAlign: 'center', 
          padding: 6, 
          transform: 'rotate(-5deg)', 
          background: 'rgba(239, 68, 68, 0.03)',
          boxShadow: 'inset 0 0 8px rgba(220, 38, 38, 0.15)',
          userSelect: 'none'
        }}
      >
        <div style={{ fontSize: '7.5px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.2px', lineHeight: 1.15, maxWidth: 110 }}>
          {companyName}
        </div>
        <div style={{ fontSize: '10px', margin: '2px 0', color: '#dc2626' }}>★ ★ ★</div>
        <div style={{ fontSize: '7.5px', fontWeight: 800, textTransform: 'uppercase' }}>
          M.S.T: 0317898989
        </div>
        <div style={{ fontSize: '7px', fontWeight: 700, marginTop: 2, textTransform: 'uppercase' }}>
          TP. HỒ CHÍ MINH
        </div>
      </div>
      <div style={{ marginTop: 6, textAlign: 'center', fontSize: '10px', color: '#b91c1c', fontWeight: 700 }}>
        <div>Đã ký điện tử: {signer}</div>
        <div style={{ fontSize: '9px', color: 'var(--text-muted)', fontWeight: 'normal' }}>Ngày: {date} • E-Sign Valid</div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════════
// 2. HELPER FUNCTIONS & MASTER DATA MẪU
// ═════════════════════════════════════════════════════════════════════════════════
function safeLoadJson(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed) return parsed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function generateSeqId(prefix) {
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${rnd}`;
}

function getFormattedDate(daysOffset = 0) {
  const target = daysOffset ? new Date(Date.now() + daysOffset * 86400000) : new Date();
  return target.toLocaleDateString('vi-VN');
}

const INITIAL_SUPPLIERS = [
  {
    id: 'NCC-SP01',
    code: 'SP-AUDIO',
    name: 'Công Ty Âm Thanh SoundPro',
    companyName: 'SoundPro Audio & Lighting Solutions',
    serviceCategory: 'AV & Sân Khấu',
    serviceCategories: ['AV', 'STAGE'],
    taxCode: '0314889901',
    phone: '0903 111 222',
    email: 'supplier@soundpro.vn',
    address: '128 Điện Biên Phủ, P. Đa Kao, Quận 1, TP.HCM',
    branchName: 'Chi nhánh Quận 1 (Kho thiết bị trung tâm)',
    contactPerson: 'Lê Hoàng Sound (Trưởng phòng kỹ thuật)',
    avgRating: 4.8,
    reliabilityScore: 98,
    status: 'ACTIVE'
  },
  {
    id: 'NCC-LED02',
    code: 'SG-LED',
    name: 'Công Ty Ánh Sáng & LED Sài Gòn',
    companyName: 'Saigon Stage & Digital LED Corp',
    serviceCategory: 'Màn Hình LED & Ánh Sáng',
    serviceCategories: ['AV', 'STAGE'],
    taxCode: '0315998877',
    phone: '0909 333 444',
    email: 'led@saigonstage.vn',
    address: '45 Nguyễn Thị Minh Khai, P. Bến Nghé, Quận 1, TP.HCM',
    branchName: 'Chi nhánh Tân Bình (Xưởng LED P2.5)',
    contactPerson: 'Nguyễn Văn LED (Giám đốc kinh doanh)',
    avgRating: 4.4,
    reliabilityScore: 92,
    status: 'ACTIVE'
  },
  {
    id: 'NCC-CAT03',
    code: 'SG-GOURMET',
    name: 'Ẩm Thực Tiệc Cưới Saigon Gourmet',
    companyName: 'Saigon Gourmet Catering Co.',
    serviceCategory: 'F&B & Tiệc Teabreak',
    serviceCategories: ['CATERING'],
    taxCode: '0316112233',
    phone: '0918 777 888',
    email: 'catering@saigongourmet.vn',
    address: '72 Lê Thánh Tôn, Bến Nghé, Quận 1, TP.HCM',
    branchName: 'Bếp trung tâm Quận 3',
    contactPerson: 'Trần Thị Bếp (Bếp trưởng & Quản lý tiệc)',
    avgRating: 4.9,
    reliabilityScore: 100,
    status: 'ACTIVE'
  },
  {
    id: 'NCC-DEC04',
    code: 'EB-DECOR',
    name: 'Trang Trí Dạ Tiệc Én Bạc Luxury',
    companyName: 'Én Bạc Luxury Decoration',
    serviceCategory: 'Trang Trí & Photobooth',
    serviceCategories: ['DECORATION'],
    taxCode: '0317334455',
    phone: '0922 444 555',
    email: 'decor@enbac.vn',
    address: '15 Nam Kỳ Khởi Nghĩa, Quận 3, TP.HCM',
    branchName: 'Xưởng thi công mỹ thuật Bình Thạnh',
    contactPerson: 'Phạm Mai Decor (Art Director)',
    avgRating: 4.6,
    reliabilityScore: 90,
    status: 'ACTIVE'
  }
];

const PRESET_CONDITIONS = {
  quality: [
    { id: 'QC1', label: 'Chuẩn ISO 9001/CO-CQ chính hãng mới 100%, bảo hành tại chỗ', desc: 'Thiết bị xuất xưởng chính hãng, có chứng chỉ nguồn gốc xuất xứ CO/CQ, bao đổi mới nếu lỗi.' },
    { id: 'QC2', label: 'Đạt chuẩn kiểm định an toàn PCCC & đo kiểm âm học chuyên nghiệp', desc: 'Có biên bản đo lường âm học Decibel và chứng chỉ phòng cháy chữa cháy của cơ quan chức năng.' },
    { id: 'QC3', label: 'Tiêu chuẩn an toàn vệ sinh thực phẩm HACCP / Chi cục ATTP cấp', desc: 'Nguyên liệu F&B truy xuất nguồn gốc rõ ràng, lưu mẫu thức ăn 24h theo luật an toàn thực phẩm.' },
    { id: 'QC4', label: 'Vật liệu decor cao cấp chống cháy, sơn tĩnh điện nguyên bản', desc: 'Khung giàn truss nhôm chịu lực cao, bạt in hiflex không mùi, chống bén lửa theo chuẩn hội trường.' }
  ],
  packaging: [
    { id: 'PK1', label: 'Thùng Flight-case chuyên dụng có đệm mút chống sốc & bánh xe khóa', desc: 'Đóng thùng gỗ ép phủ nhôm, có khóa bướm an toàn và xốp định hình bảo vệ vi mạch.' },
    { id: 'PK2', label: 'Đóng pallet gỗ hun trùng quấn màng PE 5 lớp chống ẩm', desc: 'Đạt tiêu chuẩn vận chuyển đường bộ, chống mưa ẩm và cố định dây đai đai chịu tải.' },
    { id: 'PK3', label: 'Hộp carton chuyên dụng nguyên seal có tem xuất xưởng & mã QR', desc: 'Bao bì nguyên vẹn chưa khui nắp, dán niêm phong của nhà sản xuất kèm biên bản nghiệm thu.' }
  ],
  paymentMethod: [
    { id: 'PM1', label: 'Chuyển khoản: Cọc 30% khi ký HĐ, 70% sau nghiệm thu hoàn tất 3 ngày', desc: 'Tạm ứng đợt 1 để giữ vật tư, tất toán đợt 2 sau khi ký biên bản bàn giao và nhận hóa đơn đỏ.' },
    { id: 'PM2', label: 'Ủy nhiệm chi ngân hàng: 50% trước tổng duyệt, 50% sau quyết toán 7 ngày', desc: 'Thanh toán qua tài khoản ngân hàng doanh nghiệp MB Bank / Vietcombank có chứng từ UNC.' },
    { id: 'PM3', label: 'Thanh toán 100% bằng chuyển khoản ngân hàng sau khi hoàn tất sự kiện', desc: 'Áp dụng cho nhà cung cấp chiến lược có bảo lãnh công nợ 30 ngày.' },
    { id: 'PM4', label: 'Tiền mặt / Phiếu chi trực tiếp tại hiện trường sau khi nghiệm thu', desc: 'Áp dụng cho các gói dịch vụ quy mô nhỏ dưới 20.000.000 ₫ có phiếu thu hợp lệ.' }
  ],
  deliveryCondition: [
    { id: 'DC1', label: 'Bàn giao, lắp đặt hoàn chỉnh & test kỹ thuật trước giờ G 12 tiếng', desc: 'Đội ngũ kỹ thuật NCC trực tiếp vận chuyển, dựng sân khấu và chạy thử âm thanh ánh sáng.' },
    { id: 'DC2', label: 'Giao hàng và bốc dỡ tại sảnh sự kiện, kèm 02 kỹ thuật viên túc trực', desc: 'Bàn giao tại hiện trường sự kiện, kỹ thuật viên hỗ trợ vận hành xuyên suốt chương trình.' },
    { id: 'DC3', label: 'Giao hàng tại Tổng kho Lumina EMS (FOB Kho), bên mua tự điều phối', desc: 'NCC giao đến kho tập kết, kiểm đếm tại cửa kho và bàn giao cho thủ kho Lumina.' }
  ]
};

const INITIAL_PR_LIST = [
  {
    prNumber: 'PR-2026-001',
    eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
    eventId: '6aae07cd214b8d209a044fd6',
    createdByName: 'Lê Thanh Hải (Event Organizer)',
    createdDate: '20/10/2026',
    requiredDate: '28/10/2026',
    reason: 'Trang bị hệ thống âm thanh Line Array & giàn đèn Moving Beam cho sân khấu chính 1.800 khán giả',
    status: 'APPROVED_INTERNAL',
    items: [
      { itemCode: 'VT-01', itemName: 'Hệ thống Loa Line Array D&B Audiotechnik', unit: 'Bộ', quantity: 16, estPrice: 7500000, estTotal: 120000000 },
      { itemCode: 'VT-02', itemName: 'Đèn Moving Head Beam 230W DMX512', unit: 'Cây', quantity: 24, estPrice: 1800000, estTotal: 43200000 }
    ],
    totalEstAmount: 163200000
  },
  {
    prNumber: 'PR-2026-002',
    eventTitle: 'Gala Dinner / Tiệc Doanh Nghiệp - 300 khách - Quận 8',
    eventId: '6add579dd8776d8282a922bb',
    createdByName: 'Lê Thanh Hải (Event Organizer)',
    createdDate: '24/10/2026',
    requiredDate: '22/02/2027',
    reason: 'Thực đơn tiệc Teabreak Deluxe & Trang trí hoa tươi bàn VIP tiệc gala 30 bàn',
    status: 'APPROVED_INTERNAL',
    items: [
      { itemCode: 'FB-01', itemName: 'Gói Tiệc Teabreak Deluxe (Trà, bánh ngọt, trái cây nhập khẩu)', unit: 'Suất', quantity: 300, estPrice: 85000, estTotal: 25500000 },
      { itemCode: 'DC-01', itemName: 'Trang trí bàn tiệc VIP hoa tươi cao cấp & photobooth check-in', unit: 'Gói', quantity: 1, estPrice: 20000000, estTotal: 20000000 }
    ],
    totalEstAmount: 45500000
  }
];

const INITIAL_RFQ_LIST = [
  {
    rfqNumber: 'RFQ-2026-8801',
    prNumber: 'PR-2026-001',
    eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
    createdByName: 'Lê Thanh Hải (Event Organizer)',
    createdDate: '21/10/2026',
    deadline: '24/10/2026 17:00',
    qualityConditionId: 'QC1',
    packagingConditionId: 'PK1',
    paymentMethodConditionId: 'PM1',
    deliveryConditionId: 'DC1',
    items: [
      { itemCode: 'VT-01', itemName: 'Hệ thống Loa Line Array D&B Audiotechnik', unit: 'Bộ', quantity: 16 },
      { itemCode: 'VT-02', itemName: 'Đèn Moving Head Beam 230W DMX512', unit: 'Cây', quantity: 24 }
    ],
    invitedSuppliers: [
      { supplierId: 'NCC-SP01', name: 'SoundPro Audio & Lighting Solutions', status: 'SUBMITTED', responseDate: '22/10/2026', quoteNumber: 'BG-SP-001', phone: '0903 111 222', contact: 'Lê Hoàng Sound' },
      { supplierId: 'NCC-LED02', name: 'Saigon Stage & Digital LED Corp', status: 'SUBMITTED', responseDate: '23/10/2026', quoteNumber: 'BG-LED-002', phone: '0909 333 444', contact: 'Nguyễn Văn LED' },
      { supplierId: 'NCC-DEC04', name: 'Én Bạc Luxury Decoration', status: 'SENT', responseDate: null, quoteNumber: null, phone: '0922 444 555', contact: 'Phạm Mai Decor' }
    ],
    notes: 'Yêu cầu kiểm tra kỹ thuật trực tiếp trước khi lắp ráp 1 ngày.'
  }
];

const INITIAL_QUOTATION_LIST = [
  {
    quoteNumber: 'BG-SP-001',
    rfqNumber: 'RFQ-2026-8801',
    supplierId: 'NCC-SP01',
    supplierName: 'SoundPro Audio & Lighting Solutions',
    supplierTaxCode: '0314889901',
    supplierAddress: '128 Điện Biên Phủ, P. Đa Kao, Quận 1, TP.HCM',
    contactPerson: 'Lê Hoàng Sound (0903 111 222)',
    items: [
      { itemCode: 'VT-01', itemName: 'Hệ thống Loa Line Array D&B Audiotechnik', unit: 'Bộ', quantity: 16, unitPrice: 7500000, subtotal: 120000000 },
      { itemCode: 'VT-02', itemName: 'Đèn Moving Head Beam 230W DMX512', unit: 'Cây', quantity: 24, unitPrice: 1800000, subtotal: 43200000 }
    ],
    subtotal: 163200000,
    taxPercent: 8,
    taxAmount: 13056000,
    grandTotal: 176256000,
    qualityCommitment: 'Chuẩn ISO 9001/CO-CQ chính hãng mới 100%, bảo hành tại chỗ',
    packagingSpecification: 'Thùng Flight-case chuyên dụng có đệm mút chống sốc & bánh xe khóa',
    paymentTerms: 'Cọc 30% khi ký HĐ, 70% sau nghiệm thu hoàn tất 3 ngày',
    deliveryCondition: 'Bàn giao, lắp đặt hoàn chỉnh & test kỹ thuật trước giờ G 12 tiếng',
    status: 'SUBMITTED',
    submittedDate: '22/10/2026'
  },
  {
    quoteNumber: 'BG-LED-002',
    rfqNumber: 'RFQ-2026-8801',
    supplierId: 'NCC-LED02',
    supplierName: 'Saigon Stage & Digital LED Corp',
    supplierTaxCode: '0315998877',
    supplierAddress: '45 Nguyễn Thị Minh Khai, P. Bến Nghé, Quận 1, TP.HCM',
    contactPerson: 'Nguyễn Văn LED (0909 333 444)',
    items: [
      { itemCode: 'VT-01', itemName: 'Hệ thống Loa Line Array D&B Audiotechnik', unit: 'Bộ', quantity: 16, unitPrice: 8000000, subtotal: 128000000 },
      { itemCode: 'VT-02', itemName: 'Đèn Moving Head Beam 230W DMX512', unit: 'Cây', quantity: 24, unitPrice: 1950000, subtotal: 46800000 }
    ],
    subtotal: 174800000,
    taxPercent: 8,
    taxAmount: 13984000,
    grandTotal: 188784000,
    qualityCommitment: 'Chuẩn ISO 9001/CO-CQ chính hãng mới 100%, bảo hành tại chỗ',
    packagingSpecification: 'Thùng Flight-case chuyên dụng có đệm mút chống sốc & bánh xe khóa',
    paymentTerms: 'Ủy nhiệm chi ngân hàng: 50% trước tổng duyệt, 50% sau quyết toán 7 ngày',
    deliveryCondition: 'Bàn giao, lắp đặt hoàn chỉnh & test kỹ thuật trước giờ G 12 tiếng',
    status: 'SUBMITTED',
    submittedDate: '23/10/2026'
  }
];

const INITIAL_PO_LIST = [
  {
    poNumber: 'PO-2026-9901',
    rfqNumber: 'RFQ-2026-8801',
    quoteNumber: 'BG-SP-001',
    eventTitle: 'Siêu Nhạc Hội KOSMIK 2026',
    supplierId: 'NCC-SP01',
    supplierName: 'SoundPro Audio & Lighting Solutions',
    supplierTaxCode: '0314889901',
    supplierAddress: '128 Điện Biên Phủ, P. Đa Kao, Quận 1, TP.HCM',
    branchName: 'Chi nhánh Quận 1 (Kho thiết bị trung tâm)',
    contactPerson: 'Lê Hoàng Sound (0903 111 222)',
    items: [
      { itemCode: 'VT-01', itemName: 'Hệ thống Loa Line Array D&B Audiotechnik', unit: 'Bộ', quantity: 16, unitPrice: 7500000, subtotal: 120000000 },
      { itemCode: 'VT-02', itemName: 'Đèn Moving Head Beam 230W DMX512', unit: 'Cây', quantity: 24, unitPrice: 1800000, subtotal: 43200000 }
    ],
    subtotal: 163200000,
    taxAmount: 13056000,
    grandTotal: 176256000,
    paymentTerms: 'Cọc 30% khi ký HĐ (52.876.800 ₫), 70% sau nghiệm thu hoàn tất (123.379.200 ₫)',
    deliveryCondition: 'Bàn giao, lắp đặt hoàn chỉnh & test kỹ thuật trước giờ G 12 tiếng',
    createdByName: 'Lê Thanh Hải (Event Organizer)',
    createdDate: '24/10/2026',
    status: 'APPROVED',
    accountantChecked: true,
    accountantName: 'Trần Kế Toán (Senior Accountant)',
    accountantCheckDate: '24/10/2026 14:30',
    accountantBudgetNote: 'Đạt yêu cầu: Nằm trong hạn mức dự toán ngân sách âm thanh (Ngân sách duyệt 190.000.000 ₫, còn dư 13.744.000 ₫)',
    managerApproved: true,
    managerName: 'Lê Hoàng Nam (General Manager)',
    managerApproveDate: '24/10/2026 15:45',
    managerNote: 'Đồng ý phê duyệt PO cho nhà cung cấp SoundPro theo kết quả bảng so sánh báo giá tối ưu.'
  }
];

const INITIAL_GR_LIST = [
  {
    grNumber: 'GR-2026-0045',
    poNumber: 'PO-2026-9901',
    supplierId: 'NCC-SP01',
    supplierName: 'SoundPro Audio & Lighting Solutions',
    receivedDate: '27/10/2026',
    receivedByName: 'Lê Thanh Hải (Event Organizer)',
    supplierDeliveryPerson: 'Nguyễn Văn Giao (Tài xế & KTV SoundPro)',
    qcStatus: 'QC_PASS',
    qcNotes: 'Kiểm đếm đầy đủ 16 loa line array và 24 đèn beam. Thùng flight case nguyên seal, test cắm điện hoạt động hoàn hảo.',
    items: [
      { itemCode: 'VT-01', itemName: 'Hệ thống Loa Line Array D&B Audiotechnik', unit: 'Bộ', orderedQty: 16, receivedQty: 16, status: 'ĐỦ' },
      { itemCode: 'VT-02', itemName: 'Đèn Moving Head Beam 230W DMX512', unit: 'Cây', orderedQty: 24, receivedQty: 24, status: 'ĐỦ' }
    ]
  }
];

const INITIAL_INVOICE_LIST = [
  {
    invNumber: 'HD-0028911',
    poNumber: 'PO-2026-9901',
    grNumber: 'GR-2026-0045',
    supplierId: 'NCC-SP01',
    supplierName: 'SoundPro Audio & Lighting Solutions',
    supplierTaxCode: '0314889901',
    invoiceDate: '28/10/2026',
    templateCode: '1/001 - C26TLL',
    subtotal: 163200000,
    vatRate: 8,
    vatAmount: 13056000,
    totalAmount: 176256000,
    matchStatus: 'MATCHED',
    verifiedByName: 'Trần Kế Toán (Senior Accountant)',
    verifiedDate: '28/10/2026',
    paymentStatus: 'PARTIAL_PAID'
  }
];

const INITIAL_PAYREQ_LIST = [
  {
    payReqNumber: 'DNTT-2026-0089',
    supplierId: 'NCC-SP01',
    supplierName: 'SoundPro Audio & Lighting Solutions',
    supplierTaxCode: '0314889901',
    bankAccount: '0974174376 - Ngân Hàng MBBank (HO NHUT HAO)',
    invNumber: 'HD-0028911',
    poNumber: 'PO-2026-9901',
    installmentType: 'Đợt 1 (Tạm ứng 30% giữ thiết bị)',
    requestAmount: 52876800,
    totalInvoiceAmount: 176256000,
    remainingDebt: 123379200,
    reason: 'Thanh toán đợt cọc 30% thuê âm thanh ánh sáng KOSMIK 2026 theo hợp đồng PO-2026-9901',
    paymentMethod: 'BANK_TRANSFER',
    createdByName: 'Trần Kế Toán (Senior Accountant)',
    createdDate: '28/10/2026',
    status: 'PAID',
    managerApproved: true,
    managerName: 'Lê Hoàng Nam (General Manager)',
    managerApproveDate: '28/10/2026 16:00',
    managerNote: 'Đồng ý chi tạm ứng đợt 1 theo đúng hợp đồng PO.',
    paidByName: 'Trần Kế Toán (Senior Accountant)',
    paidDate: '28/10/2026 16:30',
    bankRefNo: 'FT261028990123'
  }
];

// ═════════════════════════════════════════════════════════════════════════════════
// COMPONENT CHÍNH: PROCUREMENT WORKFLOW (ERP P2P STANDARD)
// ═════════════════════════════════════════════════════════════════════════════════
export default function ProcurementWorkflow({ role = 'ADMIN', mode, currentUser }) {
  const defaultTab = mode === 'RFQ' ? 'RFQ' : (mode === 'PO' ? 'PO' : (mode === 'MASTER_SUPPLIERS' ? 'MASTER_SUPPLIERS' : (role === 'ACCOUNTANT' ? 'INVOICE' : 'PR')));
  const [activeTab, setActiveTab] = useState(defaultTab);

  // Danh mục NCC & Điều kiện
  const [suppliers, setSuppliers] = useState(() => safeLoadJson('erp_suppliers_master', INITIAL_SUPPLIERS));

  // Modal tạo/sửa nhà cung cấp
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [supplierFormData, setSupplierFormData] = useState({
    code: '',
    name: '',
    companyName: '',
    serviceCategory: 'AV & Sân Khấu',
    taxCode: '',
    phone: '',
    email: '',
    address: '',
    branchName: '',
    contactPerson: '',
    avgRating: 4.5,
    status: 'ACTIVE'
  });

  // ═══ 1. YÊU CẦU MUA HÀNG (PR) ═══
  const [prList] = useState(() => safeLoadJson('erp_pr_list', INITIAL_PR_LIST));
  const [selectedPr, setSelectedPr] = useState(prList[0]);

  // ═══ 2. THƯ HỎI GIÁ (RFQ) ═══
  const [rfqList, setRfqList] = useState(() => safeLoadJson('erp_rfq_list', INITIAL_RFQ_LIST));
  const [selectedRfq, setSelectedRfq] = useState(rfqList[0]);

  // ═══ 3. BÁO GIÁ NHÀ CUNG CẤP (QUOTATIONS) ═══
  const [quotationList, setQuotationList] = useState(() => safeLoadJson('erp_quotations_list', INITIAL_QUOTATION_LIST));

  // ═══ 4. ĐƠN MUA HÀNG (PO) ═══
  const [poList, setPoList] = useState(() => safeLoadJson('erp_po_list', INITIAL_PO_LIST));
  const [selectedPo, setSelectedPo] = useState(poList[0]);

  // ═══ 5. NHẬN HÀNG (GR - GOODS RECEIPT) ═══
  const [grList, setGrList] = useState(() => safeLoadJson('erp_gr_list', INITIAL_GR_LIST));
  const [selectedGr, setSelectedGr] = useState(grList[0]);

  // ═══ 6. HÓA ĐƠN NHÀ CUNG CẤP (VENDOR INVOICE) ═══
  const [invoiceList, setInvoiceList] = useState(() => safeLoadJson('erp_invoice_list', INITIAL_INVOICE_LIST));
  const [selectedInvoice, setSelectedInvoice] = useState(invoiceList[0]);

  // ═══ 7. ĐỀ NGHỊ THANH TOÁN (PAYMENT REQUEST) ═══
  const [payReqList, setPayReqList] = useState(() => safeLoadJson('erp_payreq_list', INITIAL_PAYREQ_LIST));
  const [selectedPayReq, setSelectedPayReq] = useState(payReqList[0]);

  // Modals xem bản in văn bản
  const [printModalType, setPrintModalType] = useState(null);
  const [printModalData, setPrintModalData] = useState(null);

  // Đồng bộ LocalStorage
  useEffect(() => {
    localStorage.setItem('erp_suppliers_master', JSON.stringify(suppliers));
  }, [suppliers]);
  useEffect(() => {
    localStorage.setItem('erp_pr_list', JSON.stringify(prList));
  }, [prList]);
  useEffect(() => {
    localStorage.setItem('erp_rfq_list', JSON.stringify(rfqList));
  }, [rfqList]);
  useEffect(() => {
    localStorage.setItem('erp_quotations_list', JSON.stringify(quotationList));
  }, [quotationList]);
  useEffect(() => {
    localStorage.setItem('erp_po_list', JSON.stringify(poList));
  }, [poList]);
  useEffect(() => {
    localStorage.setItem('erp_gr_list', JSON.stringify(grList));
  }, [grList]);
  useEffect(() => {
    localStorage.setItem('erp_invoice_list', JSON.stringify(invoiceList));
  }, [invoiceList]);
  useEffect(() => {
    localStorage.setItem('erp_payreq_list', JSON.stringify(payReqList));
  }, [payReqList]);

  // Format tiền tệ
  const fmtMoney = (n) => typeof n === 'number' ? n.toLocaleString('vi-VN') + ' ₫' : (n || '0 ₫');

  // ═════════════════════════════════════════════════════════════════════════════════
  // CÁC HÀM THAO TÁC "CHÉP" CHỨNG TỪ (COPY FORWARD ACTIONS)
  // ═════════════════════════════════════════════════════════════════════════════════

  // 1. Chép PR sang RFQ
  const handleCopyPrToRfq = (pr) => {
    const newRfqNumber = generateSeqId('RFQ-2026');
    const newRfq = {
      rfqNumber: newRfqNumber,
      prNumber: pr.prNumber,
      eventTitle: pr.eventTitle,
      createdByName: currentUser?.fullname || 'Nhân viên tổ chức',
      createdDate: getFormattedDate(0),
      deadline: `${getFormattedDate(3)} 17:00`,
      qualityConditionId: 'QC1',
      packagingConditionId: 'PK1',
      paymentMethodConditionId: 'PM1',
      deliveryConditionId: 'DC1',
      items: pr.items.map(it => ({ itemCode: it.itemCode, itemName: it.itemName, unit: it.unit, quantity: it.quantity })),
      invitedSuppliers: suppliers.slice(0, 3).map(s => ({
        supplierId: s.id,
        name: s.companyName,
        status: 'SENT',
        responseDate: null,
        quoteNumber: null,
        phone: s.phone,
        contact: s.contactPerson
      })),
      notes: `Sinh tự động từ Yêu cầu mua hàng ${pr.prNumber} (${pr.reason}).`
    };

    setRfqList([newRfq, ...rfqList]);
    setSelectedRfq(newRfq);
    setActiveTab('RFQ');
    alert(`✅ Đã chép thành công Yêu Cầu Mua Hàng ${pr.prNumber} sang Thư Hỏi Giá mới: ${newRfqNumber}!`);
  };

  // 2. Chép RFQ sang Báo Giá của từng NCC
  const handleCopyRfqToQuotation = (rfq, supplierId) => {
    const targetSupplier = suppliers.find(s => s.id === supplierId) || suppliers[0];
    const newQuoteNum = generateSeqId(`BG-${targetSupplier.code}`);
    
    const quoteItems = rfq.items.map(it => {
      const baseUnit = it.itemName.toLowerCase().includes('loa') ? 7600000 : (it.itemName.toLowerCase().includes('đèn') ? 1850000 : 90000);
      return {
        itemCode: it.itemCode,
        itemName: it.itemName,
        unit: it.unit,
        quantity: it.quantity,
        unitPrice: baseUnit,
        subtotal: baseUnit * it.quantity
      };
    });
    const subtotal = quoteItems.reduce((acc, cur) => acc + cur.subtotal, 0);
    const taxAmount = Math.round(subtotal * 0.08);

    const newQuote = {
      quoteNumber: newQuoteNum,
      rfqNumber: rfq.rfqNumber,
      supplierId: targetSupplier.id,
      supplierName: targetSupplier.companyName,
      supplierTaxCode: targetSupplier.taxCode,
      supplierAddress: targetSupplier.address,
      contactPerson: `${targetSupplier.contactPerson} (${targetSupplier.phone})`,
      items: quoteItems,
      subtotal,
      taxPercent: 8,
      taxAmount,
      grandTotal: subtotal + taxAmount,
      qualityCommitment: PRESET_CONDITIONS.quality.find(q => q.id === rfq.qualityConditionId)?.label || 'Chuẩn ISO/CO-CQ mới 100%',
      packagingSpecification: PRESET_CONDITIONS.packaging.find(p => p.id === rfq.packagingConditionId)?.label || 'Thùng Flight-case chuyên dụng',
      paymentTerms: PRESET_CONDITIONS.paymentMethod.find(m => m.id === rfq.paymentMethodConditionId)?.label || 'Cọc 30%, 70% sau nghiệm thu',
      deliveryCondition: PRESET_CONDITIONS.deliveryCondition.find(d => d.id === rfq.deliveryConditionId)?.label || 'Bàn giao trước giờ G 12 tiếng',
      status: 'SUBMITTED',
      submittedDate: getFormattedDate(0)
    };

    const updatedRfqList = rfqList.map(r => {
      if (r.rfqNumber === rfq.rfqNumber) {
        return {
          ...r,
          invitedSuppliers: r.invitedSuppliers.map(inv => inv.supplierId === targetSupplier.id ? { ...inv, status: 'SUBMITTED', responseDate: getFormattedDate(0), quoteNumber: newQuoteNum } : inv)
        };
      }
      return r;
    });

    setRfqList(updatedRfqList);
    setQuotationList([newQuote, ...quotationList]);
    setActiveTab('QUOTATIONS');
    alert(`✅ Đã chép thông tin hỏi giá sang Báo giá mới: ${newQuoteNum} của ${targetSupplier.companyName}!`);
  };

  // 3. Chọn dòng trên Bảng so sánh -> Chép sang Đơn mua hàng (PO)
  const handleCreatePoFromComparison = (rfq, selectedQuote) => {
    const newPoNum = generateSeqId('PO-2026');
    const sup = suppliers.find(s => s.id === selectedQuote.supplierId) || {};
    
    const newPo = {
      poNumber: newPoNum,
      rfqNumber: rfq.rfqNumber,
      quoteNumber: selectedQuote.quoteNumber,
      eventTitle: rfq.eventTitle,
      supplierId: selectedQuote.supplierId,
      supplierName: selectedQuote.supplierName,
      supplierTaxCode: selectedQuote.supplierTaxCode,
      supplierAddress: selectedQuote.supplierAddress,
      branchName: sup.branchName || 'Trụ sở chính',
      contactPerson: selectedQuote.contactPerson,
      items: selectedQuote.items,
      subtotal: selectedQuote.subtotal,
      taxAmount: selectedQuote.taxAmount,
      grandTotal: selectedQuote.grandTotal,
      paymentTerms: selectedQuote.paymentTerms,
      deliveryCondition: selectedQuote.deliveryCondition,
      createdByName: currentUser?.fullname || 'Lê Thanh Hải (Event Organizer)',
      createdDate: getFormattedDate(0),
      status: 'PENDING_ACCOUNTANT',
      accountantChecked: false,
      accountantName: null,
      accountantCheckDate: null,
      accountantBudgetNote: '',
      managerApproved: false,
      managerName: null,
      managerApproveDate: null,
      managerNote: ''
    };

    setPoList([newPo, ...poList]);
    setSelectedPo(newPo);
    setActiveTab('PO');
    alert(`🎉 Đã chọn báo giá ${selectedQuote.quoteNumber}! Hệ thống tự động sinh Đơn Mua Hàng (PO) mới: ${newPoNum} và chuyển Kế toán kiểm tra ngân sách.`);
  };

  // 4. Chép PO sang Nhận hàng (GR)
  const handleCopyPoToGr = (po) => {
    const newGrNum = generateSeqId('GR-2026');
    const newGr = {
      grNumber: newGrNum,
      poNumber: po.poNumber,
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      receivedDate: getFormattedDate(0),
      receivedByName: currentUser?.fullname || 'Lê Thanh Hải (Event Organizer)',
      supplierDeliveryPerson: 'Đại diện vận chuyển bên NCC',
      qcStatus: 'QC_PASS',
      qcNotes: 'Kiểm tra khớp 100% số lượng theo đơn đặt hàng PO, tình trạng hàng hóa nguyên seal đạt chuẩn.',
      items: po.items.map(it => ({
        itemCode: it.itemCode,
        itemName: it.itemName,
        unit: it.unit,
        orderedQty: it.quantity,
        receivedQty: it.quantity,
        status: 'ĐỦ'
      }))
    };

    setGrList([newGr, ...grList]);
    setSelectedGr(newGr);
    setActiveTab('GR');
    alert(`✅ Đã chép Đơn mua hàng ${po.poNumber} sang Phiếu Nhận Hàng & Kiểm Định: ${newGrNum}!`);
  };

  // 5. Chép GR sang Hóa đơn NCC
  const handleCopyGrToInvoice = (gr) => {
    const relatedPo = poList.find(p => p.poNumber === gr.poNumber) || {};
    const newInvNum = generateSeqId('HD-00');
    const newInvoice = {
      invNumber: newInvNum,
      poNumber: gr.poNumber,
      grNumber: gr.grNumber,
      supplierId: gr.supplierId,
      supplierName: gr.supplierName,
      supplierTaxCode: relatedPo.supplierTaxCode || '0314889901',
      invoiceDate: getFormattedDate(0),
      templateCode: '1/001 - C26TLL',
      subtotal: relatedPo.subtotal || 163200000,
      vatRate: 8,
      vatAmount: relatedPo.taxAmount || 13056000,
      totalAmount: relatedPo.grandTotal || 176256000,
      matchStatus: 'MATCHED',
      verifiedByName: currentUser?.fullname || 'Trần Kế Toán (Senior Accountant)',
      verifiedDate: getFormattedDate(0),
      paymentStatus: 'UNPAID'
    };

    setInvoiceList([newInvoice, ...invoiceList]);
    setSelectedInvoice(newInvoice);
    setActiveTab('INVOICE');
    alert(`✅ Đã ghi nhận Hóa Đơn Nhà Cung Cấp: ${newInvNum} đối soát khớp 3 chiều với PO và GR!`);
  };

  // 6. Chép Hóa đơn sang Đề nghị thanh toán
  const handleCopyInvoiceToPayReq = (inv) => {
    const newReqNum = generateSeqId('DNTT-2026');
    const sup = suppliers.find(s => s.id === inv.supplierId) || {};
    const newPayReq = {
      payReqNumber: newReqNum,
      supplierId: inv.supplierId,
      supplierName: inv.supplierName,
      supplierTaxCode: inv.supplierTaxCode,
      bankAccount: `0974174376 - Ngân Hàng MBBank (HO NHUT HAO)`,
      invNumber: inv.invNumber,
      poNumber: inv.poNumber,
      installmentType: 'Đợt 1 (Tạm ứng 30% cọc giữ thiết bị)',
      requestAmount: Math.round(inv.totalAmount * 0.3),
      totalInvoiceAmount: inv.totalAmount,
      remainingDebt: Math.round(inv.totalAmount * 0.7),
      reason: `Thanh toán đợt cọc cho Hóa đơn ${inv.invNumber} (Đơn hàng ${inv.poNumber})`,
      paymentMethod: 'BANK_TRANSFER',
      createdByName: currentUser?.fullname || 'Trần Kế Toán (Senior Accountant)',
      createdDate: getFormattedDate(0),
      status: 'PENDING_APPROVAL',
      managerApproved: false,
      managerName: null,
      managerApproveDate: null,
      managerNote: '',
      paidByName: null,
      paidDate: null,
      bankRefNo: null
    };

    setPayReqList([newPayReq, ...payReqList]);
    setSelectedPayReq(newPayReq);
    setActiveTab('PAYMENT');
    alert(`✅ Đã lập Giấy Đề Nghị Thanh Toán: ${newReqNum} và chuyển Quản lý phê duyệt chi.`);
  };

  // Kế toán kiểm tra ngân sách cho PO
  const handleAccountantCheckBudget = (po) => {
    const updated = poList.map(p => {
      if (p.poNumber === po.poNumber) {
        return {
          ...p,
          accountantChecked: true,
          accountantName: currentUser?.fullname || 'Trần Kế Toán (Senior Accountant)',
          accountantCheckDate: getFormattedDate(0),
          accountantBudgetNote: `Đã kiểm tra: Hạn mức dự toán sự kiện còn khả dụng đủ chi trả (${fmtMoney(p.grandTotal)}).`,
          status: 'PENDING_MANAGER'
        };
      }
      return p;
    });
    setPoList(updated);
    setSelectedPo(updated.find(p => p.poNumber === po.poNumber));
    alert(`✅ Kế toán đã thẩm định ngân sách hợp lệ! Đơn hàng ${po.poNumber} được chuyển tiếp đến Quản lý duyệt.`);
  };

  // Quản lý duyệt PO (Kiểm tra No Self-Approval)
  const handleManagerApprovePo = (po, isApproved, rejectReason) => {
    if (currentUser?.fullname && po.createdByName.includes(currentUser.fullname)) {
      alert('⚠️ VI PHẠM NGUYÊN TẮC KIỂM SOÁT NỘI BỘ: Người tạo đơn mua hàng không được tự phê duyệt đơn của chính mình!');
      return;
    }

    const updated = poList.map(p => {
      if (p.poNumber === po.poNumber) {
        return {
          ...p,
          status: isApproved ? 'APPROVED' : 'REJECTED',
          managerApproved: isApproved,
          managerName: currentUser?.fullname || 'Lê Hoàng Nam (General Manager)',
          managerApproveDate: getFormattedDate(0),
          managerNote: isApproved ? 'Đồng ý phê duyệt đơn đặt hàng PO chính thức.' : (rejectReason || 'Từ chối duyệt: Chi phí cần thương lượng lại.')
        };
      }
      return p;
    });
    setPoList(updated);
    setSelectedPo(updated.find(p => p.poNumber === po.poNumber));
    alert(isApproved ? `🎉 Quản lý đã PHÊ DUYỆT Đơn mua hàng ${po.poNumber}!` : `❌ Đã từ chối Đơn hàng ${po.poNumber} và trả lại người lập.`);
  };

  // Quản lý duyệt Đề nghị thanh toán
  const handleManagerApprovePayReq = (req, isApproved) => {
    const updated = payReqList.map(r => {
      if (r.payReqNumber === req.payReqNumber) {
        return {
          ...r,
          status: isApproved ? 'APPROVED' : 'REJECTED',
          managerApproved: isApproved,
          managerName: currentUser?.fullname || 'Lê Hoàng Nam (General Manager)',
          managerApproveDate: getFormattedDate(0),
          managerNote: isApproved ? 'Duyệt lệnh chi thanh toán cho nhà cung cấp.' : 'Chưa chấp thuận chi đợt này.'
        };
      }
      return r;
    });
    setPayReqList(updated);
    setSelectedPayReq(updated.find(r => r.payReqNumber === req.payReqNumber));
    alert(isApproved ? `✅ Quản lý đã DUYỆT CHI cho Đề nghị ${req.payReqNumber}! Kế toán có thể thực hiện lệnh chuyển khoản.` : '❌ Đã trả lại đề nghị thanh toán.');
  };

  // Kế toán thực hiện chi tiền (Bank / Cash)
  const handleAccountantExecutePay = (req) => {
    const updated = payReqList.map(r => {
      if (r.payReqNumber === req.payReqNumber) {
        return {
          ...r,
          status: 'PAID',
          paidByName: currentUser?.fullname || 'Trần Kế Toán (Senior Accountant)',
          paidDate: getFormattedDate(0),
          bankRefNo: generateSeqId('MB')
        };
      }
      return r;
    });
    setPayReqList(updated);
    setSelectedPayReq(updated.find(r => r.payReqNumber === req.payReqNumber));
    alert(`🎉 KẾ TOÁN ĐÃ XUẤT LỆNH CHI THÀNH CÔNG! Đã chuyển ${fmtMoney(req.requestAmount)} vào tài khoản nhà cung cấp.`);
  };

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── HEADER ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--spotlight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
            <ShoppingCart size={16} /> Chuỗi Mua Sắm P2P & Quản Lý Nhà Cung Cấp Chuẩn ERP
          </div>
          <h2 className="page-title" style={{ margin: 0 }}>
            Hệ Thống Quản Lý Mua Hàng & Đối Soát Thanh Toán
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Tuân thủ nguyên tắc ERP mẫu: Nhà cung cấp chọn từ danh mục, chứng từ sau chép từ chứng từ trước, duyệt 2 cấp độc lập và theo dõi báo giá quá hạn.
          </p>
        </div>

        {/* Nút thao tác nhanh Master Data */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button 
            className={`btn ${activeTab === 'MASTER_SUPPLIERS' ? '' : 'outline'}`}
            style={{ fontSize: '0.82rem', padding: '8px 16px', fontWeight: 800 }}
            onClick={() => setActiveTab('MASTER_SUPPLIERS')}
          >
            <Building2 size={15} style={{ marginRight: 6 }} /> Danh Mục Nhà Cung Cấp ({suppliers.length})
          </button>
        </div>
      </div>

      {/* ── BREADCRUMB / STEPPER 8 BƯỚC CHUẨN ERP ── */}
      <div className="panel" style={{ padding: '14px 18px', background: 'var(--ground)', border: '1px solid var(--border-subtle)', borderRadius: 14, overflowX: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 980 }}>
          {[
            { id: 'PR', num: '1', title: 'Yêu Cầu Mua Hàng', sub: 'PR Requisition' },
            { id: 'RFQ', num: '2', title: 'Thư Hỏi Giá', sub: 'RFQ Báo giá' },
            { id: 'QUOTATIONS', num: '3', title: 'Báo Giá NCC', sub: 'Quotation' },
            { id: 'COMPARE', num: '4', title: 'So Sánh Báo Giá', sub: 'Comparison' },
            { id: 'PO', num: '5', title: 'Đơn Mua Hàng', sub: 'Purchase Order' },
            { id: 'GR', num: '6', title: 'Nhận Hàng (QC)', sub: 'Goods Receipt' },
            { id: 'INVOICE', num: '7', title: 'Hóa Đơn NCC', sub: 'Vendor Invoice' },
            { id: 'PAYMENT', num: '8', title: 'Đề Nghị Thanh Toán', sub: 'Payment Request' },
          ].map((step, idx, arr) => {
            const isActive = activeTab === step.id;
            return (
              <React.Fragment key={step.id}>
                <div 
                  onClick={() => setActiveTab(step.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 14px',
                    borderRadius: 10,
                    cursor: 'pointer',
                    background: isActive ? 'var(--spotlight-soft)' : 'rgba(255,255,255,0.02)',
                    border: isActive ? '1px solid var(--spotlight)' : '1px solid var(--border-subtle)',
                    transition: 'all 0.2s ease',
                    flexShrink: 0
                  }}
                >
                  <div style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: isActive ? 'var(--spotlight)' : 'rgba(255,255,255,0.1)',
                    color: isActive ? '#000' : '#fff',
                    fontWeight: 900,
                    fontSize: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {step.num}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: isActive ? 800 : 600, color: isActive ? 'var(--spotlight)' : '#fff' }}>
                      {step.title}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                      {step.sub}
                    </div>
                  </div>
                </div>
                {idx < arr.length - 1 && <ChevronRight size={14} color="#666" style={{ flexShrink: 0 }} />}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════════
          TAB 0: DANH MỤC NHÀ CUNG CẤP & ĐIỀU KIỆN CÀI SẴN (MASTER DATA)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'MASTER_SUPPLIERS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building2 size={20} color="var(--spotlight)" /> Danh Mục Nhà Cung Cấp Toàn Hệ Thống (Master Data)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Quản trị kinh doanh phân quyền thêm, sửa, ngưng dùng. Mọi chứng từ mua hàng chỉ được chọn NCC từ danh mục này.
                </p>
              </div>
              <button 
                className="btn" 
                style={{ background: 'var(--spotlight)', color: '#000', fontWeight: 800, fontSize: '0.82rem' }}
                onClick={() => {
                  setEditingSupplier(null);
                  setSupplierFormData({
                    code: generateSeqId('NCC'),
                    name: '',
                    companyName: '',
                    serviceCategory: 'AV & Sân Khấu',
                    taxCode: '',
                    phone: '',
                    email: '',
                    address: '',
                    branchName: 'Chi nhánh TP.HCM',
                    contactPerson: '',
                    avgRating: 4.5,
                    status: 'ACTIVE'
                  });
                  setShowSupplierModal(true);
                }}
              >
                <Plus size={16} style={{ marginRight: 6 }} /> Thêm Nhà Cung Cấp Mới
              </button>
            </div>

            <div className="placard" style={{ padding: 0, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    <th style={{ padding: '12px 16px' }}>Mã & Tên NCC</th>
                    <th style={{ padding: '12px 16px' }}>Tên Pháp Nhân Công Ty</th>
                    <th style={{ padding: '12px 16px' }}>Chi Nhánh & Địa Chỉ</th>
                    <th style={{ padding: '12px 16px' }}>MST / Liên Hệ</th>
                    <th style={{ padding: '12px 16px' }}>Đánh Giá & Uy Tín</th>
                    <th style={{ padding: '12px 16px' }}>Trạng Thái</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map(s => (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)', fontSize: '0.85rem' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 800, color: 'var(--spotlight)', fontFamily: 'var(--font-mono)' }}>{s.code}</div>
                        <div style={{ fontWeight: 700, color: 'var(--text-headline)' }}>{s.name}</div>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#ddd' }}>
                        <div>{s.companyName}</div>
                        <span className="badge" style={{ fontSize: '0.7rem', marginTop: 4 }}>{s.serviceCategory}</span>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#aaa', fontSize: '0.8rem' }}>
                        <strong style={{ color: 'var(--text-headline)' }}>{s.branchName}</strong>
                        <div>{s.address}</div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.8rem' }}>
                        <div>MST: <strong style={{ color: 'var(--text-headline)' }}>{s.taxCode}</strong></div>
                        <div style={{ color: '#aaa' }}>{s.contactPerson} ({s.phone})</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ color: '#F59E0B', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Star size={14} fill="#F59E0B" /> {s.avgRating} / 5.0
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 700 }}>Độ tin cậy: {s.reliabilityScore}%</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {s.status === 'ACTIVE' ? (
                          <span className="badge success" style={{ fontSize: '0.72rem' }}>✓ Đang hoạt động</span>
                        ) : (
                          <span className="badge warning" style={{ fontSize: '0.72rem' }}>⏸ Đã ngưng dùng</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button 
                          className="btn outline" 
                          style={{ padding: '5px 10px', fontSize: '0.75rem', marginRight: 6 }}
                          onClick={() => {
                            setEditingSupplier(s);
                            setSupplierFormData(s);
                            setShowSupplierModal(true);
                          }}
                        >
                          <Edit size={13} style={{ marginRight: 4 }} /> Sửa
                        </button>
                        <button 
                          className="btn outline" 
                          style={{ padding: '5px 10px', fontSize: '0.75rem', borderColor: s.status === 'ACTIVE' ? '#EF4444' : '#10B981', color: s.status === 'ACTIVE' ? '#EF4444' : '#10B981' }}
                          onClick={() => {
                            const newStatus = s.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                            setSuppliers(suppliers.map(item => item.id === s.id ? { ...item, status: newStatus } : item));
                            alert(`Đã cập nhật trạng thái NCC ${s.name} thành: ${newStatus}`);
                          }}
                        >
                          {s.status === 'ACTIVE' ? 'Ngưng dùng' : 'Kích hoạt'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Khối danh mục điều kiện cài sẵn */}
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={20} color="var(--limelight)" /> Danh Mục Điều Kiện Giao Dịch Cài Sẵn (Preset Options)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 16, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                <h4 style={{ margin: '0 0 10px', color: 'var(--spotlight)', fontSize: '0.9rem' }}>🛡️ Tiêu Chuẩn Chất Lượng (Quality)</h4>
                {PRESET_CONDITIONS.quality.map(q => (
                  <div key={q.id} style={{ fontSize: '0.78rem', marginBottom: 8, paddingBottom: 6, borderBottom: '1px dashed rgba(255,255,255,0.06)' }}>
                    <strong style={{ color: 'var(--text-headline)' }}>[{q.id}] {q.label}</strong>
                    <div style={{ color: 'var(--text-muted)' }}>{q.desc}</div>
                  </div>
                ))}
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 16, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                <h4 style={{ margin: '0 0 10px', color: 'var(--limelight)', fontSize: '0.9rem' }}>📦 Quy Cách Đóng Gói (Packaging)</h4>
                {PRESET_CONDITIONS.packaging.map(p => (
                  <div key={p.id} style={{ fontSize: '0.78rem', marginBottom: 8, paddingBottom: 6, borderBottom: '1px dashed rgba(255,255,255,0.06)' }}>
                    <strong style={{ color: 'var(--text-headline)' }}>[{p.id}] {p.label}</strong>
                    <div style={{ color: 'var(--text-muted)' }}>{p.desc}</div>
                  </div>
                ))}
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 16, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                <h4 style={{ margin: '0 0 10px', color: '#10B981', fontSize: '0.9rem' }}>💳 Phương Thức Thanh Toán (Payment)</h4>
                {PRESET_CONDITIONS.paymentMethod.map(m => (
                  <div key={m.id} style={{ fontSize: '0.78rem', marginBottom: 8, paddingBottom: 6, borderBottom: '1px dashed rgba(255,255,255,0.06)' }}>
                    <strong style={{ color: 'var(--text-headline)' }}>[{m.id}] {m.label}</strong>
                    <div style={{ color: 'var(--text-muted)' }}>{m.desc}</div>
                  </div>
                ))}
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 16, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                <h4 style={{ margin: '0 0 10px', color: '#F59E0B', fontSize: '0.9rem' }}>🚚 Điều Kiện Giao Nhận (Delivery)</h4>
                {PRESET_CONDITIONS.deliveryCondition.map(d => (
                  <div key={d.id} style={{ fontSize: '0.78rem', marginBottom: 8, paddingBottom: 6, borderBottom: '1px dashed rgba(255,255,255,0.06)' }}>
                    <strong style={{ color: 'var(--text-headline)' }}>[{d.id}] {d.label}</strong>
                    <div style={{ color: 'var(--text-muted)' }}>{d.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          TAB 1: YÊU CẦU MUA HÀNG (PURCHASE REQUISITION - PR)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'PR' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileText size={20} color="var(--spotlight)" /> 1. Yêu Cầu Mua Hàng & Vật Tư (Purchase Requisition)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Nhân viên tổ chức lập yêu cầu mua sắm thiết bị, dịch vụ gắn liền với kế hoạch sự kiện.
                </p>
              </div>
            </div>

            <div className="placard" style={{ padding: 0, overflowX: 'auto', marginBottom: 20 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    <th style={{ padding: '12px 16px' }}>Số Yêu Cầu</th>
                    <th style={{ padding: '12px 16px' }}>Kế Hoạch Sự Kiện Gắn Liền</th>
                    <th style={{ padding: '12px 16px' }}>Lý Do Mua Sắm</th>
                    <th style={{ padding: '12px 16px' }}>Ngày Cần</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Dự Toán Tham Khảo</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao Tác Sinh Chứng Từ</th>
                  </tr>
                </thead>
                <tbody>
                  {prList.map(pr => (
                    <tr 
                      key={pr.prNumber} 
                      style={{ 
                        borderBottom: '1px solid var(--border-subtle)', 
                        background: selectedPr?.prNumber === pr.prNumber ? 'rgba(2, 132, 199, 0.05)' : 'transparent',
                        cursor: 'pointer' 
                      }}
                      onClick={() => setSelectedPr(pr)}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--spotlight)', fontFamily: 'var(--font-mono)' }}>
                        #{pr.prNumber}
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: '#fff' }}>
                        {pr.eventTitle}
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Người lập: {pr.createdByName}</div>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#ccc', fontSize: '0.84rem', maxWidth: 280 }}>
                        {pr.reason}
                      </td>
                      <td style={{ padding: '12px 16px', color: 'var(--limelight)', fontWeight: 700 }}>
                        {pr.requiredDate}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 800, color: 'var(--limelight)', fontSize: '0.95rem' }}>
                        {fmtMoney(pr.totalEstAmount)}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button 
                          className="btn" 
                          style={{ background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, fontSize: '0.78rem', padding: '6px 14px' }}
                          onClick={(e) => { e.stopPropagation(); handleCopyPrToRfq(pr); }}
                        >
                          <ArrowRight size={14} style={{ marginRight: 4 }} /> Chép Sang Hỏi Giá (RFQ)
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedPr && (
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 18, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
                <h4 style={{ margin: '0 0 12px', fontSize: '0.95rem', color: 'var(--spotlight)' }}>
                  📦 Chi Tiết Hạng Mục Của Yêu Cầu #{selectedPr.prNumber} — {selectedPr.eventTitle}
                </h4>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                      <th style={{ padding: '8px 12px' }}>Mã VT</th>
                      <th style={{ padding: '8px 12px' }}>Tên Hạng Mục</th>
                      <th style={{ padding: '8px 12px', textAlign: 'center' }}>ĐVT</th>
                      <th style={{ padding: '8px 12px', textAlign: 'center' }}>Số Lượng</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right' }}>Đơn Giá Dự Toán</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right' }}>Thành Tiền Dự Toán</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPr.items.map((it, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{it.itemCode}</td>
                        <td style={{ padding: '8px 12px', color: '#fff', fontWeight: 600 }}>{it.itemName}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>{it.unit}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 800 }}>{it.quantity}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: '#aaa' }}>{fmtMoney(it.estPrice)}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--limelight)', fontWeight: 800 }}>{fmtMoney(it.estTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          TAB 2: THƯ HỎI GIÁ (REQUEST FOR QUOTATION - RFQ)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'RFQ' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Send size={20} color="var(--spotlight)" /> 2. Thư Hỏi Giá & Theo Dõi Phản Hồi (Request for Quotation - RFQ)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Hạng mục được chép tự động từ PR. Chọn các thẻ Điều kiện và mời danh sách Nhà cung cấp từ danh mục.
                </p>
              </div>

              {selectedRfq && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button 
                    className="btn outline" 
                    style={{ fontSize: '0.8rem', padding: '6px 14px', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 700 }}
                    onClick={() => {
                      setPrintModalType('RFQ');
                      setPrintModalData(selectedRfq);
                    }}
                  >
                    <Printer size={15} style={{ marginRight: 6 }} /> In Thư Hỏi Giá (Kèm Mộc Đỏ)
                  </button>
                </div>
              )}
            </div>

            {selectedRfq && (
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 18, borderRadius: 12, border: '1px solid var(--border-subtle)', marginBottom: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, fontSize: '0.84rem' }}>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Số Thư Hỏi Giá</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--spotlight)', fontFamily: 'var(--font-mono)' }}>#{selectedRfq.rfqNumber}</div>
                    <div style={{ color: '#aaa', marginTop: 2 }}>Từ yêu cầu: <strong>#{selectedRfq.prNumber}</strong></div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Dự Án / Sự Kiện</div>
                    <div style={{ fontWeight: 800, color: 'var(--text-headline)' }}>{selectedRfq.eventTitle}</div>
                    <div style={{ color: '#aaa' }}>Người lập: {selectedRfq.createdByName}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Hạn Chót Nộp Báo Giá</div>
                    <div style={{ fontWeight: 800, color: '#EF4444', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={14} /> {selectedRfq.deadline}
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: '0.78rem' }}>
                  <div style={{ padding: 8, background: 'rgba(255,255,255,0.02)', borderRadius: 6 }}>
                    <div style={{ color: 'var(--text-muted)' }}>Chất lượng:</div>
                    <strong style={{ color: 'var(--spotlight)' }}>{PRESET_CONDITIONS.quality.find(q => q.id === selectedRfq.qualityConditionId)?.label}</strong>
                  </div>
                  <div style={{ padding: 8, background: 'rgba(255,255,255,0.02)', borderRadius: 6 }}>
                    <div style={{ color: 'var(--text-muted)' }}>Đóng gói:</div>
                    <strong style={{ color: 'var(--limelight)' }}>{PRESET_CONDITIONS.packaging.find(p => p.id === selectedRfq.packagingConditionId)?.label}</strong>
                  </div>
                  <div style={{ padding: 8, background: 'rgba(255,255,255,0.02)', borderRadius: 6 }}>
                    <div style={{ color: 'var(--text-muted)' }}>Thanh toán:</div>
                    <strong style={{ color: '#10B981' }}>{PRESET_CONDITIONS.paymentMethod.find(m => m.id === selectedRfq.paymentMethodConditionId)?.label}</strong>
                  </div>
                  <div style={{ padding: 8, background: 'rgba(255,255,255,0.02)', borderRadius: 6 }}>
                    <div style={{ color: 'var(--text-muted)' }}>Giao hàng:</div>
                    <strong style={{ color: '#F59E0B' }}>{PRESET_CONDITIONS.deliveryCondition.find(d => d.id === selectedRfq.deliveryConditionId)?.label}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* BẢNG THEO DÕI NHÀ CUNG CẤP CHƯA TRẢ LỜI */}
            <div style={{ marginBottom: 12 }}>
              <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Users size={16} color="var(--spotlight)" /> Danh Sách Nhà Cung Cấp Được Mời & Trạng Thái Phản Hồi
              </h4>
            </div>

            <div className="placard" style={{ padding: 0, overflowX: 'auto', marginBottom: 20 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    <th style={{ padding: '12px 16px' }}>Mã & Tên Nhà Cung Cấp</th>
                    <th style={{ padding: '12px 16px' }}>Người Liên Hệ & SĐT</th>
                    <th style={{ padding: '12px 16px' }}>Trạng Thái Phản Hồi</th>
                    <th style={{ padding: '12px 16px' }}>Số Báo Giá / Ngày Nộp</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao Tác Nghiệp Vụ</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedRfq?.invitedSuppliers.map((inv) => (
                    <tr key={inv.supplierId} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 800, color: 'var(--spotlight)' }}>{inv.supplierId}</div>
                        <div style={{ fontWeight: 700, color: 'var(--text-headline)' }}>{inv.name}</div>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#ccc' }}>
                        <div>{inv.contact}</div>
                        <div style={{ color: 'var(--spotlight)', fontSize: '0.8rem' }}>📞 {inv.phone}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {inv.status === 'SUBMITTED' ? (
                          <span className="badge success" style={{ fontSize: '0.72rem' }}>✓ Đã Nộp Báo Giá</span>
                        ) : (
                          <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
                            <span className="badge warning" style={{ fontSize: '0.72rem' }}>⏳ Chưa Trả Lời (Đã Gửi)</span>
                            <span style={{ fontSize: '0.72rem', color: '#F59E0B' }}>Cần gọi điện nhắc nhở</span>
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {inv.quoteNumber ? (
                          <div>
                            <strong style={{ color: 'var(--limelight)' }}>#{inv.quoteNumber}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Vào ngày {inv.responseDate}</div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Chưa có bản ghi báo giá</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        {inv.status === 'SUBMITTED' ? (
                          <button 
                            className="btn outline" 
                            style={{ fontSize: '0.76rem', padding: '5px 12px' }}
                            onClick={() => {
                              setActiveTab('QUOTATIONS');
                            }}
                          >
                            <Eye size={13} style={{ marginRight: 4 }} /> Xem Báo Giá
                          </button>
                        ) : (
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button 
                              className="btn outline" 
                              style={{ fontSize: '0.76rem', padding: '5px 10px', borderColor: '#F59E0B', color: '#F59E0B' }}
                              onClick={() => alert(`📞 Đã ghi nhận lịch sử cuộc gọi nhắc NCC: ${inv.name} (SĐT: ${inv.phone})`)}
                            >
                              📞 Gọi Nhắc
                            </button>
                            <button 
                              className="btn" 
                              style={{ background: '#10B981', color: '#fff', fontWeight: 800, fontSize: '0.76rem', padding: '5px 12px' }}
                              onClick={() => handleCopyRfqToQuotation(selectedRfq, inv.supplierId)}
                            >
                              <Plus size={13} style={{ marginRight: 4 }} /> Nhập Báo Giá Hộ
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <button 
                className="btn outline" 
                style={{ fontSize: '0.8rem' }}
                onClick={() => {
                  alert(`⏳ Đã gia hạn thời gian hỏi giá thêm 48 giờ cho RFQ #${selectedRfq.rfqNumber}!`);
                }}
              >
                <Clock size={14} style={{ marginRight: 6 }} /> Gia Hạn Thêm 48 Giờ
              </button>
              <button 
                className="btn outline" 
                style={{ fontSize: '0.8rem' }}
                onClick={() => {
                  alert(`➕ Mở danh mục NCC để mời thêm nhà cung cấp khác.`);
                }}
              >
                <Plus size={14} style={{ marginRight: 6 }} /> Mời Bổ Sung Nhà Cung Cấp
              </button>
              <button 
                className="btn" 
                style={{ background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, fontSize: '0.82rem', marginLeft: 'auto' }}
                onClick={() => setActiveTab('COMPARE')}
              >
                Chuyển Sang Bảng So Sánh Báo Giá <ArrowRight size={15} style={{ marginLeft: 6 }} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          TAB 3: BÁO GIÁ NHÀ CUNG CẤP (QUOTATIONS)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'QUOTATIONS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <DollarSign size={20} color="var(--spotlight)" /> 3. Báo Giá Từng Nhà Cung Cấp (Vendor Quotation)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Nhân viên tổ chức nhập hộ nhà cung cấp hoặc tải từ cổng portal của NCC. Mỗi NCC là một bản riêng.
                </p>
              </div>
              <button 
                className="btn" 
                style={{ background: 'var(--spotlight)', color: '#000', fontWeight: 800, fontSize: '0.82rem' }}
                onClick={() => setActiveTab('COMPARE')}
              >
                Mở Bảng So Sánh Báo Giá Ma Trận <ArrowRight size={14} style={{ marginLeft: 6 }} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 18 }}>
              {quotationList.map(q => (
                <div 
                  key={q.quoteNumber} 
                  className="panel"
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <div>
                        <span className="badge blue" style={{ fontSize: '0.72rem' }}>#{q.quoteNumber}</span>
                        <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '1.05rem', marginTop: 4 }}>{q.supplierName}</div>
                      </div>
                      <span className="badge success" style={{ fontSize: '0.7rem' }}>✓ {q.status}</span>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: '#aaa', marginBottom: 14 }}>
                      <div>Thuộc RFQ: <strong style={{ color: 'var(--spotlight)' }}>#{q.rfqNumber}</strong></div>
                      <div>MST: {q.supplierTaxCode} • Đại diện: {q.contactPerson}</div>
                      <div>Ngày nộp: {q.submittedDate}</div>
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.78rem', marginBottom: 14 }}>
                      <thead>
                        <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                          <th style={{ padding: '6px 8px' }}>Hạng mục</th>
                          <th style={{ padding: '6px 8px', textAlign: 'center' }}>SL</th>
                          <th style={{ padding: '6px 8px', textAlign: 'right' }}>Đơn giá</th>
                          <th style={{ padding: '6px 8px', textAlign: 'right' }}>Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody>
                        {q.items.map((it, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                            <td style={{ padding: '6px 8px', color: '#fff' }}>{it.itemName}</td>
                            <td style={{ padding: '6px 8px', textAlign: 'center' }}>{it.quantity}</td>
                            <td style={{ padding: '6px 8px', textAlign: 'right', color: '#aaa' }}>{fmtMoney(it.unitPrice)}</td>
                            <td style={{ padding: '6px 8px', textAlign: 'right', color: 'var(--limelight)', fontWeight: 700 }}>{fmtMoney(it.subtotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div style={{ background: 'rgba(0,0,0,0.2)', padding: 10, borderRadius: 8, fontSize: '0.75rem', color: '#ccc', marginBottom: 14, lineHeight: 1.5 }}>
                      <div>• Chất lượng: <strong>{q.qualityCommitment}</strong></div>
                      <div>• Thanh toán: <strong>{q.paymentTerms}</strong></div>
                      <div>• Giao hàng: <strong>{q.deliveryCondition}</strong></div>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Tổng cộng (+VAT 8%):</span>
                      <span style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--limelight)' }}>{fmtMoney(q.grandTotal)}</span>
                    </div>

                    <button 
                      className="btn outline" 
                      style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem' }}
                      onClick={() => setActiveTab('COMPARE')}
                    >
                      So Sánh Trên Bảng Tổng Hợp <ArrowRight size={14} style={{ marginLeft: 6 }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          TAB 4: SO SÁNH BÁO GIÁ (QUOTATION COMPARISON)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'COMPARE' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Layers size={20} color="var(--spotlight)" /> 4. Bảng So Sánh Báo Giá Ma Trận (Quotation Comparison)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Hệ thống tải toàn bộ báo giá theo số RFQ #{selectedRfq?.rfqNumber}. NCC chưa phản hồi vẫn hiển thị rõ ràng trên bảng.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button 
                  className="btn outline" 
                  style={{ fontSize: '0.8rem', padding: '6px 14px', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 700 }}
                  onClick={() => {
                    setPrintModalType('COMPARE');
                    setPrintModalData({ rfq: selectedRfq, quotes: quotationList });
                  }}
                >
                  <Printer size={15} style={{ marginRight: 6 }} /> In Bảng So Sánh Báo Giá
                </button>
              </div>
            </div>

            <div className="placard" style={{ padding: 0, overflowX: 'auto', marginBottom: 20 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)' }}>
                    <th style={{ padding: '14px 16px', width: '22%', color: 'var(--text-secondary)' }}>Tiêu Chí So Sánh</th>
                    <th style={{ padding: '14px 16px', width: '26%', background: 'rgba(2, 132, 199, 0.05)', borderLeft: '2px solid var(--spotlight)' }}>
                      <div style={{ fontWeight: 800, color: 'var(--spotlight)', fontSize: '0.95rem' }}>SoundPro Audio & Lighting</div>
                      <div style={{ fontSize: '0.72rem', color: '#aaa' }}>#BG-SP-001 • Đã nộp 22/10</div>
                      <span className="badge success" style={{ fontSize: '0.68rem', marginTop: 4 }}>⭐ KHUYÊN DÙNG (Tối ưu giá)</span>
                    </th>
                    <th style={{ padding: '14px 16px', width: '26%', background: 'rgba(255,255,255,0.01)', borderLeft: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '0.95rem' }}>Saigon Stage & Digital LED</div>
                      <div style={{ fontSize: '0.72rem', color: '#aaa' }}>#BG-LED-002 • Đã nộp 23/10</div>
                    </th>
                    <th style={{ padding: '14px 16px', width: '26%', background: 'rgba(245, 158, 11, 0.03)', borderLeft: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontWeight: 800, color: '#aaa', fontSize: '0.95rem' }}>Én Bạc Luxury Decoration</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Chưa có báo giá</div>
                      <span className="badge warning" style={{ fontSize: '0.68rem', marginTop: 4 }}>⏳ Chưa Trả Lời (Quá Hạn)</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600, color: '#ccc' }}>16 Loa Line Array D&B</td>
                    <td style={{ padding: '12px 16px', background: 'rgba(2, 132, 199, 0.02)', fontWeight: 700, color: '#fff' }}>
                      {fmtMoney(120000000)} <span style={{ fontSize: '0.75rem', color: '#aaa' }}>(7.5M/bộ)</span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#ddd' }}>
                      {fmtMoney(128000000)} <span style={{ fontSize: '0.75rem', color: '#aaa' }}>(8.0M/bộ)</span>
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontStyle: 'italic' }}>— Chưa báo giá —</td>
                  </tr>

                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600, color: '#ccc' }}>24 Đèn Moving Beam 230W</td>
                    <td style={{ padding: '12px 16px', background: 'rgba(2, 132, 199, 0.02)', fontWeight: 700, color: '#fff' }}>
                      {fmtMoney(43200000)} <span style={{ fontSize: '0.75rem', color: '#aaa' }}>(1.8M/cây)</span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#ddd' }}>
                      {fmtMoney(46800000)} <span style={{ fontSize: '0.75rem', color: '#aaa' }}>(1.95M/cây)</span>
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontStyle: 'italic' }}>— Chưa báo giá —</td>
                  </tr>

                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#fff' }}>Tổng Trước Thuế</td>
                    <td style={{ padding: '12px 16px', background: 'rgba(2, 132, 199, 0.02)', fontWeight: 800, color: 'var(--spotlight)' }}>
                      {fmtMoney(163200000)}
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: '#fff' }}>
                      {fmtMoney(174800000)}
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontStyle: 'italic' }}>—</td>
                  </tr>

                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>Thuế GTGT (VAT 8%)</td>
                    <td style={{ padding: '12px 16px', background: 'rgba(2, 132, 199, 0.02)', color: '#aaa' }}>{fmtMoney(13056000)}</td>
                    <td style={{ padding: '12px 16px', color: '#aaa' }}>{fmtMoney(13984000)}</td>
                    <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>—</td>
                  </tr>

                  <tr style={{ borderBottom: '2px solid var(--border-subtle)', background: 'rgba(255,255,255,0.03)' }}>
                    <td style={{ padding: '14px 16px', fontWeight: 900, color: '#fff', fontSize: '0.95rem' }}>TỔNG GIÁ TRỊ (GRAND TOTAL)</td>
                    <td style={{ padding: '14px 16px', background: 'rgba(2, 132, 199, 0.08)', fontWeight: 900, color: 'var(--limelight)', fontSize: '1.25rem' }}>
                      {fmtMoney(176256000)}
                      <div style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 700 }}>Tiết kiệm: 12.528.000 ₫</div>
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: 900, color: '#fff', fontSize: '1.15rem' }}>
                      {fmtMoney(188784000)}
                    </td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-muted)', fontStyle: 'italic' }}>— Chưa có dữ liệu —</td>
                  </tr>

                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 16px', color: '#aaa' }}>Uy Tín & Đánh Giá NCC</td>
                    <td style={{ padding: '12px 16px', background: 'rgba(2, 132, 199, 0.02)' }}>
                      <strong style={{ color: '#F59E0B' }}>⭐ 4.8 / 5.0</strong> (Độ tin cậy: 98%)
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <strong style={{ color: '#F59E0B' }}>⭐ 4.4 / 5.0</strong> (Độ tin cậy: 92%)
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>⭐ 4.6 / 5.0 (Độ tin cậy: 90%)</td>
                  </tr>

                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 16px', color: '#aaa' }}>Cam Kết Chất Lượng & Đóng Gói</td>
                    <td style={{ padding: '12px 16px', background: 'rgba(2, 132, 199, 0.02)', color: '#fff' }}>
                      <div>✓ Chuẩn ISO 9001/CO-CQ mới 100%</div>
                      <div>✓ Thùng Flight-case chống sốc</div>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#ddd' }}>
                      <div>✓ Chuẩn ISO 9001/CO-CQ mới 100%</div>
                      <div>✓ Thùng Flight-case chống sốc</div>
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>—</td>
                  </tr>

                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 16px', color: '#aaa' }}>Điều Kiện Thanh Toán</td>
                    <td style={{ padding: '12px 16px', background: 'rgba(2, 132, 199, 0.02)', color: 'var(--spotlight)', fontWeight: 700 }}>
                      Cọc 30% khi ký HĐ, 70% sau nghiệm thu 3 ngày
                    </td>
                    <td style={{ padding: '12px 16px', color: '#aaa' }}>
                      Cọc 50% trước tổng duyệt, 50% sau quyết toán 7 ngày
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>—</td>
                  </tr>

                  <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <td style={{ padding: '14px 16px', fontWeight: 800, color: 'var(--spotlight)' }}>Thao Tác Quyết Định:</td>
                    <td style={{ padding: '14px 16px', background: 'rgba(2, 132, 199, 0.08)' }}>
                      <button 
                        className="btn" 
                        style={{ width: '100%', justifyContent: 'center', background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 900, padding: '10px' }}
                        onClick={() => handleCreatePoFromComparison(selectedRfq, quotationList[0])}
                      >
                        <CheckCircle2 size={16} style={{ marginRight: 6 }} /> Chọn Phương Án SoundPro (Tạo PO)
                      </button>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <button 
                        className="btn outline" 
                        style={{ width: '100%', justifyContent: 'center', padding: '10px', fontSize: '0.8rem' }}
                        onClick={() => handleCreatePoFromComparison(selectedRfq, quotationList[1])}
                      >
                        Chọn Phương Án Saigon LED
                      </button>
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      <span className="badge warning">Không Thể Chọn (Chưa có giá)</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          TAB 5: ĐƠN MUA HÀNG (PURCHASE ORDER - PO)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'PO' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShoppingCart size={20} color="var(--spotlight)" /> 5. Đơn Mua Hàng & Phê Duyệt 2 Cấp (Purchase Order - PO)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Tự sinh từ báo giá chọn. Quy trình duyệt: Kế toán kiểm tra ngân sách trước ➔ Quản lý duyệt ➔ Cấm tự duyệt.
                </p>
              </div>

              {selectedPo && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button 
                    className="btn outline" 
                    style={{ fontSize: '0.8rem', padding: '6px 14px', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 700 }}
                    onClick={() => {
                      setPrintModalType('PO');
                      setPrintModalData(selectedPo);
                    }}
                  >
                    <Printer size={15} style={{ marginRight: 6 }} /> In Đơn Đặt Hàng PO (Kèm Mộc Đỏ)
                  </button>
                  {selectedPo.status === 'APPROVED' && (
                    <button 
                      className="btn" 
                      style={{ background: '#10B981', color: '#fff', fontWeight: 800, fontSize: '0.8rem', padding: '6px 14px' }}
                      onClick={() => handleCopyPoToGr(selectedPo)}
                    >
                      <Package size={15} style={{ marginRight: 6 }} /> Chép Sang Nhận Hàng (GR)
                    </button>
                  )}
                </div>
              )}
            </div>

            {selectedPo && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: 18, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, fontSize: '0.84rem', marginBottom: 16 }}>
                    <div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Số Đơn Đặt Hàng PO</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--spotlight)', fontFamily: 'var(--font-mono)' }}>#{selectedPo.poNumber}</div>
                      <div style={{ color: '#aaa', marginTop: 2 }}>Từ báo giá: <strong>#{selectedPo.quoteNumber}</strong></div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Nhà Cung Cấp Thụ Hưởng</div>
                      <div style={{ fontWeight: 800, color: 'var(--text-headline)' }}>{selectedPo.supplierName}</div>
                      <div style={{ color: '#aaa' }}>{selectedPo.branchName} • MST: {selectedPo.supplierTaxCode}</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Dự Án Sự Kiện</div>
                      <div style={{ fontWeight: 800, color: 'var(--text-headline)' }}>{selectedPo.eventTitle}</div>
                      <div style={{ color: '#aaa' }}>Người tạo: {selectedPo.createdByName}</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Tổng Giá Trị Đơn Hàng</div>
                      <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--limelight)' }}>{fmtMoney(selectedPo.grandTotal)}</div>
                      <div style={{ fontSize: '0.72rem', color: '#10B981' }}>Đã gồm thuế GTGT 8%</div>
                    </div>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem', marginBottom: 16 }}>
                    <thead>
                      <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                        <th style={{ padding: '8px 12px' }}>Mã VT</th>
                        <th style={{ padding: '8px 12px' }}>Tên Hàng Hóa / Thiết Bị</th>
                        <th style={{ padding: '8px 12px', textAlign: 'center' }}>ĐVT</th>
                        <th style={{ padding: '8px 12px', textAlign: 'center' }}>Số Lượng</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Đơn Giá</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Thành Tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPo.items.map((it, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                          <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{it.itemCode}</td>
                          <td style={{ padding: '8px 12px', color: '#fff', fontWeight: 600 }}>{it.itemName}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>{it.unit}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 800 }}>{it.quantity}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'right', color: '#aaa' }}>{fmtMoney(it.unitPrice)}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--limelight)', fontWeight: 800 }}>{fmtMoney(it.subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: 12, borderRadius: 8, fontSize: '0.8rem', color: '#ccc', marginBottom: 16 }}>
                    <div>• <strong>Điều khoản thanh toán:</strong> {selectedPo.paymentTerms}</div>
                    <div>• <strong>Điều kiện bàn giao:</strong> {selectedPo.deliveryCondition}</div>
                  </div>

                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 16 }}>
                    <h4 style={{ margin: '0 0 12px', fontSize: '0.92rem', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <ShieldCheck size={16} /> Quy Trình Phê Duyệt 2 Cấp & Kiểm Soát Ngân Sách
                    </h4>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div style={{ padding: 14, borderRadius: 10, background: selectedPo.accountantChecked ? 'rgba(16, 185, 129, 0.05)' : 'rgba(255,255,255,0.02)', border: selectedPo.accountantChecked ? '1px solid #10B981' : '1px solid var(--border-subtle)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <strong style={{ fontSize: '0.82rem', color: 'var(--text-headline)' }}>Cấp 1: Kế Toán Thẩm Định Ngân Sách</strong>
                          {selectedPo.accountantChecked ? (
                            <span className="badge success" style={{ fontSize: '0.7rem' }}>✓ Đạt Dự Toán</span>
                          ) : (
                            <span className="badge warning" style={{ fontSize: '0.7rem' }}>⏳ Chờ Thẩm Định</span>
                          )}
                        </div>
                        {selectedPo.accountantChecked ? (
                          <div style={{ fontSize: '0.78rem', color: '#aaa' }}>
                            <div>Kiểm tra bởi: <strong style={{ color: 'var(--text-headline)' }}>{selectedPo.accountantName}</strong> ({selectedPo.accountantCheckDate})</div>
                            <div style={{ color: '#10B981', marginTop: 4 }}>{selectedPo.accountantBudgetNote}</div>
                          </div>
                        ) : (
                          <div>
                            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '4px 0 10px' }}>
                              Kế toán đối soát hạn mức dự toán chi phí sự kiện trước khi chuyển Quản lý ký duyệt.
                            </p>
                            <button 
                              className="btn" 
                              style={{ fontSize: '0.78rem', padding: '6px 12px', background: '#10B981', color: '#fff', fontWeight: 800 }}
                              onClick={() => handleAccountantCheckBudget(selectedPo)}
                            >
                              <CheckCircle2 size={14} style={{ marginRight: 4 }} /> Xác Nhận Ngân Sách Hợp Lệ
                            </button>
                          </div>
                        )}
                      </div>

                      <div style={{ padding: 14, borderRadius: 10, background: selectedPo.managerApproved ? 'rgba(16, 185, 129, 0.05)' : (selectedPo.status === 'REJECTED' ? 'rgba(239, 68, 68, 0.05)' : 'rgba(255,255,255,0.02)'), border: selectedPo.managerApproved ? '1px solid #10B981' : (selectedPo.status === 'REJECTED' ? '1px solid #EF4444' : '1px solid var(--border-subtle)') }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <strong style={{ fontSize: '0.82rem', color: 'var(--text-headline)' }}>Cấp 2: Quản Lý Phê Duyệt PO</strong>
                          {selectedPo.managerApproved ? (
                            <span className="badge success" style={{ fontSize: '0.7rem' }}>✓ Đã Phê Duyệt</span>
                          ) : (selectedPo.status === 'REJECTED' ? (
                            <span className="badge error" style={{ fontSize: '0.7rem' }}>❌ Đã Trả Lại</span>
                          ) : (
                            <span className="badge warning" style={{ fontSize: '0.7rem' }}>⏳ Chờ Quản Lý Duyệt</span>
                          ))}
                        </div>
                        {selectedPo.managerApproved ? (
                          <div style={{ fontSize: '0.78rem', color: '#aaa' }}>
                            <div>Phê duyệt bởi: <strong style={{ color: 'var(--text-headline)' }}>{selectedPo.managerName}</strong> ({selectedPo.managerApproveDate})</div>
                            <div style={{ color: '#10B981', marginTop: 4 }}>Ý kiến: "{selectedPo.managerNote}"</div>
                          </div>
                        ) : (selectedPo.status === 'REJECTED' ? (
                          <div style={{ fontSize: '0.78rem', color: '#EF4444' }}>
                            Lý do trả lại: {selectedPo.managerNote}
                          </div>
                        ) : (
                          <div>
                            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '4px 0 10px' }}>
                              Yêu cầu Kế toán phải thẩm định trước. Người tạo ({selectedPo.createdByName}) không được tự duyệt.
                            </p>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <button 
                                className="btn" 
                                style={{ fontSize: '0.78rem', padding: '6px 12px', background: 'var(--spotlight)', color: '#000', fontWeight: 800, flex: 1, justifyContent: 'center' }}
                                disabled={!selectedPo.accountantChecked}
                                onClick={() => handleManagerApprovePo(selectedPo, true)}
                              >
                                <Check size={14} style={{ marginRight: 4 }} /> Phê Duyệt PO
                              </button>
                              <button 
                                className="btn outline" 
                                style={{ fontSize: '0.78rem', padding: '6px 12px', borderColor: '#EF4444', color: '#EF4444' }}
                                onClick={() => {
                                  const reason = prompt('Nhập lý do trả lại đơn mua hàng:');
                                  if (reason) handleManagerApprovePo(selectedPo, false, reason);
                                }}
                              >
                                <XCircle size={14} style={{ marginRight: 4 }} /> Trả Lại
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          TAB 6: NHẬN HÀNG & KIỂM ĐỊNH CHẤT LƯỢNG (GOODS RECEIPT - GR)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'GR' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Package size={20} color="var(--spotlight)" /> 6. Nhận Hàng & Biên Bản Kiểm Định QC (Goods Receipt - GR)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Nhân viên tổ chức chọn Nhà cung cấp và Số đơn mua hàng PO ➔ Bấm "Tìm" thì toàn bộ hạng mục tự động đổ xuống để kiểm đếm.
                </p>
              </div>

              {selectedGr && (
                <button 
                  className="btn" 
                  style={{ background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, fontSize: '0.8rem' }}
                  onClick={() => handleCopyGrToInvoice(selectedGr)}
                >
                  <FileText size={15} style={{ marginRight: 6 }} /> Chép Sang Hóa Đơn NCC
                </button>
              )}
            </div>

            <div style={{ background: 'rgba(255,255,255,0.02)', padding: 18, borderRadius: 12, border: '1px solid var(--border-subtle)', marginBottom: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'flex-end' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>1. Chọn Nhà Cung Cấp (Từ danh mục)</label>
                  <select 
                    className="form-control"
                    value={selectedGr?.supplierId || ''}
                    onChange={(e) => {
                      const sup = suppliers.find(s => s.id === e.target.value);
                      if (sup) {
                        setSelectedGr({ ...selectedGr, supplierId: sup.id, supplierName: sup.companyName });
                      }
                    }}
                  >
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>[{s.code}] {s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>2. Chọn Số Đơn Mua Hàng PO</label>
                  <select 
                    className="form-control"
                    value={selectedGr?.poNumber || ''}
                    onChange={(e) => {
                      const po = poList.find(p => p.poNumber === e.target.value);
                      if (po) {
                        setSelectedGr({
                          ...selectedGr,
                          poNumber: po.poNumber,
                          supplierId: po.supplierId,
                          supplierName: po.supplierName,
                          items: po.items.map(it => ({
                            itemCode: it.itemCode,
                            itemName: it.itemName,
                            unit: it.unit,
                            orderedQty: it.quantity,
                            receivedQty: it.quantity,
                            status: 'ĐỦ'
                          }))
                        });
                      }
                    }}
                  >
                    {poList.filter(p => p.status === 'APPROVED').map(p => (
                      <option key={p.poNumber} value={p.poNumber}>#{p.poNumber} — {p.supplierName} ({fmtMoney(p.grandTotal)})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <button 
                    className="btn outline" 
                    style={{ width: '100%', justifyContent: 'center', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 800 }}
                    onClick={() => {
                      alert('🔍 Đã tải toàn bộ danh mục vật tư của đơn mua hàng xuống bảng kiểm đếm!');
                    }}
                  >
                    <Search size={15} style={{ marginRight: 6 }} /> Tìm & Tải Hạng Mục Xuống
                  </button>
                </div>
              </div>
            </div>

            {selectedGr && (
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 18, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h4 style={{ margin: 0, fontSize: '0.95rem', color: 'var(--spotlight)' }}>
                    📦 Phiếu Nhận Hàng #{selectedGr.grNumber} — Theo Đơn #{selectedGr.poNumber}
                  </h4>
                  <span className="badge success">✓ QC PASS (Đạt Tiêu Chuẩn Nghiệm Thu)</span>
                </div>

                <div style={{ fontSize: '0.8rem', color: '#aaa', marginBottom: 14 }}>
                  Người nhận: <strong style={{ color: 'var(--text-headline)' }}>{selectedGr.receivedByName}</strong> • Người giao bên NCC: <strong style={{ color: 'var(--text-headline)' }}>{selectedGr.supplierDeliveryPerson}</strong> • Ngày nhận: {selectedGr.receivedDate}
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem', marginBottom: 14 }}>
                  <thead>
                    <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                      <th style={{ padding: '8px 12px' }}>Mã VT</th>
                      <th style={{ padding: '8px 12px' }}>Tên Thiết Bị / Vật Tư</th>
                      <th style={{ padding: '8px 12px', textAlign: 'center' }}>ĐVT</th>
                      <th style={{ padding: '8px 12px', textAlign: 'center' }}>Số Lượng PO</th>
                      <th style={{ padding: '8px 12px', textAlign: 'center' }}>Thực Nhận</th>
                      <th style={{ padding: '8px 12px', textAlign: 'center' }}>Tình Trạng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedGr.items.map((it, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{it.itemCode}</td>
                        <td style={{ padding: '8px 12px', color: '#fff', fontWeight: 600 }}>{it.itemName}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>{it.unit}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>{it.orderedQty}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center', color: '#10B981', fontWeight: 900 }}>{it.receivedQty}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                          <span className="badge success" style={{ fontSize: '0.7rem' }}>✓ ĐỦ & NGUYÊN SEAL</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div style={{ background: 'rgba(0,0,0,0.2)', padding: 10, borderRadius: 8, fontSize: '0.8rem', color: '#ccc' }}>
                  <strong>Ghi chú kiểm định QC:</strong> {selectedGr.qcNotes}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          TAB 7: HÓA ĐƠN NHÀ CUNG CẤP (VENDOR INVOICE)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'INVOICE' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Receipt size={20} color="var(--spotlight)" /> 7. Hóa Đơn Nhà Cung Cấp & Đối Soát 3 Chiều (Vendor Invoice)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Kế toán nhập hóa đơn đỏ GTGT điện tử từ NCC, đối soát tự động khớp với PO và phiếu nhận hàng GR trước khi thanh toán.
                </p>
              </div>

              {selectedInvoice && (
                <button 
                  className="btn" 
                  style={{ background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, fontSize: '0.8rem' }}
                  onClick={() => handleCopyInvoiceToPayReq(selectedInvoice)}
                >
                  <CreditCard size={15} style={{ marginRight: 6 }} /> Chép Sang Đề Nghị Thanh Toán
                </button>
              )}
            </div>

            <div className="placard" style={{ padding: 0, overflowX: 'auto', marginBottom: 20 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    <th style={{ padding: '12px 16px' }}>Số Hóa Đơn</th>
                    <th style={{ padding: '12px 16px' }}>Nhà Cung Cấp / MST</th>
                    <th style={{ padding: '12px 16px' }}>Đối Soát PO & GR</th>
                    <th style={{ padding: '12px 16px' }}>Ngày Hóa Đơn</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Tổng Tiền Thanh Toán</th>
                    <th style={{ padding: '12px 16px' }}>Trạng Thái Đối Soát</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {invoiceList.map(inv => (
                    <tr 
                      key={inv.invNumber}
                      style={{ 
                        borderBottom: '1px solid var(--border-subtle)',
                        background: selectedInvoice?.invNumber === inv.invNumber ? 'rgba(2, 132, 199, 0.05)' : 'transparent',
                        cursor: 'pointer'
                      }}
                      onClick={() => setSelectedInvoice(inv)}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--spotlight)', fontFamily: 'var(--font-mono)' }}>
                        #{inv.invNumber}
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Mẫu: {inv.templateCode}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-headline)' }}>{inv.supplierName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#aaa' }}>MST: {inv.supplierTaxCode}</div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.8rem' }}>
                        <div>Đơn hàng: <strong style={{ color: 'var(--spotlight)' }}>#{inv.poNumber}</strong></div>
                        <div>Phiếu nhận: <strong style={{ color: '#10B981' }}>#{inv.grNumber}</strong></div>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#ccc' }}>
                        {inv.invoiceDate}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 900, color: 'var(--limelight)', fontSize: '1rem' }}>
                        {fmtMoney(inv.totalAmount)}
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>VAT 8%: {fmtMoney(inv.vatAmount)}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className="badge success" style={{ fontSize: '0.72rem' }}>✓ ĐỐI SOÁT 3 CHIỀU KHỚP</span>
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button 
                          className="btn" 
                          style={{ fontSize: '0.75rem', padding: '6px 12px', background: '#10B981', color: '#fff', fontWeight: 800 }}
                          onClick={(e) => { e.stopPropagation(); handleCopyInvoiceToPayReq(inv); }}
                        >
                          <CreditCard size={13} style={{ marginRight: 4 }} /> Lập ĐNTT
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          TAB 8: ĐỀ NGHỊ THANH TOÁN (PAYMENT REQUEST)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'PAYMENT' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel" style={{ padding: 24, borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Wallet size={20} color="var(--spotlight)" /> 8. Đề Nghị Thanh Toán & Lệnh Chi (Payment Request)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Kế toán chọn NCC, bấm "Lấy hóa đơn" để tải công nợ còn lại. Quản lý duyệt ➔ Kế toán xuất ủy nhiệm chi / tiền mặt.
                </p>
              </div>

              {selectedPayReq && (
                <button 
                  className="btn outline" 
                  style={{ fontSize: '0.8rem', padding: '6px 14px', borderColor: 'var(--spotlight)', color: 'var(--spotlight)', fontWeight: 700 }}
                  onClick={() => {
                    setPrintModalType('PAYMENT');
                    setPrintModalData(selectedPayReq);
                  }}
                >
                  <Printer size={15} style={{ marginRight: 6 }} /> In Giấy Đề Nghị Thanh Toán & Phiếu Chi
                </button>
              )}
            </div>

            {selectedPayReq && (
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 18, borderRadius: 12, border: '1px solid var(--border-subtle)', marginBottom: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, fontSize: '0.84rem', marginBottom: 16 }}>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Số Đề Nghị Thanh Toán</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--spotlight)', fontFamily: 'var(--font-mono)' }}>#{selectedPayReq.payReqNumber}</div>
                    <div style={{ color: '#aaa', marginTop: 2 }}>Từ HĐ: <strong>#{selectedPayReq.invNumber}</strong></div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Đơn Vị Thụ Hưởng (NCC)</div>
                    <div style={{ fontWeight: 800, color: 'var(--text-headline)' }}>{selectedPayReq.supplierName}</div>
                    <div style={{ color: 'var(--spotlight)', fontSize: '0.8rem' }}>{selectedPayReq.bankAccount}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Số Tiền Đề Nghị Chi</div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--limelight)' }}>{fmtMoney(selectedPayReq.requestAmount)}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{selectedPayReq.installmentType}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Công Nợ Còn Lại</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#F59E0B' }}>{fmtMoney(selectedPayReq.remainingDebt)}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Tổng HĐ: {fmtMoney(selectedPayReq.totalInvoiceAmount)}</div>
                  </div>
                </div>

                <div style={{ background: 'rgba(0,0,0,0.2)', padding: 12, borderRadius: 8, fontSize: '0.8rem', color: '#ccc', marginBottom: 16 }}>
                  <div>• <strong>Lý do chi:</strong> {selectedPayReq.reason}</div>
                  <div>• <strong>Người lập đề nghị:</strong> {selectedPayReq.createdByName} (Ngày {selectedPayReq.createdDate})</div>
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div style={{ padding: 14, borderRadius: 10, background: selectedPayReq.managerApproved ? 'rgba(16, 185, 129, 0.05)' : 'rgba(255,255,255,0.02)', border: selectedPayReq.managerApproved ? '1px solid #10B981' : '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <strong style={{ fontSize: '0.82rem', color: 'var(--text-headline)' }}>1. Quản Lý Phê Duyệt Chi</strong>
                        {selectedPayReq.managerApproved ? (
                          <span className="badge success" style={{ fontSize: '0.7rem' }}>✓ Đã Duyệt Lệnh Chi</span>
                        ) : (
                          <span className="badge warning" style={{ fontSize: '0.7rem' }}>⏳ Chờ Quản Lý Duyệt</span>
                        )}
                      </div>
                      {selectedPayReq.managerApproved ? (
                        <div style={{ fontSize: '0.78rem', color: '#aaa' }}>
                          <div>Phê duyệt bởi: <strong style={{ color: 'var(--text-headline)' }}>{selectedPayReq.managerName}</strong> ({selectedPayReq.managerApproveDate})</div>
                          <div style={{ color: '#10B981', marginTop: 4 }}>Ý kiến: "{selectedPayReq.managerNote}"</div>
                        </div>
                      ) : (
                        <div>
                          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '4px 0 10px' }}>
                            Quản lý thẩm định và ký duyệt lệnh chi tiền cho nhà cung cấp.
                          </p>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button 
                              className="btn" 
                              style={{ fontSize: '0.78rem', padding: '6px 14px', background: 'var(--spotlight)', color: '#000', fontWeight: 800 }}
                              onClick={() => handleManagerApprovePayReq(selectedPayReq, true)}
                            >
                              <CheckCircle2 size={14} style={{ marginRight: 4 }} /> Phê Duyệt Lệnh Chi
                            </button>
                            <button 
                              className="btn outline" 
                              style={{ fontSize: '0.78rem', padding: '6px 12px', borderColor: '#EF4444', color: '#EF4444' }}
                              onClick={() => handleManagerApprovePayReq(selectedPayReq, false)}
                            >
                              Trả Lại
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{ padding: 14, borderRadius: 10, background: selectedPayReq.status === 'PAID' ? 'rgba(16, 185, 129, 0.05)' : 'rgba(255,255,255,0.02)', border: selectedPayReq.status === 'PAID' ? '1px solid #10B981' : '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <strong style={{ fontSize: '0.82rem', color: 'var(--text-headline)' }}>2. Kế Toán Thực Hiện Lệnh Chi</strong>
                        {selectedPayReq.status === 'PAID' ? (
                          <span className="badge success" style={{ fontSize: '0.7rem' }}>✓ ĐÃ CHI TIỀN (PAID)</span>
                        ) : (
                          <span className="badge warning" style={{ fontSize: '0.7rem' }}>⏳ Chờ Quản Lý Duyệt Xong</span>
                        )}
                      </div>
                      {selectedPayReq.status === 'PAID' ? (
                        <div style={{ fontSize: '0.78rem', color: '#aaa' }}>
                          <div>Thực hiện chi bởi: <strong style={{ color: 'var(--text-headline)' }}>{selectedPayReq.paidByName}</strong> ({selectedPayReq.paidDate})</div>
                          <div style={{ color: 'var(--spotlight)', marginTop: 4 }}>Mã GD Ngân hàng: <strong>{selectedPayReq.bankRefNo}</strong> (UNC MB Bank)</div>
                        </div>
                      ) : (
                        <div>
                          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '4px 0 10px' }}>
                            Chỉ chi tiền sau khi Quản lý đã ký duyệt chính thức.
                          </p>
                          <button 
                            className="btn" 
                            style={{ fontSize: '0.78rem', padding: '6px 14px', background: '#10B981', color: '#fff', fontWeight: 800 }}
                            disabled={!selectedPayReq.managerApproved}
                            onClick={() => handleAccountantExecutePay(selectedPayReq)}
                          >
                            <CreditCard size={14} style={{ marginRight: 4 }} /> Xuất Phiếu Chi & Xác Nhận Đã Chi Tiền
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          MODAL THÊM / SỬA NHÀ CUNG CẤP (QUẢN TRỊ KINH DOANH)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {showSupplierModal && (
        <div className="modal-overlay" onClick={() => setShowSupplierModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 620, maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 16px', color: 'var(--text-headline)', fontSize: '1.2rem', fontWeight: 900 }}>
              {editingSupplier ? '📝 Cập Nhật Hồ Sơ Nhà Cung Cấp' : '➕ Thêm Nhà Cung Cấp Vào Danh Mục (Master Data)'}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Mã NCC</label>
                <input 
                  className="form-control"
                  value={supplierFormData.code}
                  onChange={e => setSupplierFormData({ ...supplierFormData, code: e.target.value })}
                  placeholder="VD: NCC-SP01"
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Tên Rút Gọn NCC</label>
                <input 
                  className="form-control"
                  value={supplierFormData.name}
                  onChange={e => setSupplierFormData({ ...supplierFormData, name: e.target.value })}
                  placeholder="VD: Âm Thanh SoundPro"
                />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Tên Pháp Nhân Công Ty (Xuất HĐ)</label>
              <input 
                className="form-control"
                value={supplierFormData.companyName}
                onChange={e => setSupplierFormData({ ...supplierFormData, companyName: e.target.value })}
                placeholder="VD: Công ty TNHH Âm Thanh Ánh Sáng SoundPro"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Mã Số Thuế (MST)</label>
                <input 
                  className="form-control"
                  value={supplierFormData.taxCode}
                  onChange={e => setSupplierFormData({ ...supplierFormData, taxCode: e.target.value })}
                  placeholder="VD: 0314889901"
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Lĩnh Vực Dịch Vụ</label>
                <select 
                  className="form-control"
                  value={supplierFormData.serviceCategory}
                  onChange={e => setSupplierFormData({ ...supplierFormData, serviceCategory: e.target.value })}
                >
                  <option value="AV & Sân Khấu">AV & Sân Khấu</option>
                  <option value="Màn Hình LED & Ánh Sáng">Màn Hình LED & Ánh Sáng</option>
                  <option value="F&B & Tiệc Teabreak">F&B & Tiệc Teabreak</option>
                  <option value="Trang Trí & Photobooth">Trang Trí & Photobooth</option>
                  <option value="Bảo Vệ & An Ninh">Bảo Vệ & An Ninh</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Số Điện Thoại</label>
                <input 
                  className="form-control"
                  value={supplierFormData.phone}
                  onChange={e => setSupplierFormData({ ...supplierFormData, phone: e.target.value })}
                  placeholder="0903 111 222"
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Email</label>
                <input 
                  className="form-control"
                  value={supplierFormData.email}
                  onChange={e => setSupplierFormData({ ...supplierFormData, email: e.target.value })}
                  placeholder="supplier@soundpro.vn"
                />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Chi Nhánh Phụ Trách</label>
              <input 
                className="form-control"
                value={supplierFormData.branchName}
                onChange={e => setSupplierFormData({ ...supplierFormData, branchName: e.target.value })}
                placeholder="VD: Chi nhánh Quận 1 (Kho thiết bị trung tâm)"
              />
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Địa Chỉ Trụ Sở</label>
              <input 
                className="form-control"
                value={supplierFormData.address}
                onChange={e => setSupplierFormData({ ...supplierFormData, address: e.target.value })}
                placeholder="128 Điện Biên Phủ, P. Đa Kao, Quận 1, TP.HCM"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Người Liên Hệ</label>
                <input 
                  className="form-control"
                  value={supplierFormData.contactPerson}
                  onChange={e => setSupplierFormData({ ...supplierFormData, contactPerson: e.target.value })}
                  placeholder="Lê Hoàng Sound (Trưởng phòng KT)"
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Trạng Thái Hoạt Động</label>
                <select 
                  className="form-control"
                  value={supplierFormData.status}
                  onChange={e => setSupplierFormData({ ...supplierFormData, status: e.target.value })}
                >
                  <option value="ACTIVE">ACTIVE (Đang hoạt động)</option>
                  <option value="SUSPENDED">SUSPENDED (Ngưng sử dụng)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                className="btn" 
                style={{ flex: 1, justifyContent: 'center', background: 'var(--spotlight)', color: '#000', fontWeight: 800 }}
                onClick={() => {
                  if (!supplierFormData.name || !supplierFormData.companyName) {
                    alert('Vui lòng nhập đầy đủ tên nhà cung cấp!');
                    return;
                  }
                  if (editingSupplier) {
                    setSuppliers(suppliers.map(s => s.id === editingSupplier.id ? { ...s, ...supplierFormData } : s));
                    alert('✅ Đã cập nhật thành công nhà cung cấp!');
                  } else {
                    const newSup = {
                      id: generateSeqId('NCC'),
                      reliabilityScore: 95,
                      avgRating: 4.5,
                      ...supplierFormData
                    };
                    setSuppliers([...suppliers, newSup]);
                    alert('✅ Đã thêm nhà cung cấp mới vào danh mục Master Data!');
                  }
                  setShowSupplierModal(false);
                }}
              >
                Lưu Nhà Cung Cấp
              </button>
              <button 
                className="btn outline" 
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setShowSupplierModal(false)}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          MODAL XEM & IN VĂN BẢN CHÍNH THỨC (PRINT VIEW MODAL)
          ═══════════════════════════════════════════════════════════════════════════ */}
      {printModalType && (
        <div className="modal-overlay" onClick={() => setPrintModalType(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: 750, maxHeight: '90vh', overflowY: 'auto', background: '#fff', color: '#000', padding: 32, fontFamily: "'Times New Roman', serif" }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: 14, marginBottom: 20 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: '13px', textTransform: 'uppercase' }}>CÔNG TY CỔ PHẦN CÔNG NGHỆ LUMINA EMS</div>
                <div style={{ fontSize: '11px', color: '#333' }}>Ban Tổ Chức Sự Kiện & Quản Lý Mua Sắm</div>
                <div style={{ fontSize: '10px', color: '#555' }}>Số: {printModalType === 'RFQ' ? printModalData?.rfqNumber : (printModalType === 'PO' ? printModalData?.poNumber : 'DNTT-2026-88')} / LMN-P2P</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 900, fontSize: '12px', textTransform: 'uppercase' }}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                <div style={{ fontSize: '11px', fontWeight: 'bold' }}>Độc lập – Tự do – Hạnh phúc</div>
                <div style={{ fontSize: '11px', margin: '2px 0' }}>──────────</div>
                <div style={{ fontSize: '10px', fontStyle: 'italic', color: '#444' }}>TP. Hồ Chí Minh, ngày 25 tháng 10 năm 2026</div>
              </div>
            </div>

            {printModalType === 'RFQ' && (
              <>
                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                  <h2 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: 900, textTransform: 'uppercase', color: '#b91c1c' }}>
                    THƯ MỜI CHÀO GIÁ CẠNH TRANH (RFQ)
                  </h2>
                  <div style={{ fontSize: '12px', fontStyle: 'italic' }}>
                    V/v: Cung cấp thiết bị âm thanh, ánh sáng & dịch vụ cho {printModalData?.eventTitle}
                  </div>
                </div>

                <div style={{ fontSize: '12px', lineHeight: 1.6, marginBottom: 16 }}>
                  <div><strong>Kính gửi:</strong> Các Quý Đối tác & Nhà Cung Cấp trong Danh mục Lumina EMS</div>
                  <div>Ban Tổ chức sự kiện Lumina EMS trân trọng kính mời Quý Công ty tham gia nộp hồ sơ báo giá cạnh tranh cho gói mua sắm sau:</div>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '11px', marginBottom: 16, border: '1px solid #000' }}>
                  <thead>
                    <tr style={{ background: '#f3f4f6', borderBottom: '1px solid #000' }}>
                      <th style={{ padding: '6px 8px', borderRight: '1px solid #000' }}>STT</th>
                      <th style={{ padding: '6px 8px', borderRight: '1px solid #000' }}>Tên Hạng Mục Hàng Hóa</th>
                      <th style={{ padding: '6px 8px', borderRight: '1px solid #000', textAlign: 'center' }}>ĐVT</th>
                      <th style={{ padding: '6px 8px', textAlign: 'center' }}>Số Lượng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(printModalData?.items || []).map((it, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #ccc' }}>
                        <td style={{ padding: '6px 8px', borderRight: '1px solid #000', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: '6px 8px', borderRight: '1px solid #000', fontWeight: 'bold' }}>{it.itemName}</td>
                        <td style={{ padding: '6px 8px', borderRight: '1px solid #000', textAlign: 'center' }}>{it.unit}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 'bold' }}>{it.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div style={{ fontSize: '11px', lineHeight: 1.6, marginBottom: 24, background: '#f9fafb', padding: 10, border: '1px dashed #666' }}>
                  <div>• <strong>Hạn chót nộp báo giá:</strong> {printModalData?.deadline}</div>
                  <div>• <strong>Tiêu chuẩn chất lượng:</strong> Chuẩn ISO 9001/CO-CQ chính hãng mới 100%, bảo hành tại chỗ.</div>
                  <div>• <strong>Địa điểm bàn giao:</strong> Bàn giao hoàn chỉnh tại sự kiện trước giờ G 12 tiếng.</div>
                </div>
              </>
            )}

            {printModalType === 'PO' && (
              <>
                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                  <h2 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: 900, textTransform: 'uppercase', color: '#1e3a8a' }}>
                    ĐƠN ĐẶT HÀNG MUA SẮM (PURCHASE ORDER)
                  </h2>
                  <div style={{ fontSize: '12px', fontStyle: 'italic' }}>
                    Số: #{printModalData?.poNumber} • Căn cứ theo Báo giá #{printModalData?.quoteNumber}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, fontSize: '11px', lineHeight: 1.6, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontWeight: 'bold', textTransform: 'uppercase' }}>Bên Mua (Lumina EMS):</div>
                    <div>Công ty Cổ phần Công nghệ Lumina EMS</div>
                    <div>MST: 0317898989 • ĐT: 028.3888.9999</div>
                    <div>Đại diện: Lê Hoàng Nam (General Manager)</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 'bold', textTransform: 'uppercase' }}>Bên Bán (Nhà Cung Cấp):</div>
                    <div>{printModalData?.supplierName}</div>
                    <div>MST: {printModalData?.supplierTaxCode}</div>
                    <div>Địa chỉ: {printModalData?.supplierAddress}</div>
                  </div>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '11px', marginBottom: 16, border: '1px solid #000' }}>
                  <thead>
                    <tr style={{ background: '#f3f4f6', borderBottom: '1px solid #000' }}>
                      <th style={{ padding: '6px 8px', borderRight: '1px solid #000' }}>STT</th>
                      <th style={{ padding: '6px 8px', borderRight: '1px solid #000' }}>Tên Thiết Bị</th>
                      <th style={{ padding: '6px 8px', borderRight: '1px solid #000', textAlign: 'center' }}>SL</th>
                      <th style={{ padding: '6px 8px', borderRight: '1px solid #000', textAlign: 'right' }}>Đơn Giá</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right' }}>Thành Tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(printModalData?.items || []).map((it, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #ccc' }}>
                        <td style={{ padding: '6px 8px', borderRight: '1px solid #000', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: '6px 8px', borderRight: '1px solid #000', fontWeight: 'bold' }}>{it.itemName}</td>
                        <td style={{ padding: '6px 8px', borderRight: '1px solid #000', textAlign: 'center' }}>{it.quantity}</td>
                        <td style={{ padding: '6px 8px', borderRight: '1px solid #000', textAlign: 'right' }}>{fmtMoney(it.unitPrice)}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 'bold' }}>{fmtMoney(it.subtotal)}</td>
                      </tr>
                    ))}
                    <tr style={{ fontWeight: 'bold', background: '#f9fafb' }}>
                      <td colSpan={4} style={{ padding: '6px 8px', textAlign: 'right', borderRight: '1px solid #000' }}>TỔNG CỘNG ĐÃ GỒM VAT 8%:</td>
                      <td style={{ padding: '6px 8px', textAlign: 'right', color: '#b91c1c', fontSize: '12px' }}>{fmtMoney(printModalData?.grandTotal)}</td>
                    </tr>
                  </tbody>
                </table>
              </>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 24, paddingTop: 10 }}>
              <div style={{ textAlign: 'center', width: '45%' }}>
                <div style={{ fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase' }}>ĐẠI DIỆN BÊN BÁN (NCC)</div>
                <div style={{ fontSize: '10px', fontStyle: 'italic', marginBottom: 40 }}>(Ký, ghi rõ họ tên và đóng dấu)</div>
                <div style={{ fontWeight: 'bold', fontSize: '11px' }}>{printModalData?.contactPerson || 'Đại diện Nhà Cung Cấp'}</div>
              </div>

              <div style={{ textAlign: 'center', width: '45%' }}>
                <div style={{ fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase' }}>ĐẠI DIỆN BÊN MUA (LUMINA EMS)</div>
                <div style={{ fontSize: '10px', fontStyle: 'italic', marginBottom: 10 }}>(Đã thẩm định ngân sách & ký số)</div>
                <CorporateRedSealMini />
              </div>
            </div>

            <div style={{ marginTop: 24, textAlign: 'center', borderTop: '1px solid #eee', paddingTop: 16 }}>
              <button 
                className="btn" 
                style={{ background: '#000', color: '#fff', fontWeight: 'bold', padding: '8px 24px' }}
                onClick={() => window.print()}
              >
                🖨️ Xuất Lệnh In Ra Giấy / Lưu File PDF
              </button>
              <button 
                className="btn outline" 
                style={{ marginLeft: 12, padding: '8px 18px', color: '#000', borderColor: '#ccc' }}
                onClick={() => setPrintModalType(null)}
              >
                Đóng Lại
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
