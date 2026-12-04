"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { TicketAccess } from "./access";
import { grantAccess, revokeAccess } from "./api";

// The action that runs, so its button shows the spinner; all buttons of the release are disabled meanwhile.
export type AccessAction = "grant" | "reject" | "revoke";

// How long "Revoke?" waits for the confirming click.
const CONFIRM_MS = 3000;

// Grant, reject or revoke a release; the server page renders again afterwards,
// so lists and dates stay right. A failure keeps its message until the next action.
export function useAccessActions(access: TicketAccess) {
  const router = useRouter();
  const [busy, setBusy] = useState<AccessAction | null>(null);
  const [error, setError] = useState("");
  // The chosen candidate of an ambiguous number.
  const [choice, setChoice] = useState<string | null>(null);
  // Revoke asks once inline ("Revoke?"); without a second click it resets.
  const [isConfirming, setIsConfirming] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(confirmTimer.current), []);

  function revoke() {
    clearTimeout(confirmTimer.current);

    if (!isConfirming) {
      setIsConfirming(true);
      confirmTimer.current = setTimeout(() => setIsConfirming(false), CONFIRM_MS);

      return;
    }

    setIsConfirming(false);
    void run("revoke", () => revokeAccess(access.id));
  }

  async function run(action: AccessAction, request: () => Promise<unknown>) {
    setBusy(action);
    setError("");

    try {
      await request();
      router.refresh();
    } catch (actionError) {
      console.error(actionError);
      setError(actionError instanceof Error ? actionError.message : "The action failed.");
    } finally {
      setBusy(null);
    }
  }

  return {
    busy,
    error,
    choice,
    choose: setChoice,
    // An ambiguous number grants the chosen candidate.
    grant: () => run("grant", () => grantAccess(access.id, choice ?? undefined)),
    reject: () => run("reject", () => revokeAccess(access.id)),
    isConfirming,
    // The first call asks for confirmation, the second within CONFIRM_MS revokes.
    revoke,
  };
}
