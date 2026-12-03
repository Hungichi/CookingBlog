import api from './api';

export async function getPost(id, config) {
  const { data } = await api.get(`/posts/${id}`, config);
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
