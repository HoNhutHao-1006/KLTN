import { io } from 'socket.io-client';

/**
 * Cấu hình địa chỉ kết nối Backend cho Frontend (Vercel / Chạy cục bộ)
 * Sử dụng biến Vite:
 * - VITE_GRAPHQL_URL (mặc định cục bộ khi dev: http://localhost:4000/graphql)
 * - VITE_SOCKET_URL  (mặc định cục bộ khi dev: http://localhost:4000)
 */
const DEFAULT_DEV_ORIGIN = import.meta.env.DEV ? 'http://localhost:4000' : '';

function stripTrailingSlash(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

function deriveBackendOrigin(graphqlUrl, socketUrl) {
  if (socketUrl) return stripTrailingSlash(socketUrl);
  if (graphqlUrl && /^https?:\/\//i.test(graphqlUrl)) {
    return stripTrailingSlash(graphqlUrl).replace(/\/graphql$/i, '');
  }
  return DEFAULT_DEV_ORIGIN;
}

const rawGraphqlEnv = stripTrailingSlash(import.meta.env.VITE_GRAPHQL_URL || '');
const rawSocketEnv = stripTrailingSlash(import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || '');

export const API_URL = deriveBackendOrigin(rawGraphqlEnv, rawSocketEnv);

export const GRAPHQL_URL = rawGraphqlEnv
  ? (rawGraphqlEnv.endsWith('/graphql') ? rawGraphqlEnv : `${rawGraphqlEnv}/graphql`)
  : (API_URL ? `${API_URL}/graphql` : '/graphql');

export const SOCKET_URL = rawSocketEnv || API_URL;
export const HEALTH_URL = API_URL ? `${API_URL}/health` : '/health';
export const UPLOAD_AVATAR_URL = API_URL ? `${API_URL}/upload-avatar` : '/upload-avatar';
export const UPLOAD_IMAGE_URL = API_URL ? `${API_URL}/upload-image` : '/upload-image';
export const UPLOAD_CONTRACT_URL = API_URL ? `${API_URL}/upload-contract` : '/upload-contract';

/**
 * Khởi tạo kết nối Socket.io client chuẩn theo VITE_SOCKET_URL (hỗ trợ cả websocket và polling)
 */
export function createAppSocket(options = {}) {
  const target = SOCKET_URL || undefined;
  return io(target, {
    transports: ['websocket', 'polling'],
    withCredentials: true,
    reconnectionAttempts: 6,
    reconnectionDelay: 1500,
    ...options
  });
}

/**
 * Chuẩn hóa đường dẫn tệp tải lên từ máy chủ (/uploads/avatars/..., /uploads/contracts/...)
 */
export const resolveFileUrl = (filePath) => {
  if (!filePath) return '';
  if (
    filePath.startsWith('http://') ||
    filePath.startsWith('https://') ||
    filePath.startsWith('blob:') ||
    filePath.startsWith('data:')
  ) {
    return filePath;
  }
  const cleanPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
  return `${API_URL}${cleanPath}`;
};
