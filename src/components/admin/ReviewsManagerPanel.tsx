import { Eye, EyeOff, MessageSquareQuote, Star, Trash2 } from 'lucide-react';
import { BARBER_MAP } from '../../data/catalog';
import { reviewStore } from '../../store/reviewStore';
import type { ReviewRecord } from '../../types/booking';
import { formatHumanDate } from '../../utils/bookingLogic';
import { computeAverageRating } from '../../utils/reviewLogic';

interface ReviewsManagerPanelProps {
  reviews: ReviewRecord[];
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function ReviewsManagerPanel({ reviews, onNotify }: ReviewsManagerPanelProps) {
  const sorted = [...reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const { average, count: visibleCount } = computeAverageRating(reviews);
  const hiddenCount = reviews.length - visibleCount;

  const handleToggleHide = (review: ReviewRecord) => {
    reviewStore.toggleHidden(review.reviewId);
    onNotify(
      'info',
      review.hidden
        ? `Review from ${review.displayName} (${review.bookingId}) is now visible publicly.`
        : `Review from ${review.displayName} (${review.bookingId}) hidden from the homepage.`
    );
  };

  const handleDelete = (review: ReviewRecord) => {
    reviewStore.remove(review.reviewId);
    onNotify(
      'info',
      `Deleted review linked to booking ${review.bookingId}.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[#D97706]">
            <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
            <p className="text-xs font-medium tracking-[0.14em]">Moderation</p>
          </div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4F4F6] sm:text-4xl">
            Verified Reviews
          </h1>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Only guests with a Completed appointment can submit one review. Hide or delete any
            comment below.
          </p>
        </div>

        <div className="flex items-center gap-6 rounded-xl border border-[#F4F4F6]/8 bg-[#141417] px-5 py-3 text-xs">
          <div>
            <p className="text-[#A1A1AA]">Public Rating</p>
            <p className="font-mono-tabular mt-0.5 text-lg font-semibold text-[#D97706]">
              {visibleCount > 0 ? average.toFixed(1) : '—'}
            </p>
          </div>
          <div className="h-7 w-px bg-[#F4F4F6]/10" aria-hidden="true" />
          <div>
            <p className="text-[#A1A1AA]">Visible</p>
            <p className="font-mono-tabular mt-0.5 text-lg font-semibold text-[#4ADE80]">
              {visibleCount}
            </p>
          </div>
          <div className="h-7 w-px bg-[#F4F4F6]/10" aria-hidden="true" />
          <div>
            <p className="text-[#A1A1AA]">Hidden</p>
            <p className="font-mono-tabular mt-0.5 text-lg font-semibold text-[#F4F4F6]">
              {hiddenCount}
            </p>
          </div>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#F4F4F6]/12 bg-[#141417] px-6 py-14 text-center text-xs text-[#A1A1AA]">
          No client reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((review) => {
            const barberName = BARBER_MAP[review.barberId]?.name ?? review.barberId;
            return (
              <article
                key={review.reviewId}
                className={`rounded-xl border p-5 transition-colors ${
                  review.hidden
                    ? 'border-[#F4F4F6]/6 bg-[#111114] opacity-75'
                    : 'border-[#F4F4F6]/10 bg-[#141417]'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className="font-mono-tabular font-semibold text-[#D97706]">
                        {review.bookingId}
                      </span>
                      <span aria-hidden="true" className="text-[#F4F4F6]/20">·</span>
                      <span className="font-medium text-[#F4F4F6]">
                        {review.customerName}
                      </span>
                      <span className="text-[#A1A1AA]">
                        (shown as {review.displayName})
                      </span>
                      <span aria-hidden="true" className="text-[#F4F4F6]/20">·</span>
                      <span
                        className={
                          review.hidden
                            ? 'font-medium text-[#F87171]'
                            : 'font-medium text-[#4ADE80]'
                        }
                      >
                        {review.hidden ? 'Hidden' : 'Visible'}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-1">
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
                      <span className="ml-2 text-[11px] text-[#A1A1AA]">
                        {review.serviceName} · Barber: {barberName} ·{' '}
                        {formatHumanDate(review.date)}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-[#E4E4E7]">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleHide(review)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3.5 py-1.5 text-xs font-medium text-[#D4D4D8] transition-colors hover:border-[#D97706] hover:text-[#D97706]"
                    >
                      {review.hidden ? (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Show
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Hide
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(review)}
                      aria-label={`Delete review for ${review.bookingId}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#EF4444]/40 bg-[#0B0B0D] px-3.5 py-1.5 text-xs font-medium text-[#F87171] transition-colors hover:bg-[#EF4444]/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
