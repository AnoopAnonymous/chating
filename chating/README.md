# Chating - Real-Time Chat Application

A production-ready real-time chat application similar to Telegram, built with modern technologies.

## 🚀 Features

### Phase 1 - Core MVP
- **Authentication**: Phone number + SMS OTP verification
- **Real-time Messaging**: Instant text messaging with WebSockets
- **Message Status**: Sent, delivered, and read indicators (✓, ✓✓)
- **Online Status**: Real-time user presence and last-seen tracking
- **Typing Indicators**: See when someone is typing
- **Chat List**: Sorted by recent activity with unread badges
- **Search**: Find chats and contacts
- **Dark Mode**: Full dark theme support

## 🛠 Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Real-time**: Socket.io
- **Database**: PostgreSQL
- **Authentication**: JWT with refresh tokens
- **SMS OTP**: Twilio (configurable)

### Mobile (Phase 2+)
- **Platform**: Android (Kotlin + Jetpack Compose)
- **Architecture**: MVVM with Clean Architecture
- **Networking**: Retrofit + OkHttp
- **WebSocket**: Socket.io Client
- **State Management**: StateFlow + ViewModel
- **DI**: Hilt

## 📁 Project Structure

```
chating/
├── backend/                    # Node.js Backend
│   ├── src/
│   │   ├── config/            # Database & environment config
│   │   ├── controllers/       # Route handlers
│   │   ├── middleware/        # Auth, rate limiting, validation
│   │   ├── models/           # Data models (optional ORM)
│   │   ├── routes/            # API route definitions
│   │   ├── services/          # Business logic
│   │   ├── socket/            # WebSocket handlers
│   │   ├── utils/             # Helpers (JWT, logger, responses)
│   │   ├── validators/        # Input validation schemas
│   │   └── index.js           # Entry point
│   ├── migrations/            # Database migrations
│   └── package.json
└── android/                   # Android App (coming Phase 2)
```

## 🏃 Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn
- Twilio account (for SMS OTP)

### Backend Setup

1. **Clone and install dependencies**

```bash
cd backend
npm install
```

2. **Configure environment**

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Server
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=chating_db
DB_USER=postgres
DB_PASSWORD=your_password

# JWT (generate secure secrets)
JWT_SECRET=your_super_secret_key_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_key_min_32_chars

# Twilio (for SMS OTP)
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# Optional: Skip Twilio in development
SKIP_TWILIO=true
```

3. **Set up PostgreSQL database**

```bash
# Create database
psql -U postgres -c "CREATE DATABASE chating_db;"

# Run migrations
npm run migrate
```

4. **Start the server**

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

The server will start at `http://localhost:3000`

## 📡 API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/send-otp` | Send OTP to phone number |
| POST | `/api/v1/auth/verify-otp` | Verify OTP and get tokens |
| POST | `/api/v1/auth/refresh-token` | Refresh access token |
| POST | `/api/v1/auth/logout` | Logout user |
| GET | `/api/v1/auth/me` | Get current user profile |

### Users

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/users/search?q=` | Search users |
| GET | `/api/v1/users/:userId` | Get user by ID |
| PATCH | `/api/v1/users/profile` | Update profile |
| PATCH | `/api/v1/users/status` | Update online status |
| GET | `/api/v1/users/contacts` | Get user contacts |

### Chats

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/chats` | Create chat |
| GET | `/api/v1/chats` | Get all user chats |
| GET | `/api/v1/chats/:chatId` | Get chat details |
| PATCH | `/api/v1/chats/:chatId` | Update chat |
| DELETE | `/api/v1/chats/:chatId` | Leave/delete chat |
| GET | `/api/v1/chats/:chatId/participants` | Get participants |
| POST | `/api/v1/chats/:chatId/participants` | Add participant |

### Messages

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/messages` | Send message |
| GET | `/api/v1/chats/:chatId/messages` | Get chat messages |
| PATCH | `/api/v1/messages/:messageId` | Edit message |
| DELETE | `/api/v1/messages/:messageId` | Delete message |
| POST | `/api/v1/chats/:chatId/messages/read` | Mark as read |
| GET | `/api/v1/chats/:chatId/messages/media` | Get media attachments |

## 🔌 WebSocket Events

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `join_chat` | `{ chatId }` | Join a chat room |
| `leave_chat` | `{ chatId }` | Leave a chat room |
| `send_message` | `{ chatId, content, type }` | Send message |
| `typing_start` | `{ chatId }` | Start typing |
| `typing_stop` | `{ chatId }` | Stop typing |
| `mark_read` | `{ chatId }` | Mark messages as read |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `new_message` | `{ message }` | New message received |
| `message_updated` | `{ message }` | Message edited |
| `message_deleted` | `{ messageId, deleteMode }` | Message deleted |
| `messages_read` | `{ chatId, readBy }` | Messages read |
| `user_typing` | `{ chatId, userId }` | User started typing |
| `user_stopped_typing` | `{ chatId, userId }` | User stopped typing |
| `user_online` | `{ userId }` | User came online |
| `user_offline` | `{ userId }` | User went offline |

## 🗄 Database Schema

### Users
```sql
id              UUID PRIMARY KEY
phone           VARCHAR(20) UNIQUE
username        VARCHAR(50) UNIQUE
name            VARCHAR(100)
avatar_url      TEXT
status          VARCHAR(20) DEFAULT 'offline'
last_seen       TIMESTAMP
is_verified     BOOLEAN DEFAULT FALSE
settings        JSONB
created_at      TIMESTAMP
```

### Chats
```sql
id              UUID PRIMARY KEY
type            VARCHAR(20) -- 'private', 'group', 'channel'
name            VARCHAR(100)
description     TEXT
avatar_url      TEXT
created_by      UUID REFERENCES users
created_at      TIMESTAMP
```

### ChatParticipants
```sql
id              UUID PRIMARY KEY
chat_id         UUID REFERENCES chats
user_id         UUID REFERENCES users
role            VARCHAR(20) -- 'owner', 'admin', 'member'
joined_at       TIMESTAMP
left_at         TIMESTAMP
UNIQUE(chat_id, user_id)
```

### Messages
```sql
id              UUID PRIMARY KEY
chat_id         UUID REFERENCES chats
sender_id       UUID REFERENCES users
content         TEXT
type            VARCHAR(20) -- 'text', 'image', 'video', 'voice', 'file'
status          VARCHAR(20) -- 'sending', 'sent', 'delivered', 'read'
reply_to_id     UUID REFERENCES messages
is_edited       BOOLEAN
is_deleted      BOOLEAN
delete_mode     VARCHAR(20) -- 'me', 'everyone'
created_at      TIMESTAMP
```

### MediaAttachments
```sql
id              UUID PRIMARY KEY
message_id      UUID REFERENCES messages
url             TEXT
thumbnail_url   TEXT
file_type       VARCHAR(50)
file_size       BIGINT
duration        INTEGER
width           INTEGER
height          INTEGER
```

### MessageStatus
```sql
id              UUID PRIMARY KEY
message_id      UUID REFERENCES messages
user_id         UUID REFERENCES users
status          VARCHAR(20) -- 'delivered', 'read'
delivered_at    TIMESTAMP
read_at         TIMESTAMP
UNIQUE(message_id, user_id)
```

## 🔒 Security Features

- **JWT Authentication** with access/refresh token rotation
- **Rate Limiting** on all endpoints (100 req/15min default)
- **OTP Rate Limiting** (5 attempts, 60s cooldown)
- **Input Validation** using express-validator
- **Helmet.js** for HTTP security headers
- **CORS** configuration
- **Password-free** authentication (OTP-based)

## 🧪 Testing

```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run with coverage
npm test -- --coverage
```

## 📝 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

Built with ❤️ by the Chating Team
