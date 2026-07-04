package com.chating.domain.repository

import com.chating.domain.model.User
import kotlinx.coroutines.flow.Flow

interface UserRepository {
    suspend fun searchUsers(query: String): Result<List<User>>
    suspend fun getUser(userId: String): Result<User>
    suspend fun updateProfile(name: String?, username: String?, avatarUrl: String?): Result<User>
    suspend fun updateStatus(status: String): Result<Unit>
    suspend fun getContacts(): Result<List<User>>
}
