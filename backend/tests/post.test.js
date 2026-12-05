/**
 * Kiểm thử tích hợp module Post (TV1): tạo, xem, danh sách, sửa, xoá bài viết.
 * Chạy: cd backend && npm test
 * Dùng MongoDB ảo trong bộ nhớ (tests/setup.js) nên không đụng tới database chung của nhóm.
 */
const { describe, it, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const db = require('./setup'); // nạp trước app để env test được đặt trước
const { app, request, createUser, auth } = require('./helpers');
const User = require('../src/models/User');
const Post = require('../src/models/Post');
const Category = require('../src/models/Category');

const MISSING_ID = '64b7f0c2a1b2c3d4e5f60718';

let author;
let other;
let category;

const recipeBody = (overrides = {}) => ({
  type: 'recipe',
  title: 'Phở bò Hà Nội',
  description: 'Nước dùng trong, thơm quế hồi',
  category: category._id.toString(),
  coverImage: 'https://example.com/pho.jpg',
  tags: ['Noodle', 'beef'],
  prepTime: 30,
  cookTime: 180,
  servings: 4,
  difficulty: 'medium',
  ingredients: [
    { name: 'Xương bò', quantity: 1.5, unit: 'kg' },
    { name: 'Bánh phở', quantity: 500, unit: 'g' },
  ],
  steps: [{ content: 'Ninh xương 3 tiếng' }, { content: 'Trụng bánh phở, chan nước dùng' }],
  ...overrides,
});

const storyBody = (overrides = {}) => ({
  type: 'story',
  title: 'Bữa cơm ngày mưa',
  content: 'Mùi cơm mới thổi lan khắp gian bếp...',
  category: category._id.toString(),
  coverImage: 'https://example.com/story.jpg',
  ...overrides,
});

const createPost = (token, body) => request(app).post('/api/posts').set(auth(token)).send(body);

// Tạo bài trực tiếp trong DB, dùng cho các trạng thái API không cho tạo (vd: hidden)
const insertPost = (overrides = {}) =>
  Post.create({ ...storyBody(), author: author.id, status: 'published', ...overrides });

before(db.connect);
after(db.disconnect);

beforeEach(async () => {
  author = await createUser('author1');
  other = await createUser('other1');
  category = await Category.create({ name: 'Món nước' });
});

afterEach(db.clear);

describe('POST /api/posts', () => {
  it('chưa đăng nhập trả 401', async () => {
    const res = await request(app).post('/api/posts').send(recipeBody());
    assert.equal(res.status, 401);
  });

  it('tạo công thức: gán tác giả, tự đánh số bước, tags chữ thường, có totalTime', async () => {
    const res = await createPost(author.token, recipeBody());
    assert.equal(res.status, 201);
    const post = res.body.data;
    assert.equal(String(post.author), String(author.id));
    assert.equal(post.status, 'published');
    assert.deepEqual(post.steps.map((s) => s.order), [1, 2]);
    assert.deepEqual(post.tags, ['noodle', 'beef']);
    assert.equal(post.totalTime, 210);
  });

  it('tạo food story: bỏ các trường chỉ dành cho công thức', async () => {
    const res = await createPost(author.token, storyBody({ prepTime: 10, servings: 2, ingredients: [{ name: 'Gạo' }] }));
    assert.equal(res.status, 201);
    const post = res.body.data;
    assert.equal(post.type, 'story');
    assert.equal(post.prepTime, undefined);
    assert.equal(post.servings, undefined);
    assert.equal(post.ingredients, undefined);
    assert.equal(post.totalTime, undefined);
  });

  it('lưu bản nháp khi gửi status draft', async () => {
    const res = await createPost(author.token, storyBody({ status: 'draft' }));
    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, 'draft');
  });

  it('bỏ qua các trường được bảo vệ (author, views, likesCount, featured...)', async () => {
    const res = await createPost(
      author.token,
      recipeBody({ author: other.id, views: 999, likesCount: 50, ratingAvg: 5, featured: true })
    );
    assert.equal(res.status, 201);
    const post = res.body.data;
    assert.equal(String(post.author), String(author.id));
    assert.equal(post.views, 0);
    assert.equal(post.likesCount, 0);
    assert.equal(post.ratingAvg, 0);
    assert.equal(post.featured, false);
  });

  it('thiếu trường bắt buộc trả 400 kèm lỗi theo từng trường', async () => {
    const res = await createPost(author.token, { type: 'recipe' });
    assert.equal(res.status, 400);
    for (const field of ['title', 'category', 'coverImage', 'prepTime', 'cookTime', 'servings', 'difficulty']) {
      assert.ok(res.body.errors[field], `thiếu lỗi cho trường ${field}`);
    }
  });

  it('công thức không có nguyên liệu hoặc bước nấu trả 400', async () => {
    const res = await createPost(author.token, recipeBody({ ingredients: [], steps: [] }));
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.ingredients);
    assert.ok(res.body.errors.steps);
  });

  it('food story thiếu nội dung trả 400', async () => {
    const res = await createPost(author.token, storyBody({ content: '' }));
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.content);
  });

  it('giá trị sai kiểu (độ khó, loại bài, số âm) trả 400', async () => {
    const res = await createPost(author.token, recipeBody({ difficulty: 'super', servings: 0, cookTime: -5 }));
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.difficulty);
    assert.ok(res.body.errors.servings);
    assert.ok(res.body.errors.cookTime);

    const badType = await createPost(author.token, storyBody({ type: 'video' }));
    assert.equal(badType.status, 400);
    assert.ok(badType.body.errors.type);
  });

  it('category không phải ObjectId trả 400', async () => {
    const res = await createPost(author.token, recipeBody({ category: 'abc' }));
    assert.equal(res.status, 400);
  });
});

describe('GET /api/posts/:id', () => {
  it('trả bài đã đăng kèm thông tin tác giả, danh mục và tăng lượt xem', async () => {
    const post = await insertPost();
    const res = await request(app).get(`/api/posts/${post._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.title, post.title);
    assert.equal(res.body.data.author.username, 'author1');
    assert.equal(res.body.data.author.password, undefined);
    assert.equal(res.body.data.category.name, 'Món nước');

    await request(app).get(`/api/posts/${post._id}`);
    const saved = await Post.findById(post._id);
    assert.equal(saved.views, 2);
  });

  it('khách không xem được bản nháp hay bài bị ẩn', async () => {
    const draft = await insertPost({ status: 'draft' });
    const hidden = await insertPost({ status: 'hidden' });
    assert.equal((await request(app).get(`/api/posts/${draft._id}`)).status, 404);
    assert.equal((await request(app).get(`/api/posts/${hidden._id}`)).status, 404);
  });

  it('người khác không xem được bản nháp', async () => {
    const draft = await insertPost({ status: 'draft' });
    const res = await request(app).get(`/api/posts/${draft._id}`).set(auth(other.token));
    assert.equal(res.status, 404);
  });

  it('id không tồn tại trả 404, id sai định dạng trả 400', async () => {
    assert.equal((await request(app).get(`/api/posts/${MISSING_ID}`)).status, 404);
    assert.equal((await request(app).get('/api/posts/not-an-id')).status, 400);
  });
});

describe('GET /api/posts', () => {
  it('chỉ trả bài đã đăng, lọc được theo loại và có phân trang', async () => {
    await insertPost({ title: 'Story một' });
    await insertPost({ title: 'Story hai' });
    await insertPost({ title: 'Story nháp', status: 'draft' });
    await insertPost({ title: 'Story bị ẩn', status: 'hidden' });
    await createPost(author.token, recipeBody());

    const all = await request(app).get('/api/posts');
    assert.equal(all.status, 200);
    assert.equal(all.body.pagination.total, 3);
    assert.ok(all.body.data.every((p) => p.status === 'published'));

    const stories = await request(app).get('/api/posts?type=story');
    assert.equal(stories.body.data.length, 2);
    assert.ok(stories.body.data.every((p) => p.type === 'story'));

    const page = await request(app).get('/api/posts?limit=2&page=2');
    assert.equal(page.body.data.length, 1);
    assert.equal(page.body.pagination.pages, 2);
  });
});

describe('PUT /api/posts/:id', () => {
  let postId;

  beforeEach(async () => {
    const res = await createPost(author.token, recipeBody());
    postId = res.body.data._id;
  });

  const update = (token, body, id = postId) => request(app).put(`/api/posts/${id}`).set(auth(token)).send(body);

  it('chưa đăng nhập trả 401', async () => {
    const res = await request(app).put(`/api/posts/${postId}`).send({ title: 'Đổi tên' });
    assert.equal(res.status, 401);
  });

  it('tác giả sửa được nội dung và chuyển về bản nháp', async () => {
    const res = await update(author.token, {
      title: 'Phở bò gia truyền',
      tags: ['Pho'],
      steps: [{ content: 'Bước duy nhất' }],
      status: 'draft',
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.title, 'Phở bò gia truyền');
    assert.deepEqual(res.body.data.tags, ['pho']);
    assert.deepEqual(res.body.data.steps.map((s) => s.order), [1]);
    assert.equal(res.body.data.status, 'draft');
  });

  it('không sửa được các trường được bảo vệ', async () => {
    const res = await update(author.token, { author: other.id, views: 500, likesCount: 9, featured: true });
    assert.equal(res.status, 200);
    const saved = await Post.findById(postId);
    assert.equal(String(saved.author), String(author.id));
    assert.equal(saved.views, 0);
    assert.equal(saved.likesCount, 0);
    assert.equal(saved.featured, false);
  });

  it('dữ liệu sửa không hợp lệ trả 400 và không lưu', async () => {
    const res = await update(author.token, { title: 'ab', ingredients: [] });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.title);
    assert.ok(res.body.errors.ingredients);
    const saved = await Post.findById(postId);
    assert.equal(saved.title, 'Phở bò Hà Nội');
  });

  it('người khác sửa trả 403', async () => {
    const res = await update(other.token, { title: 'Bài của tôi' });
    assert.equal(res.status, 403);
    const saved = await Post.findById(postId);
    assert.equal(saved.title, 'Phở bò Hà Nội');
  });

  it('admin sửa được bài của người khác', async () => {
    await User.updateOne({ _id: other.id }, { role: 'admin' });
    const res = await update(other.token, { title: 'Đã chỉnh bởi admin' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.title, 'Đã chỉnh bởi admin');
  });

  it('bài không tồn tại trả 404', async () => {
    const res = await update(author.token, { title: 'Không có' }, MISSING_ID);
    assert.equal(res.status, 404);
  });
});

describe('DELETE /api/posts/:id', () => {
  let postId;

  beforeEach(async () => {
    const res = await createPost(author.token, storyBody());
    postId = res.body.data._id;
  });

  const remove = (token, id = postId) => request(app).delete(`/api/posts/${id}`).set(auth(token));

  it('chưa đăng nhập trả 401', async () => {
    const res = await request(app).delete(`/api/posts/${postId}`);
    assert.equal(res.status, 401);
  });

  it('người khác xoá trả 403 và bài vẫn còn', async () => {
    const res = await remove(other.token);
    assert.equal(res.status, 403);
    assert.ok(await Post.findById(postId));
  });

  it('tác giả xoá được, sau đó xem bài trả 404', async () => {
    const res = await remove(author.token);
    assert.equal(res.status, 200);
    assert.equal(String(res.body.data._id), String(postId));
    assert.equal(await Post.findById(postId), null);
    assert.equal((await request(app).get(`/api/posts/${postId}`)).status, 404);
  });

  it('admin xoá được bài của người khác', async () => {
    await User.updateOne({ _id: other.id }, { role: 'admin' });
    const res = await remove(other.token);
    assert.equal(res.status, 200);
    assert.equal(await Post.findById(postId), null);
  });

  it('bài không tồn tại trả 404, id sai định dạng trả 400', async () => {
    assert.equal((await remove(author.token, MISSING_ID)).status, 404);
    assert.equal((await remove(author.token, 'not-an-id')).status, 400);
  });
});
