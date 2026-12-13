const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { 
        type: String, 
        enum: [
            // Vai trò chuẩn theo tài liệu Lumina EMS (mã code chữ thường & chữ hoa)
            'b2b', 'member', 'employee', 'sales', 'manager', 'accountant', 'hr', 'bizadmin', 'admin', 'supplier', 'field_staff',
            'B2B', 'MEMBER', 'EMPLOYEE', 'SALES', 'MANAGER', 'ACCOUNTANT', 'HR', 'BIZADMIN', 'ADMIN', 'SUPPLIER', 'FIELD_STAFF',
            // Tương thích ngược với các bản cũ (cả chữ hoa và chữ thường)
            'ORGANIZER', 'PARTNER', 'BUSINESS_ADMINISTRATOR', 'EXECUTIVE', 'EVENT_COORDINATOR', 'COLLABORATOR', 'SEASONAL_STAFF',
            'organizer', 'partner', 'business_administrator', 'executive', 'event_coordinator', 'collaborator', 'seasonal_staff'
        ], 
        required: true 
    },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile' },

    status: { 
        type: String, 
        enum: ['PENDING', 'ACTIVE', 'SUSPENDED', 'LOCKED', 'DEACTIVATED'], 
        default: 'ACTIVE' 
    },

    // ── HỒ SƠ NHÂN VIÊN HIỆN TRƯỜNG (FIELD_STAFF) ──
    loaiHopDong: {
        type: String,
        enum: ['thoi_vu', 'chinh_thuc'],
        default: 'thoi_vu'
    },
    viTri: [{
        type: String,
        enum: ['ky_thuat_am_thanh', 'ky_thuat_anh_sang', 'dung_san_khau', 'soat_ve', 'an_ninh', 'hau_dai']
    }],
    trangThai: {
        type: String,
        enum: ['cho_nhan_viec', 'san_sang', 'bi_khoa'],
        default: 'cho_nhan_viec'
    },
    lyDoKhoa: { type: String, default: '' },
    taoBoi: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    ngayHetHanHopDong: { type: Date },

    // ── HỒ SƠ NHẬN VIỆC (5 MỤC ĐIỀU KIỆN CHẶN) ──
    daDoiMatKhau: { type: Boolean, default: false },
    daDangKyKhuonMat: { type: Boolean, default: false },
    khuonMatDaDuyet: { type: Boolean, default: false },
    nguoiDuyetKhuonMat: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    tenNguoiDuyetKhuonMat: { type: String, default: '' },
    ngayDuyetKhuonMat: { type: Date },
    daKyHopDongKhung: { type: Boolean, default: false },
    daXemHuongDanAnToan: { type: Boolean, default: false },

    // ── DỮ LIỆU ĐỒNG Ý SINH TRẮC HỌC (NGHỊ ĐỊNH 13/2023) ──
    daDongYSuDung: { type: Boolean, default: false },
    ngayDongY: { type: Date },
    fullname: String,
    phone: String,
    email: String,
    address: { type: String, default: '' },
    gender: { type: String, default: 'Nam' },
    salary: { type: Number, default: 0 },
    roleTitle: { type: String, default: '' },
    avatar: { type: String, default: '' },
    bankName: { type: String, default: '' },
    bankAccount: { type: String, default: '' },
    emailVerified: { type: Boolean, default: false },
    verificationCode: { type: String, default: '' },
    verificationExpires: { type: Date },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
    organizationName: { type: String, default: '' },
    companyName: { type: String, default: '' },
    taxCode: { type: String, default: '' },
    businessType: { type: String, default: '' },
    businessAddress: { type: String, default: '' },
    eInvoiceEmail: { type: String, default: '' },
    faceDescriptor: { type: [Number], default: [] },
    faceDescriptors: { type: [[Number]], default: [] },
    faceEnrolled: { type: Boolean, default: false },
    faceEnrolledAt: { type: Date },
    faceConsentGiven: { type: Boolean, default: false },
    faceConsentDate: { type: Date },
    faceConsentVersion: { type: String, default: 'PDP-2025.01' },
    faceConsentPurpose: { type: String, default: 'Xác thực danh tính chấm công và đảm bảo an ninh vận hành sự kiện' },
    faceConsentRevokedAt: { type: Date },
    faceApprovalStatus: { 
      type: String, 
      enum: ['NONE', 'PENDING', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'RE_ENROLL_REQUIRED', 'DELETED'], 
      default: 'NONE' 
    },
    faceApprovedBy: { type: String, default: '' },
    faceApprovedAt: { type: Date },
    faceRejectionReason: { type: String, default: '' }
}, { timestamps: true });

userSchema.index({ role: 1 });
userSchema.index({ status: 1 });

userSchema.pre('save', async function() {
    // Tự động kiểm tra 5 điều kiện nhận việc cho Nhân viên hiện trường
    if (this.role && String(this.role).toLowerCase() === 'field_staff') {
        if (this.trangThai !== 'bi_khoa') {
            const fiveItemsReady = Boolean(
                this.daDoiMatKhau &&
                this.daDangKyKhuonMat &&
                this.khuonMatDaDuyet &&
                this.daKyHopDongKhung &&
                this.daXemHuongDanAnToan
            );
            this.trangThai = fiveItemsReady ? 'san_sang' : 'cho_nhan_viec';
        }
    }

    if (!this.isModified('password')) return;
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    } catch (err) {
        throw err;
    }
});

module.exports = mongoose.model('User', userSchema);
