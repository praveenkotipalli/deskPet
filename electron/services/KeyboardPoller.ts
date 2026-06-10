/**
 * KeyboardPoller - System-wide keyboard detection via OS APIs.
 * Windows: GetAsyncKeyState polling. macOS: CGEventSourceKeyState polling.
 */
import { platform } from 'os';

type KeyMap = Array<[number, string]>;

export class KeyboardPoller {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private onKeyDown: ((key: string) => void) | null = null;
  private pressed = new Set<number>();
  private pollFn: (() => void) | null = null;

  start(callback: (key: string) => void): boolean {
    this.onKeyDown = callback;
    this.stop();

    if (platform() === 'win32') {
      return this.startWindows();
    }
    if (platform() === 'darwin') {
      return this.startMac();
    }

    console.warn('[DeskPet] Keyboard polling unsupported on', platform());
    return false;
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.pollFn = null;
    this.pressed.clear();
    this.onKeyDown = null;
  }

  private startWindows(): boolean {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const koffi = require('koffi');
      const user32 = koffi.load('user32.dll');
      const GetAsyncKeyState = user32.func('short __stdcall GetAsyncKeyState(int vKey)');

      const keyMap: KeyMap = [];
      for (let vk = 0x41; vk <= 0x5a; vk++) {
        keyMap.push([vk, String.fromCharCode(vk)]);
      }
      for (let vk = 0x30; vk <= 0x39; vk++) {
        keyMap.push([vk, String.fromCharCode(vk)]);
      }
      keyMap.push(
        [0x20, '␣'],
        [0x0d, '↵'],
        [0x08, '⌫'],
        [0x09, '⇥'],
        [0x1b, 'Esc'],
        [0x2e, 'Del'],
        [0xbd, '-'],
        [0xbb, '='],
        [0xbc, ','],
        [0xbe, '.'],
        [0xbf, '/'],
        [0xba, ';'],
        [0xde, "'"],
        [0xdb, '['],
        [0xdd, ']'],
        [0xdc, '\\'],
        [0xc0, '`']
      );

      this.pollFn = () => {
        for (const [vk, label] of keyMap) {
          const state = GetAsyncKeyState(vk);
          const isDown = (state & 0x8000) !== 0;
          const wasDown = this.pressed.has(vk);

          if (isDown && !wasDown) {
            this.pressed.add(vk);
            this.onKeyDown?.(label);
          } else if (!isDown && wasDown) {
            this.pressed.delete(vk);
          }
        }
      };

      this.intervalId = setInterval(() => this.pollFn?.(), 16);
      console.log('[DeskPet] Windows keyboard poller started');
      return true;
    } catch (err) {
      console.warn('[DeskPet] Windows keyboard poller failed:', err);
      return false;
    }
  }

  private startMac(): boolean {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const koffi = require('koffi');
      const coreGraphics = koffi.load('/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics');
      const CGEventSourceKeyState = coreGraphics.func(
        'bool CGEventSourceKeyState(uint64_t state, uint16_t key)'
      );
      const kCGEventSourceStateHIDSystemState = 1;

      const keyMap: KeyMap = [
        [0, 'A'], [11, 'B'], [8, 'C'], [2, 'D'], [14, 'E'], [3, 'F'], [5, 'G'], [4, 'H'],
        [34, 'I'], [38, 'J'], [40, 'K'], [37, 'L'], [46, 'M'], [45, 'N'], [31, 'O'], [35, 'P'],
        [12, 'Q'], [15, 'R'], [1, 'S'], [17, 'T'], [32, 'U'], [9, 'V'], [13, 'W'], [7, 'X'],
        [16, 'Y'], [6, 'Z'],
        [29, '0'], [18, '1'], [19, '2'], [20, '3'], [21, '4'], [23, '5'], [22, '6'], [26, '7'],
        [28, '8'], [25, '9'],
        [49, '␣'], [36, '↵'], [51, '⌫'], [48, '⇥'],
      ];

      this.pollFn = () => {
        for (const [code, label] of keyMap) {
          const isDown = CGEventSourceKeyState(kCGEventSourceStateHIDSystemState, code);
          const wasDown = this.pressed.has(code);

          if (isDown && !wasDown) {
            this.pressed.add(code);
            this.onKeyDown?.(label);
          } else if (!isDown && wasDown) {
            this.pressed.delete(code);
          }
        }
      };

      this.intervalId = setInterval(() => this.pollFn?.(), 16);
      console.log('[DeskPet] macOS keyboard poller started');
      return true;
    } catch (err) {
      console.warn('[DeskPet] macOS keyboard poller failed:', err);
      return false;
    }
  }
}
