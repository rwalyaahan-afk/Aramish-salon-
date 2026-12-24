import { Calendar, CheckCircle2, Clock, MapPin, MessageCircle, Scissors, User } from 'lucide-react';
import { BARBER_MAP, SALON_INFO, SERVICE_MAP } from '../data/catalog';
import type { BookingRecord } from '../types/booking';
import {
  buildWhatsAppConfirmationUrl,
  formatHumanDate,
  formatPKR,
  formatTime12Hour,
} from '../utils/bookingLogic';
import { QrPassSvg } from './QrPassSvg';

interface ConfirmationTicketProps {
  booking: BookingRecord;
  onBookAnother: () => void;
  onViewMyBookings: (lookupQuery: string) => void;
}

export function ConfirmationTicket({
  booking,
  onBookAnother,
  onViewMyBookings,
}: ConfirmationTicketProps) {
  const barber = BARBER_MAP[booking.barberId];
  const barberName = barber ? `${barber.name} (${barber.role})` : booking.barberId;
  const serviceItems = booking.serviceIds
    .map((id) => SERVICE_MAP[id])
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const serviceNames = serviceItems.map((s) => s.name);

  const whatsappUrl = buildWhatsAppConfirmationUrl(
    booking,
    barber ? barber.name : booking.barberId,
    serviceNames
  );

  return (
    <section
      aria-label="Booking Confirmation Pass"
      className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="animate-ticket-reveal overflow-hidden rounded-xl border border-[#D97706]/45 bg-[#141417] shadow-2xl shadow-black/60">
        {/* Top confirmation banner */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-dashed border-[#F4F4F6]/15 bg-[#111114] px-6 py-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#D97706]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Chair Reserved</span>
            </div>
            <h2 className="font-display mt-2 text-3xl font-semibold text-[#F4F4F6] sm:text-4xl">
              Your Appointment Pass
            </h2>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              {SALON_INFO.fullName} · {SALON_INFO.shortLocation}
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end">
            <span className="text-[11px] font-medium tracking-[0.12em] text-[#A1A1AA]">
              Booking ID
            </span>
            <span className="font-mono-tabular mt-0.5 text-xl font-semibold tracking-wider text-[#D97706]">
              {booking.bookingId}
            </span>
          </div>
        </div>

        {/* Ticket body */}
        <div className="p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                  <Calendar className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  Date
                </p>
                <p className="mt-1 text-sm font-medium text-[#F4F4F6]">
                  {formatHumanDate(booking.date)}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                  <Clock className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  Time &amp; Duration
                </p>
                <p className="mt-1 text-sm font-medium tabular-nums text-[#F4F4F6]">
                  {formatTime12Hour(booking.timeSlot)} · {booking.totalDuration} min
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                  <User className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  Guest
                </p>
                <p className="mt-1 text-sm font-medium text-[#F4F4F6]">{booking.customerName}</p>
                <p className="font-mono-tabular text-xs text-[#A1A1AA]">{booking.customerPhone}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                  <Scissors className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  Master Barber
                </p>
                <p className="mt-1 text-sm font-medium text-[#F4F4F6]">{barberName}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:flex-col sm:items-end">
              <QrPassSvg value={booking.bookingId} size={92} />
              <p className="text-[11px] text-[#A1A1AA] sm:text-right">Show at reception</p>
            </div>
          </div>

          {/* Services breakdown */}
          <div className="mt-6 border-t border-[#F4F4F6]/8 pt-5">
            <p className="text-xs font-medium tracking-[0.12em] text-[#A1A1AA]">
              Selected Services
            </p>
            <ul className="mt-3 divide-y divide-[#F4F4F6]/6">
              {serviceItems.map((svc) => (
                <li key={svc.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                  <div>
                    <p className="text-[#F4F4F6]">{svc.name}</p>
                    <p className="text-xs text-[#A1A1AA]">{svc.duration} min</p>
                  </div>
                  <span className="font-mono-tabular shrink-0 text-sm text-[#F4F4F6]">
                    {formatPKR(svc.price)}
                  </span>
                </li>
              ))}
            </ul>

            {booking.notes && (
              <div className="mt-4 rounded-md border border-[#F4F4F6]/8 bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-[#A1A1AA]">
                <span className="font-medium text-[#F4F4F6]">Styling notes: </span>
                {booking.notes}
              </div>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-[#F4F4F6]/12 pt-4">
              <span className="text-sm font-medium text-[#A1A1AA]">Total payable at salon</span>
              <span className="font-mono-tabular text-xl font-semibold text-[#D97706]">
                {formatPKR(booking.totalPrice)}
              </span>
            </div>
          </div>

          <p className="mt-5 flex items-start gap-2 text-xs text-[#A1A1AA]">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
            <span>{SALON_INFO.address}</span>
          </p>

          {/* Actions */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-md bg-[#D97706] px-5 py-3 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Send Confirmation on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => onViewMyBookings(booking.bookingId)}
              className="inline-flex min-h-[48px] items-center justify-center rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-5 py-3 text-sm font-medium text-[#F4F4F6] transition-colors hover:border-[#D97706]/60 hover:text-[#D97706]"
            >
              Manage in My Bookings
            </button>
          </div>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={onBookAnother}
              className="min-h-[40px] px-3 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#F4F4F6]"
            >
              Book another appointment
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
