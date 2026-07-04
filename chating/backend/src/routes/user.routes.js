const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authMiddleware } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { updateProfileValidation } = require('../validators/auth.validator');

router.get('/search', authMiddleware, userController.searchUsers);

router.get('/contacts', authMiddleware, userController.getContacts);

router.post('/contacts/:contactUserId', authMiddleware, userController.addContact);

router.get('/:userId', authMiddleware, userController.getUserById);

router.get('/username/:username', authMiddleware, userController.getUserByUsername);

router.patch('/profile', authMiddleware, updateProfileValidation, validate, userController.updateProfile);

router.patch('/status', authMiddleware, userController.updateStatus);

router.patch('/fcm-token', authMiddleware, userController.updateFcmToken);

module.exports = router;
