"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/Button";
import { getRowKey } from "@/modules/TicketPicker/tickets";
import type { TicketAccess } from "./access";
import { grantAccess, revokeAccess } from "./api";
import styles from "./TicketAccessActions.module.css";
import { notifyAccessChanged } from "./usePendingAccessCount";

const TYPE_LABELS = { helpdesk: "helpdesk ticket", project: "project task" } as const;

export type TicketAccessActionsProps = {
  access: TicketAccess;
};

// Grant (one button per matching ticket if the number is ambiguous), reject or
// revoke; the server page renders again afterwards, so lists and dates stay right.
export function TicketAccessActions({ access }: TicketAccessActionsProps) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<unknown>) {
    setIsBusy(true);
    setMessage("");

    try {
      await action();
      router.refresh();
      notifyAccessChanged();
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "The action failed.");
    } finally {
      setIsBusy(false);
    }
  }

  if (access.status === "revoked") {
    return null;
  }

  const isAmbiguous = access.candidates.length > 1;

  return (
    <div className={styles["ticket-access-actions"]}>
      <Button.Group>
        {access.status === "pending" &&
          (isAmbiguous ? (
            access.candidates.map((candidate) => (
              <Button
                key={getRowKey(candidate)}
                disabled={isBusy}
                onClick={() => void run(() => grantAccess(access.id, getRowKey(candidate)))}
              >
                Grant {TYPE_LABELS[candidate.type]}
              </Button>
            ))
          ) : (
            <Button disabled={isBusy} onClick={() => void run(() => grantAccess(access.id))}>
              Grant
            </Button>
          ))}
        <Button disabled={isBusy} onClick={() => void run(() => revokeAccess(access.id))}>
          {access.status === "pending" ? "Reject" : "Revoke"}
        </Button>
      </Button.Group>
      {message && (
        <p className={styles["ticket-access-actions__message"]} role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
