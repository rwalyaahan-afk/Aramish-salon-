import { SALON_INFO } from '../data/catalog';

export type ActiveView = 'home' | 'my-bookings' | 'staff';

interface NavbarProps {
  activeView: ActiveView;
  onNavigateHomeSection: (sectionId: string) => void;
  onOpenMyBookings: () => void;
}

export function Navbar({
  activeView,
  onNavigateHomeSection,
  onOpenMyBookings,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#F4F4F6]/8 bg-[#0B0B0D]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigateHomeSection('top')}
          className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-[0.1em] text-[#F4F4F6] transition-colors hover:text-[#D97706] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D97706] sm:text-2xl"
          aria-label="Fade The Blade Home"
        >
          {SALON_INFO.brand}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-sm font-medium text-[#A1A1AA] md:flex"
        >
          <button
            type="button"
            onClick={() => onNavigateHomeSection('booking')}
            className={`shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#F4F4F6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D97706] ${
              activeView === 'home' ? 'text-[#F4F4F6]' : ''
            }`}
          >
            Book
          </button>
          <button
            type="button"
            onClick={() => onNavigateHomeSection('services')}
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#F4F4F6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D97706]"
          >
            Services
          </button>
          <button
            type="button"
            onClick={() => onNavigateHomeSection('reviews')}
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#F4F4F6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D97706]"
          >
            Reviews
          </button>
          <button
            type="button"
            onClick={() => onNavigateHomeSection('gallery')}
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#F4F4F6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D97706]"
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={onOpenMyBookings}
            className={`shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#F4F4F6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D97706] ${
              activeView === 'my-bookings'
                ? 'border-b border-[#D97706] text-[#D97706]'
                : ''
            }`}
          >
            My Bookings
          </button>
        </nav>

        {/* Zone 3: Mobile quick link + Primary action */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMyBookings}
            className={`shrink-0 whitespace-nowrap px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] md:hidden ${
              activeView === 'my-bookings'
                ? 'text-[#D97706]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            My Bookings
          </button>
          <button
            type="button"
            onClick={() => onNavigateHomeSection('booking')}
            className="min-h-[40px] shrink-0 whitespace-nowrap rounded-md bg-[#D97706] px-4 py-2 text-xs font-semibold tracking-wide text-[#0B0B0D] transition-colors hover:bg-[#F59E0B] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] sm:px-5 sm:text-sm"
          >
            Book Chair
          </button>
        </div>
      </div>
    </header>
  );
}
