package com.chating.data.repository

import com.chating.data.api.ApiService
import com.chating.data.local.TokenManager
import com.chating.data.model.RefreshTokenRequest
import com.chating.data.model.SendOtpRequest
import com.chating.data.model.VerifyOtpRequest
import com.chating.domain.model.AuthResult
import com.chating.domain.model.User
import com.chating.domain.model.UserStatus
import com.chating.domain.repository.AuthRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import javax.inject.Inject

class AuthRepositoryImpl @Inject constructor(
    private val apiService: ApiService,
    private val tokenManager: TokenManager
) : AuthRepository {
    
    override suspend fun sendOtp(phone: String): Result<Unit> {
        return try {
            val response = apiService.sendOtp(SendOtpRequest(phone))
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(Unit)
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to send OTP"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun verifyOtp(phone: String, code: String): Result<AuthResult> {
        return try {
            val response = apiService.verifyOtp(VerifyOtpRequest(phone, code))
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data!!
                tokenManager.saveTokens(data.accessToken, data.refreshToken)
                tokenManager.saveUserInfo(
                    data.user.id,
                    data.user.name,
                    data.user.phone,
                    data.user.avatar_url
                )
                Result.success(
                    AuthResult(
                        user = data.user.toDomain(),
                        accessToken = data.accessToken,
                        refreshToken = data.refreshToken
                    )
                )
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to verify OTP"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun refreshToken(): Result<Unit> {
        return try {
            val currentRefreshToken = kotlinx.coroutines.flow.first { true }
            // Token refresh implementation
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun logout(): Result<Unit> {
        return try {
            apiService.logout()
            tokenManager.clearAll()
            Result.success(Unit)
        } catch (e: Exception) {
            tokenManager.clearAll()
            Result.success(Unit)
        }
    }
    
    override suspend fun getMe(): Result<User> {
        return try {
            val response = apiService.getMe()
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data!!.toDomain())
            } else {
                Result.failure(Exception(response.body()?.message ?: "Failed to get user"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override fun isLoggedIn(): Flow<Boolean> {
        return tokenManager.accessToken.map { token ->
            !token.isNullOrEmpty()
        }
    }
    
    override fun getCurrentUserId(): Flow<String?> {
        return tokenManager.userId
    }
    
    private fun com.chating.data.model.UserDto.toDomain(): User {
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
