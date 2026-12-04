import api from './api';

export async function getPost(id, config) {
  const { data } = await api.get(`/posts/${id}`, config);
  return data.data;
}

export async function createPost(payload) {
  const { data } = await api.post('/posts', payload);
  return data.data;
}

export async function uploadPostImages(files, onProgress) {
  const formData = new FormData();
  files.forEach((file) => formData.append('images', file));
  const { data } = await api.post('/posts/images', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (event) => {
      if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return data.data.map((item) => item.url);
}

export async function getCategories() {
  const { data } = await api.get('/categories');
  return data.data;
}

export async function getLikeStatus(id) {
  const { data } = await api.get(`/posts/${id}/like`);
  return data.liked;
}

export async function toggleLike(id) {
  const { data } = await api.post(`/posts/${id}/like`);
  return data;
}

export async function getSaveStatus(id) {
  const { data } = await api.get(`/posts/${id}/save`);
  return data.saved;
}

export async function toggleSave(id) {
  const { data } = await api.post(`/posts/${id}/save`);
  return data.saved;
}
