'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

/**
 * Comfort & accessibility preferences. Stored in localStorage and applied as attributes
 * on <html> (see globals.css). An inline script in layout.tsx applies them before the
 * first paint so there is no flash of the wrong theme.
 */
export interface Preferences {
  theme: 'light' | 'dark' | 'system';
  text: 'md' | 'lg' | 'xl';
  font: 'default' | 'readable';
  contrast: boolean;
  motion: boolean; // true = reduce motion
  links: boolean; // true = underline links
}

export const DEFAULT_PREFS: Preferences = {
  theme: 'system',
  text: 'md',
  font: 'default',
  contrast: false,
  motion: false,
  links: false,
};

export const PREFS_KEY = 'lumea:prefs';

/** Same logic as the inline script — keep them in sync. */
export function applyPreferences(p: Preferences) {
  const el = document.documentElement;
  const dark = p.theme === 'dark' || (p.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  el.classList.toggle('dark', dark);
  el.dataset.text = p.text;
  el.dataset.font = p.font;
  el.dataset.contrast = p.contrast ? 'high' : 'normal';
  el.dataset.motion = p.motion ? 'reduce' : 'normal';
  el.dataset.links = p.links ? 'underline' : 'normal';
}

/** Runs in <head> before React loads. */
export const PREFS_SCRIPT = `(function(){try{var p=Object.assign(${JSON.stringify(DEFAULT_PREFS)},JSON.parse(localStorage.getItem('${PREFS_KEY}')||'{}'));var e=document.documentElement;var d=p.theme==='dark'||(p.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);if(d)e.classList.add('dark');e.dataset.text=p.text;e.dataset.font=p.font;e.dataset.contrast=p.contrast?'high':'normal';e.dataset.motion=p.motion?'reduce':'normal';e.dataset.links=p.links?'underline':'normal';}catch(_){}})();`;

interface PrefsValue {
  prefs: Preferences;
  setPref: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  reset: () => void;
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
}

const PrefsContext = createContext<PrefsValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    try {
      setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') });
    } catch {
      /* ignore */
    }
  }, []);

  // Follow the OS when theme is "system"
  useEffect(() => {
    if (prefs.theme !== 'system') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyPreferences(prefs);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [prefs]);

  const save = useCallback((next: Preferences) => {
    setPrefs(next);
    applyPreferences(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const value: PrefsValue = {
    prefs,
    setPref: (key, v) => save({ ...prefs, [key]: v }),
    reset: () => save(DEFAULT_PREFS),
    panelOpen,
    setPanelOpen,
  };

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePreferences must be used inside <PreferencesProvider>');
  return ctx;
}
