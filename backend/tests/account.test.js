const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const db = require('./setup');

// Mock sendEmail: bắt link reset thay vì gửi mail thật
const sendEmailPath = require.resolve('../src/utils/sendEmail');
const sentMails = [];
require.cache[sendEmailPath] = {
  id: sendEmailPath,
  filename: sendEmailPath,
  loaded: true,
  exports: async (mail) => { sentMails.push(mail); },
};

const { app, request, createUser, auth } = require('./helpers');
const User = require('../src/models/User');

before(db.connect);
afterEach(async () => { sentMails.length = 0; await db.clear(); });
after(db.disconnect);

const tokenFromMail = () => sentMails[0].html.match(/token=([a-f0-9]+)/)[1];

describe('Logout', () => {
  it('logout hủy token: dùng lại token cũ trả 401', async () => {
    const a = await createUser('alice');
    const out = await request(app).post('/api/auth/logout').set(auth(a.token));
    assert.equal(out.status, 200);
    const me = await request(app).get('/api/users/me').set(auth(a.token));
    assert.equal(me.status, 401);
  });

  it('logout không token trả 401', async () => {
    const res = await request(app).post('/api/auth/logout');
    assert.equal(res.status, 401);
  });
});

describe('Delete account', () => {
  it('thiếu hoặc sai mật khẩu bị từ chối', async () => {
    const a = await createUser('alice');
    const r1 = await request(app).delete('/api/users/me').set(auth(a.token)).send({});
    assert.equal(r1.status, 400);
    const r2 = await request(app).delete('/api/users/me').set(auth(a.token)).send({ password: 'sai' });
    assert.equal(r2.status, 401);
  });

  it('xóa thành công, token cũ vô hiệu, dọn followers/following của người khác', async () => {
    const a = await createUser('alice');
    const b = await createUser('bob');
    await request(app).post(`/api/users/${b.id}/follow`).set(auth(a.token));
    await request(app).post(`/api/users/${a.id}/follow`).set(auth(b.token));

    const del = await request(app).delete('/api/users/me').set(auth(a.token)).send({ password: '123456' });
    assert.equal(del.status, 200);

    const me = await request(app).get('/api/users/me').set(auth(a.token));
    assert.equal(me.status, 401);

    const bob = await request(app).get(`/api/users/${b.id}`);
    assert.equal(bob.body.data.followersCount, 0);
    assert.equal(bob.body.data.followingCount, 0);
  });
});

describe('Forgot / reset password', () => {
  it('email không hợp lệ trả 400; email chưa đăng ký trả 200 và không gửi mail', async () => {
    const r1 = await request(app).post('/api/auth/forgot-password').send({ email: 'abc' });
    assert.equal(r1.status, 400);
    const r2 = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    assert.equal(r2.status, 200);
    assert.equal(sentMails.length, 0);
  });

  it('gửi mail, DB chỉ lưu bản hash của token', async () => {
    await createUser('alice');
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'alice@example.com' });
    assert.equal(res.status, 200);
    assert.equal(sentMails.length, 1);
    const raw = tokenFromMail();
    const u = await User.findOne({ email: 'alice@example.com' }).select('+resetPasswordToken');
    assert.ok(u.resetPasswordToken);
    assert.notEqual(u.resetPasswordToken, raw);
  });

  it('reset thành công, token chỉ dùng một lần, mật khẩu đổi, token đăng nhập cũ mất hiệu lực', async () => {
    const a = await createUser('alice');
    await request(app).post('/api/auth/forgot-password').send({ email: a.email });
    const raw = tokenFromMail();

    const ok = await request(app).post('/api/auth/reset-password').send({ token: raw, password: 'newpass1' });
    assert.equal(ok.status, 200);

    const again = await request(app).post('/api/auth/reset-password').send({ token: raw, password: 'newpass2' });
    assert.equal(again.status, 400);

    const oldPw = await request(app).post('/api/auth/login').send({ email: a.email, password: '123456' });
    assert.equal(oldPw.status, 401);
    const newPw = await request(app).post('/api/auth/login').send({ email: a.email, password: 'newpass1' });
    assert.equal(newPw.status, 200);

    const me = await request(app).get('/api/users/me').set(auth(a.token));
    assert.equal(me.status, 401);
  });

  it('token sai, hết hạn, thiếu hoặc mật khẩu ngắn đều trả 400', async () => {
    const a = await createUser('alice');
    await request(app).post('/api/auth/forgot-password').send({ email: a.email });
    const raw = tokenFromMail();

    const bad = await request(app).post('/api/auth/reset-password').send({ token: 'abc', password: 'newpass1' });
    assert.equal(bad.status, 400);
    const short = await request(app).post('/api/auth/reset-password').send({ token: raw, password: '123' });
    assert.equal(short.status, 400);
    const missing = await request(app).post('/api/auth/reset-password').send({ password: 'newpass1' });
    assert.equal(missing.status, 400);

    await User.updateOne({ email: a.email }, { resetPasswordExpires: new Date(Date.now() - 1000) });
    const expired = await request(app).post('/api/auth/reset-password').send({ token: raw, password: 'newpass1' });
    assert.equal(expired.status, 400);
  });
});

describe('Phân quyền', () => {
  it('tài khoản bị khóa: login 403, token cũ cũng 403', async () => {
    const a = await createUser('alice');
    await User.updateOne({ email: a.email }, { status: 'suspended' });
    const login = await request(app).post('/api/auth/login').send({ email: a.email, password: '123456' });
    assert.equal(login.status, 403);
    const me = await request(app).get('/api/users/me').set(auth(a.token));
    assert.equal(me.status, 403);
  });

  it('login trả role; admin mới vào được route admin', async () => {
    const a = await createUser('alice');
    const noToken = await request(app).get('/api/admin/dashboard');
    assert.equal(noToken.status, 401);

    const asUser = await request(app).get('/api/admin/dashboard').set(auth(a.token));
    assert.equal(asUser.status, 403);

    await User.updateOne({ email: a.email }, { role: 'admin' });
    const relog = await request(app).post('/api/auth/login').send({ email: a.email, password: '123456' });
    assert.equal(relog.body.data.user.role, 'admin');
    const asAdmin = await request(app).get('/api/admin/dashboard').set(auth(relog.body.data.token));
    assert.equal(asAdmin.status, 200);
  });
});