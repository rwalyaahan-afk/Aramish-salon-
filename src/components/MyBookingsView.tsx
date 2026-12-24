import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MessageCircle,
  Search,
  Star,
  User,
} from 'lucide-react';
import { BARBER_MAP, SERVICE_MAP } from '../data/catalog';
import { updateBookingStatus } from '../store/bookingStore';
import { reviewStore } from '../store/reviewStore';
import type { BookingRecord, ReviewRecord } from '../types/booking';
import {
  buildWhatsAppConfirmationUrl,
  filterCustomerBookings,
  formatHumanDate,
  formatPKR,
  formatTime12Hour,
} from '../utils/bookingLogic';
import { canReviewBooking, MAX_REVIEW_LENGTH } from '../utils/reviewLogic';

interface MyBookingsViewProps {
  bookings: BookingRecord[];
  reviews: ReviewRecord[];
  initialQuery?: string;
  onBackToHome: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function MyBookingsView({
  bookings,
  reviews,
  initialQuery = '',
  onBackToHome,
  onNotify,
}: MyBookingsViewProps) {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  // Inline verified review composer state (strictly gated per bookingId)
  const [activeReviewBookingId, setActiveReviewBookingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewError, setReviewError] = useState<string>('');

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
    setActiveReviewBookingId(null);
    setReviewError('');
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

  const handleOpenReviewForm = (bookingId: string) => {
    setActiveReviewBookingId(bookingId);
    setReviewRating(5);
    setReviewComment('');
    setReviewError('');
  };

  const handleSubmitReview = (e: FormEvent, booking: BookingRecord) => {
    e.preventDefault();
    setReviewError('');
    const res = reviewStore.submitForBooking(booking, reviewRating, reviewComment);
    if (!res.ok) {
      const msg = res.error ?? 'Could not post review.';
      setReviewError(msg);
      onNotify('error', msg);
      return;
    }
    setActiveReviewBookingId(null);
    setReviewComment('');
    setReviewRating(5);
    onNotify(
      'success',
      `Thank you! Your verified review for ${booking.bookingId} is now live.`
    );
  };

  return (
    <section className="mx-auto min-h-[70vh] max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <button
        type="button"
        onClick={onBackToHome}
        className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#F4F4F6]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Booking
      </button>

      <div className="mt-6">
        <p className="text-xs font-medium tracking-[0.18em] text-[#D97706]">
          Guest Lookup
        </p>
        <h1 className="font-display mt-2 text-4xl font-semibold text-[#F4F4F6] sm:text-5xl">
          My Bookings
        </h1>
        <p className="mt-2 max-w-xl text-sm text-[#A1A1AA]">
          Enter your WhatsApp phone number or Booking ID (e.g.,{' '}
          <span className="font-mono-tabular text-[#F4F4F6]">FTB-1042</span>) to manage an
          appointment or leave a verified review after a completed visit.
        </p>
      </div>

      <form onSubmit={handleSearch} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="booking-lookup" className="sr-only">
          Phone Number or Booking ID
        </label>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
            aria-hidden="true"
          />
          <input
            id="booking-lookup"
            type="text"
            placeholder="0307-2641125 or FTB-1042"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            className="min-h-[48px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#141417] py-3 pl-11 pr-4 text-sm text-[#F4F4F6] placeholder-[#71717A] transition-colors focus:border-[#D97706] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-md bg-[#D97706] px-6 py-3 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B]"
        >
          Find Booking
        </button>
      </form>

      {/* Results */}
      <div className="mt-10 space-y-4">
        {!submittedQuery ? (
          <div className="rounded-lg border border-dashed border-[#F4F4F6]/12 bg-[#141417] px-6 py-10 text-center">
            <p className="text-sm text-[#A1A1AA]">
              Search with your phone number or Booking ID above to manage your chair reservation or
              rate a completed cut.
            </p>
          </div>
        ) : matches.length === 0 ? (
          <div className="rounded-lg border border-[#F4F4F6]/10 bg-[#141417] px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#F4F4F6]">
              No bookings found for &ldquo;{submittedQuery}&rdquo;
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Double-check your Booking ID (like FTB-1042) or Pakistani mobile number.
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
            const reviewEligibility = canReviewBooking(booking, reviews);
            const isReviewOpen = activeReviewBookingId === booking.bookingId;

            const statusColor =
              booking.status === 'Confirmed'
                ? 'text-[#D97706]'
                : booking.status === 'Completed'
                  ? 'text-[#4ADE80]'
                  : 'text-[#F87171]';

            return (
              <article
                key={booking.bookingId}
                className="rounded-xl border border-[#F4F4F6]/10 bg-[#141417] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4F4F6]/8 pb-4">
                  <div>
                    <p className="text-xs text-[#A1A1AA]">
                      <span className="font-mono-tabular font-semibold text-[#F4F4F6]">
                        {booking.bookingId}
                      </span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span className={`font-medium ${statusColor}`}>{booking.status}</span>
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-[#F4F4F6]">
                      {serviceNames.join(', ') || 'Salon Service'}
                    </h2>
                  </div>
                  <p className="font-mono-tabular text-base font-semibold text-[#D97706]">
                    {formatPKR(booking.totalPrice)}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 text-xs text-[#D4D4D8] sm:grid-cols-3">
                  <p className="inline-flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                    {formatHumanDate(booking.date)}
                  </p>
                  <p className="inline-flex items-center gap-2 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                    {formatTime12Hour(booking.timeSlot)} · {booking.totalDuration} min
                  </p>
                  <p className="inline-flex items-center gap-2">
                    <User className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                    {barberName} · {booking.customerName}
                  </p>
                </div>

                {booking.notes && (
                  <p className="mt-3 text-xs text-[#A1A1AA]">Notes: {booking.notes}</p>
                )}

                {booking.status === 'Confirmed' && (
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#D97706]/45 bg-[#0B0B0D] px-4 py-2 text-xs font-medium text-[#D97706] transition-colors hover:border-[#D97706]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      WhatsApp Pass
                    </a>

                    {isConfirming ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#F87171]">Cancel this chair?</span>
                        <button
                          type="button"
                          onClick={() => handleCancel(booking)}
                          className="min-h-[40px] rounded-md bg-[#EF4444] px-3.5 py-2 text-xs font-semibold text-[#0B0B0D] transition-colors hover:opacity-90"
                        >
                          Yes, Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          className="min-h-[40px] rounded-md border border-[#F4F4F6]/15 px-3.5 py-2 text-xs text-[#A1A1AA] hover:text-[#F4F4F6]"
                        >
                          Keep
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(booking.bookingId)}
                        className="min-h-[40px] rounded-md border border-[#EF4444]/35 px-4 py-2 text-xs font-medium text-[#F87171] transition-colors hover:bg-[#EF4444]/10"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                )}

                {/* Strictly Gated Post-Appointment Verified Review Section */}
                <div className="mt-5 border-t border-[#F4F4F6]/8 pt-4">
                  {reviewEligibility.reason === 'not-completed' && (
                    <p className="inline-flex items-center gap-2 text-xs text-[#A1A1AA]">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[#71717A]" aria-hidden="true" />
                      You can leave a verified comment once your appointment is completed.
                    </p>
                  )}

                  {reviewEligibility.reason === 'already-reviewed' &&
                    reviewEligibility.existingReview && (
                      <div className="rounded-lg border border-[#22C55E]/25 bg-[#0B0B0D] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4ADE80]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Verified Review Posted
                          </span>
                          <span
                            className="inline-flex items-center gap-0.5"
                            aria-label={`${reviewEligibility.existingReview.rating} out of 5 stars`}
                          >
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`h-3.5 w-3.5 ${
                                  n <= reviewEligibility.existingReview!.rating
                                    ? 'fill-[#D97706] text-[#D97706]'
                                    : 'text-[#3F3F46]'
                                }`}
                                aria-hidden="true"
                              />
                            ))}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#E4E4E7]">
                          &ldquo;{reviewEligibility.existingReview.comment}&rdquo;
                        </p>
                        <p className="mt-2 text-[11px] text-[#71717A]">
                          Locked — one verified review is permitted per completed appointment.
                        </p>
                      </div>
                    )}

                  {reviewEligibility.eligible && !isReviewOpen && (
                    <button
                      type="button"
                      onClick={() => handleOpenReviewForm(booking.bookingId)}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#D97706] px-4 py-2 text-xs font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B]"
                    >
                      <Star className="h-3.5 w-3.5 fill-[#0B0B0D]" aria-hidden="true" />
                      Rate &amp; Leave a Comment
                    </button>
                  )}

                  {reviewEligibility.eligible && isReviewOpen && (
                    <form
                      onSubmit={(e) => handleSubmitReview(e, booking)}
                      className="space-y-4 rounded-lg border border-[#D97706]/35 bg-[#0B0B0D] p-4"
                      noValidate
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#F4F4F6]">
                          Verified Review for {booking.bookingId}
                        </p>
                        <span className="text-[11px] text-[#A1A1AA]">
                          Barber: <span className="font-medium text-[#D97706]">{barberName}</span>
                        </span>
                      </div>

                      <div>
                        <p className="text-xs text-[#D4D4D8]">Star Rating</p>
                        <div
                          className="mt-2 flex items-center gap-1.5"
                          role="radiogroup"
                          aria-label="Star rating"
                        >
                          {[1, 2, 3, 4, 5].map((star) => {
                            const filled = star <= reviewRating;
                            return (
                              <button
                                key={star}
                                type="button"
                                role="radio"
                                aria-checked={reviewRating === star}
                                aria-label={`${star} star${star === 1 ? '' : 's'}`}
                                onClick={() => setReviewRating(star)}
                                className="flex h-10 w-10 items-center justify-center rounded-md border border-[#F4F4F6]/12 bg-[#141417] transition-colors hover:border-[#D97706]"
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    filled
                                      ? 'fill-[#D97706] text-[#D97706]'
                                      : 'text-[#52525B]'
                                  }`}
                                  aria-hidden="true"
                                />
                              </button>
                            );
                          })}
                          <span className="font-mono-tabular ml-2 text-xs text-[#A1A1AA]">
                            {reviewRating}/5
                          </span>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`review-comment-${booking.bookingId}`}
                          className="block text-xs text-[#D4D4D8]"
                        >
                          Comment / Feedback
                        </label>
                        <textarea
                          id={`review-comment-${booking.bookingId}`}
                          rows={3}
                          maxLength={MAX_REVIEW_LENGTH}
                          placeholder="e.g., Cleanest skin fade in Clifton, zero wait."
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          className="mt-1.5 w-full rounded-md border border-[#F4F4F6]/15 bg-[#141417] px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder-[#71717A] focus:border-[#D97706] focus:outline-none"
                        />
                        <p className="mt-1 text-right font-mono-tabular text-[10px] text-[#71717A]">
                          {reviewComment.length}/{MAX_REVIEW_LENGTH}
                        </p>
                      </div>

                      {reviewError && (
                        <p role="alert" className="text-xs font-medium text-[#F87171]">
                          {reviewError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="submit"
                          className="inline-flex min-h-[42px] items-center justify-center rounded-md bg-[#D97706] px-5 py-2 text-xs font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B]"
                        >
                          Post Verified Review
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveReviewBookingId(null);
                            setReviewError('');
                          }}
                          className="min-h-[42px] rounded-md border border-[#F4F4F6]/15 px-4 py-2 text-xs text-[#A1A1AA] hover:text-[#F4F4F6]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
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
