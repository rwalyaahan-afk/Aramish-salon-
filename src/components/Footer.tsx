import { Clock, Instagram, Lock, MapPin, MessageCircle } from 'lucide-react';
import { SALON_INFO } from '../data/catalog';

interface FooterProps {
  onOpenStaffPortal: () => void;
  onOpenMyBookings: () => void;
}

export function Footer({ onOpenStaffPortal, onOpenMyBookings }: FooterProps) {
  const whatsappLink = `https://wa.me/${SALON_INFO.whatsappNumber}?text=${encodeURIComponent(
    "Assalam-o-Alaikum! I'd like to inquire about an appointment at Fade The Blade — Men's Salon, Block 8 Clifton."
  )}`;

  return (
    <footer className="border-t border-[#F4F4F6]/8 bg-[#08080A] pb-24 pt-14 sm:pb-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <p className="font-display text-3xl font-bold tracking-[0.08em] text-[#F4F4F6]">
              {SALON_INFO.brand}
            </p>
            <p className="mt-1.5 text-xs font-medium tracking-wide text-[#D97706]">
              {SALON_INFO.fullName}
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#A1A1AA]">
              Sharp fades, razor line-ups, and sculpted beards engineered around zero wait time.
            </p>
          </div>

          <div className="space-y-3 text-sm text-[#A1A1AA]">
            <p className="text-xs font-medium tracking-[0.14em] text-[#F4F4F6]">Visit Us</p>
            <p className="flex items-start gap-2.5 leading-relaxed">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
              <span>{SALON_INFO.address}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
              <span>{SALON_INFO.hoursLabel}</span>
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium tracking-[0.14em] text-[#F4F4F6]">Connect</p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#D97706]/45 bg-[#141417] px-4 py-2 text-xs font-medium text-[#F4F4F6] transition-colors hover:border-[#D97706] hover:text-[#D97706]"
              >
                <MessageCircle className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href={SALON_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#F4F4F6]/12 bg-[#141417] px-4 py-2 text-xs font-medium text-[#F4F4F6] transition-colors hover:border-[#F4F4F6]/35"
              >
                <Instagram className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />
                {SALON_INFO.instagramHandle}
              </a>
            </div>
            <p className="font-mono-tabular pt-1 text-xs text-[#A1A1AA]">
              Phone &amp; WhatsApp: {SALON_INFO.phoneDisplay}
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#F4F4F6]/8 pt-6 text-xs text-[#A1A1AA] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {SALON_INFO.fullName}. Block 8, Clifton, Karachi.
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onOpenMyBookings}
              className="min-h-[36px] transition-colors hover:text-[#F4F4F6] focus-visible:outline-2 focus-visible:outline-[#D97706]"
            >
              My Bookings
            </button>
            <button
              type="button"
              onClick={onOpenStaffPortal}
              aria-label="Staff Access"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-[11px] text-[#71717A] transition-colors hover:text-[#D97706] focus-visible:outline-2 focus-visible:outline-[#D97706]"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              Staff Access
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
