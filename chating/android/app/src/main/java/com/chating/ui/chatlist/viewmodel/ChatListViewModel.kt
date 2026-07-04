package com.chating.ui.chatlist.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.chating.domain.model.Chat
import com.chating.domain.repository.ChatRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

data class ChatListUiState(
    val isLoading: Boolean = false,
    val chats: List<Chat> = emptyList(),
    val error: String? = null
)

@HiltViewModel
class ChatListViewModel @Inject constructor(
    private val chatRepository: ChatRepository
) : ViewModel() {
    
    private val _uiState = MutableStateFlow(ChatListUiState())
    val uiState: StateFlow<ChatListUiState> = _uiState.asStateFlow()
    
    init {
        loadChats()
    }
    
    fun loadChats() {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            chatRepository.getChats()
                .onSuccess { chats ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        chats = chats
                    )
                }
                .onFailure { e ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = e.message ?: "Failed to load chats"
                    )
                }
        }
    }
    
    fun searchChats(query: String) {
        viewModelScope.launch {
            if (query.isBlank()) {
                loadChats()
                return@launch
            }
            
            chatRepository.searchChats(query)
                .onSuccess { chats ->
                    _uiState.value = _uiState.value.copy(chats = chats)
                }
        }
    }
    
    fun deleteChat(chatId: String) {
        viewModelScope.launch {
            chatRepository.deleteChat(chatId)
                .onSuccess {
                    _uiState.value = _uiState.value.copy(
                        chats = _uiState.value.chats.filter { it.id != chatId }
                    )
                }
        }
    }
}
