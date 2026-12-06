import api from './api';

// Fetch a single post by ID
export async function getPost(id, config) {
  const { data } = await api.get(`/posts/${id}`, config);
  return data.data;
}

// Fetch recipes in the same category, excluding current post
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

// Upload images directly to Cloudinary (bypasses backend for Vercel compatibility)
export async function uploadPostImages(files, onProgress) {
  const CLOUD_NAME = 'db2tkeysb';
  const PRESET = 'ahsjhaad';
  const url = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

  const totalSize = files.reduce((sum, f) => sum + f.size, 0);
  let loadedMap = new Array(files.length).fill(0);

  const uploads = files.map((file, i) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('upload_preset', PRESET);
    fd.append('folder', 'cooking-blog/posts');

    return fetch(url, { method: 'POST', body: fd })
      .then((res) => res.json())
      .then((data) => {
        loadedMap[i] = file.size;
        if (onProgress && totalSize) {
          onProgress(Math.round((loadedMap.reduce((a, b) => a + b, 0) / totalSize) * 100));
        }
        if (data.error) throw new Error(data.error.message);
        return data.secure_url;
      });
  });

  return Promise.all(uploads);
}

export async function getCategories() {
  const { data } = await api.get('/categories');
  return data.data;
}

// Check if current user has liked a post
export async function getLikeStatus(id) {
  const { data } = await api.get(`/posts/${id}/like`);
  return data.liked;
}

// Like or unlike a post (toggle)
export async function toggleLike(id) {
  const { data } = await api.post(`/posts/${id}/like`);
  return data;
}

// Check if current user has bookmarked a post
export async function getSaveStatus(id) {
  const { data } = await api.get(`/posts/${id}/save`);
  return data.saved;
}

// Save or unsave a post (toggle bookmark)
export async function toggleSave(id) {
  const { data } = await api.post(`/posts/${id}/save`);
  return data.saved;
}

// Get the current user's rating for a post (0 if not rated)
export async function getMyRating(id) {
  const { data } = await api.get(`/posts/${id}/rate`);
  return data.userRating || 0;
}

// Submit or update a rating (1-5), returns new average and count
export async function ratePost(id, value) {
  const { data } = await api.post(`/posts/${id}/rate`, { value });
  return { ratingAvg: data.ratingAvg, ratingCount: data.ratingCount, userRating: data.userRating };
}

// Fetch paginated comments for a post
export async function getComments(postId, page = 1, config) {
  const { data } = await api.get(`/posts/${postId}/comments`, { ...config, params: { page } });
  return { comments: data.data, pagination: data.pagination };
}

// Create a comment (or reply if parentId is provided)
export async function addComment(postId, content, parentId) {
  const { data } = await api.post(`/posts/${postId}/comments`, parentId ? { content, parentId } : { content });
  return data.data;
}

// Edit an existing comment's content
export async function updateComment(commentId, content) {
  const { data } = await api.put(`/posts/comments/${commentId}`, { content });
  return data.data;
}

// Delete a comment by ID
export async function deleteComment(commentId) {
  await api.delete(`/posts/comments/${commentId}`);
}
