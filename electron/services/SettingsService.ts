/**
 * SettingsService - Persists application settings using SQLite.
 * Provides get/set operations with change notifications.
 */
import Database from 'better-sqlite3';
import { app } from 'electron';
import path from 'path';
import { DeskPetSettings, DEFAULT_SETTINGS } from '../../utils/types';

export class SettingsService {
  private db: Database.Database;
  private cache: DeskPetSettings;
  private listeners: Array<(settings: DeskPetSettings) => void> = [];

  constructor() {
    const dbPath = path.join(app.getPath('userData'), 'deskpet.db');
    this.db = new Database(dbPath);
    this.initDatabase();
    this.cache = this.load();
  }

  private initDatabase(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY,
        message TEXT NOT NULL,
        interval_minutes INTEGER NOT NULL,
        emoji TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        last_triggered INTEGER
      );
    `);
  }

  private load(): DeskPetSettings {
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get('main') as
      | { value: string }
      | undefined;

    if (row) {
      try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(row.value) };
      } catch {
        return { ...DEFAULT_SETTINGS };
      }
    }
    this.save(DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS };
  }

  get(): DeskPetSettings {
    return { ...this.cache };
  }

  save(settings: DeskPetSettings): void {
    this.cache = { ...settings };
    this.db
      .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
      .run('main', JSON.stringify(this.cache));
    this.notify();
  }

  update(partial: Partial<DeskPetSettings>): DeskPetSettings {
    const merged = this.deepMerge(this.cache, partial);
    this.save(merged);
    return merged;
  }

  private deepMerge<T extends Record<string, unknown>>(target: T, source: Partial<T>): T {
    const result = { ...target };
    for (const key of Object.keys(source) as Array<keyof T>) {
      const val = source[key];
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        result[key] = this.deepMerge(
          (target[key] as Record<string, unknown>) || {},
          val as Record<string, unknown>
        ) as T[keyof T];
      } else if (val !== undefined) {
        result[key] = val as T[keyof T];
      }
    }
    return result;
  }

  onChange(listener: (settings: DeskPetSettings) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    const snapshot = this.get();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  destroy(): void {
    this.db.close();
  }
}
