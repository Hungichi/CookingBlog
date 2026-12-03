const request = require('supertest');
const app = require('../src/server');

const registerUser = (u) => request(app).post('/api/auth/register').send(u);

// Đăng ký + đăng nhập, trả về { token, id, user }
async function createUser(name) {
  const u = { username: name, email: `${name}@example.com`, password: '123456' };
  const reg = await registerUser(u);
  const res = await request(app).post('/api/auth/login').send({ email: u.email, password: u.password });
 
  return { token: res.body.data.token, id: reg.body.data.id, ...u };
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { app, request, createUser, auth };