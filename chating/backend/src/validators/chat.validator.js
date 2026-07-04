const { body, param, query } = require('express-validator');

const createChatValidation = [
  body('participantId')
    .optional()
    .isUUID().withMessage('Invalid participant ID'),
  body('type')
    .optional()
    .isIn(['private', 'group']).withMessage('Chat type must be private or group'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage('Chat name must be between 1 and 100 characters'),
  body('participantIds')
    .optional()
    .isArray().withMessage('Participant IDs must be an array')
];

const updateChatValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage('Chat name must be between 1 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
  body('avatar_url')
    .optional()
    .isURL().withMessage('Invalid avatar URL')
];

const chatIdValidation = [
  param('chatId')
    .isUUID().withMessage('Invalid chat ID')
];

const addParticipantValidation = [
  body('userId')
    .isUUID().withMessage('Invalid user ID')
];

module.exports = {
  createChatValidation,
  updateChatValidation,
  chatIdValidation,
  addParticipantValidation
};
