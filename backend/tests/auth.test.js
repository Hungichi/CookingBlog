const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const db = require('./setup'); // phải nạp trước app để env test được đặt trước
const request = require('supertest');
const app = require('../src/server');

const user = { username: 'viet123', email: 'viet@example.com', password: '123456' };

const register = (body = user) => request(app).post('/api/auth/register').send(body);
const login = (body = { email: user.email, password: user.password }) =>
  request(app).post('/api/auth/login').send(body);

before(db.connect);
afterEach(db.clear);
after(db.disconnect);

describe('POST /api/auth/register', () => {
  it('đăng ký thành công, email lưu chữ thường, không trả password', async () => {
    const res = await register({ ...user, email: 'Viet@Example.com' });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.email, 'viet@example.com');
    assert.equal(res.body.data.password, undefined);
  });

  it('trùng email/username trả 409', async () => {
    await register();
    const res = await register();
    assert.equal(res.status, 409);
  });

  it('thiếu trường trả 400', async () => {
    const res = await register({ email: user.email, password: user.password });
    assert.equal(res.status, 400);
  });

  it('mật khẩu ngắn trả 400', async () => {
    const res = await register({ ...user, password: '123' });
    assert.equal(res.status, 400);
  });

  it('chặn NoSQL injection (username là object) trả 400', async () => {
    const res = await register({ ...user, username: { $ne: '' } });
    assert.equal(res.status, 400);
  });

  it('không cho tự gán role admin khi đăng ký', async () => {
    await register({ ...user, role: 'admin' });
    const res = await login();
    assert.equal(res.body.data.user.role, 'user');
  });
});

describe('POST /api/auth/login', () => {
  afterEach(db.clear);

  it('đúng thông tin trả 200 và có token', async () => {
    await register();
    const res = await login();
    assert.equal(res.status, 200);
    assert.ok(res.body.data.token);
  });

  it('sai mật khẩu trả 401', async () => {
    await register();
    const res = await login({ email: user.email, password: 'wrongpass' });
    assert.equal(res.status, 401);
  });

  it('email không tồn tại trả 401 cùng thông báo', async () => {
    await register();
    const wrongPass = await login({ email: user.email, password: 'wrongpass' });
    const noUser = await login({ email: 'nobody@example.com', password: '123456' });
    assert.equal(noUser.status, 401);
    assert.equal(noUser.body.message, wrongPass.body.message);
  });

  it('thiếu trường trả 400', async () => {
    await register();
    const res = await login({ email: user.email });
    assert.equal(res.status, 400);
  });
});