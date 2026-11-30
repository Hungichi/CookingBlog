const express = require('express');
const { list, featured, getPostById } = require('../controllers/postController');

const router = express.Router();

router.get('/', list);
router.get('/featured', featured);
router.get('/:id', getPostById);

module.exports = router;
