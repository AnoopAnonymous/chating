package com.chating.domain.repository

import com.chating.domain.model.Message
import kotlinx.coroutines.flow.Flow

interface MessageRepository {
    suspend fun getMessages(chatId: String, page: Int = 1, limit: Int = 50): Result<List<Message>>
    suspend fun sendMessage(chatId: String, content: String?, type: String = "text", replyToId: String? = null): Result<Message>
    suspend fun updateMessage(messageId: String, content: String): Result<Message>
    suspend fun deleteMessage(messageId: String, deleteMode: String = "me"): Result<Unit>
    suspend fun markAsRead(chatId: String): Result<Unit>
    
    // Real-time message flow
    fun getMessageUpdates(): Flow<Message>
    fun connectSocket()
    fun disconnectSocket()
    fun joinChat(chatId: String)
    fun leaveChat(chatId: String)
    fun sendTypingStart(chatId: String)
    fun sendTypingStop(chatId: String)
}
