"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

// As long as the flash animation of the list row.
const FLASH_MS = 1800;

type AccessFlashContextValue = {
  // The release whose row lights up briefly, e.g. after granting it.
  flashId: string | null;
  flash: (id: string) => void;
};

const AccessFlashContext = createContext<AccessFlashContextValue>({ flashId: null, flash: () => {} });

// Around the overview: a granted release moves to another section after the refresh, so the
// flash cannot live in its row.
export function AccessFlashProvider({ children }: { children: ReactNode }) {
  const [flashId, setFlashId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = useCallback((id: string) => {
    clearTimeout(timer.current);
    setFlashId(id);
    timer.current = setTimeout(() => setFlashId(null), FLASH_MS);
  }, []);

  const value = useMemo(() => ({ flashId, flash }), [flashId, flash]);

  return <AccessFlashContext value={value}>{children}</AccessFlashContext>;
}

// Without the provider, e.g. on the detail page, nothing flashes.
export const useAccessFlash = () => useContext(AccessFlashContext);
