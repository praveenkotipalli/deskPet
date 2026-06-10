/**
 * ReminderService - Schedules and triggers periodic reminders.
 * Pet walks to center and shows speech bubble when triggered.
 */
import { Reminder } from '../../utils/types';

export class ReminderService {
  private reminders: Reminder[] = [];
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private listeners: Array<(reminder: Reminder) => void> = [];

  constructor(reminders: Reminder[]) {
    this.reminders = reminders.map((r) => ({ ...r }));
  }

  updateReminders(reminders: Reminder[]): void {
    this.reminders = reminders.map((r) => ({ ...r }));
  }

  start(checkIntervalMs = 30000): void {
    this.stop();
    this.intervalId = setInterval(() => this.check(), checkIntervalMs);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  getReminders(): Reminder[] {
    return this.reminders.map((r) => ({ ...r }));
  }

  addReminder(reminder: Reminder): void {
    this.reminders.push({ ...reminder });
  }

  removeReminder(id: string): void {
    this.reminders = this.reminders.filter((r) => r.id !== id);
  }

  onTrigger(listener: (reminder: Reminder) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private check(): void {
    const now = Date.now();
    for (const reminder of this.reminders) {
      if (!reminder.enabled) continue;
      const intervalMs = reminder.intervalMinutes * 60 * 1000;
      const lastTriggered = reminder.lastTriggered || 0;
      if (now - lastTriggered >= intervalMs) {
        reminder.lastTriggered = now;
        for (const listener of this.listeners) {
          listener({ ...reminder });
        }
      }
    }
  }

  destroy(): void {
    this.stop();
  }
}
