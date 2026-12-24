import { BARBER_MAP, SALON_INFO, SERVICE_MAP } from '../data/catalog';
import type { BookingRecord } from '../types/booking';
import { formatHumanDate, formatPKR, formatTime12Hour, normalizePhone } from './bookingLogic';

export type ReminderState = 'Sent' | 'Due Now' | 'Scheduled' | 'Missed';

export interface ReminderLogEntry {
  id: string;
  bookingId: string;
  customerName: string;
  customerPhone: string;
  barberName: string;
  appointmentDate: string;
  appointmentTime: string;
  messagePreview: string;
  whatsappUrl: string;
  triggeredAt: string; // ISO string
  mode: 'auto' | 'simulated' | 'manual';
}

export interface ReminderQueueItem {
  booking: BookingRecord;
  barberName: string;
  serviceNames: string[];
  minutesUntil: number;
  state: ReminderState;
  whatsappUrl: string;
  messagePreview: string;
  appointmentTimestamp: number;
  reminderTriggerAt: number;
  log?: ReminderLogEntry;
}

export function getBookingTimestampMs(booking: BookingRecord): number {
  const [y, m, d] = booking.date.split('-').map(Number);
  const [hh, mm] = booking.timeSlot.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return 0;
  return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
}

export function formatWhatsAppRecipient(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length === 11 && digits.startsWith('03')) {
    return `92${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('923')) {
    return digits;
  }
  return SALON_INFO.whatsappNumber;
}

export function buildWhatsAppReminderMessage(
  booking: BookingRecord,
  barberName: string,
  serviceNames: string[]
): string {
  const servicesLabel = serviceNames.length > 0 ? serviceNames.join(', ') : 'your grooming session';
  return [
    `Assalam-o-Alaikum ${booking.customerName},`,
    ``,
    `This is a reminder that your appointment at *FADE THE BLADE — Men's Salon* (${SALON_INFO.shortLocation}) is coming up in 1 hour.`,
    ``,
    `Booking ID: *${booking.bookingId}*`,
    `Barber: ${barberName}`,
    `Date: ${formatHumanDate(booking.date)}`,
    `Time: *${formatTime12Hour(booking.timeSlot)}* (${booking.totalDuration} min)`,
    `Services: ${servicesLabel}`,
    `Total: ${formatPKR(booking.totalPrice)}`,
    ``,
    `Reply to confirm or manage your booking online. We look forward to welcoming you.`,
  ].join('\n');
}

export function buildWhatsAppReminderUrl(
  booking: BookingRecord,
  barberName: string,
  serviceNames: string[]
): string {
  const message = buildWhatsAppReminderMessage(booking, barberName, serviceNames);
  const recipient = formatWhatsAppRecipient(booking.customerPhone);
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}

/**
 * Pure check: returns true if a Confirmed booking starts within (0, 60] minutes of `nowMs`.
 */
export function isDueForOneHourReminder(booking: BookingRecord, nowMs: number): boolean {
  if (booking.status !== 'Confirmed') return false;
  const startMs = getBookingTimestampMs(booking);
  if (!startMs) return false;
  const diffMinutes = (startMs - nowMs) / 60_000;
  return diffMinutes > 0 && diffMinutes <= 60;
}

/**
 * Computes the live WhatsApp 1-hour reminder queue from bookings and dispatched logs.
 */
export function buildReminderQueue(
  bookings: BookingRecord[],
  logs: ReminderLogEntry[],
  nowMs: number = Date.now()
): ReminderQueueItem[] {
  const logByBookingId = new Map<string, ReminderLogEntry>();
  for (const log of logs) {
    if (!logByBookingId.has(log.bookingId)) {
      logByBookingId.set(log.bookingId, log);
    }
  }

  return bookings
    .filter((b) => b.status === 'Confirmed')
    .map((booking) => {
      const barberName = BARBER_MAP[booking.barberId]?.name ?? booking.barberId;
      const serviceNames = booking.serviceIds
        .map((id) => SERVICE_MAP[id]?.name)
        .filter((name): name is string => Boolean(name));

      const appointmentTimestamp = getBookingTimestampMs(booking);
      const reminderTriggerAt = appointmentTimestamp - 60 * 60_000;
      const minutesUntil = Math.round((appointmentTimestamp - nowMs) / 60_000);
      const log = logByBookingId.get(booking.bookingId);

      let state: ReminderState;
      if (log) {
        state = 'Sent';
      } else if (minutesUntil <= 0) {
        state = 'Missed';
      } else if (minutesUntil <= 60) {
        state = 'Due Now';
      } else {
        state = 'Scheduled';
      }

      const messagePreview = buildWhatsAppReminderMessage(booking, barberName, serviceNames);
      const whatsappUrl = buildWhatsAppReminderUrl(booking, barberName, serviceNames);

      return {
        booking,
        barberName,
        serviceNames,
        minutesUntil,
        state,
        whatsappUrl,
        messagePreview,
        appointmentTimestamp,
        reminderTriggerAt,
        log,
      };
    })
    .sort((a, b) => a.appointmentTimestamp - b.appointmentTimestamp);
}

/**
 * Finds confirmed bookings that are currently within the 1-hour window and not yet logged.
 */
export function findPendingAutoReminders(
  bookings: BookingRecord[],
  logs: ReminderLogEntry[],
  nowMs: number = Date.now()
): ReminderQueueItem[] {
  const sentIds = new Set(logs.map((l) => l.bookingId));
  return buildReminderQueue(bookings, logs, nowMs).filter(
    (item) => item.state === 'Due Now' && !sentIds.has(item.booking.bookingId)
  );
}

export function formatCountdownLabel(minutesUntil: number): string {
  if (minutesUntil <= 0) {
    const ago = Math.abs(minutesUntil);
    if (ago < 60) return `${ago}m ago`;
    return `${Math.floor(ago / 60)}h ${ago % 60}m ago`;
  }
  if (minutesUntil < 60) {
    return `In ${minutesUntil} min`;
  }
  const hrs = Math.floor(minutesUntil / 60);
  const mins = minutesUntil % 60;
  return mins > 0 ? `In ${hrs}h ${mins}m` : `In ${hrs}h`;
}

export function createReminderLogEntry(
  item: ReminderQueueItem,
  mode: ReminderLogEntry['mode'],
  triggeredAtMs: number = Date.now()
): ReminderLogEntry {
  return {
    id: `REM-${item.booking.bookingId}-${triggeredAtMs}`,
    bookingId: item.booking.bookingId,
    customerName: item.booking.customerName,
    customerPhone: item.booking.customerPhone,
    barberName: item.barberName,
    appointmentDate: item.booking.date,
    appointmentTime: item.booking.timeSlot,
    messagePreview: item.messagePreview,
    whatsappUrl: item.whatsappUrl,
    triggeredAt: new Date(triggeredAtMs).toISOString(),
    mode,
  };
}
