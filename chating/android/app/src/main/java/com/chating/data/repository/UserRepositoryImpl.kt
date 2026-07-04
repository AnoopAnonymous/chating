package com.chating.data.repository

import com.chating.data.api.ApiService
import com.chating.data.model.UpdateProfileRequest
import com.chating.data.model.UpdateStatusRequest
import com.chating.data.model.UserDto
import com.chating.domain.model.User
import com.chating.domain.model.UserStatus
import com.chating.domain.repository.UserRepository
import javax.inject.Inject

class UserRepositoryImpl @Inject constructor(
    private val apiService: ApiService
) : UserRepository {
    
    override suspend fun searchUsers(query: String): Result<List<User>> {
        return try {
            val response = apiService.searchUsers(query)
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data?.users?.map { it.toDomain() } ?: emptyList())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to search users"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun getUser(userId: String): Result<User> {
        return try {
            val response = apiService.getUserById(userId)
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data!!.toDomain())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to get user"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun updateProfile(name: String?, username: String?, avatarUrl: String?): Result<User> {
        return try {
            val response = apiService.updateProfile(UpdateProfileRequest(name, username, avatarUrl))
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data!!.toDomain())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to update profile"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun updateStatus(status: String): Result<Unit> {
        return try {
            val response = apiService.updateStatus(UpdateStatusRequest(status))
            if (response.isSuccessful) {
                Result.success(Unit)
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to update status"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun getContacts(): Result<List<User>> {
        return try {
            val response = apiService.getContacts()
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data?.map { it.toDomain() } ?: emptyList())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to get contacts"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    private fun UserDto.toDomain(): User {
        return User(
            id = id,
            phone = phone,
            username = username,
            name = name,
            avatarUrl = avatar_url,
            status = when (status?.lowercase()) {
                "online" -> UserStatus.ONLINE
                "away" -> UserStatus.AWAY
                "busy" -> UserStatus.BUSY
                else -> UserStatus.OFFLINE
            },
            lastSeen = last_seen,
            isVerified = is_verified ?: false
        )
    }
}
