/**
 * App - Root component routing between pet overlay and settings window.
 */
import React, { useEffect } from 'react';
import { PetCanvas } from './components/PetCanvas';
import { SettingsPanel } from './components/SettingsPanel';
import { useSettingsStore } from './stores/settingsStore';

const App: React.FC = () => {
  const { load } = useSettingsStore();
  const isSettings = window.location.hash === '#/settings';

  useEffect(() => {
    load();
  }, [load]);

  if (isSettings) {
    return <SettingsPanel />;
  }

  return <PetCanvas />;
};

export default App;
