/**
 * MonitorService - Detects and tracks all connected monitors.
 * Handles resolution changes and multi-monitor navigation.
 */
import { screen, Display } from 'electron';
import { MonitorInfo } from '../../utils/types';

export class MonitorService {
  private monitors: MonitorInfo[] = [];
  private listeners: Array<(monitors: MonitorInfo[]) => void> = [];

  constructor() {
    this.refresh();
    screen.on('display-added', () => this.refresh());
    screen.on('display-removed', () => this.refresh());
    screen.on('display-metrics-changed', () => this.refresh());
  }

  refresh(): MonitorInfo[] {
    this.monitors = screen.getAllDisplays().map((d) => this.toMonitorInfo(d));
    this.notify();
    return this.getMonitors();
  }

  getMonitors(): MonitorInfo[] {
    return [...this.monitors];
  }

  getPrimaryMonitor(): MonitorInfo {
    return this.monitors.find((m) => m.isPrimary) || this.monitors[0];
  }

  getMonitorAtPoint(x: number, y: number): MonitorInfo {
    const display = screen.getDisplayNearestPoint({ x, y });
    return this.toMonitorInfo(display);
  }

  getMonitorById(id: number): MonitorInfo | undefined {
    return this.monitors.find((m) => m.id === id);
  }

  clampToMonitor(
    x: number,
    y: number,
    monitorId: number,
    petWidth: number,
    petHeight: number
  ): { x: number; y: number } {
    const monitor = this.getMonitorById(monitorId) || this.getPrimaryMonitor();
    const { workArea } = monitor;
    const minX = workArea.x;
    const maxX = workArea.x + workArea.width - petWidth;
    const minY = workArea.y;
    const maxY = workArea.y + workArea.height - petHeight;

    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y)),
    };
  }

  getCenter(monitorId: number): { x: number; y: number } {
    const monitor = this.getMonitorById(monitorId) || this.getPrimaryMonitor();
    return {
      x: monitor.workArea.x + monitor.workArea.width / 2,
      y: monitor.workArea.y + monitor.workArea.height / 2,
    };
  }

  onChange(listener: (monitors: MonitorInfo[]) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private toMonitorInfo(display: Display): MonitorInfo {
    return {
      id: display.id,
      bounds: { ...display.bounds },
      workArea: { ...display.workArea },
      scaleFactor: display.scaleFactor,
      isPrimary: display.id === screen.getPrimaryDisplay().id,
    };
  }

  private notify(): void {
    const snapshot = this.getMonitors();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}
