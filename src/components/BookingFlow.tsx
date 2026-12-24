import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  ShieldCheck,
  Star,
  UserCheck,
} from 'lucide-react';
import {
  ANY_BARBER_ID,
  BARBER_MAP,
  BARBERS,
  SERVICE_CATEGORIES,
  SERVICE_MAP,
  SERVICES,
} from '../data/catalog';
import { createBooking } from '../store/bookingStore';
import type { SalonSettings } from '../store/settingsStore';
import type { BookingRecord, ServiceCategory } from '../types/booking';
import {
  calculateServicesTotals,
  computeTimeSlotOptions,
  formatHumanDate,
  formatPKR,
  formatTime12Hour,
  generate14DayStrip,
} from '../utils/bookingLogic';

interface BookingFlowProps {
  bookings: BookingRecord[];
  salonSettings: SalonSettings;
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  onBookingConfirmed: (booking: BookingRecord) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function BookingFlow({
  bookings,
  salonSettings,
  selectedServiceIds,
  onToggleService,
  onBookingConfirmed,
  onNotify,
}: BookingFlowProps) {
  const dateStrip = useMemo(() => generate14DayStrip(), []);

  const [activeCategory, setActiveCategory] = useState<'All' | ServiceCategory>('All');
  const [selectedBarberId, setSelectedBarberId] = useState<string>(BARBERS[0].id);
  const [selectedDate, setSelectedDate] = useState<string>(dateStrip[0].date);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const filteredServices = useMemo(() => {
    if (activeCategory === 'All') return SERVICES;
    return SERVICES.filter((s) => s.category === activeCategory);
  }, [activeCategory]);

  const { totalPrice, totalDuration, services: selectedServices } = useMemo(
    () => calculateServicesTotals(selectedServiceIds, SERVICE_MAP),
    [selectedServiceIds]
  );

  const slotOptions = useMemo(
    () =>
      computeTimeSlotOptions(
        bookings,
        selectedBarberId,
        selectedDate,
        totalDuration || 30,
        new Date()
      ),
    [bookings, selectedBarberId, selectedDate, totalDuration]
  );

  const availableSlotCount = useMemo(
    () => slotOptions.filter((s) => s.state === 'available').length,
    [slotOptions]
  );

  // If the selected slot becomes unavailable (due to duration change or external booking/block), clear it
  useEffect(() => {
    if (!selectedTimeSlot) return;
    const match = slotOptions.find((o) => o.timeSlot === selectedTimeSlot);
    if (!match || match.state !== 'available') {
      setSelectedTimeSlot('');
    }
  }, [slotOptions, selectedTimeSlot]);

  const selectedBarberLabel =
    selectedBarberId === ANY_BARBER_ID
      ? 'Any Available Barber'
      : BARBER_MAP[selectedBarberId]?.name ?? 'Barber';

  const scrollToStep = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleConfirm = (event: FormEvent) => {
    event.preventDefault();
    setFormError('');

    if (salonSettings.isShopClosed) {
      setFormError(salonSettings.closedMessage);
      onNotify('error', 'Online bookings are temporarily paused.');
      return;
    }

    if (selectedServiceIds.length === 0) {
      const msg = 'Select at least one service in Step 1 first.';
      setFormError(msg);
      onNotify('error', msg);
      scrollToStep('services');
      return;
    }

    if (!selectedTimeSlot) {
      const msg = 'Please pick an available time slot in Step 3.';
      setFormError(msg);
      onNotify('error', msg);
      scrollToStep('step-schedule');
      return;
    }

    const result = createBooking({
      customerName,
      customerPhone,
      requestedBarberId: selectedBarberId,
      serviceIds: selectedServiceIds,
      date: selectedDate,
      timeSlot: selectedTimeSlot,
      notes,
    });

    if (!result.ok || !result.data) {
      const err = result.error ?? 'Could not complete your booking.';
      setFormError(err);
      onNotify('error', err);
      return;
    }

    onNotify('success', `Confirmed! Your Booking ID is ${result.data.bookingId}.`);
    setCustomerName('');
    setCustomerPhone('');
    setNotes('');
    setSelectedTimeSlot('');
    onBookingConfirmed(result.data);
  };

  const stickyCta = (() => {
    if (selectedServiceIds.length === 0) {
      return { label: 'Choose Services', action: () => scrollToStep('services') };
    }
    if (!selectedTimeSlot) {
      return { label: 'Pick Time', action: () => scrollToStep('step-schedule') };
    }
    return { label: 'Confirm Details', action: () => scrollToStep('step-details') };
  })();

  return (
    <section
      id="booking"
      className="relative bg-[#0D0D0D] pb-28 pt-14 sm:pb-24 sm:pt-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {salonSettings.isShopClosed && (
          <div
            role="status"
            className="mb-10 rounded-xl border border-[#C9A24B]/40 bg-[#1C1912] px-6 py-5"
          >
            <p className="text-xs font-medium tracking-[0.14em] text-[#C9A24B]">
              Salon Notice · Bookings Paused
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#F5F5F0]">
              {salonSettings.closedMessage}
            </p>
          </div>
        )}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Main 4-Step Flow Column */}
          <div className="space-y-16 lg:col-span-8">
            {/* Step 1: Select Services */}
            <div id="services" className="scroll-mt-20">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium tracking-[0.16em] text-[#C9A24B]">
                    Step 01
                  </p>
                  <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#F5F5F0] sm:text-3xl">
                    Select Services
                  </h2>
                </div>
                <p className="text-xs text-[#A6A298]">
                  Multi-select enabled · {selectedServiceIds.length} chosen
                </p>
              </div>

              {/* Category filter segmented tabs */}
              <div
                role="tablist"
                aria-label="Service categories"
                className="no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto pb-1"
              >
                {SERVICE_CATEGORIES.map((category) => {
                  const active = activeCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveCategory(category)}
                      className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-md border px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] ${
                        active
                          ? 'border-[#C9A24B] bg-[#C9A24B] text-[#0D0D0D]'
                          : 'border-[#F5F5F0]/10 bg-[#161616] text-[#A6A298] hover:border-[#F5F5F0]/25 hover:text-[#F5F5F0]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              {/* Service cards grid */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredServices.map((service) => {
                  const isSelected = selectedServiceIds.includes(service.id);
                  return (
                    <button
                      key={service.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onToggleService(service.id)}
                      className={`group flex min-h-[118px] w-full flex-col justify-between rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] ${
                        isSelected
                          ? 'border-[#C9A24B] bg-[#1C1912]'
                          : 'border-[#F5F5F0]/8 bg-[#161616] hover:border-[#C9A24B]/45'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] text-[#A6A298]">
                            {service.category} · <span className="tabular-nums">{service.duration} min</span>
                          </p>
                          <h3 className="mt-1 text-sm font-semibold leading-snug text-[#F5F5F0]">
                            {service.name}
                          </h3>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? 'border-[#C9A24B] bg-[#C9A24B] text-[#0D0D0D]'
                              : 'border-[#F5F5F0]/20 bg-transparent text-transparent group-hover:border-[#C9A24B]/60'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </span>
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-3">
                        <p className="line-clamp-2 text-xs leading-relaxed text-[#A6A298]">
                          {service.description}
                        </p>
                        <span className="font-mono-tabular shrink-0 text-sm font-semibold text-[#C9A24B]">
                          {formatPKR(service.price)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Choose Barber */}
            <div id="step-barber" className="scroll-mt-20 border-t border-[#F5F5F0]/8 pt-12">
              <p className="text-xs font-medium tracking-[0.16em] text-[#C9A24B]">
                Step 02
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#F5F5F0] sm:text-3xl">
                Choose Master Barber
              </h2>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Any Available Barber Option */}
                <button
                  type="button"
                  aria-pressed={selectedBarberId === ANY_BARBER_ID}
                  onClick={() => setSelectedBarberId(ANY_BARBER_ID)}
                  className={`flex min-h-[104px] items-start gap-4 rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] ${
                    selectedBarberId === ANY_BARBER_ID
                      ? 'border-[#C9A24B] bg-[#1C1912]'
                      : 'border-[#F5F5F0]/8 bg-[#161616] hover:border-[#C9A24B]/45'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${
                      selectedBarberId === ANY_BARBER_ID
                        ? 'border-[#C9A24B] bg-[#C9A24B] text-[#0D0D0D]'
                        : 'border-[#C9A24B]/40 bg-[#0D0D0D] text-[#C9A24B]'
                    }`}
                  >
                    <UserCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#F5F5F0]">
                        Any Available Barber
                      </h3>
                      {selectedBarberId === ANY_BARBER_ID && (
                        <Check className="h-4 w-4 shrink-0 text-[#C9A24B]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#A6A298]">
                      Fastest chair assignment
                    </p>
                    <p className="mt-2 text-xs text-[#A6A298]">
                      Automatically matches your chosen slot with an open specialist
                    </p>
                  </div>
                </button>

                {/* Specific Barbers */}
                {BARBERS.map((barber) => {
                  const isSelected = selectedBarberId === barber.id;
                  return (
                    <button
                      key={barber.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedBarberId(barber.id)}
                      className={`flex min-h-[104px] items-start gap-4 rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] ${
                        isSelected
                          ? 'border-[#C9A24B] bg-[#1C1912]'
                          : 'border-[#F5F5F0]/8 bg-[#161616] hover:border-[#C9A24B]/45'
                      }`}
                    >
                      <div
                        className={`font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tracking-wider ${
                          isSelected
                            ? 'border-[#C9A24B] bg-[#C9A24B] text-[#0D0D0D]'
                            : 'border-[#C9A24B]/35 bg-[#0D0D0D] text-[#C9A24B]'
                        }`}
                      >
                        {barber.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#F5F5F0]">{barber.name}</h3>
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-[#C9A24B]">
                            <Star className="h-3 w-3 fill-[#C9A24B]" aria-hidden="true" />
                            {barber.rating.toFixed(1)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#A6A298]">
                          {barber.role} · {barber.experience}
                        </p>
                        <p className="mt-2 text-xs text-[#D0CCC2]">
                          {barber.specialties.join(' · ')}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Pick Date & Time Slot */}
            <div id="step-schedule" className="scroll-mt-20 border-t border-[#F5F5F0]/8 pt-12">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium tracking-[0.16em] text-[#C9A24B]">
                    Step 03
                  </p>
                  <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#F5F5F0] sm:text-3xl">
                    Pick Date &amp; Time Slot
                  </h2>
                </div>
                <p className="text-xs text-[#A6A298] tabular-nums">
                  {availableSlotCount} open slot{availableSlotCount === 1 ? '' : 's'} for{' '}
                  {selectedBarberLabel}
                </p>
              </div>

              {/* 14-day horizontal date strip */}
              <div
                aria-label="Select date"
                className="no-scrollbar mt-6 flex items-stretch gap-2 overflow-x-auto pb-2"
              >
                {dateStrip.map((day) => {
                  const isActive = day.date === selectedDate;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedDate(day.date)}
                      className={`flex min-h-[72px] min-w-[64px] shrink-0 flex-col items-center justify-center rounded-lg border px-2 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] ${
                        isActive
                          ? 'border-[#C9A24B] bg-[#C9A24B] text-[#0D0D0D]'
                          : 'border-[#F5F5F0]/10 bg-[#161616] text-[#F5F5F0] hover:border-[#C9A24B]/50'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-medium ${
                          isActive ? 'text-[#0D0D0D]/80' : 'text-[#A6A298]'
                        }`}
                      >
                        {day.isToday ? 'Today' : day.dayShort}
                      </span>
                      <span className="mt-0.5 text-lg font-semibold leading-none tabular-nums">
                        {day.dayNum}
                      </span>
                      <span
                        className={`mt-1 text-[10px] ${
                          isActive ? 'text-[#0D0D0D]/75' : 'text-[#A6A298]'
                        }`}
                      >
                        {day.monthShort}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A6A298]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#C9A24B] bg-[#C9A24B]" />
                  Selected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#F5F5F0]/25 bg-[#161616]" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#F5F5F0]/10 bg-[#121212]" />
                  Booked / Blocked
                </span>
                <span className="text-[#A6A298]/70">
                  Duration check: {totalDuration > 0 ? `${totalDuration} min window` : '30 min minimum'}
                </span>
              </div>

              {/* Time slot grid */}
              <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                {slotOptions.map((slot) => {
                  const isSelected = selectedTimeSlot === slot.timeSlot && slot.state === 'available';
                  const isDisabled = slot.state !== 'available';

                  if (isDisabled) {
                    const isBookedOrBlocked = slot.state === 'booked' || slot.state === 'blocked';
                    return (
                      <button
                        key={slot.timeSlot}
                        type="button"
                        disabled
                        aria-label={`${slot.label} unavailable (${slot.conflictLabel ?? slot.state})`}
                        className="flex min-h-[54px] cursor-not-allowed flex-col items-center justify-center rounded-md border border-[#F5F5F0]/6 bg-[#111111] px-2 py-2 text-center"
                      >
                        <span
                          className={`text-xs font-medium tabular-nums ${
                            isBookedOrBlocked
                              ? 'text-[#6E6A61] line-through'
                              : 'text-[#55524B]'
                          }`}
                        >
                          {slot.label}
                        </span>
                        {slot.conflictLabel && (
                          <span className="mt-0.5 text-[9px] font-semibold tracking-[0.08em] text-[#8E6E68]">
                            {slot.conflictLabel}
                          </span>
                        )}
                        {slot.state === 'past' && (
                          <span className="mt-0.5 text-[9px] tracking-[0.06em] text-[#55524B]">
                            PAST
                          </span>
                        )}
                      </button>
                    );
                  }

                  return (
                    <button
                      key={slot.timeSlot}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedTimeSlot(slot.timeSlot)}
                      className={`flex min-h-[54px] flex-col items-center justify-center rounded-md border px-2 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] ${
                        isSelected
                          ? 'border-[#C9A24B] bg-[#C9A24B] font-semibold text-[#0D0D0D]'
                          : 'border-[#F5F5F0]/14 bg-[#161616] text-[#F5F5F0] hover:border-[#C9A24B]'
                      }`}
                    >
                      <span className="text-xs font-medium tabular-nums">{slot.label}</span>
                      {selectedBarberId === ANY_BARBER_ID && (
                        <span
                          className={`mt-0.5 text-[9px] ${
                            isSelected ? 'text-[#0D0D0D]/75' : 'text-[#A6A298]'
                          }`}
                        >
                          {slot.availableBarberIds.length} open
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Customer Details & Confirm */}
            <div id="step-details" className="scroll-mt-20 border-t border-[#F5F5F0]/8 pt-12">
              <p className="text-xs font-medium tracking-[0.16em] text-[#C9A24B]">
                Step 04
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#F5F5F0] sm:text-3xl">
                Guest Details &amp; Confirm
              </h2>

              <form onSubmit={handleConfirm} className="mt-6 space-y-5" noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="guest-name"
                      className="block text-xs font-medium text-[#D0CCC2]"
                    >
                      Full Name <span className="text-[#C9A24B]">*</span>
                    </label>
                    <input
                      id="guest-name"
                      name="customerName"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="e.g., Ali Raza"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-2 min-h-[48px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#161616] px-4 py-3 text-sm text-[#F5F5F0] placeholder-[#6E6A61] transition-colors focus:border-[#C9A24B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="guest-phone"
                      className="block text-xs font-medium text-[#D0CCC2]"
                    >
                      WhatsApp Phone Number <span className="text-[#C9A24B]">*</span>
                    </label>
                    <input
                      id="guest-phone"
                      name="customerPhone"
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="03XX-XXXXXXX"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="font-mono-tabular mt-2 min-h-[48px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#161616] px-4 py-3 text-sm text-[#F5F5F0] placeholder-[#6E6A61] transition-colors focus:border-[#C9A24B] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="guest-notes"
                    className="block text-xs font-medium text-[#D0CCC2]"
                  >
                    Styling Notes <span className="text-[#A6A298]">(optional)</span>
                  </label>
                  <textarea
                    id="guest-notes"
                    name="notes"
                    rows={3}
                    placeholder="e.g., mid drop fade, keep length on top, sensitive skin"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-2 w-full rounded-md border border-[#F5F5F0]/15 bg-[#161616] px-4 py-3 text-sm text-[#F5F5F0] placeholder-[#6E6A61] transition-colors focus:border-[#C9A24B] focus:outline-none"
                  />
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-md border border-[#E06C65]/40 bg-[#E06C65]/10 px-4 py-3 text-xs font-medium text-[#F4B4B0]"
                  >
                    {formError}
                  </p>
                )}

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#A6A298]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#C9A24B]" aria-hidden="true" />
                    Pay at salon after service. Cancel anytime in My Bookings.
                  </p>
                  <button
                    type="submit"
                    disabled={salonSettings.isShopClosed}
                    className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-md bg-[#C9A24B] px-7 py-3 text-sm font-semibold text-[#0D0D0D] transition-colors hover:bg-[#D8B563] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {salonSettings.isShopClosed ? 'Bookings Paused' : 'Confirm Booking'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Desktop Sticky Booking Summary Sidebar */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24 rounded-xl border border-[#F5F5F0]/10 bg-[#161616] p-6">
              <p className="text-xs font-medium tracking-[0.14em] text-[#C9A24B]">
                Appointment Summary
              </p>

              <div className="mt-5 space-y-3 border-b border-[#F5F5F0]/8 pb-5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A6A298]">Barber</span>
                  <span className="font-medium text-[#F5F5F0]">{selectedBarberLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#A6A298]">
                    <CalendarDays className="h-3.5 w-3.5 text-[#C9A24B]" aria-hidden="true" />
                    Date
                  </span>
                  <span className="font-medium text-[#F5F5F0]">
                    {formatHumanDate(selectedDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#A6A298]">
                    <Clock className="h-3.5 w-3.5 text-[#C9A24B]" aria-hidden="true" />
                    Time
                  </span>
                  <span className="font-mono-tabular font-medium text-[#F5F5F0]">
                    {selectedTimeSlot ? formatTime12Hour(selectedTimeSlot) : 'Not selected'}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-xs text-[#A6A298]">
                  Services ({selectedServices.length})
                </p>
                {selectedServices.length === 0 ? (
                  <p className="mt-2 text-xs text-[#6E6A61]">
                    Select one or more services from Step 1 to see your total price and chair
                    duration.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {selectedServices.map((svc) => (
                      <li
                        key={svc.id}
                        className="flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#F5F5F0]">{svc.name}</p>
                          <p className="text-[#A6A298]">{svc.duration} min</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleService(svc.id)}
                          aria-label={`Remove ${svc.name}`}
                          className="font-mono-tabular shrink-0 text-[#C9A24B] transition-colors hover:text-[#E06C65]"
                        >
                          {formatPKR(svc.price)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-6 border-t border-[#F5F5F0]/10 pt-5">
                <div className="flex items-center justify-between text-xs text-[#A6A298]">
                  <span>Estimated Duration</span>
                  <span className="font-mono-tabular text-[#F5F5F0]">{totalDuration} min</span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-sm font-medium text-[#F5F5F0]">Total</span>
                  <span className="font-mono-tabular text-2xl font-semibold text-[#C9A24B]">
                    {formatPKR(totalPrice)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={stickyCta.action}
                className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#C9A24B] px-5 py-3 text-sm font-semibold text-[#0D0D0D] transition-colors hover:bg-[#D8B563]"
              >
                {stickyCta.label}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Sticky Bottom Booking Bar (Mobile & Tablet) — compact 64px height */}
      {selectedServiceIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#C9A24B]/30 bg-[#121212]/95 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
            <div className="min-w-0">
              <p className="font-mono-tabular truncate text-base font-semibold text-[#C9A24B]">
                {formatPKR(totalPrice)}
              </p>
              <p className="truncate text-[11px] text-[#A6A298] tabular-nums">
                {selectedServiceIds.length} service{selectedServiceIds.length === 1 ? '' : 's'} ·{' '}
                {totalDuration} min
                {selectedTimeSlot ? ` · ${formatTime12Hour(selectedTimeSlot)}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={stickyCta.action}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#C9A24B] px-5 py-2 text-xs font-semibold text-[#0D0D0D] transition-colors hover:bg-[#D8B563]"
            >
              {stickyCta.label}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
