const express = require('express');
const rateLimit = require('express-rate-limit');
const { createContact } = require('../controllers/contactController');

const router = express.Router();

// Chong spam: moi IP toi da 5 lan / 15 phut
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Bạn gửi quá nhiều lần, vui lòng thử lại sau' },
});

// POST /api/contact
router.post('/', contactLimiter, createContact);

module.exports = router;