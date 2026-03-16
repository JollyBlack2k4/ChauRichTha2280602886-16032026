const pool = require('../config/database');
const ReservationModel = require('../models/ReservationModel');
const ReservationItemModel = require('../models/ReservationItemModel');

class ReservationController {
  // Get all reservations for the current user
  static async getAllReservations(req, res) {
    try {
      const userId = req.params.userId || req.user?.id;
      
      if (!userId) {
        return res.status(400).json({ success: false, message: 'User ID is required' });
      }

      const reservations = await ReservationModel.getAllByUserId(userId);
      
      // Fetch items for each reservation
      const reservationsWithItems = await Promise.all(
        reservations.map(async (reservation) => {
          const items = await ReservationItemModel.getByReservationId(reservation.id);
          return { ...reservation, items };
        })
      );

      res.json({ success: true, data: reservationsWithItems });
    } catch (error) {
      console.error('Error in getAllReservations:', error);
      res.status(500).json({ success: false, message: 'Error fetching reservations', error: error.message });
    }
  }

  // Get a single reservation for the current user
  static async getReservationById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id; // Assuming user info is in req.user from auth middleware

      if (!userId) {
        return res.status(400).json({ success: false, message: 'User ID is required' });
      }

      const reservation = await ReservationModel.getByIdAndUserId(id, userId);

      if (!reservation) {
        return res.status(404).json({ success: false, message: 'Reservation not found' });
      }

      const items = await ReservationItemModel.getByReservationId(id);
      reservation.items = items;

      res.json({ success: true, data: reservation });
    } catch (error) {
      console.error('Error in getReservationById:', error);
      res.status(500).json({ success: false, message: 'Error fetching reservation', error: error.message });
    }
  }

  // Reserve a cart (multiple items)
  static async reserveACart(req, res) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const userId = req.body.userId || req.user?.id;
      const items = req.body.items; // Array of { productId, quantity }

      if (!userId || !items || items.length === 0) {
        await connection.rollback();
        return res.status(400).json({ success: false, message: 'User ID and items are required' });
      }

      let totalPrice = 0;

      // Calculate total price and validate items
      for (const item of items) {
        const product = await connection.query('SELECT * FROM products WHERE id = ?', [item.productId]);
        
        if (product[0].length === 0) {
          await connection.rollback();
          return res.status(404).json({ success: false, message: `Product ${item.productId} not found` });
        }

        const productPrice = product[0][0].price;
        totalPrice += productPrice * item.quantity;
      }

      // Create reservation
      const [reservationResult] = await connection.query(
        'INSERT INTO reservations (user_id, total_price, status, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())',
        [userId, totalPrice, 'pending']
      );

      const reservationId = reservationResult.insertId;

      // Add items to reservation
      for (const item of items) {
        const product = await connection.query('SELECT price FROM products WHERE id = ?', [item.productId]);
        const itemPrice = product[0][0].price;

        await connection.query(
          'INSERT INTO reservation_items (reservation_id, product_id, quantity, price, created_at) VALUES (?, ?, ?, ?, NOW())',
          [reservationId, item.productId, item.quantity, itemPrice]
        );
      }

      await connection.commit();

      res.json({ 
        success: true, 
        message: 'Cart reserved successfully',
        data: { reservationId, totalPrice, itemCount: items.length }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Error in reserveACart:', error);
      res.status(500).json({ success: false, message: 'Error reserving cart', error: error.message });
    } finally {
      connection.release();
    }
  }

  // Reserve items (single or multiple products)
  static async reserveItems(req, res) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const userId = req.body.userId || req.user?.id;
      const items = req.body.items; // Array of { productId, quantity }

      if (!userId || !items || items.length === 0) {
        await connection.rollback();
        return res.status(400).json({ success: false, message: 'User ID and items are required. Items format: [{ productId, quantity }]' });
      }

      let totalPrice = 0;
      const processedItems = [];

      // Validate and process all items
      for (const item of items) {
        if (!item.productId || !item.quantity) {
          await connection.rollback();
          return res.status(400).json({ success: false, message: 'Each item must have productId and quantity' });
        }

        const [products] = await connection.query('SELECT * FROM products WHERE id = ?', [item.productId]);
        
        if (products.length === 0) {
          await connection.rollback();
          return res.status(404).json({ success: false, message: `Product ${item.productId} not found` });
        }

        const productPrice = products[0].price;
        const itemTotal = productPrice * item.quantity;
        totalPrice += itemTotal;

        processedItems.push({
          productId: item.productId,
          quantity: item.quantity,
          price: productPrice,
          subtotal: itemTotal
        });
      }

      // Create reservation
      const [reservationResult] = await connection.query(
        'INSERT INTO reservations (user_id, total_price, status, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())',
        [userId, totalPrice, 'pending']
      );

      const reservationId = reservationResult.insertId;

      // Add items to reservation
      for (const item of processedItems) {
        await connection.query(
          'INSERT INTO reservation_items (reservation_id, product_id, quantity, price, created_at) VALUES (?, ?, ?, ?, NOW())',
          [reservationId, item.productId, item.quantity, item.price]
        );
      }

      await connection.commit();

      res.json({ 
        success: true, 
        message: 'Items reserved successfully',
        data: { 
          reservationId, 
          totalPrice, 
          itemCount: processedItems.length,
          items: processedItems
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Error in reserveItems:', error);
      res.status(500).json({ success: false, message: 'Error reserving items', error: error.message });
    } finally {
      connection.release();
    }
  }

  // Cancel a reservation (must be in transaction)
  static async cancelReserve(req, res) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const { id } = req.params;
      const userId = req.user?.id;

      if (!id) {
        await connection.rollback();
        return res.status(400).json({ success: false, message: 'Reservation ID is required' });
      }

      // Check if reservation exists and belongs to user
      const [reservations] = await connection.query(
        'SELECT * FROM reservations WHERE id = ? AND user_id = ?',
        [id, userId]
      );

      if (reservations.length === 0) {
        await connection.rollback();
        return res.status(404).json({ success: false, message: 'Reservation not found' });
      }

      const reservation = reservations[0];

      // Check if already cancelled
      if (reservation.status === 'cancelled') {
        await connection.rollback();
        return res.status(400).json({ success: false, message: 'Reservation is already cancelled' });
      }

      // Delete reservation items
      await connection.query('DELETE FROM reservation_items WHERE reservation_id = ?', [id]);

      // Update reservation status to cancelled
      await connection.query(
        'UPDATE reservations SET status = ?, updated_at = NOW() WHERE id = ?',
        ['cancelled', id]
      );

      await connection.commit();

      res.json({ 
        success: true, 
        message: 'Reservation cancelled successfully',
        data: { reservationId: id, previousStatus: reservation.status, newStatus: 'cancelled' }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Error in cancelReserve:', error);
      res.status(500).json({ success: false, message: 'Error cancelling reservation', error: error.message });
    } finally {
      connection.release();
    }
  }
}

module.exports = ReservationController;
