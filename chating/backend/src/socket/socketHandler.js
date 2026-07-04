const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const messageService = require('../services/message.service');
const chatService = require('../services/chat.service');
const userService = require('../services/user.service');
const logger = require('../utils/logger');

class SocketHandler {
  constructor(io) {
    this.io = io;
    this.userSockets = new Map();
    this.socketUsers = new Map();
  }

  initialize() {
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token;
        
        if (!token) {
          return next(new Error('Authentication required'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const result = await pool.query('SELECT id, phone, username, status FROM users WHERE id = $1', [decoded.userId]);
        
        if (result.rows.length === 0) {
          return next(new Error('User not found'));
        }

        socket.user = result.rows[0];
        next();
      } catch (error) {
        logger.error('Socket authentication error:', error);
        next(new Error('Authentication failed'));
      }
    });

    this.io.on('connection', (socket) => this.handleConnection(socket));
  }

  async handleConnection(socket) {
    const userId = socket.user.id;
    logger.info(`User connected: ${userId}`);

    this.userSockets.set(userId, socket.id);
    this.socketUsers.set(socket.id, userId);

    await userService.updateUserStatus(userId, 'online');

    this.io.emit('user_online', { userId });

    socket.on('join_chat', (chatId) => this.handleJoinChat(socket, chatId));
    socket.on('leave_chat', (chatId) => this.handleLeaveChat(socket, chatId));
    socket.on('send_message', (data) => this.handleSendMessage(socket, data));
    socket.on('typing_start', (chatId) => this.handleTypingStart(socket, chatId));
    socket.on('typing_stop', (chatId) => this.handleTypingStop(socket, chatId));
    socket.on('mark_read', (chatId) => this.handleMarkRead(socket, chatId));
    socket.on('disconnect', () => this.handleDisconnect(socket));
  }

  async handleJoinChat(socket, chatId) {
    try {
      const isParticipant = await chatService.isParticipant(chatId, socket.user.id);
      
      if (!isParticipant) {
        socket.emit('error', { message: 'Not a participant of this chat' });
        return;
      }

      socket.join(`chat:${chatId}`);
      logger.info(`User ${socket.user.id} joined chat ${chatId}`);
    } catch (error) {
      logger.error('Error joining chat:', error);
      socket.emit('error', { message: 'Failed to join chat' });
    }
  }

  async handleLeaveChat(socket, chatId) {
    socket.leave(`chat:${chatId}`);
    logger.info(`User ${socket.user.id} left chat ${chatId}`);
  }

  async handleSendMessage(socket, data) {
    try {
      const { chatId, content, type = 'text', replyToId } = data;

      const isParticipant = await chatService.isParticipant(chatId, socket.user.id);
      if (!isParticipant) {
        socket.emit('error', { message: 'Not a participant of this chat' });
        return;
      }

      const message = await messageService.sendMessage(chatId, socket.user.id, content, type, replyToId);
      const populatedMessage = await messageService.getMessageById(message.id);

      this.io.to(`chat:${chatId}`).emit('new_message', populatedMessage);

      await this.updateChatParticipants(chatId, populatedMessage);
    } catch (error) {
      logger.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  }

  async handleTypingStart(socket, chatId) {
    try {
      const isParticipant = await chatService.isParticipant(chatId, socket.user.id);
      if (!isParticipant) return;

      socket.to(`chat:${chatId}`).emit('user_typing', {
        chatId,
        userId: socket.user.id,
        username: socket.user.username
      });
    } catch (error) {
      logger.error('Error handling typing start:', error);
    }
  }

  async handleTypingStop(socket, chatId) {
    try {
      const isParticipant = await chatService.isParticipant(chatId, socket.user.id);
      if (!isParticipant) return;

      socket.to(`chat:${chatId}`).emit('user_stopped_typing', {
        chatId,
        userId: socket.user.id
      });
    } catch (error) {
      logger.error('Error handling typing stop:', error);
    }
  }

  async handleMarkRead(socket, chatId) {
    try {
      const isParticipant = await chatService.isParticipant(chatId, socket.user.id);
      if (!isParticipant) return;

      await messageService.markChatAsRead(chatId, socket.user.id);

      socket.to(`chat:${chatId}`).emit('messages_read', {
        chatId,
        readBy: socket.user.id,
        readAt: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error marking as read:', error);
    }
  }

  async handleDisconnect(socket) {
    const userId = this.socketUsers.get(socket.id);
    
    if (userId) {
      this.userSockets.delete(userId);
      this.socketUsers.delete(socket.id);

      const otherSockets = Array.from(this.socketUsers.entries())
        .filter(([_, id]) => id === userId);
      
      if (otherSockets.length === 0) {
        await userService.updateUserStatus(userId, 'offline');
        this.io.emit('user_offline', { userId });
        logger.info(`User disconnected: ${userId}`);
      }
    }
  }

  async updateChatParticipants(chatId, message) {
    try {
      const participants = await chatService.getChatParticipants(chatId);
      
      for (const participant of participants) {
        const socketId = this.userSockets.get(participant.id);
        if (socketId) {
          this.io.to(socketId).emit('message_received', {
            chatId,
            message,
            unreadCount: participant.id !== message.sender_id ? 1 : 0
          });
        }
      }
    } catch (error) {
      logger.error('Error updating chat participants:', error);
    }
  }

  sendToUser(userId, event, data) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.io.to(socketId).emit(event, data);
    }
  }

  isUserOnline(userId) {
    return this.userSockets.has(userId);
  }
}

module.exports = SocketHandler;
