/**
 * PetCanvas - Full-screen pet layer with movement, physics, typing effects, and interaction.
 */
import React, { useRef, useEffect, useCallback, useState } from 'react';
import { SpriteEngine } from '../../../animations/SpriteEngine';
import { BehaviorStateMachine } from '../../../animations/BehaviorStateMachine';
import { PhysicsEngine } from '../../../animations/PhysicsEngine';
import { EyeTracker } from '../../../animations/EyeTracker';
import { KeyParticleSystem } from '../../../animations/TypingEffects';
import { SpeechBubble } from './SpeechBubble';
import { drawAccessories } from './AccessoryRenderer';
import { useSettingsStore } from '../stores/settingsStore';
import { soundManager } from '../utils/SoundManager';
import { CursorPosition, PomodoroPhase, Reminder, TypingState } from '../../../utils/types';

const DEFAULT_TYPING: TypingState = {
  isTyping: false,
  wpm: 0,
  keysPerSecond: 0,
  irritationLevel: 0,
  continuousMs: 0,
  lastKey: '',
};

export const PetCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SpriteEngine | null>(null);
  const behaviorRef = useRef<BehaviorStateMachine | null>(null);
  const physicsRef = useRef<PhysicsEngine | null>(null);
  const eyeTrackerRef = useRef<EyeTracker | null>(null);
  const keyParticlesRef = useRef<KeyParticleSystem | null>(null);

  const cursorRef = useRef<CursorPosition>({ x: 0, y: 0, screenX: 0, screenY: 0, velocity: 0 });
  const typingRef = useRef<TypingState>(DEFAULT_TYPING);
  const lastKeyRef = useRef('');
  const isIdleRef = useRef(false);
  const pomodoroPhaseRef = useRef<PomodoroPhase>('idle');
  const workAreaRef = useRef({ width: 1920, height: 1080, x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const isOverPetRef = useRef(false);
  const initializedRef = useRef(false);

  const [speech, setSpeech] = useState({ message: '', emoji: '', visible: false });
  const bubbleRef = useRef<HTMLDivElement>(null);
  const { settings, loaded } = useSettingsStore();
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const showSpeech = useCallback((message: string, emoji = '') => {
    setSpeech({ message, emoji, visible: true });
  }, []);

  const hideSpeech = useCallback(() => {
    setSpeech((s) => ({ ...s, visible: false }));
  }, []);

  const initWorkArea = useCallback((wa: { width: number; height: number; x?: number; y?: number }) => {
    workAreaRef.current = { width: wa.width, height: wa.height, x: wa.x || 0, y: wa.y || 0 };
    engineRef.current?.resize(wa.width, wa.height);

    if (!initializedRef.current && engineRef.current) {
      const size = engineRef.current.getDisplaySize();
      const startX = wa.width / 2 - size / 2;
      const startY = wa.height - size - 48;
      engineRef.current.setPosition(startX, startY);
      physicsRef.current?.setPosition(startX, startY);
      physicsRef.current?.setGroundY(wa.height - size - 8);
      initializedRef.current = true;
    }
  }, []);

  const handleTypingUpdate = useCallback((state: TypingState) => {
    typingRef.current = state;

    if (!state.isTyping) {
      engineRef.current?.setIrritationLevel(0);
      keyParticlesRef.current?.clear();
      lastKeyRef.current = '';
      return;
    }

    engineRef.current?.setIrritationLevel(state.irritationLevel);
    engineRef.current?.setTypingSpeed(state.keysPerSecond);
    engineRef.current?.pulseTypingFrame();

    if (state.lastKey && state.lastKey !== lastKeyRef.current) {
      lastKeyRef.current = state.lastKey;
      const pos = engineRef.current?.getPosition();
      const size = engineRef.current?.getDisplaySize() || 120;
      if (pos && keyParticlesRef.current) {
        keyParticlesRef.current.spawn(
          state.lastKey,
          cursorRef.current.x,
          cursorRef.current.y,
          pos.x + size / 2,
          pos.y + size * 0.4
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!canvasRef.current || !loaded) return;

    const engine = new SpriteEngine(canvasRef.current);
    const behavior = new BehaviorStateMachine(settings.behavior);
    const physics = new PhysicsEngine({ groundY: 800 });
    const eyeTracker = new EyeTracker();
    const keyParticles = new KeyParticleSystem();

    engineRef.current = engine;
    behaviorRef.current = behavior;
    physicsRef.current = physics;
    eyeTrackerRef.current = eyeTracker;
    keyParticlesRef.current = keyParticles;

    engine.setConfig({
      scale: settings.appearance.scale * 2.5,
      animationSpeed: settings.appearance.animationSpeed,
      opacity: settings.appearance.opacity,
    });
    engine.setSkin(settings.appearance.skin);

    engine.setExternalDraw((ctx) => {
      keyParticles.draw(ctx);
    });

    engine.setOverlay({
      draw: (ctx, x, y, size) => {
        const cx = x + size / 2;
        const cy = y + size / 2;
        const scale = settingsRef.current.appearance.scale * 2.5;
        drawAccessories(ctx, cx, cy, scale, settingsRef.current.appearance.accessories);

        if (engine.getState() === 'thinking') {
          const dotCount = (Math.floor(performance.now() / 400) % 3) + 1;
          ctx.fillStyle = '#444';
          ctx.font = `bold ${12 * scale}px sans-serif`;
          ctx.fillText('.'.repeat(dotCount), x + size * 0.65, y - 8);
        }
      },
    });

    window.deskpet?.getWorkArea?.().then(initWorkArea).catch(() => {
      initWorkArea({ width: window.innerWidth, height: window.innerHeight });
    });

    engine.setOnFrame((_ctx, dt) => {
      keyParticles.update(dt);

      const behaviorMachine = behaviorRef.current!;
      const physicsEngine = physicsRef.current!;
      const spriteEngine = engineRef.current!;
      const wa = workAreaRef.current;
      const petSize = spriteEngine.getDisplaySize();
      let pos = spriteEngine.getPosition();
      const typing = typingRef.current;

      spriteEngine.setIrritationLevel(typing.irritationLevel);

      if (physicsEngine.isDragging()) return;

      if (physicsEngine.isActive()) {
        const result = physicsEngine.update(dt);
        spriteEngine.setPosition(result.x, result.y);
        spriteEngine.setState(result.landed ? 'idle' : 'falling');
        if (result.landed) soundManager.play('jump');
        pos = { x: result.x, y: result.y };
      } else {
        const result = behaviorMachine.update(
          {
            cursor: cursorRef.current,
            typing,
            isIdle: isIdleRef.current,
            pomodoroPhase: pomodoroPhaseRef.current,
            isDragging: isDraggingRef.current,
            petX: pos.x,
            petY: pos.y,
            monitorWidth: wa.width,
            monitorHeight: wa.height,
            petSize,
          },
          dt
        );
        spriteEngine.setPosition(result.x, result.y);
        spriteEngine.setState(result.state);
        spriteEngine.setFacingRight(behaviorMachine.isFacingRight());
        pos = { x: result.x, y: result.y };
      }

      if (!typing.isTyping) {
        const eyes = eyeTrackerRef.current!.update(
          pos.x,
          pos.y,
          petSize,
          cursorRef.current.x,
          cursorRef.current.y,
          spriteEngine.isFacingRight()
        );
        spriteEngine.setEyePupilOffset(eyes.left, eyes.right);
      } else {
        spriteEngine.setEyePupilOffset({ x: 0, y: 1 }, { x: 0, y: 1 });
      }

      const bounds = spriteEngine.getHitBounds();
      const overPet =
        cursorRef.current.x >= bounds.x &&
        cursorRef.current.x <= bounds.x + bounds.width &&
        cursorRef.current.y >= bounds.y &&
        cursorRef.current.y <= bounds.y + bounds.height;

      if (overPet !== isOverPetRef.current) {
        isOverPetRef.current = overPet;
        window.deskpet?.setIgnoreMouse(!overPet, true);
      }

      if (bubbleRef.current) {
        bubbleRef.current.style.left = `${pos.x}px`;
        bubbleRef.current.style.top = `${pos.y}px`;
      }
    });

    engine.start();
    return () => {
      engine.destroy();
      behavior.destroy();
    };
  }, [loaded, initWorkArea]);

  useEffect(() => {
    if (!engineRef.current || !behaviorRef.current) return;
    engineRef.current.setConfig({
      scale: settings.appearance.scale * 2.5,
      animationSpeed: settings.appearance.animationSpeed,
      opacity: settings.appearance.opacity,
    });
    engineRef.current.setSkin(settings.appearance.skin);
    behaviorRef.current.updateConfig(settings.behavior);
    soundManager.setVolume(settings.sound.volume);
    soundManager.setMuted(settings.sound.mute);
    soundManager.setEnabled(settings.sound.enabled);
  }, [settings]);

  useEffect(() => {
    if (!window.deskpet) return;

    const toLocal = (screenX: number, screenY: number) => ({
      x: screenX - workAreaRef.current.x,
      y: screenY - workAreaRef.current.y,
    });

    const unsubs = [
      window.deskpet.onCursorMove((cursor) => {
        const local = toLocal(cursor.screenX, cursor.screenY);
        cursorRef.current = { ...cursor, ...local };
      }),
      window.deskpet.onTyping(handleTypingUpdate),
      window.deskpet.onIdleChange((idle) => {
        isIdleRef.current = idle;
        if (idle) soundManager.play('sleep');
      }),
      window.deskpet.onClick((type) => {
        behaviorRef.current?.reactToClick(type);
        if (type === 'double') soundManager.play('purr');
        if (type === 'single') soundManager.play('meow');
        if (type === 'rapid') soundManager.play('angry');
      }),
      window.deskpet.onAiState((state) => behaviorRef.current?.reactToAi(state)),
      window.deskpet.onSpeechBubble((msg, emoji) => showSpeech(msg, emoji)),
      window.deskpet.onReminderTrigger((reminder: Reminder) => {
        const wa = workAreaRef.current;
        const size = engineRef.current?.getDisplaySize() || 120;
        const center = { x: wa.width / 2 - size / 2, y: wa.height / 2 - size / 2 };
        engineRef.current?.setPosition(center.x, center.y);
        showSpeech(reminder.message, reminder.emoji);
        soundManager.play('meow');
      }),
      window.deskpet.onPomodoroChange((state) => { pomodoroPhaseRef.current = state.phase; }),
      window.deskpet.onMonitorsChange((monitors) => {
        const primary = monitors.find((m) => m.isPrimary) || monitors[0];
        if (primary) initWorkArea(primary.workArea);
      }),
      window.deskpet.onWorkAreaChange?.((wa) => initWorkArea(wa)),
    ];

    window.deskpet.getMonitors().then((monitors) => {
      const primary = monitors.find((m) => m.isPrimary) || monitors[0];
      if (primary) initWorkArea(primary.workArea);
    });

    window.deskpet.getCursor().then((cursor) => {
      const local = toLocal(cursor.screenX, cursor.screenY);
      cursorRef.current = { ...cursor, ...local };
    });

    return () => unsubs.forEach((fn) => fn?.());
  }, [showSpeech, initWorkArea, handleTypingUpdate]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const bounds = engineRef.current?.getHitBounds();
    if (!bounds) return;
    if (
      e.clientX < bounds.x || e.clientX > bounds.x + bounds.width ||
      e.clientY < bounds.y || e.clientY > bounds.y + bounds.height
    ) return;

    window.deskpet?.registerClick();
    isDraggingRef.current = true;
    window.deskpet?.setIgnoreMouse(false);
    physicsRef.current?.startDrag(e.clientX, e.clientY);
    engineRef.current?.setState('dragging');
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    physicsRef.current?.updateDrag(e.clientX, e.clientY);
    const p = physicsRef.current?.getPosition();
    if (p) engineRef.current?.setPosition(p.x, p.y);
  }, []);

  const handleMouseUp = useCallback(() => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    physicsRef.current?.endDrag();
    window.deskpet?.setIgnoreMouse(true, true);
    isOverPetRef.current = false;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      window.deskpet?.registerKeyPress(key);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div
      style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100%', height: '100%', imageRendering: 'pixelated' }}
      />
      <div ref={bubbleRef} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <SpeechBubble
          message={speech.message}
          emoji={speech.emoji}
          visible={speech.visible}
          onHide={hideSpeech}
        />
      </div>
    </div>
  );
};
