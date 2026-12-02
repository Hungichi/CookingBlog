const express = require('express');
const { list, featured, getById } = require('../controllers/postController');
const { toggle, status } = require('../controllers/likeController');
const { rate, getUserRating } = require('../controllers/ratingController');
const { create, list: listComments, update, remove } = require('../controllers/commentController');
const { toggle: toggleSave, status: saveStatus, list: listSaved } = require('../controllers/savedPostController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/', list);
router.get('/featured', featured);
router.get('/saved', protect, listSaved);
router.get('/:id', getById);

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

module.exports = router;
