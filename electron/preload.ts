/**
 * Preload script - Exposes safe IPC bridge to renderer process.
 */
import { contextBridge, ipcRenderer } from 'electron';
import { DeskPetSettings, MonitorInfo, CursorPosition, PomodoroState, Reminder, TypingState } from '../utils/types';

const api = {
  // Settings
  getSettings: (): Promise<DeskPetSettings> => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial: Partial<DeskPetSettings>): Promise<DeskPetSettings> =>
    ipcRenderer.invoke('settings:update', partial),
  onSettingsChange: (callback: (settings: DeskPetSettings) => void) => {
    const handler = (_: Electron.IpcRendererEvent, settings: DeskPetSettings) => callback(settings);
    ipcRenderer.on('settings:changed', handler);
    return () => ipcRenderer.removeListener('settings:changed', handler);
  },

  // Monitors
  getMonitors: (): Promise<MonitorInfo[]> => ipcRenderer.invoke('monitors:get'),
  onMonitorsChange: (callback: (monitors: MonitorInfo[]) => void) => {
    const handler = (_: Electron.IpcRendererEvent, monitors: MonitorInfo[]) => callback(monitors);
    ipcRenderer.on('monitors:changed', handler);
    return () => ipcRenderer.removeListener('monitors:changed', handler);
  },

  // Cursor & Input
  getCursor: (): Promise<CursorPosition> => ipcRenderer.invoke('input:cursor'),
  onCursorMove: (callback: (cursor: CursorPosition) => void) => {
    const handler = (_: Electron.IpcRendererEvent, cursor: CursorPosition) => callback(cursor);
    ipcRenderer.on('input:cursor-move', handler);
    return () => ipcRenderer.removeListener('input:cursor-move', handler);
  },
  onTyping: (callback: (state: TypingState) => void) => {
    const handler = (_: Electron.IpcRendererEvent, state: TypingState) => callback(state);
    ipcRenderer.on('input:typing', handler);
    return () => ipcRenderer.removeListener('input:typing', handler);
  },
  onClick: (callback: (type: 'single' | 'double' | 'rapid') => void) => {
    const handler = (_: Electron.IpcRendererEvent, type: 'single' | 'double' | 'rapid') =>
      callback(type);
    ipcRenderer.on('input:click', handler);
    return () => ipcRenderer.removeListener('input:click', handler);
  },
  registerKeyPress: (key?: string) => ipcRenderer.send('input:keypress', key),
  registerClick: () => ipcRenderer.send('input:click'),

  // Window control
  setIgnoreMouse: (ignore: boolean, forward?: boolean) =>
    ipcRenderer.send('set-ignore-mouse', ignore, forward),
  movePetWindow: (x: number, y: number) => ipcRenderer.send('move-pet-window', x, y),
  getWindowBounds: (): Electron.Rectangle => ipcRenderer.sendSync('get-window-bounds'),
  getWorkArea: (): Promise<Electron.Rectangle> => ipcRenderer.invoke('workarea:get'),
  onWorkAreaChange: (callback: (workArea: Electron.Rectangle) => void) => {
    const handler = (_: Electron.IpcRendererEvent, workArea: Electron.Rectangle) => callback(workArea);
    ipcRenderer.on('workarea:changed', handler);
    return () => ipcRenderer.removeListener('workarea:changed', handler);
  },

  // Pomodoro
  getPomodoroState: (): Promise<PomodoroState> => ipcRenderer.invoke('pomodoro:get'),
  startPomodoro: () => ipcRenderer.invoke('pomodoro:start'),
  pausePomodoro: () => ipcRenderer.invoke('pomodoro:pause'),
  resetPomodoro: () => ipcRenderer.invoke('pomodoro:reset'),
  onPomodoroChange: (callback: (state: PomodoroState) => void) => {
    const handler = (_: Electron.IpcRendererEvent, state: PomodoroState) => callback(state);
    ipcRenderer.on('pomodoro:changed', handler);
    return () => ipcRenderer.removeListener('pomodoro:changed', handler);
  },
  onPomodoroPhaseEnd: (callback: (phase: string) => void) => {
    const handler = (_: Electron.IpcRendererEvent, phase: string) => callback(phase);
    ipcRenderer.on('pomodoro:phase-end', handler);
    return () => ipcRenderer.removeListener('pomodoro:phase-end', handler);
  },

  // Reminders
  getReminders: (): Promise<Reminder[]> => ipcRenderer.invoke('reminders:get'),
  onReminderTrigger: (callback: (reminder: Reminder) => void) => {
    const handler = (_: Electron.IpcRendererEvent, reminder: Reminder) => callback(reminder);
    ipcRenderer.on('reminder:trigger', handler);
    return () => ipcRenderer.removeListener('reminder:trigger', handler);
  },

  // Idle
  onIdleChange: (callback: (isIdle: boolean, minutes: number) => void) => {
    const handler = (_: Electron.IpcRendererEvent, isIdle: boolean, minutes: number) =>
      callback(isIdle, minutes);
    ipcRenderer.on('idle:changed', handler);
    return () => ipcRenderer.removeListener('idle:changed', handler);
  },

  // AI API
  startThinking: () => ipcRenderer.send('ai:start-thinking'),
  stopThinking: () => ipcRenderer.send('ai:stop-thinking'),
  success: () => ipcRenderer.send('ai:success'),
  error: () => ipcRenderer.send('ai:error'),
  onAiState: (callback: (state: 'thinking' | 'success' | 'error' | 'idle') => void) => {
    const handler = (_: Electron.IpcRendererEvent, state: 'thinking' | 'success' | 'error' | 'idle') =>
      callback(state);
    ipcRenderer.on('ai:state', handler);
    return () => ipcRenderer.removeListener('ai:state', handler);
  },

  // Speech bubble / notifications
  onSpeechBubble: (callback: (message: string, emoji?: string) => void) => {
    const handler = (_: Electron.IpcRendererEvent, message: string, emoji?: string) =>
      callback(message, emoji);
    ipcRenderer.on('speech:bubble', handler);
    return () => ipcRenderer.removeListener('speech:bubble', handler);
  },

  // App
  openSettings: () => ipcRenderer.invoke('app:open-settings'),
  quit: () => ipcRenderer.invoke('app:quit'),
  getVersion: (): Promise<string> => ipcRenderer.invoke('app:version'),

  // Sound
  playSound: (name: string) => ipcRenderer.invoke('sound:play', name),
};

contextBridge.exposeInMainWorld('deskpet', api);

export type DeskPetAPI = typeof api;
