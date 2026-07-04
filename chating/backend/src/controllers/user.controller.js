const ApiResponse = require('../utils/apiResponse');
const userService = require('../services/user.service');
const { pool } = require('../config/database');

class UserController {
  async getUserById(req, res, next) {
    try {
      const { userId } = req.params;
      const user = await userService.getUserById(userId);
      
      if (!user) {
        return ApiResponse.notFound(res, 'User not found');
      }

      return ApiResponse.success(res, { user });
    } catch (error) {
      next(error);
    }
  }

  async getUserByUsername(req, res, next) {
    try {
      const { username } = req.params;
      const user = await userService.getUserByUsername(username);
      
      if (!user) {
        return ApiResponse.notFound(res, 'User not found');
      }

      return ApiResponse.success(res, { user });
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req, res, next) {
    try {
      const { name, username, avatar_url } = req.body;
      
      if (username) {
        const existingUsername = await userService.getUserByUsername(username);
        if (existingUsername && existingUsername.id !== req.user.id) {
          return ApiResponse.conflict(res, 'Username already taken');
        }
      }

      const user = await userService.updateUser(req.user.id, {
        name,
        username,
        avatar_url
      });

      return ApiResponse.success(res, { user }, 'Profile updated successfully');
    } catch (error) {
      if (error.code === '23505') {
        return ApiResponse.conflict(res, 'Username already taken');
      }
      next(error);
    }
  }

  async searchUsers(req, res, next) {
    try {
      const { q } = req.query;
      
      if (!q || q.length < 2) {
        return ApiResponse.badRequest(res, 'Search query must be at least 2 characters');
      }

      const users = await userService.searchUsers(q, req.user.id);
      return ApiResponse.success(res, { users });
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const { status } = req.body;
      
      if (!['online', 'offline', 'away', 'busy'].includes(status)) {
        return ApiResponse.badRequest(res, 'Invalid status');
      }

      const user = await userService.updateUserStatus(req.user.id, status);
      return ApiResponse.success(res, { user }, 'Status updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async updateFcmToken(req, res, next) {
    try {
      const { fcm_token } = req.body;
      
      if (!fcm_token) {
        return ApiResponse.badRequest(res, 'FCM token is required');
      }

      await userService.updateFcmToken(req.user.id, fcm_token);
      return ApiResponse.success(res, null, 'FCM token updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async getContacts(req, res, next) {
    try {
      const contacts = await pool.query(
        `SELECT u.id, u.username, u.name, u.avatar_url, u.status, u.last_seen
         FROM user_contacts uc
         JOIN users u ON uc.contact_user_id = u.id
         WHERE uc.user_id = $1
         ORDER BY u.name`,
        [req.user.id]
      );

      return ApiResponse.success(res, { contacts: contacts.rows });
    } catch (error) {
      next(error);
    }
  }

  async addContact(req, res, next) {
    try {
      const { contactUserId } = req.params;
      
      if (contactUserId === req.user.id) {
        return ApiResponse.badRequest(res, 'Cannot add yourself as a contact');
      }

      const contact = await userService.getUserById(contactUserId);
      if (!contact) {
        return ApiResponse.notFound(res, 'User not found');
      }

      await pool.query(
        `INSERT INTO user_contacts (user_id, contact_user_id)
         VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [req.user.id, contactUserId]
      );

      return ApiResponse.success(res, null, 'Contact added successfully');
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
