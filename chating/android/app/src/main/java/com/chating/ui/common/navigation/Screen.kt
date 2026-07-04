package com.chating.ui.common.navigation

sealed class Screen(val route: String) {
    object Splash : Screen("splash")
    object PhoneLogin : Screen("phone_login")
    object OtpVerification : Screen("otp_verification/{phone}") {
        fun createRoute(phone: String) = "otp_verification/$phone"
    }
    object ChatList : Screen("chat_list")
    object Chat : Screen("chat/{chatId}/{chatName}") {
        fun createRoute(chatId: String, chatName: String) = "chat/$chatId/$chatName"
    }
    object Profile : Screen("profile")
    object EditProfile : Screen("edit_profile")
    object NewChat : Screen("new_chat")
    object CreateGroup : Screen("create_group")
    object Search : Screen("search")
    object Settings : Screen("settings")
}
