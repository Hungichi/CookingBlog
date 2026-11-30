const express = require('express');
const {
  list,
  featured,
  getPostById,
  createPost,
  updatePost,
  deletePost,
} = require('../controllers/postController');
const { protect } = require('../middlewares/authMiddleware');
const postErrorHandler = require('../middlewares/postErrorHandler');

const router = express.Router();

router.get('/', list);
router.post('/', protect, createPost);
router.get('/featured', featured);
router.get('/:id', getPostById);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);

router.use(postErrorHandler);

module.exports = router;
