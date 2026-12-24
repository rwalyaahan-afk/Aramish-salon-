import { type FormEvent, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  CalendarDays,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  Lock,
  MessageCircle,
  MessageSquareQuote,
  Power,
  RotateCcw,
  Search,
  Settings,
  XCircle,
} from 'lucide-react';
import { BARBER_MAP, BARBERS, SERVICE_MAP } from '../data/catalog';
import {
  blockEntireDay,
  blockWalkInSlot,
  resetDemoData,
  updateBookingStatus,
} from '../store/bookingStore';
import { reviewStore } from '../store/reviewStore';
import { type SalonSettings, salonSettingsStore } from '../store/settingsStore';
import type { BookingRecord, BookingStatus, GalleryItem, ReviewRecord } from '../types/booking';
import {
  getStoredPinHash,
  isAdminSessionActive,
  isValidPinFormat,
  setAdminSessionActive,
  setStoredPin,
  verifyPinMatch,
} from '../utils/adminAuth';
import {
  formatDateISO,
  formatHumanDate,
  formatPKR,
  formatTime12Hour,
  generateDailyTimeSlots,
} from '../utils/bookingLogic';
import { buildWhatsAppReminderUrl } from '../utils/reminderLogic';
import { GalleryManagerPanel } from './admin/GalleryManagerPanel';
import { PinLockScreen } from './admin/PinLockScreen';
import { RemindersPanel } from './admin/RemindersPanel';
import { ReviewsManagerPanel } from './admin/ReviewsManagerPanel';

type AdminTab = 'overview' | 'bookings' | 'blocker' | 'reviews' | 'gallery' | 'settings';

interface StaffPortalProps {
  bookings: BookingRecord[];
  galleryItems: GalleryItem[];
  reviews: ReviewRecord[];
  salonSettings: SalonSettings;
  onBackToHome: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function StaffPortal({
  bookings,
  galleryItems,
  reviews,
  salonSettings,
  onBackToHome,
  onNotify,
}: StaffPortalProps) {
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const timeSlots = useMemo(() => generateDailyTimeSlots(), []);

  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => isAdminSessionActive());
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Bookings Manager filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterBarber, setFilterBarber] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | BookingStatus>('all');

  // Walk-in Blocker form state
  const [blockBarberId, setBlockBarberId] = useState<string>(BARBERS[0].id);
  const [blockDate, setBlockDate] = useState<string>(todayISO);
  const [blockTime, setBlockTime] = useState<string>('16:00');
  const [blockDuration, setBlockDuration] = useState<number>(30);
  const [blockWholeDay, setBlockWholeDay] = useState<boolean>(false);
  const [blockReason, setBlockReason] = useState<string>('');

  // Change PIN form state
  const [currentPin, setCurrentPin] = useState<string>('');
  const [newPin, setNewPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [pinChangeMsg, setPinChangeMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Shop Closed note draft
  const [closedMsgDraft, setClosedMsgDraft] = useState<string>(salonSettings.closedMessage);

  // Reset confirmation modal
  const [showResetModal, setShowResetModal] = useState<boolean>(false);

  const handleUnlocked = () => {
    setAdminSessionActive(true);
    setIsUnlocked(true);
  };

  const handleLockLogout = () => {
    setAdminSessionActive(false);
    setIsUnlocked(false);
    setActiveTab('overview');
  };

  const handleBackToCustomerSite = () => {
    onBackToHome();
  };

  // Overview KPIs (strictly Today)
  const overviewStats = useMemo(() => {
    let totalBookings = 0;
    let expectedRevenue = 0;
    let completedCuts = 0;
    let cancelledOrBlocked = 0;

    for (const b of bookings) {
      if (b.date !== todayISO) continue;
      if (b.status === 'Cancelled' || b.status === 'Blocked') {
        cancelledOrBlocked += 1;
        continue;
      }
      totalBookings += 1;
      expectedRevenue += b.totalPrice;
      if (b.status === 'Completed') {
        completedCuts += 1;
      }
    }

    return { totalBookings, expectedRevenue, completedCuts, cancelledOrBlocked };
  }, [bookings, todayISO]);

  // Next Upcoming Appointment
  const nextUpcoming = useMemo(() => {
    const upcoming = bookings
      .filter((b) => b.status === 'Confirmed')
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.timeSlot.localeCompare(b.timeSlot);
      });
    return upcoming[0] ?? null;
  }, [bookings]);

  // Filtered Live Bookings Manager list
  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (filterDate && b.date !== filterDate) return false;
        if (filterBarber !== 'all' && b.barberId !== filterBarber) return false;
        if (filterStatus !== 'all' && b.status !== filterStatus) return false;
        if (q) {
          const matchesId = b.bookingId.toLowerCase().includes(q);
          const matchesName = b.customerName.toLowerCase().includes(q);
          const qDigits = q.replace(/[^\d]/g, '');
          const matchesPhone =
            qDigits.length > 0 && b.customerPhone.replace(/[^\d]/g, '').includes(qDigits);
          if (!matchesId && !matchesName && !matchesPhone) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.timeSlot.localeCompare(b.timeSlot);
      });
  }, [bookings, filterDate, filterBarber, filterStatus, searchQuery]);

  const activeBlocks = useMemo(
    () =>
      bookings
        .filter((b) => b.status === 'Blocked')
        .sort((a, b) => {
          if (a.date !== b.date) return a.date.localeCompare(b.date);
          return a.timeSlot.localeCompare(b.timeSlot);
        }),
    [bookings]
  );

  const handleStatusChange = (bookingId: string, status: 'Completed' | 'Cancelled') => {
    const res = updateBookingStatus(bookingId, status);
    if (res.ok) {
      onNotify(
        'success',
        status === 'Cancelled'
          ? `${bookingId} cancelled. That slot is immediately available publicly.`
          : `${bookingId} marked as Completed.`
      );
    } else {
      onNotify('error', res.error ?? 'Could not update booking.');
    }
  };

  const handleBlockSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = blockWholeDay
      ? blockEntireDay(blockBarberId, blockDate, blockReason)
      : blockWalkInSlot({
          barberId: blockBarberId,
          date: blockDate,
          timeSlot: blockTime,
          duration: blockDuration,
          reason: blockReason,
        });

    if (!res.ok) {
      onNotify('error', res.error ?? 'Unable to block slot.');
      return;
    }
    onNotify(
      'success',
      blockWholeDay
        ? `Blocked entire day for ${BARBER_MAP[blockBarberId]?.name} on ${formatHumanDate(blockDate)}.`
        : `Blocked ${BARBER_MAP[blockBarberId]?.name} at ${formatTime12Hour(blockTime)} on ${formatHumanDate(blockDate)}.`
    );
    setBlockReason('');
  };

  const handleChangePin = (e: FormEvent) => {
    e.preventDefault();
    setPinChangeMsg(null);

    if (!verifyPinMatch(currentPin, getStoredPinHash())) {
      setPinChangeMsg({ type: 'error', text: 'Current PIN is incorrect.' });
      return;
    }
    if (!isValidPinFormat(newPin)) {
      setPinChangeMsg({ type: 'error', text: 'New PIN must be exactly 4 digits.' });
      return;
    }
    if (newPin !== confirmPin) {
      setPinChangeMsg({ type: 'error', text: 'New PIN and confirmation do not match.' });
      return;
    }
    if (setStoredPin(newPin)) {
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setPinChangeMsg({ type: 'success', text: 'Admin PIN updated successfully.' });
      onNotify('success', 'Admin PIN updated.');
    } else {
      setPinChangeMsg({ type: 'error', text: 'Could not save new PIN.' });
    }
  };

  const handleToggleShopClosed = () => {
    const nextClosed = !salonSettings.isShopClosed;
    salonSettingsStore.update({
      isShopClosed: nextClosed,
      closedMessage: closedMsgDraft.trim() || salonSettings.closedMessage,
    });
    onNotify(
      nextClosed ? 'info' : 'success',
      nextClosed
        ? 'Holiday / Shop Closed mode enabled. Online bookings are paused.'
        : 'Online bookings are now open again.'
    );
  };

  const handleSaveClosedMessage = () => {
    salonSettingsStore.update({
      closedMessage: closedMsgDraft.trim() || salonSettings.closedMessage,
    });
    onNotify('success', 'Updated closed-day announcement message.');
  };

  const handleResetConfirm = () => {
    resetDemoData();
    reviewStore.reset();
    setShowResetModal(false);
    setFilterDate('');
    setFilterBarber('all');
    setFilterStatus('all');
    setSearchQuery('');
    onNotify('info', 'Reset complete. Past completed visits and verified reviews restored; all upcoming slots are open.');
  };

  if (!isUnlocked) {
    return (
      <PinLockScreen
        onUnlocked={handleUnlocked}
        onExitToCustomerApp={handleBackToCustomerSite}
      />
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'bookings', label: 'Live Bookings', icon: CalendarDays },
    { id: 'blocker', label: 'Slot Blocker', icon: Ban },
    { id: 'reviews', label: `Reviews (${reviews.length})`, icon: MessageSquareQuote },
    { id: 'gallery', label: 'Gallery Photos', icon: ImagePlus },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#08080A] text-[#F4F4F6]">
      {/* Separate Admin Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#F4F4F6]/10 bg-[#0B0B0D]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-semibold tracking-[0.14em] text-[#D97706]">
              FADE THE BLADE
            </span>
            <span aria-hidden="true" className="text-[#F4F4F6]/20">
              /
            </span>
            <span className="text-xs font-medium tracking-wide text-[#D4D4D8]">
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleBackToCustomerSite}
              className="hidden min-h-[38px] items-center rounded-md border border-[#F4F4F6]/12 px-3.5 py-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-[#F4F4F6]/30 hover:text-[#F4F4F6] sm:inline-flex"
            >
              Back to Customer Site
            </button>
            <button
              type="button"
              onClick={handleLockLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#D97706]/40 bg-[#1F160A] px-3.5 py-1.5 text-xs font-semibold text-[#D97706] transition-colors hover:bg-[#D97706] hover:text-[#0B0B0D]"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Lock / Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8 lg:py-8">
        {/* Sidebar / Mobile Top Tabs */}
        <aside className="lg:w-56 lg:shrink-0">
          <nav
            aria-label="Admin sections"
            className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:flex-col lg:gap-1.5 lg:overflow-visible"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg border px-4 py-2.5 text-left text-xs font-medium transition-colors lg:w-full ${
                    isActive
                      ? 'border-[#D97706] bg-[#D97706] font-semibold text-[#0B0B0D]'
                      : 'border-[#F4F4F6]/8 bg-[#141417] text-[#A1A1AA] hover:border-[#F4F4F6]/20 hover:text-[#F4F4F6]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleBackToCustomerSite}
            className="mt-3 inline-flex min-h-[38px] items-center text-xs text-[#A1A1AA] hover:text-[#F4F4F6] sm:hidden"
          >
            ← Back to Customer Site
          </button>
        </aside>

        {/* Main Content Panel */}
        <main className="min-w-0 flex-1">
          {salonSettings.isShopClosed && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#FCA5A5]">
              <span>
                <strong>Holiday / Shop Closed Mode is ON:</strong> Online customer bookings are
                currently paused.
              </span>
              <button
                type="button"
                onClick={handleToggleShopClosed}
                className="underline underline-offset-4 hover:text-[#F4F4F6]"
              >
                Reopen Now
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium tracking-[0.14em] text-[#D97706]">
                  Today · {formatHumanDate(todayISO)}
                </p>
                <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4F4F6]">
                  Salon Overview
                </h1>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <div className="rounded-xl border border-[#F4F4F6]/8 bg-[#141417] p-5">
                  <p className="text-xs text-[#A1A1AA]">Today&apos;s Total Bookings</p>
                  <p className="font-mono-tabular mt-2 text-3xl font-semibold text-[#F4F4F6]">
                    {overviewStats.totalBookings}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F4F4F6]/8 bg-[#141417] p-5">
                  <p className="text-xs text-[#A1A1AA]">Expected Revenue</p>
                  <p className="font-mono-tabular mt-2 text-2xl font-semibold text-[#D97706] sm:text-3xl">
                    {formatPKR(overviewStats.expectedRevenue)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F4F4F6]/8 bg-[#141417] p-5">
                  <p className="text-xs text-[#A1A1AA]">Completed Cuts</p>
                  <p className="font-mono-tabular mt-2 text-3xl font-semibold text-[#4ADE80]">
                    {overviewStats.completedCuts}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F4F4F6]/8 bg-[#141417] p-5">
                  <p className="text-xs text-[#A1A1AA]">Cancelled / Blocked Slots</p>
                  <p className="font-mono-tabular mt-2 text-3xl font-semibold text-[#F4F4F6]">
                    {overviewStats.cancelledOrBlocked}
                  </p>
                </div>
              </div>

              {/* Next Upcoming Appointment Highlight */}
              <div className="rounded-xl border border-[#D97706]/35 bg-[#141417] p-6">
                <p className="text-xs font-medium tracking-[0.14em] text-[#D97706]">
                  Next Upcoming Appointment
                </p>
                {nextUpcoming ? (
                  (() => {
                    const barberName =
                      BARBER_MAP[nextUpcoming.barberId]?.name ?? nextUpcoming.barberId;
                    const serviceNames = nextUpcoming.serviceIds
                      .map((id) => SERVICE_MAP[id]?.name)
                      .filter((n): n is string => Boolean(n));
                    const whatsappUrl = buildWhatsAppReminderUrl(
                      nextUpcoming,
                      barberName,
                      serviceNames
                    );

                    return (
                      <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1.5">
                          <h2 className="font-display text-2xl font-semibold text-[#F4F4F6]">
                            {nextUpcoming.customerName}
                          </h2>
                          <p className="text-sm text-[#D4D4D8]">
                            {serviceNames.join(', ') || 'Grooming Appointment'}
                          </p>
                          <p className="text-xs text-[#A1A1AA]">
                            <span className="font-mono-tabular font-semibold text-[#D97706]">
                              {formatTime12Hour(nextUpcoming.timeSlot)}
                            </span>
                            <span className="mx-2" aria-hidden="true">·</span>
                            <span>{formatHumanDate(nextUpcoming.date)}</span>
                            <span className="mx-2" aria-hidden="true">·</span>
                            <span>Barber: {barberName}</span>
                            <span className="mx-2" aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{nextUpcoming.bookingId}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#D97706] px-4 py-2 text-xs font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            WhatsApp Customer
                          </a>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(nextUpcoming.bookingId, 'Completed')}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#4ADE80]/40 px-4 py-2 text-xs font-medium text-[#4ADE80] hover:bg-[#4ADE80]/10"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Mark Completed
                          </button>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <p className="mt-3 text-sm text-[#A1A1AA]">
                    All chairs are currently open — no upcoming bookings yet.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#F4F4F6]">
                  Live Bookings Manager
                </h1>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Search by guest name, phone number, or Booking ID. Cancelling frees the public
                  slot immediately.
                </p>
              </div>

              {/* Filters Bar */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#F4F4F6]/8 bg-[#141417] p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A1A1AA]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Search bookings"
                    placeholder="Name, phone, or FTB-XXXX"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="min-h-[42px] w-full rounded-md border border-[#F4F4F6]/12 bg-[#0B0B0D] pl-9 pr-3 text-xs text-[#F4F4F6] placeholder-[#71717A] focus:border-[#D97706] focus:outline-none"
                  />
                </div>

                <input
                  type="date"
                  aria-label="Filter by date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="min-h-[42px] rounded-md border border-[#F4F4F6]/12 bg-[#0B0B0D] px-3 text-xs text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                />

                <select
                  aria-label="Filter by barber"
                  value={filterBarber}
                  onChange={(e) => setFilterBarber(e.target.value)}
                  className="min-h-[42px] rounded-md border border-[#F4F4F6]/12 bg-[#0B0B0D] px-3 text-xs text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                >
                  <option value="all">All Barbers</option>
                  {BARBERS.map((barber) => (
                    <option key={barber.id} value={barber.id}>
                      {barber.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as 'all' | BookingStatus)}
                  className="min-h-[42px] rounded-md border border-[#F4F4F6]/12 bg-[#0B0B0D] px-3 text-xs text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Blocked">Blocked</option>
                </select>
              </div>

              {/* Bookings Table */}
              <div className="overflow-x-auto rounded-xl border border-[#F4F4F6]/8 bg-[#141417]">
                {filteredBookings.length === 0 ? (
                  <div className="px-6 py-12 text-center text-sm text-[#A1A1AA]">
                    {bookings.length === 0
                      ? 'No bookings yet — all time slots are currently open.'
                      : 'No bookings match your current filters.'}
                  </div>
                ) : (
                  <table className="w-full min-w-[720px] text-left text-xs">
                    <thead className="border-b border-[#F4F4F6]/8 bg-[#111114] text-[#A1A1AA]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Date &amp; Time</th>
                        <th className="px-4 py-3 font-medium">Customer / ID</th>
                        <th className="px-4 py-3 font-medium">Barber</th>
                        <th className="px-4 py-3 font-medium">Total</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F4F6]/6">
                      {filteredBookings.map((booking) => {
                        const barberName = BARBER_MAP[booking.barberId]?.name ?? booking.barberId;
                        const serviceNames = booking.serviceIds
                          .map((id) => SERVICE_MAP[id]?.name)
                          .filter((n): n is string => Boolean(n));
                        const whatsappUrl = buildWhatsAppReminderUrl(
                          booking,
                          barberName,
                          serviceNames
                        );

                        const statusClass =
                          booking.status === 'Confirmed'
                            ? 'text-[#D97706]'
                            : booking.status === 'Completed'
                              ? 'text-[#4ADE80]'
                              : booking.status === 'Blocked'
                                ? 'text-[#A1A1AA]'
                                : 'text-[#EF4444]';

                        return (
                          <tr key={booking.bookingId} className="align-middle">
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <p className="font-mono-tabular font-semibold text-[#F4F4F6]">
                                {formatTime12Hour(booking.timeSlot)}
                              </p>
                              <p className="text-[11px] text-[#A1A1AA]">
                                {formatHumanDate(booking.date)} · {booking.totalDuration}m
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-medium text-[#F4F4F6]">{booking.customerName}</p>
                              <p className="mt-0.5 text-[11px] text-[#A1A1AA]">
                                <span className="font-mono-tabular">{booking.bookingId}</span>
                                {booking.customerPhone !== 'Walk-in' && ` · ${booking.customerPhone}`}
                              </p>
                              {serviceNames.length > 0 && (
                                <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-[#71717A]">
                                  {serviceNames.join(', ')}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-[#D4D4D8]">
                              {barberName}
                            </td>
                            <td className="font-mono-tabular px-4 py-3.5 whitespace-nowrap text-[#F4F4F6]">
                              {booking.status === 'Blocked' ? '—' : formatPKR(booking.totalPrice)}
                            </td>
                            <td className={`px-4 py-3.5 whitespace-nowrap font-medium ${statusClass}`}>
                              {booking.status}
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-2">
                                {booking.status === 'Confirmed' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleStatusChange(booking.bookingId, 'Completed')
                                      }
                                      className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#4ADE80]/40 px-2.5 py-1 text-[11px] font-medium text-[#4ADE80] hover:bg-[#4ADE80]/10"
                                    >
                                      <Check className="h-3 w-3" aria-hidden="true" />
                                      Mark Completed
                                    </button>
                                    <a
                                      href={whatsappUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`WhatsApp ${booking.customerName}`}
                                      className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#D97706]/40 px-2.5 py-1 text-[11px] font-medium text-[#D97706] hover:bg-[#D97706]/10"
                                    >
                                      <MessageCircle className="h-3 w-3" aria-hidden="true" />
                                      WhatsApp
                                    </a>
                                  </>
                                )}
                                {(booking.status === 'Confirmed' || booking.status === 'Blocked') && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleStatusChange(booking.bookingId, 'Cancelled')
                                    }
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#EF4444]/40 px-2.5 py-1 text-[11px] font-medium text-[#EF4444] hover:bg-[#EF4444]/10"
                                  >
                                    <XCircle className="h-3 w-3" aria-hidden="true" />
                                    {booking.status === 'Blocked' ? 'Unblock' : 'Cancel Slot'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === 'blocker' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-[#F4F4F6]/10 bg-[#141417] p-6 lg:col-span-5">
                <h1 className="font-display text-2xl font-semibold text-[#F4F4F6]">
                  Walk-in / Slot Blocker
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                  Lock out a single time window or an entire day so online customers cannot book
                  unavailable chairs.
                </p>

                <form onSubmit={handleBlockSubmit} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="adm-block-barber" className="block text-xs text-[#D4D4D8]">
                      Barber
                    </label>
                    <select
                      id="adm-block-barber"
                      value={blockBarberId}
                      onChange={(e) => setBlockBarberId(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                    >
                      {BARBERS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} — {b.role}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="adm-block-date" className="block text-xs text-[#D4D4D8]">
                      Date
                    </label>
                    <input
                      id="adm-block-date"
                      type="date"
                      value={blockDate}
                      onChange={(e) => setBlockDate(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md border border-[#F4F4F6]/10 bg-[#0B0B0D] px-3.5 py-2 text-xs text-[#F4F4F6]">
                    <input
                      type="checkbox"
                      checked={blockWholeDay}
                      onChange={(e) => setBlockWholeDay(e.target.checked)}
                      className="h-4 w-4 accent-[#D97706]"
                    />
                    <span>Block Entire Day (11:00 AM – 11:00 PM)</span>
                  </label>

                  {!blockWholeDay && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="adm-block-time" className="block text-xs text-[#D4D4D8]">
                          Start Time
                        </label>
                        <select
                          id="adm-block-time"
                          value={blockTime}
                          onChange={(e) => setBlockTime(e.target.value)}
                          className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                        >
                          {timeSlots.map((slot) => (
                            <option key={slot} value={slot}>
                              {formatTime12Hour(slot)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="adm-block-duration" className="block text-xs text-[#D4D4D8]">
                          Duration
                        </label>
                        <select
                          id="adm-block-duration"
                          value={blockDuration}
                          onChange={(e) => setBlockDuration(Number(e.target.value))}
                          className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                        >
                          <option value={30}>30 minutes</option>
                          <option value={45}>45 minutes</option>
                          <option value={60}>60 minutes</option>
                          <option value={90}>90 minutes</option>
                          <option value={120}>2 hours</option>
                        </select>
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="adm-block-reason" className="block text-xs text-[#D4D4D8]">
                      Note / Reason (optional)
                    </label>
                    <input
                      id="adm-block-reason"
                      type="text"
                      placeholder="e.g., Walk-in fade or barber on break"
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F4F4F6] placeholder-[#71717A] focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex min-h-[46px] w-full items-center justify-center rounded-md bg-[#D97706] px-4 py-2.5 text-xs font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B]"
                  >
                    {blockWholeDay ? 'Block Entire Day' : 'Block Time Slot'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7">
                <h2 className="font-display text-xl font-semibold text-[#F4F4F6]">
                  Active Blocked Slots ({activeBlocks.length})
                </h2>
                <div className="mt-4 space-y-3">
                  {activeBlocks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#F4F4F6]/12 bg-[#141417] px-6 py-12 text-center text-xs text-[#A1A1AA]">
                      No slots are currently blocked. Use the form on the left to hold walk-in
                      chairs.
                    </div>
                  ) : (
                    activeBlocks.map((b) => (
                      <div
                        key={b.bookingId}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#F4F4F6]/10 bg-[#141417] px-5 py-4"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#F4F4F6]">{b.customerName}</p>
                          <p className="mt-1 text-xs text-[#A1A1AA]">
                            {BARBER_MAP[b.barberId]?.name ?? b.barberId} ·{' '}
                            {formatHumanDate(b.date)} ·{' '}
                            {b.totalDuration >= 720
                              ? 'Full Day (11:00 AM – 11:00 PM)'
                              : `${formatTime12Hour(b.timeSlot)} (${b.totalDuration} min)`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(b.bookingId, 'Cancelled')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#EF4444]/40 px-3.5 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-[#EF4444]/10"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Unblock
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <ReviewsManagerPanel reviews={reviews} onNotify={onNotify} />
          )}

          {activeTab === 'gallery' && (
            <GalleryManagerPanel items={galleryItems} onNotify={onNotify} />
          )}

          {activeTab === 'settings' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Shop Closed / Booking Availability Toggle */}
                <div className="rounded-xl border border-[#F4F4F6]/10 bg-[#141417] p-6">
                  <div className="flex items-center gap-2 text-[#D97706]">
                    <Power className="h-4 w-4" aria-hidden="true" />
                    <h2 className="font-display text-xl font-semibold text-[#F4F4F6]">
                      Booking Availability
                    </h2>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                    Toggle &ldquo;Holiday / Shop Closed&rdquo; mode to temporarily pause online
                    customer bookings across the entire site.
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-[#F4F4F6]/8 bg-[#0B0B0D] p-4">
                    <div>
                      <p className="text-sm font-medium text-[#F4F4F6]">
                        {salonSettings.isShopClosed
                          ? 'Holiday / Shop Closed'
                          : 'Accepting Online Bookings'}
                      </p>
                      <p className="text-[11px] text-[#A1A1AA]">
                        {salonSettings.isShopClosed
                          ? 'Public booking form is paused'
                          : 'All open slots are live'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={salonSettings.isShopClosed}
                      onClick={handleToggleShopClosed}
                      className={`min-h-[40px] shrink-0 rounded-md px-4 py-2 text-xs font-semibold transition-colors ${
                        salonSettings.isShopClosed
                          ? 'bg-[#EF4444] text-[#0B0B0D]'
                          : 'bg-[#D97706] text-[#0B0B0D] hover:bg-[#F59E0B]'
                      }`}
                    >
                      {salonSettings.isShopClosed ? 'Reopen Shop' : 'Pause Bookings'}
                    </button>
                  </div>

                  <div className="mt-4">
                    <label htmlFor="closed-msg" className="block text-xs text-[#D4D4D8]">
                      Closed-Day Notice Message
                    </label>
                    <textarea
                      id="closed-msg"
                      rows={2}
                      value={closedMsgDraft}
                      onChange={(e) => setClosedMsgDraft(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveClosedMessage}
                      className="mt-2 min-h-[38px] rounded-md border border-[#F4F4F6]/15 px-3.5 py-1.5 text-xs text-[#D4D4D8] hover:border-[#D97706] hover:text-[#D97706]"
                    >
                      Save Notice
                    </button>
                  </div>
                </div>

                {/* Change PIN */}
                <div className="rounded-xl border border-[#F4F4F6]/10 bg-[#141417] p-6">
                  <div className="flex items-center gap-2 text-[#D97706]">
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    <h2 className="font-display text-xl font-semibold text-[#F4F4F6]">
                      Change Admin PIN
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Update your private 4-digit access PIN stored securely on this device.
                  </p>

                  <form onSubmit={handleChangePin} className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="pin-current" className="block text-xs text-[#D4D4D8]">
                        Current PIN
                      </label>
                      <input
                        id="pin-current"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={currentPin}
                        onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                        className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3 py-2 text-sm tracking-[0.3em] text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="pin-new" className="block text-xs text-[#D4D4D8]">
                          New 4-Digit PIN
                        </label>
                        <input
                          id="pin-new"
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={newPin}
                          onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                          className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3 py-2 text-sm tracking-[0.3em] text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="pin-confirm" className="block text-xs text-[#D4D4D8]">
                          Confirm PIN
                        </label>
                        <input
                          id="pin-confirm"
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={confirmPin}
                          onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                          className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#0B0B0D] px-3 py-2 text-sm tracking-[0.3em] text-[#F4F4F6] focus:border-[#D97706] focus:outline-none"
                        />
                      </div>
                    </div>

                    {pinChangeMsg && (
                      <p
                        role="alert"
                        className={`text-xs font-medium ${
                          pinChangeMsg.type === 'success' ? 'text-[#4ADE80]' : 'text-[#EF4444]'
                        }`}
                      >
                        {pinChangeMsg.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="min-h-[44px] rounded-md bg-[#D97706] px-5 py-2.5 text-xs font-semibold text-[#0B0B0D] hover:bg-[#F59E0B]"
                    >
                      Save New PIN
                    </button>
                  </form>
                </div>
              </div>

              {/* Automated WhatsApp 1-Hour Reminders Panel */}
              <RemindersPanel bookings={bookings} onNotify={onNotify} />

              {/* Reset Demo Data */}
              <div className="rounded-xl border border-[#F4F4F6]/10 bg-[#141417] p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-[#D97706]">
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <h2 className="font-display text-xl font-semibold text-[#F4F4F6]">
                        Reset Demo Data
                      </h2>
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA]">
                      Clear all stored bookings and reopen every time slot across the salon.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(true)}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-md border border-[#EF4444]/40 bg-[#0B0B0D] px-5 py-2.5 text-xs font-medium text-[#EF4444] transition-colors hover:bg-[#EF4444]/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset Demo Data
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Confirmation Modal for Reset Demo Data */}
      {showResetModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl border border-[#F4F4F6]/15 bg-[#141417] p-6 shadow-2xl">
            <h2 id="reset-modal-title" className="font-display text-xl font-semibold text-[#F4F4F6]">
              Reset all bookings?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
              This will restore the 3 past completed demo visits and their verified reviews while
              clearing all other bookings and blocked slots so every upcoming chair is open.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="min-h-[42px] rounded-md border border-[#F4F4F6]/15 px-4 py-2 text-xs font-medium text-[#D4D4D8] hover:text-[#F4F4F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetConfirm}
                className="min-h-[42px] rounded-md bg-[#EF4444] px-4 py-2 text-xs font-semibold text-[#0B0B0D] hover:opacity-90"
              >
                Yes, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
