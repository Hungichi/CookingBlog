import api from './api';

export async function getPost(id, config) {
  const { data } = await api.get(`/posts/${id}`, config);
  return data.data;
}

export async function getRelatedRecipes(post, limit = 3, config) {
  const categoryId = post.category?._id || post.category;
  const { data } = await api.get('/posts', {
    ...config,
    params: { type: 'recipe', categoryId, limit: limit + 1 },
  });
  return data.data.filter((item) => item._id !== post._id).slice(0, limit);
}

export async function createPost(payload) {
  const { data } = await api.post('/posts', payload);
  return data.data;
}

export async function updatePost(id, payload) {
  const { data } = await api.put(`/posts/${id}`, payload);
  return data.data;
}

export async function deletePost(id) {
  await api.delete(`/posts/${id}`);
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

export async function getMyRating(id) {
  const { data } = await api.get(`/posts/${id}/rate`);
  return data.userRating || 0;
}

export async function ratePost(id, value) {
  const { data } = await api.post(`/posts/${id}/rate`, { value });
  return { ratingAvg: data.ratingAvg, ratingCount: data.ratingCount, userRating: data.userRating };
}

export async function getComments(postId, page = 1, config) {
  const { data } = await api.get(`/posts/${postId}/comments`, { ...config, params: { page } });
  return { comments: data.data, pagination: data.pagination };
}

export async function addComment(postId, content, parentId) {
  const { data } = await api.post(`/posts/${postId}/comments`, parentId ? { content, parentId } : { content });
  return data.data;
}

export async function updateComment(commentId, content) {
  const { data } = await api.put(`/posts/comments/${commentId}`, { content });
  return data.data;
}

export async function deleteComment(commentId) {
  await api.delete(`/posts/comments/${commentId}`);
}
