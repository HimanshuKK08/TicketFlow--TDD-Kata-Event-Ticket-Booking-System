import { apiRequest } from './apiClient';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export const getEvents = (status = 'upcoming') => {
  const params = new URLSearchParams();
  if (status) {
    params.set('status', status);
  }
  const query = params.toString();
  return apiRequest(`/events${query ? `?${query}` : ''}`);
};

export const searchEvents = (filters = {}) => {
  const params = new URLSearchParams();
  const allowedKeys = [
    'name',
    'venue',
    'category',
    'startDate',
    'endDate',
    'minPrice',
    'maxPrice',
  ];

  for (const key of allowedKeys) {
    const value = filters[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value).trim());
    }
  }

  const query = params.toString();
  return apiRequest(`/events/search${query ? `?${query}` : ''}`);
};

export const createEvent = (payload) =>
  apiRequest('/events', {
    method: 'POST',
    body: payload,
  });

export const updateEvent = (eventId, payload) =>
  apiRequest(`/events/${eventId}`, {
    method: 'PUT',
    body: payload,
  });

export const deleteEvent = (eventId) =>
  apiRequest(`/events/${eventId}`, {
    method: 'DELETE',
  });

export const addEventSeats = (eventId, seats) =>
  apiRequest(`/events/${eventId}/add-seats`, {
    method: 'POST',
    body: { seats },
  });
