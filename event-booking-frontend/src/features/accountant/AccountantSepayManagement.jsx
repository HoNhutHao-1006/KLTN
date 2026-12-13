import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import {
  CreditCard, CheckCircle2, Clock, AlertTriangle, ShieldCheck, 
  RefreshCw, Check, X, Search, Filter, AlertCircle, FileText, 
  HelpCircle, ArrowRight, ShieldAlert, UserCheck, Eye, ChevronDown, CheckCheck
} from 'lucide-react';

export default function AccountantSepayManagement({ currentUser }) {
  const [activeSubTab, setActiveSubTab] = useState('accounts'); // 'accounts' | 'exceptions' | 'ledger' | 'account_changes'
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  // 1. Quản lý tài khoản
  const [accounts, setAccounts] = useState([]);
  const [accountFilter, setAccountFilter] = useState('ALL'); // ALL, CHO_DUYET, DA_XAC_MINH, TAM_NGUNG, TU_CHOI
  const [rejectModal, setRejectModal] = useState(null); // accountId to reject
  const [rejectReason, setRejectReason] = useState('');
  const [suspendModal, setSuspendModal] = useState(null); // accountId to suspend
  const [suspendReason, setSuspendReason] = useState('');

  // 2. Giao dịch lệch (Exceptions)
  const [exceptions, setExceptions] = useState([]);
  const [exceptionFilter, setExceptionFilter] = useState('MO'); // MO, DA_XU_LY, ALL
  const [resolveModal, setResolveModal] = useState(null); // exception object
  const [resolveAction, setResolveAction] = useState('XU_LY_THU_CONG_KHOP_DON');
  const [resolveNote, setResolveNote] = useState('');

  // 3. Sổ cái dòng tiền
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [selectedLedgerIds, setSelectedLedgerIds] = useState([]);
  const [ledgerFilter, setLedgerFilter] = useState('ALL'); // ALL, CHUA_DOI_SOAT, DA_DOI_SOAT

  // 4. Yêu cầu đổi tài khoản
  const [accountChanges, setAccountChanges] = useState([]);

  const showNotification = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeSubTab === 'accounts') {
        const res = await fetchGraphQL(`
          query {
            tatCaTaiKhoanDoiTac {
              id
              nganHang
              soTaiKhoanChe
              soTaiKhoanDayDu
              tenChuTaiKhoan
              maSoThue
              moiTruong
              trangThai
              ketNoi
              lanKiemTraCuoi
              diaChiNhanThongBao
              diaChiWebhookChung
              partnerId
              partnerName
              thoiDiemXacMinh
              nguoiXacMinhTen
              lyDoTuChoi
              lyDoTamNgung
            }
          }
        `);
        const accList = res?.tatCaTaiKhoanDoiTac || res?.data?.tatCaTaiKhoanDoiTac;
        if (accList) {
          setAccounts(accList);
        }
      } else if (activeSubTab === 'exceptions') {
        const res = await fetchGraphQL(`
          query {
            giaoDichCanXuLy {
              id
              loai
              soTienNhan
              soTienYeuCau
              noiDungChuyenKhoan
              ngayGiaoDich
              maThanhToanTachDuoc
              intentId
              orderId
              accountId
              tenChuTaiKhoan
              nganHang
              trangThai
              ghiChu
              huongXuLy
              nguoiXuLy
              xuLyLuc
            }
          }
        `);
        const exList = res?.giaoDichCanXuLy || res?.data?.giaoDichCanXuLy;
        if (exList) {
          setExceptions(exList);
        }
      } else if (activeSubTab === 'ledger') {
        const res = await fetchGraphQL(`
          query {
            soCaiDongTienSuKien {
              id
              loai
              eventId
              eventTitle
              partnerId
              partnerName
              orderId
              soTien
              thamChieu
              trangThaiDoiSoat
              doiSoatBoiTen
              doiSoatLuc
              ghiChu
              taoLuc
            }
          }
        `);
        const ledgerList = res?.soCaiDongTienSuKien || res?.data?.soCaiDongTienSuKien;
        if (ledgerList) {
          setLedgerEntries(ledgerList);
        }
      } else if (activeSubTab === 'account_changes') {
        const res = await fetchGraphQL(`
          query {
            danhSachYeuCauDoiTaiKhoan {
              id
              eventId
              eventTitle
              taiKhoanHienTai {
                nganHang
                soTaiKhoanChe
                tenChuTaiKhoan
              }
              taiKhoanMoi {
                nganHang
                soTaiKhoanChe
                tenChuTaiKhoan
              }
              lyDo
              trangThai
              nguoiYeuCau
              ngayYeuCau
            }
          }
        `);
        const changeList = res?.danhSachYeuCauDoiTaiKhoan || res?.data?.danhSachYeuCauDoiTaiKhoan;
        if (changeList) {
          setAccountChanges(changeList);
        }
      }
    } catch (err) {
      console.error(err);
      showNotification('Lỗi khi tải dữ liệu: ' + (err.message || 'Không thể kết nối'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeSubTab]);

  // Hành động tài khoản
  const handleApproveAccount = async (id) => {
    if (!window.confirm('Xác nhận duyệt tài khoản nhận tiền này?')) return;
    try {
      const res = await fetchGraphQL(`
        mutation {
          duyetTaiKhoan(id: "${id}") {
            id
            trangThai
          }
        }
      `);
      if (res?.errors?.length) {
        throw new Error(res.errors[0].message);
      }
      showNotification('Đã duyệt tài khoản thành công!');
      loadData();
    } catch (err) {
      alert('Không thể duyệt: ' + err.message);
    }
  };

  const handleRejectAccount = async () => {
    if (!rejectReason.trim()) {
      alert('Vui lòng nhập lý do từ chối');
      return;
    }
    try {
      const res = await fetchGraphQL(`
        mutation {
          tuChoiTaiKhoan(id: "${rejectModal}", lyDo: "${rejectReason.replace(/"/g, '\\"')}") {
            id
            trangThai
          }
        }
      `);
      if (res?.errors?.length) {
        throw new Error(res.errors[0].message);
      }
      showNotification('Đã từ chối tài khoản!');
      setRejectModal(null);
      setRejectReason('');
      loadData();
    } catch (err) {
      alert('Lỗi: ' + err.message);
    }
  };

  const handleSuspendAccount = async () => {
    if (!suspendReason.trim()) {
      alert('Vui lòng nhập lý do tạm ngưng');
      return;
    }
    try {
      const res = await fetchGraphQL(`
        mutation {
          tamNgungTaiKhoan(id: "${suspendModal}", lyDo: "${suspendReason.replace(/"/g, '\\"')}") {
            id
            trangThai
          }
        }
      `);
      if (res?.errors?.length) {
        throw new Error(res.errors[0].message);
      }
      showNotification('Đã tạm ngưng tài khoản!');
      setSuspendModal(null);
      setSuspendReason('');
      loadData();
    } catch (err) {
      alert('Lỗi: ' + err.message);
    }
  };

  const handleReactivateAccount = async (id) => {
    if (!window.confirm('Kích hoạt lại tài khoản này?')) return;
    try {
      const res = await fetchGraphQL(`
        mutation {
          kichHoatLaiTaiKhoan(id: "${id}") {
            id
            trangThai
          }
        }
      `);
      if (res?.errors?.length) {
        throw new Error(res.errors[0].message);
      }
      showNotification('Đã kích hoạt lại tài khoản thành công!');
      loadData();
    } catch (err) {
      alert('Lỗi: ' + err.message);
    }
  };

  // Hành động xử lý giao dịch lệch
  const handleResolveException = async () => {
    if (!resolveNote.trim()) {
      alert('Vui lòng nhập ghi chú xử lý để lưu vết kiểm toán');
      return;
    }
    try {
      const res = await fetchGraphQL(`
        mutation {
          xuLyGiaoDichLech(
            id: "${resolveModal.id}", 
            huongXuLy: "${resolveAction}", 
            ghiChu: "${resolveNote.replace(/"/g, '\\"')}"
          )
        }
      `);
      if (res?.errors?.length) {
        throw new Error(res.errors[0].message);
      }
      showNotification('Đã xử lý giao dịch lệch thành công!');
      setResolveModal(null);
      setResolveNote('');
      loadData();
    } catch (err) {
      alert('Lỗi: ' + err.message);
    }
  };

  // Đối soát sổ cái
  const handleReconcileLedger = async () => {
    if (selectedLedgerIds.length === 0) {
      alert('Vui lòng chọn ít nhất một bút toán sổ cái để đối soát');
      return;
    }
    try {
      const res = await fetchGraphQL(`
        mutation {
          danhDauDaDoiSoat(ledgerIds: ${JSON.stringify(selectedLedgerIds)})
        }
      `);
      if (res?.errors?.length) {
        throw new Error(res.errors[0].message);
      }
      showNotification(`Đã đánh dấu đối soát thành công ${selectedLedgerIds.length} bút toán!`);
      setSelectedLedgerIds([]);
      loadData();
    } catch (err) {
      alert('Lỗi: ' + err.message);
    }
  };

  // Duyệt đổi tài khoản sự kiện
  const handleApproveAccountChange = async (reqId) => {
    if (!window.confirm('Xác nhận duyệt thay đổi tài khoản nhận tiền cho sự kiện này?')) return;
    try {
      const res = await fetchGraphQL(`
        mutation {
          duyetDoiTaiKhoanSuKien(yeuCauId: "${reqId}")
        }
      `);
      if (res?.errors?.length) {
        throw new Error(res.errors[0].message);
      }
      showNotification('Đã duyệt thay đổi tài khoản thành công!');
      loadData();
    } catch (err) {
      alert('Lỗi: ' + err.message);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'DA_XAC_MINH':
        return <span className="status-badge live"><CheckCircle2 size={13} /> Đã xác minh</span>;
      case 'CHO_DUYET':
        return <span className="status-badge standby" style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#eab308' }}><Clock size={13} /> Chờ duyệt</span>;
      case 'TAM_NGUNG':
        return <span className="status-badge alert" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}><AlertTriangle size={13} /> Tạm ngưng</span>;
      case 'TU_CHOI':
        return <span className="status-badge alert"><X size={13} /> Đã từ chối</span>;
      case 'NHAP':
        return <span className="status-badge standby">Bản nháp</span>;
      default:
        return <span className="status-badge">{status}</span>;
    }
  };

  const getExceptionTypeBadge = (loai) => {
    switch (loai) {
      case 'THIEU_TIEN':
        return <span style={{ color: '#ef4444', fontWeight: 600 }}>Thiếu tiền vé</span>;
      case 'THUA_TIEN':
        return <span style={{ color: '#eab308', fontWeight: 600 }}>Thừa tiền vé</span>;
      case 'TRE_HAN':
        return <span style={{ color: '#f97316', fontWeight: 600 }}>Chuyển trễ hạn</span>;
      case 'TRUNG_THANH_TOAN':
        return <span style={{ color: '#64748B', fontWeight: 600 }}>Trùng thanh toán</span>;
      case 'KHONG_RO_DON':
        return <span style={{ color: '#3b82f6', fontWeight: 600 }}>Không rõ đơn hàng</span>;
      case 'SAI_TAI_KHOAN':
        return <span style={{ color: '#D97706', fontWeight: 600 }}>Sai tài khoản nhận</span>;
      default:
        return <span>{loai}</span>;
    }
  };

  const filteredAccounts = accounts.filter(acc => {
    if (accountFilter === 'ALL') return true;
    return acc.trangThai === accountFilter;
  });

  const filteredExceptions = exceptions.filter(ex => {
    if (exceptionFilter === 'ALL') return true;
    return ex.trangThai === exceptionFilter;
  });

  const filteredLedger = ledgerEntries.filter(entry => {
    if (ledgerFilter === 'ALL') return true;
    return entry.trangThaiDoiSoat === ledgerFilter;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Toast thông báo */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 9999,
          background: 'var(--card-bg, #1e293b)',
          border: '1px solid var(--daylight)',
          padding: '12px 20px',
          borderRadius: 8,
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <CheckCircle2 size={18} color="var(--daylight)" />
          <span>{toast}</span>
        </div>
      )}

      {/* Tiêu đề & Thanh điều hướng phân hệ */}
      <div className="placard" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CreditCard size={22} color="var(--daylight)" />
              Cổng Kiểm Soát Thanh Toán SePay (Mô Hình A - Đối Tác Tự Bán Vé)
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-secondary, #94a3b8)' }}>
              Duyệt tài khoản nhận tiền vé, giải quyết giao dịch lệch, và đối soát sổ cái dòng tiền vé bất biến
            </p>
          </div>
          <button className="btn outline" onClick={loadData} disabled={loading} style={{ fontSize: '0.84rem' }}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            Làm mới dữ liệu
          </button>
        </div>

        {/* Thanh Tabs */}
        <div style={{ display: 'flex', gap: 8, marginTop: 16, borderTop: '1px solid var(--border-subtle, #334155)', paddingTop: 14, flexWrap: 'wrap' }}>
          <button
            className={`btn ${activeSubTab === 'accounts' ? '' : 'outline'}`}
            style={{ fontSize: '0.84rem', padding: '6px 14px' }}
            onClick={() => setActiveSubTab('accounts')}
          >
            <ShieldCheck size={15} /> 1. Tài khoản đối tác ({accounts.filter(a => a.trangThai === 'CHO_DUYET').length} chờ duyệt)
          </button>
          <button
            className={`btn ${activeSubTab === 'exceptions' ? '' : 'outline'}`}
            style={{ fontSize: '0.84rem', padding: '6px 14px' }}
            onClick={() => setActiveSubTab('exceptions')}
          >
            <AlertTriangle size={15} /> 2. Hàng chờ giao dịch lệch ({exceptions.filter(e => e.trangThai === 'MO').length})
          </button>
          <button
            className={`btn ${activeSubTab === 'ledger' ? '' : 'outline'}`}
            style={{ fontSize: '0.84rem', padding: '6px 14px' }}
            onClick={() => setActiveSubTab('ledger')}
          >
            <FileText size={15} /> 3. Sổ cái dòng tiền & Đối soát
          </button>
          <button
            className={`btn ${activeSubTab === 'account_changes' ? '' : 'outline'}`}
            style={{ fontSize: '0.84rem', padding: '6px 14px' }}
            onClick={() => setActiveSubTab('account_changes')}
          >
            <RefreshCw size={15} /> 4. Đổi tài khoản sự kiện ({accountChanges.filter(c => c.trangThai === 'CHO_DUYET').length})
          </button>
        </div>
      </div>

      {/* ══ PHÂN HỆ 1: TÀI KHOẢN ĐỐI TÁC ══ */}
      {activeSubTab === 'accounts' && (
        <div className="placard" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>
              Danh sách tài khoản ngân hàng nhận tiền vé của đối tác
            </h3>
            <div style={{ display: 'flex', gap: 8 }}>
              {['ALL', 'CHO_DUYET', 'DA_XAC_MINH', 'TAM_NGUNG', 'TU_CHOI'].map(st => (
                <button
                  key={st}
                  className={`btn ${accountFilter === st ? '' : 'outline'}`}
                  style={{ fontSize: '0.76rem', padding: '4px 10px' }}
                  onClick={() => setAccountFilter(st)}
                >
                  {st === 'ALL' ? 'Tất cả' : st === 'CHO_DUYET' ? 'Chờ duyệt' : st === 'DA_XAC_MINH' ? 'Đã xác minh' : st === 'TAM_NGUNG' ? 'Tạm ngưng' : 'Từ chối'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle, #334155)', color: 'var(--text-secondary, #94a3b8)' }}>
                  <th style={{ padding: '10px 8px' }}>Đối tác</th>
                  <th style={{ padding: '10px 8px' }}>Ngân hàng</th>
                  <th style={{ padding: '10px 8px' }}>Số tài khoản</th>
                  <th style={{ padding: '10px 8px' }}>Chủ tài khoản</th>
                  <th style={{ padding: '10px 8px' }}>Mã số thuế</th>
                  <th style={{ padding: '10px 8px' }}>Môi trường</th>
                  <th style={{ padding: '10px 8px' }}>Trạng thái</th>
                  <th style={{ padding: '10px 8px' }}>Kiểm tra kết nối</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                      Không có tài khoản nào phù hợp bộ lọc
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map(acc => (
                    <tr key={acc.id} style={{ borderBottom: '1px solid var(--border-subtle, #1e293b)' }}>
                      <td style={{ padding: '12px 8px', fontWeight: 600 }}>{acc.partnerName || 'Chưa cập nhật'}</td>
                      <td style={{ padding: '12px 8px' }}>{acc.nganHang}</td>
                      <td style={{ padding: '12px 8px', fontFamily: 'monospace', fontWeight: 600 }}>
                        {acc.soTaiKhoanDayDu || acc.soTaiKhoanChe}
                      </td>
                      <td style={{ padding: '12px 8px' }}>{acc.tenChuTaiKhoan}</td>
                      <td style={{ padding: '12px 8px' }}>{acc.maSoThue || '—'}</td>
                      <td style={{ padding: '12px 8px' }}>
                        <span style={{ fontSize: '0.75rem', padding: '2px 6px', borderRadius: 4, background: acc.moiTruong === 'THAT' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(148, 163, 184, 0.15)', color: acc.moiTruong === 'THAT' ? '#22c55e' : '#94a3b8' }}>
                          {acc.moiTruong === 'THAT' ? 'Chính thức' : 'Thử nghiệm'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 8px' }}>{getStatusBadge(acc.trangThai)}</td>
                      <td style={{ padding: '12px 8px' }}>
                        {acc.ketNoi === 'DAT' ? (
                          <span style={{ color: '#22c55e', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <CheckCircle2 size={13} /> Đạt
                          </span>
                        ) : acc.ketNoi === 'DANG_CHO_GIAO_DICH_THU' ? (
                          <span style={{ color: '#eab308' }}>Đang chờ GD thử</span>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)' }}>Chưa kiểm tra</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          {acc.trangThai === 'CHO_DUYET' && (
                            <>
                              <button
                                className="btn"
                                style={{ fontSize: '0.76rem', padding: '4px 10px', background: '#22c55e', borderColor: '#22c55e' }}
                                onClick={() => handleApproveAccount(acc.id)}
                              >
                                <Check size={13} /> Duyệt
                              </button>
                              <button
                                className="btn outline"
                                style={{ fontSize: '0.76rem', padding: '4px 10px', color: '#ef4444', borderColor: '#ef4444' }}
                                onClick={() => setRejectModal(acc.id)}
                              >
                                <X size={13} /> Từ chối
                              </button>
                            </>
                          )}
                          {acc.trangThai === 'DA_XAC_MINH' && (
                            <button
                              className="btn outline"
                              style={{ fontSize: '0.76rem', padding: '4px 8px', color: '#f59e0b', borderColor: '#f59e0b' }}
                              onClick={() => setSuspendModal(acc.id)}
                            >
                              Tạm ngưng
                            </button>
                          )}
                          {acc.trangThai === 'TAM_NGUNG' && (
                            <button
                              className="btn outline"
                              style={{ fontSize: '0.76rem', padding: '4px 8px', color: '#22c55e', borderColor: '#22c55e' }}
                              onClick={() => handleReactivateAccount(acc.id)}
                            >
                              Kích hoạt lại
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══ PHÂN HỆ 2: HÀNG CHỜ GIAO DỊCH LỆCH ══ */}
      {activeSubTab === 'exceptions' && (
        <div className="placard" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>
                Hàng chờ xử lý biến động số dư bất thường (Giao dịch lệch)
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Các giao dịch thiếu tiền, thừa tiền, trễ hạn, trùng hoặc không rõ đơn cần Kế toán can thiệp
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {['MO', 'DA_XU_LY', 'ALL'].map(st => (
                <button
                  key={st}
                  className={`btn ${exceptionFilter === st ? '' : 'outline'}`}
                  style={{ fontSize: '0.76rem', padding: '4px 10px' }}
                  onClick={() => setExceptionFilter(st)}
                >
                  {st === 'MO' ? 'Cần xử lý' : st === 'DA_XU_LY' ? 'Đã giải quyết' : 'Tất cả'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle, #334155)', color: 'var(--text-secondary, #94a3b8)' }}>
                  <th style={{ padding: '10px 8px' }}>Thời điểm</th>
                  <th style={{ padding: '10px 8px' }}>Loại lệch</th>
                  <th style={{ padding: '10px 8px' }}>Số tiền nhận</th>
                  <th style={{ padding: '10px 8px' }}>Số tiền yêu cầu</th>
                  <th style={{ padding: '10px 8px' }}>Mã nhận diện</th>
                  <th style={{ padding: '10px 8px' }}>Nội dung CK</th>
                  <th style={{ padding: '10px 8px' }}>Trạng thái</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredExceptions.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                      Không có giao dịch lệch nào trong hàng chờ
                    </td>
                  </tr>
                ) : (
                  filteredExceptions.map(ex => (
                    <tr key={ex.id} style={{ borderBottom: '1px solid var(--border-subtle, #1e293b)' }}>
                      <td style={{ padding: '12px 8px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                        {ex.ngayGiaoDich || '—'}
                      </td>
                      <td style={{ padding: '12px 8px' }}>{getExceptionTypeBadge(ex.loai)}</td>
                      <td style={{ padding: '12px 8px', fontWeight: 600, color: '#22c55e' }}>
                        {new Intl.NumberFormat('vi-VN').format(ex.soTienNhan || 0)} đ
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        {ex.soTienYeuCau ? `${new Intl.NumberFormat('vi-VN').format(ex.soTienYeuCau)} đ` : '—'}
                      </td>
                      <td style={{ padding: '12px 8px', fontFamily: 'monospace', fontWeight: 600 }}>
                        {ex.maThanhToanTachDuoc || 'Không rõ'}
                      </td>
                      <td style={{ padding: '12px 8px', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={ex.noiDungChuyenKhoan}>
                        {ex.noiDungChuyenKhoan}
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 4, background: ex.trangThai === 'MO' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)', color: ex.trangThai === 'MO' ? '#ef4444' : '#22c55e', fontWeight: 600 }}>
                          {ex.trangThai === 'MO' ? 'Chờ xử lý' : 'Đã xử lý'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        {ex.trangThai === 'MO' ? (
                          <button
                            className="btn"
                            style={{ fontSize: '0.76rem', padding: '4px 10px' }}
                            onClick={() => {
                              setResolveModal(ex);
                              setResolveAction('XU_LY_THU_CONG_KHOP_DON');
                              setResolveNote('');
                            }}
                          >
                            Xử lý
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }} title={ex.ghiChu}>
                            {ex.huongXuLy}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══ PHÂN HỆ 3: SỔ CÁI DÒNG TIỀN & ĐỐI SOÁT ══ */}
      {activeSubTab === 'ledger' && (
        <div className="placard" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>
                Sổ cái dòng tiền vé bất biến (Chỉ ghi tăng, không sửa xóa)
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Bằng chứng kiểm toán đối soát từng đồng tiền vé thực thu với sao kê ngân hàng
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                {['ALL', 'CHUA_DOI_SOAT', 'DA_DOI_SOAT'].map(st => (
                  <button
                    key={st}
                    className={`btn ${ledgerFilter === st ? '' : 'outline'}`}
                    style={{ fontSize: '0.76rem', padding: '4px 10px' }}
                    onClick={() => setLedgerFilter(st)}
                  >
                    {st === 'ALL' ? 'Tất cả' : st === 'CHUA_DOI_SOAT' ? 'Chưa đối soát' : 'Đã đối soát'}
                  </button>
                ))}
              </div>
              {selectedLedgerIds.length > 0 && (
                <button
                  className="btn"
                  style={{ fontSize: '0.76rem', padding: '6px 12px', background: '#22c55e', borderColor: '#22c55e' }}
                  onClick={handleReconcileLedger}
                >
                  <CheckCheck size={14} /> Xác nhận đối soát ({selectedLedgerIds.length})
                </button>
              )}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle, #334155)', color: 'var(--text-secondary, #94a3b8)' }}>
                  <th style={{ padding: '10px 8px', width: 40 }}>
                    <input
                      type="checkbox"
                      checked={selectedLedgerIds.length > 0 && selectedLedgerIds.length === filteredLedger.filter(e => e.trangThaiDoiSoat === 'CHUA_DOI_SOAT').length}
                      onChange={(e) => {
                        if (e.target.checked) {
                          const unrec = filteredLedger.filter(item => item.trangThaiDoiSoat === 'CHUA_DOI_SOAT').map(item => item.id);
                          setSelectedLedgerIds(unrec);
                        } else {
                          setSelectedLedgerIds([]);
                        }
                      }}
                    />
                  </th>
                  <th style={{ padding: '10px 8px' }}>Thời điểm</th>
                  <th style={{ padding: '10px 8px' }}>Loại bút toán</th>
                  <th style={{ padding: '10px 8px' }}>Sự kiện / Đối tác</th>
                  <th style={{ padding: '10px 8px' }}>Số tiền (VND)</th>
                  <th style={{ padding: '10px 8px' }}>Tham chiếu GD</th>
                  <th style={{ padding: '10px 8px' }}>Trạng thái đối soát</th>
                  <th style={{ padding: '10px 8px' }}>Người đối soát</th>
                </tr>
              </thead>
              <tbody>
                {filteredLedger.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                      Chưa có bút toán nào trong sổ cái
                    </td>
                  </tr>
                ) : (
                  filteredLedger.map(entry => {
                    const isReconciled = entry.trangThaiDoiSoat === 'DA_DOI_SOAT';
                    return (
                      <tr key={entry.id} style={{ borderBottom: '1px solid var(--border-subtle, #1e293b)' }}>
                        <td style={{ padding: '12px 8px' }}>
                          {!isReconciled && (
                            <input
                              type="checkbox"
                              checked={selectedLedgerIds.includes(entry.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedLedgerIds(prev => [...prev, entry.id]);
                                } else {
                                  setSelectedLedgerIds(prev => prev.filter(x => x !== entry.id));
                                }
                              }}
                            />
                          )}
                        </td>
                        <td style={{ padding: '12px 8px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                          {entry.taoLuc}
                        </td>
                        <td style={{ padding: '12px 8px', fontWeight: 600 }}>
                          {entry.loai === 'GIAO_DICH_GOC' ? 'Giao dịch gốc' : entry.loai === 'DAO_BUT_TOAN' ? 'Đảo bút toán' : 'Điều chỉnh lệch'}
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <div>{entry.eventTitle || 'Sự kiện'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{entry.partnerName}</div>
                        </td>
                        <td style={{ padding: '12px 8px', fontWeight: 600, color: entry.soTien < 0 ? '#ef4444' : '#22c55e' }}>
                          {new Intl.NumberFormat('vi-VN').format(entry.soTien)} đ
                        </td>
                        <td style={{ padding: '12px 8px', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                          {entry.thamChieu}
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          {isReconciled ? (
                            <span style={{ color: '#22c55e', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                              <CheckCircle2 size={13} /> Đã đối soát
                            </span>
                          ) : (
                            <span style={{ color: '#f59e0b', fontWeight: 600 }}>Chưa đối soát</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {entry.doiSoatBoiTen || '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══ PHÂN HỆ 4: ĐỔI TÀI KHOẢN SỰ KIỆN ══ */}
      {activeSubTab === 'account_changes' && (
        <div className="placard" style={{ padding: 20 }}>
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>
              Duyệt yêu cầu thay đổi tài khoản nhận tiền của sự kiện đã mở bán
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Theo quy tắc mục 6: Đổi tài khoản sự kiện khi đang mở bán phải được Quản lý / Kế toán trưởng phê duyệt
            </p>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle, #334155)', color: 'var(--text-secondary, #94a3b8)' }}>
                  <th style={{ padding: '10px 8px' }}>Sự kiện</th>
                  <th style={{ padding: '10px 8px' }}>Tài khoản hiện tại</th>
                  <th style={{ padding: '10px 8px' }}>Tài khoản mới đề xuất</th>
                  <th style={{ padding: '10px 8px' }}>Lý do thay đổi</th>
                  <th style={{ padding: '10px 8px' }}>Người yêu cầu</th>
                  <th style={{ padding: '10px 8px' }}>Trạng thái</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {accountChanges.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                      Không có yêu cầu đổi tài khoản nào
                    </td>
                  </tr>
                ) : (
                  accountChanges.map(req => (
                    <tr key={req.id} style={{ borderBottom: '1px solid var(--border-subtle, #1e293b)' }}>
                      <td style={{ padding: '12px 8px', fontWeight: 600 }}>{req.eventTitle}</td>
                      <td style={{ padding: '12px 8px' }}>
                        {req.taiKhoanHienTai?.nganHang} - {req.taiKhoanHienTai?.soTaiKhoanChe}
                      </td>
                      <td style={{ padding: '12px 8px', color: '#22c55e', fontWeight: 600 }}>
                        {req.taiKhoanMoi?.nganHang} - {req.taiKhoanMoi?.soTaiKhoanChe}
                      </td>
                      <td style={{ padding: '12px 8px' }}>{req.lyDo}</td>
                      <td style={{ padding: '12px 8px' }}>{req.nguoiYeuCau}</td>
                      <td style={{ padding: '12px 8px' }}>
                        <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 4, background: req.trangThai === 'CHO_DUYET' ? 'rgba(234, 179, 8, 0.15)' : 'rgba(34, 197, 94, 0.15)', color: req.trangThai === 'CHO_DUYET' ? '#eab308' : '#22c55e' }}>
                          {req.trangThai === 'CHO_DUYET' ? 'Chờ duyệt' : 'Đã duyệt'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        {req.trangThai === 'CHO_DUYET' && (
                          <button
                            className="btn"
                            style={{ fontSize: '0.76rem', padding: '4px 10px', background: '#22c55e', borderColor: '#22c55e' }}
                            onClick={() => handleApproveAccountChange(req.id)}
                          >
                            <Check size={13} /> Duyệt đổi
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL TỪ CHỐI TÀI KHOẢN */}
      {rejectModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 450, width: '100%', padding: 24, borderRadius: 12 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.1rem', fontWeight: 600, color: '#ef4444' }}>
              Từ chối duyệt tài khoản nhận tiền
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Vui lòng cung cấp lý do cụ thể để đối tác điều chỉnh thông tin hoặc bổ sung hồ sơ pháp lý:
            </p>
            <textarea
              style={{ width: '100%', minHeight: 90, padding: 10, borderRadius: 6, border: '1px solid var(--border-subtle)', background: 'var(--input-bg)', color: 'var(--text-primary)', fontSize: '0.85rem' }}
              placeholder="Ví dụ: Tên chủ tài khoản không khớp với giấy phép đăng ký kinh doanh..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button className="btn outline" onClick={() => { setRejectModal(null); setRejectReason(''); }}>
                Hủy
              </button>
              <button className="btn" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={handleRejectAccount}>
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TẠM NGƯNG TÀI KHOẢN */}
      {suspendModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 450, width: '100%', padding: 24, borderRadius: 12 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.1rem', fontWeight: 600, color: '#f59e0b' }}>
              Tạm ngưng tài khoản nhận tiền
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Khi tạm ngưng, các sự kiện gắn tài khoản này sẽ bị chặn mở bán vé mới:
            </p>
            <textarea
              style={{ width: '100%', minHeight: 90, padding: 10, borderRadius: 6, border: '1px solid var(--border-subtle)', background: 'var(--input-bg)', color: 'var(--text-primary)', fontSize: '0.85rem' }}
              placeholder="Nhập lý do tạm ngưng tài khoản..."
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button className="btn outline" onClick={() => { setSuspendModal(null); setSuspendReason(''); }}>
                Hủy
              </button>
              <button className="btn" style={{ background: '#f59e0b', borderColor: '#f59e0b' }} onClick={handleSuspendAccount}>
                Xác nhận tạm ngưng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XỬ LÝ GIAO DỊCH LỆCH */}
      {resolveModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: 20
        }}>
          <div className="placard" style={{ maxWidth: 500, width: '100%', padding: 24, borderRadius: 12 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.1rem', fontWeight: 600 }}>
              Xử lý biến động số dư bất thường
            </h3>
            <div style={{ background: 'var(--hover-bg)', padding: 12, borderRadius: 8, fontSize: '0.85rem', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div><strong>Loại lệch:</strong> {getExceptionTypeBadge(resolveModal.loai)}</div>
              <div><strong>Số tiền nhận được:</strong> {new Intl.NumberFormat('vi-VN').format(resolveModal.soTienNhan)} đ</div>
              {resolveModal.soTienYeuCau && <div><strong>Số tiền đơn vé:</strong> {new Intl.NumberFormat('vi-VN').format(resolveModal.soTienYeuCau)} đ</div>}
              <div><strong>Nội dung:</strong> {resolveModal.noiDungChuyenKhoan}</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Phương án xử lý:
                </label>
                <select
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border-subtle)', background: 'var(--input-bg)', color: 'var(--text-primary)' }}
                  value={resolveAction}
                  onChange={(e) => setResolveAction(e.target.value)}
                >
                  <option value="XU_LY_THU_CONG_KHOP_DON">Khớp thủ công &amp; Phát hành vé</option>
                  <option value="XAC_NHAN_DA_HOAN_TIEN">Xác nhận đã hoàn tiền về cho khách hàng</option>
                  <option value="XAC_NHAN_BO_QUA">Bỏ qua giao dịch (Ghi sổ xử lý ngoại lệ)</option>
                  <option value="CHUYEN_TIEN_VE_CHO_KHAC">Chuyển tiền vé sang đơn hàng khác</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Ghi chú kiểm toán (Bắt buộc):
                </label>
                <textarea
                  style={{ width: '100%', minHeight: 80, padding: 10, borderRadius: 6, border: '1px solid var(--border-subtle)', background: 'var(--input-bg)', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                  placeholder="Ghi rõ lý do quyết định, số phiếu chi hoàn tiền hoặc tham chiếu biên lai..."
                  value={resolveNote}
                  onChange={(e) => setResolveNote(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button className="btn outline" onClick={() => setResolveModal(null)}>
                Hủy
              </button>
              <button className="btn" onClick={handleResolveException}>
                Lưu kết quả xử lý
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
