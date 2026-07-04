const { pool } = require('../config/database');
const { generateOTP } = require('../utils/otpGenerator');
const logger = require('../utils/logger');

class OtpService {
  constructor() {
    this.maxAttempts = parseInt(process.env.OTP_MAX_ATTEMPTS) || 5;
    this.expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES) || 10;
    this.resendCooldown = parseInt(process.env.OTP_RESEND_COOLDOWN_SECONDS) || 60;
  }

  async sendOTP(phone) {
    const client = await pool.connect();
    
    try {
      const existingOtp = await client.query(
        `SELECT * FROM otp_codes 
         WHERE phone = $1 AND verified = FALSE 
         AND expires_at > NOW() 
         ORDER BY created_at DESC LIMIT 1`,
        [phone]
      );

      if (existingOtp.rows.length > 0) {
        const lastOtp = existingOtp.rows[0];
        const secondsSinceCreation = (Date.now() - new Date(lastOtp.created_at).getTime()) / 1000;
        
        if (secondsSinceCreation < this.resendCooldown) {
          const remainingTime = Math.ceil(this.resendCooldown - secondsSinceCreation);
          throw new Error(`Please wait ${remainingTime} seconds before requesting a new OTP`);
        }
      }

      const code = generateOTP(6);
      const expiresAt = new Date(Date.now() + this.expiryMinutes * 60 * 1000);

      await client.query('BEGIN');

      await client.query(
        'DELETE FROM otp_codes WHERE phone = $1 AND verified = FALSE',
        [phone]
      );

      await client.query(
        `INSERT INTO otp_codes (phone, code, expires_at) 
         VALUES ($1, $2, $3)`,
        [phone, code, expiresAt]
      );

      await client.query('COMMIT');

      if (process.env.NODE_ENV === 'development' || process.env.SKIP_TWILIO === 'true') {
        logger.info(`OTP for ${phone}: ${code}`);
        return { success: true, message: 'OTP sent successfully', code };
      }

      await this.sendViaTwilio(phone, code);
      
      return { success: true, message: 'OTP sent successfully' };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async sendViaTwilio(phone, code) {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      logger.warn('Twilio not configured, OTP will be logged only');
      return;
    }

    const client = require('twilio')(accountSid, authToken);
    
    await client.messages.create({
      body: `Your Chating verification code is: ${code}`,
      from: fromNumber,
      to: phone
    });
  }

  async verifyOTP(phone, code) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const result = await client.query(
        `SELECT * FROM otp_codes 
         WHERE phone = $1 AND verified = FALSE 
         AND expires_at > NOW() 
         ORDER BY created_at DESC LIMIT 1`,
        [phone]
      );

      if (result.rows.length === 0) {
        throw new Error('Invalid or expired OTP');
      }

      const otp = result.rows[0];

      if (otp.attempts >= this.maxAttempts) {
        await client.query(
          'DELETE FROM otp_codes WHERE id = $1',
          [otp.id]
        );
        await client.query('COMMIT');
        throw new Error('Too many attempts. Please request a new OTP');
      }

      if (otp.code !== code) {
        await client.query(
          'UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1',
          [otp.id]
        );
        await client.query('COMMIT');
        throw new Error('Invalid OTP');
      }

      await client.query(
        'UPDATE otp_codes SET verified = TRUE WHERE id = $1',
        [otp.id]
      );

      await client.query('COMMIT');

      return { success: true, message: 'OTP verified successfully' };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = new OtpService();
