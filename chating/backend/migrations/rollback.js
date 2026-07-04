const { pool } = require('../src/config/database');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function rollbackMigration(migrationName) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const migrations = [
      { name: '009_create_user_contacts_table', down: `DROP TABLE IF EXISTS user_contacts CASCADE;` },
      { name: '008_create_refresh_tokens_table', down: `DROP TABLE IF EXISTS refresh_tokens CASCADE;` },
      { name: '007_create_otp_codes_table', down: `DROP TABLE IF EXISTS otp_codes CASCADE;` },
      { name: '006_create_message_status_table', down: `DROP TABLE IF EXISTS message_status CASCADE;` },
      { name: '005_create_media_attachments_table', down: `DROP TABLE IF EXISTS media_attachments CASCADE;` },
      { name: '004_create_messages_table', down: `DROP TABLE IF EXISTS messages CASCADE;` },
      { name: '003_create_chat_participants_table', down: `DROP TABLE IF EXISTS chat_participants CASCADE;` },
      { name: '002_create_chats_table', down: `DROP TABLE IF EXISTS chats CASCADE;` },
      { name: '001_create_users_table', down: `DROP TABLE IF EXISTS users CASCADE;` }
    ];
    
    const targetMigration = migrations.find(m => m.name === migrationName);
    
    if (targetMigration) {
      console.log(`Rolling back migration: ${targetMigration.name}`);
      await client.query(targetMigration.down);
      await client.query('DELETE FROM migrations WHERE name = $1', [targetMigration.name]);
      console.log(`Migration ${targetMigration.name} rolled back successfully`);
    } else {
      console.log('Migration not found');
    }
    
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Rollback failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

async function rollbackAll() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    await client.query(`DROP TABLE IF EXISTS message_status CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS media_attachments CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS messages CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS chat_participants CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS chats CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS users CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS otp_codes CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS refresh_tokens CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS user_contacts CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS migrations CASCADE;`);
    
    await client.query('COMMIT');
    console.log('All migrations rolled back successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Rollback failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

const migrationName = process.argv[2];

if (migrationName) {
  rollbackMigration(migrationName)
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
} else {
  console.log('Usage: node rollback.js [migration_name]');
  console.log('Or run: node rollback.js --all to rollback all migrations');
  process.exit(1);
}
