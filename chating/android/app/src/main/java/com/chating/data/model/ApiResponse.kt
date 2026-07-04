package com.chating.data.model

import com.google.gson.annotations.SerializedName

data class ApiResponse<T>(
    val success: Boolean,
    val message: String,
    val data: T?,
    val pagination: Pagination? = null
)

data class Pagination(
    val page: Int,
    val limit: Int,
    val total: Int,
    val totalPages: Int
)

data class SendOtpRequest(
    val phone: String
)

data class VerifyOtpRequest(
    val phone: String,
    val code: String
)

data class RefreshTokenRequest(
    val refreshToken: String
)

data class AuthResponseData(
    val user: UserDto,
    val accessToken: String,
    val refreshToken: String
)

data class UserDto(
    val id: String,
    val phone: String,
    val username: String,
    val name: String?,
    val avatar_url: String?,
    val status: String?,
    val last_seen: String?,
    val is_verified: Boolean?
)

data class UpdateProfileRequest(
    val name: String? = null,
    val username: String? = null,
    val avatar_url: String? = null
)

data class UpdateStatusRequest(
    val status: String
)

data class CreateChatRequest(
    val participantId: String? = null,
    val name: String? = null,
    val type: String = "private",
    val participantIds: List<String>? = null
)

data class ChatDto(
    val id: String,
    val type: String,
    val name: String?,
    @SerializedName("display_name") val displayName: String?,
    @SerializedName("chat_avatar") val chatAvatar: String?,
    val participant: ChatParticipantDto?,
    @SerializedName("last_message") val lastMessage: String?,
    @SerializedName("last_message_at") val lastMessageAt: String?,
    @SerializedName("unread_count") val unreadCount: Int
)

data class ChatParticipantDto(
    val id: String,
    val username: String,
    val name: String?,
    @SerializedName("avatar_url") val avatarUrl: String?,
    val status: String
)

data class ChatDetailDto(
    val chat: ChatDto,
    val participants: List<ChatParticipantDto>
)

data class SendMessageRequestDto(
    val chatId: String,
    val content: String?,
    val type: String = "text",
    @SerializedName("replyToId") val replyToId: String? = null
)

data class MessageDto(
    val id: String,
    @SerializedName("chat_id") val chatId: String,
    @SerializedName("sender_id") val senderId: String,
    val content: String?,
    val type: String,
    val status: String,
    @SerializedName("reply_to") val replyTo: ReplyInfoDto?,
    @SerializedName("is_own") val isOwn: Boolean,
    @SerializedName("sender_name") val senderName: String?,
    @SerializedName("sender_avatar") val senderAvatar: String?,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("is_edited") val isEdited: Boolean = false
)

data class ReplyInfoDto(
    val id: String,
    val content: String?,
    val type: String,
    @SerializedName("sender_name") val senderName: String?
)

data class DeleteMessageRequest(
    @SerializedName("deleteMode") val deleteMode: String = "me"
)

data class MessagePageResponse(
    val messages: List<MessageDto>,
    val pagination: Pagination
)

data class SearchUsersResponse(
    val users: List<UserDto>
)
