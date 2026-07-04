package com.chating.ui.common.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.navArgument
import com.chating.ui.auth.screens.OtpVerificationScreen
import com.chating.ui.auth.screens.PhoneLoginScreen
import com.chating.ui.auth.viewmodel.AuthViewModel
import com.chating.ui.chat.screens.ChatScreen
import com.chating.ui.chatlist.screens.ChatListScreen
import com.chating.ui.chatlist.screens.NewChatScreen
import com.chating.ui.profile.screens.EditProfileScreen
import com.chating.ui.profile.screens.ProfileScreen
import com.chating.ui.splash.SplashScreen

@Composable
fun AppNavigation(
    navController: NavHostController,
    startDestination: String = Screen.Splash.route
) {
    NavHost(
        navController = navController,
        startDestination = startDestination
    ) {
        composable(Screen.Splash.route) {
            SplashScreen(
                onNavigateToLogin = {
                    navController.navigate(Screen.PhoneLogin.route) {
                        popUpTo(Screen.Splash.route) { inclusive = true }
                    }
                },
                onNavigateToChatList = {
                    navController.navigate(Screen.ChatList.route) {
                        popUpTo(Screen.Splash.route) { inclusive = true }
                    }
                }
            )
        }
        
        composable(Screen.PhoneLogin.route) {
            val viewModel: AuthViewModel = hiltViewModel()
            PhoneLoginScreen(
                viewModel = viewModel,
                onNavigateToOtp = { phone ->
                    navController.navigate(Screen.OtpVerification.createRoute(phone))
                }
            )
        }
        
        composable(
            route = Screen.OtpVerification.route,
            arguments = listOf(navArgument("phone") { type = NavType.StringType })
        ) { backStackEntry ->
            val phone = backStackEntry.arguments?.getString("phone") ?: ""
            val viewModel: AuthViewModel = hiltViewModel()
            OtpVerificationScreen(
                phone = phone,
                viewModel = viewModel,
                onNavigateToChatList = {
                    navController.navigate(Screen.ChatList.route) {
                        popUpTo(Screen.PhoneLogin.route) { inclusive = true }
                    }
                }
            )
        }
        
        composable(Screen.ChatList.route) {
            ChatListScreen(
                onNavigateToChat = { chatId, chatName ->
                    navController.navigate(Screen.Chat.createRoute(chatId, chatName))
                },
                onNavigateToNewChat = {
                    navController.navigate(Screen.NewChat.route)
                },
                onNavigateToProfile = {
                    navController.navigate(Screen.Profile.route)
                }
            )
        }
        
        composable(
            route = Screen.Chat.route,
            arguments = listOf(
                navArgument("chatId") { type = NavType.StringType },
                navArgument("chatName") { type = NavType.StringType }
            )
        ) { backStackEntry ->
            val chatId = backStackEntry.arguments?.getString("chatId") ?: ""
            val chatName = backStackEntry.arguments?.getString("chatName") ?: ""
            ChatScreen(
                chatId = chatId,
                chatName = chatName,
                onNavigateBack = { navController.popBackStack() }
            )
        }
        
        composable(Screen.NewChat.route) {
            NewChatScreen(
                onNavigateBack = { navController.popBackStack() },
                onNavigateToChat = { chatId, chatName ->
                    navController.navigate(Screen.Chat.createRoute(chatId, chatName)) {
                        popUpTo(Screen.ChatList.route)
                    }
                }
            )
        }
        
        composable(Screen.Profile.route) {
            ProfileScreen(
                onNavigateBack = { navController.popBackStack() },
                onNavigateToEditProfile = {
                    navController.navigate(Screen.EditProfile.route)
                },
                onLogout = {
                    navController.navigate(Screen.PhoneLogin.route) {
                        popUpTo(0) { inclusive = true }
                    }
                }
            )
        }
        
        composable(Screen.EditProfile.route) {
            EditProfileScreen(
                onNavigateBack = { navController.popBackStack() }
            )
        }
    }
}
