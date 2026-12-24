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
      className="relative bg-[#0B0B0D] pb-28 pt-14 sm:pb-24 sm:pt-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {salonSettings.isShopClosed && (
          <div
            role="status"
            className="mb-10 rounded-xl border border-[#D97706]/40 bg-[#1F160A] px-6 py-5"
          >
            <p className="text-xs font-medium tracking-[0.14em] text-[#D97706]">
              Salon Notice · Bookings Paused
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#F4F4F6]">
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
                  <p className="text-xs font-medium tracking-[0.16em] text-[#D97706]">
                    Step 01
                  </p>
                  <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#F4F4F6] sm:text-3xl">
                    Select Services
                  </h2>
                </div>
                <p className="text-xs text-[#A1A1AA]">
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
                      className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-md border px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] ${
                        active
                          ? 'border-[#D97706] bg-[#D97706] text-[#0B0B0D]'
                          : 'border-[#F4F4F6]/10 bg-[#141417] text-[#A1A1AA] hover:border-[#F4F4F6]/25 hover:text-[#F4F4F6]'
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
                      className={`group flex min-h-[118px] w-full flex-col justify-between rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] ${
                        isSelected
                          ? 'border-[#D97706] bg-[#1F160A]'
                          : 'border-[#F4F4F6]/8 bg-[#141417] hover:border-[#D97706]/45'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] text-[#A1A1AA]">
                            {service.category} · <span className="tabular-nums">{service.duration} min</span>
                          </p>
                          <h3 className="mt-1 text-sm font-semibold leading-snug text-[#F4F4F6]">
                            {service.name}
                          </h3>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? 'border-[#D97706] bg-[#D97706] text-[#0B0B0D]'
                              : 'border-[#F4F4F6]/20 bg-transparent text-transparent group-hover:border-[#D97706]/60'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </span>
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-3">
                        <p className="line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">
                          {service.description}
                        </p>
                        <span className="font-mono-tabular shrink-0 text-sm font-semibold text-[#D97706]">
                          {formatPKR(service.price)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Choose Barber */}
            <div id="step-barber" className="scroll-mt-20 border-t border-[#F4F4F6]/8 pt-12">
              <p className="text-xs font-medium tracking-[0.16em] text-[#D97706]">
                Step 02
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#F4F4F6] sm:text-3xl">
                Choose Master Barber
              </h2>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Any Available Barber Option */}
                <button
                  type="button"
                  aria-pressed={selectedBarberId === ANY_BARBER_ID}
                  onClick={() => setSelectedBarberId(ANY_BARBER_ID)}
                  className={`flex min-h-[104px] items-start gap-4 rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] ${
                    selectedBarberId === ANY_BARBER_ID
                      ? 'border-[#D97706] bg-[#1F160A]'
                      : 'border-[#F4F4F6]/8 bg-[#141417] hover:border-[#D97706]/45'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${
                      selectedBarberId === ANY_BARBER_ID
                        ? 'border-[#D97706] bg-[#D97706] text-[#0B0B0D]'
                        : 'border-[#D97706]/40 bg-[#0B0B0D] text-[#D97706]'
                    }`}
                  >
                    <UserCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#F4F4F6]">
                        Any Available Barber
                      </h3>
                      {selectedBarberId === ANY_BARBER_ID && (
                        <Check className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA]">
                      Fastest chair assignment
                    </p>
                    <p className="mt-2 text-xs text-[#A1A1AA]">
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
                      className={`flex min-h-[104px] items-start gap-4 rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] ${
                        isSelected
                          ? 'border-[#D97706] bg-[#1F160A]'
                          : 'border-[#F4F4F6]/8 bg-[#141417] hover:border-[#D97706]/45'
                      }`}
                    >
                      <div
                        className={`font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tracking-wider ${
                          isSelected
                            ? 'border-[#D97706] bg-[#D97706] text-[#0B0B0D]'
                            : 'border-[#D97706]/35 bg-[#0B0B0D] text-[#D97706]'
                        }`}
                      >
                        {barber.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#F4F4F6]">{barber.name}</h3>
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-[#D97706]">
                            <Star className="h-3 w-3 fill-[#D97706]" aria-hidden="true" />
                            {barber.rating.toFixed(1)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#A1A1AA]">
                          {barber.role} · {barber.experience}
                        </p>
                        <p className="mt-2 text-xs text-[#D4D4D8]">
                          {barber.specialties.join(' · ')}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Pick Date & Time Slot */}
            <div id="step-schedule" className="scroll-mt-20 border-t border-[#F4F4F6]/8 pt-12">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium tracking-[0.16em] text-[#D97706]">
                    Step 03
                  </p>
                  <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#F4F4F6] sm:text-3xl">
                    Pick Date &amp; Time Slot
                  </h2>
                </div>
                <p className="text-xs text-[#A1A1AA] tabular-nums">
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
                      className={`flex min-h-[72px] min-w-[64px] shrink-0 flex-col items-center justify-center rounded-lg border px-2 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] ${
                        isActive
                          ? 'border-[#D97706] bg-[#D97706] text-[#0B0B0D]'
                          : 'border-[#F4F4F6]/10 bg-[#141417] text-[#F4F4F6] hover:border-[#D97706]/50'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-medium ${
                          isActive ? 'text-[#0B0B0D]/80' : 'text-[#A1A1AA]'
                        }`}
                      >
                        {day.isToday ? 'Today' : day.dayShort}
                      </span>
                      <span className="mt-0.5 text-lg font-semibold leading-none tabular-nums">
                        {day.dayNum}
                      </span>
                      <span
                        className={`mt-1 text-[10px] ${
                          isActive ? 'text-[#0B0B0D]/75' : 'text-[#A1A1AA]'
                        }`}
                      >
                        {day.monthShort}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A1A1AA]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#D97706] bg-[#D97706]" />
                  Selected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#F4F4F6]/25 bg-[#141417]" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#F4F4F6]/10 bg-[#111114]" />
                  Booked / Blocked
                </span>
                <span className="text-[#A1A1AA]/70">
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
                        className="flex min-h-[54px] cursor-not-allowed flex-col items-center justify-center rounded-md border border-[#F4F4F6]/6 bg-[#111114] px-2 py-2 text-center"
                      >
                        <span
                          className={`text-xs font-medium tabular-nums ${
                            isBookedOrBlocked
                              ? 'text-[#71717A] line-through'
                              : 'text-[#52525B]'
                          }`}
                        >
                          {slot.label}
                        </span>
                        {slot.conflictLabel && (
                          <span className="mt-0.5 text-[9px] font-semibold tracking-[0.08em] text-[#A17272]">
                            {slot.conflictLabel}
                          </span>
                        )}
                        {slot.state === 'past' && (
                          <span className="mt-0.5 text-[9px] tracking-[0.06em] text-[#52525B]">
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
                      className={`flex min-h-[54px] flex-col items-center justify-center rounded-md border px-2 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] ${
                        isSelected
                          ? 'border-[#D97706] bg-[#D97706] font-semibold text-[#0B0B0D]'
                          : 'border-[#F4F4F6]/14 bg-[#141417] text-[#F4F4F6] hover:border-[#D97706]'
                      }`}
                    >
                      <span className="text-xs font-medium tabular-nums">{slot.label}</span>
                      {selectedBarberId === ANY_BARBER_ID && (
                        <span
                          className={`mt-0.5 text-[9px] ${
                            isSelected ? 'text-[#0B0B0D]/75' : 'text-[#A1A1AA]'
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
            <div id="step-details" className="scroll-mt-20 border-t border-[#F4F4F6]/8 pt-12">
              <p className="text-xs font-medium tracking-[0.16em] text-[#D97706]">
                Step 04
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#F4F4F6] sm:text-3xl">
                Guest Details &amp; Confirm
              </h2>

              <form onSubmit={handleConfirm} className="mt-6 space-y-5" noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="guest-name"
                      className="block text-xs font-medium text-[#D4D4D8]"
                    >
                      Full Name <span className="text-[#D97706]">*</span>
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
                      className="mt-2 min-h-[48px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#141417] px-4 py-3 text-sm text-[#F4F4F6] placeholder-[#71717A] transition-colors focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="guest-phone"
                      className="block text-xs font-medium text-[#D4D4D8]"
                    >
                      WhatsApp Phone Number <span className="text-[#D97706]">*</span>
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
                      className="font-mono-tabular mt-2 min-h-[48px] w-full rounded-md border border-[#F4F4F6]/15 bg-[#141417] px-4 py-3 text-sm text-[#F4F4F6] placeholder-[#71717A] transition-colors focus:border-[#D97706] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="guest-notes"
                    className="block text-xs font-medium text-[#D4D4D8]"
                  >
                    Styling Notes <span className="text-[#A1A1AA]">(optional)</span>
                  </label>
                  <textarea
                    id="guest-notes"
                    name="notes"
                    rows={3}
                    placeholder="e.g., mid drop fade, keep length on top, sensitive skin"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-2 w-full rounded-md border border-[#F4F4F6]/15 bg-[#141417] px-4 py-3 text-sm text-[#F4F4F6] placeholder-[#71717A] transition-colors focus:border-[#D97706] focus:outline-none"
                  />
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-md border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-xs font-medium text-[#FCA5A5]"
                  >
                    {formError}
                  </p>
                )}

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                    Pay at salon after service. Cancel anytime in My Bookings.
                  </p>
                  <button
                    type="submit"
                    disabled={salonSettings.isShopClosed}
                    className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-md bg-[#D97706] px-7 py-3 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] disabled:cursor-not-allowed disabled:opacity-40"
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
            <div className="sticky top-24 rounded-xl border border-[#F4F4F6]/10 bg-[#141417] p-6">
              <p className="text-xs font-medium tracking-[0.14em] text-[#D97706]">
                Appointment Summary
              </p>

              <div className="mt-5 space-y-3 border-b border-[#F4F4F6]/8 pb-5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A1A1AA]">Barber</span>
                  <span className="font-medium text-[#F4F4F6]">{selectedBarberLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#A1A1AA]">
                    <CalendarDays className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                    Date
                  </span>
                  <span className="font-medium text-[#F4F4F6]">
                    {formatHumanDate(selectedDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#A1A1AA]">
                    <Clock className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                    Time
                  </span>
                  <span className="font-mono-tabular font-medium text-[#F4F4F6]">
                    {selectedTimeSlot ? formatTime12Hour(selectedTimeSlot) : 'Not selected'}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-xs text-[#A1A1AA]">
                  Services ({selectedServices.length})
                </p>
                {selectedServices.length === 0 ? (
                  <p className="mt-2 text-xs text-[#71717A]">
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
                          <p className="truncate font-medium text-[#F4F4F6]">{svc.name}</p>
                          <p className="text-[#A1A1AA]">{svc.duration} min</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleService(svc.id)}
                          aria-label={`Remove ${svc.name}`}
                          className="font-mono-tabular shrink-0 text-[#D97706] transition-colors hover:text-[#EF4444]"
                        >
                          {formatPKR(svc.price)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-6 border-t border-[#F4F4F6]/10 pt-5">
                <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span>Estimated Duration</span>
                  <span className="font-mono-tabular text-[#F4F4F6]">{totalDuration} min</span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-sm font-medium text-[#F4F4F6]">Total</span>
                  <span className="font-mono-tabular text-2xl font-semibold text-[#D97706]">
                    {formatPKR(totalPrice)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={stickyCta.action}
                className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#D97706] px-5 py-3 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B]"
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
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#D97706]/30 bg-[#111114]/95 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
            <div className="min-w-0">
              <p className="font-mono-tabular truncate text-base font-semibold text-[#D97706]">
                {formatPKR(totalPrice)}
              </p>
              <p className="truncate text-[11px] text-[#A1A1AA] tabular-nums">
                {selectedServiceIds.length} service{selectedServiceIds.length === 1 ? '' : 's'} ·{' '}
                {totalDuration} min
                {selectedTimeSlot ? ` · ${formatTime12Hour(selectedTimeSlot)}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={stickyCta.action}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#D97706] px-5 py-2 text-xs font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B]"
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
