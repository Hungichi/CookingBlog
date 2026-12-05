/**
 * Kiểm thử quyền xem và đổi trạng thái bài viết (TV1):
 * - tác giả / admin xem được bản nháp và bài bị ẩn, người khác thì không
 * - tác giả chỉ được chuyển giữa draft và published, không tự bỏ ẩn bài bị admin ẩn
 * - không đổi được loại bài sau khi tạo
 * Chạy: cd backend && npm test (MongoDB ảo trong bộ nhớ, không đụng database chung)
 */
const { describe, it, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const db = require('./setup'); // nạp trước app để env test được đặt trước
const { app, request, createUser, auth } = require('./helpers');
const User = require('../src/models/User');
const Post = require('../src/models/Post');
const Category = require('../src/models/Category');

let author;
let other;
let admin;
let category;

const insertPost = (overrides = {}) =>
  Post.create({
    type: 'story',
    title: 'Bữa cơm ngày mưa',
    content: 'Mùi cơm mới thổi lan khắp gian bếp...',
    category: category._id,
    coverImage: 'https://example.com/story.jpg',
    author: author.id,
    status: 'published',
    ...overrides,
  });

const view = (id, token) => {
  const req = request(app).get(`/api/posts/${id}`);
  return token ? req.set(auth(token)) : req;
};
const update = (token, id, body) => request(app).put(`/api/posts/${id}`).set(auth(token)).send(body);

before(db.connect);
after(db.disconnect);

beforeEach(async () => {
  author = await createUser('author1');
  other = await createUser('other1');
  admin = await createUser('admin1');
  await User.updateOne({ _id: admin.id }, { role: 'admin' });
  category = await Category.create({ name: 'Món nước' });
});

afterEach(db.clear);

describe('GET /api/posts/:id với bài chưa đăng', () => {
  it('tác giả xem được bản nháp và bài bị ẩn của mình', async () => {
    const draft = await insertPost({ status: 'draft' });
    const hidden = await insertPost({ status: 'hidden' });
    const res = await view(draft._id, author.token);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'draft');
    assert.equal((await view(hidden._id, author.token)).status, 200);
  });

  it('admin xem được bản nháp và bài bị ẩn của người khác', async () => {
    const draft = await insertPost({ status: 'draft' });
    const hidden = await insertPost({ status: 'hidden' });
    assert.equal((await view(draft._id, admin.token)).status, 200);
    assert.equal((await view(hidden._id, admin.token)).status, 200);
  });

  it('khách và người khác vẫn nhận 404', async () => {
    const draft = await insertPost({ status: 'draft' });
    assert.equal((await view(draft._id)).status, 404);
    assert.equal((await view(draft._id, other.token)).status, 404);
  });

  it('token sai hoặc hết hạn được coi như khách, không chặn bài đã đăng', async () => {
    const published = await insertPost();
    const draft = await insertPost({ status: 'draft' });
    assert.equal((await view(published._id, 'not-a-token')).status, 200);
    assert.equal((await view(draft._id, 'not-a-token')).status, 404);
  });
});

describe('Lượt xem', () => {
  it('chỉ tăng khi người khác xem bài đã đăng, tác giả xem không tính', async () => {
    const post = await insertPost();
    await view(post._id);
    await view(post._id, other.token);
    await view(post._id, author.token);
    assert.equal((await Post.findById(post._id)).views, 2);
  });

  it('tác giả mở bản nháp không làm tăng lượt xem', async () => {
    const draft = await insertPost({ status: 'draft' });
    await view(draft._id, author.token);
    assert.equal((await Post.findById(draft._id)).views, 0);
  });
});

describe('Đổi trạng thái và loại bài', () => {
  it('người dùng thường không tạo được bài ở trạng thái hidden', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set(auth(author.token))
      .send({
        type: 'story',
        title: 'Bài tự ẩn',
        content: 'Nội dung',
        category: category._id.toString(),
        coverImage: 'https://example.com/a.jpg',
        status: 'hidden',
      });
    assert.equal(res.status, 400);
    assert.equal(await Post.countDocuments(), 0);
  });

  it('tác giả chuyển qua lại giữa draft và published', async () => {
    const post = await insertPost();
    assert.equal((await update(author.token, post._id, { status: 'draft' })).body.data.status, 'draft');
    assert.equal((await update(author.token, post._id, { status: 'published' })).body.data.status, 'published');
  });

  it('tác giả không tự ẩn bài bằng status hidden', async () => {
    const post = await insertPost();
    const res = await update(author.token, post._id, { status: 'hidden' });
    assert.equal(res.status, 400);
    assert.equal((await Post.findById(post._id)).status, 'published');
  });

  it('tác giả không tự bỏ ẩn bài bị admin ẩn, nhưng vẫn sửa được nội dung', async () => {
    const post = await insertPost({ status: 'hidden' });
    const publish = await update(author.token, post._id, { status: 'published' });
    assert.equal(publish.status, 400);
    assert.equal((await Post.findById(post._id)).status, 'hidden');

    const edit = await update(author.token, post._id, { title: 'Đã sửa tiêu đề', status: 'hidden' });
    assert.equal(edit.status, 200);
    assert.equal(edit.body.data.title, 'Đã sửa tiêu đề');
    assert.equal(edit.body.data.status, 'hidden');
  });

  it('admin ẩn và bỏ ẩn được bài', async () => {
    const post = await insertPost();
    assert.equal((await update(admin.token, post._id, { status: 'hidden' })).body.data.status, 'hidden');
    assert.equal((await update(admin.token, post._id, { status: 'published' })).body.data.status, 'published');
  });

  it('không đổi được loại bài sau khi tạo', async () => {
    const post = await insertPost();
    const res = await update(author.token, post._id, { type: 'recipe' });
    assert.equal(res.status, 400);
    assert.equal((await Post.findById(post._id)).type, 'story');
  });
});
