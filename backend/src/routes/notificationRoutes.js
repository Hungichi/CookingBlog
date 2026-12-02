const express = require('express');
const { list, markRead, markAllRead, unreadCount } = require('../controllers/notificationController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/', protect, list);
router.get('/unread-count', protect, unreadCount);
router.put('/read-all', protect, markAllRead);
router.put('/:notificationId/read', protect, markRead);

module.exports = router;
