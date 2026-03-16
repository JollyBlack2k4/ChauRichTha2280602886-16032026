const pool = require('../config/database');

class ReservationItemModel {
  // Create a reservation item
  static async create(reservationId, productId, quantity, price) {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.query(
        'INSERT INTO reservation_items (reservation_id, product_id, quantity, price, created_at) VALUES (?, ?, ?, ?, NOW())',
        [reservationId, productId, quantity, price]
      );
      return result.insertId;
    } finally {
      connection.release();
    }
  }

  // Get items for a reservation
  static async getByReservationId(reservationId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query(
        'SELECT * FROM reservation_items WHERE reservation_id = ?',
        [reservationId]
      );
      return rows;
    } finally {
      connection.release();
    }
  }

  // Delete items for a reservation
  static async deleteByReservationId(reservationId) {
    const connection = await pool.getConnection();
    try {
      await connection.query('DELETE FROM reservation_items WHERE reservation_id = ?', [reservationId]);
    } finally {
      connection.release();
    }
  }

  // Get product info
  static async getProductById(productId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.query(
        'SELECT * FROM products WHERE id = ?',
        [productId]
      );
      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }
}

module.exports = ReservationItemModel;
