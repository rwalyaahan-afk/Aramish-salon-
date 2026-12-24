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
      className="border-t border-[#F5F5F0]/8 bg-[#0D0D0D] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-[#C9A24B]">
              Lookbook
            </p>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#F5F5F0] sm:text-4xl">
              Gallery
            </h2>
          </div>
          {items.length > 0 && (
            <p className="max-w-sm text-sm leading-relaxed text-[#A6A298]">
              Signature silhouettes crafted daily at our Clifton chairs. Tap any style to add its
              service to your booking.
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-[#F5F5F0]/12 bg-[#141414] px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A24B]/30 bg-[#0D0D0D] text-[#C9A24B]">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-display mt-4 text-xl font-medium text-[#F5F5F0]">
              Fresh Looks Coming Soon
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#A6A298] sm:text-sm">
              We&apos;re newly open in Block 5, Clifton. Client cuts, skin fades, and beard
              transformations will be showcased here as our chairs fill up.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-lg border border-[#F5F5F0]/8 bg-[#161616] transition-colors hover:border-[#C9A24B]/40"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-[#1F1F1D] to-[#0D0D0D]">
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
                    className="absolute inset-0 bg-gradient-to-t from-[#161616] via-transparent to-transparent opacity-60"
                  />
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs text-[#A6A298]">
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

                  <h3 className="font-display mt-1.5 text-lg font-medium text-[#F5F5F0]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#A6A298]">
                    {item.caption}
                  </p>

                  <button
                    type="button"
                    onClick={() => onSelectLookService(item.serviceId)}
                    className="mt-4 inline-flex min-h-[40px] w-full items-center justify-between border-t border-[#F5F5F0]/8 pt-3 text-xs font-medium text-[#C9A24B] transition-colors hover:text-[#D8B563] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B]"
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
