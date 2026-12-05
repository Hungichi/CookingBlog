const express = require('express');
const {
  list,
  featured,
  getById,
  createPost,
  updatePost,
  deletePost,
} = require('../controllers/postController');
const { toggle, status } = require('../controllers/likeController');
const { rate, getUserRating } = require('../controllers/ratingController');
const { create, list: listComments, update, remove } = require('../controllers/commentController');
const { toggle: toggleSave, status: saveStatus, list: listSaved } = require('../controllers/savedPostController');
const { uploadImages } = require('../controllers/postImageController');
const { protect, optionalAuth } = require('../middlewares/authMiddleware');
const { uploadPostImages, POST_UPLOAD_DIR } = require('../middlewares/uploadMiddleware');
const postErrorHandler = require('../middlewares/postErrorHandler');

const router = express.Router();

router.post('/images', protect, uploadPostImages, uploadImages);
router.use(
  '/images',
  express.static(POST_UPLOAD_DIR, {
    index: false,
    setHeaders: (res) => res.set('Cross-Origin-Resource-Policy', 'cross-origin'),
  })
);

router.get('/', list);
router.post('/', protect, createPost);
router.get('/featured', featured);
router.get('/saved', protect, listSaved);
router.get('/:id', optionalAuth, getById);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);

router.post('/:postId/like', protect, toggle);
router.get('/:postId/like', protect, status);

router.post('/:postId/rate', protect, rate);
router.get('/:postId/rate', protect, getUserRating);

router.post('/:postId/comments', protect, create);
router.get('/:postId/comments', listComments);
router.put('/comments/:commentId', protect, update);
router.delete('/comments/:commentId', protect, remove);

router.post('/:postId/save', protect, toggleSave);
router.get('/:postId/save', protect, saveStatus);

router.use(postErrorHandler);

module.exports = router;
