import { useState } from 'react';
import type { AppSettings, ThemePreference, UiKitMode } from '../hooks/useSettings.ts';
import type { Locale, TranslationCopy } from '../i18n/translations.ts';
import { KitButton, KitDialog, KitSegmentedGroup, KitSwitch } from './ui-kit/AdaptiveUI.tsx';

type SettingsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetProgress: () => void;
  copy: TranslationCopy;
};

export function SettingsDialog({
  open,
  onOpenChange,
  settings,
  onUpdateSettings,
  onResetProgress,
  copy,
}: SettingsDialogProps) {
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    onResetProgress();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2600);
  };

  return (
    <KitDialog
      open={open}
      onOpenChange={onOpenChange}
      title={copy.settings.title}
      description={copy.settings.description}
      closeLabel={copy.settings.close}
    >
      <div className="mt-6 space-y-5">
        {/* UI Component Kit (Base UI <-> shadcn/ui) */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
            {copy.settings.uiKitLabel}
          </span>
          <KitSegmentedGroup<UiKitMode>
            value={settings.uiKit}
            onValueChange={(next) => onUpdateSettings({ uiKit: next })}
            options={[
              { value: 'base-ui', label: copy.settings.uiKitBaseUi },
              { value: 'shadcn', label: copy.settings.uiKitShadcn },
            ]}
          />
          <p className="text-[11px] text-[var(--text-secondary)]">{copy.settings.uiKitHint}</p>
        </div>

        {/* Appearance / Theme */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
            {copy.settings.themeLabel}
          </span>
          <KitSegmentedGroup<ThemePreference>
            value={settings.theme}
            onValueChange={(next) => onUpdateSettings({ theme: next })}
            options={[
              { value: 'light', label: copy.settings.themeLight },
              { value: 'dark', label: copy.settings.themeDark },
              { value: 'system', label: copy.settings.themeSystem },
            ]}
          />
        </div>

        {/* Website Language */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
            {copy.settings.languageLabel}
          </span>
          <KitSegmentedGroup<Locale>
            value={settings.locale}
            onValueChange={(next) => onUpdateSettings({ locale: next })}
            options={[
              { value: 'en', label: copy.settings.languageEn },
              { value: 'de', label: copy.settings.languageDe },
            ]}
          />
        </div>

        {/* Sound Toggle */}
        <div className="flex items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-5">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              {copy.settings.soundLabel}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {copy.settings.soundHint}
            </div>
          </div>
          <KitSwitch
            checked={settings.soundEnabled}
            onCheckedChange={(checked) => onUpdateSettings({ soundEnabled: checked })}
            aria-label={copy.settings.soundLabel}
          />
        </div>

        {/* Reduce Motion Toggle */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              {copy.settings.motionLabel}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {copy.settings.motionHint}
            </div>
          </div>
          <KitSwitch
            checked={settings.reducedMotion}
            onCheckedChange={(checked) => onUpdateSettings({ reducedMotion: checked })}
            aria-label={copy.settings.motionLabel}
          />
        </div>

        {/* Reset Local Progress */}
        <div className="flex items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-5">
          <KitButton
            variant="raw"
            onClick={handleReset}
            className="cursor-pointer px-0 text-xs font-medium text-[var(--text-secondary)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--accent)]"
          >
            {resetDone ? copy.settings.resetStatsConfirm : copy.settings.resetStats}
          </KitButton>
          <KitButton
            variant="primary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {copy.settings.close}
          </KitButton>
        </div>
      </div>
    </KitDialog>
  );
}
