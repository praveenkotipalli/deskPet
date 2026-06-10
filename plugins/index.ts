/**
 * Plugin registry - Import and export all available plugins.
 */
import { PluginDefinition } from '../utils/types';
import { examplePlugin } from './example-plugin';

export const plugins: PluginDefinition[] = [examplePlugin];

export function loadPlugins(register: (plugin: PluginDefinition) => void): void {
  for (const plugin of plugins) {
    register(plugin);
  }
}
