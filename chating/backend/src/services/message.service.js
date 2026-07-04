const { pool } = require('../config/database');
const logger = require('../utils/logger');

class MessageService {
  async sendMessage(chatId, senderId, content, type = 'text', replyToId = null) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const isParticipant = await client.query(
        'SELECT * FROM chat_participants WHERE chat_id = $1 AND user_id = $2 AND left_at IS NULL',
        [chatId, senderId]
      );

      if (isParticipant.rows.length === 0) {
        throw new Error('Not a participant of this chat');
      }

      const result = await client.query(
        `INSERT INTO messages (chat_id, sender_id, content, type, reply_to_id, status)
         VALUES ($1, $2, $3, $4, $5, 'sent')
         RETURNING *`,
        [chatId, senderId, content, type, replyToId]
      );

      const message = result.rows[0];

      await client.query(
        'UPDATE chats SET updated_at = NOW() WHERE id = $1',
        [chatId]
      );

      await client.query('COMMIT');

      return message;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getMessages(chatId, userId, page = 1, limit = 50) {
    const offset = (page - 1) * limit;

    const participantCheck = await pool.query(
      'SELECT * FROM chat_participants WHERE chat_id = $1 AND user_id = $2 AND left_at IS NULL',
      [chatId, userId]
    );

    if (participantCheck.rows.length === 0) {
      throw new Error('Not a participant of this chat');
    }

    const messagesResult = await pool.query(
      `SELECT m.*,
        u.username as sender_username,
        u.name as sender_name,
        u.avatar_url as sender_avatar,
        CASE WHEN m.sender_id = $2 THEN true ELSE false END as is_own,
        (
          SELECT json_build_object(
            'id', rm.id,
            'content', LEFT(rm.content, 100),
            'type', rm.type,
            'sender_name', ru.name
          )
          FROM messages rm
          JOIN users ru ON rm.sender_id = ru.id
          WHERE rm.id = m.reply_to_id
        ) as reply_to
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.chat_id = $1 AND m.is_deleted = FALSE
       ORDER BY m.created_at DESC
       LIMIT $3 OFFSET $4`,
      [chatId, userId, limit, offset]
    );

    const countResult = await pool.query(
      'SELECT COUNT(*) as total FROM messages WHERE chat_id = $1 AND is_deleted = FALSE',
      [chatId]
    );

    return {
      messages: messagesResult.rows.reverse(),
      pagination: {
        page,
        limit,
        total: parseInt(countResult.rows[0].total),
        totalPages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
      }
    };
  }

  async getMessageById(messageId) {
    const result = await pool.query(
      `SELECT m.*,
        u.username as sender_username,
        u.name as sender_name,
        u.avatar_url as sender_avatar
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.id = $1`,
      [messageId]
    );
    return result.rows[0] || null;
  }

  async updateMessage(messageId, content, userId) {
    const result = await pool.query(
      `UPDATE messages 
       SET content = $1, is_edited = TRUE, updated_at = NOW()
       WHERE id = $2 AND sender_id = $3
       RETURNING *`,
      [content, messageId, userId]
    );
    return result.rows[0] || null;
  }

  async deleteMessage(messageId, userId, deleteMode = 'me') {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const message = await client.query(
        'SELECT * FROM messages WHERE id = $1',
        [messageId]
      );

      if (message.rows.length === 0) {
        throw new Error('Message not found');
      }

      const msg = message.rows[0];

      if (msg.sender_id !== userId && deleteMode !== 'me') {
        throw new Error('Cannot delete message for everyone unless you are the sender');
      }

      if (deleteMode === 'everyone') {
        await client.query(
          'DELETE FROM message_status WHERE message_id = $1',
          [messageId]
        );
        
        await client.query(
          'DELETE FROM media_attachments WHERE message_id = $1',
          [messageId]
        );
        
        await client.query(
          'DELETE FROM messages WHERE id = $1',
          [messageId]
        );
      } else {
        await client.query(
          'UPDATE messages SET is_deleted = TRUE, delete_mode = $1, content = NULL WHERE id = $2',
          [deleteMode, messageId]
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

  async markAsDelivered(messageId, userId) {
    await pool.query(
      `INSERT INTO message_status (message_id, user_id, status, delivered_at)
       VALUES ($1, $2, 'delivered', NOW())
       ON CONFLICT (message_id, user_id) DO UPDATE SET delivered_at = NOW()`,
      [messageId, userId]
    );

    await pool.query(
      'UPDATE messages SET status = $1 WHERE id = $2 AND status = $3',
      ['delivered', messageId, 'sent']
    );
  }

  async markAsRead(messageId, userId) {
    await pool.query(
      `INSERT INTO message_status (message_id, user_id, status, delivered_at, read_at)
       VALUES ($1, $2, 'read', NOW(), NOW())
       ON CONFLICT (message_id, user_id) DO UPDATE SET read_at = NOW()`,
      [messageId, userId]
    );

    await pool.query(
      'UPDATE messages SET status = $1 WHERE id = $2',
      ['read', messageId]
    );
  }

  async markChatAsRead(chatId, userId) {
    await pool.query(
      `INSERT INTO message_status (message_id, user_id, status, delivered_at, read_at)
       SELECT m.id, $2, 'read', NOW(), NOW()
       FROM messages m
       WHERE m.chat_id = $1
       AND m.sender_id != $2
       AND m.id NOT IN (
         SELECT message_id FROM message_status WHERE user_id = $2 AND status = 'read'
       )
       ON CONFLICT (message_id, user_id) DO UPDATE SET read_at = NOW()`,
      [chatId, userId]
    );
  }

  async getMediaAttachments(chatId, userId, page = 1, limit = 50) {
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT ma.*, m.type as message_type, m.content as message_content, m.created_at
       FROM media_attachments ma
       JOIN messages m ON ma.message_id = m.id
       WHERE m.chat_id = $1 AND m.is_deleted = FALSE
       ORDER BY m.created_at DESC
       LIMIT $2 OFFSET $3`,
      [chatId, limit, offset]
    );

    return result.rows;
  }

  async addMediaAttachment(messageId, attachment) {
    const result = await pool.query(
      `INSERT INTO media_attachments (message_id, url, thumbnail_url, file_type, file_size, duration, width, height)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [messageId, attachment.url, attachment.thumbnail_url, attachment.file_type, 
       attachment.file_size, attachment.duration, attachment.width, attachment.height]
    );
    return result.rows[0];
  }
}

module.exports = new MessageService();
