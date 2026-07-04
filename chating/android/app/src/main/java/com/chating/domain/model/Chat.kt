package com.chating.domain.model

data class Chat(
    val id: String,
    val type: ChatType,
    val name: String?,
    val displayName: String?,
    val avatarUrl: String?,
    val participant: ChatParticipant?,
    val lastMessage: String?,
    val lastMessageAt: String?,
    val unreadCount: Int,
    val isGroup: Boolean = type == ChatType.GROUP
)

enum class ChatType {
    PRIVATE, GROUP, CHANNEL
}

data class ChatParticipant(
    val id: String,
    val username: String,
    val name: String?,
    val avatarUrl: String?,
    val status: UserStatus
)

data class CreateChatRequest(
    val participantId: String? = null,
    val name: String? = null,
    val type: String = "private",
    val participantIds: List<String>? = null
)
