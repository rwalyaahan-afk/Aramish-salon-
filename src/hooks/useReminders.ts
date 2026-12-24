import { useEffect, useState } from 'react';
import { reminderStore } from '../store/reminderStore';
import type { ReminderLogEntry } from '../utils/reminderLogic';

export function useReminderState(): {
  logs: ReminderLogEntry[];
  autoEnabled: boolean;
} {
  const [state, setState] = useState(() => ({
    logs: reminderStore.getLogs(),
    autoEnabled: reminderStore.isAutoEnabled(),
  }));

  useEffect(() => {
    return reminderStore.subscribe(() => {
      setState({
        logs: reminderStore.getLogs(),
        autoEnabled: reminderStore.isAutoEnabled(),
      });
    });
  }, []);

  return state;
}
