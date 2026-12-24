import { CheckCircle2, Star } from 'lucide-react';
import { BARBER_MAP } from '../data/catalog';
import type { ReviewRecord } from '../types/booking';
import { formatHumanDate } from '../utils/bookingLogic';
import { computeAverageRating, getVisibleReviews } from '../utils/reviewLogic';

interface ReviewsSectionProps {
  reviews: ReviewRecord[];
  onOpenMyBookings: () => void;
}

export function ReviewsSection({ reviews, onOpenMyBookings }: ReviewsSectionProps) {
  const visible = getVisibleReviews(reviews);
  const { average, count } = computeAverageRating(reviews);

  return (
    <section
      id="reviews"
      className="border-t border-[#F4F4F6]/8 bg-[#0B0B0D] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-[#D97706]">
              Verified Client Feedback
            </p>
            <h2 className="font-display mt-2 text-4xl font-semibold tracking-tight text-[#F4F4F6] sm:text-5xl">
              Verified Client Cuts &amp; Reviews
            </h2>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            {count > 0 && (
              <div className="flex items-center gap-2 text-sm text-[#F4F4F6]">
                <span className="inline-flex items-center gap-0.5 text-[#D97706]" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-4 w-4 ${
                        n <= Math.round(average)
                          ? 'fill-[#D97706] text-[#D97706]'
                          : 'text-[#3F3F46]'
                      }`}
                    />
                  ))}
                </span>
                <span className="font-mono-tabular font-semibold">{average.toFixed(1)}</span>
                <span className="text-xs text-[#A1A1AA]">
                  ({count} verified visit{count === 1 ? '' : 's'})
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={onOpenMyBookings}
              className="text-xs font-medium text-[#A1A1AA] underline decoration-[#F4F4F6]/25 underline-offset-4 transition-colors hover:text-[#D97706] hover:decoration-[#D97706]"
            >
              Completed a visit? Rate it in My Bookings
            </button>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-[#F4F4F6]/12 bg-[#141417] px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#F4F4F6]">No verified reviews published yet</p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#A1A1AA]">
              Only clients whose appointments have been completed at our chairs can leave a
              verified comment through My Bookings.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {visible.map((review) => {
              const barberName = BARBER_MAP[review.barberId]?.name ?? review.barberId;
              return (
                <article
                  key={review.reviewId}
                  className="flex flex-col rounded-xl border border-[#F4F4F6]/8 bg-[#141417] p-6 transition-colors hover:border-[#D97706]/35"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${
                            n <= review.rating
                              ? 'fill-[#D97706] text-[#D97706]'
                              : 'text-[#3F3F46]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>

                    <span className="inline-flex items-center gap-1 rounded border border-[#22C55E]/30 bg-[#22C55E]/10 px-2 py-0.5 text-[11px] font-medium text-[#4ADE80]">
                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      Verified Visit
                    </span>
                  </div>

                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-[#E4E4E7]">
                    &ldquo;{review.comment}&rdquo;
                  </blockquote>

                  <div className="mt-6 border-t border-[#F4F4F6]/8 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#F4F4F6]">{review.displayName}</p>
                      <p className="font-mono-tabular text-[11px] text-[#A1A1AA]">
                        {formatHumanDate(review.date)}
                      </p>
                    </div>
                    <p className="mt-1 truncate text-xs text-[#A1A1AA]">
                      {review.serviceName}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      Barber: <span className="text-[#D4D4D8]">{barberName}</span>
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
