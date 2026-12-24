export type ServiceCategory =
  | 'Haircuts'
  | 'Beard & Grooming'
  | 'Packages'
  | 'Facials & Skin';

export type BookingStatus = 'Confirmed' | 'Completed' | 'Cancelled' | 'Blocked';

export interface ServiceItem {
  id: string;
  name: string;
  category: ServiceCategory;
  price: number; // PKR
  duration: number; // minutes
  description: string;
}

export interface Barber {
  id: string;
  name: string;
  role: string;
  initials: string;
  specialties: string[];
  rating: number;
  experience: string;
}

export interface BookingRecord {
  bookingId: string; // e.g., "FTB-1042"
  customerName: string;
  customerPhone: string;
  barberId: string; // specific barber id (never "any" after persistence)
  serviceIds: string[];
  totalPrice: number;
  totalDuration: number; // minutes
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:MM (24-hour), e.g. "14:00"
  status: BookingStatus;
  notes?: string;
  createdAt: string; // ISO string
}

export interface ReviewRecord {
  reviewId: string; // e.g., "REV-1001"
  bookingId: string; // linked strictly to a Completed booking (e.g., "FTB-1001")
  customerName: string; // full name visible in admin moderation
  displayName: string; // masked public name (e.g., "Ali R.")
  barberId: string;
  serviceName: string;
  rating: number; // 1..5
  comment: string;
  date: string; // YYYY-MM-DD (visit date)
  hidden: boolean;
  createdAt: string; // ISO string
}

export type SlotAvailabilityState = 'available' | 'booked' | 'blocked' | 'past' | 'closing';

export interface TimeSlotOption {
  timeSlot: string; // "11:00" .. "22:30"
  label: string; // "11:00 AM"
  state: SlotAvailabilityState;
  availableBarberIds: string[];
  conflictLabel?: string;
}

export interface DateStripItem {
  date: string; // YYYY-MM-DD
  dayShort: string; // "Thu"
  dayNum: string; // "24"
  monthShort: string; // "Dec"
  isToday: boolean;
}

export interface CreateBookingInput {
  customerName: string;
  customerPhone: string;
  requestedBarberId: string; // barber.id or "any"
  serviceIds: string[];
  date: string;
  timeSlot: string;
  notes?: string;
}

export interface BlockSlotInput {
  barberId: string;
  date: string;
  timeSlot: string;
  duration: number;
  reason?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  stylist: string;
  durationLabel: string;
  imageUrl: string;
  caption: string;
  serviceId: string;
}

export interface BookingRepository {
  getAll(): BookingRecord[];
  saveAll(bookings: BookingRecord[]): void;
  subscribe(listener: () => void): () => void;
}
