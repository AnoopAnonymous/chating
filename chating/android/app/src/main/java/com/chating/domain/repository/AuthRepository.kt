package com.chating.domain.repository

import com.chating.domain.model.AuthResult
import com.chating.domain.model.User
import kotlinx.coroutines.flow.Flow

interface AuthRepository {
    suspend fun sendOtp(phone: String): Result<Unit>
    suspend fun verifyOtp(phone: String, code: String): Result<AuthResult>
    suspend fun refreshToken(): Result<Unit>
    suspend fun logout(): Result<Unit>
    suspend fun getMe(): Result<User>
    fun isLoggedIn(): Flow<Boolean>
    fun getCurrentUserId(): Flow<String?>
}
