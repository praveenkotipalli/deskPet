import { DeskPetAPI } from '../../electron/preload';

declare global {
  interface Window {
    deskpet: DeskPetAPI;
  }
}

export {};
