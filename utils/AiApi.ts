/**
 * AiApi - Public API for controlling pet AI working animations.
 * Can be used from external scripts via the exposed window.deskpet bridge.
 */
export interface AiApiInterface {
  startThinking(): void;
  stopThinking(): void;
  success(): void;
  error(): void;
}

export function createAiApi(): AiApiInterface {
  return {
    startThinking: () => window.deskpet?.startThinking(),
    stopThinking: () => window.deskpet?.stopThinking(),
    success: () => window.deskpet?.success(),
    error: () => window.deskpet?.error(),
  };
}
