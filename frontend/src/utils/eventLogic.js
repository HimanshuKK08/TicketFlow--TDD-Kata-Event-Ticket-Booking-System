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

export const getSeatBarInfo = (event) => {
  const total = Number(event?.totalSeats) || 0;
  const available = Math.max(0, Number(event?.availableSeats) || 0);

  if (available <= 0 || total <= 0) {
    return { bookedPct: 100, label: 'Sold out', isFillingFast: false };
  }

  const booked = Math.max(0, total - available);
  const ratio = booked / total;
  const bookedPct = ratio * 100;

  return {
    bookedPct,
    label: `${booked} booked · ${available} left`,
    isFillingFast: ratio >= 0.75,
  };
};

export const getCategoryVisuals = (category = '') => {
  const key = String(category).trim().toLowerCase();

  if (key === 'concert') {
    return {
      gradientStyle:
        'linear-gradient(135deg, #211C4E 0%, #6B265C 55%, #D6336C 100%)',
      patternClass: 'pattern-rings',
    };
  }

  if (key === 'sports') {
    return {
      gradientStyle:
        'linear-gradient(155deg, #211C4E 0%, #5B245A 50%, #D6336C 100%)',
      patternClass: 'pattern-stripes',
    };
  }

  if (key === 'conference') {
    return {
      gradientStyle:
        'linear-gradient(115deg, #211C4E 0%, #4E2258 55%, #D6336C 100%)',
      patternClass: 'pattern-dots',
    };
  }

  if (key === 'theatre') {
    return {
      gradientStyle:
        'linear-gradient(180deg, #211C4E 0%, #6D265D 60%, #D6336C 100%)',
      patternClass: 'pattern-curtain',
    };
  }

  return {
    gradientStyle:
      'linear-gradient(145deg, #211C4E 0%, #63255B 55%, #D6336C 100%)',
    patternClass: 'pattern-grid',
  };
};

export const getCalendarTileParts = (isoString) => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { day: '--', month: '---', weekdayTime: '—' };
  }

  const day = String(date.getDate());
  const month = date.toLocaleString(undefined, { month: 'short' });
  const weekday = date.toLocaleString(undefined, { weekday: 'short' });
  const time = date.toLocaleString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  return {
    day,
    month,
    weekdayTime: `${weekday} · ${time}`,
  };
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
