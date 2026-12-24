import type { GalleryItem } from '../types/booking';

const GALLERY_STORAGE_KEY = 'fadetheblade_salon_gallery_v1';

function readGallery(): GalleryItem[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(GALLERY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGallery(items: GalleryItem[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

let cache: GalleryItem[] = readGallery();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === GALLERY_STORAGE_KEY) {
      cache = readGallery();
      notify();
    }
  });
}

export interface AddGalleryItemInput {
  title: string;
  category: string;
  stylist: string;
  durationLabel: string;
  imageUrl: string;
  caption: string;
  serviceId: string;
}

export const galleryStore = {
  getAll: (): GalleryItem[] => cache,
  add: (input: AddGalleryItemInput): { ok: boolean; item?: GalleryItem; error?: string } => {
    const title = input.title.trim();
    const imageUrl = input.imageUrl.trim();
    if (title.length < 2) {
      return { ok: false, error: 'Please enter a style title.' };
    }
    if (!imageUrl) {
      return { ok: false, error: 'Please upload a photo or provide an image URL.' };
    }

    const item: GalleryItem = {
      id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      category: input.category.trim() || 'Signature Cut',
      stylist: input.stylist.trim() || 'Fade The Blade Team',
      durationLabel: input.durationLabel.trim() || '45 min',
      imageUrl,
      caption: input.caption.trim() || 'Crafted at Fade The Blade — Men’s Salon, Block 8 Clifton.',
      serviceId: input.serviceId || 'svc-skin-fade',
    };

    const next = [item, ...cache];
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(next));
      }
      cache = next;
      notify();
      return { ok: true, item };
    } catch {
      return {
        ok: false,
        error: 'Image is too large for browser storage. Try a smaller photo or an image URL.',
      };
    }
  },
  remove: (id: string) => {
    cache = cache.filter((item) => item.id !== id);
    writeGallery(cache);
    notify();
  },
  clearAll: () => {
    cache = [];
    writeGallery(cache);
    notify();
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
