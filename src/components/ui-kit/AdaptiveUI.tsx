import * as React from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Input as BaseInput } from '@base-ui/react/input';
import { Switch as BaseSwitch } from '@base-ui/react/switch';
import { Toggle as BaseToggle } from '@base-ui/react/toggle';
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { X } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Badge as ShadcnBadge } from '@/src/components/ui/badge';
import { Button as ShadcnButton } from '@/src/components/ui/button';
import { Card as ShadcnCard } from '@/src/components/ui/card';
import {
  Dialog as ShadcnDialog,
  DialogClose as ShadcnDialogClose,
  DialogContent as ShadcnDialogContent,
  DialogDescription as ShadcnDialogDescription,
  DialogHeader as ShadcnDialogHeader,
  DialogTitle as ShadcnDialogTitle,
} from '@/src/components/ui/dialog';
import { Input as ShadcnInput } from '@/src/components/ui/input';
import { Switch as ShadcnSwitch } from '@/src/components/ui/switch';
import {
  ToggleGroup as ShadcnToggleGroup,
  ToggleGroupItem as ShadcnToggleGroupItem,
} from '@/src/components/ui/toggle-group';
import {
  Tooltip as ShadcnTooltip,
  TooltipContent as ShadcnTooltipContent,
  TooltipProvider as ShadcnTooltipProvider,
  TooltipTrigger as ShadcnTooltipTrigger,
} from '@/src/components/ui/tooltip';
import { useUiKit } from './UiKitContext.tsx';

export function KitTooltipProvider({ children }: { children: React.ReactNode }) {
  return (
    <BaseTooltip.Provider delay={220}>
      <ShadcnTooltipProvider delayDuration={220}>{children}</ShadcnTooltipProvider>
    </BaseTooltip.Provider>
  );
}

type KitButtonVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'secondary' | 'raw';

type KitButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: KitButtonVariant;
  size?: 'default' | 'sm' | 'lg' | 'icon';
  'data-start'?: string;
};

export function KitButton({
  variant = 'raw',
  size = 'default',
  className,
  children,
  ...props
}: KitButtonProps) {
  const { uiKit } = useUiKit();

  if (uiKit === 'shadcn') {
    const mappedVariant =
      variant === 'accent' || variant === 'primary'
        ? 'default'
        : variant === 'outline'
          ? 'outline'
          : variant === 'secondary'
            ? 'secondary'
            : variant === 'ghost'
              ? 'ghost'
              : 'ghost';

    if (variant === 'raw') {
      return (
        <ShadcnButton
          variant="ghost"
          className={cn(
            'h-auto cursor-pointer rounded-[var(--ui-radius)] font-medium hover:bg-transparent',
            className,
          )}
          {...props}
        >
          {children}
        </ShadcnButton>
      );
    }

    return (
      <ShadcnButton
        variant={mappedVariant}
        size={size}
        className={cn('cursor-pointer', className)}
        {...props}
      >
        {children}
      </ShadcnButton>
    );
  }

  const baseVariantClasses: Record<KitButtonVariant, string> = {
    primary:
      'inline-flex items-center justify-center gap-2 rounded-[var(--ui-radius)] bg-[var(--text-primary)] px-4 py-2 text-sm font-semibold text-[var(--bg-canvas)] shadow-[var(--ui-surface-shadow)] transition-all duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45',
    accent:
      'inline-flex items-center justify-center gap-2 rounded-[var(--ui-radius)] bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.22)_inset,0_1px_2px_rgba(0,0,0,0.08)] transition-all duration-150 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45',
    outline:
      'inline-flex items-center justify-center gap-2 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] shadow-[var(--ui-surface-shadow)] transition-colors duration-150 hover:border-[var(--text-primary)]/60 disabled:cursor-not-allowed disabled:opacity-45',
    secondary:
      'inline-flex items-center justify-center gap-2 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-surface)] disabled:cursor-not-allowed disabled:opacity-45',
    ghost:
      'inline-flex items-center justify-center gap-2 rounded-[var(--ui-radius)] px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45',
    raw: 'cursor-pointer',
  };

  return (
    <BaseButton
      data-kit="base-ui"
      className={cn('cursor-pointer', baseVariantClasses[variant], className)}
      {...props}
    >
      {children}
    </BaseButton>
  );
}

export function KitCard({
  as = 'div',
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section' | 'article';
}) {
  const { uiKit } = useUiKit();

  if (uiKit === 'shadcn') {
    if (as === 'div') {
      return (
        <ShadcnCard className={cn('gap-0 py-0', className)} {...props}>
          {children}
        </ShadcnCard>
      );
    }
    const Tag = as;
    return (
      <Tag
        data-slot="card"
        className={cn(
          'rounded-xl border border-border bg-card text-card-foreground shadow-sm',
          className,
        )}
        {...props}
      >
        {children}
      </Tag>
    );
  }

  const Tag = as;
  return (
    <Tag
      data-kit="base-ui"
      className={cn(
        'base-ui-surface border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function KitBadge({
  variant = 'outline',
  className,
  children,
}: {
  variant?: 'default' | 'secondary' | 'outline' | 'accent';
  className?: string;
  children: React.ReactNode;
}) {
  const { uiKit } = useUiKit();

  if (uiKit === 'shadcn') {
    return (
      <ShadcnBadge
        variant={
          variant === 'accent'
            ? 'default'
            : variant === 'secondary'
              ? 'secondary'
              : variant === 'default'
                ? 'default'
                : 'outline'
        }
        className={cn(className)}
      >
        {children}
      </ShadcnBadge>
    );
  }

  const baseStyles =
    variant === 'accent'
      ? 'border-[var(--accent)]/30 bg-[var(--accent)]/10 text-[var(--accent)]'
      : variant === 'default'
        ? 'border-transparent bg-[var(--text-primary)] text-[var(--bg-canvas)]'
        : variant === 'secondary'
          ? 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';

  return (
    <span
      data-kit="base-ui"
      className={cn(
        'font-mono-tabular inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em]',
        baseStyles,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function KitInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const { uiKit } = useUiKit();

  if (uiKit === 'shadcn') {
    return <ShadcnInput className={cn('bg-background', className)} {...props} />;
  }

  return (
    <BaseInput
      data-kit="base-ui"
      className={cn(
        'w-full rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)_inset] placeholder:text-[var(--text-secondary)] focus:border-[var(--ui-focus)] focus:outline-none',
        className,
      )}
      {...props}
    />
  );
}

export function KitSwitch({
  checked,
  onCheckedChange,
  'aria-label': ariaLabel,
  className,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  'aria-label': string;
  className?: string;
}) {
  const { uiKit } = useUiKit();

  if (uiKit === 'shadcn') {
    return (
      <ShadcnSwitch
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label={ariaLabel}
        className={cn('cursor-pointer', className)}
      />
    );
  }

  return (
    <BaseSwitch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)] transition-colors duration-150 data-[checked]:border-[var(--accent)] data-[checked]:bg-[var(--accent)]',
        className,
      )}
    >
      <BaseSwitch.Thumb className="h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform duration-150 data-[checked]:translate-x-5" />
    </BaseSwitch.Root>
  );
}

export function KitSegmentedGroup<T extends string>({
  value,
  onValueChange,
  options,
  className,
  itemClassName,
}: {
  value: T;
  onValueChange: (val: T) => void;
  options: Array<{ value: T; label: React.ReactNode; disabled?: boolean }>;
  className?: string;
  itemClassName?: string;
}) {
  const { uiKit } = useUiKit();

  if (uiKit === 'shadcn') {
    return (
      <ShadcnToggleGroup
        type="single"
        value={value}
        onValueChange={(next) => {
          if (next) onValueChange(next as T);
        }}
        className={cn(
          'inline-flex w-full rounded-lg border border-border bg-muted p-1 gap-1',
          className,
        )}
      >
        {options.map((opt) => (
          <ShadcnToggleGroupItem
            key={opt.value}
            value={opt.value}
            disabled={opt.disabled}
            className={cn(
              'flex-1 cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-xs',
              itemClassName,
            )}
          >
            {opt.label}
          </ShadcnToggleGroupItem>
        ))}
      </ShadcnToggleGroup>
    );
  }

  return (
    <BaseToggleGroup
      value={[value]}
      onValueChange={(next) => {
        const picked = next[0] as T | undefined;
        if (picked) onValueChange(picked);
      }}
      className={cn(
        'inline-flex w-full gap-1 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1',
        className,
      )}
    >
      {options.map((opt) => (
        <BaseToggle
          key={opt.value}
          value={opt.value}
          disabled={opt.disabled}
          className={cn(
            'flex-1 cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)] data-[pressed]:bg-[var(--bg-surface)] data-[pressed]:text-[var(--text-primary)] data-[pressed]:shadow-[var(--ui-surface-shadow)]',
            itemClassName,
          )}
        >
          {opt.label}
        </BaseToggle>
      ))}
    </BaseToggleGroup>
  );
}

export function KitTooltip({
  content,
  children,
}: {
  content: React.ReactNode;
  children: React.ReactElement;
}) {
  const { uiKit } = useUiKit();

  if (uiKit === 'shadcn') {
    return (
      <ShadcnTooltip>
        <ShadcnTooltipTrigger asChild>{children}</ShadcnTooltipTrigger>
        <ShadcnTooltipContent sideOffset={8}>{content}</ShadcnTooltipContent>
      </ShadcnTooltip>
    );
  }

  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner sideOffset={8}>
          <BaseTooltip.Popup className="z-50 rounded-md border border-[var(--border-hairline)] bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--bg-canvas)] shadow-md">
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

export function KitDialog({
  open,
  onOpenChange,
  title,
  description,
  closeLabel = 'Close',
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  closeLabel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { uiKit } = useUiKit();

  if (uiKit === 'shadcn') {
    return (
      <ShadcnDialog open={open} onOpenChange={onOpenChange}>
        <ShadcnDialogContent
          showCloseButton={false}
          className={cn('max-w-md border-border bg-background text-foreground', className)}
        >
          <div className="flex items-start justify-between gap-4">
            <ShadcnDialogHeader className="text-left">
              <ShadcnDialogTitle className="font-display text-xl font-semibold tracking-tight">
                {title}
              </ShadcnDialogTitle>
              {description && (
                <ShadcnDialogDescription>{description}</ShadcnDialogDescription>
              )}
            </ShadcnDialogHeader>
            <ShadcnDialogClose
              aria-label={closeLabel}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </ShadcnDialogClose>
          </div>
          {children}
        </ShadcnDialogContent>
      </ShadcnDialog>
    );
  }

  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
        <BaseDialog.Popup
          className={cn(
            'base-ui-surface fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-lg transition-all duration-150 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <BaseDialog.Title className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                {title}
              </BaseDialog.Title>
              {description && (
                <BaseDialog.Description className="mt-1 text-sm text-[var(--text-secondary)]">
                  {description}
                </BaseDialog.Description>
              )}
            </div>
            <BaseDialog.Close
              aria-label={closeLabel}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </BaseDialog.Close>
          </div>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
