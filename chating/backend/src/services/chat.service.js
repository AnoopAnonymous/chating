const { pool } = require('../config/database');
const logger = require('../utils/logger');

class ChatService {
  async createPrivateChat(userId, participantId) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const existingChat = await client.query(
        `SELECT c.id FROM chats c
         JOIN chat_participants cp1 ON c.id = cp1.chat_id
         JOIN chat_participants cp2 ON c.id = cp2.chat_id
         WHERE c.type = 'private'
         AND cp1.user_id = $1 AND cp2.user_id = $2`,
        [userId, participantId]
      );

      if (existingChat.rows.length > 0) {
        await client.query('COMMIT');
        return existingChat.rows[0].id;
      }

      const chatResult = await client.query(
        `INSERT INTO chats (type, created_by) 
         VALUES ('private', $1) 
         RETURNING id`,
        [userId]
      );

      const chatId = chatResult.rows[0].id;

      await client.query(
        `INSERT INTO chat_participants (chat_id, user_id, role) VALUES ($1, $2, 'owner')`,
        [chatId, userId]
      );

      await client.query(
        `INSERT INTO chat_participants (chat_id, user_id, role) VALUES ($1, $2, 'member')`,
        [chatId, participantId]
      );

      await client.query('COMMIT');

      return chatId;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async createGroupChat(userId, name, participantIds) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const chatResult = await client.query(
        `INSERT INTO chats (type, name, created_by) 
         VALUES ('group', $1, $2) 
         RETURNING *`,
        [name, userId]
      );

      const chatId = chatResult.rows[0].id;

      await client.query(
        `INSERT INTO chat_participants (chat_id, user_id, role) VALUES ($1, $2, 'owner')`,
        [chatId, userId]
      );

      if (participantIds && participantIds.length > 0) {
        const participantValues = participantIds.map((id, idx) => 
          `($1, $${idx + 2}, 'member')`
        ).join(', ');
        
        await client.query(
          `INSERT INTO chat_participants (chat_id, user_id, role) VALUES ${participantValues}`,
          [chatId, ...participantIds]
        );
      }

      await client.query('COMMIT');

      return chatResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getChatById(chatId, userId) {
    const result = await pool.query(
      `SELECT c.*, 
        CASE WHEN c.type = 'private' THEN (
          SELECT u.name FROM chat_participants cp
          JOIN users u ON cp.user_id = u.id
          WHERE cp.chat_id = c.id AND cp.user_id != $2
        ) ELSE c.name END as display_name,
        c.avatar_url as chat_avatar,
        (
          SELECT COUNT(*) FROM messages m
          WHERE m.chat_id = c.id
          AND m.id NOT IN (
            SELECT message_id FROM message_status WHERE user_id = $2 AND status = 'read'
          )
          AND m.sender_id != $2
        ) as unread_count
       FROM chats c
       WHERE c.id = $1
       AND EXISTS (SELECT 1 FROM chat_participants WHERE chat_id = c.id AND user_id = $2)`,
      [chatId, userId]
    );

    return result.rows[0] || null;
  }

  async getUserChats(userId) {
    const result = await pool.query(
      `SELECT c.*,
        CASE WHEN c.type = 'private' THEN (
          SELECT json_build_object(
            'id', u.id,
            'username', u.username,
            'name', u.name,
            'avatar_url', u.avatar_url,
            'status', u.status
          )
          FROM chat_participants cp
          JOIN users u ON cp.user_id = u.id
          WHERE cp.chat_id = c.id AND cp.user_id != $1
        ) ELSE NULL END as participant,
        c.name as display_name,
        c.avatar_url as chat_avatar,
        (
          SELECT COUNT(*) FROM messages m
          WHERE m.chat_id = c.id
          AND m.id NOT IN (
            SELECT message_id FROM message_status WHERE user_id = $1 AND status = 'read'
          )
          AND m.sender_id != $1
        ) as unread_count,
        (
          SELECT m.content FROM messages m
          WHERE m.chat_id = c.id
          ORDER BY m.created_at DESC
          LIMIT 1
        ) as last_message,
        (
          SELECT m.created_at FROM messages m
          WHERE m.chat_id = c.id
          ORDER BY m.created_at DESC
          LIMIT 1
        ) as last_message_at
       FROM chats c
       JOIN chat_participants cp ON c.id = cp.chat_id
       WHERE cp.user_id = $1 AND cp.left_at IS NULL
       ORDER BY last_message_at DESC NULLS LAST`,
      [userId]
    );

    return result.rows;
  }

  async getChatParticipants(chatId) {
    const result = await pool.query(
      `SELECT u.id, u.username, u.name, u.avatar_url, u.status, cp.role, cp.joined_at
       FROM chat_participants cp
       JOIN users u ON cp.user_id = u.id
       WHERE cp.chat_id = $1 AND cp.left_at IS NULL
       ORDER BY cp.role = 'owner' DESC, cp.role = 'admin' DESC, cp.joined_at ASC`,
      [chatId]
    );
    return result.rows;
  }

  async addParticipant(chatId, userId, addedBy) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const existingParticipant = await client.query(
        'SELECT * FROM chat_participants WHERE chat_id = $1 AND user_id = $2',
        [chatId, userId]
      );

      if (existingParticipant.rows.length > 0) {
        if (existingParticipant.rows[0].left_at) {
          await client.query(
            'UPDATE chat_participants SET left_at = NULL, role = $3 WHERE chat_id = $1 AND user_id = $2',
            [chatId, userId, 'member']
          );
        } else {
          throw new Error('User is already a participant in this chat');
        }
      } else {
        await client.query(
          'INSERT INTO chat_participants (chat_id, user_id, role) VALUES ($1, $2, $3)',
          [chatId, userId, 'member']
        );
      }

      await client.query('COMMIT');
      return { success: true };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async removeParticipant(chatId, userId, removedBy) {
    await pool.query(
      'UPDATE chat_participants SET left_at = NOW() WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId]
    );
    return { success: true };
  }

  async updateChatRole(chatId, userId, newRole) {
    await pool.query(
      'UPDATE chat_participants SET role = $1 WHERE chat_id = $2 AND user_id = $3',
      [newRole, chatId, userId]
    );
    return { success: true };
  }

  async isParticipant(chatId, userId) {
    const result = await pool.query(
      'SELECT * FROM chat_participants WHERE chat_id = $1 AND user_id = $2 AND left_at IS NULL',
      [chatId, userId]
    );
    return result.rows.length > 0;
  }

  async updateChat(chatId, updates) {
    const { name, description, avatar_url } = updates;
    
    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(name);
    }
    if (description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(description);
    }
    if (avatar_url !== undefined) {
      fields.push(`avatar_url = $${paramIndex++}`);
      values.push(avatar_url);
    }

    if (fields.length === 0) return;

    fields.push(`updated_at = NOW()`);
    values.push(chatId);

    await pool.query(
      `UPDATE chats SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
      values
    );

    return this.getChatById(chatId, null);
  }
}

module.exports = new ChatService();
