const { body, param, query } = require('express-validator');

const sendMessageValidation = [
  body('chatId')
    .isUUID().withMessage('Invalid chat ID'),
  body('content')
    .optional()
    .trim()
    .isLength({ max: 10000 }).withMessage('Message content must be less than 10000 characters'),
  body('type')
    .optional()
    .isIn(['text', 'image', 'video', 'voice', 'file']).withMessage('Invalid message type'),
  body('replyToId')
    .optional()
    .isUUID().withMessage('Invalid reply-to message ID')
];

const updateMessageValidation = [
  body('content')
    .trim()
    .notEmpty().withMessage('Message content cannot be empty')
    .isLength({ max: 10000 }).withMessage('Message content must be less than 10000 characters')
];

const deleteMessageValidation = [
  body('deleteMode')
    .optional()
    .isIn(['me', 'everyone']).withMessage('Delete mode must be me or everyone')
];

const messageIdValidation = [
  param('messageId')
    .isUUID().withMessage('Invalid message ID')
];

const chatIdValidation = [
  param('chatId')
    .isUUID().withMessage('Invalid chat ID')
];

const getMessagesValidation = [
  param('chatId')
    .isUUID().withMessage('Invalid chat ID'),
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
];

module.exports = {
  sendMessageValidation,
  updateMessageValidation,
  deleteMessageValidation,
  messageIdValidation,
  chatIdValidation,
  getMessagesValidation
};
