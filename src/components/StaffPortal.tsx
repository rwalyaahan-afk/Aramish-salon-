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
import { type SalonSettings, salonSettingsStore } from '../store/settingsStore';
import type { BookingRecord, BookingStatus, GalleryItem } from '../types/booking';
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

type AdminTab = 'overview' | 'bookings' | 'blocker' | 'gallery' | 'settings';

interface StaffPortalProps {
  bookings: BookingRecord[];
  galleryItems: GalleryItem[];
  salonSettings: SalonSettings;
  onBackToHome: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function StaffPortal({
  bookings,
  galleryItems,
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
    setShowResetModal(false);
    setFilterDate('');
    setFilterBarber('all');
    setFilterStatus('all');
    setSearchQuery('');
    onNotify('info', 'All bookings cleared. Every time slot is now open.');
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
    { id: 'gallery', label: 'Gallery Photos', icon: ImagePlus },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#090909] text-[#F5F5F0]">
      {/* Separate Admin Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#F5F5F0]/10 bg-[#0D0D0D]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-semibold tracking-[0.14em] text-[#C9A24B]">
              AARAMISH
            </span>
            <span aria-hidden="true" className="text-[#F5F5F0]/20">
              /
            </span>
            <span className="text-xs font-medium tracking-wide text-[#D0CCC2]">
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleBackToCustomerSite}
              className="hidden min-h-[38px] items-center rounded-md border border-[#F5F5F0]/12 px-3.5 py-1.5 text-xs font-medium text-[#A6A298] transition-colors hover:border-[#F5F5F0]/30 hover:text-[#F5F5F0] sm:inline-flex"
            >
              Back to Customer Site
            </button>
            <button
              type="button"
              onClick={handleLockLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#C9A24B]/40 bg-[#1C1912] px-3.5 py-1.5 text-xs font-semibold text-[#C9A24B] transition-colors hover:bg-[#C9A24B] hover:text-[#0D0D0D]"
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
                      ? 'border-[#C9A24B] bg-[#C9A24B] font-semibold text-[#0D0D0D]'
                      : 'border-[#F5F5F0]/8 bg-[#141414] text-[#A6A298] hover:border-[#F5F5F0]/20 hover:text-[#F5F5F0]'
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
            className="mt-3 inline-flex min-h-[38px] items-center text-xs text-[#A6A298] hover:text-[#F5F5F0] sm:hidden"
          >
            ← Back to Customer Site
          </button>
        </aside>

        {/* Main Content Panel */}
        <main className="min-w-0 flex-1">
          {salonSettings.isShopClosed && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E06C65]/40 bg-[#E06C65]/10 px-4 py-3 text-xs text-[#F4B4B0]">
              <span>
                <strong>Holiday / Shop Closed Mode is ON:</strong> Online customer bookings are
                currently paused.
              </span>
              <button
                type="button"
                onClick={handleToggleShopClosed}
                className="underline underline-offset-4 hover:text-[#F5F5F0]"
              >
                Reopen Now
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium tracking-[0.14em] text-[#C9A24B]">
                  Today · {formatHumanDate(todayISO)}
                </p>
                <h1 className="font-display mt-1 text-3xl font-semibold text-[#F5F5F0]">
                  Salon Overview
                </h1>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <div className="rounded-xl border border-[#F5F5F0]/8 bg-[#141414] p-5">
                  <p className="text-xs text-[#A6A298]">Today&apos;s Total Bookings</p>
                  <p className="font-mono-tabular mt-2 text-3xl font-semibold text-[#F5F5F0]">
                    {overviewStats.totalBookings}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F5F5F0]/8 bg-[#141414] p-5">
                  <p className="text-xs text-[#A6A298]">Expected Revenue</p>
                  <p className="font-mono-tabular mt-2 text-2xl font-semibold text-[#C9A24B] sm:text-3xl">
                    {formatPKR(overviewStats.expectedRevenue)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F5F5F0]/8 bg-[#141414] p-5">
                  <p className="text-xs text-[#A6A298]">Completed Cuts</p>
                  <p className="font-mono-tabular mt-2 text-3xl font-semibold text-[#89C79B]">
                    {overviewStats.completedCuts}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F5F5F0]/8 bg-[#141414] p-5">
                  <p className="text-xs text-[#A6A298]">Cancelled / Blocked Slots</p>
                  <p className="font-mono-tabular mt-2 text-3xl font-semibold text-[#F5F5F0]">
                    {overviewStats.cancelledOrBlocked}
                  </p>
                </div>
              </div>

              {/* Next Upcoming Appointment Highlight */}
              <div className="rounded-xl border border-[#C9A24B]/35 bg-[#141414] p-6">
                <p className="text-xs font-medium tracking-[0.14em] text-[#C9A24B]">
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
                          <h2 className="font-display text-2xl font-semibold text-[#F5F5F0]">
                            {nextUpcoming.customerName}
                          </h2>
                          <p className="text-sm text-[#D0CCC2]">
                            {serviceNames.join(', ') || 'Grooming Appointment'}
                          </p>
                          <p className="text-xs text-[#A6A298]">
                            <span className="font-mono-tabular font-semibold text-[#C9A24B]">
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
                            className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#C9A24B] px-4 py-2 text-xs font-semibold text-[#0D0D0D] transition-colors hover:bg-[#D8B563]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            WhatsApp Customer
                          </a>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(nextUpcoming.bookingId, 'Completed')}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#89C79B]/40 px-4 py-2 text-xs font-medium text-[#89C79B] hover:bg-[#89C79B]/10"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Mark Completed
                          </button>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <p className="mt-3 text-sm text-[#A6A298]">
                    All chairs are currently open — no upcoming bookings yet.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#F5F5F0]">
                  Live Bookings Manager
                </h1>
                <p className="mt-1 text-xs text-[#A6A298]">
                  Search by guest name, phone number, or Booking ID. Cancelling frees the public
                  slot immediately.
                </p>
              </div>

              {/* Filters Bar */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#F5F5F0]/8 bg-[#141414] p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A6A298]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Search bookings"
                    placeholder="Name, phone, or ARM-XXXX"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="min-h-[42px] w-full rounded-md border border-[#F5F5F0]/12 bg-[#0D0D0D] pl-9 pr-3 text-xs text-[#F5F5F0] placeholder-[#6E6A61] focus:border-[#C9A24B] focus:outline-none"
                  />
                </div>

                <input
                  type="date"
                  aria-label="Filter by date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="min-h-[42px] rounded-md border border-[#F5F5F0]/12 bg-[#0D0D0D] px-3 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
                />

                <select
                  aria-label="Filter by barber"
                  value={filterBarber}
                  onChange={(e) => setFilterBarber(e.target.value)}
                  className="min-h-[42px] rounded-md border border-[#F5F5F0]/12 bg-[#0D0D0D] px-3 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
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
                  className="min-h-[42px] rounded-md border border-[#F5F5F0]/12 bg-[#0D0D0D] px-3 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Blocked">Blocked</option>
                </select>
              </div>

              {/* Bookings Table */}
              <div className="overflow-x-auto rounded-xl border border-[#F5F5F0]/8 bg-[#141414]">
                {filteredBookings.length === 0 ? (
                  <div className="px-6 py-12 text-center text-sm text-[#A6A298]">
                    {bookings.length === 0
                      ? 'No bookings yet — all time slots are currently open.'
                      : 'No bookings match your current filters.'}
                  </div>
                ) : (
                  <table className="w-full min-w-[720px] text-left text-xs">
                    <thead className="border-b border-[#F5F5F0]/8 bg-[#101010] text-[#A6A298]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Date &amp; Time</th>
                        <th className="px-4 py-3 font-medium">Customer / ID</th>
                        <th className="px-4 py-3 font-medium">Barber</th>
                        <th className="px-4 py-3 font-medium">Total</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F5F5F0]/6">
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
                            ? 'text-[#C9A24B]'
                            : booking.status === 'Completed'
                              ? 'text-[#89C79B]'
                              : booking.status === 'Blocked'
                                ? 'text-[#A6A298]'
                                : 'text-[#E06C65]';

                        return (
                          <tr key={booking.bookingId} className="align-middle">
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <p className="font-mono-tabular font-semibold text-[#F5F5F0]">
                                {formatTime12Hour(booking.timeSlot)}
                              </p>
                              <p className="text-[11px] text-[#A6A298]">
                                {formatHumanDate(booking.date)} · {booking.totalDuration}m
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-medium text-[#F5F5F0]">{booking.customerName}</p>
                              <p className="mt-0.5 text-[11px] text-[#A6A298]">
                                <span className="font-mono-tabular">{booking.bookingId}</span>
                                {booking.customerPhone !== 'Walk-in' && ` · ${booking.customerPhone}`}
                              </p>
                              {serviceNames.length > 0 && (
                                <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-[#6E6A61]">
                                  {serviceNames.join(', ')}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-[#D0CCC2]">
                              {barberName}
                            </td>
                            <td className="font-mono-tabular px-4 py-3.5 whitespace-nowrap text-[#F5F5F0]">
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
                                      className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#89C79B]/40 px-2.5 py-1 text-[11px] font-medium text-[#89C79B] hover:bg-[#89C79B]/10"
                                    >
                                      <Check className="h-3 w-3" aria-hidden="true" />
                                      Mark Completed
                                    </button>
                                    <a
                                      href={whatsappUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`WhatsApp ${booking.customerName}`}
                                      className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#C9A24B]/40 px-2.5 py-1 text-[11px] font-medium text-[#C9A24B] hover:bg-[#C9A24B]/10"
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
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#E06C65]/40 px-2.5 py-1 text-[11px] font-medium text-[#E06C65] hover:bg-[#E06C65]/10"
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
              <div className="rounded-xl border border-[#F5F5F0]/10 bg-[#141414] p-6 lg:col-span-5">
                <h1 className="font-display text-2xl font-semibold text-[#F5F5F0]">
                  Walk-in / Slot Blocker
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A6A298]">
                  Lock out a single time window or an entire day so online customers cannot book
                  unavailable chairs.
                </p>

                <form onSubmit={handleBlockSubmit} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="adm-block-barber" className="block text-xs text-[#D0CCC2]">
                      Barber
                    </label>
                    <select
                      id="adm-block-barber"
                      value={blockBarberId}
                      onChange={(e) => setBlockBarberId(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
                    >
                      {BARBERS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} — {b.role}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="adm-block-date" className="block text-xs text-[#D0CCC2]">
                      Date
                    </label>
                    <input
                      id="adm-block-date"
                      type="date"
                      value={blockDate}
                      onChange={(e) => setBlockDate(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
                    />
                  </div>

                  <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md border border-[#F5F5F0]/10 bg-[#0D0D0D] px-3.5 py-2 text-xs text-[#F5F5F0]">
                    <input
                      type="checkbox"
                      checked={blockWholeDay}
                      onChange={(e) => setBlockWholeDay(e.target.checked)}
                      className="h-4 w-4 accent-[#C9A24B]"
                    />
                    <span>Block Entire Day (11:00 AM – 11:00 PM)</span>
                  </label>

                  {!blockWholeDay && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="adm-block-time" className="block text-xs text-[#D0CCC2]">
                          Start Time
                        </label>
                        <select
                          id="adm-block-time"
                          value={blockTime}
                          onChange={(e) => setBlockTime(e.target.value)}
                          className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
                        >
                          {timeSlots.map((slot) => (
                            <option key={slot} value={slot}>
                              {formatTime12Hour(slot)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="adm-block-duration" className="block text-xs text-[#D0CCC2]">
                          Duration
                        </label>
                        <select
                          id="adm-block-duration"
                          value={blockDuration}
                          onChange={(e) => setBlockDuration(Number(e.target.value))}
                          className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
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
                    <label htmlFor="adm-block-reason" className="block text-xs text-[#D0CCC2]">
                      Note / Reason (optional)
                    </label>
                    <input
                      id="adm-block-reason"
                      type="text"
                      placeholder="e.g., Walk-in fade or barber on break"
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] placeholder-[#6E6A61] focus:border-[#C9A24B] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex min-h-[46px] w-full items-center justify-center rounded-md bg-[#C9A24B] px-4 py-2.5 text-xs font-semibold text-[#0D0D0D] transition-colors hover:bg-[#D8B563]"
                  >
                    {blockWholeDay ? 'Block Entire Day' : 'Block Time Slot'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7">
                <h2 className="font-display text-xl font-semibold text-[#F5F5F0]">
                  Active Blocked Slots ({activeBlocks.length})
                </h2>
                <div className="mt-4 space-y-3">
                  {activeBlocks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#F5F5F0]/12 bg-[#141414] px-6 py-12 text-center text-xs text-[#A6A298]">
                      No slots are currently blocked. Use the form on the left to hold walk-in
                      chairs.
                    </div>
                  ) : (
                    activeBlocks.map((b) => (
                      <div
                        key={b.bookingId}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#F5F5F0]/10 bg-[#141414] px-5 py-4"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#F5F5F0]">{b.customerName}</p>
                          <p className="mt-1 text-xs text-[#A6A298]">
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
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E06C65]/40 px-3.5 py-1.5 text-xs font-medium text-[#E06C65] hover:bg-[#E06C65]/10"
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

          {activeTab === 'gallery' && (
            <GalleryManagerPanel items={galleryItems} onNotify={onNotify} />
          )}

          {activeTab === 'settings' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Shop Closed / Booking Availability Toggle */}
                <div className="rounded-xl border border-[#F5F5F0]/10 bg-[#141414] p-6">
                  <div className="flex items-center gap-2 text-[#C9A24B]">
                    <Power className="h-4 w-4" aria-hidden="true" />
                    <h2 className="font-display text-xl font-semibold text-[#F5F5F0]">
                      Booking Availability
                    </h2>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A6A298]">
                    Toggle &ldquo;Holiday / Shop Closed&rdquo; mode to temporarily pause online
                    customer bookings across the entire site.
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-[#F5F5F0]/8 bg-[#0D0D0D] p-4">
                    <div>
                      <p className="text-sm font-medium text-[#F5F5F0]">
                        {salonSettings.isShopClosed
                          ? 'Holiday / Shop Closed'
                          : 'Accepting Online Bookings'}
                      </p>
                      <p className="text-[11px] text-[#A6A298]">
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
                          ? 'bg-[#E06C65] text-[#0D0D0D]'
                          : 'bg-[#C9A24B] text-[#0D0D0D] hover:bg-[#D8B563]'
                      }`}
                    >
                      {salonSettings.isShopClosed ? 'Reopen Shop' : 'Pause Bookings'}
                    </button>
                  </div>

                  <div className="mt-4">
                    <label htmlFor="closed-msg" className="block text-xs text-[#D0CCC2]">
                      Closed-Day Notice Message
                    </label>
                    <textarea
                      id="closed-msg"
                      rows={2}
                      value={closedMsgDraft}
                      onChange={(e) => setClosedMsgDraft(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveClosedMessage}
                      className="mt-2 min-h-[38px] rounded-md border border-[#F5F5F0]/15 px-3.5 py-1.5 text-xs text-[#D0CCC2] hover:border-[#C9A24B] hover:text-[#C9A24B]"
                    >
                      Save Notice
                    </button>
                  </div>
                </div>

                {/* Change PIN */}
                <div className="rounded-xl border border-[#F5F5F0]/10 bg-[#141414] p-6">
                  <div className="flex items-center gap-2 text-[#C9A24B]">
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    <h2 className="font-display text-xl font-semibold text-[#F5F5F0]">
                      Change Admin PIN
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[#A6A298]">
                    Update your private 4-digit access PIN stored securely on this device.
                  </p>

                  <form onSubmit={handleChangePin} className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="pin-current" className="block text-xs text-[#D0CCC2]">
                        Current PIN
                      </label>
                      <input
                        id="pin-current"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={currentPin}
                        onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                        className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-sm tracking-[0.3em] text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="pin-new" className="block text-xs text-[#D0CCC2]">
                          New 4-Digit PIN
                        </label>
                        <input
                          id="pin-new"
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={newPin}
                          onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                          className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-sm tracking-[0.3em] text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="pin-confirm" className="block text-xs text-[#D0CCC2]">
                          Confirm PIN
                        </label>
                        <input
                          id="pin-confirm"
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={confirmPin}
                          onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                          className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-sm tracking-[0.3em] text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
                        />
                      </div>
                    </div>

                    {pinChangeMsg && (
                      <p
                        role="alert"
                        className={`text-xs font-medium ${
                          pinChangeMsg.type === 'success' ? 'text-[#89C79B]' : 'text-[#E06C65]'
                        }`}
                      >
                        {pinChangeMsg.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="min-h-[44px] rounded-md bg-[#C9A24B] px-5 py-2.5 text-xs font-semibold text-[#0D0D0D] hover:bg-[#D8B563]"
                    >
                      Save New PIN
                    </button>
                  </form>
                </div>
              </div>

              {/* Automated WhatsApp 1-Hour Reminders Panel */}
              <RemindersPanel bookings={bookings} onNotify={onNotify} />

              {/* Reset Demo Data */}
              <div className="rounded-xl border border-[#F5F5F0]/10 bg-[#141414] p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-[#C9A24B]">
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <h2 className="font-display text-xl font-semibold text-[#F5F5F0]">
                        Reset Demo Data
                      </h2>
                    </div>
                    <p className="mt-1 text-xs text-[#A6A298]">
                      Clear all stored bookings and reopen every time slot across the salon.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(true)}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-md border border-[#E06C65]/40 bg-[#0D0D0D] px-5 py-2.5 text-xs font-medium text-[#E06C65] transition-colors hover:bg-[#E06C65]/10"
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
          <div className="w-full max-w-md rounded-xl border border-[#F5F5F0]/15 bg-[#161616] p-6 shadow-2xl">
            <h2 id="reset-modal-title" className="font-display text-xl font-semibold text-[#F5F5F0]">
              Reset all bookings?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#A6A298]">
              This will permanently clear all appointments and blocked slots stored in this
              browser so every chair returns to open status. This cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="min-h-[42px] rounded-md border border-[#F5F5F0]/15 px-4 py-2 text-xs font-medium text-[#D0CCC2] hover:text-[#F5F5F0]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetConfirm}
                className="min-h-[42px] rounded-md bg-[#E06C65] px-4 py-2 text-xs font-semibold text-[#0D0D0D] hover:opacity-90"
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
