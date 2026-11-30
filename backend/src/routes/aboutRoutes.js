const express = require('express');
const { getAbout } = require('../controllers/siteContentController');

const router = express.Router();

// GET /api/about
router.get('/', getAbout);

module.exports = router;