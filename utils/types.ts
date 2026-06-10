/** Shared type definitions across main and renderer processes */

export type PetState =
  | 'idle'
  | 'walking'
  | 'running'
  | 'sleeping'
  | 'sitting'
  | 'looking_left'
  | 'looking_right'
  | 'looking_up'
  | 'looking_down'
  | 'jumping'
  | 'happy'
  | 'angry'
  | 'surprised'
  | 'stretching'
  | 'yawning'
  | 'cleaning'
  | 'chasing_tail'
  | 'rolling'
  | 'scratching'
  | 'thinking'
  | 'success'
  | 'error'
  | 'dizzy'
  | 'excited'
  | 'dancing'
  | 'dragging'
  | 'falling'
  | 'typing'
  | 'typing_irritated';

export type CatSkin = 'orange' | 'gray' | 'black' | 'white' | 'calico';

export type ThemeName = 'light' | 'dark' | 'cyberpunk' | 'sakura' | 'retro_crt';

export type AccessoryType = 'hat' | 'glasses' | 'bow' | 'cape';

export interface AccessoryState {
  hat: boolean;
  glasses: boolean;
  bow: boolean;
  cape: boolean;
}

export interface AppearanceSettings {
  skin: CatSkin;
  scale: number;
  opacity: number;
  animationSpeed: number;
  accessories: AccessoryState;
  theme: ThemeName;
}

export interface BehaviorSettings {
  followCursor: boolean;
  randomActions: boolean;
  sleepMode: boolean;
  multiMonitorTravel: boolean;
}

export interface SoundSettings {
  enabled: boolean;
  volume: number;
  mute: boolean;
}

export interface StartupSettings {
  launchOnStartup: boolean;
  startMinimized: boolean;
}

export interface PomodoroSettings {
  workMinutes: number;
  breakMinutes: number;
  enabled: boolean;
}

export interface Reminder {
  id: string;
  message: string;
  intervalMinutes: number;
  emoji: string;
  enabled: boolean;
  lastTriggered?: number;
}

export interface DeskPetSettings {
  appearance: AppearanceSettings;
  behavior: BehaviorSettings;
  sound: SoundSettings;
  startup: StartupSettings;
  pomodoro: PomodoroSettings;
  reminders: Reminder[];
}

export interface MonitorInfo {
  id: number;
  bounds: { x: number; y: number; width: number; height: number };
  workArea: { x: number; y: number; width: number; height: number };
  scaleFactor: number;
  isPrimary: boolean;
}

export interface CursorPosition {
  x: number;
  y: number;
  screenX: number;
  screenY: number;
  velocity: number;
}

export interface TypingState {
  isTyping: boolean;
  wpm: number;
  keysPerSecond: number;
  irritationLevel: number;
  continuousMs: number;
  lastKey: string;
}

export interface PetPosition {
  x: number;
  y: number;
  monitorId: number;
}

export interface PhysicsState {
  vx: number;
  vy: number;
  isDragging: boolean;
  isFalling: boolean;
}

export type PomodoroPhase = 'idle' | 'work' | 'break';

export interface PomodoroState {
  phase: PomodoroPhase;
  remainingSeconds: number;
  isRunning: boolean;
}

export interface PluginHooks {
  onMouseMove?: (cursor: CursorPosition) => void;
  onTyping?: (state: TypingState) => void;
  onReminder?: (reminder: Reminder) => void;
  onPomodoroEnd?: (phase: PomodoroPhase) => void;
  onIdle?: (idleMinutes: number) => void;
}

export interface PluginDefinition {
  id: string;
  name: string;
  version: string;
  hooks: PluginHooks;
}

export const DEFAULT_SETTINGS: DeskPetSettings = {
  appearance: {
    skin: 'orange',
    scale: 1.0,
    opacity: 1.0,
    animationSpeed: 1.0,
    accessories: { hat: false, glasses: false, bow: false, cape: false },
    theme: 'light',
  },
  behavior: {
    followCursor: true,
    randomActions: true,
    sleepMode: true,
    multiMonitorTravel: true,
  },
  sound: {
    enabled: true,
    volume: 0.7,
    mute: false,
  },
  startup: {
    launchOnStartup: false,
    startMinimized: false,
  },
  pomodoro: {
    workMinutes: 25,
    breakMinutes: 5,
    enabled: false,
  },
  reminders: [
    {
      id: 'water-reminder',
      message: 'Drink Water!',
      intervalMinutes: 30,
      emoji: '💧',
      enabled: true,
    },
  ],
};

export const MOTIVATIONAL_MESSAGES = [
  'Take a break!',
  'Good job!',
  'Stretch!',
  'You got this!',
  'Stay hydrated!',
  'Keep going!',
  'Nice work!',
  'Time to rest your eyes!',
  'You are doing great!',
  'Remember to breathe!',
];
