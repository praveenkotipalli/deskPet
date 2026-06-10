# DeskPet

A cross-platform desktop pet application for Windows and macOS. DeskPet creates a transparent, always-on-top pixel cat that lives on your desktop without interfering with normal computer usage.

## Features

- **Transparent overlay window** — frameless, click-through except on the pet
- **Animated pixel cat** — 25+ animation states with smooth 60 FPS rendering
- **Cursor following** — walk, run, sit, sleep, and eye tracking
- **Drag & throw physics** — gravity, bounce, and friction
- **Random behaviors** — stretch, yawn, chase tail, meow, and more
- **Multi-monitor support** — travel between displays
- **Pomodoro timer** — work/break sessions with pet reactions
- **Reminders** — periodic speech bubble notifications
- **Typing detection** — pet gets excited when you type
- **AI API** — `startThinking()`, `stopThinking()`, `success()`, `error()`
- **Customizable** — skins, accessories, themes, scale, opacity
- **Plugin system** — extend with custom hooks
- **Settings UI** — beautiful themed settings panel

## Requirements

- Node.js 18+ (tested with 22.x)
- npm 9+

## Installation

```bash
cd deskPet
npm install
```

## Development

```bash
npm run electron:dev
```

This starts the Vite dev server and launches Electron with hot reload.

## Build

### Windows (.exe installer)

```bash
npm run electron:build:win
```

Output: `release/DeskPet Setup x.x.x.exe`

### macOS (.dmg)

```bash
npm run electron:build:mac
```

Output: `release/DeskPet-x.x.x.dmg`

## Project Structure

```
DeskPet/
├── electron/          # Main process (windows, services, IPC)
├── renderer/          # React UI (pet canvas, settings)
├── animations/        # Sprite engine, behavior, physics
├── assets/            # Sprites, sounds, themes
├── plugins/           # Plugin system
├── settings/          # Default settings
├── utils/             # Shared types
└── package.json
```

## AI API

Control the pet programmatically from any renderer context:

```javascript
window.deskpet.startThinking();  // Cat sits with thinking animation
window.deskpet.stopThinking();   // Return to normal
window.deskpet.success();        // Happy jump
window.deskpet.error();          // Sad animation
```

## Keyboard Shortcut

- `Ctrl+Shift+D` (Windows) / `Cmd+Shift+D` (macOS) — Show/hide pet

## Plugin Development

Create a plugin in `plugins/`:

```typescript
import { PluginDefinition } from '../utils/types';

export const myPlugin: PluginDefinition = {
  id: 'my-plugin',
  name: 'My Plugin',
  version: '1.0.0',
  hooks: {
    onMouseMove(cursor) { /* ... */ },
    onTyping(isTyping, wpm) { /* ... */ },
    onReminder(reminder) { /* ... */ },
    onPomodoroEnd(phase) { /* ... */ },
    onIdle(idleMinutes) { /* ... */ },
  },
};
```

Register it in `plugins/index.ts`.

## License

MIT
"# deskPet" 
