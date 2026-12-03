import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Locale } from '../i18n/translations.ts';

export type ThemePreference = 'light' | 'dark' | 'system';
export type UiKitMode = 'base-ui' | 'shadcn';

export type AppSettings = {
  theme: ThemePreference;
  soundEnabled: boolean;
  reducedMotion: boolean;
  locale: Locale;
  uiKit: UiKitMode;
};

const SETTINGS_STORAGE_KEY = 'fluffitex_games_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  soundEnabled: true,
  reducedMotion: false,
  locale: 'en',
  uiKit: 'base-ui',
};

function detectDefaultLocale(): Locale {
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('de')) {
    return 'de';
  }
  return 'en';
}

function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS, locale: detectDefaultLocale() };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme:
        parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
          ? parsed.theme
          : 'system',
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : false,
      locale: parsed.locale === 'de' || parsed.locale === 'en' ? parsed.locale : 'en',
      uiKit: parsed.uiKit === 'shadcn' || parsed.uiKit === 'base-ui' ? parsed.uiKit : 'base-ui',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function applyUiKitTransition(nextUi: UiKitMode, reducedMotion: boolean, commit: () => void) {
  const root = document.documentElement;
  root.setAttribute('data-ui-transitioning', 'true');

  const finishFlag = () => {
    window.setTimeout(() => {
      root.removeAttribute('data-ui-transitioning');
    }, 520);
  };

  const docWithTransition = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (!reducedMotion && typeof docWithTransition.startViewTransition === 'function') {
    const vt = docWithTransition.startViewTransition(() => {
      flushSync(() => {
        root.setAttribute('data-ui', nextUi);
        commit();
      });
    });
    vt.finished.finally(finishFlag);
    return;
  }

  root.setAttribute('data-ui', nextUi);
  commit();
  finishFlag();
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', shouldBeDark);
      root.style.colorScheme = shouldBeDark ? 'dark' : 'light';
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');
    root.setAttribute('data-ui', settings.uiKit);
    root.lang = settings.locale;
  }, [settings.reducedMotion, settings.locale, settings.uiKit]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      if (patch.uiKit && patch.uiKit !== settings.uiKit) {
        applyUiKitTransition(patch.uiKit, settings.reducedMotion, () => {
          setSettings((prev) => ({ ...prev, ...patch }));
        });
        return;
      }
      setSettings((prev) => ({ ...prev, ...patch }));
    },
    [settings.uiKit, settings.reducedMotion],
  );

  const toggleUiKit = useCallback((): UiKitMode => {
    const nextUi: UiKitMode = settings.uiKit === 'base-ui' ? 'shadcn' : 'base-ui';
    applyUiKitTransition(nextUi, settings.reducedMotion, () => {
      setSettings((prev) => ({ ...prev, uiKit: nextUi }));
    });
    return nextUi;
  }, [settings.uiKit, settings.reducedMotion]);

  return {
    settings,
    updateSettings,
    toggleUiKit,
  };
}
