const { pool } = require('../src/config/database');
const fs = require('fs');
const path = require('path');

const migrations = [
  {
    name: '001_create_users_table',
    up: `
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        phone VARCHAR(20) UNIQUE NOT NULL,
        username VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(100),
        avatar_url TEXT,
        status VARCHAR(20) DEFAULT 'offline',
        last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        is_verified BOOLEAN DEFAULT FALSE,
        fcm_token TEXT,
        settings JSONB DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE INDEX idx_users_phone ON users(phone);
      CREATE INDEX idx_users_username ON users(username);
      CREATE INDEX idx_users_status ON users(status);
    `,
    down: `DROP TABLE IF EXISTS users CASCADE;`
  },
  {
    name: '002_create_chats_table',
    up: `
      CREATE TABLE IF NOT EXISTS chats (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        type VARCHAR(20) NOT NULL CHECK (type IN ('private', 'group', 'channel')),
        name VARCHAR(100),
        description TEXT,
        avatar_url TEXT,
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE INDEX idx_chats_type ON chats(type);
      CREATE INDEX idx_chats_created_at ON chats(created_at);
    `,
    down: `DROP TABLE IF EXISTS chats CASCADE;`
  },
  {
    name: '003_create_chat_participants_table',
    up: `
      CREATE TABLE IF NOT EXISTS chat_participants (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(20) DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
        joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        left_at TIMESTAMP WITH TIME ZONE,
        is_muted BOOLEAN DEFAULT FALSE,
        UNIQUE(chat_id, user_id)
      );

      CREATE INDEX idx_chat_participants_chat_id ON chat_participants(chat_id);
      CREATE INDEX idx_chat_participants_user_id ON chat_participants(user_id);
    `,
    down: `DROP TABLE IF EXISTS chat_participants CASCADE;`
  },
  {
    name: '004_create_messages_table',
    up: `
      CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
        sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
        content TEXT,
        type VARCHAR(20) DEFAULT 'text' CHECK (type IN ('text', 'image', 'video', 'voice', 'file', 'system')),
        status VARCHAR(20) DEFAULT 'sent' CHECK (status IN ('sending', 'sent', 'delivered', 'read', 'failed')),
        reply_to_id UUID REFERENCES messages(id) ON DELETE SET NULL,
        is_edited BOOLEAN DEFAULT FALSE,
        is_deleted BOOLEAN DEFAULT FALSE,
        delete_mode VARCHAR(20) CHECK (delete_mode IN ('me', 'everyone')),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE INDEX idx_messages_chat_id ON messages(chat_id);
      CREATE INDEX idx_messages_sender_id ON messages(sender_id);
      CREATE INDEX idx_messages_created_at ON messages(created_at);
      CREATE INDEX idx_messages_reply_to_id ON messages(reply_to_id);
      CREATE INDEX idx_messages_status ON messages(status);
    `,
    down: `DROP TABLE IF EXISTS messages CASCADE;`
  },
  {
    name: '005_create_media_attachments_table',
    up: `
      CREATE TABLE IF NOT EXISTS media_attachments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
        url TEXT NOT NULL,
        thumbnail_url TEXT,
        file_type VARCHAR(50),
        file_size BIGINT,
        duration INTEGER,
        width INTEGER,
        height INTEGER,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE INDEX idx_media_attachments_message_id ON media_attachments(message_id);
    `,
    down: `DROP TABLE IF EXISTS media_attachments CASCADE;`
  },
  {
    name: '006_create_message_status_table',
    up: `
      CREATE TABLE IF NOT EXISTS message_status (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'delivered' CHECK (status IN ('delivered', 'read')),
        delivered_at TIMESTAMP WITH TIME ZONE,
        read_at TIMESTAMP WITH TIME ZONE,
        UNIQUE(message_id, user_id)
      );

      CREATE INDEX idx_message_status_message_id ON message_status(message_id);
      CREATE INDEX idx_message_status_user_id ON message_status(user_id);
    `,
    down: `DROP TABLE IF EXISTS message_status CASCADE;`
  },
  {
    name: '007_create_otp_codes_table',
    up: `
      CREATE TABLE IF NOT EXISTS otp_codes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        phone VARCHAR(20) NOT NULL,
        code VARCHAR(6) NOT NULL,
        attempts INTEGER DEFAULT 0,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        verified BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE INDEX idx_otp_codes_phone ON otp_codes(phone);
      CREATE INDEX idx_otp_codes_expires_at ON otp_codes(expires_at);
    `,
    down: `DROP TABLE IF EXISTS otp_codes CASCADE;`
  },
  {
    name: '008_create_refresh_tokens_table',
    up: `
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL UNIQUE,
        device_info JSONB,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
      CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);
    `,
    down: `DROP TABLE IF EXISTS refresh_tokens CASCADE;`
  },
  {
    name: '009_create_user_contacts_table',
    up: `
      CREATE TABLE IF NOT EXISTS user_contacts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        contact_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(user_id, contact_user_id)
      );

      CREATE INDEX idx_user_contacts_user_id ON user_contacts(user_id);
      CREATE INDEX idx_user_contacts_contact_user_id ON user_contacts(contact_user_id);
    `,
    down: `DROP TABLE IF EXISTS user_contacts CASCADE;`
  },
  {
    name: '010_create_migrations_table',
    up: `
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `,
    down: `DROP TABLE IF EXISTS migrations;`
  }
];

async function runMigrations() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    
    const appliedResult = await client.query('SELECT name FROM migrations');
    const appliedMigrations = new Set(appliedResult.rows.map(row => row.name));
    
    for (const migration of migrations) {
      if (!appliedMigrations.has(migration.name)) {
        console.log(`Applying migration: ${migration.name}`);
        await client.query(migration.up);
        await client.query('INSERT INTO migrations (name) VALUES ($1)', [migration.name]);
        console.log(`Migration ${migration.name} applied successfully`);
      } else {
        console.log(`Skipping migration: ${migration.name} (already applied)`);
      }
    }
    
    await client.query('COMMIT');
    console.log('All migrations completed successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  require('dotenv').config({ path: path.join(__dirname, '../.env') });
  runMigrations()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { runMigrations, migrations };
