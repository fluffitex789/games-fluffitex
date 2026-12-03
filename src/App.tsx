/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { AppView } from './components/AppTypes.ts';
import { Footer } from './components/Footer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { LanguageGuessGame } from './components/LanguageGuessGame.tsx';
import { SettingsDialog } from './components/SettingsDialog.tsx';
import { AboutView, ImprintView, PrivacyView } from './components/StaticPages.tsx';
import { TopNav } from './components/TopNav.tsx';
import { KitTooltipProvider } from './components/ui-kit/AdaptiveUI.tsx';
import { UiKitProvider } from './components/ui-kit/UiKitContext.tsx';
import { WordleGame } from './components/WordleGame.tsx';
import { WorldPinGame } from './components/WorldPinGame.tsx';
import type { GameDefinition, LanguageGuessProgress } from './engine/gameTypes.ts';
import { DEFAULT_PROGRESS, parseStoredProgress } from './engine/languageGuessEngine.ts';
import { type UiKitMode, useSettings } from './hooks/useSettings.ts';
import { TRANSLATIONS } from './i18n/translations.ts';
import { playUiClick } from './services/soundEffects.ts';

const PROGRESS_STORAGE_KEY = 'fluffitex_language_guess_progress_v1';

function loadProgress(): LanguageGuessProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  return parseStoredProgress(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
}

function getInitialRoute(): { view: AppView; autostart: boolean } {
  if (typeof window === 'undefined') return { view: 'home', autostart: false };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const gameParam = params.get('game');
  if (gameParam === 'world-pin') {
    return { view: 'world-pin', autostart };
  }
  if (gameParam === 'wordle') {
    return { view: 'wordle', autostart };
  }
  if (autostart || gameParam === 'language-guess') {
    return { view: 'language-guess', autostart };
  }
  const viewParam = params.get('view');
  if (viewParam === 'about' || viewParam === 'privacy' || viewParam === 'imprint') {
    return { view: viewParam, autostart: false };
  }
  return { view: 'home', autostart: false };
}

export default function App() {
  const initialRoute = getInitialRoute();
  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [autostartGame, setAutostartGame] = useState<boolean>(initialRoute.autostart);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [progress, setProgress] = useState<LanguageGuessProgress>(loadProgress);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [wordleTypingActive, setWordleTypingActive] = useState(false);
  const [uiSwitchBanner, setUiSwitchBanner] = useState<UiKitMode | null>(null);

  const { settings, updateSettings, toggleUiKit } = useSettings();
  const copy = TRANSLATIONS[settings.locale];
  const gamesSectionRef = useRef<HTMLElement | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const isDarkTheme =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const onQuotaExceeded = () => {
      setMapsQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage errors
    }
  }, [progress]);

  const showSwitchBanner = useCallback((mode: UiKitMode) => {
    setUiSwitchBanner(mode);
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setUiSwitchBanner(null);
      bannerTimerRef.current = null;
    }, 1900);
  }, []);

  const handleToggleUiKit = useCallback((): UiKitMode => {
    playUiClick(settings.soundEnabled);
    const nextUi = toggleUiKit();
    showSwitchBanner(nextUi);
    return nextUi;
  }, [settings.soundEnabled, toggleUiKit, showSwitchBanner]);

  const handleUpdateSettings = useCallback(
    (patch: Parameters<typeof updateSettings>[0]) => {
      updateSettings(patch);
      if (patch.uiKit && patch.uiKit !== settings.uiKit) {
        showSwitchBanner(patch.uiKit);
      }
    },
    [updateSettings, settings.uiKit, showSwitchBanner],
  );

  // Global 'T' shortcut (or Shift+T while actively typing in Wordle) switches Base UI <-> shadcn/ui smoothly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key.toUpperCase() !== 'T') return;

      // Reserve plain 'T' for typing letters inside active Wordle solo gameplay
      if (activeView === 'wordle' && wordleTypingActive && !e.shiftKey) {
        return;
      }

      e.preventDefault();
      handleToggleUiKit();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, wordleTypingActive, handleToggleUiKit]);

  const navigateTo = useCallback(
    (view: AppView) => {
      playUiClick(settings.soundEnabled);
      setAutostartGame(false);
      setActiveView(view);
      window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
    },
    [settings.reducedMotion, settings.soundEnabled],
  );

  const scrollToGames = useCallback(() => {
    gamesSectionRef.current?.scrollIntoView({
      behavior: settings.reducedMotion ? 'auto' : 'smooth',
    });
  }, [settings.reducedMotion]);

  const handleLaunchGame = useCallback(
    (gameId: GameDefinition['id']) => {
      if (gameId === 'language-guess') {
        navigateTo('language-guess');
      } else if (gameId === 'world-pin') {
        navigateTo('world-pin');
      } else if (gameId === 'wordle') {
        navigateTo('wordle');
      }
    },
    [navigateTo],
  );

  const handleResetProgress = useCallback(() => {
    setProgress({ ...DEFAULT_PROGRESS });
    try {
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <UiKitProvider
      value={{
        uiKit: settings.uiKit,
        toggleUiKit: handleToggleUiKit,
        setUiKit: (uiKit) => handleUpdateSettings({ uiKit }),
      }}
    >
      <KitTooltipProvider>
        <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
          {mapsQuotaExceeded && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
              <span>
                Google Maps Platform quota reached. If you are the app owner, visit{' '}
                <a
                  href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-amber-950 hover:text-amber-800"
                >
                  maps developer site
                </a>{' '}
                for instructions to update your account.
              </span>
            </div>
          )}

          <TopNav
            copy={copy}
            activeView={activeView}
            onNavigate={navigateTo}
            onScrollToGames={scrollToGames}
            onToggleUiKit={handleToggleUiKit}
            onOpenSettings={() => {
              playUiClick(settings.soundEnabled);
              setSettingsOpen(true);
            }}
          />

          {activeView === 'home' && (
            <HomeView
              copy={copy}
              locale={settings.locale}
              gamesSectionRef={gamesSectionRef}
              onLaunchGame={handleLaunchGame}
              onScrollToGames={scrollToGames}
            />
          )}

          {activeView === 'language-guess' && (
            <LanguageGuessGame
              copy={copy}
              locale={settings.locale}
              soundEnabled={settings.soundEnabled}
              progress={progress}
              onUpdateProgress={setProgress}
              onBackToGames={() => {
                navigateTo('home');
                setTimeout(scrollToGames, 60);
              }}
              autostart={autostartGame}
            />
          )}

          {activeView === 'world-pin' && (
            <WorldPinGame
              copy={copy}
              locale={settings.locale}
              soundEnabled={settings.soundEnabled}
              isDarkTheme={isDarkTheme}
              onBackToGames={() => {
                navigateTo('home');
                setTimeout(scrollToGames, 60);
              }}
              autostart={autostartGame}
            />
          )}

          {activeView === 'wordle' && (
            <WordleGame
              copy={copy}
              locale={settings.locale}
              soundEnabled={settings.soundEnabled}
              onBackToGames={() => {
                navigateTo('home');
                setTimeout(scrollToGames, 60);
              }}
              autostart={autostartGame}
              onActiveTypingChange={setWordleTypingActive}
            />
          )}

          {activeView === 'about' && (
            <AboutView copy={copy} onBackHome={() => navigateTo('home')} />
          )}

          {activeView === 'privacy' && (
            <PrivacyView copy={copy} onBackHome={() => navigateTo('home')} />
          )}

          {activeView === 'imprint' && (
            <ImprintView copy={copy} onBackHome={() => navigateTo('home')} />
          )}

          <Footer
            copy={copy}
            onNavigate={navigateTo}
            onScrollToGames={scrollToGames}
          />

          <SettingsDialog
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetProgress={handleResetProgress}
            copy={copy}
          />

          {/* Floating UI Kit Switch Notification */}
          <AnimatePresence>
            {uiSwitchBanner && (
              <motion.div
                key={uiSwitchBanner}
                role="status"
                aria-live="polite"
                data-testid="ui-kit-toast"
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--text-primary)] px-4 py-2 font-mono-tabular text-xs font-semibold text-[var(--bg-canvas)] shadow-lg"
              >
                {uiSwitchBanner === 'shadcn'
                  ? copy.settings.uiSwitchedToShadcn
                  : copy.settings.uiSwitchedToBase}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </KitTooltipProvider>
    </UiKitProvider>
  );
}
