const { pool } = require('../config/database');
const { generateUsername } = require('../utils/otpGenerator');
const logger = require('../utils/logger');

class UserService {
  async createUser(phone) {
    const client = await pool.connect();
    
    try {
      const existingUser = await client.query(
        'SELECT id FROM users WHERE phone = $1',
        [phone]
      );

      if (existingUser.rows.length > 0) {
        return existingUser.rows[0];
      }

      const username = generateUsername(phone);

      const result = await client.query(
        `INSERT INTO users (phone, username, name, status) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, phone, username, name, avatar_url, status, is_verified, created_at`,
        [phone, username, null, 'offline']
      );

      return result.rows[0];
    } catch (error) {
      if (error.code === '23505') {
        const existingUser = await client.query(
          'SELECT * FROM users WHERE phone = $1',
          [phone]
        );
        return existingUser.rows[0];
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async getUserById(userId) {
    const result = await pool.query(
      `SELECT id, phone, username, name, avatar_url, status, last_seen, is_verified, settings, created_at
       FROM users WHERE id = $1`,
      [userId]
    );
    return result.rows[0] || null;
  }

  async getUserByPhone(phone) {
    const result = await pool.query(
      'SELECT * FROM users WHERE phone = $1',
      [phone]
    );
    return result.rows[0] || null;
  }

  async getUserByUsername(username) {
    const result = await pool.query(
      'SELECT id, phone, username, name, avatar_url, status, last_seen FROM users WHERE username = $1',
      [username]
    );
    return result.rows[0] || null;
  }

  async updateUser(userId, updates) {
    const { name, username, avatar_url, settings } = updates;
    
    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(name);
    }
    if (username !== undefined) {
      fields.push(`username = $${paramIndex++}`);
      values.push(username);
    }
    if (avatar_url !== undefined) {
      fields.push(`avatar_url = $${paramIndex++}`);
      values.push(avatar_url);
    }
    if (settings !== undefined) {
      fields.push(`settings = $${paramIndex++}`);
      values.push(JSON.stringify(settings));
    }

    if (fields.length === 0) {
      return this.getUserById(userId);
    }

    fields.push(`updated_at = NOW()`);
    values.push(userId);

    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex}
       RETURNING id, phone, username, name, avatar_url, status, last_seen, is_verified, settings, created_at`,
      values
    );

    return result.rows[0];
  }

  async updateUserStatus(userId, status) {
    const result = await pool.query(
      `UPDATE users SET status = $1, last_seen = NOW() WHERE id = $2
       RETURNING id, phone, username, name, avatar_url, status, last_seen`,
      [status, userId]
    );
    return result.rows[0];
  }

  async updateFcmToken(userId, fcmToken) {
    await pool.query(
      'UPDATE users SET fcm_token = $1, updated_at = NOW() WHERE id = $2',
      [fcmToken, userId]
    );
  }

  async searchUsers(query, excludeUserId) {
    const result = await pool.query(
      `SELECT id, phone, username, name, avatar_url, status, last_seen
       FROM users 
       WHERE (username ILIKE $1 OR name ILIKE $1 OR phone LIKE $2)
       AND id != $3
       LIMIT 20`,
      [`%${query}%`, `%${query}%`, excludeUserId]
    );
    return result.rows;
  }

  async getUsersByIds(userIds) {
    if (!userIds || userIds.length === 0) return [];
    
    const result = await pool.query(
      `SELECT id, phone, username, name, avatar_url, status, last_seen
       FROM users WHERE id = ANY($1)`,
      [userIds]
    );
    return result.rows;
  }
}

module.exports = new UserService();
