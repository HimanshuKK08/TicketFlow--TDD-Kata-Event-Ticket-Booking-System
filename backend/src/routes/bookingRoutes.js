const express = require('express');
const authenticate = require('../middleware/auth');
const bookingController = require('../controllers/bookingController');

const router = express.Router();

router.get('/me', authenticate, bookingController.getMyBookings);
router.patch('/:id/cancel', authenticate, bookingController.cancelBooking);

module.exports = router;
