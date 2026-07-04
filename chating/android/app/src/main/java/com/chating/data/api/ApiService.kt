package com.chating.data.api

import com.chating.data.model.*
import retrofit2.Response
import retrofit2.http.*

interface ApiService {
    
    // Auth endpoints
    @POST("api/v1/auth/send-otp")
    suspend fun sendOtp(@Body request: SendOtpRequest): Response<ApiResponse<Unit>>
    
    @POST("api/v1/auth/verify-otp")
    suspend fun verifyOtp(@Body request: VerifyOtpRequest): Response<ApiResponse<AuthResponseData>>
    
    @POST("api/v1/auth/refresh-token")
    suspend fun refreshToken(@Body request: RefreshTokenRequest): Response<ApiResponse<AuthResponseData>>
    
    @POST("api/v1/auth/logout")
    suspend fun logout(): Response<ApiResponse<Unit>>
    
    @GET("api/v1/auth/me")
    suspend fun getMe(): Response<ApiResponse<UserDto>>
    
    // User endpoints
    @GET("api/v1/users/search")
    suspend fun searchUsers(@Query("q") query: String): Response<ApiResponse<SearchUsersResponse>>
    
    @GET("api/v1/users/{userId}")
    suspend fun getUserById(@Path("userId") userId: String): Response<ApiResponse<UserDto>>
    
    @PATCH("api/v1/users/profile")
    suspend fun updateProfile(@Body request: UpdateProfileRequest): Response<ApiResponse<UserDto>>
    
    @PATCH("api/v1/users/status")
    suspend fun updateStatus(@Body request: UpdateStatusRequest): Response<ApiResponse<UserDto>>
    
    @GET("api/v1/users/contacts")
    suspend fun getContacts(): Response<ApiResponse<List<UserDto>>>
    
    // Chat endpoints
    @POST("api/v1/chats")
    suspend fun createChat(@Body request: CreateChatRequest): Response<ApiResponse<ChatDto>>
    
    @GET("api/v1/chats")
    suspend fun getChats(): Response<ApiResponse<List<ChatDto>>>
    
    @GET("api/v1/chats/{chatId}")
    suspend fun getChat(@Path("chatId") chatId: String): Response<ApiResponse<ChatDetailDto>>
    
    @DELETE("api/v1/chats/{chatId}")
    suspend fun deleteChat(@Path("chatId") chatId: String): Response<ApiResponse<Unit>>
    
    @GET("api/v1/chats/{chatId}/participants")
    suspend fun getChatParticipants(@Path("chatId") chatId: String): Response<ApiResponse<List<ChatParticipantDto>>>
    
    // Message endpoints
    @POST("api/v1/messages")
    suspend fun sendMessage(@Body request: SendMessageRequestDto): Response<ApiResponse<MessageDto>>
    
    @GET("api/v1/chats/{chatId}/messages")
    suspend fun getMessages(
        @Path("chatId") chatId: String,
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 50
    ): Response<ApiResponse<MessagePageResponse>>
    
    @PATCH("api/v1/messages/{messageId}")
    suspend fun updateMessage(
        @Path("messageId") messageId: String,
        @Body content: Map<String, String>
    ): Response<ApiResponse<MessageDto>>
    
    @DELETE("api/v1/messages/{messageId}")
    suspend fun deleteMessage(
        @Path("messageId") messageId: String,
        @Body request: DeleteMessageRequest = DeleteMessageRequest()
    ): Response<ApiResponse<Unit>>
    
    @POST("api/v1/chats/{chatId}/messages/read")
    suspend fun markAsRead(@Path("chatId") chatId: String): Response<ApiResponse<Unit>>
}
