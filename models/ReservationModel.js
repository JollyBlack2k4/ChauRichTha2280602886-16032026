const pool = require('../config/database');

class ReservationModel {
  // Get all reservations for a user
  static async getAllByUserId(userId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query(
        'SELECT * FROM reservations WHERE user_id = ? ORDER BY created_at DESC',
        [userId]
      );
      return rows;
    } finally {
      connection.release();
    }
  }

  // Get a single reservation by ID for a user
  static async getByIdAndUserId(reservationId, userId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query(
        'SELECT * FROM reservations WHERE id = ? AND user_id = ?',
        [reservationId, userId]
      );
      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  // Create a new reservation
  static async create(userId, totalPrice, status = 'pending') {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.query(
        'INSERT INTO reservations (user_id, total_price, status, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())',
        [userId, totalPrice, status]
      );
      return result.insertId;
    } finally {
      connection.release();
    }
  }

  // Get reservation by ID (for internal use)
  static async getById(reservationId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query(
        'SELECT * FROM reservations WHERE id = ?',
        [reservationId]
      );
      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  // Update reservation status
  static async updateStatus(reservationId, status) {
    const connection = await pool.getConnection();
    try {
      await connection.query(
        'UPDATE reservations SET status = ?, updated_at = NOW() WHERE id = ?',
        [status, reservationId]
      );
    } finally {
      connection.release();
    }
  }

  // Delete reservation
  static async delete(reservationId) {
    const connection = await pool.getConnection();
    try {
      await connection.query('DELETE FROM reservations WHERE id = ?', [reservationId]);
    } finally {
      connection.release();
    }
  }
}

module.exports = ReservationModel;
