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
const {
  listComments,
  approveComment,
  deleteComment,
} = require('../controllers/adminCommentController');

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

// Comments
router.get('/comments', listComments);
router.put('/comments/:id/approve', approveComment);
router.delete('/comments/:id', deleteComment);

// Reports
router.get('/reports', listReports);
router.put('/reports/:id', updateReport);
router.delete('/reports/:id', deleteReport);

module.exports = router;