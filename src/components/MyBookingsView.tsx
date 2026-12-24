import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MessageCircle,
  Search,
  User,
} from 'lucide-react';
import { BARBER_MAP, SERVICE_MAP } from '../data/catalog';
import { updateBookingStatus } from '../store/bookingStore';
import type { BookingRecord } from '../types/booking';
import {
  buildWhatsAppConfirmationUrl,
  filterCustomerBookings,
  formatHumanDate,
  formatPKR,
  formatTime12Hour,
} from '../utils/bookingLogic';

interface MyBookingsViewProps {
  bookings: BookingRecord[];
  initialQuery?: string;
  onBackToHome: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function MyBookingsView({
  bookings,
  initialQuery = '',
  onBackToHome,
  onNotify,
}: MyBookingsViewProps) {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setQueryInput(initialQuery);
      setSubmittedQuery(initialQuery);
    }
  }, [initialQuery]);

  const matches = useMemo(
    () => filterCustomerBookings(bookings, submittedQuery),
    [bookings, submittedQuery]
  );

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(queryInput.trim());
    setConfirmCancelId(null);
  };

  const handleCancel = (booking: BookingRecord) => {
    const res = updateBookingStatus(booking.bookingId, 'Cancelled');
    if (res.ok) {
      onNotify(
        'success',
        `Booking ${booking.bookingId} cancelled. That slot is now open for other guests.`
      );
      setConfirmCancelId(null);
    } else {
      onNotify('error', res.error ?? 'Unable to cancel booking.');
    }
  };

  return (
    <section className="mx-auto min-h-[70vh] max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <button
        type="button"
        onClick={onBackToHome}
        className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#A6A298] transition-colors hover:text-[#F5F5F0]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Booking
      </button>

      <div className="mt-6">
        <p className="text-xs font-medium tracking-[0.16em] text-[#C9A24B]">
          Guest Lookup
        </p>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[#F5F5F0] sm:text-4xl">
          My Bookings
        </h1>
        <p className="mt-2 max-w-xl text-sm text-[#A6A298]">
          Enter your WhatsApp phone number or Booking ID (e.g., <span className="font-mono-tabular text-[#F5F5F0]">ARM-1041</span>) to view or cancel an appointment. Cancelling immediately re-opens your chair slot.
        </p>
      </div>

      <form onSubmit={handleSearch} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="booking-lookup" className="sr-only">
          Phone Number or Booking ID
        </label>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A6A298]"
            aria-hidden="true"
          />
          <input
            id="booking-lookup"
            type="text"
            placeholder="0300-2419876 or ARM-1041"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            className="min-h-[48px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#161616] py-3 pl-11 pr-4 text-sm text-[#F5F5F0] placeholder-[#6E6A61] transition-colors focus:border-[#C9A24B] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-md bg-[#C9A24B] px-6 py-3 text-sm font-semibold text-[#0D0D0D] transition-colors hover:bg-[#D8B563]"
        >
          Find Booking
        </button>
      </form>

      {/* Results */}
      <div className="mt-10 space-y-4">
        {!submittedQuery ? (
          <div className="rounded-lg border border-dashed border-[#F5F5F0]/12 bg-[#141414] px-6 py-10 text-center">
            <p className="text-sm text-[#A6A298]">
              Search with your phone number or Booking ID above to manage your chair reservation.
            </p>
          </div>
        ) : matches.length === 0 ? (
          <div className="rounded-lg border border-[#F5F5F0]/10 bg-[#161616] px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#F5F5F0]">
              No bookings found for &ldquo;{submittedQuery}&rdquo;
            </p>
            <p className="mt-1 text-xs text-[#A6A298]">
              Double-check your Booking ID (like ARM-1041) or Pakistani mobile number.
            </p>
          </div>
        ) : (
          matches.map((booking) => {
            const barberName = BARBER_MAP[booking.barberId]?.name ?? booking.barberId;
            const serviceNames = booking.serviceIds
              .map((id) => SERVICE_MAP[id]?.name)
              .filter((name): name is string => Boolean(name));
            const whatsappUrl = buildWhatsAppConfirmationUrl(booking, barberName, serviceNames);
            const isConfirming = confirmCancelId === booking.bookingId;

            const statusColor =
              booking.status === 'Confirmed'
                ? 'text-[#C9A24B]'
                : booking.status === 'Completed'
                  ? 'text-[#89C79B]'
                  : 'text-[#E06C65]';

            return (
              <article
                key={booking.bookingId}
                className="rounded-lg border border-[#F5F5F0]/10 bg-[#161616] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F5F5F0]/8 pb-4">
                  <div>
                    <p className="text-xs text-[#A6A298]">
                      <span className="font-mono-tabular font-semibold text-[#F5F5F0]">
                        {booking.bookingId}
                      </span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span className={`font-medium ${statusColor}`}>{booking.status}</span>
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-[#F5F5F0]">
                      {serviceNames.join(', ') || 'Salon Service'}
                    </h2>
                  </div>
                  <p className="font-mono-tabular text-base font-semibold text-[#C9A24B]">
                    {formatPKR(booking.totalPrice)}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 text-xs text-[#D0CCC2] sm:grid-cols-3">
                  <p className="inline-flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[#C9A24B]" aria-hidden="true" />
                    {formatHumanDate(booking.date)}
                  </p>
                  <p className="inline-flex items-center gap-2 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#C9A24B]" aria-hidden="true" />
                    {formatTime12Hour(booking.timeSlot)} · {booking.totalDuration} min
                  </p>
                  <p className="inline-flex items-center gap-2">
                    <User className="h-3.5 w-3.5 text-[#C9A24B]" aria-hidden="true" />
                    {barberName} · {booking.customerName}
                  </p>
                </div>

                {booking.notes && (
                  <p className="mt-3 text-xs text-[#A6A298]">Notes: {booking.notes}</p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {booking.status === 'Confirmed' && (
                    <>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#C9A24B]/40 bg-[#0D0D0D] px-4 py-2 text-xs font-medium text-[#C9A24B] transition-colors hover:border-[#C9A24B]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        WhatsApp Pass
                      </a>

                      {isConfirming ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#E06C65]">Cancel this chair?</span>
                          <button
                            type="button"
                            onClick={() => handleCancel(booking)}
                            className="min-h-[40px] rounded-md bg-[#E06C65] px-3.5 py-2 text-xs font-semibold text-[#0D0D0D] transition-colors hover:opacity-90"
                          >
                            Yes, Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="min-h-[40px] rounded-md border border-[#F5F5F0]/15 px-3.5 py-2 text-xs text-[#A6A298] hover:text-[#F5F5F0]"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(booking.bookingId)}
                          className="min-h-[40px] rounded-md border border-[#E06C65]/35 px-4 py-2 text-xs font-medium text-[#E06C65] transition-colors hover:bg-[#E06C65]/10"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
