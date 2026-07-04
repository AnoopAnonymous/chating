const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller');
const { authMiddleware } = require('../middleware/auth');

router.post('/:chatId/read', authMiddleware, messageController.markAsRead);

router.get('/:chatId/media', authMiddleware, messageController.getMedia);

module.exports = router;
