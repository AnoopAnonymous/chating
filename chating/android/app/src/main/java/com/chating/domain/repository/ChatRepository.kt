package com.chating.domain.repository

import com.chating.domain.model.Chat
import com.chating.domain.model.ChatParticipant
import kotlinx.coroutines.flow.Flow

interface ChatRepository {
    suspend fun getChats(): Result<List<Chat>>
    suspend fun getChat(chatId: String): Result<Pair<Chat, List<ChatParticipant>>>
    suspend fun createPrivateChat(participantId: String): Result<Chat>
    suspend fun createGroupChat(name: String, participantIds: List<String>): Result<Chat>
    suspend fun deleteChat(chatId: String): Result<Unit>
    suspend fun getChatParticipants(chatId: String): Result<List<ChatParticipant>>
    suspend fun searchChats(query: String): Result<List<Chat>>
}
