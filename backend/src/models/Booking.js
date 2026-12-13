const mongoose = require('mongoose');

const eventSnapshotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    venue: { type: String, required: true },
    category: { type: String, required: true },
    startDateTime: { type: Date, required: true },
    endDateTime: { type: Date, required: true },
    ticketPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required'],
      index: true,
    },
    tickets: {
      type: Number,
      required: [true, 'Ticket count is required'],
      min: [1, 'At least 1 ticket must be booked'],
      validate: {
        validator: Number.isInteger,
        message: 'Ticket count must be an integer',
      },
    },
    pricePerTicket: {
      type: Number,
      required: [true, 'Price per ticket is required'],
      min: [0, 'Price per ticket cannot be negative'],
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total amount cannot be negative'],
    },
    bookedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
    },
    eventSnapshot: {
      type: eventSnapshotSchema,
      required: [true, 'Event snapshot is required'],
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ user: 1, bookedAt: -1 });

bookingSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;
