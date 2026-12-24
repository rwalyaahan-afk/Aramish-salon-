import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluatePinAttempt,
  hashPin,
  isValidPinFormat,
  LOCKOUT_DURATION_MS,
  verifyPinMatch,
} from './adminAuth';
import {
  buildReminderQueue,
  buildWhatsAppReminderUrl,
  createReminderLogEntry,
  findPendingAutoReminders,
  isDueForOneHourReminder,
} from './reminderLogic';
import type { BookingRecord } from '../types/booking';

test('hashPin and verifyPinMatch accept valid PIN and reject wrong PIN', () => {
  const digest = hashPin('1234');
  assert.notEqual(digest, '1234');
  assert.equal(verifyPinMatch('1234', digest), true);
  assert.equal(verifyPinMatch('9999', digest), false);
  assert.equal(isValidPinFormat('1234'), true);
  assert.equal(isValidPinFormat('123'), false);
  assert.equal(isValidPinFormat('abcd'), false);
});

test('evaluatePinAttempt locks after 3 failed attempts for 30 seconds', () => {
  const stored = hashPin('4821');
  const t0 = 1_000_000;

  const r1 = evaluatePinAttempt('1111', stored, { failedAttempts: 0, lockedUntil: null }, t0);
  assert.equal(r1.success, false);
  assert.equal(r1.lockedSeconds, 0);
  assert.equal(r1.nextLockout.failedAttempts, 1);

  const r2 = evaluatePinAttempt('2222', stored, r1.nextLockout, t0 + 1000);
  assert.equal(r2.success, false);
  assert.equal(r2.lockedSeconds, 0);
  assert.equal(r2.nextLockout.failedAttempts, 2);

  const r3 = evaluatePinAttempt('3333', stored, r2.nextLockout, t0 + 2000);
  assert.equal(r3.success, false);
  assert.equal(r3.lockedSeconds, 30);
  assert.equal(r3.error, 'Too many attempts. Locked for 30s');
  assert.equal(r3.nextLockout.lockedUntil, t0 + 2000 + LOCKOUT_DURATION_MS);

  // Even correct PIN is rejected while locked
  const duringLock = evaluatePinAttempt('4821', stored, r3.nextLockout, t0 + 12_000);
  assert.equal(duringLock.success, false);
  assert.equal(duringLock.lockedSeconds, 20);

  // After 30s expires, correct PIN succeeds and resets attempts
  const afterLock = evaluatePinAttempt('4821', stored, r3.nextLockout, t0 + 35_000);
  assert.equal(afterLock.success, true);
  assert.equal(afterLock.nextLockout.failedAttempts, 0);
  assert.equal(afterLock.nextLockout.lockedUntil, null);
});

const SAMPLE_BOOKING: BookingRecord = {
  bookingId: 'ARM-2001',
  customerName: 'Bilal Ahmed',
  customerPhone: '0321-5551234',
  barberId: 'zain',
  serviceIds: ['svc-skin-fade'],
  totalPrice: 1500,
  totalDuration: 45,
  date: '2026-12-25',
  timeSlot: '15:00',
  status: 'Confirmed',
  createdAt: '2026-12-24T09:00:00.000Z',
};

test('isDueForOneHourReminder triggers strictly inside (0, 60] minutes window', () => {
  const ninetyMinBefore = new Date(2026, 11, 25, 13, 30).getTime();
  const sixtyMinBefore = new Date(2026, 11, 25, 14, 0).getTime();
  const twentyMinBefore = new Date(2026, 11, 25, 14, 40).getTime();
  const pastTime = new Date(2026, 11, 25, 15, 5).getTime();

  assert.equal(isDueForOneHourReminder(SAMPLE_BOOKING, ninetyMinBefore), false);
  assert.equal(isDueForOneHourReminder(SAMPLE_BOOKING, sixtyMinBefore), true);
  assert.equal(isDueForOneHourReminder(SAMPLE_BOOKING, twentyMinBefore), true);
  assert.equal(isDueForOneHourReminder(SAMPLE_BOOKING, pastTime), false);
  assert.equal(
    isDueForOneHourReminder({ ...SAMPLE_BOOKING, status: 'Cancelled' }, sixtyMinBefore),
    false
  );
});

test('findPendingAutoReminders skips already-sent entries and formats WhatsApp URL', () => {
  const nowMs = new Date(2026, 11, 25, 14, 5).getTime();
  const pending = findPendingAutoReminders([SAMPLE_BOOKING], [], nowMs);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].state, 'Due Now');
  assert.ok(pending[0].whatsappUrl.startsWith('https://wa.me/923215551234?text='));

  const log = createReminderLogEntry(pending[0], 'auto', nowMs);
  const afterSent = findPendingAutoReminders([SAMPLE_BOOKING], [log], nowMs);
  assert.equal(afterSent.length, 0);

  const queue = buildReminderQueue([SAMPLE_BOOKING], [log], nowMs);
  assert.equal(queue[0].state, 'Sent');
});

test('buildWhatsAppReminderUrl encodes 1-hour reminder text with customer phone', () => {
  const url = buildWhatsAppReminderUrl(SAMPLE_BOOKING, 'Zain', ['Signature Taper / Skin Fade']);
  assert.ok(url.includes('https://wa.me/923215551234'));
  assert.ok(url.includes('ARM-2001'));
  assert.ok(url.includes(encodeURIComponent('in 1 hour')));
});
