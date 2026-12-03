import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '400px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 20px',
          textAlign: 'center',
          background: 'rgba(15, 23, 42, 0.6)',
          borderRadius: 16,
          border: '1px solid rgba(239, 68, 68, 0.3)',
          margin: 20
        }}>
          <div style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'rgba(239, 68, 68, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16
          }}>
            <AlertTriangle size={32} color="#EF4444" />
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem', color: '#fff', fontWeight: 800 }}>
            Đã có sự cố hiển thị giao diện
          </h2>
          <p style={{ margin: '0 0 20px', color: '#94a3b8', fontSize: '0.88rem', maxWidth: 480 }}>
            Hệ thống đã tự động bảo vệ dữ liệu của bạn. Bạn có thể nhấn làm mới hoặc quay lại bàn làm việc để tiếp tục.
          </p>
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onClick={this.handleReset}
              className="btn"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                color: '#FFFFFF',
                fontWeight: 800,
                padding: '9px 20px',
                borderRadius: 10
              }}
            >
              <RefreshCw size={16} /> Thử lại / Làm mới
            </button>
            <button
              onClick={() => {
                localStorage.removeItem('activeView');
                window.location.href = '/';
              }}
              className="btn outline"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 18px',
                borderRadius: 10
              }}
            >
              <Home size={16} /> Về Trang Chủ
            </button>
          </div>
          {import.meta.env.DEV && this.state.error && (
            <details style={{ marginTop: 24, textAlign: 'left', maxWidth: 600, width: '100%' }}>
              <summary style={{ cursor: 'pointer', color: '#EF4444', fontSize: '0.8rem', fontWeight: 600 }}>
                Chi tiết kỹ thuật (Debug Info)
              </summary>
              <pre style={{
                background: '#0B0F17',
                padding: 12,
                borderRadius: 8,
                fontSize: '0.75rem',
                color: '#f87171',
                overflowX: 'auto',
                marginTop: 8
              }}>
                {this.state.error.toString()}
                {this.state.errorInfo?.componentStack}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

