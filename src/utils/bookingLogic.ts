import { ANY_BARBER_ID, BARBERS, SALON_INFO, SERVICE_MAP } from '../data/catalog';
import type {
  Barber,
  BookingRecord,
  DateStripItem,
  ServiceItem,
  SlotAvailabilityState,
  TimeSlotOption,
} from '../types/booking';

export const SLOT_TAKEN_ERROR =
  'Sorry, this slot was just taken! Please pick another available time.';

export function formatPKR(amount: number): string {
  return `PKR ${amount.toLocaleString('en-PK')}`;
}

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseTimeToMinutes(timeSlot: string): number {
  const [hStr, mStr] = timeSlot.split(':');
  const hours = Number(hStr);
  const minutes = Number(mStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return 0;
  }
  return hours * 60 + minutes;
}

export function formatTime12Hour(timeSlot: string): string {
  const [hStr, mStr] = timeSlot.split(':');
  const hours24 = Number(hStr);
  const minutes = Number(mStr);
  if (Number.isNaN(hours24) || Number.isNaN(minutes)) return timeSlot;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function formatHumanDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function generate14DayStrip(referenceDate: Date = new Date()): DateStripItem[] {
  const items: DateStripItem[] = [];
  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  for (let i = 0; i < 14; i++) {
    const dt = new Date(start);
    dt.setDate(start.getDate() + i);
    items.push({
      date: formatDateISO(dt),
      dayShort: dt.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(dt.getDate()),
      monthShort: dt.toLocaleDateString('en-US', { month: 'short' }),
      isToday: i === 0,
    });
  }
  return items;
}

/**
 * Generates 30-minute slot strings from 11:00 to 22:30 (24 slots/day).
 */
export function generateDailyTimeSlots(
  openHour: number = SALON_INFO.openHour,
  closeHour: number = SALON_INFO.closeHour,
  stepMinutes: number = SALON_INFO.slotStepMinutes
): string[] {
  const slots: string[] = [];
  const startMin = openHour * 60;
  const endMin = closeHour * 60; // exclusive upper bound; last slot starts at 22:30
  for (let min = startMin; min < endMin; min += stepMinutes) {
    const h = String(Math.floor(min / 60)).padStart(2, '0');
    const m = String(min % 60).padStart(2, '0');
    slots.push(`${h}:${m}`);
  }
  return slots;
}

export function calculateServicesTotals(
  serviceIds: string[],
  serviceLookup: Record<string, ServiceItem> = SERVICE_MAP
): { totalPrice: number; totalDuration: number; services: ServiceItem[] } {
  const services: ServiceItem[] = [];
  let totalPrice = 0;
  let totalDuration = 0;

  for (const id of serviceIds) {
    const item = serviceLookup[id];
    if (item) {
      services.push(item);
      totalPrice += item.price;
      totalDuration += item.duration;
    }
  }
  return { totalPrice, totalDuration, services };
}

/**
 * Returns true if two time intervals [startA, startA + durA) and [startB, startB + durB) overlap.
 */
export function rangesOverlap(
  startA: number,
  durationA: number,
  startB: number,
  durationB: number
): boolean {
  const endA = startA + Math.max(durationA, 1);
  const endB = startB + Math.max(durationB, 1);
  return startA < endB && startB < endA;
}

export function isActiveOccupancy(booking: BookingRecord): boolean {
  return booking.status !== 'Cancelled';
}

export function getSlotEndMinutes(timeSlot: string, durationMinutes: number): number {
  return parseTimeToMinutes(timeSlot) + Math.max(durationMinutes, SALON_INFO.slotStepMinutes);
}

/**
 * Checks whether a specific barber has any non-cancelled booking overlapping [timeSlot, timeSlot + duration).
 */
export function findConflictingBooking(
  bookings: BookingRecord[],
  barberId: string,
  date: string,
  timeSlot: string,
  durationMinutes: number
): BookingRecord | undefined {
  const reqStart = parseTimeToMinutes(timeSlot);
  const reqDuration = Math.max(durationMinutes, SALON_INFO.slotStepMinutes);

  return bookings.find((b) => {
    if (!isActiveOccupancy(b)) return false;
    if (b.date !== date) return false;
    if (b.barberId !== barberId) return false;
    const bStart = parseTimeToMinutes(b.timeSlot);
    return rangesOverlap(reqStart, reqDuration, bStart, b.totalDuration);
  });
}

export function isPastTimeSlot(date: string, timeSlot: string, now: Date = new Date()): boolean {
  const todayISO = formatDateISO(now);
  if (date < todayISO) return true;
  if (date > todayISO) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const slotMinutes = parseTimeToMinutes(timeSlot);
  return slotMinutes <= nowMinutes;
}

/**
 * Determines which barbers are free for a requested date, timeSlot, and duration.
 */
export function getAvailableBarberIdsForSlot(
  bookings: BookingRecord[],
  date: string,
  timeSlot: string,
  durationMinutes: number,
  barbers: Barber[] = BARBERS
): string[] {
  return barbers
    .filter((barber) => !findConflictingBooking(bookings, barber.id, date, timeSlot, durationMinutes))
    .map((barber) => barber.id);
}

/**
 * Builds the full time slot grid state for UI rendering.
 */
export function computeTimeSlotOptions(
  bookings: BookingRecord[],
  requestedBarberId: string,
  date: string,
  selectedDuration: number,
  now: Date = new Date(),
  barbers: Barber[] = BARBERS
): TimeSlotOption[] {
  const duration = selectedDuration > 0 ? selectedDuration : SALON_INFO.slotStepMinutes;
  const closingMinutes = SALON_INFO.closeHour * 60;
  const rawSlots = generateDailyTimeSlots();

  return rawSlots.map((timeSlot) => {
    const startMin = parseTimeToMinutes(timeSlot);
    const label = formatTime12Hour(timeSlot);

    if (isPastTimeSlot(date, timeSlot, now)) {
      return {
        timeSlot,
        label,
        state: 'past' as SlotAvailabilityState,
        availableBarberIds: [],
      };
    }

    if (startMin + duration > closingMinutes) {
      return {
        timeSlot,
        label,
        state: 'closing' as SlotAvailabilityState,
        availableBarberIds: [],
        conflictLabel: 'Past 11 PM',
      };
    }

    if (requestedBarberId === ANY_BARBER_ID) {
      const availableBarberIds = getAvailableBarberIdsForSlot(
        bookings,
        date,
        timeSlot,
        duration,
        barbers
      );
      if (availableBarberIds.length > 0) {
        return {
          timeSlot,
          label,
          state: 'available' as SlotAvailabilityState,
          availableBarberIds,
        };
      }
      const allBlocked = barbers.every((barber) => {
        const conflict = findConflictingBooking(bookings, barber.id, date, timeSlot, duration);
        return conflict?.status === 'Blocked';
      });
      return {
        timeSlot,
        label,
        state: allBlocked ? 'blocked' : 'booked',
        availableBarberIds: [],
        conflictLabel: allBlocked ? 'BLOCKED' : 'BOOKED',
      };
    }

    const conflict = findConflictingBooking(bookings, requestedBarberId, date, timeSlot, duration);
    if (conflict) {
      return {
        timeSlot,
        label,
        state: conflict.status === 'Blocked' ? 'blocked' : 'booked',
        availableBarberIds: [],
        conflictLabel: conflict.status === 'Blocked' ? 'BLOCKED' : 'BOOKED',
      };
    }

    return {
      timeSlot,
      label,
      state: 'available' as SlotAvailabilityState,
      availableBarberIds: [requestedBarberId],
    };
  });
}

/**
 * Generates a unique booking ID in the format FTB-XXXX.
 */
export function generateBookingId(existingBookings: BookingRecord[]): string {
  const existingSet = new Set(existingBookings.map((b) => b.bookingId.toUpperCase()));
  // Derive deterministic sequential start above 1040 for clean readability
  let maxNum = 1040;
  for (const b of existingBookings) {
    const match = b.bookingId.match(/^FTB-(\d+)$/i);
    if (match) {
      const num = Number(match[1]);
      if (num > maxNum) maxNum = num;
    }
  }
  let candidate = maxNum + 1;
  while (existingSet.has(`FTB-${candidate}`)) {
    candidate += 1;
  }
  return `FTB-${candidate}`;
}

export function normalizePhone(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

/**
 * Validates Pakistani mobile phone numbers (03XX-XXXXXXX or +923XXXXXXXXX).
 */
export function isValidPakistanPhone(raw: string): boolean {
  const digits = normalizePhone(raw);
  if (digits.length === 11 && digits.startsWith('03')) return true;
  if (digits.length === 12 && digits.startsWith('923')) return true;
  return false;
}

export function formatPakistanPhone(raw: string): string {
  const digits = normalizePhone(raw);
  if (digits.length === 11 && digits.startsWith('03')) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  if (digits.length === 12 && digits.startsWith('923')) {
    const local = `0${digits.slice(2)}`;
    return `${local.slice(0, 4)}-${local.slice(4)}`;
  }
  return raw.trim();
}

export function filterCustomerBookings(
  bookings: BookingRecord[],
  query: string
): BookingRecord[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const upperQuery = trimmed.toUpperCase();
  const phoneDigits = normalizePhone(trimmed);

  return bookings
    .filter((b) => {
      if (b.status === 'Blocked') return false;
      if (b.bookingId.toUpperCase() === upperQuery) return true;
      if (phoneDigits.length >= 6 && normalizePhone(b.customerPhone).includes(phoneDigits)) {
        return true;
      }
      if (upperQuery.startsWith('FTB-') && b.bookingId.toUpperCase().includes(upperQuery)) {
        return true;
      }
      return false;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.timeSlot.localeCompare(a.timeSlot);
    });
}

export function buildWhatsAppConfirmationUrl(
  booking: BookingRecord,
  barberName: string,
  serviceNames: string[]
): string {
  const lines = [
    `*FADE THE BLADE — Men's Salon | Booking Confirmation*`,
    ``,
    `Booking ID: *${booking.bookingId}*`,
    `Name: ${booking.customerName}`,
    `Phone: ${booking.customerPhone}`,
    `Barber: ${barberName}`,
    `Date: ${formatHumanDate(booking.date)}`,
    `Time: ${formatTime12Hour(booking.timeSlot)} (${booking.totalDuration} min)`,
    `Services: ${serviceNames.join(', ')}`,
    `Total: *${formatPKR(booking.totalPrice)}*`,
  ];
  if (booking.notes?.trim()) {
    lines.push(`Notes: ${booking.notes.trim()}`);
  }
  lines.push(``);
  lines.push(`Location: ${SALON_INFO.shortLocation}`);
  lines.push(`Please keep this message handy upon arrival.`);

  return `https://wa.me/${SALON_INFO.whatsappNumber}?text=${encodeURIComponent(
    lines.join('\n')
  )}`;
}

export function resolveBarberForBooking(
  bookings: BookingRecord[],
  requestedBarberId: string,
  date: string,
  timeSlot: string,
  durationMinutes: number,
  barbers: Barber[] = BARBERS
): { assignedBarberId: string | null; error?: string } {
  if (requestedBarberId === ANY_BARBER_ID) {
    const freeIds = getAvailableBarberIdsForSlot(bookings, date, timeSlot, durationMinutes, barbers);
    if (freeIds.length === 0) {
      return { assignedBarberId: null, error: SLOT_TAKEN_ERROR };
    }
    return { assignedBarberId: freeIds[0] };
  }

  const conflict = findConflictingBooking(
    bookings,
    requestedBarberId,
    date,
    timeSlot,
    durationMinutes
  );
  if (conflict) {
    return { assignedBarberId: null, error: SLOT_TAKEN_ERROR };
  }
  return { assignedBarberId: requestedBarberId };
}

export function calculateDashboardKPIs(
  bookings: BookingRecord[],
  targetDate: string
): {
  todaysBookings: number;
  totalRevenue: number;
  completedCount: number;
  pendingCount: number;
  blockedCount: number;
} {
  let todaysBookings = 0;
  let totalRevenue = 0;
  let completedCount = 0;
  let pendingCount = 0;
  let blockedCount = 0;

  for (const b of bookings) {
    if (b.date !== targetDate) continue;
    if (b.status === 'Cancelled') continue;
    if (b.status === 'Blocked') {
      blockedCount += 1;
      continue;
    }
    todaysBookings += 1;
    totalRevenue += b.totalPrice;
    if (b.status === 'Completed') {
      completedCount += 1;
    } else if (b.status === 'Confirmed') {
      pendingCount += 1;
    }
  }

  return {
    todaysBookings,
    totalRevenue,
    completedCount,
    pendingCount,
    blockedCount,
  };
}
