"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { TicketAccess } from "./access";
import { grantAccess, revokeAccess } from "./api";

// The action that runs, so its button shows the spinner; all buttons of the release are disabled meanwhile.
export type AccessAction = "grant" | "reject" | "revoke";

// Grant, reject or revoke a release; the server page renders again afterwards,
// so lists and dates stay right. A failure keeps its message until the next action.
export function useAccessActions(access: TicketAccess) {
  const router = useRouter();
  const [busy, setBusy] = useState<AccessAction | null>(null);
  const [error, setError] = useState("");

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
    // The candidate key is only needed if the number matched several tickets.
    grant: (candidateKey?: string) => run("grant", () => grantAccess(access.id, candidateKey)),
    reject: () => run("reject", () => revokeAccess(access.id)),
    revoke: () => run("revoke", () => revokeAccess(access.id)),
  };
}
