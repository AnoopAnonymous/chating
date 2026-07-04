package com.chating.domain.model

data class User(
    val id: String,
    val phone: String,
    val username: String,
    val name: String?,
    val avatarUrl: String?,
    val status: UserStatus,
    val lastSeen: String?,
    val isVerified: Boolean
)

enum class UserStatus {
    ONLINE, OFFLINE, AWAY, BUSY
}

data class AuthResult(
    val user: User,
    val accessToken: String,
    val refreshToken: String
)
