import { formatCurrency } from './formatters';

export const getBookButtonState = (event, now = Date.now()) => {
  if (!event || event.availableSeats <= 0) {
    return { disabled: true, label: 'Sold out' };
  }

  const start = new Date(event.startDateTime).getTime();
  const end = new Date(event.endDateTime).getTime();

  if (now >= start && now <= end) {
    return { disabled: true, label: 'Started' };
  }

  if (now > end) {
    return { disabled: true, label: 'Ended' };
  }

  return { disabled: false, label: 'Book tickets' };
};

export const isLowSeats = (event) => {
  if (!event || !event.totalSeats || event.totalSeats <= 0) return false;
  if (event.availableSeats <= 0) return false;
  return event.availableSeats / event.totalSeats <= 0.1;
};

export const formatCategoryLabel = (category = '') => {
  const trimmed = String(category).trim();
  if (!trimmed) return 'Event';
  if (trimmed.toLowerCase() === 'workshop') return 'Workshop';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};

export const formatPrice = (price) => {
  if (price === 0) return 'Free';
  return formatCurrency(price);
};

export const getCancelEligibility = (booking, now = Date.now()) => {
  if (!booking || booking.status !== 'confirmed') return false;
  const startStr = booking.eventSnapshot?.startDateTime;
  if (!startStr) return false;
  const start = new Date(startStr).getTime();
  if (Number.isNaN(start)) return false;
  return start > now;
};
