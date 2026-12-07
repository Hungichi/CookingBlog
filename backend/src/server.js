require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');
const userRoutes = require('./routes/userRoutes');
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const reportRoutes = require('./routes/reportRoutes');
const adminRoutes = require('./routes/adminRoutes');
const contactRoutes = require('./routes/contactRoutes');
const aboutRoutes = require('./routes/aboutRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const chatRoutes = require('./routes/chatRoutes');

const app = express();

//neu deploy thi server se nam sau proxy, ta set de lay dung IP ng dung
app.set('trust proxy', 1);

app.use(helmet());

//cho phep nhieu domain, ngan cach = dau phay trong CLIENT_URL
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());

app.use(
  cors({
    origin: (origin, cb) => {
      //neu khong co origin postman thi goi server to server
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10kb' }));

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: 'Database connection failed' });
  }
});

//route kiem tra server (nen tang deploy hay dung)
app.get('/', (req, res) => res.send('CookingBlog API running'));
app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));



app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/about', aboutRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chat', chatRoutes);


// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Không tìm thấy endpoint' });
});

// xu ly loi chung
app.use((err, req, res, next) => {
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ success: false, message: 'Origin không được phép' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'JSON gửi lên không hợp lệ' });
  }
  console.error(err);
  res.status(500).json({ success: false, message: 'Lỗi server' });
});

const PORT = process.env.PORT || 5000;

// ==================== WEBSOCKET / SOCKET.IO ====================
// Tao HTTP server tu Express app de Socket.IO co the "upgrade" ket noi HTTP thanh WebSocket.
// Vercel serverless KHONG ho tro WebSocket (function song roi chet), nen can deploy len
// Render.com hoac platform chay Node process lien tuc de WebSocket hoat dong.
const server = http.createServer(app);

// Khoi tao Socket.IO server, gan vao HTTP server.
// CORS cho phep frontend ket noi toi socket server.
const io = new Server(server, {
  cors: {
    origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()),
    credentials: true,
  },
});

// Luu instance io vao app de cac controller (chat, like, comment, follow)
// co the lay ra bang req.app.get('io') va emit event toi client.
app.set('io', io);

// Middleware xac thuc Socket.IO: moi ket noi WebSocket phai gui JWT token
// trong handshake. Neu token hop le, gan userId vao socket de dung sau nay.
// Luong: Frontend gui { auth: { token } } khi connect → middleware nay verify → cho phep/tu choi.
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    socket.userId = decoded.id;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

// Khi client ket noi thanh cong, cho socket vao "room" rieng cua user do.
// Room la "user:<userId>" — khi can gui tin nhan/thong bao cho user nao,
// chi can goi io.to("user:<userId>").emit(...) la chi user do nhan duoc.
// Neu user mo nhieu tab → nhieu socket cung vao 1 room → tat ca tab deu nhan.
io.on('connection', (socket) => {
  socket.join(`user:${socket.userId}`);

  socket.on('disconnect', () => {
    socket.leave(`user:${socket.userId}`);
  });
});

// Chi chay server.listen() khi file nay duoc chay truc tiep (node src/server.js),
// khong chay khi bi import boi Vercel serverless handler (require.main !== module).
// Tren Render.com: node src/server.js → require.main === module = true → server chay lien tuc → WebSocket hoat dong.
if (require.main === module) {
  connectDB().then(() => {
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  });
}

module.exports = app;
