const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');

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

const parseTicketCount = (tickets) => {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new AppError(400, 'tickets must be a positive integer of at least 1');
  }
  return tickets;
};

/**
 * Execute a callback inside a Mongoose transaction, ensuring reliable abort,
 * transient write-conflict mapping, and session cleanup.
 */
const runInTransaction = async (work, conflictMessage) => {
  const maxAttempts = 3;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const session = await mongoose.startSession();
    try {
      session.startTransaction();
      const result = await work(session);
      await session.commitTransaction();
      return result;
    } catch (error) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      const isTransient =
        error.code === 112 || error.hasErrorLabel?.('TransientTransactionError');
      if (isTransient) {
        if (attempt < maxAttempts - 1) {
          continue;
        }
        throw new AppError(409, conflictMessage);
      }
      throw error;
    } finally {
      await session.endSession();
    }
  }
  throw new AppError(409, conflictMessage);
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

  return runInTransaction(async (session) => {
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

    return { booking: formatBookingResponse(booking) };
  }, 'Booking conflict due to concurrent request; please retry');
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

/**
 * Cancel an authenticated user's confirmed booking inside a MongoDB transaction
 * and atomically restore the original ticket count to Event.availableSeats.
 */
const cancelBooking = async (bookingId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new AppError(400, 'Invalid booking ID');
  }

  return runInTransaction(async (session) => {
    const booking = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        user: userId,
        status: 'confirmed',
      },
      {
        $set: { status: 'cancelled' },
      },
      {
        new: true,
        session,
      }
    );

    if (!booking) {
      const existing = await Booking.findById(bookingId).session(session);
      if (!existing || existing.user.toString() !== userId) {
        throw new AppError(404, 'Booking not found');
      }
      throw new AppError(409, 'Booking is already cancelled');
    }

    const now = new Date();
    const restoredEvent = await Event.findOneAndUpdate(
      {
        _id: booking.event,
        startDateTime: { $gt: now },
        $expr: {
          $lte: [{ $add: ['$availableSeats', booking.tickets] }, '$totalSeats'],
        },
      },
      {
        $inc: { availableSeats: booking.tickets },
      },
      {
        new: true,
        session,
      }
    );

    if (!restoredEvent) {
      const existingEvent = await Event.findById(booking.event).session(session);
      if (!existingEvent) {
        throw new AppError(404, 'Referenced event no longer exists');
      }
      if (existingEvent.startDateTime.getTime() <= now.getTime()) {
        throw new AppError(
          409,
          'Cannot cancel booking after the event has started'
        );
      }
      throw new AppError(
        409,
        'Cannot restore seats beyond total event capacity'
      );
    }

    return {
      message: 'Booking cancelled successfully',
      booking: formatBookingResponse(booking),
    };
  }, 'Booking cancellation conflict due to concurrent request');
};

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking,
};
