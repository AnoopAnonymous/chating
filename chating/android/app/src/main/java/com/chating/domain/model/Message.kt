package com.chating.domain.model

data class Message(
    val id: String,
    val chatId: String,
    val senderId: String,
    val content: String?,
    val type: MessageType,
    val status: MessageStatus,
    val replyTo: ReplyInfo?,
    val isOwn: Boolean,
    val senderName: String?,
    val senderAvatar: String?,
    val createdAt: String,
    val isEdited: Boolean = false
)

enum class MessageType {
    TEXT, IMAGE, VIDEO, VOICE, FILE, SYSTEM
}

enum class MessageStatus {
    SENDING, SENT, DELIVERED, READ, FAILED
}

data class ReplyInfo(
    val id: String,
    val content: String?,
    val type: MessageType,
    val senderName: String?
)

data class SendMessageRequest(
    val chatId: String,
    val content: String?,
    val type: String = "text",
    val replyToId: String? = null
)

data class MediaAttachment(
    val id: String,
    val messageId: String,
    val url: String,
    val thumbnailUrl: String?,
    val fileType: String?,
    val fileSize: Long?,
    val duration: Int?,
    val width: Int?,
    val height: Int?
)
