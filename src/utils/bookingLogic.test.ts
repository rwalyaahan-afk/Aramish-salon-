import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppConfirmationUrl,
  calculateDashboardKPIs,
  calculateServicesTotals,
  computeTimeSlotOptions,
  filterCustomerBookings,
  findConflictingBooking,
  formatPakistanPhone,
  generate14DayStrip,
  generateBookingId,
  generateDailyTimeSlots,
  isPastTimeSlot,
  isValidPakistanPhone,
  rangesOverlap,
  resolveBarberForBooking,
  SLOT_TAKEN_ERROR,
} from './bookingLogic';
import type { BookingRecord } from '../types/booking';

const SAMPLE_DATE = '2026-12-25';

function makeBooking(overrides: Partial<BookingRecord>): BookingRecord {
  return {
    bookingId: 'ARM-1041',
    customerName: 'Daniyal Siddiqui',
    customerPhone: '0300-2419876',
    barberId: 'zain',
    serviceIds: ['svc-skin-fade'],
    totalPrice: 1500,
    totalDuration: 45,
    date: SAMPLE_DATE,
    timeSlot: '15:00',
    status: 'Confirmed',
    createdAt: '2026-12-24T08:00:00.000Z',
    ...overrides,
  };
}

test('generateDailyTimeSlots produces 30-min intervals from 11:00 to 22:30', () => {
  const slots = generateDailyTimeSlots();
  assert.equal(slots.length, 24);
  assert.equal(slots[0], '11:00');
  assert.equal(slots[slots.length - 1], '22:30');
});

test('generate14DayStrip produces 14 sequential dates with today flagged first', () => {
  const strip = generate14DayStrip(new Date(2026, 11, 24));
  assert.equal(strip.length, 14);
  assert.equal(strip[0].date, '2026-12-24');
  assert.equal(strip[0].isToday, true);
  assert.equal(strip[1].isToday, false);
  assert.equal(strip[13].date, '2027-01-06');
});

test('calculateServicesTotals sums multiple services accurately', () => {
  const res = calculateServicesTotals(['svc-skin-fade', 'svc-beard-trim']);
  assert.equal(res.totalPrice, 2400);
  assert.equal(res.totalDuration, 75);
  assert.equal(res.services.length, 2);
});

test('rangesOverlap detects partial overlap and permits back-to-back slots', () => {
  assert.equal(rangesOverlap(900, 45, 930, 30), true); // 15:00-15:45 vs 15:30-16:00
  assert.equal(rangesOverlap(900, 45, 870, 45), true); // 15:00-15:45 vs 14:30-15:15
  assert.equal(rangesOverlap(900, 60, 960, 30), false); // 15:00-16:00 vs 16:00-16:30
});

test('findConflictingBooking ignores Cancelled bookings and matches overlapping duration', () => {
  const bookings: BookingRecord[] = [
    makeBooking({ bookingId: 'ARM-1041', barberId: 'zain', timeSlot: '15:00', totalDuration: 60, status: 'Confirmed' }),
    makeBooking({ bookingId: 'ARM-1042', barberId: 'zain', timeSlot: '17:00', totalDuration: 45, status: 'Cancelled' }),
  ];

  // 14:30 with 60m duration overlaps 15:00-16:00
  assert.ok(findConflictingBooking(bookings, 'zain', SAMPLE_DATE, '14:30', 60));
  // 15:30 overlaps 15:00-16:00
  assert.ok(findConflictingBooking(bookings, 'zain', SAMPLE_DATE, '15:30', 30));
  // 16:00 does NOT overlap 15:00-16:00
  assert.equal(findConflictingBooking(bookings, 'zain', SAMPLE_DATE, '16:00', 45), undefined);
  // Cancelled booking at 17:00 frees up the slot
  assert.equal(findConflictingBooking(bookings, 'zain', SAMPLE_DATE, '17:00', 45), undefined);
  // Different barber at 15:00 is free
  assert.equal(findConflictingBooking(bookings, 'hamza', SAMPLE_DATE, '15:00', 45), undefined);
});

test('computeTimeSlotOptions disables past slots, booked slots, blocked slots, and closing overflows', () => {
  const now = new Date(2026, 11, 25, 13, 15); // 1:15 PM on 2026-12-25
  const bookings: BookingRecord[] = [
    makeBooking({ bookingId: 'ARM-1041', barberId: 'zain', timeSlot: '15:00', totalDuration: 60, status: 'Confirmed' }),
    makeBooking({ bookingId: 'ARM-1042', barberId: 'zain', timeSlot: '18:00', totalDuration: 30, status: 'Blocked' }),
  ];

  const options = computeTimeSlotOptions(bookings, 'zain', SAMPLE_DATE, 45, now);
  const byTime = Object.fromEntries(options.map((o) => [o.timeSlot, o]));

  assert.equal(byTime['13:00'].state, 'past');
  assert.equal(byTime['13:30'].state, 'available');
  assert.equal(byTime['14:30'].state, 'booked'); // 45m overlaps 15:00
  assert.equal(byTime['15:00'].state, 'booked');
  assert.equal(byTime['15:30'].state, 'booked');
  assert.equal(byTime['16:00'].state, 'available');
  assert.equal(byTime['18:00'].state, 'blocked');
  assert.equal(byTime['22:30'].state, 'closing'); // 22:30 + 45m exceeds 23:00
});

test('resolveBarberForBooking assigns free barber for "any" and rejects when all taken', () => {
  const bookings: BookingRecord[] = [
    makeBooking({ bookingId: 'ARM-1', barberId: 'zain', timeSlot: '15:00', totalDuration: 45 }),
    makeBooking({ bookingId: 'ARM-2', barberId: 'hamza', timeSlot: '15:00', totalDuration: 45 }),
  ];

  const anyRes = resolveBarberForBooking(bookings, 'any', SAMPLE_DATE, '15:00', 45);
  assert.equal(anyRes.assignedBarberId, 'bilal');

  const fullBookings = [
    ...bookings,
    makeBooking({ bookingId: 'ARM-3', barberId: 'bilal', timeSlot: '15:00', totalDuration: 45 }),
  ];
  const takenRes = resolveBarberForBooking(fullBookings, 'any', SAMPLE_DATE, '15:00', 45);
  assert.equal(takenRes.assignedBarberId, null);
  assert.equal(takenRes.error, SLOT_TAKEN_ERROR);
});

test('isPastTimeSlot handles past dates, today, and future dates', () => {
  const now = new Date(2026, 11, 24, 14, 10);
  assert.equal(isPastTimeSlot('2026-12-23', '20:00', now), true);
  assert.equal(isPastTimeSlot('2026-12-24', '14:00', now), true);
  assert.equal(isPastTimeSlot('2026-12-24', '14:30', now), false);
  assert.equal(isPastTimeSlot('2026-12-25', '11:00', now), false);
});

test('generateBookingId increments cleanly and avoids collisions', () => {
  const existing = [
    makeBooking({ bookingId: 'ARM-1041' }),
    makeBooking({ bookingId: 'ARM-1049' }),
  ];
  assert.equal(generateBookingId(existing), 'ARM-1050');
});

test('Pakistan phone validation and formatting', () => {
  assert.equal(isValidPakistanPhone('0300-1234567'), true);
  assert.equal(isValidPakistanPhone('03211234567'), true);
  assert.equal(isValidPakistanPhone('+923331234567'), true);
  assert.equal(isValidPakistanPhone('021-3581234'), false);
  assert.equal(formatPakistanPhone('+923331234567'), '0333-1234567');
});

test('filterCustomerBookings matches by ID or phone and ignores Blocked records', () => {
  const bookings: BookingRecord[] = [
    makeBooking({ bookingId: 'ARM-1041', customerPhone: '0300-2419876', status: 'Confirmed' }),
    makeBooking({ bookingId: 'ARM-1042', customerPhone: 'Walk-in', status: 'Blocked' }),
  ];
  assert.equal(filterCustomerBookings(bookings, 'arm-1041').length, 1);
  assert.equal(filterCustomerBookings(bookings, '03002419876').length, 1);
  assert.equal(filterCustomerBookings(bookings, 'ARM-1042').length, 0);
});

test('buildWhatsAppConfirmationUrl encodes booking details properly', () => {
  const b = makeBooking({ bookingId: 'ARM-1055', customerName: 'Ali Raza', totalPrice: 2400 });
  const url = buildWhatsAppConfirmationUrl(b, 'Zain', ['Signature Taper / Skin Fade']);
  assert.ok(url.startsWith('https://wa.me/'));
  assert.ok(url.includes('ARM-1055'));
  assert.ok(url.includes(encodeURIComponent('PKR 2,400')));
});

test('calculateDashboardKPIs counts revenue and statuses accurately excluding cancelled & blocked', () => {
  const bookings: BookingRecord[] = [
    makeBooking({ bookingId: 'ARM-1', totalPrice: 1500, status: 'Confirmed' }),
    makeBooking({ bookingId: 'ARM-2', totalPrice: 2200, status: 'Completed' }),
    makeBooking({ bookingId: 'ARM-3', totalPrice: 1200, status: 'Cancelled' }),
    makeBooking({ bookingId: 'ARM-4', totalPrice: 0, status: 'Blocked' }),
  ];
  const kpis = calculateDashboardKPIs(bookings, SAMPLE_DATE);
  assert.equal(kpis.todaysBookings, 2);
  assert.equal(kpis.totalRevenue, 3700);
  assert.equal(kpis.completedCount, 1);
  assert.equal(kpis.pendingCount, 1);
  assert.equal(kpis.blockedCount, 1);
});
