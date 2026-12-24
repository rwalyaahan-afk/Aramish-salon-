import { BARBER_MAP, SERVICE_MAP } from '../data/catalog';
import type {
  BlockSlotInput,
  BookingRecord,
  BookingRepository,
  BookingStatus,
  CreateBookingInput,
} from '../types/booking';
import {
  calculateServicesTotals,
  findConflictingBooking,
  formatDateISO,
  formatPakistanPhone,
  generateBookingId,
  isPastTimeSlot,
  isValidPakistanPhone,
  resolveBarberForBooking,
  SLOT_TAKEN_ERROR,
} from '../utils/bookingLogic';

const STORAGE_KEY = 'fadetheblade_salon_bookings_v1';

function pastDateISO(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return formatDateISO(dt);
}

/**
 * Seeds 3 past Completed bookings to back the 3 verified client reviews.
 * Because all 3 are on past dates, every slot for today and future dates starts completely open.
 */
export function createSeedBookings(): BookingRecord[] {
  const d3 = pastDateISO(3);
  const d2 = pastDateISO(2);
  const d1 = pastDateISO(1);

  return [
    {
      bookingId: 'FTB-1001',
      customerName: 'Ali Raza',
      customerPhone: '0300-2418812',
      barberId: 'zain',
      serviceIds: ['svc-skin-fade'],
      totalPrice: 1500,
      totalDuration: 45,
      date: d3,
      timeSlot: '18:00',
      status: 'Completed',
      createdAt: `${d3}T12:30:00.000Z`,
    },
    {
      bookingId: 'FTB-1002',
      customerName: 'Hamza Tariq',
      customerPhone: '0321-8841209',
      barberId: 'hamza',
      serviceIds: ['svc-ftb-signature'],
      totalPrice: 2200,
      totalDuration: 60,
      date: d2,
      timeSlot: '19:30',
      status: 'Completed',
      createdAt: `${d2}T14:00:00.000Z`,
    },
    {
      bookingId: 'FTB-1003',
      customerName: 'Saad Qureshi',
      customerPhone: '0333-4190522',
      barberId: 'bilal',
      serviceIds: ['svc-textured-crop'],
      totalPrice: 1600,
      totalDuration: 45,
      date: d1,
      timeSlot: '16:00',
      status: 'Completed',
      createdAt: `${d1}T10:15:00.000Z`,
    },
  ];
}

function readFromStorage(): BookingRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createSeedBookings();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedBookings();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback cleanly if storage is blocked or corrupted
  }
  return createSeedBookings();
}

function writeToStorage(records: BookingRecord[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

/**
 * LocalStorage-backed BookingRepository adapter.
 * Swap this implementation for Firebase/Supabase later without touching UI components.
 */
function createLocalStorageRepository(): BookingRepository {
  let cache: BookingRecord[] = readFromStorage();
  const listeners = new Set<() => void>();

  const notify = () => {
    listeners.forEach((listener) => listener());
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY) {
        cache = readFromStorage();
        notify();
      }
    });
  }

  return {
    getAll: () => cache,
    saveAll: (bookings: BookingRecord[]) => {
      cache = bookings;
      writeToStorage(bookings);
      notify();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const bookingRepository: BookingRepository = createLocalStorageRepository();

export interface ActionResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export function createBooking(input: CreateBookingInput): ActionResult<BookingRecord> {
  const name = input.customerName.trim();
  if (name.length < 2) {
    return { ok: false, error: 'Please enter your full name.' };
  }
  if (!isValidPakistanPhone(input.customerPhone)) {
    return { ok: false, error: 'Enter a valid Pakistan mobile number (e.g., 0307-2641125).' };
  }
  if (!input.serviceIds.length) {
    return { ok: false, error: 'Select at least one service to book.' };
  }
  if (!input.date || !input.timeSlot) {
    return { ok: false, error: 'Please choose a date and time slot.' };
  }
  if (isPastTimeSlot(input.date, input.timeSlot)) {
    return { ok: false, error: 'That time slot has already passed. Please pick an upcoming time.' };
  }

  const { totalPrice, totalDuration } = calculateServicesTotals(input.serviceIds, SERVICE_MAP);
  if (totalDuration <= 0) {
    return { ok: false, error: 'Selected services could not be found.' };
  }

  // Re-read freshest state before final conflict validation to prevent double-booking
  const freshest = typeof window !== 'undefined' ? readFromStorage() : bookingRepository.getAll();
  const resolution = resolveBarberForBooking(
    freshest,
    input.requestedBarberId,
    input.date,
    input.timeSlot,
    totalDuration
  );

  if (!resolution.assignedBarberId) {
    return { ok: false, error: resolution.error ?? SLOT_TAKEN_ERROR };
  }

  const newBooking: BookingRecord = {
    bookingId: generateBookingId(freshest),
    customerName: name,
    customerPhone: formatPakistanPhone(input.customerPhone),
    barberId: resolution.assignedBarberId,
    serviceIds: [...input.serviceIds],
    totalPrice,
    totalDuration,
    date: input.date,
    timeSlot: input.timeSlot,
    status: 'Confirmed',
    notes: input.notes?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  bookingRepository.saveAll([newBooking, ...freshest]);
  return { ok: true, data: newBooking };
}

export function updateBookingStatus(
  bookingId: string,
  status: BookingStatus
): ActionResult<BookingRecord> {
  const current = bookingRepository.getAll();
  const idx = current.findIndex((b) => b.bookingId === bookingId);
  if (idx === -1) {
    return { ok: false, error: 'Booking not found.' };
  }
  const updated: BookingRecord = { ...current[idx], status };
  const next = [...current];
  next[idx] = updated;
  bookingRepository.saveAll(next);
  return { ok: true, data: updated };
}

export function blockWalkInSlot(input: BlockSlotInput): ActionResult<BookingRecord> {
  if (!BARBER_MAP[input.barberId]) {
    return { ok: false, error: 'Select a valid barber to block a slot.' };
  }
  if (!input.date || !input.timeSlot) {
    return { ok: false, error: 'Choose a date and time slot to block.' };
  }
  const freshest = typeof window !== 'undefined' ? readFromStorage() : bookingRepository.getAll();
  const conflict = findConflictingBooking(
    freshest,
    input.barberId,
    input.date,
    input.timeSlot,
    input.duration
  );
  if (conflict) {
    return { ok: false, error: SLOT_TAKEN_ERROR };
  }

  const blockRecord: BookingRecord = {
    bookingId: generateBookingId(freshest),
    customerName: input.reason?.trim() || 'Walk-in Client',
    customerPhone: 'Walk-in',
    barberId: input.barberId,
    serviceIds: [],
    totalPrice: 0,
    totalDuration: input.duration,
    date: input.date,
    timeSlot: input.timeSlot,
    status: 'Blocked',
    notes: input.reason?.trim() || 'Manually blocked from Admin Portal',
    createdAt: new Date().toISOString(),
  };

  bookingRepository.saveAll([blockRecord, ...freshest]);
  return { ok: true, data: blockRecord };
}

export function blockEntireDay(
  barberId: string,
  date: string,
  reason?: string
): ActionResult<BookingRecord> {
  if (!BARBER_MAP[barberId]) {
    return { ok: false, error: 'Select a valid barber to block the day.' };
  }
  if (!date) {
    return { ok: false, error: 'Select a valid date to block.' };
  }

  const freshest = typeof window !== 'undefined' ? readFromStorage() : bookingRepository.getAll();
  const blockRecord: BookingRecord = {
    bookingId: generateBookingId(freshest),
    customerName: reason?.trim() || 'Full Day Block',
    customerPhone: 'Walk-in',
    barberId,
    serviceIds: [],
    totalPrice: 0,
    totalDuration: 12 * 60, // 11:00 AM to 11:00 PM
    date,
    timeSlot: '11:00',
    status: 'Blocked',
    notes: reason?.trim() || 'Full day blocked from Admin Portal',
    createdAt: new Date().toISOString(),
  };

  bookingRepository.saveAll([blockRecord, ...freshest]);
  return { ok: true, data: blockRecord };
}

export function resetDemoData(): BookingRecord[] {
  const seed = createSeedBookings();
  bookingRepository.saveAll(seed);
  return seed;
}
