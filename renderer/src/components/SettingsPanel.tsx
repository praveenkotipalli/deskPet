/**
 * SettingsPanel - Full settings UI with appearance, behavior, sound, and more.
 */
import React, { useEffect, useState } from 'react';
import { useSettingsStore } from '../stores/settingsStore';
import { CatSkin, ThemeName, AccessoryType, Reminder, PomodoroState } from '../../../utils/types';

const SKINS: CatSkin[] = ['orange', 'gray', 'black', 'white', 'calico'];
const THEMES: ThemeName[] = ['light', 'dark', 'cyberpunk', 'sakura', 'retro_crt'];
const ACCESSORIES: { key: AccessoryType; label: string }[] = [
  { key: 'hat', label: 'Hat' },
  { key: 'glasses', label: 'Glasses' },
  { key: 'bow', label: 'Bow' },
  { key: 'cape', label: 'Cape' },
];

export const SettingsPanel: React.FC = () => {
  const { settings, update, load } = useSettingsStore();
  const [pomodoro, setPomodoro] = useState<PomodoroState>({
    phase: 'idle',
    remainingSeconds: 0,
    isRunning: false,
  });
  const [newReminder, setNewReminder] = useState({ message: '', emoji: '⏰', interval: 30 });

  useEffect(() => {
    load();
    document.documentElement.setAttribute('data-theme', settings.appearance.theme);
  }, [load]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.appearance.theme);
  }, [settings.appearance.theme]);

  useEffect(() => {
    if (!window.deskpet) return;
    window.deskpet.getPomodoroState().then(setPomodoro);
    const unsub = window.deskpet.onPomodoroChange(setPomodoro);
    return () => unsub();
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const addReminder = () => {
    if (!newReminder.message) return;
    const reminder: Reminder = {
      id: `reminder-${Date.now()}`,
      message: newReminder.message,
      intervalMinutes: newReminder.interval,
      emoji: newReminder.emoji,
      enabled: true,
    };
    update({ reminders: [...settings.reminders, reminder] });
    setNewReminder({ message: '', emoji: '⏰', interval: 30 });
  };

  const removeReminder = (id: string) => {
    update({ reminders: settings.reminders.filter((r) => r.id !== id) });
  };

  const toggleAccessory = (key: AccessoryType) => {
    update({
      appearance: {
        ...settings.appearance,
        accessories: {
          ...settings.appearance.accessories,
          [key]: !settings.appearance.accessories[key],
        },
      },
    });
  };

  return (
    <div className="settings-container">
      <div className="settings-header">
        <span style={{ fontSize: 32 }}>🐱</span>
        <h1>DeskPet Settings</h1>
      </div>

      {/* Appearance */}
      <div className="settings-section">
        <h2>Appearance</h2>

        <div className="setting-row">
          <div>
            <div className="setting-label">Cat Skin</div>
          </div>
          <select
            value={settings.appearance.skin}
            onChange={(e) =>
              update({ appearance: { ...settings.appearance, skin: e.target.value as CatSkin } })
            }
          >
            {SKINS.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Scale</div>
            <div className="setting-description">{settings.appearance.scale.toFixed(1)}x</div>
          </div>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={settings.appearance.scale}
            onChange={(e) =>
              update({ appearance: { ...settings.appearance, scale: parseFloat(e.target.value) } })
            }
          />
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Opacity</div>
            <div className="setting-description">{Math.round(settings.appearance.opacity * 100)}%</div>
          </div>
          <input
            type="range"
            min="0.2"
            max="1"
            step="0.05"
            value={settings.appearance.opacity}
            onChange={(e) =>
              update({ appearance: { ...settings.appearance, opacity: parseFloat(e.target.value) } })
            }
          />
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Animation Speed</div>
            <div className="setting-description">{settings.appearance.animationSpeed.toFixed(1)}x</div>
          </div>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={settings.appearance.animationSpeed}
            onChange={(e) =>
              update({
                appearance: { ...settings.appearance, animationSpeed: parseFloat(e.target.value) },
              })
            }
          />
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Theme</div>
          </div>
          <select
            value={settings.appearance.theme}
            onChange={(e) =>
              update({ appearance: { ...settings.appearance, theme: e.target.value as ThemeName } })
            }
          >
            {THEMES.map((t) => (
              <option key={t} value={t}>
                {t.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Accessories</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {ACCESSORIES.map(({ key, label }) => (
              <button
                key={key}
                className={`toggle ${settings.appearance.accessories[key] ? 'active' : ''}`}
                onClick={() => toggleAccessory(key)}
                title={label}
                style={{ width: 36, height: 36, borderRadius: 8 }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Behavior */}
      <div className="settings-section">
        <h2>Behavior</h2>
        {(
          [
            { key: 'followCursor' as const, label: 'Follow Cursor', desc: 'Pet follows your mouse' },
            { key: 'randomActions' as const, label: 'Random Actions', desc: 'Random behaviors every few minutes' },
            { key: 'sleepMode' as const, label: 'Sleep Mode', desc: 'Pet sleeps when idle' },
            {
              key: 'multiMonitorTravel' as const,
              label: 'Multi-Monitor Travel',
              desc: 'Allow pet to move between monitors',
            },
          ] as const
        ).map(({ key, label, desc }) => (
          <div className="setting-row" key={key}>
            <div>
              <div className="setting-label">{label}</div>
              <div className="setting-description">{desc}</div>
            </div>
            <button
              className={`toggle ${settings.behavior[key] ? 'active' : ''}`}
              onClick={() =>
                update({ behavior: { ...settings.behavior, [key]: !settings.behavior[key] } })
              }
            />
          </div>
        ))}
      </div>

      {/* Sound */}
      <div className="settings-section">
        <h2>Sound</h2>
        <div className="setting-row">
          <div className="setting-label">Enable Sounds</div>
          <button
            className={`toggle ${settings.sound.enabled ? 'active' : ''}`}
            onClick={() => update({ sound: { ...settings.sound, enabled: !settings.sound.enabled } })}
          />
        </div>
        <div className="setting-row">
          <div>
            <div className="setting-label">Volume</div>
            <div className="setting-description">{Math.round(settings.sound.volume * 100)}%</div>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.sound.volume}
            onChange={(e) =>
              update({ sound: { ...settings.sound, volume: parseFloat(e.target.value) } })
            }
          />
        </div>
        <div className="setting-row">
          <div className="setting-label">Mute</div>
          <button
            className={`toggle ${settings.sound.mute ? 'active' : ''}`}
            onClick={() => update({ sound: { ...settings.sound, mute: !settings.sound.mute } })}
          />
        </div>
      </div>

      {/* Pomodoro */}
      <div className="settings-section">
        <h2>Pomodoro Timer</h2>
        <div className="pomodoro-display">
          <div className="pomodoro-time">{formatTime(pomodoro.remainingSeconds)}</div>
          <div className="pomodoro-phase">
            {pomodoro.phase === 'idle'
              ? 'Ready'
              : pomodoro.phase === 'work'
                ? 'Work Session'
                : 'Break Time'}
          </div>
          <div className="pomodoro-controls">
            <button
              className="btn btn-primary"
              onClick={() => window.deskpet?.startPomodoro()}
            >
              {pomodoro.isRunning ? 'Running...' : 'Start'}
            </button>
            <button className="btn btn-secondary" onClick={() => window.deskpet?.pausePomodoro()}>
              Pause
            </button>
            <button className="btn btn-secondary" onClick={() => window.deskpet?.resetPomodoro()}>
              Reset
            </button>
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-label">Work (minutes)</div>
          <input
            type="number"
            min="1"
            max="60"
            value={settings.pomodoro.workMinutes}
            onChange={(e) =>
              update({
                pomodoro: { ...settings.pomodoro, workMinutes: parseInt(e.target.value) || 25 },
              })
            }
            style={{ width: 60, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)' }}
          />
        </div>
        <div className="setting-row">
          <div className="setting-label">Break (minutes)</div>
          <input
            type="number"
            min="1"
            max="30"
            value={settings.pomodoro.breakMinutes}
            onChange={(e) =>
              update({
                pomodoro: { ...settings.pomodoro, breakMinutes: parseInt(e.target.value) || 5 },
              })
            }
            style={{ width: 60, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)' }}
          />
        </div>
      </div>

      {/* Reminders */}
      <div className="settings-section">
        <h2>Reminders</h2>
        {settings.reminders.map((r) => (
          <div className="reminder-item" key={r.id}>
            <span className="reminder-emoji">{r.emoji}</span>
            <div className="reminder-text">
              <strong>{r.message}</strong>
              <span>Every {r.intervalMinutes} minutes</span>
            </div>
            <button
              className={`toggle ${r.enabled ? 'active' : ''}`}
              onClick={() =>
                update({
                  reminders: settings.reminders.map((rem) =>
                    rem.id === r.id ? { ...rem, enabled: !rem.enabled } : rem
                  ),
                })
              }
            />
            <button
              className="btn btn-secondary"
              onClick={() => removeReminder(r.id)}
              style={{ padding: '4px 8px', fontSize: 12 }}
            >
              ✕
            </button>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input
            placeholder="Reminder message"
            value={newReminder.message}
            onChange={(e) => setNewReminder({ ...newReminder, message: e.target.value })}
            style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)' }}
          />
          <input
            type="number"
            min="1"
            value={newReminder.interval}
            onChange={(e) =>
              setNewReminder({ ...newReminder, interval: parseInt(e.target.value) || 30 })
            }
            style={{ width: 60, padding: '8px', borderRadius: 8, border: '1px solid var(--border)' }}
          />
          <button className="btn btn-primary" onClick={addReminder}>
            Add
          </button>
        </div>
      </div>

      {/* Startup */}
      <div className="settings-section">
        <h2>Startup</h2>
        <div className="setting-row">
          <div>
            <div className="setting-label">Launch on System Startup</div>
          </div>
          <button
            className={`toggle ${settings.startup.launchOnStartup ? 'active' : ''}`}
            onClick={() =>
              update({
                startup: {
                  ...settings.startup,
                  launchOnStartup: !settings.startup.launchOnStartup,
                },
              })
            }
          />
        </div>
      </div>
    </div>
  );
};
