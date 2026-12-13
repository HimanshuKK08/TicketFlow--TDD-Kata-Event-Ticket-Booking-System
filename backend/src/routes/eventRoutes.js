const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const eventController = require('../controllers/eventController');
const bookingController = require('../controllers/bookingController');

const router = express.Router();

// User listing & search (register /search before /:id)
router.get('/', authenticate, eventController.listEvents);
router.get('/search', authenticate, eventController.searchEvents);

// User ticket booking
router.post('/:id/book', authenticate, bookingController.bookTickets);

// Admin management routes
router.post('/', authenticate, authorize('admin'), eventController.createEvent);
router.post('/:id/add-seats', authenticate, authorize('admin'), eventController.addSeats);
router.put('/:id', authenticate, authorize('admin'), eventController.updateEvent);
router.delete('/:id', authenticate, authorize('admin'), eventController.deleteEvent);

module.exports = router;
