import { SlidersHorizontal } from 'lucide-react';
import type { TranslationCopy } from '../i18n/translations.ts';
import type { AppView } from './AppTypes.ts';
import { KitButton } from './ui-kit/AdaptiveUI.tsx';
import { useUiKit } from './ui-kit/UiKitContext.tsx';

type TopNavProps = {
  copy: TranslationCopy;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onScrollToGames: () => void;
  onOpenSettings: () => void;
  onToggleUiKit: () => void;
};

export function TopNav({
  copy,
  activeView,
  onNavigate,
  onScrollToGames,
  onOpenSettings,
  onToggleUiKit,
}: TopNavProps) {
  const { uiKit } = useUiKit();

  const handleGamesClick = () => {
    if (activeView !== 'home') {
      onNavigate('home');
      setTimeout(onScrollToGames, 60);
    } else {
      onScrollToGames();
    }
  };

  return (
    <header className="w-full border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-6 sm:px-8 sm:py-4">
        <KitButton
          variant="raw"
          onClick={() => onNavigate('home')}
          className="font-display cursor-pointer whitespace-nowrap shrink-0 px-0 text-xs font-bold tracking-[0.04em] text-[var(--text-primary)] transition-opacity duration-150 hover:opacity-75 sm:text-base sm:tracking-[0.06em]"
        >
          {copy.brand}
        </KitButton>

        <nav
          aria-label="Primary navigation"
          className="flex min-w-0 items-center gap-1.5 sm:gap-5"
        >
          <KitButton
            variant="raw"
            onClick={handleGamesClick}
            className="cursor-pointer whitespace-nowrap shrink-0 px-1.5 py-1 text-xs font-medium text-[var(--text-secondary)] underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline sm:text-sm"
          >
            {copy.nav.games}
          </KitButton>
          <KitButton
            variant="raw"
            onClick={() => onNavigate('about')}
            className={`cursor-pointer whitespace-nowrap shrink-0 px-1.5 py-1 text-xs font-medium underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline sm:text-sm ${
              activeView === 'about'
                ? 'text-[var(--text-primary)] underline'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {copy.nav.about}
          </KitButton>

          <KitButton
            variant="secondary"
            size="sm"
            data-testid="ui-kit-toggle"
            onClick={onToggleUiKit}
            title={copy.settings.uiKitHint}
            className="whitespace-nowrap shrink-0 px-2 py-1 text-[11px] font-medium sm:px-2.5 sm:text-xs"
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
            />
            <span className="sm:hidden">{uiKit === 'shadcn' ? 'shadcn' : 'Base'}</span>
            <span className="hidden sm:inline">
              {uiKit === 'shadcn' ? 'shadcn/ui' : 'Base UI'}
            </span>
            <kbd className="hidden rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1 py-0.2 font-mono-tabular text-[10px] font-semibold text-[var(--text-secondary)] sm:inline-block">
              T
            </kbd>
          </KitButton>

          <KitButton
            variant="outline"
            size="sm"
            aria-label={copy.nav.settings}
            onClick={onOpenSettings}
            className="whitespace-nowrap shrink-0 px-2 py-1 text-xs font-medium sm:px-3 sm:py-1.5 sm:text-sm"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 sm:hidden" />
            <span className="hidden min-[410px]:inline">{copy.nav.settings}</span>
          </KitButton>
        </nav>
      </div>
    </header>
  );
}
