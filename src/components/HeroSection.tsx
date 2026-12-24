import { ArrowDownRight, Clock, MapPin } from 'lucide-react';
import { HERO_IMAGE, SALON_INFO } from '../data/catalog';

interface HeroSectionProps {
  onBookClick: () => void;
  onExploreServices: () => void;
}

export function HeroSection({ onBookClick, onExploreServices }: HeroSectionProps) {
  return (
    <section id="top" className="relative overflow-hidden border-b border-[#F5F5F0]/8 bg-[#0D0D0D]">
      {/* Architectural editorial backdrop */}
      <div className="relative min-h-[540px] w-full sm:min-h-[600px] lg:min-h-[640px]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#161616] via-[#0D0D0D] to-[#1A1610]">
          <img
            src={HERO_IMAGE}
            alt="Aaramish Men's Salon interior in Block 5, Clifton, Karachi"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-70"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>

        {/* Measured scrim ensuring crisp contrast for off-white typography */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D] via-[#0D0D0D]/72 to-[#0D0D0D]/45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0D0D0D]/90 via-[#0D0D0D]/50 to-transparent"
        />

        {/* Hero copy */}
        <div className="relative mx-auto flex min-h-[540px] max-w-6xl flex-col justify-end px-4 pb-12 pt-20 sm:min-h-[600px] sm:px-6 sm:pb-16 lg:min-h-[640px] lg:justify-center lg:pb-20">
          <div className="max-w-2xl">
            <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium tracking-wide text-[#C9A24B] sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {SALON_INFO.shortLocation}
              </span>
              <span aria-hidden="true" className="hidden text-[#F5F5F0]/25 sm:inline">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#F5F5F0]/80">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#C9A24B]" aria-hidden="true" />
                {SALON_INFO.hoursLabel}
              </span>
            </div>

            <h1 className="font-display text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-[#F5F5F0] sm:text-6xl lg:text-[4.25rem]">
              Crafted Cuts.
              <br />
              <span className="italic text-[#C9A24B]">Zero Wait.</span>
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#D0CCC2] sm:text-base">
              Reserve your master barber at Clifton&apos;s private grooming lounge. Real-time chair
              availability ensures your exact slot is held—never double-booked, never rushed.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-[#C9A24B] px-7 py-3 text-sm font-semibold tracking-wide text-[#0D0D0D] transition-colors hover:bg-[#D8B563] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B]"
              >
                Book Your Chair
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onExploreServices}
                className="inline-flex min-h-[48px] items-center justify-center text-sm font-medium text-[#F5F5F0] underline decoration-[#F5F5F0]/35 underline-offset-8 transition-colors hover:text-[#C9A24B] hover:decoration-[#C9A24B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A24B]"
              >
                Explore Menu
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet full-width editorial fact bar */}
      <div className="border-t border-[#F5F5F0]/8 bg-[#121212]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-[#F5F5F0]/8 sm:grid-cols-4">
          <div className="px-4 py-4 sm:px-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#F5F5F0]">11 AM – 11 PM</p>
            <p className="mt-0.5 text-xs text-[#A6A298]">Open Monday to Sunday</p>
          </div>
          <div className="px-4 py-4 sm:px-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#F5F5F0]">3 Specialists</p>
            <p className="mt-0.5 text-xs text-[#A6A298]">Zain, Hamza &amp; Bilal</p>
          </div>
          <div className="border-t border-[#F5F5F0]/8 px-4 py-4 sm:border-t-0 sm:px-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#F5F5F0]">Live Slot Lock</p>
            <p className="mt-0.5 text-xs text-[#A6A298]">Zero double-bookings</p>
          </div>
          <div className="border-t border-[#F5F5F0]/8 px-4 py-4 sm:border-t-0 sm:px-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#F5F5F0]">Instant Pass</p>
            <p className="mt-0.5 text-xs text-[#A6A298]">WhatsApp confirmation</p>
          </div>
        </div>
      </div>
    </section>
  );
}
