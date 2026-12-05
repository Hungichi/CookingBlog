const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const db = require('./setup');
const { app, request, createUser, auth } = require('./helpers');

before(db.connect);
afterEach(db.clear);
after(db.disconnect);

describe('Profile', () => {
  it('GET /users/me không token trả 401', async () => {
    const res = await request(app).get('/api/users/me');
    assert.equal(res.status, 401);
  });

  it('GET /users/me có token trả 200, có email và role', async () => {
    const a = await createUser('alice');
    const res = await request(app).get('/api/users/me').set(auth(a.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.email, 'alice@example.com');
    assert.equal(res.body.data.role, 'user');
  });

  it('GET /users/:id công khai không lộ email', async () => {
    const a = await createUser('alice');
    const res = await request(app).get(`/api/users/${a.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.email, undefined);
    assert.equal(res.body.data.username, 'alice');
  });

  it('GET /users/:id sai định dạng 400, không tồn tại 404', async () => {
    assert.equal((await request(app).get('/api/users/abc')).status, 400);
    assert.equal((await request(app).get('/api/users/64b000000000000000000000')).status, 404);
  });

  it('PUT /users/me sửa bio và username', async () => {
    const a = await createUser('alice');
    const res = await request(app).put('/api/users/me').set(auth(a.token))
      .send({ bio: 'Thích nấu ăn', username: 'alice2' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.bio, 'Thích nấu ăn');
    assert.equal(res.body.data.username, 'alice2');
  });

  it('PUT /users/me đổi sang username đã có trả 409', async () => {
    const a = await createUser('alice');
    await createUser('bob');
    const res = await request(app).put('/api/users/me').set(auth(a.token)).send({ username: 'bob' });
    assert.equal(res.status, 409);
  });

  it('PUT /users/me avatar không phải http/https trả 400', async () => {
    const a = await createUser('alice');
    const res = await request(app).put('/api/users/me').set(auth(a.token))
      .send({ avatar: 'javascript:alert(1)' });
    assert.equal(res.status, 400);
  });

  it('PUT /users/me không cho tự gán role admin hay đổi password', async () => {
    const a = await createUser('alice');
    const res = await request(app).put('/api/users/me').set(auth(a.token))
      .send({ bio: 'ok', role: 'admin', password: 'hacked1' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.role, 'user');
    const login = await request(app).post('/api/auth/login')
      .send({ email: a.email, password: '123456' });
    assert.equal(login.status, 200); // mật khẩu cũ vẫn dùng được
  });

  it('PUT /users/me chỉ gửi trường không hợp lệ trả 400', async () => {
    const a = await createUser('alice');
    const res = await request(app).put('/api/users/me').set(auth(a.token)).send({ role: 'admin' });
    assert.equal(res.status, 400);
  });
});

describe('Follow / Unfollow', () => {
  it('follow tăng followersCount, follow lại không bị trùng', async () => {
    const a = await createUser('alice');
    const b = await createUser('bob');
    const r1 = await request(app).post(`/api/users/${b.id}/follow`).set(auth(a.token));
    assert.equal(r1.status, 200);
    assert.equal(r1.body.data.followersCount, 1);
    const r2 = await request(app).post(`/api/users/${b.id}/follow`).set(auth(a.token));
    assert.equal(r2.body.data.followersCount, 1);
    const me = await request(app).get('/api/users/me').set(auth(a.token));
    assert.equal(me.body.data.followingCount, 1);
  });

  it('tự follow chính mình trả 400', async () => {
    const a = await createUser('alice');
    const res = await request(app).post(`/api/users/${a.id}/follow`).set(auth(a.token));
    assert.equal(res.status, 400);
  });

  it('follow user không tồn tại trả 404, không token trả 401', async () => {
    const a = await createUser('alice');
    const res = await request(app).post('/api/users/64b000000000000000000000/follow').set(auth(a.token));
    assert.equal(res.status, 404);
    const noAuth = await request(app).post(`/api/users/${a.id}/follow`);
    assert.equal(noAuth.status, 401);
  });

  it('unfollow giảm followersCount về 0', async () => {
    const a = await createUser('alice');
    const b = await createUser('bob');
    await request(app).post(`/api/users/${b.id}/follow`).set(auth(a.token));
    const res = await request(app).delete(`/api/users/${b.id}/follow`).set(auth(a.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.followersCount, 0);
  });
});

describe('Route :id theo contract (chỉ chủ tài khoản)', () => {
  it('PUT /users/:id sửa chính mình trả 200', async () => {
    const a = await createUser('alice');
    const res = await request(app).put(`/api/users/${a.id}`).set(auth(a.token)).send({ bio: 'xin chào' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.bio, 'xin chào');
  });

  it('PUT /users/:id của người khác trả 403, dữ liệu không đổi', async () => {
    const a = await createUser('alice');
    const b = await createUser('bob');
    const res = await request(app).put(`/api/users/${b.id}`).set(auth(a.token)).send({ bio: 'hack' });
    assert.equal(res.status, 403);
    const pub = await request(app).get(`/api/users/${b.id}`);
    assert.notEqual(pub.body.data.bio, 'hack');
  });

  it('PUT /users/:id không token trả 401', async () => {
    const a = await createUser('alice');
    const res = await request(app).put(`/api/users/${a.id}`).send({ bio: 'x' });
    assert.equal(res.status, 401);
  });

  it('DELETE /users/:id của người khác trả 403, tài khoản vẫn còn', async () => {
    const a = await createUser('alice');
    const b = await createUser('bob');
    const res = await request(app).delete(`/api/users/${b.id}`).set(auth(a.token)).send({ password: '123456' });
    assert.equal(res.status, 403);
    const pub = await request(app).get(`/api/users/${b.id}`);
    assert.equal(pub.status, 200);
  });

  it('DELETE /users/:id chính mình trả 200, sau đó token cũ trả 401', async () => {
    const a = await createUser('alice');
    const res = await request(app).delete(`/api/users/${a.id}`).set(auth(a.token)).send({ password: '123456' });
    assert.equal(res.status, 200);
    const me = await request(app).get('/api/users/me').set(auth(a.token));
    assert.equal(me.status, 401);
  });
});  
describe('isFollowing trong GET /users/:id', () => {
  it('không token trả isFollowing = false', async () => {
    const a = await createUser('alice');
    const res = await request(app).get(`/api/users/${a.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.isFollowing, false);
  });

  it('chưa follow trả false, follow xong trả true, unfollow xong trả false', async () => {
    const a = await createUser('alice');
    const b = await createUser('bob');

    const before = await request(app).get(`/api/users/${b.id}`).set(auth(a.token));
    assert.equal(before.body.data.isFollowing, false);

    await request(app).post(`/api/users/${b.id}/follow`).set(auth(a.token));
    const after = await request(app).get(`/api/users/${b.id}`).set(auth(a.token));
    assert.equal(after.body.data.isFollowing, true);
    assert.equal(after.body.data.followersCount, 1);

    await request(app).delete(`/api/users/${b.id}/follow`).set(auth(a.token));
    const again = await request(app).get(`/api/users/${b.id}`).set(auth(a.token));
    assert.equal(again.body.data.isFollowing, false);
  });

  it('người khác (chưa follow) thấy false dù A đã follow B', async () => {
    const a = await createUser('alice');
    const b = await createUser('bob');
    const c = await createUser('carol');
    await request(app).post(`/api/users/${b.id}/follow`).set(auth(a.token));
    const res = await request(app).get(`/api/users/${b.id}`).set(auth(c.token));
    assert.equal(res.body.data.isFollowing, false);
  });

  it('token sai vẫn xem được profile như khách (isFollowing = false)', async () => {
    const a = await createUser('alice');
    const res = await request(app).get(`/api/users/${a.id}`).set({ Authorization: 'Bearer abc.def.ghi' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.isFollowing, false);
  });
});