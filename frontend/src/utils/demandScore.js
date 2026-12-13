const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

export const calculateDemandScore = (event, now = Date.now()) => {
  const totalSeats = Number(event?.totalSeats) || 0;
  const availableSeats = Number(event?.availableSeats) || 0;
  const bookedRatio =
    totalSeats > 0 ? Math.max(0, Math.min(1, 1 - availableSeats / totalSeats)) : 0;

  const startMs = new Date(event?.startDateTime).getTime();
  const daysUntilStart = Number.isNaN(startMs)
    ? 14
    : Math.max(0, (startMs - now) / DAY_MS);
  const urgencyScore = Math.max(0, 1 - daysUntilStart / 14);

  return 0.6 * bookedRatio + 0.4 * urgencyScore;
};

export const getInDemandEvents = (events = [], now = Date.now()) =>
  events
    .filter((event) => {
      const startMs = new Date(event.startDateTime).getTime();
      return (
        !Number.isNaN(startMs) &&
        startMs > now &&
        event.totalSeats > 0 &&
        event.availableSeats > 0
      );
    })
    .map((event) => ({
      event,
      score: calculateDemandScore(event, now),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((entry) => entry.event);

export const getInDemandBadges = (event, now = Date.now()) => {
  const badges = [];
  const total = Number(event?.totalSeats) || 0;
  const avail = Number(event?.availableSeats) || 0;
  if (total > 0 && 1 - avail / total >= 0.75) {
    badges.push('Filling fast');
  }
  const startMs = new Date(event?.startDateTime).getTime();
  if (!Number.isNaN(startMs) && startMs > now && startMs - now <= 48 * HOUR_MS) {
    badges.push('Starts soon');
  }
  return badges;
};

export const formatCountdown = (startDateTime, now = Date.now()) => {
  const diff = new Date(startDateTime).getTime() - now;
  if (Number.isNaN(diff) || diff <= 0) return 'Starting now';

  const days = Math.floor(diff / DAY_MS);
  if (days >= 1) {
    return `in ${days} ${days === 1 ? 'day' : 'days'}`;
  }

  const hours = Math.floor(diff / HOUR_MS);
  if (hours >= 1) {
    return `in ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }

  const mins = Math.max(1, Math.floor(diff / (60 * 1000)));
  return `in ${mins} ${mins === 1 ? 'min' : 'mins'}`;
};
