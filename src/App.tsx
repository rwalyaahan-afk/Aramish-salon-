import { useCallback, useEffect, useState } from 'react';
import { BookingFlow } from './components/BookingFlow';
import { ConfirmationTicket } from './components/ConfirmationTicket';
import { Footer } from './components/Footer';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { MyBookingsView } from './components/MyBookingsView';
import { type ActiveView, Navbar } from './components/Navbar';
import { ReviewsSection } from './components/ReviewsSection';
import { StaffPortal } from './components/StaffPortal';
import { ToastContainer } from './components/ToastContainer';
import { useBookings } from './hooks/useBookings';
import { useGallery } from './hooks/useGallery';
import { useReviews } from './hooks/useReviews';
import { useSalonSettings } from './hooks/useSalonSettings';
import { reminderStore } from './store/reminderStore';
import type { BookingRecord, ToastMessage } from './types/booking';
import { createReminderLogEntry, findPendingAutoReminders } from './utils/reminderLogic';

function isAdminRouteActive(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return hash === '#admin' || hash.startsWith('#admin/') || params.get('portal') === 'admin';
}

export default function App() {
  const bookings = useBookings();
  const galleryItems = useGallery();
  const reviews = useReviews();
  const salonSettings = useSalonSettings();

  const [activeView, setActiveView] = useState<ActiveView>(() =>
    isAdminRouteActive() ? 'staff' : 'home'
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(['svc-skin-fade']);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [lookupSeedQuery, setLookupSeedQuery] = useState<string>('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4800);
    },
    [dismissToast]
  );

  // Sync URL hash `#admin` / `?portal=admin` route cleanly
  useEffect(() => {
    const syncFromHash = () => {
      if (isAdminRouteActive()) {
        setConfirmedBooking(null);
        setActiveView('staff');
      }
    };
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  // Background automated 1-hour WhatsApp reminder dispatcher (runs every 30s)
  useEffect(() => {
    const runCheck = () => {
      if (!reminderStore.isAutoEnabled()) return;
      const nowMs = Date.now();
      const due = findPendingAutoReminders(bookings, reminderStore.getLogs(), nowMs);
      if (due.length > 0) {
        const newLogs = due.map((item) => createReminderLogEntry(item, 'auto', nowMs));
        reminderStore.appendLogs(newLogs);
        if (activeView === 'staff') {
          notify(
            'info',
            `1h WhatsApp reminder auto-triggered for ${due.map((d) => d.booking.customerName).join(', ')}.`
          );
        }
      }
    };
    runCheck();
    const interval = window.setInterval(runCheck, 30_000);
    return () => window.clearInterval(interval);
  }, [bookings, activeView, notify]);

  const handleToggleService = useCallback((serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  }, []);

  const clearAdminUrlMarker = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash.toLowerCase().startsWith('#admin')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const url = new URL(window.location.href);
    if (url.searchParams.get('portal') === 'admin') {
      url.searchParams.delete('portal');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleNavigateHomeSection = useCallback(
    (sectionId: string) => {
      clearAdminUrlMarker();
      const switchingView = activeView !== 'home' || confirmedBooking !== null;
      setConfirmedBooking(null);
      setActiveView('home');
      if (switchingView) {
        window.setTimeout(() => scrollToSection(sectionId), 60);
      } else {
        scrollToSection(sectionId);
      }
    },
    [activeView, clearAdminUrlMarker, confirmedBooking, scrollToSection]
  );

  const handleSelectLookService = useCallback(
    (serviceId: string) => {
      setSelectedServiceIds((prev) => (prev.includes(serviceId) ? prev : [...prev, serviceId]));
      handleNavigateHomeSection('booking');
      notify('info', 'Added look service to your chair booking.');
    },
    [handleNavigateHomeSection, notify]
  );

  const handleOpenMyBookings = useCallback(
    (seedQuery?: string) => {
      clearAdminUrlMarker();
      if (typeof seedQuery === 'string') {
        setLookupSeedQuery(seedQuery);
      }
      setConfirmedBooking(null);
      setActiveView('my-bookings');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [clearAdminUrlMarker]
  );

  const handleOpenStaffPortal = useCallback(() => {
    setConfirmedBooking(null);
    setActiveView('staff');
    if (typeof window !== 'undefined' && window.location.hash !== '#admin') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#admin`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBookingConfirmed = useCallback((booking: BookingRecord) => {
    setConfirmedBooking(booking);
    setSelectedServiceIds([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Completely separate full-screen Admin Portal (no customer Navbar or Footer)
  if (activeView === 'staff') {
    return (
      <>
        <StaffPortal
          bookings={bookings}
          galleryItems={galleryItems}
          reviews={reviews}
          salonSettings={salonSettings}
          onBackToHome={() => handleNavigateHomeSection('top')}
          onNotify={notify}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0D] text-[#F4F4F6]">
      <Navbar
        activeView={activeView}
        onNavigateHomeSection={handleNavigateHomeSection}
        onOpenMyBookings={() => handleOpenMyBookings()}
      />

      <main className="flex-1">
        {activeView === 'my-bookings' ? (
          <MyBookingsView
            bookings={bookings}
            reviews={reviews}
            initialQuery={lookupSeedQuery}
            onBackToHome={() => handleNavigateHomeSection('booking')}
            onNotify={notify}
          />
        ) : confirmedBooking ? (
          <ConfirmationTicket
            booking={confirmedBooking}
            onBookAnother={() => {
              setConfirmedBooking(null);
              setSelectedServiceIds(['svc-skin-fade']);
              window.setTimeout(() => scrollToSection('booking'), 60);
            }}
            onViewMyBookings={(id) => handleOpenMyBookings(id)}
          />
        ) : (
          <>
            <HeroSection
              onBookClick={() => scrollToSection('booking')}
              onExploreServices={() => scrollToSection('services')}
            />
            <BookingFlow
              bookings={bookings}
              salonSettings={salonSettings}
              selectedServiceIds={selectedServiceIds}
              onToggleService={handleToggleService}
              onBookingConfirmed={handleBookingConfirmed}
              onNotify={notify}
            />
            <ReviewsSection
              reviews={reviews}
              onOpenMyBookings={() => handleOpenMyBookings()}
            />
            <GallerySection
              items={galleryItems}
              onSelectLookService={handleSelectLookService}
            />
          </>
        )}
      </main>

      <Footer
        onOpenStaffPortal={handleOpenStaffPortal}
        onOpenMyBookings={() => handleOpenMyBookings()}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
