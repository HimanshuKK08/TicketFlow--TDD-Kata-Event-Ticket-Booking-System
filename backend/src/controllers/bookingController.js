const bookingService = require('../services/bookingService');

const bookTickets = async (req, res, next) => {
  try {
    const result = await bookingService.bookTickets(
      req.params.id,
      req.user.id,
      req.body || {}
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const result = await bookingService.getMyBookings(req.user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const result = await bookingService.cancelBooking(req.params.id, req.user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking,
};
