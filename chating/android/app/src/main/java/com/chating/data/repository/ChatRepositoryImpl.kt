package com.chating.data.repository

import com.chating.data.api.ApiService
import com.chating.data.model.ChatDto
import com.chating.data.model.ChatParticipantDto
import com.chating.data.model.CreateChatRequest
import com.chating.domain.model.Chat
import com.chating.domain.model.ChatParticipant
import com.chating.domain.model.ChatType
import com.chating.domain.model.UserStatus
import com.chating.domain.repository.ChatRepository
import javax.inject.Inject

class ChatRepositoryImpl @Inject constructor(
    private val apiService: ApiService
) : ChatRepository {
    
    override suspend fun getChats(): Result<List<Chat>> {
        return try {
            val response = apiService.getChats()
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data?.map { it.toDomain() } ?: emptyList())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to get chats"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun getChat(chatId: String): Result<Pair<Chat, List<ChatParticipant>>> {
        return try {
            val response = apiService.getChat(chatId)
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data!!
                Result.success(
                    Pair(
                        data.chat.toDomain(),
                        data.participants.map { it.toDomain() }
                    )
                )
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to get chat"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun createPrivateChat(participantId: String): Result<Chat> {
        return try {
            val response = apiService.createChat(CreateChatRequest(participantId = participantId))
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data!!.toDomain())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to create chat"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun createGroupChat(name: String, participantIds: List<String>): Result<Chat> {
        return try {
            val response = apiService.createChat(
                CreateChatRequest(name = name, type = "group", participantIds = participantIds)
            )
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data!!.toDomain())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to create group"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun deleteChat(chatId: String): Result<Unit> {
        return try {
            val response = apiService.deleteChat(chatId)
            if (response.isSuccessful) {
                Result.success(Unit)
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to delete chat"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun getChatParticipants(chatId: String): Result<List<ChatParticipant>> {
        return try {
            val response = apiService.getChatParticipants(chatId)
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data?.map { it.toDomain() } ?: emptyList())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to get participants"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun searchChats(query: String): Result<List<Chat>> {
        return getChats().map { chats ->
            chats.filter { chat ->
                chat.displayName?.contains(query, ignoreCase = true) == true ||
                chat.lastMessage?.contains(query, ignoreCase = true) == true
            }
        }
    }
    
    private fun ChatDto.toDomain(): Chat {
        return Chat(
            id = id,
            type = when (type.lowercase()) {
                "group" -> ChatType.GROUP
                "channel" -> ChatType.CHANNEL
                else -> ChatType.PRIVATE
            },
            name = name,
            displayName = displayName ?: name,
            avatarUrl = chatAvatar,
            participant = participant?.toDomain(),
            lastMessage = lastMessage,
            lastMessageAt = lastMessageAt,
            unreadCount = unreadCount
        )
    }
    
    private fun ChatParticipantDto.toDomain(): ChatParticipant {
        return ChatParticipant(
            id = id,
            username = username,
            name = name,
            avatarUrl = avatarUrl,
            status = when (status.lowercase()) {
                "online" -> UserStatus.ONLINE
                else -> UserStatus.OFFLINE
            }
        )
    }
}
