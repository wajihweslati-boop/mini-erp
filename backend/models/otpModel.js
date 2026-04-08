const db = require('../config/db');

const OtpModel = {
  create: async (identifier, otpCode, expiresAt) => {
    const sql = 'INSERT INTO password_reset_otp (identifier, otp_code, expires_at) VALUES (?, ?, ?)';
    const [result] = await db.query(sql, [identifier, otpCode, expiresAt]);
    return result;
  },
  findByOtp: async (identifier, otpCode) => {
    // Use created_at + 10 minutes instead of expires_at to avoid timezone issues
    const sql = 'SELECT * FROM password_reset_otp WHERE identifier = ? AND otp_code = ? AND created_at > DATE_SUB(NOW(), INTERVAL 10 MINUTE)';
    const [rows] = await db.query(sql, [identifier, otpCode]);
    return rows;
  },
  deleteByIdentifier: async (identifier) => {
    const sql = 'DELETE FROM password_reset_otp WHERE identifier = ?';
    const [result] = await db.query(sql, [identifier]);
    return result;
  }
};

module.exports = OtpModel;