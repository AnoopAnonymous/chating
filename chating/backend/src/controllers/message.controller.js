const ApiResponse = require('../utils/apiResponse');
const messageService = require('../services/message.service');
const chatService = require('../services/chat.service');

class MessageController {
  async sendMessage(req, res, next) {
    try {
      const { chatId, content, type = 'text', replyToId } = req.body;
      const senderId = req.user.id;

      if (type === 'text' && (!content || content.trim().length === 0)) {
        return ApiResponse.badRequest(res, 'Message content is required for text messages');
      }

      const isParticipant = await chatService.isParticipant(chatId, senderId);
      if (!isParticipant) {
        return ApiResponse.forbidden(res, 'You are not a participant of this chat');
      }

      const message = await messageService.sendMessage(chatId, senderId, content, type, replyToId);

      const populatedMessage = await messageService.getMessageById(message.id);

      const io = req.app.get('io');
      if (io) {
        io.to(`chat:${chatId}`).emit('new_message', populatedMessage);
      }

      return ApiResponse.created(res, { message: populatedMessage }, 'Message sent successfully');
    } catch (error) {
      next(error);
    }
  }

  async getMessages(req, res, next) {
    try {
      const { chatId } = req.params;
      const { page = 1, limit = 50 } = req.query;
      const userId = req.user.id;

      const isParticipant = await chatService.isParticipant(chatId, userId);
      if (!isParticipant) {
        return ApiResponse.forbidden(res, 'You are not a participant of this chat');
      }

      const result = await messageService.getMessages(chatId, userId, parseInt(page), parseInt(limit));

      return ApiResponse.paginated(res, result.messages, {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.pagination.total
      });
    } catch (error) {
      next(error);
    }
  }

  async getMessage(req, res, next) {
    try {
      const { messageId } = req.params;

      const message = await messageService.getMessageById(messageId);
      
      if (!message) {
        return ApiResponse.notFound(res, 'Message not found');
      }

      return ApiResponse.success(res, { message });
    } catch (error) {
      next(error);
    }
  }

  async updateMessage(req, res, next) {
    try {
      const { messageId } = req.params;
      const { content } = req.body;
      const userId = req.user.id;

      const message = await messageService.updateMessage(messageId, content, userId);
      
      if (!message) {
        return ApiResponse.notFound(res, 'Message not found or you are not the sender');
      }

      const io = req.app.get('io');
      if (io) {
        io.to(`chat:${message.chat_id}`).emit('message_updated', message);
      }

      return ApiResponse.success(res, { message }, 'Message updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async deleteMessage(req, res, next) {
    try {
      const { messageId } = req.params;
      const { deleteMode = 'me' } = req.body;
      const userId = req.user.id;

      const existingMessage = await messageService.getMessageById(messageId);
      if (!existingMessage) {
        return ApiResponse.notFound(res, 'Message not found');
      }

      await messageService.deleteMessage(messageId, userId, deleteMode);

      const io = req.app.get('io');
      if (io) {
        io.to(`chat:${existingMessage.chat_id}`).emit('message_deleted', {
          messageId,
          deleteMode,
          deletedBy: userId
        });
      }

      return ApiResponse.success(res, null, 'Message deleted successfully');
    } catch (error) {
      if (error.message.includes('Cannot delete')) {
        return ApiResponse.forbidden(res, error.message);
      }
      next(error);
    }
  }

  async markAsRead(req, res, next) {
    try {
      const { chatId } = req.params;
      const userId = req.user.id;

      const isParticipant = await chatService.isParticipant(chatId, userId);
      if (!isParticipant) {
        return ApiResponse.forbidden(res, 'You are not a participant of this chat');
      }

      await messageService.markChatAsRead(chatId, userId);

      const io = req.app.get('io');
      if (io) {
        io.to(`chat:${chatId}`).emit('messages_read', {
          chatId,
          readBy: userId
        });
      }

      return ApiResponse.success(res, null, 'Messages marked as read');
    } catch (error) {
      next(error);
    }
  }

  async getMedia(req, res, next) {
    try {
      const { chatId } = req.params;
      const { page = 1, limit = 50 } = req.query;
      const userId = req.user.id;

      const isParticipant = await chatService.isParticipant(chatId, userId);
      if (!isParticipant) {
        return ApiResponse.forbidden(res, 'You are not a participant of this chat');
      }

      const media = await messageService.getMediaAttachments(chatId, userId, parseInt(page), parseInt(limit));

      return ApiResponse.success(res, { media });
    } catch (error) {
      next(error);
    }
  }

  async forwardMessage(req, res, next) {
    try {
      const { messageId, chatIds } = req.body;
      const userId = req.user.id;

      if (!chatIds || !Array.isArray(chatIds) || chatIds.length === 0) {
        return ApiResponse.badRequest(res, 'Chat IDs are required');
      }

      const originalMessage = await messageService.getMessageById(messageId);
      if (!originalMessage) {
        return ApiResponse.notFound(res, 'Message not found');
      }

      const forwardedMessages = [];

      for (const chatId of chatIds) {
        const isParticipant = await chatService.isParticipant(chatId, userId);
        if (isParticipant) {
          const message = await messageService.sendMessage(
            chatId,
            userId,
            originalMessage.content,
            originalMessage.type,
            null
          );
          forwardedMessages.push({ chatId, message });
        }
      }

      return ApiResponse.success(res, { messages: forwardedMessages }, 'Message forwarded successfully');
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new MessageController();
