import api from './api';

// Cac ham goi API admin. Moi ham tra ve res.data ({ success, data, ... })

// ===== Posts =====
export const getAdminPosts = (params = {}) =>
  api.get('/admin/posts', { params }).then((res) => res.data);

export const updateAdminPost = (id, body) =>
  api.put(`/admin/posts/${id}`, body).then((res) => res.data);

export const deleteAdminPost = (id) =>
  api.delete(`/admin/posts/${id}`).then((res) => res.data);

// ===== Reports =====
export const getAdminReports = (params = {}) =>
  api.get('/admin/reports', { params }).then((res) => res.data);

export const updateAdminReport = (id, body) =>
  api.put(`/admin/reports/${id}`, body).then((res) => res.data);

export const deleteAdminReport = (id) =>
  api.delete(`/admin/reports/${id}`).then((res) => res.data);

// ===== Users =====
export const getAdminUsers = (params = {}) =>
  api.get('/admin/users', { params }).then((res) => res.data);

export const updateAdminUser = (id, body) =>
  api.put(`/admin/users/${id}`, body).then((res) => res.data);

export const deleteAdminUser = (id) =>
  api.delete(`/admin/users/${id}`).then((res) => res.data);

// ===== Comments =====
export const getAdminComments = (params = {}) =>
  api.get('/admin/comments', { params }).then((res) => res.data);

export const approveAdminComment = (id) =>
  api.put(`/admin/comments/${id}/approve`).then((res) => res.data);

export const deleteAdminComment = (id) =>
  api.delete(`/admin/comments/${id}`).then((res) => res.data);

// ===== Dashboard =====
export const getAdminDashboard = () =>
  api.get('/admin/dashboard').then((res) => res.data);

// ===== Categories (API cong khai, dung cho bo loc) =====
export const getCategories = () =>
  api.get('/categories').then((res) => res.data);

// Lay thong bao loi de hien thi cho nguoi dung
export const getErrorMessage = (err) => {
  const status = err?.response?.status;
  if (status === 401) return 'Bạn chưa đăng nhập. Vui lòng đăng nhập bằng tài khoản admin.';
  if (status === 403) return 'Tài khoản của bạn không có quyền admin.';
  return err?.response?.data?.message || 'Không kết nối được server. Vui lòng thử lại.';
};