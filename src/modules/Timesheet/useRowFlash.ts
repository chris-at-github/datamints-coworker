import { useEffect, useRef, useState } from "react";

// As long as the flash animation of the row.
const FLASH_MS = 1800;

// Rows that light up briefly, e.g. after a review or transfer.
export function useRowFlash() {
  const [flashIds, setFlashIds] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;

    return () => pending.forEach(clearTimeout);
  }, []);

  function flash(ids: string[]) {
    if (ids.length === 0) {
      return;
    }

    setFlashIds((current) => new Set([...current, ...ids]));

    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setFlashIds((current) => new Set([...current].filter((id) => !ids.includes(id))));
    }, FLASH_MS);

    timers.current.add(timer);
  }

  return { flashIds, flash };
}
