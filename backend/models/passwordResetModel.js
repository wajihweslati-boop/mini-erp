const db = require('../config/db');

const PasswordReset = {
  create: (email, token, expiresAt, callback) => {
    const sql = 'INSERT INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)';
    db.query(sql, [email, token, expiresAt], callback);
  },
  findByToken: (token, callback) => {
    const sql = 'SELECT * FROM password_resets WHERE token = ? AND expires_at > NOW()';
    db.query(sql, [token], callback);
  },
  deleteByToken: (token, callback) => {
    const sql = 'DELETE FROM password_resets WHERE token = ?';
    db.query(sql, [token], callback);
  },
  deleteByEmail: (email, callback) => {
    const sql = 'DELETE FROM password_resets WHERE email = ?';
    db.query(sql, [email], callback);
  }
};

module.exports = PasswordReset;