/**
 * Custom fetch wrapper to replace fetchGraphQL
 */
import { GRAPHQL_URL } from './config';

export const fetchGraphQL = async (query, variables = {}) => {
  const currentUser = localStorage.getItem('currentUser');
  let token = '';
  let userId = '';
  let userRole = '';
  let username = '';
  let userFullname = '';
  
  if (currentUser) {
    try {
      const u = JSON.parse(currentUser);
      if (u.token) token = u.token;
      if (u.id || u._id) userId = u.id || u._id;
      if (u.role) userRole = u.role;
      if (u.username) username = u.username;
      if (u.fullname) userFullname = u.fullname;
    } catch (e) {
      console.error('Error parsing current user from localStorage', e);
    }
  }

  const apiBase = GRAPHQL_URL;
  
  // Thời gian chờ 20s phòng trường hợp mạng di động hoặc máy chủ Render vừa thức dậy
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(apiBase, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(userId ? { 'x-user-id': userId } : {}),
        ...(userRole ? { 'x-user-role': userRole } : {}),
        ...(username ? { 'x-user-username': username } : {}),
        ...(userFullname ? { 'x-user-fullname': encodeURIComponent(userFullname) } : {})
      },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    const text = await response.text();
    if (!text || !text.trim()) {
      throw new Error('Máy chủ đang khởi động lại hoặc không phản hồi dữ liệu. Vui lòng thử lại sau giây lát.');
    }
    
    let result;
    try {
      result = JSON.parse(text);
    } catch (parseErr) {
      throw new Error(`Phản hồi máy chủ không hợp lệ (${response.status}): ${text.slice(0, 100)}`);
    }
    
    if (result.errors) {
      throw new Error(result.errors[0].message);
    }
    
    return result.data;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Yêu cầu hết hạn kết nối (timeout 10s). Máy chủ không phản hồi.');
    }
    throw error;
  }
};
