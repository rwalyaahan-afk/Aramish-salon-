import { useSyncExternalStore } from 'react';
import { galleryStore } from '../store/galleryStore';
import type { GalleryItem } from '../types/booking';

export function useGallery(): GalleryItem[] {
  return useSyncExternalStore(
    galleryStore.subscribe,
    galleryStore.getAll,
    galleryStore.getAll
  );
}
