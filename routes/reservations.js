const express = require('express');
const ReservationController = require('../controllers/ReservationController');

const router = express.Router();

// GET all reservations for the current user
// GET /api/reservations/
router.get('/reservations/', ReservationController.getAllReservations);

// GET a single reservation by ID for the current user
// GET /api/reservations/:id
router.get('/reservations/:id', ReservationController.getReservationById);

// POST - Reserve a cart (multiple items)
// POST /api/reserveACart/
router.post('/reserveACart/', ReservationController.reserveACart);

// POST - Reserve items
// POST /api/reserveItems/
// Body: { userId: number, items: [{ productId: number, quantity: number }] }
router.post('/reserveItems/', ReservationController.reserveItems);

// POST - Cancel a reservation (must be in transaction)
// POST /api/cancelReserve/:id
router.post('/cancelReserve/:id', ReservationController.cancelReserve);

module.exports = router;
