const express = require('express');
const { protect, onlySelf, optionalAuth } = require('../middlewares/authMiddleware');
const {
  getMyProfile,
  getUserProfile,
  updateMyProfile,
  followUser,
  unfollowUser,
  deleteMyAccount,
  getTopCreators,
  getFollowers,
  getFollowing,
} = require('../controllers/userController');

const router = express.Router();


// '/me' phai dat truoc '/:id/ khong bi hieu la mot id
router.get('/me', protect, getMyProfile);
router.put('/me', protect, updateMyProfile);
router.delete('/me', protect, deleteMyAccount);

router.get('/top-creators', getTopCreators);

// Cac route /:id
router.get('/:id', optionalAuth, getUserProfile);
router.put('/:id', protect, onlySelf, updateMyProfile);
router.delete('/:id', protect, onlySelf, deleteMyAccount);
router.get('/:id/followers', optionalAuth, getFollowers);
router.get('/:id/following', optionalAuth, getFollowing);
router.post('/:id/follow', protect, followUser);
router.delete('/:id/follow', protect, unfollowUser);

module.exports = router;