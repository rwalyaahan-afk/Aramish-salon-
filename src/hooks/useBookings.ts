import { useSyncExternalStore } from 'react';
import { bookingRepository } from '../store/bookingStore';
import type { BookingRecord } from '../types/booking';

export function useBookings(): BookingRecord[] {
  return useSyncExternalStore(
    bookingRepository.subscribe,
    bookingRepository.getAll,
    bookingRepository.getAll
  );
}
