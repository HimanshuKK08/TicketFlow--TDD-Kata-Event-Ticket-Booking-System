const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');

const formatBookingResponse = (booking) => ({
  id: booking._id.toString(),
  user: booking.user.toString(),
  event: booking.event.toString(),
  tickets: booking.tickets,
  pricePerTicket: booking.pricePerTicket,
  totalAmount: booking.totalAmount,
  status: booking.status,
  bookedAt: booking.bookedAt,
  eventSnapshot: {
    name: booking.eventSnapshot.name,
    venue: booking.eventSnapshot.venue,
    category: booking.eventSnapshot.category,
    startDateTime: booking.eventSnapshot.startDateTime,
    endDateTime: booking.eventSnapshot.endDateTime,
    ticketPrice: booking.eventSnapshot.ticketPrice,
  },
  createdAt: booking.createdAt,
  updatedAt: booking.updatedAt,
});

const PROTECTED_BOOKING_FIELDS = [
  'user',
  'event',
  'pricePerTicket',
  'totalAmount',
  'status',
  'eventSnapshot',
  'availableSeats',
  'bookedAt',
];

const parseTicketCount = (tickets) => {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new AppError(400, 'tickets must be a positive integer of at least 1');
  }
  return tickets;
};

/**
 * Book tickets for an upcoming event inside a MongoDB transaction.
 * Atomically decrements Event.availableSeats and creates a Booking with an immutable eventSnapshot.
 */
const bookTickets = async (eventId, userId, payload = {}) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new AppError(400, 'Invalid event ID');
  }

  for (const field of PROTECTED_BOOKING_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(payload, field)) {
      throw new AppError(400, `Field "${field}" cannot be set by client`);
    }
  }

  const tickets = parseTicketCount(payload.tickets);
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const now = new Date();
    const reservedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        startDateTime: { $gt: now },
        availableSeats: { $gte: tickets },
      },
      {
        $inc: { availableSeats: -tickets },
      },
      {
        new: true,
        session,
      }
    );

    if (!reservedEvent) {
      const existingEvent = await Event.findById(eventId).session(session);
      if (!existingEvent) {
        throw new AppError(404, 'Event not found');
      }
      if (existingEvent.startDateTime.getTime() <= now.getTime()) {
        throw new AppError(
          400,
          'Cannot book tickets for an event that has already started or ended'
        );
      }
      throw new AppError(409, 'Insufficient available seats');
    }

    const pricePerTicket = reservedEvent.ticketPrice;
    const totalAmount = pricePerTicket * tickets;

    const [booking] = await Booking.create(
      [
        {
          user: userId,
          event: reservedEvent._id,
          tickets,
          pricePerTicket,
          totalAmount,
          bookedAt: now,
          status: 'confirmed',
          eventSnapshot: {
            name: reservedEvent.name,
            venue: reservedEvent.venue,
            category: reservedEvent.category,
            startDateTime: reservedEvent.startDateTime,
            endDateTime: reservedEvent.endDateTime,
            ticketPrice: reservedEvent.ticketPrice,
          },
        },
      ],
      { session }
    );

    await session.commitTransaction();
    return { booking: formatBookingResponse(booking) };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    if (error.code === 112 || error.hasErrorLabel?.('TransientTransactionError')) {
      throw new AppError(409, 'Booking conflict due to concurrent request; please retry');
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

/**
 * Retrieve all bookings belonging to the authenticated user, newest first.
 */
const getMyBookings = async (userId) => {
  const bookings = await Booking.find({ user: userId }).sort({
    bookedAt: -1,
    createdAt: -1,
  });

  return { bookings: bookings.map(formatBookingResponse) };
};

module.exports = {
  bookTickets,
  getMyBookings,
};
