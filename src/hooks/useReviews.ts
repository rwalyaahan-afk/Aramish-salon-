import { useSyncExternalStore } from 'react';
import { reviewStore } from '../store/reviewStore';
import type { ReviewRecord } from '../types/booking';

export function useReviews(): ReviewRecord[] {
  return useSyncExternalStore(
    reviewStore.subscribe,
    reviewStore.getAll,
    reviewStore.getAll
  );
}
