/**
 * PluginManager - Loads and dispatches events to registered plugins.
 * Plugins can hook into mouse, typing, reminder, pomodoro, and idle events.
 */
import { PluginDefinition, PluginHooks, CursorPosition, Reminder, PomodoroPhase, TypingState } from '../../utils/types';

export class PluginManager {
  private plugins: Map<string, PluginDefinition> = new Map();

  register(plugin: PluginDefinition): void {
    this.plugins.set(plugin.id, plugin);
  }

  unregister(pluginId: string): void {
    this.plugins.delete(pluginId);
  }

  getPlugins(): PluginDefinition[] {
    return Array.from(this.plugins.values());
  }

  dispatchMouseMove(cursor: CursorPosition): void {
    this.dispatch('onMouseMove', (hook) => hook.onMouseMove?.(cursor));
  }

  dispatchTyping(state: TypingState): void {
    this.dispatch('onTyping', (hook) => hook.onTyping?.(state));
  }

  dispatchReminder(reminder: Reminder): void {
    this.dispatch('onReminder', (hook) => hook.onReminder?.(reminder));
  }

  dispatchPomodoroEnd(phase: PomodoroPhase): void {
    this.dispatch('onPomodoroEnd', (hook) => hook.onPomodoroEnd?.(phase));
  }

  dispatchIdle(idleMinutes: number): void {
    this.dispatch('onIdle', (hook) => hook.onIdle?.(idleMinutes));
  }

  private dispatch(_event: keyof PluginHooks, fn: (hooks: PluginHooks) => void): void {
    for (const plugin of this.plugins.values()) {
      try {
        fn(plugin.hooks);
      } catch (err) {
        console.error(`Plugin ${plugin.id} error:`, err);
      }
    }
  }
}
