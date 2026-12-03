import { createContext, useContext } from 'react';
import type { UiKitMode } from '../../hooks/useSettings.ts';

type UiKitContextValue = {
  uiKit: UiKitMode;
  toggleUiKit: () => UiKitMode;
  setUiKit: (mode: UiKitMode) => void;
};

const UiKitContext = createContext<UiKitContextValue>({
  uiKit: 'base-ui',
  toggleUiKit: () => 'shadcn',
  setUiKit: () => {},
});

export function UiKitProvider({
  value,
  children,
}: {
  value: UiKitContextValue;
  children: React.ReactNode;
}) {
  return <UiKitContext.Provider value={value}>{children}</UiKitContext.Provider>;
}

export function useUiKit() {
  return useContext(UiKitContext);
}
