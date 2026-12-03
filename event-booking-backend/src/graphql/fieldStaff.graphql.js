const User = require('../models/User');
const CaLam = require('../models/CaLam');
const DiemDanhKhuonMat = require('../models/DiemDanhKhuonMat');
const BangCong = require('../models/BangCong');
const DeNghiChiTienCong = require('../models/DeNghiChiTienCong');
const Event = require('../models/Event');
const BudgetLine = require('../models/BudgetLine');
const Notification = require('../models/Notification');
const attendanceService = require('../services/attendance.service');
const bcrypt = require('bcrypt');

// Tính khoảng cách Euclidean giữa 2 vector khuôn mặt 128 chiều
function euclideanDistance(v1, v2) {
  if (!v1 || !v2 || !Array.isArray(v1) || !Array.isArray(v2) || v1.length !== v2.length) {
    return Infinity;
  }
  let sum = 0;
  for (let i = 0; i < v1.length; i++) {
    const diff = v1[i] - v2[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

// Bảng nhãn tiếng Việt cho các vị trí nhân viên hiện trường
const VI_TRI_LABELS = {
  ky_thuat_am_thanh: 'Kỹ thuật âm thanh',
  ky_thuat_anh_sang: 'Kỹ thuật ánh sáng',
  dung_san_khau: 'Dựng sân khấu & LED',
  soat_ve: 'Soát vé & Check-in',
  an_ninh: 'An ninh & Trật tự',
  hau_dai: 'Hậu đài & Tiếp đón'
};

const TRANG_THAI_CA_LABELS = {
  nhap: 'Nháp',
  cho_phan_hoi: 'Chờ phản hồi',
  da_moi: 'Chờ phản hồi',
  da_nhan: 'Đã nhận',
  chua_bat_dau: 'Chưa bắt đầu',
  dang_lam: 'Đang làm',
  cho_xac_nhan: 'Chờ xác nhận',
  hoan_thanh: 'Hoàn thành',
  can_lam_lai: 'Cần làm lại',
  tu_choi: 'Từ chối',
  qua_han: 'Quá hạn',
  da_huy: 'Đã hủy'
};

const TRANG_THAI_BANG_CONG_LABELS = {
  CHO_XAC_NHAN: 'Chờ xác nhận',
  DA_XAC_NHAN: 'Đã xác nhận',
  DA_KHOA: 'Đã khóa quyết toán'
};

const TRANG_THAI_DE_NGHI_LABELS = {
  CHO_DUYET: 'Chờ quản lý duyệt',
  DA_DUYET: 'Quản lý đã duyệt',
  DA_CHI: 'Kế toán đã chi tiền',
  TU_CHOI: 'Bị từ chối'
};

const fieldStaffTypeDefs = `
  extend type User {
    name: String
    loaiHopDong: String
    viTri: [String]
    trangThai: String
    lyDoKhoa: String
    daDoiMatKhau: Boolean
    daDangKyKhuonMat: Boolean
    khuonMatDaDuyet: Boolean
    tenNguoiDuyetKhuonMat: String
    ngayDuyetKhuonMat: String
    daKyHopDongKhung: Boolean
    daXemHuongDanAnToan: Boolean
    daDongYSuDung: Boolean
    ngayDongY: String
    ngayHetHanHopDong: String
  }

  type BaoCaoHoanThanh {
    noiDung: String
    ketQua: String
    ghiChuSuCo: String
    tepDinhKem: [String]
    soLuongSoatVe: Int
    nguoiNop: User
    gioNop: String
  }

  type XacNhanBaoCao {
    nguoiXacNhan: User
    gioXacNhan: String
    nhanXet: String
    danhGia: Int
  }

  input BaoCaoHoanThanhInput {
    noiDung: String!
    ketQua: String
    ghiChuSuCo: String
    tepDinhKem: [String]
    soLuongSoatVe: Int
  }

  type ShiftEvaluation {
    diemDanhGia: Int
    nhanXet: String
    moiLai: Boolean
    nguoiDanhGia: User
    ngayDanhGia: String
  }

  type CaLam {
    id: ID!
    suKien: Event
    nhanVien: User
    viTri: String!
    viTriLabel: String
    gioVao: String!
    gioRa: String!
    khuVuc: String
    cong: String
    donGia: Float
    trangThai: String!
    trangThaiLabel: String
    assignmentStatus: String
    taskStatus: String
    hanTraLoi: String
    lyDoTuChoi: String
    lyDoHuy: String
    phanCongBoi: User
    baoCaoHoanThanh: BaoCaoHoanThanh
    xacNhanBaoCao: XacNhanBaoCao
    lyDoTraLai: String
    gioTraLai: String
    danhGiaSauCa: ShiftEvaluation
    createdAt: String
    updatedAt: String
  }

  type DiemDanhKhuonMat {
    id: ID!
    caLam: CaLam
    nhanVien: User
    suKien: Event
    loai: String!
    thoiGian: String!
    viTriDiemDanh: String
    viTriGPS: String
    khoangCachGPS: Float
    khuonMatKhop: Boolean
    khoangCachKhuonMat: Float
    doTinCay: Float
    flags: [String]
    xacNhanTay: Boolean
    lyDoXacNhanTay: String
    nguoiXacNhan: User
    createdAt: String
  }

  type LichSuDieuChinhCong {
    gioCu: Float
    gioMoi: Float
    lyDo: String
    nguoiSua: User
    ngaySua: String
  }

  type ChiTietCong {
    nhanVien: User
    viTri: String
    viTriLabel: String
    soGioLam: Float
    donGiaTheoGio: Float
    thanhTien: Float
    soCaHoanThanh: Int
    ghiChu: String
    lichSuDieuChinh: [LichSuDieuChinhCong]
  }

  type BangCong {
    id: ID!
    suKien: Event
    tenBangCong: String
    kyCong: String
    danhSachChiTiet: [ChiTietCong]
    tongGioCong: Float
    tongChiPhi: Float
    trangThai: String!
    trangThaiLabel: String
    nguoiLap: User
    nguoiXacNhan: User
    ghiChuXacNhan: String
    daTaoDeNghiChi: Boolean
    createdAt: String
    updatedAt: String
  }

  type DeNghiChiTienCong {
    id: ID!
    suKien: Event
    bangCong: BangCong
    maDeNghi: String!
    tongTien: Float!
    noiDung: String
    nguoiLap: User
    nguoiDuyet: User
    ngayDuyet: String
    nguoiChi: User
    ngayChi: String
    trangThai: String!
    trangThaiLabel: String
    lyDoTuChoi: String
    chungTuThanhToan: String
    createdAt: String
    updatedAt: String
  }

  input TaoTaiKhoanNhanVienInput {
    name: String!
    username: String!
    email: String!
    phone: String!
    loaiHopDong: String! # thoi_vu, chinh_thuc
    viTri: [String!]!
    ngayHetHanHopDong: String
    role: String # Chi cho phep field_staff hoac nhan vien thuong
  }

  input CapNhatHoSoNhanViecInput {
    doiMatKhau: String
    faceDescriptor: [Float!]
    daDongYSuDung: Boolean
    kyHopDongKhung: Boolean
    xemHuongDanAnToan: Boolean
  }

  input PhanCongCaLamInput {
    suKienId: ID!
    nhanVienId: ID!
    viTri: String!
    gioVao: String!
    gioRa: String!
    khuVuc: String
    cong: String
    donGia: Float
  }

  input DiemDanhFaceIDInput {
    caLamId: ID!
    loai: String! # CHECK_IN, CHECK_OUT
    faceDescriptor: [Float!]!
    viTriGPS: String
    viTriDiemDanh: String
  }

  input XacNhanDiemDanhTayInput {
    caLamId: ID!
    nhanVienId: ID!
    loai: String!
    viTriDiemDanh: String
    lyDoXacNhanTay: String!
  }

  extend type Query {
    # Nhân viên tổ chức / Quản lý / Nhân sự lấy danh sách nhân viên đã sẵn sàng phân công
    getNhanVienSanSang(viTri: String, suKienId: ID, gioVao: String, gioRa: String): [User]

    # Quản lý & Nhân sự xem danh sách nhân sự hiện trường
    getDanhSachNhanVienHienTruong(trangThai: String, viTri: String): [User]

    # Nhân viên hiện trường xem ca làm của chính mình
    getMyCaLam(trangThai: String): [CaLam]

    # Xem danh sách ca làm theo sự kiện (Nhân viên tổ chức, Quản lý, Nhân sự)
    getCaLamBySuKien(suKienId: ID!, viTri: String, trangThai: String): [CaLam]

    # Nhân viên hiện trường xem bảng công của chính mình
    getMyBangCong: [ChiTietCong]

    # Xem bảng công theo sự kiện (Nhân sự, Tổ chức, Quản lý, Kế toán)
    getBangCongBySuKien(suKienId: ID!): [BangCong]

    # Xem đề nghị chi tiền công
    getDeNghiChiTienCong(suKienId: ID, trangThai: String): [DeNghiChiTienCong]

    # Lịch sử điểm danh theo ca làm
    getDiemDanhByCaLam(caLamId: ID!): [DiemDanhKhuonMat]
  }

  extend type Mutation {
    # Nhân sự tạo tài khoản nhân viên hiện trường (Chặn HR tạo tài khoản Quản lý/Kế toán/Admin)
    taoTaiKhoanNhanVienHienTruong(input: TaoTaiKhoanNhanVienInput!): User

    # Khóa tài khoản nhân viên (Bắt buộc lý do, sổ chỉ thêm không xóa)
    khoaTaiKhoanNhanVien(userId: ID!, lyDoKhoa: String!): User

    # Mở khóa tài khoản nhân viên
    moKhoaTaiKhoanNhanVien(userId: ID!): User

    # Hồ sơ nhận việc nhân viên hiện trường (Đổi mật khẩu, chụp khuôn mặt, ký hợp đồng khung, xem an toàn)
    capNhatHoSoNhanViec(input: CapNhatHoSoNhanViecInput!): User

    # Nhân sự duyệt hoặc từ chối khuôn mặt nhân viên
    duyetKhuonMatNhanVien(userId: ID!, chapThuan: Boolean!, lyDo: String): User

    # Nhân viên tổ chức phân công ca (Chặn người chưa sẵn sàng, chặn trùng ca)
    phanCongCaLam(input: PhanCongCaLamInput!): CaLam

    # Nhân viên tổ chức bấm Gửi phân công (Từng dòng hoặc cả mục tiêu -> Chuyển Chờ phản hồi & đặt hạn)
    guiPhanCong(caLamIds: [ID!]!, hanTraLoi: String): [CaLam]

    # Nhân viên hiện trường nhận hoặc từ chối ca
    traLoiCaLam(caLamId: ID!, dongY: Boolean!, lyDoTuChoi: String): CaLam

    # Thay người khi ca bị từ chối / cần đổi nhân sự (Gửi lại lời mời cho người mới, hủy người cũ)
    thayNguoiPhanCong(caLamId: ID!, nhanVienMoiId: ID!): CaLam

    # Người được giao bắt đầu làm việc (Chuyển trạng thái sang Đang làm)
    batDauLamViec(caLamId: ID!): CaLam

    # Người được giao nộp báo cáo hoàn thành (Kết quả, sự cố, tệp đính kèm, số vé soát -> Chờ xác nhận)
    nopBaoCaoHoanThanh(caLamId: ID!, input: BaoCaoHoanThanhInput!): CaLam

    # Nhân viên tổ chức / Quản lý xác nhận hoàn thành (Quy tắc chặn: Phải có báo cáo, người xác nhận khác người làm)
    xacNhanHoanThanh(caLamId: ID!, danhGia: Int, nhanXet: String): CaLam

    # Nhân viên tổ chức trả lại báo cáo (Bắt buộc ghi lý do -> Chuyển Cần làm lại)
    traLaiBaoCao(caLamId: ID!, lyDoTraLai: String!): CaLam

    # Quét và cập nhật các ca phân công quá hạn trả lời
    kiemTraQuaHanPhanCong(suKienId: ID!): [CaLam]

    # Nhân viên hiện trường báo nghỉ đột xuất (Tự động thông báo BTC, nếu an ninh/soát vé thì báo Quản lý)
    baoNghiDotXuat(caLamId: ID!, lyDo: String!): CaLam

    # Điểm danh Face ID (Chặn ngoài giờ, chặn sai khuôn mặt, một mặt chỉ một tài khoản)
    diemDanhFaceID(input: DiemDanhFaceIDInput!): DiemDanhKhuonMat

    # Nhân viên tổ chức xác nhận điểm danh tay khi Face ID lỗi (Bắt buộc ghi lý do)
    xacNhanDiemDanhTay(input: XacNhanDiemDanhTayInput!): DiemDanhKhuonMat

    # Nhân sự lập bảng công sự kiện
    lapBangCong(suKienId: ID!, tenBangCong: String, kyCong: String): BangCong

    # Điều chỉnh giờ công trên bảng công (Bắt buộc ghi lý do, ghi nhật ký chỉ thêm)
    dieuChinhBangCong(bangCongId: ID!, nhanVienId: ID!, soGioMoi: Float!, lyDo: String!): BangCong

    # Nhân viên tổ chức xác nhận bảng công (Người lập và người xác nhận phải khác nhau)
    xacNhanBangCong(bangCongId: ID!, ghiChu: String): BangCong

    # Nhân sự lập đề nghị chi tiền công (Phải sau khi bảng công đã xác nhận)
    lapDeNghiChiTienCong(bangCongId: ID!, noiDung: String): DeNghiChiTienCong

    # Quản lý duyệt đề nghị chi tiền công (Người lập không được tự duyệt)
    duyetDeNghiChiTienCong(deNghiId: ID!, chapThuan: Boolean!, lyDoTuChoi: String): DeNghiChiTienCong

    # Kế toán chi tiền công đã duyệt (Ghi vào chi phí sự kiện BudgetLine)
    chiTienCong(deNghiId: ID!, chungTuThanhToan: String!): DeNghiChiTienCong

    # Đánh giá nhân sự sau ca làm (Cơ sở để mời lại lần sau)
    danhGiaSauCa(caLamId: ID!, diemDanhGia: Int!, nhanXet: String, moiLai: Boolean): CaLam
  }
`;

function requireAuth(context) {
  if (!context || !context.user) {
    throw new Error('Yêu cầu đăng nhập để thực hiện thao tác này!');
  }
  return context.user;
}

const fieldStaffResolvers = {
  CaLam: {
    suKien: async (parent) => parent.suKien ? await Event.findById(parent.suKien) : null,
    nhanVien: async (parent) => parent.nhanVien ? await User.findById(parent.nhanVien) : null,
    phanCongBoi: async (parent) => parent.phanCongBoi ? await User.findById(parent.phanCongBoi) : null,
    viTriLabel: (parent) => VI_TRI_LABELS[parent.viTri] || parent.viTri,
    trangThaiLabel: (parent) => TRANG_THAI_CA_LABELS[parent.trangThai] || parent.trangThai,
    baoCaoHoanThanh: async (parent) => {
      if (!parent.baoCaoHoanThanh || !parent.baoCaoHoanThanh.noiDung) return null;
      let submitter = null;
      if (parent.baoCaoHoanThanh.nguoiNop) {
        submitter = await User.findById(parent.baoCaoHoanThanh.nguoiNop);
      }
      return {
        ...parent.baoCaoHoanThanh.toObject ? parent.baoCaoHoanThanh.toObject() : parent.baoCaoHoanThanh,
        nguoiNop: submitter,
        gioNop: parent.baoCaoHoanThanh.gioNop ? parent.baoCaoHoanThanh.gioNop.toISOString() : null
      };
    },
    xacNhanBaoCao: async (parent) => {
      if (!parent.xacNhanBaoCao || !parent.xacNhanBaoCao.nguoiXacNhan) return null;
      const verifier = await User.findById(parent.xacNhanBaoCao.nguoiXacNhan);
      return {
        ...parent.xacNhanBaoCao.toObject ? parent.xacNhanBaoCao.toObject() : parent.xacNhanBaoCao,
        nguoiXacNhan: verifier,
        gioXacNhan: parent.xacNhanBaoCao.gioXacNhan ? parent.xacNhanBaoCao.gioXacNhan.toISOString() : null
      };
    },
    danhGiaSauCa: async (parent) => {
      if (!parent.danhGiaSauCa) return null;
      let evalUser = null;
      if (parent.danhGiaSauCa.nguoiDanhGia) {
        evalUser = await User.findById(parent.danhGiaSauCa.nguoiDanhGia);
      }
      return {
        ...parent.danhGiaSauCa.toObject ? parent.danhGiaSauCa.toObject() : parent.danhGiaSauCa,
        nguoiDanhGia: evalUser
      };
    }
  },

  DiemDanhKhuonMat: {
    caLam: async (parent) => parent.caLam ? await CaLam.findById(parent.caLam) : null,
    nhanVien: async (parent) => parent.nhanVien ? await User.findById(parent.nhanVien) : null,
    suKien: async (parent) => parent.suKien ? await Event.findById(parent.suKien) : null,
    nguoiXacNhan: async (parent) => parent.nguoiXacNhan ? await User.findById(parent.nguoiXacNhan) : null,
    thoiGian: (parent) => parent.thoiGian instanceof Date ? parent.thoiGian.toISOString() : String(parent.thoiGian || ''),
    viTriGPS: (parent) => {
      if (!parent.viTriGPS) return null;
      if (typeof parent.viTriGPS === 'string') return parent.viTriGPS;
      if (parent.viTriGPS.latitude != null && parent.viTriGPS.longitude != null) {
        return `${parent.viTriGPS.latitude},${parent.viTriGPS.longitude}`;
      }
      return null;
    },
    khoangCachGPS: (parent) => {
      const d = parent.viTriGPS?.distanceMeters;
      return typeof d === 'number' && d >= 0 ? d : null;
    }
  },

  LichSuDieuChinhCong: {
    nguoiSua: async (parent) => {
      const id = parent.suaBoi || parent.nguoiSua;
      return id ? await User.findById(id) : null;
    },
    ngaySua: (parent) => parent.ngaySua instanceof Date ? parent.ngaySua.toISOString() : String(parent.ngaySua || '')
  },

  ChiTietCong: {
    nhanVien: async (parent) => {
      const id = parent.nhanVienId || parent.nhanVien;
      return id ? await User.findById(id) : null;
    },
    soGioLam: (parent) => parent.soGioCong != null ? parent.soGioCong : (parent.soGioLam || 0),
    donGiaTheoGio: (parent) => parent.donGia != null ? parent.donGia : (parent.donGiaTheoGio || 0),
    soCaHoanThanh: (parent) => (parent.gioVaoThucTe && parent.gioRaThucTe) ? 1 : 0,
    viTriLabel: (parent) => VI_TRI_LABELS[parent.viTri] || parent.viTri || 'Chưa đủ dữ liệu'
  },

  BangCong: {
    suKien: async (parent) => parent.suKien ? await Event.findById(parent.suKien) : null,
    nguoiLap: async (parent) => parent.nguoiLap ? await User.findById(parent.nguoiLap) : null,
    nguoiXacNhan: async (parent) => parent.nguoiXacNhan ? await User.findById(parent.nguoiXacNhan) : null,
    tongChiPhi: (parent) => parent.tongTienCong || parent.tongChiPhi || 0,
    trangThaiLabel: (parent) => TRANG_THAI_BANG_CONG_LABELS[parent.trangThai] || parent.trangThai
  },

  DeNghiChiTienCong: {
    suKien: async (parent) => parent.suKien ? await Event.findById(parent.suKien) : null,
    bangCong: async (parent) => parent.bangCong ? await BangCong.findById(parent.bangCong) : null,
    nguoiLap: async (parent) => parent.nguoiLap ? await User.findById(parent.nguoiLap) : null,
    nguoiDuyet: async (parent) => parent.nguoiDuyet ? await User.findById(parent.nguoiDuyet) : null,
    nguoiChi: async (parent) => parent.nguoiChi ? await User.findById(parent.nguoiChi) : null,
    trangThaiLabel: (parent) => TRANG_THAI_DE_NGHI_LABELS[parent.trangThai] || parent.trangThai
  },

  Query: {
    // 1. Lấy danh sách nhân viên sẵn sàng phân công
    getNhanVienSanSang: async (_, { viTri, suKienId, gioVao, gioRa }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      const allowedRoles = ['hr', 'employee', 'manager', 'admin'];
      if (!allowedRoles.includes(userRole)) {
        throw new Error('Bạn không có quyền xem danh sách nhân sự sẵn sàng phân công!');
      }

      const query = {
        role: 'field_staff',
        trangThai: 'san_sang'
      };
      if (viTri) {
        query.viTri = viTri;
      }

      let staffList = await User.find(query);

      // Nếu có khung giờ cần phân công, lọc những ai bị trùng ca
      if (gioVao && gioRa) {
        const vao = new Date(gioVao);
        const ra = new Date(gioRa);
        const staffIds = staffList.map(s => s._id);

        const busyShifts = await CaLam.find({
          nhanVien: { $in: staffIds },
          trangThai: { $in: ['nhap', 'cho_phan_hoi', 'da_moi', 'da_nhan', 'chua_bat_dau', 'dang_lam', 'hoan_thanh'] },
          gioVao: { $lt: ra },
          gioRa: { $gt: vao }
        });

        const busyIds = new Set(busyShifts.map(b => b.nhanVien.toString()));
        staffList = staffList.filter(s => !busyIds.has(s._id.toString()));
      }

      return staffList;
    },

    // 2. Quản lý / Nhân sự xem danh sách nhân viên hiện trường (Chặn Field Staff xem người khác)
    getDanhSachNhanVienHienTruong: async (_, { trangThai, viTri }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      // Quy tắc chặn 2: Nhân viên hiện trường gọi dữ liệu người khác thì bị từ chối
      if (userRole === 'field_staff') {
        throw new Error('Nhân viên hiện trường chỉ có quyền truy cập dữ liệu của chính mình!');
      }
      const allowedRoles = ['hr', 'manager', 'admin', 'employee'];
      if (!allowedRoles.includes(userRole)) {
        throw new Error('Bạn không có quyền truy cập danh sách nhân viên hiện trường!');
      }

      const query = { role: 'field_staff' };
      if (trangThai) query.trangThai = trangThai;
      if (viTri) query.viTri = viTri;

      return await User.find(query).sort({ createdAt: -1 });
    },

    // 3. Nhân viên hiện trường xem ca làm của chính mình
    getMyCaLam: async (_, { trangThai }, context) => {
      const user = requireAuth(context);
      const query = { nhanVien: user._id };
      if (trangThai) query.trangThai = trangThai;
      return await CaLam.find(query).sort({ gioVao: 1 });
    },

    // 4. Xem danh sách ca làm theo sự kiện
    getCaLamBySuKien: async (_, { suKienId, viTri, trangThai }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      // Field staff chỉ xem được ca của chính mình trong sự kiện này
      if (userRole === 'field_staff') {
        const query = { suKien: suKienId, nhanVien: user._id };
        if (trangThai) query.trangThai = trangThai;
        return await CaLam.find(query).sort({ gioVao: 1 });
      }

      const query = { suKien: suKienId };
      if (viTri) query.viTri = viTri;
      if (trangThai) query.trangThai = trangThai;
      return await CaLam.find(query).sort({ gioVao: 1 });
    },

    // 5. Nhân viên hiện trường xem bảng công của chính mình
    getMyBangCong: async (_, __, context) => {
      const user = requireAuth(context);
      // Lấy tất cả bảng công (đã xác nhận, đã khóa hoặc đang đối soát)
      const bangCongs = await BangCong.find({
        $or: [
          { 'danhSachChiTiet.nhanVienId': user._id },
          { 'danhSachChiTiet.nhanVien': user._id }
        ]
      });

      const myRecords = [];
      for (const bc of bangCongs) {
        const items = bc.danhSachChiTiet.filter(d => 
          (d.nhanVienId && d.nhanVienId.toString() === user._id.toString()) ||
          (d.nhanVien && d.nhanVien.toString() === user._id.toString())
        );
        myRecords.push(...items);
      }
      return myRecords;
    },

    // 6. Xem bảng công theo sự kiện
    getBangCongBySuKien: async (_, { suKienId }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (userRole === 'field_staff') {
        throw new Error('Nhân viên hiện trường chỉ có quyền xem bảng công cá nhân!');
      }
      return await BangCong.find({ suKien: suKienId }).sort({ createdAt: -1 });
    },

    // 7. Xem đề nghị chi tiền công
    getDeNghiChiTienCong: async (_, { suKienId, trangThai }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      const allowedRoles = ['hr', 'manager', 'accountant', 'admin'];
      if (!allowedRoles.includes(userRole)) {
        throw new Error('Bạn không có quyền truy cập danh sách đề nghị chi tiền công!');
      }

      const query = {};
      if (suKienId) query.suKien = suKienId;
      if (trangThai) query.trangThai = trangThai;
      return await DeNghiChiTienCong.find(query).sort({ createdAt: -1 });
    },

    // 8. Lịch sử điểm danh theo ca làm
    getDiemDanhByCaLam: async (_, { caLamId }, context) => {
      const user = requireAuth(context);
      const caLam = await CaLam.findById(caLamId);
      if (!caLam) throw new Error('Không tìm thấy ca làm!');

      const userRole = String(user.role || '').toLowerCase();
      if (userRole === 'field_staff' && caLam.nhanVien.toString() !== user._id.toString()) {
        throw new Error('Bạn không có quyền xem lịch sử điểm danh của nhân viên khác!');
      }

      return await DiemDanhKhuonMat.find({ caLam: caLamId }).sort({ thoiGian: 1 });
    }
  },

  Mutation: {
    // 1. Tạo tài khoản nhân viên hiện trường (Quy tắc 1: HR không được tạo Manager, Accountant, Admin)
    taoTaiKhoanNhanVienHienTruong: async (_, { input }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();

      // Kiểm tra quyền: Chỉ HR hoặc Admin được tạo
      if (!['hr', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân sự hoặc Quản trị hệ thống mới có quyền tạo tài khoản nhân viên!');
      }

      // Điểm chặn quan trọng: Nhân sự thử tạo tài khoản Quản lý, Kế toán, Admin thì bị từ chối
      const targetRole = String(input.role || 'field_staff').toLowerCase();
      const privilegedRoles = ['manager', 'accountant', 'admin', 'bizadmin'];
      if (userRole === 'hr' && privilegedRoles.includes(targetRole)) {
        throw new Error('Nhân sự không có quyền tạo tài khoản Quản lý, Kế toán hoặc Quản trị hệ thống! Thao tác này chỉ dành riêng cho Quản trị viên hệ thống.');
      }

      // Kiểm tra trùng username / email / phone
      const existing = await User.findOne({
        $or: [
          { username: input.username },
          { email: input.email },
          { phone: input.phone }
        ]
      });
      if (existing) {
        if (existing.username === input.username) throw new Error('Tên đăng nhập đã tồn tại trong hệ thống!');
        if (existing.email === input.email) throw new Error('Email này đã được sử dụng!');
        if (existing.phone === input.phone) throw new Error('Số điện thoại này đã được sử dụng!');
      }

      // Mật khẩu tạm thời mặc định
      const tempPassword = 'MatKhauTam@' + Math.floor(1000 + Math.random() * 9000);
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      const newUser = new User({
        name: input.name,
        username: input.username,
        email: input.email,
        phone: input.phone,
        password: hashedPassword,
        role: 'field_staff',
        loaiHopDong: input.loaiHopDong || 'thoi_vu',
        viTri: input.viTri || [],
        ngayHetHanHopDong: input.ngayHetHanHopDong ? new Date(input.ngayHetHanHopDong) : undefined,
        trangThai: 'cho_nhan_viec',
        daDoiMatKhau: false,
        daDangKyKhuonMat: false,
        khuonMatDaDuyet: false,
        daKyHopDongKhung: false,
        daXemHuongDanAnToan: false,
        taoBoi: user._id
      });

      await newUser.save();
      return newUser;
    },

    // 2. Khóa tài khoản nhân viên (Bắt buộc ghi lý do, cấm xóa tài khoản)
    khoaTaiKhoanNhanVien: async (_, { userId, lyDoKhoa }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['hr', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân sự hoặc Quản trị hệ thống mới có quyền khóa tài khoản nhân viên!');
      }

      if (!lyDoKhoa || !lyDoKhoa.trim()) {
        throw new Error('Bắt buộc phải nhập lý do khóa tài khoản!');
      }

      const target = await User.findById(userId);
      if (!target) throw new Error('Không tìm thấy tài khoản nhân viên!');

      target.trangThai = 'bi_khoa';
      target.status = 'LOCKED';
      target.lyDoKhoa = lyDoKhoa.trim();
      await target.save();

      return target;
    },

    // 3. Mở khóa tài khoản nhân viên
    moKhoaTaiKhoanNhanVien: async (_, { userId }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['hr', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân sự hoặc Quản trị hệ thống mới có quyền mở khóa tài khoản nhân viên!');
      }

      const target = await User.findById(userId);
      if (!target) throw new Error('Không tìm thấy tài khoản nhân viên!');

      target.status = 'ACTIVE';
      target.lyDoKhoa = '';
      // Tự động kiểm tra trạng thái đủ 5 mục hay chưa
      const duDieuKien = target.daDoiMatKhau &&
        target.daDangKyKhuonMat &&
        target.khuonMatDaDuyet &&
        target.daKyHopDongKhung &&
        target.daXemHuongDanAnToan;
      target.trangThai = duDieuKien ? 'san_sang' : 'cho_nhan_viec';
      await target.save();

      return target;
    },

    // 4. Nhân viên cập nhật hồ sơ nhận việc (5 mục tiếp nhận)
    capNhatHoSoNhanViec: async (_, { input }, context) => {
      const user = requireAuth(context);
      const targetUser = await User.findById(user._id);
      if (!targetUser) throw new Error('Không tìm thấy tài khoản!');

      if (targetUser.trangThai === 'bi_khoa' || targetUser.status === 'LOCKED') {
        throw new Error('Tài khoản đang bị khóa, không thể thực hiện thao tác nhận việc!');
      }

      // Đổi mật khẩu
      if (input.doiMatKhau && input.doiMatKhau.trim()) {
        if (input.doiMatKhau.length < 6) {
          throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự!');
        }
        targetUser.password = await bcrypt.hash(input.doiMatKhau.trim(), 10);
        targetUser.daDoiMatKhau = true;
      }

      // Đăng ký khuôn mặt (Lưu vector đặc trưng 128 chiều, không lưu ảnh gốc)
      if (input.faceDescriptor && input.faceDescriptor.length > 0) {
        if (input.daDongYSuDung !== true) {
          throw new Error('Cần xác nhận đồng ý điều khoản sử dụng dữ liệu sinh trắc học trước khi đăng ký khuôn mặt!');
        }

        if (!Array.isArray(input.faceDescriptor) || input.faceDescriptor.length !== 128 || input.faceDescriptor.some(v => typeof v !== 'number' || !Number.isFinite(v))) {
          throw new Error('Dữ liệu vector khuôn mặt không hợp lệ (phải đúng mảng số 128 chiều)!');
        }

        const WorkforceRuleSet = require('../models/WorkforceRuleSet');
        const UserFace = require('../models/UserFace');
        const AuditLog = require('../models/AuditLog');
        const ruleSet = await WorkforceRuleSet.findOne({ isActive: true });
        const duplicateThreshold = typeof ruleSet?.faceMatchThreshold === 'number' ? Math.min(ruleSet.faceMatchThreshold, 0.45) : 0.45;

        // Quy tắc: Một khuôn mặt chỉ khớp một tài khoản duy nhất
        const otherUsersWithFace = await User.find({
          _id: { $ne: targetUser._id },
          faceDescriptor: { $exists: true, $ne: null }
        });

        for (const other of otherUsersWithFace) {
          if (Array.isArray(other.faceDescriptor) && other.faceDescriptor.length === 128) {
            const dist = euclideanDistance(input.faceDescriptor, other.faceDescriptor);
            if (dist < duplicateThreshold) {
              throw new Error(`Khuôn mặt này đã được liên kết với một tài khoản khác trong hệ thống (${other.fullname || other.name || other.username})!`);
            }
          }
        }

        const cleanDesc = input.faceDescriptor.map(v => Number(Number(v).toFixed(6)));
        const now = new Date();
        targetUser.faceDescriptor = cleanDesc;
        targetUser.daDongYSuDung = true;
        targetUser.ngayDongY = now;
        targetUser.faceConsentGiven = true;
        targetUser.faceConsentDate = now;
        targetUser.daDangKyKhuonMat = true;
        targetUser.faceEnrolled = true;
        targetUser.faceEnrolledAt = now;
        targetUser.khuonMatDaDuyet = false;
        targetUser.faceApprovalStatus = 'PENDING';
        targetUser.faceRejectionReason = '';

        try {
          await UserFace.deleteMany({ userId: targetUser._id });
          await UserFace.collection.insertOne({
            userId: targetUser._id,
            faceDescriptor: cleanDesc,
            quality: 0.95,
            isActive: false,
            enrolledAt: now,
            createdAt: now,
            updatedAt: now
          });
        } catch (ufErr) {
          if (String(ufErr?.message || '').includes('orderId_1')) {
            try {
              await UserFace.collection.dropIndex('orderId_1');
              await UserFace.collection.insertOne({
                userId: targetUser._id,
                faceDescriptor: cleanDesc,
                quality: 0.95,
                isActive: false,
                enrolledAt: now,
                createdAt: now,
                updatedAt: now
              });
            } catch (_) {}
          }
        }

        await AuditLog.create({
          actorId: targetUser._id,
          userName: targetUser.fullname || targetUser.username,
          userRole: targetUser.role,
          action: 'ENROLL_FACE_FIELD_STAFF',
          entity: 'User',
          entityId: String(targetUser._id),
          newValue: { faceApprovalStatus: 'PENDING', vectorDimensions: 128, imageStored: false },
          reason: 'Nhân viên hiện trường đăng ký vector khuôn mặt 128 chiều (trạng thái PENDING chờ Nhân sự duyệt)'
        });
      }

      // Ký hợp đồng khung
      if (input.kyHopDongKhung === true) {
        targetUser.daKyHopDongKhung = true;
      }

      // Xem hướng dẫn an toàn
      if (input.xemHuongDanAnToan === true) {
        targetUser.daXemHuongDanAnToan = true;
      }

      await targetUser.save();
      return targetUser;
    },

    // 5. Nhân sự duyệt khuôn mặt nhân viên (Chỉ Nhân sự được duyệt hoặc từ chối kèm lý do)
    duyetKhuonMatNhanVien: async (_, { userId, chapThuan, lyDo }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (userRole !== 'hr') {
        throw new Error('Chỉ Nhân sự (HR) mới có quyền phê duyệt hoặc từ chối hồ sơ khuôn mặt!');
      }

      if (!chapThuan && (!lyDo || !String(lyDo).trim())) {
        throw new Error('Bắt buộc phải nhập lý do khi từ chối hồ sơ khuôn mặt!');
      }

      const targetUser = await User.findById(userId);
      if (!targetUser) throw new Error('Không tìm thấy tài khoản nhân viên!');

      const hasVector = Array.isArray(targetUser.faceDescriptor) && targetUser.faceDescriptor.length === 128;
      if ((!targetUser.daDangKyKhuonMat && !targetUser.faceEnrolled) || !hasVector) {
        throw new Error('Nhân viên chưa gửi dữ liệu vector khuôn mặt hợp lệ để xét duyệt!');
      }

      const UserFace = require('../models/UserFace');
      const AuditLog = require('../models/AuditLog');
      const now = new Date();
      const approverName = user.fullname || user.name || user.username || 'Chuyên viên Nhân sự';

      if (chapThuan) {
        targetUser.khuonMatDaDuyet = true;
        targetUser.daDangKyKhuonMat = true;
        targetUser.faceEnrolled = true;
        targetUser.faceApprovalStatus = 'APPROVED';
        targetUser.nguoiDuyetKhuonMat = user._id;
        targetUser.tenNguoiDuyetKhuonMat = approverName;
        targetUser.ngayDuyetKhuonMat = now;
        targetUser.faceApprovedBy = approverName;
        targetUser.faceApprovedAt = now;
        targetUser.faceRejectionReason = '';

        try {
          const updatedUf = await UserFace.updateMany(
            { userId: targetUser._id },
            { $set: { isActive: true, faceDescriptor: targetUser.faceDescriptor } }
          );
          if (!updatedUf.matchedCount) {
            await UserFace.collection.insertOne({
              userId: targetUser._id,
              faceDescriptor: targetUser.faceDescriptor,
              quality: 0.95,
              isActive: true,
              enrolledAt: now,
              createdAt: now,
              updatedAt: now
            });
          }
        } catch (_) {}
      } else {
        const cleanReason = String(lyDo).trim();
        targetUser.daDangKyKhuonMat = false;
        targetUser.khuonMatDaDuyet = false;
        targetUser.faceEnrolled = false;
        targetUser.faceApprovalStatus = 'REJECTED';
        targetUser.faceRejectionReason = cleanReason;
        targetUser.faceDescriptor = [];

        await UserFace.deleteMany({ userId: targetUser._id });

        await Notification.create({
          userId: targetUser._id,
          title: 'Hồ sơ khuôn mặt bị từ chối — Yêu cầu đăng ký lại',
          message: `Hồ sơ khuôn mặt của bạn đã bị Nhân sự từ chối. Lý do: ${cleanReason}. Vui lòng đăng ký lại khuôn mặt mới.`,
          type: 'WARNING'
        });
      }

      await targetUser.save();

      await AuditLog.create({
        actorId: user._id,
        userName: approverName,
        userRole: user.role,
        action: chapThuan ? 'FACE_APPROVAL_APPROVE' : 'FACE_APPROVAL_REJECT',
        entity: 'User',
        entityId: String(targetUser._id),
        newValue: {
          faceApprovalStatus: targetUser.faceApprovalStatus,
          khuonMatDaDuyet: targetUser.khuonMatDaDuyet,
          reason: chapThuan ? 'Nhân sự phê duyệt hồ sơ khuôn mặt' : String(lyDo).trim()
        },
        reason: chapThuan ? 'Nhân sự phê duyệt hồ sơ khuôn mặt' : String(lyDo).trim()
      });

      return targetUser;
    },

    // 6. Phân công ca làm (Nhân viên tổ chức - Kiểm tra 5 mục nhận việc & chặn trùng ca)
    phanCongCaLam: async (_, { input }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['employee', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân viên tổ chức hoặc Quản lý mới có quyền phân công ca làm việc!');
      }

      const staff = await User.findById(input.nhanVienId);
      if (!staff) throw new Error('Không tìm thấy nhân viên được phân công!');

      // Quy tắc chặn 3: Chưa đủ 5 mục nhận việc thì không vào danh sách sẵn sàng, từ chối phân công
      if (staff.trangThai !== 'san_sang') {
        const missing = [];
        if (!staff.daDoiMatKhau) missing.push('Chưa đổi mật khẩu');
        if (!staff.daDangKyKhuonMat) missing.push('Chưa đăng ký khuôn mặt');
        if (!staff.khuonMatDaDuyet) missing.push('Khuôn mặt chưa được Nhân sự duyệt');
        if (!staff.daKyHopDongKhung) missing.push('Chưa ký hợp đồng khung');
        if (!staff.daXemHuongDanAnToan) missing.push('Chưa xem hướng dẫn an toàn');

        throw new Error(`Không thể phân công: Nhân viên chưa đạt điều kiện "Sẵn sàng" (${missing.join(', ')}).`);
      }

      const vao = new Date(input.gioVao);
      const ra = new Date(input.gioRa);
      if (isNaN(vao.getTime()) || isNaN(ra.getTime())) {
        throw new Error('Thời gian vào ca hoặc ra ca không hợp lệ!');
      }
      if (ra <= vao) {
        throw new Error('Giờ kết thúc ca làm phải lớn hơn giờ bắt đầu!');
      }

      // Kiểm tra ngày nghỉ phép đã được phê duyệt trong HR
      const LeaveRequest = require('../models/LeaveRequest');
      const startStr = vao.toISOString().split('T')[0];
      const endStr = ra.toISOString().split('T')[0];
      const approvedLeave = await LeaveRequest.findOne({
        employeeId: staff._id,
        status: 'APPROVED',
        startDate: { $lte: endStr },
        endDate: { $gte: startStr }
      });
      if (approvedLeave) {
        throw new Error(`Xung đột lịch nghỉ phép: Nhân viên ${staff.fullname || staff.username} đang trong thời gian nghỉ phép đã được duyệt (Từ ${approvedLeave.startDate} đến ${approvedLeave.endDate}). Không thể phân công ca!`);
      }

      // Quy tắc chặn 4: Một nhân viên không có hai ca trùng giờ
      const overlappingShift = await CaLam.findOne({
        nhanVien: staff._id,
        trangThai: { $in: ['nhap', 'cho_phan_hoi', 'da_moi', 'da_nhan', 'chua_bat_dau', 'dang_lam', 'hoan_thanh'] },
        gioVao: { $lt: ra },
        gioRa: { $gt: vao }
      });

      if (overlappingShift) {
        throw new Error(`Trùng ca làm: Nhân viên đã được phân công ca từ ${new Date(overlappingShift.gioVao).toLocaleTimeString('vi-VN')} đến ${new Date(overlappingShift.gioRa).toLocaleTimeString('vi-VN')}!`);
      }

      const event = await Event.findById(input.suKienId);
      if (!event) throw new Error('Không tìm thấy sự kiện!');

      const caLam = new CaLam({
        suKien: input.suKienId,
        nhanVien: staff._id,
        viTri: input.viTri,
        gioVao: vao,
        gioRa: ra,
        khuVuc: input.khuVuc,
        cong: input.cong,
        donGia: input.donGia || 0,
        trangThai: 'nhap',
        assignmentStatus: 'nhap',
        taskStatus: 'chua_bat_dau',
        phanCongBoi: user._id
      });

      await caLam.save();
      return caLam;
    },

    // 6b. Nhân viên tổ chức bấm "Gửi phân công" (Từng dòng hoặc cả mục tiêu)
    guiPhanCong: async (_, { caLamIds, hanTraLoi }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['employee', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân viên tổ chức hoặc Quản lý mới có quyền gửi phân công!');
      }

      const deadline = hanTraLoi ? new Date(hanTraLoi) : new Date(Date.now() + 24 * 3600000);
      const updatedShifts = [];

      for (const id of caLamIds) {
        const ca = await CaLam.findById(id).populate('suKien nhanVien');
        if (!ca) continue;
        ca.assignmentStatus = 'cho_phan_hoi';
        ca.trangThai = 'cho_phan_hoi';
        ca.hanTraLoi = deadline;
        await ca.save();
        updatedShifts.push(ca);

        // Gửi thông báo đến nhân viên (chuông thông báo + email)
        if (ca.nhanVien) {
          await Notification.create({
            userId: ca.nhanVien._id,
            title: `Lời mời nhận ca: ${ca.suKien?.title || 'Sự kiện'}`,
            message: `Bạn được phân công vị trí ${VI_TRI_LABELS[ca.viTri] || ca.viTri} tại ${ca.cong ? `Cổng ${ca.cong}` : (ca.khuVuc || 'Hiện trường')}. Giờ vào: ${new Date(ca.gioVao).toLocaleTimeString('vi-VN')} - Giờ ra: ${new Date(ca.gioRa).toLocaleTimeString('vi-VN')}. Hạn trả lời trước: ${deadline.toLocaleTimeString('vi-VN')} ngày ${deadline.toLocaleDateString('vi-VN')}. Vui lòng mở ứng dụng để xem chi tiết và phản hồi nhận ca.`,
            type: 'SHIFT'
          });
        }
      }

      return updatedShifts;
    },

    // 7. Nhân viên nhận hoặc từ chối ca
    traLoiCaLam: async (_, { caLamId, dongY, lyDoTuChoi }, context) => {
      const user = requireAuth(context);
      const caLam = await CaLam.findById(caLamId).populate('suKien');
      if (!caLam) throw new Error('Không tìm thấy ca làm việc!');

      if (caLam.nhanVien.toString() !== user._id.toString()) {
        throw new Error('Bạn không có quyền phản hồi ca làm việc của người khác!');
      }

      const validStates = ['da_moi', 'cho_phan_hoi', 'nhap'];
      if (!validStates.includes(caLam.trangThai) && !validStates.includes(caLam.assignmentStatus)) {
        throw new Error('Ca làm này đã được xử lý trước đó, không thể thay đổi!');
      }

      if (dongY) {
        caLam.assignmentStatus = 'da_nhan';
        caLam.trangThai = 'da_nhan';
        caLam.taskStatus = 'chua_bat_dau';

        // Thông báo cho Nhân viên tổ chức
        if (caLam.phanCongBoi) {
          await Notification.create({
            userId: caLam.phanCongBoi,
            title: 'Nhân sự đã chấp nhận ca làm',
            message: `${user.name || user.username} đã nhận ca vị trí ${VI_TRI_LABELS[caLam.viTri] || caLam.viTri} tại sự kiện "${caLam.suKien?.title || 'Sự kiện'}".`,
            type: 'SUCCESS'
          });
        }
      } else {
        if (!lyDoTuChoi || !lyDoTuChoi.trim()) {
          throw new Error('Bắt buộc phải ghi rõ lý do từ chối ca làm!');
        }
        caLam.assignmentStatus = 'tu_choi';
        caLam.trangThai = 'tu_choi';
        caLam.lyDoTuChoi = lyDoTuChoi.trim();

        // Thông báo cho Nhân viên tổ chức để chọn người thay
        if (caLam.phanCongBoi) {
          await Notification.create({
            userId: caLam.phanCongBoi,
            title: 'Cần người thay: Nhân viên từ chối ca làm',
            message: `${user.name || user.username} đã từ chối ca làm vị trí ${VI_TRI_LABELS[caLam.viTri] || caLam.viTri}. Lý do: "${caLam.lyDoTuChoi}". Cần người thay thế ngay.`,
            type: 'WARNING'
          });
        }

        // Báo động khẩn nếu là an ninh hoặc soát vé
        if (['an_ninh', 'soat_ve'].includes(caLam.viTri)) {
          const managers = await User.find({ role: { $in: ['manager', 'MANAGER'] }, status: { $ne: 'LOCKED' } });
          for (const mgr of managers) {
            await Notification.create({
              userId: mgr._id,
              title: `CẢNH BÁO THIẾU NHÂN SỰ TRỌNG YẾU (${VI_TRI_LABELS[caLam.viTri]}): Cần người thay`,
              message: `Nhân sự ${user.name} từ chối ca ${VI_TRI_LABELS[caLam.viTri]} tại sự kiện "${caLam.suKien?.title}". Lý do: ${caLam.lyDoTuChoi}.`,
              type: 'ERROR'
            });
          }
        }
      }

      await caLam.save();
      return caLam;
    },

    // 7b. Thay người khi ca bị từ chối / cần đổi nhân sự
    thayNguoiPhanCong: async (_, { caLamId, nhanVienMoiId }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['employee', 'organizer', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân viên tổ chức hoặc Quản lý mới có quyền thay đổi nhân sự!');
      }

      const caLam = await CaLam.findById(caLamId).populate('suKien');
      if (!caLam) throw new Error('Không tìm thấy ca làm việc!');

      const oldStaffId = caLam.nhanVien;
      const newStaff = await User.findById(nhanVienMoiId);
      if (!newStaff) throw new Error('Không tìm thấy nhân viên thay thế!');

      if (newStaff.trangThai && newStaff.trangThai !== 'san_sang') {
        throw new Error(`Nhân viên ${newStaff.fullname || newStaff.name || newStaff.username} chưa đạt điều kiện "Sẵn sàng" để phân công!`);
      }

      // Kiểm tra trùng giờ
      const overlap = await CaLam.findOne({
        _id: { $ne: caLam._id },
        nhanVien: newStaff._id,
        trangThai: { $in: ['da_moi', 'cho_phan_hoi', 'da_nhan', 'hoan_thanh'] },
        gioVao: { $lt: caLam.gioRa },
        gioRa: { $gt: caLam.gioVao }
      });
      if (overlap) {
        throw new Error(`Nhân viên ${newStaff.name} bị trùng giờ với một ca làm việc khác!`);
      }

      // Thông báo cho người cũ
      if (oldStaffId && oldStaffId.toString() !== nhanVienMoiId.toString()) {
        await Notification.create({
          userId: oldStaffId,
          title: 'Phân công đã được hủy / thay thế',
          message: `Phân công ca làm vị trí ${VI_TRI_LABELS[caLam.viTri] || caLam.viTri} tại sự kiện "${caLam.suKien?.title || 'Sự kiện'}" đã được hủy để điều phối nhân sự khác.`,
          type: 'INFO'
        });
      }

      // Cập nhật người mới và gửi lời mời
      const deadline = new Date(Date.now() + 24 * 3600000);
      caLam.nhanVien = newStaff._id;
      caLam.assignmentStatus = 'cho_phan_hoi';
      caLam.trangThai = 'cho_phan_hoi';
      caLam.taskStatus = 'chua_bat_dau';
      caLam.lyDoTuChoi = '';
      caLam.hanTraLoi = deadline;
      await caLam.save();

      // Gửi thông báo đến nhân sự mới
      await Notification.create({
        userId: newStaff._id,
        title: `Lời mời nhận ca (Thay thế): ${caLam.suKien?.title || 'Sự kiện'}`,
        message: `Bạn được phân công thay thế vị trí ${VI_TRI_LABELS[caLam.viTri] || caLam.viTri}. Giờ vào: ${new Date(caLam.gioVao).toLocaleTimeString('vi-VN')} - Giờ ra: ${new Date(caLam.gioRa).toLocaleTimeString('vi-VN')}. Hạn trả lời trước: ${deadline.toLocaleTimeString('vi-VN')} ngày ${deadline.toLocaleDateString('vi-VN')}.`,
        type: 'SHIFT'
      });

      return caLam;
    },

    // 7c. Người được giao bắt đầu làm việc
    batDauLamViec: async (_, { caLamId }, context) => {
      const user = requireAuth(context);
      const caLam = await CaLam.findById(caLamId);
      if (!caLam) throw new Error('Không tìm thấy ca làm việc!');

      if (caLam.nhanVien.toString() !== user._id.toString()) {
        throw new Error('Chỉ người được giao ca mới có quyền bắt đầu làm việc!');
      }

      if (caLam.assignmentStatus !== 'da_nhan' && caLam.trangThai !== 'da_nhan' && caLam.taskStatus !== 'chua_bat_dau') {
        throw new Error('Chỉ có thể bắt đầu làm việc sau khi đã chấp nhận nhận ca!');
      }

      caLam.taskStatus = 'dang_lam';
      caLam.trangThai = 'dang_lam';
      await caLam.save();
      return caLam;
    },

    // 7d. Người được giao nộp báo cáo hoàn thành
    nopBaoCaoHoanThanh: async (_, { caLamId, input }, context) => {
      const user = requireAuth(context);
      const caLam = await CaLam.findById(caLamId).populate('suKien');
      if (!caLam) throw new Error('Không tìm thấy ca làm việc!');

      if (caLam.nhanVien.toString() !== user._id.toString()) {
        throw new Error('Chỉ người được giao việc mới có quyền nộp báo cáo hoàn thành!');
      }

      if (!input.noiDung || !input.noiDung.trim()) {
        throw new Error('Bắt buộc phải nhập nội dung kết quả làm được đối chiếu với mô tả việc!');
      }

      caLam.baoCaoHoanThanh = {
        noiDung: input.noiDung.trim(),
        ketQua: (input.ketQua || '').trim(),
        ghiChuSuCo: (input.ghiChuSuCo || '').trim(),
        tepDinhKem: input.tepDinhKem || [],
        soLuongSoatVe: input.soLuongSoatVe || 0,
        nguoiNop: user._id,
        gioNop: new Date()
      };

      caLam.taskStatus = 'cho_xac_nhan';
      caLam.trangThai = 'cho_xac_nhan';
      await caLam.save();

      // Nếu có sự cố trong ca làm, gửi cảnh báo ngay cho Quản lý xử lý
      if (input.ghiChuSuCo && input.ghiChuSuCo.trim()) {
        try {
          const managers = await User.find({ role: { $in: ['MANAGER', 'manager', 'ADMIN', 'admin'] } });
          for (const mgr of managers) {
            await Notification.create({
              userId: mgr._id,
              title: `[SỰ CỐ HIỆN TRƯỜNG] Nhân sự báo cáo sự cố trong ca làm`,
              message: `Nhân viên ${user.name || user.username} báo cáo sự cố trong ca "${VI_TRI_LABELS[caLam.viTri] || caLam.viTri}": "${input.ghiChuSuCo.trim()}". Vui lòng xem xét xử lý.`,
              type: 'WARNING'
            });
          }
        } catch (_) {}
      }

      // Gửi thông báo đến Nhân viên tổ chức (người phân công)
      if (caLam.phanCongBoi) {
        await Notification.create({
          userId: caLam.phanCongBoi,
          title: `Báo cáo hoàn thành ca: ${user.name || user.username}`,
          message: `Nhân viên ${user.name} đã nộp báo cáo hoàn thành ca vị trí ${VI_TRI_LABELS[caLam.viTri] || caLam.viTri} tại "${caLam.suKien?.title}". Vui lòng xem xét và xác nhận hoàn thành.`,
          type: 'INFO'
        });
      }

      return caLam;
    },

    // 7e. Nhân viên tổ chức / Quản lý xác nhận hoàn thành (Quy tắc chặn 1 & 2)
    xacNhanHoanThanh: async (_, { caLamId, danhGia, nhanXet }, context) => {
      const user = requireAuth(context);
      const caLam = await CaLam.findById(caLamId);
      if (!caLam) throw new Error('Không tìm thấy ca làm việc!');

      // QUY TẮC CHẶN: Người nghiệm thu không được là người tự chấm công cho chính mình
      if (caLam.nhanVien.toString() === user._id.toString()) {
        throw new Error('Người nghiệm thu không được là người tự chấm công cho chính mình! Nguyên tắc độc lập kiểm soát: Phải là nhân sự kiểm tra khác hoặc Quản lý nghiệm thu.');
      }

      const userRole = String(user.role || '').toLowerCase();
      if (!['employee', 'organizer', 'event_organizer', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Bạn không có thẩm quyền xác nhận hoàn thành công việc!');
      }

      // QUY TẮC CHẶN 1: Việc không có báo cáo thì không chuyển được sang Hoàn thành
      if (!caLam.baoCaoHoanThanh || !caLam.baoCaoHoanThanh.noiDung || !caLam.baoCaoHoanThanh.noiDung.trim()) {
        throw new Error('Việc chưa có báo cáo hoàn thành, không thể chuyển sang trạng thái Hoàn thành!');
      }

      // QUY TẮC CHẶN 2: Người xác nhận phải khác người thực hiện.
      // Người nghiệm thu không được là người tự chấm công cho chính mình
      if (caLam.nhanVien.toString() === user._id.toString()) {
        throw new Error('Người nghiệm thu không được là người tự chấm công cho chính mình! Nguyên tắc độc lập kiểm soát: Phải là nhân sự kiểm tra khác hoặc Quản lý nghiệm thu.');
      }

      caLam.taskStatus = 'hoan_thanh';
      caLam.trangThai = 'hoan_thanh';
      caLam.xacNhanBaoCao = {
        nguoiXacNhan: user._id,
        gioXacNhan: new Date(),
        nhanXet: nhanXet || '',
        danhGia: danhGia || 5
      };

      caLam.danhGiaSauCa = {
        diemDanhGia: danhGia || 5,
        nhanXet: nhanXet || '',
        moiLai: (danhGia || 5) >= 4,
        nguoiDanhGia: user._id,
        ngayDanhGia: new Date()
      };

      await caLam.save();

      // Thông báo đến nhân viên
      await Notification.create({
        userId: caLam.nhanVien,
        title: 'Báo cáo ca làm đã được duyệt Hoàn thành',
        message: `Báo cáo ca làm vị trí ${VI_TRI_LABELS[caLam.viTri] || caLam.viTri} đã được ${user.name || user.username} xác nhận Hoàn thành (${danhGia || 5} sao).`,
        type: 'SUCCESS'
      });

      return caLam;
    },

    // 7f. Nhân viên tổ chức trả lại báo cáo (Cần làm lại kèm lý do)
    traLaiBaoCao: async (_, { caLamId, lyDoTraLai }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['employee', 'organizer', 'event_organizer', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Bạn không có thẩm quyền yêu cầu làm lại công việc!');
      }

      if (!lyDoTraLai || !lyDoTraLai.trim()) {
        throw new Error('Bắt buộc phải nhập lý do yêu cầu làm lại báo cáo!');
      }

      const caLam = await CaLam.findById(caLamId);
      if (!caLam) throw new Error('Không tìm thấy ca làm việc!');

      // Người trả lại phải khác người thực hiện
      if (caLam.nhanVien.toString() === user._id.toString()) {
        throw new Error('Người kiểm tra và trả lại báo cáo phải khác người thực hiện!');
      }

      caLam.taskStatus = 'can_lam_lai';
      caLam.trangThai = 'can_lam_lai';
      caLam.lyDoTraLai = lyDoTraLai.trim();
      caLam.gioTraLai = new Date();
      caLam.soLanYeuCauLamLai = (caLam.soLanYeuCauLamLai || 0) + 1;

      // CẤU HÌNH GIỚI HẠN SỐ LẦN LÀM LẠI: Vượt giới hạn (mặc định 2 lần) thì chuyển Quản lý xử lý
      const MAX_RETRY_COUNT = 2;
      let escalatedToManager = false;
      if (caLam.soLanYeuCauLamLai > MAX_RETRY_COUNT) {
        escalatedToManager = true;
        caLam.chuyenQuanLy = true;
        try {
          const managers = await User.find({ role: { $in: ['MANAGER', 'manager', 'ADMIN', 'admin'] } });
          for (const mgr of managers) {
            await Notification.create({
              userId: mgr._id,
              title: `[CHUYỂN QUẢN LÝ] Báo cáo ca trực vượt quá giới hạn làm lại (${caLam.soLanYeuCauLamLai} lần)`,
              message: `Ca trực vị trí ${VI_TRI_LABELS[caLam.viTri] || caLam.viTri} đã bị yêu cầu làm lại ${caLam.soLanYeuCauLamLai} lần (vượt ngưỡng ${MAX_RETRY_COUNT} lần). Hồ sơ đã được chuyển Quản lý xử lý.`,
              type: 'WARNING'
            });
          }
        } catch (_) {}
      }

      await caLam.save();

      // Gửi thông báo đến nhân viên
      await Notification.create({
        userId: caLam.nhanVien,
        title: escalatedToManager ? 'Báo cáo ca làm đã chuyển Quản lý xử lý' : 'Yêu cầu làm lại / bổ sung báo cáo hoàn thành',
        message: escalatedToManager
          ? `Báo cáo ca làm vị trí ${VI_TRI_LABELS[caLam.viTri] || caLam.viTri} đã bị trả lại quá ${MAX_RETRY_COUNT} lần và đã được chuyển lên Quản lý xử lý.`
          : `Báo cáo ca làm vị trí ${VI_TRI_LABELS[caLam.viTri] || caLam.viTri} chưa đạt yêu cầu. Lý do: "${lyDoTraLai.trim()}". Vui lòng cập nhật và nộp lại báo cáo (Lần ${caLam.soLanYeuCauLamLai}/${MAX_RETRY_COUNT}).`,
        type: 'WARNING'
      });

      return caLam;
    },

    // 7g. Quét và cập nhật các ca quá hạn phản hồi
    kiemTraQuaHanPhanCong: async (_, { suKienId }, context) => {
      const now = new Date();
      const expiredShifts = await CaLam.find({
        suKien: suKienId,
        assignmentStatus: 'cho_phan_hoi',
        hanTraLoi: { $lt: now }
      }).populate('suKien nhanVien phanCongBoi');

      for (const ca of expiredShifts) {
        ca.assignmentStatus = 'qua_han';
        ca.trangThai = 'qua_han';
        await ca.save();

        if (ca.phanCongBoi) {
          await Notification.create({
            userId: ca.phanCongBoi._id,
            title: `CẢNH BÁO QUÁ HẠN PHẢN HỒI: ${ca.nhanVien?.name || 'Nhân viên'}`,
            message: `Ca làm vị trí ${VI_TRI_LABELS[ca.viTri] || ca.viTri} đã quá hạn trả lời. Vui lòng liên hệ nhân sự hoặc chọn người thay thế.`,
            type: 'WARNING'
          });
        }
      }

      return expiredShifts;
    },

    // 8. Báo nghỉ đột xuất (Thông báo BTC; nếu là an ninh hoặc soát vé thì báo Quản lý)
    baoNghiDotXuat: async (_, { caLamId, lyDo }, context) => {
      const user = requireAuth(context);
      const caLam = await CaLam.findById(caLamId);
      if (!caLam) throw new Error('Không tìm thấy ca làm việc!');

      if (caLam.nhanVien.toString() !== user._id.toString()) {
        throw new Error('Bạn không có quyền báo nghỉ thay cho người khác!');
      }

      if (!lyDo || !lyDo.trim()) {
        throw new Error('Bắt buộc phải nhập lý do báo nghỉ đột xuất!');
      }

      caLam.trangThai = 'tu_choi';
      caLam.lyDoTuChoi = `[BÁO NGHỈ ĐỘT XUẤT] ${lyDo.trim()}`;
      await caLam.save();

      const event = await Event.findById(caLam.suKien);
      const eventTitle = event ? event.title : 'Sự kiện';

      // 1. Thông báo cho Nhân viên tổ chức (người phân công)
      if (caLam.phanCongBoi) {
        await Notification.create({
          userId: caLam.phanCongBoi,
          title: `Cảnh báo: Nhân viên báo nghỉ đột xuất (${VI_TRI_LABELS[caLam.viTri] || caLam.viTri})`,
          message: `Nhân viên ${user.name || user.username} báo nghỉ ca tại sự kiện "${eventTitle}". Lý do: ${lyDo}. Cần bố trí người thay thế ngay.`,
          type: 'ERROR'
        });
      }

      // 2. Quy tắc trọng yếu: Thiếu người ở vị trí An ninh hoặc Soát vé thì báo ngay Quản lý
      if (['an_ninh', 'soat_ve'].includes(caLam.viTri)) {
        const managers = await User.find({ role: { $in: ['manager', 'MANAGER'] }, status: { $ne: 'LOCKED' } });
        for (const mgr of managers) {
          await Notification.create({
            userId: mgr._id,
            title: `BÁO ĐỘNG THIẾU NHÂN SỰ TRỌNG YẾU: ${VI_TRI_LABELS[caLam.viTri]}`,
            message: `Tại sự kiện "${eventTitle}", vị trí chốt chặn quan trọng (${VI_TRI_LABELS[caLam.viTri]}) vừa có nhân sự báo nghỉ đột xuất: ${user.name}. Yêu cầu rà soát an ninh ngay!`,
            type: 'ERROR'
          });
        }
      }

      return caLam;
    },

    // 9. Điểm danh Face ID (Dùng chung luồng kiểm tra máy chủ, 1:1 Euclid, Haversine GPS, OUT_OF_RANGE, AuditLog & BangCong)
    diemDanhFaceID: async (_, { input }, context) => {
      const user = requireAuth(context);
      let gpsObj = null;
      if (input.viTriGPS && typeof input.viTriGPS === 'string' && input.viTriGPS.includes(',')) {
        const parts = input.viTriGPS.split(',').map(s => Number(s.trim()));
        if (parts.length >= 2 && isFinite(parts[0]) && isFinite(parts[1])) {
          gpsObj = {
            latitude: parts[0],
            longitude: parts[1],
            address: input.viTriDiemDanh || 'Hiện trường sự kiện'
          };
        }
      }

      const checkRes = await attendanceService.processCheckIn({
        caLamId: input.caLamId,
        type: input.loai,
        descriptor: input.faceDescriptor,
        address: input.viTriDiemDanh || 'Hiện trường sự kiện',
        deviceInfo: 'FieldStaff FaceID Terminal',
        viTriGPS: gpsObj
      }, user);

      const diemDanh = await DiemDanhKhuonMat.findById(checkRes.attendanceId);
      return diemDanh;
    },

    // 10. Nhân viên tổ chức xác nhận điểm danh tay (Kiểm tra quyền ở resolver + Bắt buộc lý do + Ghi AuditLog & BangCong)
    xacNhanDiemDanhTay: async (_, { input }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['employee', 'organizer', 'event_organizer', 'event_coordinator', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân viên tổ chức tại hiện trường mới có quyền xác nhận điểm danh tay!');
      }

      if (!input.lyDoXacNhanTay || !String(input.lyDoXacNhanTay).trim()) {
        throw new Error('Bắt buộc phải ghi rõ lý do xác nhận điểm danh tay (VD: camera hỏng, ánh sáng yếu, lỗi nhận diện quá số lần)! ');
      }

      const res = await attendanceService.manualOverrideAttendance({
        caLamId: input.caLamId,
        staffId: input.nhanVienId,
        type: input.loai,
        reason: String(input.lyDoXacNhanTay).trim(),
        address: input.viTriDiemDanh || 'Bàn điều phối Onsite'
      }, user);

      const diemDanh = await DiemDanhKhuonMat.findById(res.attendanceId);
      return diemDanh;
    },

    // 11. Nhân sự lập / cập nhật bảng công trực tiếp từ dữ liệu điểm danh thực tế (Không tạo bảng trùng lặp)
    lapBangCong: async (_, { suKienId, tenBangCong, kyCong }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['hr', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân sự mới có quyền lập bảng công sự kiện!');
      }

      const event = await Event.findById(suKienId);
      if (!event) throw new Error('Không tìm thấy sự kiện!');

      const lockedBangCong = await BangCong.findOne({ suKien: suKienId, trangThai: 'DA_KHOA' });
      if (lockedBangCong) {
        throw new Error('Bảng công sự kiện này đã được Kế toán khóa quyết toán, không thể lập lại!');
      }

      const config = await attendanceService.getWorkforceConfig();
      const caLams = await CaLam.find({
        suKien: suKienId,
        trangThai: { $nin: ['da_huy', 'tu_choi'] }
      }).populate('nhanVien');

      let bangCong = await BangCong.findOne({ suKien: suKienId, trangThai: { $ne: 'DA_KHOA' } });
      const existingHistoryMap = new Map();
      if (bangCong) {
        for (const row of bangCong.danhSachChiTiet) {
          existingHistoryMap.set(String(row.caLamId), row.lichSuDieuChinh || []);
        }
      }

      const danhSachChiTiet = [];
      for (const ca of caLams) {
        if (!ca.nhanVien) continue;
        const [inRec, outRec] = await Promise.all([
          DiemDanhKhuonMat.findOne({ caLam: ca._id, nhanVien: ca.nhanVien._id, loai: 'CHECK_IN' }).sort({ thoiGian: 1 }),
          DiemDanhKhuonMat.findOne({ caLam: ca._id, nhanVien: ca.nhanVien._id, loai: 'CHECK_OUT' }).sort({ thoiGian: -1 })
        ]);

        const donGia = ca.donGia || config.defaultHourlyRate;
        let soGioCong = 0;
        let ghiChu = 'Chưa điểm danh';

        if (inRec && outRec) {
          soGioCong = Math.max(0, Math.round(((new Date(outRec.thoiGian) - new Date(inRec.thoiGian)) / 3600000) * 100) / 100);
          const flags = [...new Set([...(inRec.flags || []), ...(outRec.flags || [])])];
          const methodLabel = (inRec.xacNhanTay || outRec.xacNhanTay) ? 'Xác nhận tay' : 'Face ID';
          ghiChu = `${methodLabel}${flags.length ? ` [Cờ: ${flags.join(', ')}]` : ''}`;
        } else if (inRec && !outRec) {
          ghiChu = 'Đã vào ca — Chưa điểm danh ra ca';
        }

        danhSachChiTiet.push({
          caLamId: ca._id,
          nhanVienId: ca.nhanVien._id,
          tenNhanVien: ca.nhanVien.fullname || ca.nhanVien.name || ca.nhanVien.username || 'Nhân viên hiện trường',
          viTri: ca.viTri,
          gioVaoThucTe: inRec ? inRec.thoiGian : null,
          gioRaThucTe: outRec ? outRec.thoiGian : null,
          soGioCong,
          donGia,
          thanhTien: Math.round(soGioCong * donGia),
          ghiChu,
          lichSuDieuChinh: existingHistoryMap.get(String(ca._id)) || []
        });
      }

      const tongGioCong = Math.round(danhSachChiTiet.reduce((sum, item) => sum + (item.soGioCong || 0), 0) * 100) / 100;
      const tongTienCong = danhSachChiTiet.reduce((sum, item) => sum + (item.thanhTien || 0), 0);

      if (bangCong) {
        if (tenBangCong) bangCong.tenBangCong = tenBangCong;
        if (kyCong) bangCong.kyCong = kyCong;
        bangCong.danhSachChiTiet = danhSachChiTiet;
        bangCong.tongGioCong = tongGioCong;
        bangCong.tongTienCong = tongTienCong;
        bangCong.trangThai = 'CHO_XAC_NHAN';
        bangCong.nguoiLap = user._id;
      } else {
        bangCong = new BangCong({
          suKien: suKienId,
          tenBangCong: tenBangCong || `Bảng công nhân sự hiện trường - ${event.title}`,
          kyCong: kyCong || new Date().toISOString().slice(0, 7),
          danhSachChiTiet,
          tongGioCong,
          tongTienCong,
          trangThai: 'CHO_XAC_NHAN',
          nguoiLap: user._id
        });
      }

      await bangCong.save();
      return bangCong;
    },

    // 12. Điều chỉnh giờ công trên bảng công (Ghi vết nhật ký chỉ thêm)
    dieuChinhBangCong: async (_, { bangCongId, nhanVienId, soGioMoi, lyDo }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['hr', 'employee', 'organizer', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân sự hoặc Nhân viên tổ chức mới có quyền điều chỉnh bảng công!');
      }

      if (!lyDo || !lyDo.trim()) {
        throw new Error('Bắt buộc phải ghi rõ lý do điều chỉnh giờ công!');
      }

      const bangCong = await BangCong.findById(bangCongId);
      if (!bangCong) throw new Error('Không tìm thấy bảng công!');

      if (bangCong.trangThai === 'DA_KHOA') {
        throw new Error('Bảng công đã được Kế toán khóa quyết toán, không thể điều chỉnh!');
      }

      const item = bangCong.danhSachChiTiet.find(d =>
        (d.nhanVienId && String(d.nhanVienId) === String(nhanVienId)) ||
        (d.nhanVien && String(d.nhanVien) === String(nhanVienId))
      );
      if (!item) {
        throw new Error('Không tìm thấy nhân viên trong bảng công này!');
      }

      const gioCu = item.soGioCong != null ? item.soGioCong : 0;
      item.lichSuDieuChinh.push({
        gioCu,
        gioMoi: soGioMoi,
        lyDo: lyDo.trim(),
        suaBoi: user._id,
        ngaySua: new Date()
      });

      item.soGioCong = soGioMoi;
      item.thanhTien = Math.round(soGioMoi * (item.donGia || 0));

      bangCong.tongGioCong = Math.round(bangCong.danhSachChiTiet.reduce((s, i) => s + (i.soGioCong || 0), 0) * 100) / 100;
      bangCong.tongTienCong = bangCong.danhSachChiTiet.reduce((s, i) => s + (i.thanhTien || 0), 0);

      await bangCong.save();
      return bangCong;
    },

    // 13. Nhân viên tổ chức xác nhận bảng công (Quy tắc 6: Người lập và người xác nhận phải khác nhau)
    xacNhanBangCong: async (_, { bangCongId, ghiChu }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['employee', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân viên tổ chức hoặc Quản lý mới có quyền xác nhận bảng công!');
      }

      const bangCong = await BangCong.findById(bangCongId);
      if (!bangCong) throw new Error('Không tìm thấy bảng công!');

      // Quy tắc chặn 6: Người lập bảng công và người xác nhận phải khác nhau
      if (bangCong.nguoiLap && bangCong.nguoiLap.toString() === user._id.toString()) {
        throw new Error('Người xác nhận bảng công phải khác người lập bảng công (Nguyên tắc kiểm soát chéo 4 mắt)!');
      }

      bangCong.trangThai = 'DA_XAC_NHAN';
      bangCong.nguoiXacNhan = user._id;
      bangCong.ghiChuXacNhan = ghiChu || 'Đã đối soát khớp với nhật ký hiện trường';
      await bangCong.save();

      return bangCong;
    },

    // 14. Nhân sự lập đề nghị chi tiền công (Quy tắc 6: Chưa xác nhận bảng công thì không tạo được đề nghị chi)
    lapDeNghiChiTienCong: async (_, { bangCongId, noiDung }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['hr', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Nhân sự mới có quyền lập đề nghị chi tiền công!');
      }

      const bangCong = await BangCong.findById(bangCongId);
      if (!bangCong) throw new Error('Không tìm thấy bảng công!');

      // Quy tắc chặn: Chưa xác nhận bảng công thì không tạo được đề nghị chi
      if (bangCong.trangThai !== 'DA_XAC_NHAN') {
        throw new Error('Bảng công chưa được Nhân viên tổ chức xác nhận tại hiện trường. Không thể tạo đề nghị chi tiền công!');
      }

      if (bangCong.daTaoDeNghiChi) {
        throw new Error('Bảng công này đã được tạo đề nghị chi tiền công trước đó!');
      }

      const maDeNghi = `DNCTC-${Date.now().toString().slice(-6)}`;
      const deNghi = new DeNghiChiTienCong({
        suKien: bangCong.suKien,
        bangCong: bangCong._id,
        maDeNghi,
        tongTien: bangCong.tongTienCong || bangCong.tongChiPhi || 0,
        noiDung: noiDung || `Chi trả tiền công nhân sự hiện trường theo bảng công ${bangCong.tenBangCong}`,
        nguoiLap: user._id,
        trangThai: 'CHO_DUYET'
      });

      await deNghi.save();

      bangCong.daTaoDeNghiChi = true;
      await bangCong.save();

      return deNghi;
    },

    // 15. Quản lý duyệt đề nghị chi tiền công (Quy tắc 7: Người lập không được tự duyệt)
    duyetDeNghiChiTienCong: async (_, { deNghiId, chapThuan, lyDoTuChoi }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['manager', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Quản lý mới có thẩm quyền phê duyệt đề nghị chi tiền công!');
      }

      const deNghi = await DeNghiChiTienCong.findById(deNghiId);
      if (!deNghi) throw new Error('Không tìm thấy đề nghị chi tiền công!');

      // Quy tắc chặn 7: Người lập đề nghị chi không được tự duyệt
      if (deNghi.nguoiLap && deNghi.nguoiLap.toString() === user._id.toString()) {
        throw new Error('Người lập đề nghị chi tiền công không được phép tự duyệt (Nguyên tắc phân nhiệm phê duyệt độc lập)!');
      }

      if (chapThuan) {
        deNghi.trangThai = 'DA_DUYET';
        deNghi.nguoiDuyet = user._id;
        deNghi.ngayDuyet = new Date();
      } else {
        deNghi.trangThai = 'TU_CHOI';
        deNghi.lyDoTuChoi = lyDoTuChoi || 'Cần kiểm tra lại định mức tiền công';
      }

      await deNghi.save();
      return deNghi;
    },

    // 16. Kế toán chi tiền công đã duyệt (Chạy vào chi phí sự kiện BudgetLine)
    chiTienCong: async (_, { deNghiId, chungTuThanhToan }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['accountant', 'admin'].includes(userRole)) {
        throw new Error('Chỉ Kế toán mới có thẩm quyền thực hiện chi tiền công!');
      }

      const deNghi = await DeNghiChiTienCong.findById(deNghiId);
      if (!deNghi) throw new Error('Không tìm thấy đề nghị chi tiền công!');

      if (deNghi.trangThai !== 'DA_DUYET') {
        throw new Error('Đề nghị chi tiền công chưa được Quản lý phê duyệt, không thể giải ngân!');
      }

      if (!chungTuThanhToan || !chungTuThanhToan.trim()) {
        throw new Error('Bắt buộc phải nhập số chứng từ thanh toán ngân hàng / ủy nhiệm chi!');
      }

      deNghi.trangThai = 'DA_CHI';
      deNghi.nguoiChi = user._id;
      deNghi.ngayChi = new Date();
      deNghi.chungTuThanhToan = chungTuThanhToan.trim();
      await deNghi.save();

      // Khóa bảng công
      const bangCong = await BangCong.findById(deNghi.bangCong);
      if (bangCong) {
        bangCong.trangThai = 'DA_KHOA';
        await bangCong.save();
      }

      // Ghi nhận trực tiếp vào chi phí sự kiện (BudgetLine group: 'PERSONNEL')
      const budgetLine = new BudgetLine({
        eventId: deNghi.suKien,
        group: 'PERSONNEL',
        item: `Chi phí nhân sự hiện trường (Đề nghị ${deNghi.maDeNghi})`,
        estimatedCost: deNghi.tongTien,
        actualCost: deNghi.tongTien,
        paymentStatus: 'PAID',
        notes: `Chứng từ chi: ${chungTuThanhToan.trim()} - Kế toán: ${user.name || user.username}`
      });
      await budgetLine.save();

      return deNghi;
    },

    // 17. Đánh giá nhân sự sau ca làm
    danhGiaSauCa: async (_, { caLamId, diemDanhGia, nhanXet, moiLai }, context) => {
      const user = requireAuth(context);
      const userRole = String(user.role || '').toLowerCase();
      if (!['employee', 'hr', 'manager', 'admin'].includes(userRole)) {
        throw new Error('Bạn không có quyền đánh giá nhân sự sau ca làm!');
      }

      const caLam = await CaLam.findById(caLamId);
      if (!caLam) throw new Error('Không tìm thấy ca làm việc!');

      caLam.danhGiaSauCa = {
        diemDanhGia,
        nhanXet: nhanXet || '',
        moiLai: moiLai !== false,
        nguoiDanhGia: user._id,
        ngayDanhGia: new Date()
      };

      await caLam.save();
      return caLam;
    }
  }
};

module.exports = {
  fieldStaffTypeDefs,
  fieldStaffResolvers
};
