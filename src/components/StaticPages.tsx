import type { TranslationCopy } from '../i18n/translations.ts';
import { KitButton, KitCard } from './ui-kit/AdaptiveUI.tsx';

type StaticPageProps = {
  copy: TranslationCopy;
  onBackHome: () => void;
};

export function AboutView({ copy, onBackHome }: StaticPageProps) {
  return (
    <main className="flex-1">
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-8 sm:py-20">
        <KitButton
          variant="raw"
          onClick={onBackHome}
          className="cursor-pointer px-0 text-sm font-medium text-[var(--text-secondary)] underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline"
        >
          {copy.pages.backHome}
        </KitButton>

        <h1 className="font-display mt-6 text-balance text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-5xl">
          {copy.pages.aboutTitle}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--text-secondary)]">
          {copy.pages.aboutLead}
        </p>

        <div className="mt-8 space-y-5 border-t border-[var(--border-hairline)] pt-8 text-base leading-relaxed text-[var(--text-primary)]">
          <p>{copy.pages.aboutBody1}</p>
          <p>{copy.pages.aboutBody2}</p>
        </div>

        <section className="mt-12 border-t border-[var(--border-hairline)] pt-8">
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {copy.pages.aboutPrinciplesTitle}
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {copy.pages.aboutPrinciples.map((item, idx) => (
              <KitCard key={item.title} className="space-y-2 p-4">
                <div className="font-mono-tabular text-xs text-[var(--accent)]">
                  0{idx + 1}.
                </div>
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.body}
                </p>
              </KitCard>
            ))}
          </div>
        </section>
      </article>
    </main>
  );
}

export function PrivacyView({ copy, onBackHome }: StaticPageProps) {
  return (
    <main className="flex-1">
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-8 sm:py-20">
        <KitButton
          variant="raw"
          onClick={onBackHome}
          className="cursor-pointer px-0 text-sm font-medium text-[var(--text-secondary)] underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline"
        >
          {copy.pages.backHome}
        </KitButton>

        <h1 className="font-display mt-6 text-balance text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-5xl">
          {copy.pages.privacyTitle}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--text-secondary)]">
          {copy.pages.privacyLead}
        </p>

        <div className="mt-10 space-y-8 border-t border-[var(--border-hairline)] pt-8">
          {copy.pages.privacySections.map((section) => (
            <section key={section.title} className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {section.title}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}

export function ImprintView({ copy, onBackHome }: StaticPageProps) {
  return (
    <main className="flex-1">
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-8 sm:py-20">
        <KitButton
          variant="raw"
          onClick={onBackHome}
          className="cursor-pointer px-0 text-sm font-medium text-[var(--text-secondary)] underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)] hover:underline"
        >
          {copy.pages.backHome}
        </KitButton>

        <h1 className="font-display mt-6 text-balance text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-5xl">
          {copy.pages.imprintTitle}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--text-secondary)]">
          {copy.pages.imprintLead}
        </p>

        <dl className="mt-10 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
          {copy.pages.imprintSections.map((entry) => (
            <div
              key={entry.label}
              className="grid gap-1 py-4 sm:grid-cols-[180px_1fr] sm:gap-6"
            >
              <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                {entry.label}
              </dt>
              <dd className="text-sm text-[var(--text-primary)] sm:text-base">
                {entry.value}
              </dd>
            </div>
          ))}
        </dl>
      </article>
    </main>
  );
}
