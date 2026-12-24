import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canReviewBooking,
  computeAverageRating,
  getVisibleReviews,
  maskCustomerName,
  validateReviewInput,
} from './reviewLogic';
import type { BookingRecord, ReviewRecord } from '../types/booking';

const BASE_BOOKING: BookingRecord = {
  bookingId: 'FTB-1042',
  customerName: 'Ali Raza',
  customerPhone: '0307-2641125',
  barberId: 'zain',
  serviceIds: ['svc-skin-fade'],
  totalPrice: 1500,
  totalDuration: 45,
  date: '2026-12-23',
  timeSlot: '18:00',
  status: 'Completed',
  createdAt: '2026-12-23T12:00:00.000Z',
};

const BASE_REVIEW: ReviewRecord = {
  reviewId: 'REV-1',
  bookingId: 'FTB-1042',
  customerName: 'Ali Raza',
  displayName: 'Ali R.',
  barberId: 'zain',
  serviceName: 'Signature Taper / Skin Fade',
  rating: 5,
  comment: 'Cleanest skin fade in Clifton, zero wait.',
  date: '2026-12-23',
  hidden: false,
  createdAt: '2026-12-23T19:00:00.000Z',
};

test('maskCustomerName masks last name to initial for public display', () => {
  assert.equal(maskCustomerName('Ali Raza'), 'Ali R.');
  assert.equal(maskCustomerName('Usman Khan Niazi'), 'Usman N.');
  assert.equal(maskCustomerName('Bilal'), 'Bilal');
  assert.equal(maskCustomerName('   '), 'Client');
});

test('canReviewBooking strictly requires Completed status and blocks duplicates', () => {
  assert.deepEqual(canReviewBooking(BASE_BOOKING, []), { eligible: true });

  assert.equal(
    canReviewBooking({ ...BASE_BOOKING, status: 'Confirmed' }, []).reason,
    'not-completed'
  );
  assert.equal(
    canReviewBooking({ ...BASE_BOOKING, status: 'Cancelled' }, []).reason,
    'not-completed'
  );
  assert.equal(
    canReviewBooking({ ...BASE_BOOKING, status: 'Blocked' }, []).reason,
    'blocked'
  );

  // Already reviewed booking is locked even if hidden by admin
  assert.equal(
    canReviewBooking(BASE_BOOKING, [BASE_REVIEW]).reason,
    'already-reviewed'
  );
  assert.equal(
    canReviewBooking(BASE_BOOKING, [{ ...BASE_REVIEW, hidden: true }]).reason,
    'already-reviewed'
  );
});

test('validateReviewInput checks star rating range and comment length', () => {
  assert.equal(validateReviewInput(5, 'Sharp fade and zero wait!').ok, true);
  assert.equal(validateReviewInput(0, 'Sharp fade and zero wait!').ok, false);
  assert.equal(validateReviewInput(6, 'Sharp fade and zero wait!').ok, false);
  assert.equal(validateReviewInput(4, 'ok').ok, false);
  assert.equal(validateReviewInput(4, 'x'.repeat(401)).ok, false);
});

test('getVisibleReviews and computeAverageRating exclude hidden reviews', () => {
  const reviews: ReviewRecord[] = [
    { ...BASE_REVIEW, reviewId: 'REV-1', rating: 5, date: '2026-12-21', hidden: false },
    { ...BASE_REVIEW, reviewId: 'REV-2', rating: 4, date: '2026-12-23', hidden: false },
    { ...BASE_REVIEW, reviewId: 'REV-3', rating: 1, date: '2026-12-24', hidden: true },
  ];

  const visible = getVisibleReviews(reviews);
  assert.equal(visible.length, 2);
  assert.equal(visible[0].reviewId, 'REV-2'); // newest first

  const stats = computeAverageRating(reviews);
  assert.equal(stats.count, 2);
  assert.equal(stats.average, 4.5);
});
