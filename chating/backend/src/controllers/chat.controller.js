const ApiResponse = require('../utils/apiResponse');
const chatService = require('../services/chat.service');

class ChatController {
  async createChat(req, res, next) {
    try {
      const { participantId, name, type = 'private', participantIds } = req.body;
      const userId = req.user.id;

      let chatId;

      if (type === 'private' && participantId) {
        chatId = await chatService.createPrivateChat(userId, participantId);
      } else if (type === 'group' && name) {
        const chat = await chatService.createGroupChat(userId, name, participantIds);
        chatId = chat.id;
      } else {
        return ApiResponse.badRequest(res, 'Invalid chat creation parameters');
      }

      const chat = await chatService.getChatById(chatId, userId);
      return ApiResponse.created(res, { chat }, 'Chat created successfully');
    } catch (error) {
      next(error);
    }
  }

  async getChats(req, res, next) {
    try {
      const userId = req.user.id;
      const chats = await chatService.getUserChats(userId);
      return ApiResponse.success(res, { chats });
    } catch (error) {
      next(error);
    }
  }

  async getChat(req, res, next) {
    try {
      const { chatId } = req.params;
      const userId = req.user.id;

      const chat = await chatService.getChatById(chatId, userId);
      
      if (!chat) {
        return ApiResponse.notFound(res, 'Chat not found');
      }

      const participants = await chatService.getChatParticipants(chatId);

      return ApiResponse.success(res, { chat, participants });
    } catch (error) {
      next(error);
    }
  }

  async updateChat(req, res, next) {
    try {
      const { chatId } = req.params;
      const { name, description, avatar_url } = req.body;
      const userId = req.user.id;

      const isParticipant = await chatService.isParticipant(chatId, userId);
      if (!isParticipant) {
        return ApiResponse.forbidden(res, 'You are not a participant of this chat');
      }

      const chat = await chatService.updateChat(chatId, { name, description, avatar_url });
      return ApiResponse.success(res, { chat }, 'Chat updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async deleteChat(req, res, next) {
    try {
      const { chatId } = req.params;
      const userId = req.user.id;

      const chat = await chatService.getChatById(chatId, userId);
      if (!chat) {
        return ApiResponse.notFound(res, 'Chat not found');
      }

      await chatService.removeParticipant(chatId, userId, userId);
      return ApiResponse.success(res, null, 'Chat left successfully');
    } catch (error) {
      next(error);
    }
  }

  async addParticipant(req, res, next) {
    try {
      const { chatId } = req.params;
      const { userId } = req.body;
      const addedBy = req.user.id;

      await chatService.addParticipant(chatId, userId, addedBy);
      return ApiResponse.success(res, null, 'Participant added successfully');
    } catch (error) {
      if (error.message.includes('already')) {
        return ApiResponse.conflict(res, error.message);
      }
      next(error);
    }
  }

  async removeParticipant(req, res, next) {
    try {
      const { chatId, userId } = req.params;
      const removedBy = req.user.id;

      await chatService.removeParticipant(chatId, userId, removedBy);
      return ApiResponse.success(res, null, 'Participant removed successfully');
    } catch (error) {
      next(error);
    }
  }

  async updateParticipantRole(req, res, next) {
    try {
      const { chatId, userId } = req.params;
      const { role } = req.body;

      if (!['admin', 'member'].includes(role)) {
        return ApiResponse.badRequest(res, 'Invalid role');
      }

      await chatService.updateChatRole(chatId, userId, role);
      return ApiResponse.success(res, null, 'Role updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async getParticipants(req, res, next) {
    try {
      const { chatId } = req.params;

      const participants = await chatService.getChatParticipants(chatId);
      return ApiResponse.success(res, { participants });
    } catch (error) {
      next(error);
    }
  }

  async searchChats(req, res, next) {
    try {
      const { q } = req.query;
      const userId = req.user.id;

      if (!q || q.length < 1) {
        return ApiResponse.badRequest(res, 'Search query is required');
      }

      const chats = await chatService.getUserChats(userId);
      const filteredChats = chats.filter(chat => {
        const name = chat.display_name || chat.name || '';
        const lastMessage = chat.last_message || '';
        return name.toLowerCase().includes(q.toLowerCase()) ||
               lastMessage.toLowerCase().includes(q.toLowerCase());
      });

      return ApiResponse.success(res, { chats: filteredChats });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ChatController();
