const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chat.controller');
const { authMiddleware } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { 
  createChatValidation, 
  updateChatValidation, 
  chatIdValidation,
  addParticipantValidation 
} = require('../validators/chat.validator');

router.post('/', authMiddleware, createChatValidation, validate, chatController.createChat);

router.get('/', authMiddleware, chatController.getChats);

router.get('/search', authMiddleware, chatController.searchChats);

router.get('/:chatId', authMiddleware, chatIdValidation, validate, chatController.getChat);

router.patch('/:chatId', authMiddleware, chatIdValidation, validate, updateChatValidation, validate, chatController.updateChat);

router.delete('/:chatId', authMiddleware, chatIdValidation, validate, chatController.deleteChat);

router.get('/:chatId/participants', authMiddleware, chatIdValidation, validate, chatController.getParticipants);

router.post('/:chatId/participants', authMiddleware, chatIdValidation, validate, addParticipantValidation, validate, chatController.addParticipant);

router.delete('/:chatId/participants/:userId', authMiddleware, chatIdValidation, validate, chatController.removeParticipant);

router.patch('/:chatId/participants/:userId/role', authMiddleware, chatIdValidation, validate, chatController.updateParticipantRole);

module.exports = router;
