import type { BookingRecord, ReviewRecord } from '../types/booking';

export const MIN_REVIEW_LENGTH = 5;
export const MAX_REVIEW_LENGTH = 400;

/**
 * Masks a full customer name for public display (e.g., "Ali Raza" -> "Ali R.").
 */
export function maskCustomerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Client';
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const lastInitial = parts[parts.length - 1][0]?.toUpperCase() ?? '';
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

export interface ReviewEligibility {
  eligible: boolean;
  reason?: 'not-completed' | 'already-reviewed' | 'blocked';
  existingReview?: ReviewRecord;
}

/**
 * Strictly checks whether a booking is eligible to submit a verified review:
 * - Blocked records can never be reviewed
 * - Only bookings with status === 'Completed' are eligible
 * - Each booking can only submit one review (even if hidden by admin)
 */
export function canReviewBooking(
  booking: BookingRecord,
  existingReviews: ReviewRecord[]
): ReviewEligibility {
  if (booking.status === 'Blocked') {
    return { eligible: false, reason: 'blocked' };
  }

  const existingReview = existingReviews.find(
    (r) => r.bookingId.toUpperCase() === booking.bookingId.toUpperCase()
  );

  if (existingReview) {
    return { eligible: false, reason: 'already-reviewed', existingReview };
  }

  if (booking.status !== 'Completed') {
    return { eligible: false, reason: 'not-completed' };
  }

  return { eligible: true };
}

export function validateReviewInput(
  rating: number,
  comment: string
): { ok: boolean; error?: string } {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Please select a star rating from 1 to 5.' };
  }
  const trimmed = comment.trim();
  if (trimmed.length < MIN_REVIEW_LENGTH) {
    return {
      ok: false,
      error: `Please write at least ${MIN_REVIEW_LENGTH} characters about your visit.`,
    };
  }
  if (trimmed.length > MAX_REVIEW_LENGTH) {
    return {
      ok: false,
      error: `Please keep your comment under ${MAX_REVIEW_LENGTH} characters.`,
    };
  }
  return { ok: true };
}

export function getVisibleReviews(reviews: ReviewRecord[]): ReviewRecord[] {
  return reviews
    .filter((r) => !r.hidden)
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export function computeAverageRating(reviews: ReviewRecord[]): {
  average: number;
  count: number;
} {
  const visible = getVisibleReviews(reviews);
  if (visible.length === 0) return { average: 0, count: 0 };
  const sum = visible.reduce((acc, r) => acc + r.rating, 0);
  return {
    average: Math.round((sum / visible.length) * 10) / 10,
    count: visible.length,
  };
}
