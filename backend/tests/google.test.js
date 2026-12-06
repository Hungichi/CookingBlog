const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const db = require('./setup');

const infos = {
  'tok-new': { googleId: 'g1', email: 'gnew@example.com', emailVerified: true, firstName: 'Gia', lastName: 'Nguyen', picture: 'https://img.example.com/a.png' },
  'tok-link': { googleId: 'g2', email: 'alice@example.com', emailVerified: true, firstName: 'Alice', lastName: 'A', picture: '' },
  'tok-unverified': { googleId: 'g3', email: 'x@example.com', emailVerified: false, firstName: '', lastName: '', picture: '' },
  'tok-other': { googleId: 'g9', email: 'gnew@example.com', emailVerified: true, firstName: '', lastName: '', picture: '' },
};
const verifyPath = require.resolve('../src/utils/googleVerify');
require.cache[verifyPath] = {
  id: verifyPath, filename: verifyPath, loaded: true,
  exports: { verifyGoogleCredential: async (c) => { if (!infos[c]) throw new Error('bad'); return infos[c]; } },
};

const { app, request, createUser, auth } = require('./helpers');
const User = require('../src/models/User');

before(db.connect);
afterEach(db.clear);
after(db.disconnect);

const google = (credential) => request(app).post('/api/auth/google').send({ credential });

describe('POST /api/auth/google', () => {
  it('tạo tài khoản mới, username hợp lệ, hasPassword=false, đăng nhập lại ra cùng id', async () => {
    const r1 = await google('tok-new');
    assert.equal(r1.status, 200);
    assert.ok(r1.body.data.token);
    assert.equal(r1.body.data.user.role, 'user');
    assert.equal(r1.body.data.user.hasPassword, false);
    assert.match(r1.body.data.user.username, /^[a-zA-Z0-9_.]{3,30}$/);
    const r2 = await google('tok-new');
    assert.equal(r2.body.data.user.id, r1.body.data.user.id);
  });

  it('tự liên kết vào tài khoản thường cùng email, mật khẩu cũ vẫn dùng được', async () => {
    const a = await createUser('alice');
    const r = await google('tok-link');
    assert.equal(r.status, 200);
    assert.equal(r.body.data.user.id, a.id);
    assert.equal(r.body.data.user.hasPassword, true);
    const pw = await request(app).post('/api/auth/login').send({ email: a.email, password: '123456' });
    assert.equal(pw.status, 200);
  });

  it('email chưa xác minh hoặc token sai trả 401; thiếu credential trả 400', async () => {
    assert.equal((await google('tok-unverified')).status, 401);
    assert.equal((await google('khong-ton-tai')).status, 401);
    assert.equal((await request(app).post('/api/auth/google').send({})).status, 400);
  });

  it('tài khoản bị khóa trả 403', async () => {
    await google('tok-new');
    await User.updateOne({ email: 'gnew@example.com' }, { status: 'suspended' });
    assert.equal((await google('tok-new')).status, 403);
  });

  it('tài khoản Google không có mật khẩu: login thường trả 401, không phải 500', async () => {
    await google('tok-new');
    const r = await request(app).post('/api/auth/login').send({ email: 'gnew@example.com', password: '123456' });
    assert.equal(r.status, 401);
  });

  it('xóa tài khoản Google: thiếu credential 400, sai chủ 401, đúng chủ 200', async () => {
    const r = await google('tok-new');
    const token = r.body.data.token;
    const del = (body) => request(app).delete('/api/users/me').set(auth(token)).send(body);
    assert.equal((await del({})).status, 400);
    assert.equal((await del({ credential: 'tok-other' })).status, 401);
    assert.equal((await del({ credential: 'tok-new' })).status, 200);
    assert.equal(await User.countDocuments({ email: 'gnew@example.com' }), 0);
  });

  it('GET /users/me trả hasPassword', async () => {
    const a = await createUser('alice');
    const me = await request(app).get('/api/users/me').set(auth(a.token));
    assert.equal(me.body.data.hasPassword, true);
  });
});