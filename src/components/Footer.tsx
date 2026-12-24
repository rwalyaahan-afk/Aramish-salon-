import { Clock, Instagram, Lock, MapPin, MessageCircle } from 'lucide-react';
import { SALON_INFO } from '../data/catalog';

interface FooterProps {
  onOpenStaffPortal: () => void;
  onOpenMyBookings: () => void;
}

export function Footer({ onOpenStaffPortal, onOpenMyBookings }: FooterProps) {
  const whatsappLink = `https://wa.me/${SALON_INFO.whatsappNumber}?text=${encodeURIComponent(
    "Assalam-o-Alaikum! I'd like to inquire about an appointment at Aaramish Men's Salon, Block 5 Clifton."
  )}`;

  return (
    <footer className="border-t border-[#F5F5F0]/8 bg-[#0A0A0A] pb-24 pt-14 sm:pb-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <p className="font-display text-2xl font-semibold tracking-[0.14em] text-[#F5F5F0]">
              {SALON_INFO.brand}
            </p>
            <p className="mt-2 text-xs tracking-wide text-[#C9A24B]">{SALON_INFO.fullName}</p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#A6A298]">
              Precision cuts, sculpted beards, and calm grooming rituals designed around zero wait
              time.
            </p>
          </div>

          <div className="space-y-3 text-sm text-[#A6A298]">
            <p className="text-xs font-medium tracking-[0.14em] text-[#F5F5F0]">Visit Us</p>
            <p className="flex items-start gap-2.5 leading-relaxed">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A24B]" aria-hidden="true" />
              <span>{SALON_INFO.address}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-[#C9A24B]" aria-hidden="true" />
              <span>
                {SALON_INFO.daysLabel}, {SALON_INFO.hoursLabel.replace(' Daily', '')}
              </span>
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium tracking-[0.14em] text-[#F5F5F0]">Connect</p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C9A24B]/40 bg-[#161616] px-4 py-2 text-xs font-medium text-[#F5F5F0] transition-colors hover:border-[#C9A24B] hover:text-[#C9A24B]"
              >
                <MessageCircle className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href={SALON_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#F5F5F0]/12 bg-[#161616] px-4 py-2 text-xs font-medium text-[#F5F5F0] transition-colors hover:border-[#F5F5F0]/35"
              >
                <Instagram className="h-4 w-4 text-[#A6A298]" aria-hidden="true" />
                {SALON_INFO.instagramHandle}
              </a>
            </div>
            <p className="pt-1 text-xs text-[#A6A298]">Direct line: {SALON_INFO.phoneDisplay}</p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#F5F5F0]/8 pt-6 text-xs text-[#A6A298] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {SALON_INFO.fullName}. Block 5, Clifton, Karachi.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onOpenMyBookings}
              className="min-h-[36px] transition-colors hover:text-[#F5F5F0] focus-visible:outline-2 focus-visible:outline-[#C9A24B]"
            >
              My Bookings
            </button>
            <button
              type="button"
              onClick={onOpenStaffPortal}
              aria-label="Staff Access"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-[11px] text-[#7A766D] transition-colors hover:text-[#C9A24B] focus-visible:outline-2 focus-visible:outline-[#C9A24B]"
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
