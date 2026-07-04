package com.chating.data.repository

import com.chating.BuildConfig
import com.chating.data.api.ApiService
import com.chating.data.model.DeleteMessageRequest
import com.chating.data.model.MessageDto
import com.chating.data.model.SendMessageRequestDto
import com.chating.domain.model.Message
import com.chating.domain.model.MessageStatus
import com.chating.domain.model.MessageType
import com.chating.domain.model.ReplyInfo
import com.chating.domain.repository.MessageRepository
import io.socket.client.IO
import io.socket.client.Socket
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.callbackFlow
import org.json.JSONObject
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class MessageRepositoryImpl @Inject constructor(
    private val apiService: ApiService
) : MessageRepository {
    
    private var socket: Socket? = null
    private val _messageUpdates = MutableSharedFlow<Message>(replay = 1)
    
    override suspend fun getMessages(chatId: String, page: Int, limit: Int): Result<List<Message>> {
        return try {
            val response = apiService.getMessages(chatId, page, limit)
            if (response.isSuccessful && response.body()?.success == true) {
                val messages = response.body()?.data?.messages?.map { it.toDomain() } ?: emptyList()
                Result.success(messages)
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to get messages"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun sendMessage(
        chatId: String,
        content: String?,
        type: String,
        replyToId: String?
    ): Result<Message> {
        return try {
            val response = apiService.sendMessage(
                SendMessageRequestDto(chatId, content, type, replyToId)
            )
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data!!.toDomain())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to send message"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun updateMessage(messageId: String, content: String): Result<Message> {
        return try {
            val response = apiService.updateMessage(messageId, mapOf("content" to content))
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data!!.toDomain())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to update message"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun deleteMessage(messageId: String, deleteMode: String): Result<Unit> {
        return try {
            val response = apiService.deleteMessage(messageId, DeleteMessageRequest(deleteMode))
            if (response.isSuccessful) {
                Result.success(Unit)
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to delete message"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun markAsRead(chatId: String): Result<Unit> {
        return try {
            val response = apiService.markAsRead(chatId)
            if (response.isSuccessful) {
                Result.success(Unit)
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to mark as read"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override fun getMessageUpdates(): Flow<Message> = _messageUpdates.asSharedFlow()
    
    override fun connectSocket() {
        try {
            val options = IO.Options().apply {
                forceNew = true
                reconnection = true
            }
            socket = IO.socket(BuildConfig.SOCKET_URL, options)
            socket?.connect()
            
            socket?.on(Socket.EVENT_CONNECT) {
                println("Socket connected")
            }
            
            socket?.on("new_message") { args ->
                if (args.isNotEmpty()) {
                    val data = args[0] as JSONObject
                    val message = parseMessageFromJson(data)
                    _messageUpdates.tryEmit(message)
                }
            }
            
            socket?.on("message_updated") { args ->
                if (args.isNotEmpty()) {
                    val data = args[0] as JSONObject
                    val message = parseMessageFromJson(data)
                    _messageUpdates.tryEmit(message)
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
    
    override fun disconnectSocket() {
        socket?.disconnect()
        socket = null
    }
    
    override fun joinChat(chatId: String) {
        socket?.emit("join_chat", chatId)
    }
    
    override fun leaveChat(chatId: String) {
        socket?.emit("leave_chat", chatId)
    }
    
    override fun sendTypingStart(chatId: String) {
        socket?.emit("typing_start", chatId)
    }
    
    override fun sendTypingStop(chatId: String) {
        socket?.emit("typing_stop", chatId)
    }
    
    private fun parseMessageFromJson(data: JSONObject): Message {
        return Message(
            id = data.getString("id"),
            chatId = data.getString("chat_id"),
            senderId = data.getString("sender_id"),
            content = data.optString("content"),
            type = MessageType.valueOf(data.optString("type", "TEXT").uppercase()),
            status = MessageStatus.valueOf(data.optString("status", "SENT").uppercase()),
            replyTo = null,
            isOwn = data.optBoolean("is_own", false),
            senderName = data.optString("sender_name"),
            senderAvatar = data.optString("sender_avatar"),
            createdAt = data.getString("created_at"),
            isEdited = data.optBoolean("is_edited", false)
        )
    }
    
    private fun MessageDto.toDomain(): Message {
        return Message(
            id = id,
            chatId = chatId,
            senderId = senderId,
            content = content,
            type = MessageType.valueOf(type.uppercase()),
            status = MessageStatus.valueOf(status.uppercase()),
            replyTo = replyTo?.let {
                ReplyInfo(
                    id = it.id,
                    content = it.content,
                    type = MessageType.valueOf(it.type.uppercase()),
                    senderName = it.senderName
                )
            },
            isOwn = isOwn,
            senderName = senderName,
            senderAvatar = senderAvatar,
            createdAt = createdAt,
            isEdited = isEdited
        )
    }
}
