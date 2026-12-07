const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const {
  getConversations,
  getContacts,
  getMessages,
  sendMessage,
  markRead,
  unreadCount,
} = require('../controllers/chatController');

const router = express.Router();

router.use(protect);

router.get('/conversations', getConversations);
router.get('/contacts', getContacts);
router.get('/unread-count', unreadCount);
router.get('/:userId', getMessages);
router.post('/:userId', sendMessage);
router.put('/:userId/read', markRead);

module.exports = router;
