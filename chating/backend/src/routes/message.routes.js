const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller');
const { authMiddleware } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { messageLimiter } = require('../middleware/rateLimiter');
const { 
  sendMessageValidation, 
  updateMessageValidation,
  deleteMessageValidation,
  messageIdValidation,
  chatIdValidation,
  getMessagesValidation
} = require('../validators/message.validator');

router.post('/', authMiddleware, messageLimiter, sendMessageValidation, validate, messageController.sendMessage);

router.get('/chat/:chatId', authMiddleware, getMessagesValidation, validate, messageController.getMessages);

router.get('/:messageId', authMiddleware, messageIdValidation, validate, messageController.getMessage);

router.patch('/:messageId', authMiddleware, messageIdValidation, validate, updateMessageValidation, validate, messageController.updateMessage);

router.delete('/:messageId', authMiddleware, messageIdValidation, validate, deleteMessageValidation, validate, messageController.deleteMessage);

router.post('/:messageId/forward', authMiddleware, messageIdValidation, validate, messageController.forwardMessage);

module.exports = router;
