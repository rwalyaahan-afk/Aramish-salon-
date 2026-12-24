import { ArrowDownRight, Clock, MapPin } from 'lucide-react';
import { HERO_IMAGE, SALON_INFO } from '../data/catalog';

interface HeroSectionProps {
  onBookClick: () => void;
  onExploreServices: () => void;
}

export function HeroSection({ onBookClick, onExploreServices }: HeroSectionProps) {
  return (
    <section id="top" className="relative overflow-hidden border-b border-[#F4F4F6]/8 bg-[#0B0B0D]">
      {/* Architectural fade-lounge backdrop */}
      <div className="relative min-h-[540px] w-full sm:min-h-[600px] lg:min-h-[640px]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#141417] via-[#0B0B0D] to-[#1A1309]">
          <img
            src={HERO_IMAGE}
            alt="Fade The Blade — Men's Salon interior in Block 8, Clifton, Karachi"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-75"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>

        {/* Measured scrim ensuring crisp contrast for ice-silver typography */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/70 to-[#0B0B0D]/40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B0B0D]/92 via-[#0B0B0D]/55 to-transparent"
        />

        {/* Hero copy */}
        <div className="relative mx-auto flex min-h-[540px] max-w-6xl flex-col justify-end px-4 pb-12 pt-20 sm:min-h-[600px] sm:px-6 sm:pb-16 lg:min-h-[640px] lg:justify-center lg:pb-20">
          <div className="max-w-2xl">
            <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium tracking-wide text-[#D97706] sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {SALON_INFO.shortLocation}
              </span>
              <span aria-hidden="true" className="hidden text-[#F4F4F6]/25 sm:inline">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#F4F4F6]/85">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
                {SALON_INFO.hoursLabel}
              </span>
            </div>

            <h1 className="font-display text-balance text-5xl font-bold leading-[0.98] tracking-tight text-[#F4F4F6] sm:text-7xl lg:text-[5.25rem]">
              Sharp Fades.
              <br />
              <span className="text-[#D97706]">Zero Wait.</span>
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#D4D4D8] sm:text-base">
              Book your master barber at {SALON_INFO.fullName}, behind PSO Building on Lilly Bridge
              Road. Real-time chair locking guarantees your exact slot—never double-booked, never
              rushed.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-[#D97706] px-7 py-3 text-sm font-semibold tracking-wide text-[#0B0B0D] transition-colors hover:bg-[#F59E0B] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
              >
                Book Your Chair
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onExploreServices}
                className="inline-flex min-h-[48px] items-center justify-center text-sm font-medium text-[#F4F4F6] underline decoration-[#F4F4F6]/35 underline-offset-8 transition-colors hover:text-[#D97706] hover:decoration-[#D97706] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D97706]"
              >
                Explore Menu
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet full-width editorial fact bar */}
      <div className="border-t border-[#F4F4F6]/8 bg-[#111114]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-[#F4F4F6]/8 sm:grid-cols-4">
          <div className="px-4 py-4 sm:px-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#F4F4F6]">11 AM – 11 PM</p>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">Open Daily</p>
          </div>
          <div className="px-4 py-4 sm:px-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#F4F4F6]">3 Specialists</p>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">Zain, Hamza &amp; Bilal</p>
          </div>
          <div className="border-t border-[#F4F4F6]/8 px-4 py-4 sm:border-t-0 sm:px-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#F4F4F6]">Live Slot Lock</p>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">Zero double-bookings</p>
          </div>
          <div className="border-t border-[#F4F4F6]/8 px-4 py-4 sm:border-t-0 sm:px-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#F4F4F6]">Verified Reviews</p>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">Completed visits only</p>
          </div>
        </div>
      </div>
    </section>
  );
}
