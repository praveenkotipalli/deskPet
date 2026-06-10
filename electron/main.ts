/**
 * DeskPet Main Process - Application entry point.
 * Orchestrates windows, services, IPC, and system integration.
 */
import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, globalShortcut } from 'electron';
import { autoUpdater } from 'electron-updater';
import path from 'path';
import { SettingsService } from './services/SettingsService';
import { MonitorService } from './services/MonitorService';
import { InputService } from './services/InputService';
import { PomodoroService } from './services/PomodoroService';
import { ReminderService } from './services/ReminderService';
import { PluginManager } from './services/PluginManager';
import { IdleService } from './services/IdleService';
import { KeyboardPoller } from './services/KeyboardPoller';
import { OverlayWindow } from './windows/OverlayWindow';
import { SettingsWindow } from './windows/SettingsWindow';
import { MOTIVATIONAL_MESSAGES } from '../utils/types';
import { loadPlugins } from '../plugins/index';

const isDev = process.env.NODE_ENV === 'development';

class DeskPetApp {
  private settingsService!: SettingsService;
  private monitorService!: MonitorService;
  private inputService!: InputService;
  private pomodoroService!: PomodoroService;
  private reminderService!: ReminderService;
  private pluginManager!: PluginManager;
  private idleService!: IdleService;
  private keyboardPoller!: KeyboardPoller;
  private overlayWindow!: OverlayWindow;
  private settingsWindow!: SettingsWindow;
  private tray: Tray | null = null;
  private motivationalInterval: ReturnType<typeof setInterval> | null = null;

  async init(): Promise<void> {
    await app.whenReady();

    this.settingsService = new SettingsService();
    this.monitorService = new MonitorService();
    this.inputService = new InputService();
    this.pluginManager = new PluginManager();
    loadPlugins((plugin) => this.pluginManager.register(plugin));
    this.idleService = new IdleService(5);
    this.keyboardPoller = new KeyboardPoller();

    const settings = this.settingsService.get();
    this.pomodoroService = new PomodoroService(settings.pomodoro);
    this.reminderService = new ReminderService(settings.reminders);

    this.overlayWindow = new OverlayWindow(isDev);
    this.settingsWindow = new SettingsWindow(isDev);

    this.overlayWindow.create();
    this.setupIpc();
    this.setupServices();
    this.createTray();
    this.setupStartup(settings.startup.launchOnStartup);
    this.startMotivationalMessages();

    if (!isDev) {
      autoUpdater.checkForUpdatesAndNotify();
    }

    app.on('window-all-closed', () => {
      // Keep running in tray; overlay stays alive
    });

    app.on('activate', () => {
      if (!this.overlayWindow.getWindow()) {
        this.overlayWindow.create();
      }
    });
  }

  private setupIpc(): void {
    ipcMain.handle('settings:get', () => this.settingsService.get());
    ipcMain.handle('settings:update', (_, partial) => {
      const updated = this.settingsService.update(partial);
      this.pomodoroService.updateSettings(updated.pomodoro);
      this.reminderService.updateReminders(updated.reminders);
      BrowserWindow.getAllWindows().forEach((w) => {
        w.webContents.send('settings:changed', updated);
      });
      return updated;
    });

    ipcMain.handle('monitors:get', () => this.monitorService.getMonitors());
    ipcMain.handle('input:cursor', () => this.inputService.getCursor());

    ipcMain.handle('pomodoro:get', () => this.pomodoroService.getState());
    ipcMain.handle('pomodoro:start', () => {
      this.pomodoroService.start();
      return this.pomodoroService.getState();
    });
    ipcMain.handle('pomodoro:pause', () => {
      this.pomodoroService.pause();
      return this.pomodoroService.getState();
    });
    ipcMain.handle('pomodoro:reset', () => {
      this.pomodoroService.reset();
      return this.pomodoroService.getState();
    });

    ipcMain.handle('reminders:get', () => this.reminderService.getReminders());

    ipcMain.handle('app:open-settings', () => {
      this.settingsWindow.create();
    });
    ipcMain.handle('app:quit', () => app.quit());
    ipcMain.handle('app:version', () => app.getVersion());

    ipcMain.handle('sound:play', (_, name: string) => {
      const settings = this.settingsService.get();
      if (!settings.sound.enabled || settings.sound.mute) return false;
      this.overlayWindow.getWindow()?.webContents.send('sound:play', name, settings.sound.volume);
      return true;
    });

    ipcMain.on('input:keypress', (_event, key?: string) => {
      this.inputService.registerKeyPress(key);
      this.idleService.recordActivity();
    });

    ipcMain.on('input:click', () => {
      this.inputService.registerClick();
      this.idleService.recordActivity();
    });

    ipcMain.on('ai:start-thinking', () => {
      this.overlayWindow.getWindow()?.webContents.send('ai:state', 'thinking');
    });
    ipcMain.on('ai:stop-thinking', () => {
      this.overlayWindow.getWindow()?.webContents.send('ai:state', 'idle');
    });
    ipcMain.on('ai:success', () => {
      this.overlayWindow.getWindow()?.webContents.send('ai:state', 'success');
    });
    ipcMain.on('ai:error', () => {
      this.overlayWindow.getWindow()?.webContents.send('ai:state', 'error');
    });
  }

  private setupServices(): void {
    this.inputService.start(16);
    this.reminderService.start();
    this.idleService.start();

    this.inputService.onCursorMove((cursor) => {
      this.idleService.recordActivity();
      this.pluginManager.dispatchMouseMove(cursor);
      this.overlayWindow.getWindow()?.webContents.send('input:cursor-move', cursor);
    });

    this.inputService.onTyping((state) => {
      this.pluginManager.dispatchTyping(state);
      this.overlayWindow.getWindow()?.webContents.send('input:typing', state);
      BrowserWindow.getAllWindows().forEach((w) => {
        if (w !== this.overlayWindow.getWindow()) {
          w.webContents.send('input:typing', state);
        }
      });
    });

    const kbOk = this.keyboardPoller.start((key) => {
      this.inputService.registerKeyPress(key);
      this.idleService.recordActivity();
    });
    if (!kbOk) {
      console.warn('[DeskPet] Keyboard poller failed — typing reactions disabled');
    }

    this.inputService.onClick((type) => {
      this.overlayWindow.getWindow()?.webContents.send('input:click', type);
    });

    this.monitorService.onChange((monitors) => {
      this.overlayWindow.resizeToWorkArea();
      BrowserWindow.getAllWindows().forEach((w) => {
        w.webContents.send('monitors:changed', monitors);
      });
    });

    this.settingsService.onChange((settings) => {
      this.setupStartup(settings.startup.launchOnStartup);
    });

    this.pomodoroService.onChange((state) => {
      BrowserWindow.getAllWindows().forEach((w) => {
        w.webContents.send('pomodoro:changed', state);
      });
    });

    this.pomodoroService.onPhaseEnd((phase) => {
      this.pluginManager.dispatchPomodoroEnd(phase);
      BrowserWindow.getAllWindows().forEach((w) => {
        w.webContents.send('pomodoro:phase-end', phase);
      });
      this.overlayWindow.getWindow()?.webContents.send('speech:bubble', 'Pomodoro complete!', '🍅');
    });

    this.reminderService.onTrigger((reminder) => {
      this.pluginManager.dispatchReminder(reminder);
      this.overlayWindow.getWindow()?.webContents.send('reminder:trigger', reminder);
      this.overlayWindow
        .getWindow()
        ?.webContents.send('speech:bubble', reminder.message, reminder.emoji);
    });

    this.idleService.onIdleChange((isIdle, minutes) => {
      this.pluginManager.dispatchIdle(minutes);
      BrowserWindow.getAllWindows().forEach((w) => {
        w.webContents.send('idle:changed', isIdle, minutes);
      });
    });

    globalShortcut.register('CommandOrControl+Shift+D', () => {
      const win = this.overlayWindow.getWindow();
      if (win?.isVisible()) win.hide();
      else win?.show();
    });
  }

  private createTray(): void {
    const iconPath = path.join(__dirname, '../assets/icon.png');
    let icon: Electron.NativeImage;
    try {
      icon = nativeImage.createFromPath(iconPath);
    } catch {
      icon = nativeImage.createEmpty();
    }

    this.tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
    this.tray.setToolTip('DeskPet');

    const contextMenu = Menu.buildFromTemplate([
      { label: 'Settings', click: () => this.settingsWindow.create() },
      { label: 'Show/Hide Pet', click: () => this.togglePet() },
      { type: 'separator' },
      { label: 'Start Pomodoro', click: () => this.pomodoroService.start() },
      { type: 'separator' },
      { label: 'Quit DeskPet', click: () => app.quit() },
    ]);

    this.tray.setContextMenu(contextMenu);
    this.tray.on('double-click', () => this.settingsWindow.create());
  }

  private togglePet(): void {
    const win = this.overlayWindow.getWindow();
    if (!win) return;
    if (win.isVisible()) win.hide();
    else win.show();
  }

  private setupStartup(enabled: boolean): void {
    app.setLoginItemSettings({
      openAtLogin: enabled,
      path: app.getPath('exe'),
    });
  }

  private startMotivationalMessages(): void {
    this.motivationalInterval = setInterval(
      () => {
        const msg = MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)];
        this.overlayWindow.getWindow()?.webContents.send('speech:bubble', msg);
      },
      5 * 60 * 1000 + Math.random() * 5 * 60 * 1000
    );
  }
}

const deskPet = new DeskPetApp();
deskPet.init().catch(console.error);

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

// GlobalKeyboardService cleaned up on process exit
