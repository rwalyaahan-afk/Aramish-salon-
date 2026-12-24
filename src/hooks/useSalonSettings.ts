import { useSyncExternalStore } from 'react';
import { type SalonSettings, salonSettingsStore } from '../store/settingsStore';

export function useSalonSettings(): SalonSettings {
  return useSyncExternalStore(
    salonSettingsStore.subscribe,
    salonSettingsStore.get,
    salonSettingsStore.get
  );
}
