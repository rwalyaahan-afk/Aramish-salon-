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
    <header className="sticky top-0 z-40 border-b border-[#F5F5F0]/8 bg-[#0D0D0D]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigateHomeSection('top')}
          className="font-display shrink-0 whitespace-nowrap text-lg font-semibold tracking-[0.14em] text-[#F5F5F0] transition-colors hover:text-[#C9A24B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A24B] sm:text-xl"
          aria-label="Aaramish Home"
        >
          {SALON_INFO.brand}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-sm font-medium text-[#A6A298] md:flex"
        >
          <button
            type="button"
            onClick={() => onNavigateHomeSection('booking')}
            className={`shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#F5F5F0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A24B] ${
              activeView === 'home' ? 'text-[#F5F5F0]' : ''
            }`}
          >
            Book
          </button>
          <button
            type="button"
            onClick={() => onNavigateHomeSection('services')}
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#F5F5F0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A24B]"
          >
            Services
          </button>
          <button
            type="button"
            onClick={() => onNavigateHomeSection('gallery')}
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#F5F5F0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A24B]"
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={onOpenMyBookings}
            className={`shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#F5F5F0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A24B] ${
              activeView === 'my-bookings'
                ? 'border-b border-[#C9A24B] text-[#C9A24B]'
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
            className={`shrink-0 whitespace-nowrap px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] md:hidden ${
              activeView === 'my-bookings'
                ? 'text-[#C9A24B]'
                : 'text-[#A6A298] hover:text-[#F5F5F0]'
            }`}
          >
            My Bookings
          </button>
          <button
            type="button"
            onClick={() => onNavigateHomeSection('booking')}
            className="min-h-[40px] shrink-0 whitespace-nowrap rounded-md bg-[#C9A24B] px-4 py-2 text-xs font-semibold tracking-wide text-[#0D0D0D] transition-colors hover:bg-[#D8B563] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] sm:px-5 sm:text-sm"
          >
            Book Chair
          </button>
        </div>
      </div>
    </header>
  );
}
