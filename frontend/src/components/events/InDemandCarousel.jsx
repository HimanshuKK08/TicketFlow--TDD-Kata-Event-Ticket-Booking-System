import { useEffect, useRef, useState } from 'react';
import { formatDateTime } from '../../utils/formatters';
import { formatCategoryLabel, formatPrice } from '../../utils/eventLogic';
import {
  formatCountdown,
  getInDemandBadges,
  getInDemandEvents,
} from '../../utils/demandScore';
import { CategoryIcon } from './CategoryIcon';

export function InDemandCarousel({ events = [], onBook }) {
  const slides = getInDemandEvents(events);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0);
    }
  }, [slides.length, activeIndex]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return undefined;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length, isPaused]);

  if (slides.length === 0) return null;

  const goToPrev = () =>
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goToNext = () =>
    setActiveIndex((prev) => (prev + 1) % slides.length);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || slides.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goToNext();
      else goToPrev();
    }
  };

  return (
    <section
      aria-label="In demand events"
      className="w-full bg-indigo-brand text-white pb-8 pt-4 overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="w-full px-4 lg:px-8 mb-3 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-widest text-white/75">
          In demand
        </h2>

        {slides.length > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous featured event"
              className="w-8 h-8 rounded-full border border-white/25 text-white hover:bg-white/10 flex items-center justify-center text-sm"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goToNext}
              aria-label="Next featured event"
              className="w-8 h-8 rounded-full border border-white/25 text-white hover:bg-white/10 flex items-center justify-center text-sm"
            >
              ›
            </button>
          </div>
        )}
      </div>

      {/* Streaming-style peeking track */}
      <div className="w-full px-4 lg:px-8 overflow-hidden">
        <div
          className="flex gap-4 lg:gap-6 transition-transform duration-500 ease-out"
          style={{
            transform: `translateX(calc(-${activeIndex} * (${
              slides.length > 1 ? '86%' : '100%'
            } + 1rem)))`,
          }}
        >
          {slides.map((event) => {
            const badges = getInDemandBadges(event);
            const pctAvailable =
              event.totalSeats > 0
                ? Math.max(
                    0,
                    Math.min(100, (event.availableSeats / event.totalSeats) * 100)
                  )
                : 0;

            return (
              <div
                key={event.id}
                className={`${
                  slides.length > 1 ? 'w-[86%] shrink-0' : 'w-full shrink-0'
                } relative rounded-2xl bg-white/10 border border-white/15 p-6 lg:p-10 min-h-[320px] md:min-h-[380px] flex flex-col md:flex-row items-stretch justify-between gap-6 overflow-hidden`}
              >
                {/* Faint category icon in background */}
                <CategoryIcon
                  category={event.category}
                  className="w-56 h-56 text-white/10 absolute -right-6 -bottom-6 pointer-events-none"
                />

                {/* Left Side */}
                <div className="relative z-10 flex-1 flex flex-col justify-between gap-4 max-w-2xl">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
                        {formatCategoryLabel(event.category)}
                      </span>
                      {badges.map((badge) => (
                        <span
                          key={badge}
                          className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-rose-brand text-white"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>

                    <h3 className="text-2xl md:text-4xl font-extrabold font-display leading-tight text-white">
                      {event.name}
                    </h3>

                    {event.description && (
                      <p className="mt-2 text-sm md:text-base text-white/80 line-clamp-2">
                        {event.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-white/90">
                      <span>{formatDateTime(event.startDateTime)}</span>
                      <span>&middot;</span>
                      <span>{event.venue}</span>
                      <span>&middot;</span>
                      <span className="font-bold tabular-nums text-white">
                        {formatPrice(event.ticketPrice)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onBook(event)}
                      className="px-6 py-2.5 rounded-xl bg-rose-brand text-white text-sm font-semibold hover:bg-rose-brand/90 transition-colors"
                    >
                      Book tickets
                    </button>
                  </div>
                </div>

                {/* Right Side */}
                <div className="relative z-10 md:w-64 flex flex-col justify-between md:items-end md:text-right gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-white/70">
                      Starts
                    </p>
                    <p className="text-3xl md:text-4xl font-extrabold font-display text-white tabular-nums">
                      {formatCountdown(event.startDateTime)}
                    </p>
                  </div>

                  <div className="w-full md:w-56 space-y-1.5">
                    <div className="flex justify-between text-xs text-white/85 tabular-nums">
                      <span>Seats remaining</span>
                      <span className="font-semibold">
                        {event.availableSeats} / {event.totalSeats}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-rose-brand"
                        style={{ width: `${pctAvailable}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {slides.length > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={idx === activeIndex}
              onClick={() => setActiveIndex(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === activeIndex
                  ? 'w-6 bg-rose-brand'
                  : 'w-2 bg-white/35 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
