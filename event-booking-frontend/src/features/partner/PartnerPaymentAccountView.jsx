import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { createAppSocket } from '../../api/config';
import {
  CreditCard, CheckCircle2, Clock, AlertTriangle, ShieldCheck, 
  Copy, RefreshCw, Plus, Key, ArrowRight, ExternalLink, Info, Check, X
} from 'lucide-react';

export default function PartnerPaymentAccountView({ currentUser, onNavigate }) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newKeyResult, setNewKeyResult] = useState(null); // { accountId, key }
  const [testModalData, setTestModalData] = useState(null); // { testData, account }
  const [toast, setToast] = useState('');
  const [copiedField, setCopiedField] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    nganHang: 'MBBank',
    soTaiKhoan: '',
    soTaiKhoanPhu: '',
    tenChuTaiKhoan: '',
    maSoThue: '',
    moiTruong: 'THAT'
  });

  const showNotification = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const copyToClipboard = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    showNotification(`Đã sao chép: ${text}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query {
          taiKhoanNhanTienCuaToi {
            id
            nganHang
            soTaiKhoanChe
            soTaiKhoanDayDu
            soTaiKhoanPhu
            tenChuTaiKhoan
            maSoThue
            moiTruong
            trangThai
            ketNoi
            lanKiemTraCuoi
            diaChiNhanThongBao
            diaChiWebhookChung
            coKhoaThongBao
            khoaThongBaoBon
            thoiDiemXacMinh
            nguoiXacMinhTen
            lyDoTuChoi
            lyDoTamNgung
          }
        }
      `);
      if (res?.taiKhoanNhanTienCuaToi) {
        setAccounts(res.taiKhoanNhanTienCuaToi);
      }
    } catch (err) {
      console.error('Lỗi tải tài khoản:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAccounts();
    const socket = createAppSocket();
    socket.on('sepay-connection-tested', (payload) => {
      showNotification(`Đã nhận Webhook kiểm tra kết nối SePay thành công (${payload?.code || 'Đạt'})!`);
      setTestModalData(null);
      loadAccounts();
    });
    return () => socket.disconnect();
  }, []);

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    if (!formData.nganHang || !formData.soTaiKhoan || !formData.tenChuTaiKhoan) {
      alert('Vui lòng điền đầy đủ ngân hàng, số tài khoản và tên chủ tài khoản!');
      return;
    }
    try {
      const res = await fetchGraphQL(`
        mutation KhaiBao($input: KhaiBaoTaiKhoanInput!) {
          khaiBaoTaiKhoanNhanTien(input: $input) {
            id
            nganHang
            soTaiKhoanChe
            trangThai
            khoaGoc
          }
        }
      `, { input: formData });

      const created = res?.khaiBaoTaiKhoanNhanTien;
      if (created) {
        showNotification('Khai báo tài khoản nhận tiền vé thành công! Hãy lưu khóa tích hợp và kiểm tra kết nối.');
        setShowAddModal(false);
        if (created.khoaGoc) {
          setNewKeyResult({
            accountId: created.id,
            key: created.khoaGoc
          });
        }
        setFormData({
          nganHang: 'MBBank',
          soTaiKhoan: '',
          soTaiKhoanPhu: '',
          tenChuTaiKhoan: '',
          maSoThue: '',
          moiTruong: 'THAT'
        });
        loadAccounts();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRotateKey = async (accId) => {
    if (!window.confirm('Khóa xác thực cũ sẽ lập tức mất hiệu lực! Bạn có chắc muốn tạo khóa xác thực mới không?')) return;
    try {
      const res = await fetchGraphQL(`
        mutation {
          taoKhoaThongBao(id: "${accId}") {
            khoaGoc
          }
        }
      `);
      if (res?.taoKhoaThongBao?.khoaGoc) {
        setNewKeyResult({
          accountId: accId,
          key: res.taoKhoaThongBao.khoaGoc
        });
        loadAccounts();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleStartTestConnection = async (acc) => {
    try {
      const res = await fetchGraphQL(`
        mutation {
          taoGiaoDichKiemTraKetNoi(id: "${acc.id}") {
            intentId
            soTien
            nganHang
            soTaiKhoan
            tenChuTaiKhoan
            noiDungChuyenKhoan
            hetHanLuc
            duongDanAnhQr
            trangThai
          }
        }
      `);
      if (res?.taoGiaoDichKiemTraKetNoi) {
        setTestModalData({
          account: acc,
          testData: res.taoGiaoDichKiemTraKetNoi
        });
        loadAccounts();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSimulateWebhookTest = async (accId) => {
    try {
      const res = await fetchGraphQL(`
        mutation {
          giaLapWebhookKiemTraKetNoi(id: "${accId}") {
            id
            ketNoi
          }
        }
      `);
      if (res?.giaLapWebhookKiemTraKetNoi?.ketNoi === 'DAT') {
        showNotification('Giả lập Webhook SePay thành công! Trạng thái kết nối: Đạt.');
        setTestModalData(null);
        loadAccounts();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSubmitForApproval = async (accId) => {
    try {
      const res = await fetchGraphQL(`
        mutation {
          guiDuyetTaiKhoan(id: "${accId}") {
            id
            trangThai
          }
        }
      `);
      if (res?.guiDuyetTaiKhoan) {
        showNotification('Đã gửi tài khoản đến Phòng Kế toán để thẩm định và phê duyệt!');
        loadAccounts();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'DA_XAC_MINH':
        return <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10B981', border: '1px solid #10B981', fontWeight: 600 }}>✓ Đã xác minh</span>;
      case 'CHO_DUYET':
        return <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', border: '1px solid #F59E0B', fontWeight: 600 }}>Chờ duyệt</span>;
      case 'TU_CHOI':
        return <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#EF4444', border: '1px solid #EF4444', fontWeight: 600 }}>✕ Từ chối</span>;
      case 'TAM_NGUNG':
        return <span className="badge" style={{ background: 'rgba(148, 163, 184, 0.15)', color: '#94A3B8', border: '1px solid #94A3B8', fontWeight: 600 }}>⏸ Tạm ngưng</span>;
      case 'DA_THAY_THE':
        return <span className="badge" style={{ background: 'rgba(100, 116, 139, 0.15)', color: '#64748B', border: '1px solid #64748B' }}>Đã thay thế</span>;
      default:
        return <span className="badge" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38BDF8', border: '1px solid #38BDF8', fontWeight: 600 }}>Nháp</span>;
    }
  };

  const renderConnectionBadge = (status) => {
    switch (status) {
      case 'DAT':
        return <span style={{ color: '#10B981', fontWeight: 600, fontSize: '0.82rem' }}>● Kết nối SePay: Đạt</span>;
      case 'DANG_CHO_GIAO_DICH_THU':
        return <span style={{ color: '#F59E0B', fontWeight: 600, fontSize: '0.82rem' }}>● Đang chờ giao dịch thử...</span>;
      case 'THAT_BAI':
        return <span style={{ color: '#EF4444', fontWeight: 600, fontSize: '0.82rem' }}>● Thất bại (Cần thử lại)</span>;
      default:
        return <span style={{ color: '#94A3B8', fontSize: '0.82rem' }}>○ Chưa kiểm tra kết nối</span>;
    }
  };

  return (
    <div className="curtain-reveal" style={{ padding: '24px 32px' }}>
      {toast && (
        <div style={{
          position: 'fixed', top: 20, right: 20, zIndex: 9999,
          background: '#10B981', color: '#fff', padding: '12px 20px',
          borderRadius: 8, boxShadow: '0 4px 14px rgba(0,0,0,0.2)', fontWeight: 600
        }}>
          {toast}
        </div>
      )}

      {/* Tiêu đề & Giới thiệu chuẩn Mô hình A */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '0 0 6px' }}>
            <CreditCard size={26} color="var(--spotlight)" /> Tài Khoản Ngân Hàng Nhận Tiền Vé (Mô Hình A)
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Khán giả thanh toán vé sẽ chuyển khoản trực tiếp vào tài khoản ngân hàng của Đối tác thông qua cổng thông báo số dư SePay. Lumina không giữ tiền vé của bạn.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setShowAddModal(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', fontWeight: 600 }}
        >
          <Plus size={18} /> Khai Báo Tài Khoản Mới
        </button>
      </div>

      {/* Banner Hướng dẫn 3 bước thiết lập với SePay */}
      <div style={{
        background: 'rgba(56, 189, 248, 0.08)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        borderRadius: 12,
        padding: '16px 20px',
        marginBottom: 28,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 14
      }}>
        <Info size={22} color="#38BDF8" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
          <strong>Quy trình thiết lập kết nối nhận tiền vé:</strong>
          <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>
            <li><strong>Khai báo tài khoản:</strong> Nhập thông tin số tài khoản chính chủ của doanh nghiệp bạn.</li>
            <li><strong>Cấu hình SePay:</strong> Đăng nhập tài khoản SePay của bạn, vào mục <em>Tích hợp thông báo số dư</em>, dán <u>Địa chỉ nhận thông báo</u> và <u>Khóa xác thực Apikey</u> do Lumina cấp bên dưới.</li>
            <li><strong>Kiểm tra kết nối:</strong> Bấm <em>Tạo giao dịch thử</em> (2.000đ hoặc giả lập trên SePay). Khi kết nối <strong>Đạt</strong>, hãy bấm <em>Gửi duyệt</em> để Kế toán kích hoạt.</li>
          </ol>
        </div>
      </div>

      {/* Modal hiển thị khóa xác thực gốc (Chỉ hiện đúng 1 lần) */}
      {newKeyResult && (
        <div className="modal-overlay" onClick={() => setNewKeyResult(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <h3 style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8, color: '#F59E0B' }}>
              <Key size={20} /> Khóa Xác Thực Thông Báo Mới (Lưu ý quan trọng)
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Vì lý do an toàn bảo mật, khóa bí mật này <strong>chỉ hiển thị duy nhất một lần này</strong>. Hãy sao chép ngay và dán vào trường <strong>API Key</strong> trên cổng quản lý SePay của bạn:
            </p>

            <div style={{
              background: 'var(--card-bg, #1E293B)',
              border: '1px solid var(--border-color, #334155)',
              borderRadius: 8,
              padding: '12px 16px',
              fontFamily: 'monospace',
              fontSize: '0.9rem',
              color: '#38BDF8',
              wordBreak: 'break-all',
              margin: '14px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10
            }}>
              <span>{newKeyResult.key}</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => copyToClipboard(newKeyResult.key, 'apiKey')}
                style={{ flexShrink: 0 }}
              >
                {copiedField === 'apiKey' ? <Check size={14} color="#10B981" /> : <Copy size={14} />} Sao chép
              </button>
            </div>

            <div style={{ textAlign: 'right', marginTop: 18 }}>
              <button className="btn btn-primary" onClick={() => setNewKeyResult(null)}>
                Tôi Đã Lưu Khóa An Toàn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Giao dịch thử nghiệm kiểm tra kết nối */}
      {testModalData && (
        <div className="modal-overlay" onClick={() => setTestModalData(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 480, textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 8px' }}>Giao Dịch Thử Nghiệm Kết Nối SePay</h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Quét mã hoặc chuyển đúng số tiền và nội dung bên dưới (hoặc dùng tính năng giả lập trên SePay Thử Nghiệm) để hệ thống ghi nhận kết nối.
            </p>

            <div style={{ margin: '0 auto 16px', width: 200, height: 200, background: '#fff', padding: 8, borderRadius: 12 }}>
              <img src={testModalData.testData.duongDanAnhQr} alt="Mã QR Chuyển Khoản Thử" style={{ width: '100%', height: '100%' }} />
            </div>

            <div style={{ textAlign: 'left', background: 'rgba(255,255,255,0.03)', padding: '12px 16px', borderRadius: 8, fontSize: '0.84rem', lineHeight: 1.8 }}>
              <div>• Ngân hàng: <strong>{testModalData.testData.nganHang}</strong></div>
              <div>• Số tài khoản: <strong>{testModalData.testData.soTaiKhoan}</strong></div>
              <div>• Tên chủ tài khoản: <strong>{testModalData.testData.tenChuTaiKhoan}</strong></div>
              <div>• Số tiền: <strong style={{ color: '#10B981' }}>{testModalData.testData.soTien.toLocaleString('vi-VN')} đ</strong></div>
              <div>• Nội dung chuyển khoản: <strong style={{ color: '#F59E0B' }}>{testModalData.testData.noiDungChuyenKhoan}</strong></div>
            </div>

            <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn btn-ghost" onClick={() => { setTestModalData(null); loadAccounts(); }}>
                Đóng
              </button>
              <button
                className="btn outline"
                onClick={() => handleSimulateWebhookTest(testModalData.account.id)}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <CheckCircle2 size={15} /> Giả lập Webhook thử
              </button>
              <button className="btn btn-primary" onClick={loadAccounts} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <RefreshCw size={15} /> Kiểm tra trạng thái lại
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Danh sách tài khoản nhận tiền vé */}
      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>Đang tải danh sách tài khoản...</div>
      ) : accounts.length === 0 ? (
        <div className="panel" style={{ padding: 40, textAlign: 'center' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 18 }}>
            Bạn chưa khai báo tài khoản ngân hàng nào để nhận tiền vé cho các sự kiện thuộc Mô hình A.
          </p>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={16} /> Khai Báo Tài Khoản Đầu Tiên
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(460px, 1fr))', gap: 20 }}>
          {accounts.map(acc => (
            <div key={acc.id} className="panel" style={{ padding: 22, borderRadius: 14, border: '1px solid var(--border-color)', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-headline)' }}>
                    {acc.nganHang} • {acc.soTaiKhoanChe}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Chủ tài khoản: <strong>{acc.tenChuTaiKhoan}</strong>
                    {acc.maSoThue && <span> • MST: {acc.maSoThue}</span>}
                  </div>
                </div>
                <div>{renderStatusBadge(acc.trangThai)}</div>
              </div>

              {/* Thông tin kỹ thuật tích hợp SePay */}
              <div style={{ background: 'rgba(0,0,0,0.2)', padding: '12px 14px', borderRadius: 8, fontSize: '0.8rem', lineHeight: 1.8, marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Webhook URL chung (Khuyên dùng trên my.sepay.vn):</span>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => copyToClipboard(acc.diaChiWebhookChung || acc.diaChiNhanThongBao, `url_uni_${acc.id}`)}
                    style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                  >
                    {copiedField === `url_uni_${acc.id}` ? <Check size={12} color="#10B981" /> : <Copy size={12} />} Sao chép URL
                  </button>
                </div>
                <div style={{ fontFamily: 'monospace', wordBreak: 'break-all', color: '#38BDF8', fontWeight: 600, marginBottom: 6 }}>
                  {acc.diaChiWebhookChung || acc.diaChiNhanThongBao}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 6 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Webhook riêng theo tài khoản:</span>
                  <button
                    type="button"
                    className="btn btn-xs outline"
                    onClick={() => copyToClipboard(acc.diaChiNhanThongBao, `url_${acc.id}`)}
                    style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                  >
                    {copiedField === `url_${acc.id}` ? <Check size={12} color="#10B981" /> : <Copy size={12} />} Sao chép
                  </button>
                </div>
                <div style={{ fontFamily: 'monospace', wordBreak: 'break-all', color: 'var(--text-secondary)', fontSize: '0.74rem', marginBottom: 6 }}>
                  {acc.diaChiNhanThongBao}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 6 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Xác thực SePay: <strong>Không chứng thực</strong> hoặc <strong>API Key (•••• {acc.khoaThongBaoBon || 'chưa tạo'})</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-xs outline"
                    onClick={() => handleRotateKey(acc.id)}
                    style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                  >
                    <Key size={12} /> Tạo khóa mới
                  </button>
                </div>
              </div>

              {/* Trạng thái kết nối & Giao dịch thử */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
                <div>{renderConnectionBadge(acc.ketNoi)}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Môi trường: <strong style={{ color: acc.moiTruong === 'THAT' ? '#10B981' : '#F59E0B' }}>{acc.moiTruong === 'THAT' ? 'Thực tế' : 'Thử nghiệm'}</strong>
                </div>
              </div>

              {/* Thông báo lý do nếu bị Từ chối hoặc Tạm ngưng */}
              {acc.trangThai === 'TU_CHOI' && acc.lyDoTuChoi && (
                <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #EF4444', borderRadius: 6, padding: '8px 12px', color: '#FCA5A5', fontSize: '0.8rem', marginBottom: 12 }}>Lý do từ chối: {acc.lyDoTuChoi}
                </div>
              )}
              {acc.trangThai === 'TAM_NGUNG' && acc.lyDoTamNgung && (
                <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid #F59E0B', borderRadius: 6, padding: '8px 12px', color: '#FCD34D', fontSize: '0.8rem', marginBottom: 12 }}>
                  ⏸ Lý do tạm ngưng: {acc.lyDoTamNgung}
                </div>
              )}

              {/* Các nút hành động nghiệp vụ */}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
                {acc.ketNoi !== 'DAT' && (
                  <button
                    className="btn btn-sm"
                    onClick={() => handleStartTestConnection(acc)}
                    style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38BDF8', fontWeight: 600 }}
                  >
                    <RefreshCw size={14} /> Tạo Giao Dịch Thử
                  </button>
                )}

                {acc.trangThai === 'NHAP' && (
                  <button
                    className="btn btn-sm btn-primary"
                    disabled={acc.ketNoi !== 'DAT'}
                    onClick={() => handleSubmitForApproval(acc.id)}
                    title={acc.ketNoi !== 'DAT' ? 'Cần kiểm tra kết nối Đạt trước khi gửi duyệt' : ''}
                    style={{ opacity: acc.ketNoi === 'DAT' ? 1 : 0.5 }}
                  >
                    <ArrowRight size={14} /> Gửi Duyệt
                  </button>
                )}

                {acc.trangThai === 'DA_XAC_MINH' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#10B981', fontSize: '0.8rem', fontWeight: 600 }}>
                    <ShieldCheck size={16} /> Sẵn sàng gắn vào sự kiện
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Khai Báo Tài Khoản Mới */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <CreditCard size={20} color="var(--spotlight)" /> Khai Báo Tài Khoản Nhận Tiền Vé Mới
            </h3>

            <form onSubmit={handleCreateAccount} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                  Ngân hàng thụ hưởng *
                </label>
                <select
                  value={formData.nganHang}
                  onChange={e => setFormData({ ...formData, nganHang: e.target.value })}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--input-bg)' }}
                >
                  <option value="MBBank">MBBank (Ngân hàng Quân Đội)</option>
                  <option value="Vietcombank">Vietcombank (Ngân hàng TMCP Ngoại thương Việt Nam)</option>
                  <option value="BIDV">BIDV (Ngân hàng Đầu tư và Phát triển Việt Nam)</option>
                  <option value="VietinBank">VietinBank (Ngân hàng Công Thương Việt Nam)</option>
                  <option value="ACB">ACB (Ngân hàng Á Châu)</option>
                  <option value="Techcombank">Techcombank (Ngân hàng Kỹ Thương)</option>
                  <option value="OCB">OCB (Ngân hàng Phương Đông)</option>
                  <option value="TPBank">TPBank (Ngân hàng Tiên Phong)</option>
                  <option value="VPBank">VPBank (Ngân hàng Việt Nam Thịnh Vượng)</option>
                  <option value="Sacombank">Sacombank (Ngân hàng Sài Gòn Thương Tín)</option>
                  <option value="Agribank">Agribank (Ngân hàng Nông nghiệp &amp; PTNT)</option>
                  <option value="MSB">MSB (Ngân hàng Hàng Hải)</option>
                  <option value="VIB">VIB (Ngân hàng Quốc Tế)</option>
                  <option value="HDBank">HDBank (Ngân hàng Phát triển TP.HCM)</option>
                  <option value="KienlongBank">KienlongBank (Ngân hàng Kiên Long)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                  Số tài khoản nhận tiền *
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: 0974174376"
                  value={formData.soTaiKhoan}
                  onChange={e => setFormData({ ...formData, soTaiKhoan: e.target.value.replace(/\s+/g, '') })}
                  required
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--input-bg)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                  Tài khoản ảo SePay VA / subAccount (Tùy chọn - nếu ngân hàng yêu cầu VA)
                </label>
                <input
                  type="text"
                  placeholder="Để trống nếu chuyển trực tiếp vào STK chính (VD: VQRQ...)"
                  value={formData.soTaiKhoanPhu || ''}
                  onChange={e => setFormData({ ...formData, soTaiKhoanPhu: e.target.value.replace(/\s+/g, '') })}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--input-bg)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                  Tên chủ tài khoản (In hoa không dấu) *
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: CONG TY TNHH AM NHAC LUMINA"
                  value={formData.tenChuTaiKhoan}
                  onChange={e => setFormData({ ...formData, tenChuTaiKhoan: e.target.value.toUpperCase() })}
                  required
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--input-bg)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                  Mã số thuế doanh nghiệp (Tùy chọn)
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: 0312345678"
                  value={formData.maSoThue}
                  onChange={e => setFormData({ ...formData, maSoThue: e.target.value })}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--input-bg)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                  Môi trường hoạt động
                </label>
                <select
                  value={formData.moiTruong}
                  onChange={e => setFormData({ ...formData, moiTruong: e.target.value })}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--input-bg)' }}
                >
                  <option value="THU_NGHIEM">Chế độ Thử nghiệm (Dùng tài khoản Sandbox SePay, không tiền thật)</option>
                  <option value="THAT">Chế độ Thực tế (Sản xuất - Tiền thật)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddModal(false)}>
                  Hủy bỏ
                </button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 600 }}>
                  Lưu &amp; Nhận Khóa Tích Hợp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
