import { SERVICE_MAP } from '../data/catalog';
import type { BookingRecord, ReviewRecord } from '../types/booking';
import { formatDateISO } from '../utils/bookingLogic';
import {
  canReviewBooking,
  maskCustomerName,
  validateReviewInput,
} from '../utils/reviewLogic';

const REVIEWS_STORAGE_KEY = 'fadetheblade_salon_reviews_v1';

function pastDateISO(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return formatDateISO(dt);
}

export function createSeedReviews(): ReviewRecord[] {
  const d3 = pastDateISO(3);
  const d2 = pastDateISO(2);
  const d1 = pastDateISO(1);

  return [
    {
      reviewId: 'REV-1001',
      bookingId: 'FTB-1001',
      customerName: 'Ali Raza',
      displayName: 'Ali R.',
      barberId: 'zain',
      serviceName: 'Signature Taper / Skin Fade',
      rating: 5,
      comment:
        'Cleanest skin fade in Clifton, zero wait. Zain dialed the taper exactly how I asked.',
      date: d3,
      hidden: false,
      createdAt: `${d3}T19:10:00.000Z`,
    },
    {
      reviewId: 'REV-1002',
      bookingId: 'FTB-1002',
      customerName: 'Hamza Tariq',
      displayName: 'Hamza T.',
      barberId: 'hamza',
      serviceName: 'The Fade The Blade Signature',
      rating: 5,
      comment:
        'Hot towel finish and beard line-up were razor sharp. Walked in at my booked slot and straight to the chair.',
      date: d2,
      hidden: false,
      createdAt: `${d2}T21:00:00.000Z`,
    },
    {
      reviewId: 'REV-1003',
      bookingId: 'FTB-1003',
      customerName: 'Saad Qureshi',
      displayName: 'Saad Q.',
      barberId: 'bilal',
      serviceName: 'Textured Crop / Curly Fringe Styling',
      rating: 5,
      comment:
        'Finally a barbershop near Teen Talwar that actually understands textured hair. Easy booking and spotless lounge.',
      date: d1,
      hidden: false,
      createdAt: `${d1}T17:20:00.000Z`,
    },
  ];
}

function readReviews(): ReviewRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createSeedReviews();
  }
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedReviews();
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback cleanly
  }
  return createSeedReviews();
}

function writeReviews(reviews: ReviewRecord[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
  } catch {
    // Ignore storage quota errors
  }
}

let cache: ReviewRecord[] = readReviews();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === REVIEWS_STORAGE_KEY) {
      cache = readReviews();
      notify();
    }
  });
}

export interface SubmitReviewResult {
  ok: boolean;
  review?: ReviewRecord;
  error?: string;
}

export const reviewStore = {
  getAll: (): ReviewRecord[] => cache,

  submitForBooking: (
    booking: BookingRecord,
    rating: number,
    comment: string
  ): SubmitReviewResult => {
    const freshest = typeof window !== 'undefined' ? readReviews() : cache;
    const eligibility = canReviewBooking(booking, freshest);
    if (!eligibility.eligible) {
      return {
        ok: false,
        error:
          eligibility.reason === 'already-reviewed'
            ? 'This appointment has already been reviewed.'
            : 'You can leave a verified comment once your appointment is completed.',
      };
    }

    const validation = validateReviewInput(rating, comment);
    if (!validation.ok) {
      return { ok: false, error: validation.error };
    }

    const primaryServiceName =
      booking.serviceIds
        .map((id) => SERVICE_MAP[id]?.name)
        .filter((name): name is string => Boolean(name))
        .join(', ') || 'Grooming Service';

    const review: ReviewRecord = {
      reviewId: `REV-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      bookingId: booking.bookingId,
      customerName: booking.customerName,
      displayName: maskCustomerName(booking.customerName),
      barberId: booking.barberId,
      serviceName: primaryServiceName,
      rating,
      comment: comment.trim(),
      date: booking.date,
      hidden: false,
      createdAt: new Date().toISOString(),
    };

    cache = [review, ...freshest];
    writeReviews(cache);
    notify();
    return { ok: true, review };
  },

  toggleHidden: (reviewId: string) => {
    cache = cache.map((r) => (r.reviewId === reviewId ? { ...r, hidden: !r.hidden } : r));
    writeReviews(cache);
    notify();
  },

  remove: (reviewId: string) => {
    cache = cache.filter((r) => r.reviewId !== reviewId);
    writeReviews(cache);
    notify();
  },

  reset: () => {
    cache = createSeedReviews();
    writeReviews(cache);
    notify();
  },

  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
