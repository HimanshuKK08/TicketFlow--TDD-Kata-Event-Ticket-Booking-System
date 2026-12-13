const mongoose = require('mongoose');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const { generateEventCode } = require('../utils/eventCodeGenerator');

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const ALLOWED_STATUSES = ['upcoming', 'past', 'all'];
const MAX_CATEGORY_LENGTH = 100;
const MAX_CODE_GENERATION_ATTEMPTS = 5;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const computeExpiresAt = (endDateTime) =>
  new Date(endDateTime.getTime() + SEVEN_DAYS_MS);

const requireNonEmptyString = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(400, `${label} is required`);
  }
  return value.trim();
};

const parseDate = (value, label) => {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    typeof value === 'boolean'
  ) {
    throw new AppError(400, `${label} must be a valid date`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, `${label} must be a valid date`);
  }
  return date;
};

const parseNonNegativeNumber = (value, label) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new AppError(400, `${label} must be a non-negative number`);
  }
  return value;
};

const parsePositiveInteger = (value, label) => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new AppError(400, `${label} must be a positive integer`);
  }
  return value;
};

/**
 * Validate and normalize event category, resolving "Others" + customCategory if supplied.
 */
const resolveCategory = (category, customCategory) => {
  const trimmed = requireNonEmptyString(category, 'category');

  if (trimmed.toLowerCase() === 'others') {
    const resolvedCustom = requireNonEmptyString(
      customCategory,
      'customCategory'
    );
    if (resolvedCustom.length > MAX_CATEGORY_LENGTH) {
      throw new AppError(
        400,
        `category cannot exceed ${MAX_CATEGORY_LENGTH} characters`
      );
    }
    return resolvedCustom;
  }

  if (trimmed.length > MAX_CATEGORY_LENGTH) {
    throw new AppError(
      400,
      `category cannot exceed ${MAX_CATEGORY_LENGTH} characters`
    );
  }

  return trimmed;
};

const validateObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'Invalid event ID');
  }
};

const isEventCodeDuplicateError = (error) => {
  if (error?.code !== 11000) return false;
  if (!error.keyPattern) return true;
  return Boolean(error.keyPattern.eventCode);
};

const formatEventResponse = (event) => ({
  id: event._id.toString(),
  eventCode: event.eventCode,
  name: event.name,
  description: event.description,
  venue: event.venue,
  category: event.category,
  startDateTime: event.startDateTime,
  endDateTime: event.endDateTime,
  ticketPrice: event.ticketPrice,
  totalSeats: event.totalSeats,
  availableSeats: event.availableSeats,
  createdBy: event.createdBy ? event.createdBy.toString() : undefined,
  expiresAt: event.expiresAt,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt,
});

/**
 * Create a new event (admin only) with a server-generated 6-char eventCode.
 */
const createEvent = async (payload, adminId) => {
  const name = requireNonEmptyString(payload.name, 'name');
  const venue = requireNonEmptyString(payload.venue, 'venue');
  const category = resolveCategory(payload.category, payload.customCategory);

  if (payload.description !== undefined && typeof payload.description !== 'string') {
    throw new AppError(400, 'description must be a string');
  }

  const startDateTime = parseDate(payload.startDateTime, 'startDateTime');
  const endDateTime = parseDate(payload.endDateTime, 'endDateTime');

  if (startDateTime.getTime() <= Date.now()) {
    throw new AppError(400, 'startDateTime must be in the future');
  }

  if (endDateTime.getTime() <= startDateTime.getTime()) {
    throw new AppError(400, 'endDateTime must be later than startDateTime');
  }

  const ticketPrice = parseNonNegativeNumber(payload.ticketPrice, 'ticketPrice');
  const totalSeats = parsePositiveInteger(payload.totalSeats, 'totalSeats');

  const baseEventData = {
    name,
    description:
      payload.description !== undefined ? payload.description.trim() : undefined,
    venue,
    category,
    startDateTime,
    endDateTime,
    ticketPrice,
    totalSeats,
    availableSeats: totalSeats,
    createdBy: adminId,
    expiresAt: computeExpiresAt(endDateTime),
  };

  for (let attempt = 0; attempt < MAX_CODE_GENERATION_ATTEMPTS; attempt += 1) {
    try {
      const event = await Event.create({
        ...baseEventData,
        eventCode: generateEventCode(),
      });
      return { event: formatEventResponse(event) };
    } catch (error) {
      if (isEventCodeDuplicateError(error)) {
        continue;
      }
      throw error;
    }
  }

  throw new AppError(
    500,
    'Unable to generate a unique event code; please retry'
  );
};

/**
 * Update an existing event (admin only), preserving eventCode and booked-seat invariants.
 */
const updateEvent = async (eventId, payload) => {
  validateObjectId(eventId);

  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError(404, 'Event not found');
  }

  const updates = {};

  if (payload.name !== undefined) {
    updates.name = requireNonEmptyString(payload.name, 'name');
  }

  if (payload.description !== undefined) {
    if (typeof payload.description !== 'string') {
      throw new AppError(400, 'description must be a string');
    }
    updates.description = payload.description.trim();
  }

  if (payload.venue !== undefined) {
    updates.venue = requireNonEmptyString(payload.venue, 'venue');
  }

  if (payload.category !== undefined || payload.customCategory !== undefined) {
    updates.category = resolveCategory(payload.category, payload.customCategory);
  }

  if (payload.ticketPrice !== undefined) {
    updates.ticketPrice = parseNonNegativeNumber(
      payload.ticketPrice,
      'ticketPrice'
    );
  }

  const nextStart =
    payload.startDateTime !== undefined
      ? parseDate(payload.startDateTime, 'startDateTime')
      : event.startDateTime;

  if (payload.startDateTime !== undefined && nextStart.getTime() <= Date.now()) {
    throw new AppError(400, 'startDateTime must be in the future');
  }

  const nextEnd =
    payload.endDateTime !== undefined
      ? parseDate(payload.endDateTime, 'endDateTime')
      : event.endDateTime;

  if (nextEnd.getTime() <= nextStart.getTime()) {
    throw new AppError(400, 'endDateTime must be later than startDateTime');
  }

  if (payload.startDateTime !== undefined) {
    updates.startDateTime = nextStart;
  }

  if (payload.endDateTime !== undefined) {
    updates.endDateTime = nextEnd;
    updates.expiresAt = computeExpiresAt(nextEnd);
  }

  if (payload.totalSeats !== undefined) {
    const newTotalSeats = parsePositiveInteger(payload.totalSeats, 'totalSeats');
    const bookedSeats = event.totalSeats - event.availableSeats;

    if (newTotalSeats < bookedSeats) {
      throw new AppError(
        400,
        `Cannot reduce totalSeats (${newTotalSeats}) below booked seats (${bookedSeats})`
      );
    }

    updates.totalSeats = newTotalSeats;
    updates.availableSeats = newTotalSeats - bookedSeats;
  }

  const updated = await Event.findOneAndUpdate(
    {
      _id: eventId,
      totalSeats: event.totalSeats,
      availableSeats: event.availableSeats,
    },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError(
      409,
      'Event inventory changed concurrently; please retry'
    );
  }

  return { event: formatEventResponse(updated) };
};

/**
 * Delete an event by ID (admin only).
 */
const deleteEvent = async (eventId) => {
  validateObjectId(eventId);

  const deleted = await Event.findByIdAndDelete(eventId);
  if (!deleted) {
    throw new AppError(404, 'Event not found');
  }

  return { message: 'Event deleted successfully' };
};

/**
 * List non-expired events filtered by dynamic status ('upcoming' | 'past' | 'all').
 */
const listEvents = async (status = 'upcoming') => {
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new AppError(
      400,
      `status must be one of: ${ALLOWED_STATUSES.join(', ')}`
    );
  }

  const now = new Date();
  const filter = { expiresAt: { $gt: now } };

  if (status === 'upcoming') {
    filter.startDateTime = { $gt: now };
  } else if (status === 'past') {
    filter.endDateTime = { $lt: now };
  }

  const events = await Event.find(filter).sort({ startDateTime: 1 });
  return { events: events.map(formatEventResponse) };
};

const parseQueryPrice = (value, label) => {
  if (value === undefined || (typeof value === 'string' && !value.trim())) {
    return undefined;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(400, `${label} must be a non-negative number`);
  }
  return num;
};

const buildDateRangeFilter = (startDate, endDate) => {
  const parsedStart =
    startDate !== undefined && startDate !== ''
      ? parseDate(startDate, 'startDate')
      : undefined;
  const parsedEnd =
    endDate !== undefined && endDate !== ''
      ? parseDate(endDate, 'endDate')
      : undefined;

  if (parsedStart && parsedEnd && parsedStart.getTime() > parsedEnd.getTime()) {
    throw new AppError(400, 'startDate cannot be later than endDate');
  }

  if (!parsedStart && !parsedEnd) return undefined;

  const range = {};
  if (parsedStart) range.$gte = parsedStart;
  if (parsedEnd) range.$lte = parsedEnd;
  return range;
};

/**
 * Search and filter non-expired events using AND semantics.
 */
const searchEvents = async (query = {}) => {
  const { name, venue, category, startDate, endDate, minPrice, maxPrice } = query;
  const now = new Date();
  const filter = { expiresAt: { $gt: now } };

  if (name !== undefined && name !== '') {
    filter.name = { $regex: escapeRegex(String(name).trim()), $options: 'i' };
  }

  if (venue !== undefined && venue !== '') {
    filter.venue = { $regex: escapeRegex(String(venue).trim()), $options: 'i' };
  }

  if (category !== undefined && String(category).trim() !== '') {
    filter.category = {
      $regex: `^${escapeRegex(String(category).trim())}$`,
      $options: 'i',
    };
  }

  const dateRange = buildDateRangeFilter(startDate, endDate);
  if (dateRange) {
    filter.startDateTime = dateRange;
  }

  const parsedMinPrice = parseQueryPrice(minPrice, 'minPrice');
  const parsedMaxPrice = parseQueryPrice(maxPrice, 'maxPrice');

  if (
    parsedMinPrice !== undefined &&
    parsedMaxPrice !== undefined &&
    parsedMinPrice > parsedMaxPrice
  ) {
    throw new AppError(400, 'minPrice cannot be greater than maxPrice');
  }

  if (parsedMinPrice !== undefined || parsedMaxPrice !== undefined) {
    filter.ticketPrice = {};
    if (parsedMinPrice !== undefined) filter.ticketPrice.$gte = parsedMinPrice;
    if (parsedMaxPrice !== undefined) filter.ticketPrice.$lte = parsedMaxPrice;
  }

  const events = await Event.find(filter).sort({ startDateTime: 1 });
  return { events: events.map(formatEventResponse) };
};

/**
 * Atomically add seats to an existing event (admin only).
 */
const addSeats = async (eventId, payload = {}) => {
  validateObjectId(eventId);
  const addedSeats = parsePositiveInteger(payload.seats, 'seats');

  const updated = await Event.findByIdAndUpdate(
    eventId,
    {
      $inc: {
        totalSeats: addedSeats,
        availableSeats: addedSeats,
      },
    },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError(404, 'Event not found');
  }

  return { event: formatEventResponse(updated) };
};

module.exports = {
  createEvent,
  updateEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  addSeats,
};
