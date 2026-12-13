const eventService = require('../services/eventService');

const createEvent = async (req, res, next) => {
  try {
    const result = await eventService.createEvent(req.body || {}, req.user.id);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const result = await eventService.updateEvent(req.params.id, req.body || {});
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const result = await eventService.deleteEvent(req.params.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const listEvents = async (req, res, next) => {
  try {
    const result = await eventService.listEvents(req.query.status);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const searchEvents = async (req, res, next) => {
  try {
    const result = await eventService.searchEvents(req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const addSeats = async (req, res, next) => {
  try {
    const result = await eventService.addSeats(req.params.id, req.body || {});
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEvent,
  updateEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  addSeats,
};
