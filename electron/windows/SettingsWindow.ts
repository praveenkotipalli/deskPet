/**
 * SettingsWindow - Beautiful settings UI in a separate window.
 */
import { BrowserWindow } from 'electron';
import path from 'path';

export class SettingsWindow {
  private window: BrowserWindow | null = null;
  private isDev: boolean;

  constructor(isDev: boolean) {
    this.isDev = isDev;
  }

  create(): BrowserWindow {
    if (this.window && !this.window.isDestroyed()) {
      this.window.focus();
      return this.window;
    }

    this.window = new BrowserWindow({
      width: 520,
      height: 680,
      minWidth: 420,
      minHeight: 500,
      title: 'DeskPet Settings',
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    const url = this.isDev
      ? 'http://localhost:5173/#/settings'
      : `file://${path.join(__dirname, '../dist/index.html')}#/settings`;

    this.window.loadURL(url);

    this.window.once('ready-to-show', () => {
      this.window?.show();
    });

    this.window.on('closed', () => {
      this.window = null;
    });

    return this.window;
  }

  getWindow(): BrowserWindow | null {
    return this.window;
  }

  destroy(): void {
    this.window?.destroy();
    this.window = null;
  }
}
