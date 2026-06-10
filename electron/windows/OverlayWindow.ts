/**
 * OverlayWindow - Full-screen transparent always-on-top overlay.
 * Covers the primary monitor work area so the pet can walk anywhere on screen.
 */
import { BrowserWindow, screen, ipcMain } from 'electron';
import path from 'path';

export class OverlayWindow {
  private window: BrowserWindow | null = null;
  private isDev: boolean;

  constructor(isDev: boolean) {
    this.isDev = isDev;
  }

  create(): BrowserWindow {
    const { workArea } = screen.getPrimaryDisplay();

    this.window = new BrowserWindow({
      width: workArea.width,
      height: workArea.height,
      x: workArea.x,
      y: workArea.y,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      hasShadow: false,
      focusable: false,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: false,
      },
    });

    this.window.setAlwaysOnTop(true, 'screen-saver');
    this.window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    this.window.setIgnoreMouseEvents(true, { forward: true });

    this.setupIpc();

    if (this.isDev) {
      this.window.loadURL('http://localhost:5173');
    } else {
      this.window.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    this.window.once('ready-to-show', () => {
      this.window?.show();
    });

    return this.window;
  }

  resizeToWorkArea(): void {
    if (!this.window) return;
    const { workArea } = screen.getPrimaryDisplay();
    this.window.setBounds({
      x: workArea.x,
      y: workArea.y,
      width: workArea.width,
      height: workArea.height,
    });
    this.window.webContents.send('workarea:changed', workArea);
  }

  private setupIpc(): void {
    ipcMain.on('set-ignore-mouse', (_event, ignore: boolean, forward = true) => {
      this.window?.setIgnoreMouseEvents(ignore, { forward });
    });

    ipcMain.on('get-window-bounds', (event) => {
      event.returnValue = this.window?.getBounds();
    });

    ipcMain.handle('workarea:get', () => {
      const { workArea } = screen.getPrimaryDisplay();
      return workArea;
    });
  }

  getWindow(): BrowserWindow | null {
    return this.window;
  }

  getBounds(): Electron.Rectangle | null {
    return this.window?.getBounds() || null;
  }

  destroy(): void {
    this.window?.destroy();
    this.window = null;
  }
}
