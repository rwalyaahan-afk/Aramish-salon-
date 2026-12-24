import { useMemo, useState } from 'react';
import { BellRing, Clock, FastForward, MessageCircle, Trash2 } from 'lucide-react';
import { useReminderState } from '../../hooks/useReminders';
import { reminderStore } from '../../store/reminderStore';
import type { BookingRecord } from '../../types/booking';
import { formatHumanDate, formatTime12Hour } from '../../utils/bookingLogic';
import {
  buildReminderQueue,
  createReminderLogEntry,
  formatCountdownLabel,
} from '../../utils/reminderLogic';

interface RemindersPanelProps {
  bookings: BookingRecord[];
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function RemindersPanel({ bookings, onNotify }: RemindersPanelProps) {
  const { logs, autoEnabled } = useReminderState();
  const [simulatedNowMs, setSimulatedNowMs] = useState<number | null>(null);
  const [selectedPreviewId, setSelectedPreviewId] = useState<string | null>(null);

  const effectiveNowMs = simulatedNowMs ?? Date.now();

  const queue = useMemo(
    () => buildReminderQueue(bookings, logs, effectiveNowMs),
    [bookings, logs, effectiveNowMs]
  );

  const nextUnsent = useMemo(
    () => queue.find((item) => item.state === 'Scheduled' || item.state === 'Due Now'),
    [queue]
  );

  const handleToggleAuto = () => {
    const next = !autoEnabled;
    reminderStore.setAutoEnabled(next);
    onNotify(
      'info',
      next
        ? 'Automated 1-hour WhatsApp reminder engine enabled.'
        : 'Automated reminder engine paused.'
    );
  };

  const handleSimulateOneHourBefore = (targetBookingId?: string) => {
    const target = targetBookingId
      ? queue.find((q) => q.booking.bookingId === targetBookingId)
      : nextUnsent;

    if (!target) {
      onNotify('info', 'No upcoming confirmed bookings remain in the reminder queue.');
      return;
    }

    // Move simulation clock to 55 minutes before the selected booking
    const simClock = target.appointmentTimestamp - 55 * 60_000;
    setSimulatedNowMs(simClock);

    // Recompute due reminders at simulated time and dispatch them automatically
    const simulatedQueue = buildReminderQueue(bookings, logs, simClock);
    const dueItems = simulatedQueue.filter((item) => item.state === 'Due Now');

    if (dueItems.length > 0) {
      const entries = dueItems.map((item) => createReminderLogEntry(item, 'simulated', simClock));
      reminderStore.appendLogs(entries);
      setSelectedPreviewId(dueItems[0].booking.bookingId);
      onNotify(
        'success',
        `Simulated 1h trigger: queued ${entries.length} WhatsApp reminder${entries.length === 1 ? '' : 's'} (${entries.map((e) => e.bookingId).join(', ')}).`
      );
    } else {
      onNotify('info', `Reminder for ${target.booking.bookingId} was already dispatched.`);
    }
  };

  const handleManualSend = (bookingId: string) => {
    const item = queue.find((q) => q.booking.bookingId === bookingId);
    if (!item) return;
    if (!item.log) {
      reminderStore.appendLogs([createReminderLogEntry(item, 'manual', Date.now())]);
    }
    setSelectedPreviewId(bookingId);
    onNotify('success', `WhatsApp reminder logged for ${item.booking.customerName} (${bookingId}).`);
  };

  const activePreviewLog = useMemo(() => {
    if (!selectedPreviewId) return logs[0] ?? null;
    return logs.find((l) => l.bookingId === selectedPreviewId) ?? logs[0] ?? null;
  }, [logs, selectedPreviewId]);

  const sentCount = logs.length;
  const dueCount = queue.filter((q) => q.state === 'Due Now').length;
  const scheduledCount = queue.filter((q) => q.state === 'Scheduled').length;

  return (
    <div className="space-y-8">
      {/* Engine controls */}
      <div className="rounded-xl border border-[#F4F4F6]/10 bg-[#141417] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#D97706]">
              <BellRing className="h-4 w-4" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[#F4F4F6]">
                Automated 1-Hour WhatsApp Reminders
              </h2>
            </div>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#A1A1AA]">
              Monitors confirmed appointments and automatically triggers a pre-filled WhatsApp
              reminder 60 minutes prior to chair time. Use the simulator below to test triggering
              immediately.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:flex-nowrap">
            <button
              type="button"
              role="switch"
              aria-checked={autoEnabled}
              onClick={handleToggleAuto}
              className={`inline-flex min-h-[42px] shrink-0 whitespace-nowrap items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
                autoEnabled
                  ? 'border-[#D97706] bg-[#D97706]/15 text-[#D97706]'
                  : 'border-[#F4F4F6]/15 bg-[#0B0B0D] text-[#A1A1AA]'
              }`}
            >
              <span>{autoEnabled ? 'Auto-Engine: Active' : 'Auto-Engine: Paused'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSimulateOneHourBefore()}
              className="inline-flex min-h-[42px] shrink-0 whitespace-nowrap items-center gap-2 rounded-md bg-[#D97706] px-4 py-2 text-xs font-semibold text-[#0B0B0D] transition-colors hover:bg-[#F59E0B]"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              Simulate 1h Before
            </button>

            {simulatedNowMs && (
              <button
                type="button"
                onClick={() => setSimulatedNowMs(null)}
                className="min-h-[42px] shrink-0 whitespace-nowrap rounded-md border border-[#F4F4F6]/15 px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#F4F4F6]"
              >
                Reset Clock
              </button>
            )}
          </div>
        </div>

        {/* Status mini-strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#F4F4F6]/8 pt-5 sm:grid-cols-4">
          <div>
            <p className="text-[11px] text-[#A1A1AA]">Clock Mode</p>
            <p className="mt-0.5 text-xs font-medium text-[#F4F4F6]">
              {simulatedNowMs
                ? `Simulated · ${new Date(simulatedNowMs).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : 'Live Local Time'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#A1A1AA]">Scheduled</p>
            <p className="font-mono-tabular mt-0.5 text-sm font-semibold text-[#F4F4F6]">
              {scheduledCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#A1A1AA]">Due Now (&le; 60m)</p>
            <p className="font-mono-tabular mt-0.5 text-sm font-semibold text-[#D97706]">
              {dueCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#A1A1AA]">Dispatched Logs</p>
            <p className="font-mono-tabular mt-0.5 text-sm font-semibold text-[#4ADE80]">
              {sentCount}
            </p>
          </div>
        </div>
      </div>

      {/* Queue + Message preview split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="font-display text-lg font-semibold text-[#F4F4F6]">
            Upcoming Reminder Queue
          </h3>

          <div className="mt-3 overflow-x-auto rounded-lg border border-[#F4F4F6]/8 bg-[#141417]">
            {queue.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-[#A1A1AA]">
                No confirmed appointments in the queue right now.
              </div>
            ) : (
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-[#F4F4F6]/8 bg-[#111114] text-[#A1A1AA]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Appointment</th>
                    <th className="px-4 py-3 font-medium">Guest</th>
                    <th className="px-4 py-3 font-medium">Trigger</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F4F6]/6">
                  {queue.map((item) => {
                    const stateColor =
                      item.state === 'Sent'
                        ? 'text-[#4ADE80]'
                        : item.state === 'Due Now'
                          ? 'text-[#D97706]'
                          : item.state === 'Missed'
                            ? 'text-[#EF4444]'
                            : 'text-[#A1A1AA]';

                    return (
                      <tr key={item.booking.bookingId} className="align-middle">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="font-mono-tabular font-semibold text-[#F4F4F6]">
                            {formatTime12Hour(item.booking.timeSlot)}
                          </p>
                          <p className="text-[11px] text-[#A1A1AA]">
                            {formatHumanDate(item.booking.date)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="font-medium text-[#F4F4F6]">
                            {item.booking.customerName}
                          </p>
                          <p className="text-[11px] text-[#A1A1AA]">
                            <span className="font-mono-tabular">{item.booking.bookingId}</span> ·{' '}
                            {item.barberName}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className={`font-medium ${stateColor}`}>{item.state}</p>
                          <p className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] tabular-nums">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {formatCountdownLabel(item.minutesUntil)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {item.state === 'Scheduled' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSimulateOneHourBefore(item.booking.bookingId)
                                }
                                className="min-h-[34px] rounded border border-[#D97706]/40 px-2.5 py-1 text-[11px] font-medium text-[#D97706] hover:bg-[#D97706]/10"
                              >
                                Test 1h
                              </button>
                            )}
                            <a
                              href={item.whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => handleManualSend(item.booking.bookingId)}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#F4F4F6]/15 bg-[#0B0B0D] px-2.5 py-1 text-[11px] font-medium text-[#F4F4F6] hover:border-[#D97706] hover:text-[#D97706]"
                            >
                              <MessageCircle className="h-3 w-3" aria-hidden="true" />
                              WhatsApp
                            </a>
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

        {/* Dispatched log & WhatsApp preview */}
        <div className="lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-[#F4F4F6]">
              Dispatched History
            </h3>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  reminderStore.clearLogs();
                  setSelectedPreviewId(null);
                  onNotify('info', 'Cleared simulated reminder dispatch history.');
                }}
                className="inline-flex min-h-[32px] items-center gap-1 text-[11px] text-[#A1A1AA] hover:text-[#EF4444]"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                Clear Log
              </button>
            )}
          </div>

          {activePreviewLog ? (
            <div className="mt-3 rounded-lg border border-[#D97706]/30 bg-[#141417] p-4">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#A1A1AA]">
                <span className="font-medium text-[#D97706]">
                  {activePreviewLog.mode === 'auto'
                    ? 'Auto-Triggered'
                    : activePreviewLog.mode === 'simulated'
                      ? 'Simulated 1h Trigger'
                      : 'Manual Dispatch'}
                </span>
                <span className="font-mono-tabular">
                  {activePreviewLog.bookingId} · {activePreviewLog.customerPhone}
                </span>
              </div>
              <pre className="mt-3 whitespace-pre-wrap rounded-md border border-[#F4F4F6]/8 bg-[#0B0B0D] p-3 font-sans text-xs leading-relaxed text-[#E4E4E7]">
                {activePreviewLog.messagePreview}
              </pre>
              <a
                href={activePreviewLog.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-md border border-[#D97706]/45 bg-[#1F160A] px-3 py-2 text-xs font-medium text-[#D97706] transition-colors hover:bg-[#D97706] hover:text-[#0B0B0D]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Open in WhatsApp
              </a>
            </div>
          ) : (
            <div className="mt-3 rounded-lg border border-dashed border-[#F4F4F6]/12 bg-[#141417] px-5 py-10 text-center text-xs text-[#A1A1AA]">
              No reminders dispatched yet. Click &ldquo;Simulate 1h Before&rdquo; above to
              preview the automated WhatsApp trigger.
            </div>
          )}

          {logs.length > 0 && (
            <ul className="mt-3 space-y-2">
              {logs.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedPreviewId(entry.bookingId)}
                    className={`flex w-full items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left text-xs transition-colors ${
                      activePreviewLog?.bookingId === entry.bookingId
                        ? 'border-[#D97706]/50 bg-[#1F160A]'
                        : 'border-[#F4F4F6]/8 bg-[#141417] hover:border-[#F4F4F6]/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#F4F4F6]">
                        {entry.customerName}{' '}
                        <span className="font-mono-tabular text-[#A1A1AA]">
                          ({entry.bookingId})
                        </span>
                      </p>
                      <p className="text-[11px] text-[#A1A1AA]">
                        {entry.barberName} · {formatTime12Hour(entry.appointmentTime)} ·{' '}
                        {entry.mode}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-medium text-[#4ADE80]">Sent</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
