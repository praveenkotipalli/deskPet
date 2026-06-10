/**
 * Example Plugin - Demonstrates the DeskPet plugin API.
 * Plugins can register hooks for mouse, typing, reminder, pomodoro, and idle events.
 */
import { PluginDefinition } from '../utils/types';

export const examplePlugin: PluginDefinition = {
  id: 'example-plugin',
  name: 'Example Plugin',
  version: '1.0.0',
  hooks: {
    onMouseMove(cursor) {
      if (cursor.velocity > 2000) {
        console.log('[ExamplePlugin] Fast cursor detected!', cursor.velocity);
      }
    },
    onTyping(state) {
      if (state.isTyping && state.irritationLevel > 0.5) {
        console.log('[ExamplePlugin] Cat is getting irritated!', state.continuousMs, 'ms');
      }
    },
    onReminder(reminder) {
      console.log('[ExamplePlugin] Reminder triggered:', reminder.message);
    },
    onPomodoroEnd(phase) {
      console.log('[ExamplePlugin] Pomodoro phase ended:', phase);
    },
    onIdle(idleMinutes) {
      if (idleMinutes >= 5) {
        console.log('[ExamplePlugin] User idle for', idleMinutes, 'minutes');
      }
    },
  },
};
