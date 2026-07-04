package com.chating.ui.chat.viewmodel

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.chating.domain.model.Message
import com.chating.domain.repository.MessageRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

data class ChatUiState(
    val isLoading: Boolean = false,
    val isSending: Boolean = false,
    val messages: List<Message> = emptyList(),
    val error: String? = null,
    val typingUsers: List<String> = emptyList(),
    val otherUserTyping: Boolean = false
)

@HiltViewModel
class ChatViewModel @Inject constructor(
    private val messageRepository: MessageRepository,
    savedStateHandle: SavedStateHandle
) : ViewModel() {
    
    private val chatId: String = savedStateHandle.get<String>("chatId") ?: ""
    
    private val _uiState = MutableStateFlow(ChatUiState())
    val uiState: StateFlow<ChatUiState> = _uiState.asStateFlow()
    
    init {
        loadMessages()
        connectToSocket()
        observeMessageUpdates()
    }
    
    fun loadMessages() {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            messageRepository.getMessages(chatId)
                .onSuccess { messages ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        messages = messages
                    )
                }
                .onFailure { e ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = e.message ?: "Failed to load messages"
                    )
                }
        }
    }
    
    fun sendMessage(content: String, replyToId: String? = null) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isSending = true)
            
            messageRepository.sendMessage(chatId, content, "text", replyToId)
                .onSuccess { message ->
                    _uiState.value = _uiState.value.copy(
                        isSending = false,
                        messages = _uiState.value.messages + message
                    )
                }
                .onFailure { e ->
                    _uiState.value = _uiState.value.copy(
                        isSending = false,
                        error = e.message ?: "Failed to send message"
                    )
                }
        }
    }
    
    fun deleteMessage(messageId: String, deleteForEveryone: Boolean = false) {
        viewModelScope.launch {
            val mode = if (deleteForEveryone) "everyone" else "me"
            messageRepository.deleteMessage(messageId, mode)
                .onSuccess {
                    _uiState.value = _uiState.value.copy(
                        messages = _uiState.value.messages.map {
                            if (it.id == messageId) it.copy(content = null) else it
                        }
                    )
                }
        }
    }
    
    fun markAsRead() {
        viewModelScope.launch {
            messageRepository.markAsRead(chatId)
        }
    }
    
    fun startTyping() {
        messageRepository.sendTypingStart(chatId)
    }
    
    fun stopTyping() {
        messageRepository.sendTypingStop(chatId)
    }
    
    private fun connectToSocket() {
        messageRepository.connectSocket()
        messageRepository.joinChat(chatId)
    }
    
    private fun observeMessageUpdates() {
        viewModelScope.launch {
            messageRepository.getMessageUpdates().collect { message ->
                if (message.chatId == chatId) {
                    val existingIndex = _uiState.value.messages.indexOfFirst { it.id == message.id }
                    if (existingIndex >= 0) {
                        val updatedMessages = _uiState.value.messages.toMutableList()
                        updatedMessages[existingIndex] = message
                        _uiState.value = _uiState.value.copy(messages = updatedMessages)
                    } else {
                        _uiState.value = _uiState.value.copy(
                            messages = _uiState.value.messages + message
                        )
                    }
                }
            }
        }
    }
    
    override fun onCleared() {
        super.onCleared()
        messageRepository.leaveChat(chatId)
        messageRepository.disconnectSocket()
    }
}
