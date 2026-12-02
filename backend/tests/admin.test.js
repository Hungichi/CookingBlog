/**
 * T058 - Kiem thu tich hop module Admin (TV4)
 * Chay: cd backend && npm test   (dung test runner co san cua Node: node --test)
 *
 * Dung MongoDB ao trong bo nho (mongodb-memory-server) nen KHONG dung toi database chung cua nhom.
 * Khong can file .env: JWT_SECRET duoc dat rieng cho test ben duoi.
 */
process.env.JWT_SECRET = 'test-secret-for-node-test';

const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('../src/models/User');
const Post = require('../src/models/Post');
const Category = require('../src/models/Category');
const Comment = require('../src/models/Comment');
const Report = require('../src/models/Report');
const AdminLog = require('../src/models/AdminLog');
const ContactMessage = require('../src/models/ContactMessage');
const SiteContent = require('../src/models/SiteContent');

const adminRoutes = require('../src/routes/adminRoutes');
const reportRoutes = require('../src/routes/reportRoutes');
const contactRoutes = require('../src/routes/contactRoutes');
const aboutRoutes = require('../src/routes/aboutRoutes');

// App rieng cho test: chi gan cac route cua TV4, khong goi app.listen hay ket noi DB that
const app = express();
app.use(express.json());
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/about', aboutRoutes);
app.use((err, req, res, next) => {
  res.status(500).json({ success: false, message: err.message });
});

let mongo;
let admin;
let user;
let category;
let adminToken;
let userToken;

// Token giong authController: { id, tv: tokenVersion }
const tokenFor = (u) => jwt.sign({ id: u._id, tv: 0 }, process.env.JWT_SECRET, { expiresIn: '1h' });
const auth = (token) => ({ Authorization: `Bearer ${token}` });

const makePost = (overrides = {}) =>
  Post.create({
    type: 'story',
    title: 'Test story post',
    content: 'Story content',
    category: category._id,
    coverImage: 'https://example.com/cover.jpg',
    author: user._id,
    status: 'published',
    ...overrides,
  });

// Lan dau chay can tai MongoDB ao (~100MB) nen cho phep toi 5 phut
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  // Tao san index (vd: unique cua Report) truoc khi chay test
  await Promise.all([User.init(), Report.init(), Category.init(), SiteContent.init()]);
}, { timeout: 300000 });

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  // Moi test bat dau voi DB sach
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));

  admin = await User.create({ username: 'admin_test', email: 'admin@test.com', password: 'hashed', role: 'admin' });
  user = await User.create({ username: 'user_test', email: 'user@test.com', password: 'hashed' });
  category = await Category.create({ name: 'Italian' });
  adminToken = tokenFor(admin);
  userToken = tokenFor(user);
});

// ======================================================================
describe('Role guard - chi admin duoc vao /api/admin', () => {
  test('khong co token -> 401', async () => {
    const res = await request(app).get('/api/admin/dashboard');
    assert.equal(res.status, 401);
  });

  test('user thuong -> 403', async () => {
    const res = await request(app).get('/api/admin/dashboard').set(auth(userToken));
    assert.equal(res.status, 403);
  });

  test('admin -> 200', async () => {
    const res = await request(app).get('/api/admin/dashboard').set(auth(adminToken));
    assert.equal(res.status, 200);
  });

  test('tai khoan bi khoa -> 403 du co token hop le', async () => {
    await User.updateOne({ _id: user._id }, { status: 'suspended' });
    const res = await request(app).post('/api/reports').set(auth(userToken))
      .send({ targetType: 'User', targetId: admin._id, reason: 'x' });
    assert.equal(res.status, 403);
  });
});

// ======================================================================
describe('Dashboard', () => {
  test('tra ve dung so lieu va hoat dong gan day', async () => {
    await makePost();
    await makePost({ status: 'draft', title: 'Draft post' });
    await Report.create({ reporter: user._id, targetType: 'User', targetId: admin._id, reason: 'spam' });

    const res = await request(app).get('/api/admin/dashboard').set(auth(adminToken));
    const { stats, activities } = res.body.data;

    assert.equal(stats.totalUsers.value, 2);
    assert.equal(stats.totalPosts.value, 2);
    assert.equal(stats.published.value, 1);
    assert.equal(stats.pendingReports.value, 1);
    assert.ok(activities.length > 0);
    assert.ok(activities.length <= 5);
  });
});

// ======================================================================
describe('Admin users', () => {
  test('liet ke, tim kiem va loc theo role', async () => {
    let res = await request(app).get('/api/admin/users').set(auth(adminToken));
    assert.equal(res.body.data.length, 2);
    assert.ok('postsCount' in res.body.data[0]);

    res = await request(app).get('/api/admin/users?search=user_').set(auth(adminToken));
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].email, 'user@test.com');

    res = await request(app).get('/api/admin/users?role=admin').set(auth(adminToken));
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].role, 'admin');
  });

  test('khoa user va ghi admin log', async () => {
    const res = await request(app).put(`/api/admin/users/${user._id}`).set(auth(adminToken))
      .send({ status: 'suspended' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'suspended');
    assert.equal(await AdminLog.countDocuments({ action: 'user.update' }), 1);
  });

  test('doi role user -> admin', async () => {
    const res = await request(app).put(`/api/admin/users/${user._id}`).set(auth(adminToken))
      .send({ role: 'admin' });
    assert.equal(res.body.data.role, 'admin');
  });

  test('khong cho tu khoa / tu doi quyen chinh minh', async () => {
    const res = await request(app).put(`/api/admin/users/${admin._id}`).set(auth(adminToken))
      .send({ status: 'suspended' });
    assert.equal(res.status, 400);
  });

  test('gia tri status sai -> 400', async () => {
    const res = await request(app).put(`/api/admin/users/${user._id}`).set(auth(adminToken))
      .send({ status: 'banned' });
    assert.equal(res.status, 400);
  });

  test('xoa user', async () => {
    const res = await request(app).delete(`/api/admin/users/${user._id}`).set(auth(adminToken));
    assert.equal(res.status, 200);
    assert.equal(await User.findById(user._id), null);
  });

  test('khong cho tu xoa chinh minh', async () => {
    const res = await request(app).delete(`/api/admin/users/${admin._id}`).set(auth(adminToken));
    assert.equal(res.status, 400);
  });
});

// ======================================================================
describe('Admin posts', () => {
  test('loc theo status va category, co ten danh muc', async () => {
    const other = await Category.create({ name: 'Asian' });
    await makePost();
    await makePost({ status: 'hidden', title: 'Hidden post' });
    await makePost({ category: other._id, title: 'Asian post' });

    let res = await request(app).get('/api/admin/posts?status=hidden').set(auth(adminToken));
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].title, 'Hidden post');

    res = await request(app).get(`/api/admin/posts?category=${other._id}`).set(auth(adminToken));
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].category.name, 'Asian');
  });

  test('an bai (hidden) roi hien lai (published)', async () => {
    const post = await makePost();
    let res = await request(app).put(`/api/admin/posts/${post._id}`).set(auth(adminToken))
      .send({ status: 'hidden' });
    assert.equal(res.body.data.status, 'hidden');

    res = await request(app).put(`/api/admin/posts/${post._id}`).set(auth(adminToken))
      .send({ status: 'published' });
    assert.equal(res.body.data.status, 'published');
  });

  test('xoa bai viet', async () => {
    const post = await makePost();
    const res = await request(app).delete(`/api/admin/posts/${post._id}`).set(auth(adminToken));
    assert.equal(res.status, 200);
    assert.equal(await Post.findById(post._id), null);
  });

  test('id khong hop le -> 400', async () => {
    const res = await request(app).delete('/api/admin/posts/abc').set(auth(adminToken));
    assert.equal(res.status, 400);
  });
});

// ======================================================================
describe('Report lifecycle', () => {
  test('user gui bao cao -> admin xem -> xu ly kem ghi chu -> xoa', async () => {
    const post = await makePost();

    // 1. User gui bao cao
    let res = await request(app).post('/api/reports').set(auth(userToken))
      .send({ targetType: 'Post', targetId: post._id, reason: 'Spam content' });
    assert.equal(res.status, 201);
    const reportId = res.body.data._id;

    // 2. Gui trung -> 409
    res = await request(app).post('/api/reports').set(auth(userToken))
      .send({ targetType: 'Post', targetId: post._id, reason: 'Spam again' });
    assert.equal(res.status, 409);

    // 3. Admin xem danh sach pending
    res = await request(app).get('/api/admin/reports?status=pending').set(auth(adminToken));
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].reporter.username, 'user_test');

    // 4. Admin xu ly kem ghi chu
    res = await request(app).put(`/api/admin/reports/${reportId}`).set(auth(adminToken))
      .send({ status: 'resolved', adminNote: 'Da an bai viet' });
    assert.equal(res.body.data.status, 'resolved');
    assert.equal(res.body.data.adminNote, 'Da an bai viet');
    assert.equal(await AdminLog.countDocuments({ action: 'report.resolved' }), 1);

    // 5. Admin xoa
    res = await request(app).delete(`/api/admin/reports/${reportId}`).set(auth(adminToken));
    assert.equal(res.status, 200);
    assert.equal(await Report.countDocuments(), 0);
  });

  test('du lieu bao cao sai -> 400', async () => {
    const res = await request(app).post('/api/reports').set(auth(userToken))
      .send({ targetType: 'Recipe', targetId: 'abc', reason: '' });
    assert.equal(res.status, 400);
  });

  test('chua dang nhap khong gui duoc bao cao -> 401', async () => {
    const res = await request(app).post('/api/reports')
      .send({ targetType: 'Post', targetId: user._id, reason: 'x' });
    assert.equal(res.status, 401);
  });
});

// ======================================================================
describe('Comment moderation', () => {
  let post;
  let comment;

  beforeEach(async () => {
    post = await makePost({ commentsCount: 2 });
    comment = await Comment.create({ post: post._id, author: user._id, content: 'Bad comment' });
    await Comment.create({ post: post._id, author: admin._id, content: 'Reply', parent: comment._id });
    await Report.create({ reporter: admin._id, targetType: 'Comment', targetId: comment._id, reason: 'Rude' });
  });

  test('loc binh luan bi bao cao, kem so bao cao va ly do', async () => {
    const res = await request(app).get('/api/admin/comments?filter=reported').set(auth(adminToken));
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].reportCount, 1);
    assert.deepEqual(res.body.data[0].reportReasons, ['Rude']);
    assert.equal(res.body.data[0].post.title, 'Test story post');
  });

  test('approve -> bao cao chuyen sang dismissed', async () => {
    const res = await request(app).put(`/api/admin/comments/${comment._id}/approve`).set(auth(adminToken));
    assert.equal(res.status, 200);
    assert.equal(await Report.countDocuments({ status: 'pending' }), 0);
    assert.equal(await Report.countDocuments({ status: 'dismissed' }), 1);
  });

  test('xoa binh luan kem tra loi, giam commentsCount, bao cao -> resolved', async () => {
    const res = await request(app).delete(`/api/admin/comments/${comment._id}`).set(auth(adminToken));
    assert.equal(res.status, 200);
    assert.equal(await Comment.countDocuments(), 0);
    assert.equal((await Post.findById(post._id)).commentsCount, 0);
    assert.equal(await Report.countDocuments({ status: 'resolved' }), 1);
  });
});

// ======================================================================
describe('Contact & About', () => {
  test('gui lien he hop le -> 201 va luu vao DB', async () => {
    const res = await request(app).post('/api/contact')
      .send({ name: 'Linh', email: 'linh@test.com', subject: 'Hello', message: 'Xin chao nhom!' });
    assert.equal(res.status, 201);
    assert.equal(await ContactMessage.countDocuments(), 1);
  });

  test('thieu thong tin -> 400', async () => {
    const res = await request(app).post('/api/contact').send({ name: 'Linh' });
    assert.equal(res.status, 400);
  });

  test('email sai dinh dang -> 400', async () => {
    const res = await request(app).post('/api/contact')
      .send({ name: 'Linh', email: 'khong-phai-email', message: 'Xin chao' });
    assert.equal(res.status, 400);
  });

  test('GET /api/about gom noi dung theo section', async () => {
    await SiteContent.create({ page: 'about', section: 'mission', content: { title: 'Our mission' } });
    const res = await request(app).get('/api/about');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.mission.title, 'Our mission');
  });
});