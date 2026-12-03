import type { TranslationCopy } from '../i18n/translations.ts';
import type { AppView } from './AppTypes.ts';
import { KitButton } from './ui-kit/AdaptiveUI.tsx';

type FooterProps = {
  copy: TranslationCopy;
  onNavigate: (view: AppView) => void;
  onScrollToGames: () => void;
};

export function Footer({ copy, onNavigate, onScrollToGames }: FooterProps) {
  const handleGames = () => {
    onNavigate('home');
    setTimeout(onScrollToGames, 60);
  };

  return (
    <footer className="mt-auto border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-8">
        <div className="space-y-1">
          <div className="font-display text-sm font-bold tracking-[0.06em] text-[var(--text-primary)]">
            {copy.brand}
          </div>
          <p className="text-sm text-[var(--text-secondary)]">{copy.footer.tagline}</p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--text-secondary)]"
        >
          <KitButton
            variant="raw"
            onClick={() => onNavigate('home')}
            className="cursor-pointer whitespace-nowrap px-0 py-1 underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline"
          >
            {copy.footer.home}
          </KitButton>
          <KitButton
            variant="raw"
            onClick={handleGames}
            className="cursor-pointer whitespace-nowrap px-0 py-1 underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline"
          >
            {copy.footer.games}
          </KitButton>
          <KitButton
            variant="raw"
            onClick={() => onNavigate('about')}
            className="cursor-pointer whitespace-nowrap px-0 py-1 underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline"
          >
            {copy.footer.about}
          </KitButton>
          <KitButton
            variant="raw"
            onClick={() => onNavigate('privacy')}
            className="cursor-pointer whitespace-nowrap px-0 py-1 underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline"
          >
            {copy.footer.privacy}
          </KitButton>
          <KitButton
            variant="raw"
            onClick={() => onNavigate('imprint')}
            className="cursor-pointer whitespace-nowrap px-0 py-1 underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline"
          >
            {copy.footer.imprint}
          </KitButton>
        </nav>
      </div>
    </footer>
  );
}
