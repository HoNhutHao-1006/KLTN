// ==============================================================================
// LUMINA ENTERPRISE NOTIFICATION & FEEDBACK ENGINE
// Hệ thống thông báo và hộp thoại chuẩn nghiệp vụ chuyên nghiệp cho Lumina EMS
// ==============================================================================

class LuminaNotificationEmitter {
  constructor() {
    this.toastListeners = new Set();
    this.modalListeners = new Set();
  }

  onToast(callback) {
    this.toastListeners.add(callback);
    return () => this.toastListeners.delete(callback);
  }

  onModal(callback) {
    this.modalListeners.add(callback);
    return () => this.modalListeners.delete(callback);
  }

  emitToast(toast) {
    this.toastListeners.forEach(cb => {
      try { cb(toast); } catch (e) { console.error('Toast listener err:', e); }
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('lumina:toast', { detail: toast }));
    }
  }

  emitModal(modal) {
    this.modalListeners.forEach(cb => {
      try { cb(modal); } catch (e) { console.error('Modal listener err:', e); }
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('lumina:modal', { detail: modal }));
    }
  }
}

export const notificationEmitter = new LuminaNotificationEmitter();

let toastIdCounter = 0;

/**
 * Hiển thị Toast thông báo nổi chuyên nghiệp
 * @param {string} type - 'success' | 'warning' | 'error' | 'info'
 * @param {string|object} content - Nội dung hoặc object cấu hình
 * @param {object} [options] - Cấu hình mở rộng
 */
export function showToast(type, content, options = {}) {
  let title = '';
  let message = '';
  let tag = '';
  let duration = 4500;
  let action = null;

  if (typeof content === 'string') {
    message = content;
    title = options.title || getDefaultTitle(type);
    tag = options.tag || getDefaultTag(type);
    duration = options.duration !== undefined ? options.duration : duration;
    action = options.action || null;
  } else if (content && typeof content === 'object') {
    message = content.message || content.description || '';
    title = content.title || options.title || getDefaultTitle(type);
    tag = content.tag || options.tag || getDefaultTag(type);
    duration = content.duration !== undefined ? content.duration : (options.duration || duration);
    action = content.action || options.action || null;
  }

  // Chuẩn hóa icon emoji trong message nếu có
  const cleanMessage = message.replace(/^[✅⚠️❌🎉ℹ️\s]+/, '').trim();

  const toastItem = {
    id: `toast-${Date.now()}-${++toastIdCounter}`,
    type,
    title,
    message: cleanMessage,
    tag,
    duration,
    action,
    timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    createdAt: Date.now()
  };

  notificationEmitter.emitToast(toastItem);
  return toastItem.id;
}

function getDefaultTitle(type) {
  switch (type) {
    case 'success': return 'Thực Thi Thành Công';
    case 'warning': return 'Cảnh Báo Kiểm Soát Nghiệp Vụ';
    case 'error': return 'Lỗi Xử Lý Nghiệp Vụ';
    case 'info':
    default: return 'Thông Báo Hệ Thống Lumina';
  }
}

function getDefaultTag(type) {
  switch (type) {
    case 'success': return 'Xác nhận';
    case 'warning': return 'Kiểm soát nội bộ';
    case 'error': return 'Cảnh báo hệ thống';
    case 'info':
    default: return 'Hệ thống';
  }
}

export const notify = {
  success: (message, options) => showToast('success', message, options),
  error: (message, options) => showToast('error', message, options),
  warning: (message, options) => showToast('warning', message, options),
  info: (message, options) => showToast('info', message, options),

  /**
   * Mở modal Prompt nhập liệu chuẩn nghiệp vụ (thay thế window.prompt)
   */
  prompt: ({ title, subtitle, placeholder, defaultValue = '', presets = [], confirmText = 'Xác Nhận', cancelText = 'Hủy Bỏ', type = 'info', onConfirm, onCancel }) => {
    return new Promise((resolve) => {
      notificationEmitter.emitModal({
        id: `modal-${Date.now()}`,
        mode: 'prompt',
        type,
        title: title || 'Nhập Thông Tin Nghiệp Vụ',
        subtitle: subtitle || 'Thông tin sẽ được ghi nhận vào nhật ký kiểm toán (Audit Log) của hệ thống.',
        placeholder: placeholder || 'Nhập lý do hoặc thông tin chi tiết...',
        defaultValue,
        presets,
        confirmText,
        cancelText,
        onConfirm: (val) => {
          if (onConfirm) onConfirm(val);
          resolve(val);
        },
        onCancel: () => {
          if (onCancel) onCancel();
          resolve(null);
        }
      });
    });
  },

  /**
   * Mở modal Xác nhận chuẩn nghiệp vụ (thay thế window.confirm)
   */
  confirm: ({ title, subtitle, message, confirmText = 'Đồng Ý Thực Hiện', cancelText = 'Đóng Lại', type = 'warning', details, onConfirm, onCancel }) => {
    return new Promise((resolve) => {
      notificationEmitter.emitModal({
        id: `modal-${Date.now()}`,
        mode: 'confirm',
        type,
        title: title || 'Xác Nhận Hành Động Nghiệp Vụ',
        subtitle: subtitle || 'Vui lòng kiểm tra kỹ lưỡng trước khi xác nhận thao tác.',
        message: message || '',
        details: details || null,
        confirmText,
        cancelText,
        onConfirm: () => {
          if (onConfirm) onConfirm();
          resolve(true);
        },
        onCancel: () => {
          if (onCancel) onCancel();
          resolve(false);
        }
      });
    });
  }
};

/**
 * Tự động chuyển đổi các lệnh window.alert, window.confirm, window.prompt
 * sang hệ thống thông báo Lumina EMS cao cấp, loại bỏ hoàn toàn dialog trình duyệt.
 */
export function installGlobalAlertInterceptor() {
  if (typeof window === 'undefined') return;
  if (window.__luminaAlertInstalled) return;

  const originalAlert = window.alert;

  window.alert = function (message) {
    try {
      const msgStr = String(message || '');
      let type = 'info';
      let title = 'Thông Báo Nghiệp Vụ';
      let tag = 'LUMINA EMS';

      const lower = msgStr.toLowerCase();
      if (msgStr.includes('✅') || lower.includes('thành công') || lower.includes('hoàn tất') || lower.includes('đã lưu') || lower.includes('đã duyệt') || lower.includes('đã gửi') || lower.includes('đã cập nhật')) {
        type = 'success';
        title = 'Thao tác thành công';
        tag = 'Xác nhận';
      } else if (msgStr.includes('⚠️') || lower.includes('cảnh báo') || lower.includes('bắt buộc') || lower.includes('vi phạm') || lower.includes('xung đột') || lower.includes('vui lòng')) {
        type = 'warning';
        title = 'Lưu ý kiểm soát nghiệp vụ';
        tag = 'Kiểm soát';
      } else if (msgStr.includes('❌') || lower.includes('lỗi') || lower.includes('từ chối') || lower.includes('thất bại') || lower.includes('không thể') || lower.includes('không hợp lệ')) {
        type = 'error';
        title = 'Không thể thực hiện';
        tag = 'Lỗi nghiệp vụ';
      }

      showToast(type, msgStr, { title, tag });
    } catch (_) {
      originalAlert(message);
    }
  };

  window.__luminaAlertInstalled = true;
}
