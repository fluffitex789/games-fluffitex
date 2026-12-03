import { ArrowRight } from 'lucide-react';
import { PLATFORM_GAMES, type GameDefinition } from '../engine/gameTypes.ts';
import type { Locale, TranslationCopy } from '../i18n/translations.ts';
import { GameArtwork, HeroEditorialComposition } from './GameArtwork.tsx';
import { KitBadge, KitButton, KitCard, KitTooltip } from './ui-kit/AdaptiveUI.tsx';

type HomeViewProps = {
  copy: TranslationCopy;
  locale: Locale;
  gamesSectionRef: React.RefObject<HTMLElement | null>;
  onLaunchGame: (gameId: GameDefinition['id']) => void;
  onScrollToGames: () => void;
};

export function HomeView({
  copy,
  locale,
  gamesSectionRef,
  onLaunchGame,
  onScrollToGames,
}: HomeViewProps) {
  const availableGames = PLATFORM_GAMES.filter((g) => g.status === 'available');
  const upcomingGames = PLATFORM_GAMES.filter((g) => g.status === 'coming_soon');

  const getPoweredByLabel = (gameId: GameDefinition['id']) => {
    if (gameId === 'language-guess') return copy.languageGuess.poweredBy;
    if (gameId === 'world-pin') return copy.worldPin.poweredBy;
    return copy.wordle.poweredBy;
  };

  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.25fr_0.85fr]">
          <div className="max-w-2xl">
            <p className="font-mono-tabular text-xs font-medium tracking-[0.14em] text-[var(--text-secondary)]">
              {copy.hero.eyebrow}
            </p>
            <h1 className="font-display mt-4 text-balance text-[clamp(2.6rem,5.5vw,4.5rem)] font-bold leading-[1.03] tracking-[-0.03em] text-[var(--text-primary)]">
              {copy.hero.headline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {copy.hero.description}
            </p>
            <div className="mt-8">
              <KitButton
                variant="primary"
                size="lg"
                onClick={onScrollToGames}
                className="px-5 py-3 transition-transform duration-150 hover:-translate-y-0.5"
              >
                {copy.hero.cta}
              </KitButton>
            </div>
          </div>

          <HeroEditorialComposition />
        </div>
      </section>

      {/* Games Section */}
      <section
        id="games"
        ref={gamesSectionRef}
        className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-24">
          <div className="max-w-xl">
            <h2 className="font-display text-balance text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-4xl">
              {copy.gamesSection.heading}
            </h2>
            <p className="mt-2 text-base text-[var(--text-secondary)]">
              {copy.gamesSection.subheading}
            </p>
          </div>

          {/* Individualized Editorial Grid */}
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
            {availableGames.map((game) => (
              <KitCard
                as="article"
                key={game.id}
                data-game-card={game.id}
                className="group flex flex-col justify-between p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--text-primary)]/40 md:col-span-1 lg:col-span-4 lg:p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-medium tracking-[0.08em]">
                    <span className="font-mono-tabular text-[var(--text-secondary)]">
                      GAME {game.index}
                    </span>
                    <KitBadge variant="accent">{copy.gamesSection.available}</KitBadge>
                  </div>

                  <h3 className="font-display mt-3 text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    {game.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {locale === 'de' ? game.descriptionDe : game.descriptionEn}
                  </p>

                  <div className="mt-6">
                    <GameArtwork gameId={game.id} />
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-5">
                  <span className="truncate text-xs text-[var(--text-secondary)]">
                    {getPoweredByLabel(game.id)}
                  </span>
                  <KitButton
                    variant="accent"
                    size="default"
                    onClick={() => onLaunchGame(game.id)}
                    className="shrink-0 px-4 py-2"
                  >
                    <span>{copy.gamesSection.playNow}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </KitButton>
                </div>
              </KitCard>
            ))}

            {/* Games 04 - 07: Four distinct upcoming cards across bottom row */}
            {upcomingGames.map((game) => (
              <UpcomingGameCard
                key={game.id}
                game={game}
                locale={locale}
                comingSoonLabel={copy.gamesSection.comingSoon}
                colSpanClass="lg:col-span-3"
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

function UpcomingGameCard({
  game,
  locale,
  comingSoonLabel,
  colSpanClass,
}: {
  game: GameDefinition;
  locale: Locale;
  comingSoonLabel: string;
  colSpanClass: string;
}) {
  return (
    <KitTooltip content={comingSoonLabel}>
      <KitCard
        as="article"
        aria-disabled="true"
        className={`flex flex-col justify-between p-6 opacity-90 transition-colors duration-150 hover:border-[var(--text-secondary)]/45 ${colSpanClass}`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-medium tracking-[0.08em] text-[var(--text-secondary)]">
            <span className="font-mono-tabular">GAME {game.index}</span>
            <KitBadge variant="secondary">{comingSoonLabel}</KitBadge>
          </div>

          <h3 className="font-display mt-3 text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            {game.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {locale === 'de' ? game.descriptionDe : game.descriptionEn}
          </p>
        </div>

        <div className="mt-6">
          <GameArtwork gameId={game.id} />
        </div>
      </KitCard>
    </KitTooltip>
  );
}
