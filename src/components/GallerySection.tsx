import { ArrowUpRight, Camera } from 'lucide-react';
import type { GalleryItem } from '../types/booking';

interface GallerySectionProps {
  items: GalleryItem[];
  onSelectLookService: (serviceId: string) => void;
}

export function GallerySection({ items, onSelectLookService }: GallerySectionProps) {
  return (
    <section
      id="gallery"
      className="border-t border-[#F4F4F6]/8 bg-[#0B0B0D] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-[#D97706]">
              Lookbook
            </p>
            <h2 className="font-display mt-2 text-4xl font-semibold tracking-tight text-[#F4F4F6] sm:text-5xl">
              Gallery
            </h2>
          </div>
          {items.length > 0 && (
            <p className="max-w-sm text-sm leading-relaxed text-[#A1A1AA]">
              Sharp fades and clean line-ups crafted daily at our Clifton chairs. Tap any style to
              add its service to your booking.
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-[#F4F4F6]/12 bg-[#141417] px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#D97706]/35 bg-[#0B0B0D] text-[#D97706]">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-display mt-4 text-2xl font-semibold text-[#F4F4F6]">
              Fresh Cuts Coming Soon
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#A1A1AA] sm:text-sm">
              Client skin fades, tapers, and beard sculpts from Block 8, Clifton will be showcased
              here as our gallery fills up.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-lg border border-[#F4F4F6]/8 bg-[#141417] transition-colors hover:border-[#D97706]/45"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-[#1B1B20] to-[#0B0B0D]">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#141417] via-transparent to-transparent opacity-60"
                  />
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs text-[#A1A1AA]">
                    <span>{item.category}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>By {item.stylist}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums">{item.durationLabel}</span>
                  </p>

                  <h3 className="font-display mt-1.5 text-xl font-semibold text-[#F4F4F6]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#A1A1AA]">
                    {item.caption}
                  </p>

                  <button
                    type="button"
                    onClick={() => onSelectLookService(item.serviceId)}
                    className="mt-4 inline-flex min-h-[40px] w-full items-center justify-between border-t border-[#F4F4F6]/8 pt-3 text-xs font-medium text-[#D97706] transition-colors hover:text-[#F59E0B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
                  >
                    <span>Book this look</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
