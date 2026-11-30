const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const { adminOnly } = require('../middlewares/adminMiddleware');
const { listReports, updateReport, deleteReport } = require('../controllers/reportController');
const {
  getDashboard,
  listPosts,
  updatePost,
  deletePost,
  listUsers,
  updateUser,
  deleteUser,
} = require('../controllers/adminController');

const router = express.Router();

// Moi route ben duoi deu yeu cau dang nhap + la admin
router.use(protect, adminOnly);

// Dashboard
router.get('/dashboard', getDashboard);

// Users
router.get('/users', listUsers);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// Posts
router.get('/posts', listPosts);
router.put('/posts/:id', updatePost);
router.delete('/posts/:id', deletePost);

// Reports
router.get('/reports', listReports);
router.put('/reports/:id', updateReport);
router.delete('/reports/:id', deleteReport);

// Se them: /comments (khi nhom co model Comment)

module.exports = router;