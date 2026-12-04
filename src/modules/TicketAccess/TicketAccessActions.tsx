"use client";

import { BanIcon, CheckIcon, PenLineIcon, XIcon } from "lucide-react";
import { Button } from "@/components/Button";
import { getRowKey } from "@/modules/TicketPicker/tickets";
import type { TicketAccess } from "./access";
import type { useAccessActions } from "./useAccessActions";

const TYPE_NAMES = { helpdesk: "helpdesk ticket", project: "project task" } as const;

export type TicketAccessActionsProps = {
  access: TicketAccess;
  actions: ReturnType<typeof useAccessActions>;
  // row: small buttons, icon only for reject and revoke; detail: buttons with text.
  context: "row" | "detail";
};

// Grant (the chosen ticket if the number is ambiguous), reject or revoke;
// a release with a draft links to its detail page in the row.
export function TicketAccessActions({ access, actions, context }: TicketAccessActionsProps) {
  const { busy, grant, reject, revoke } = actions;
  const isBusy = busy !== null;
  const isRow = context === "row";
  const size = isRow ? "small" : "default";

  if (access.status === "pending") {
    const isAmbiguous = access.candidates.length > 1;
    const chosen = isAmbiguous
      ? access.candidates.find((candidate) => getRowKey(candidate) === actions.choice)
      : access.candidates[0];
    const rejectLabel = `Reject request ${access.requestedNumber}`;

    return (
      <>
        <Button
          size={size}
          icon={CheckIcon}
          isLoading={busy === "grant"}
          disabled={isBusy || !chosen}
          onClick={() => void grant()}
          aria-label={chosen ? `Grant access to ${TYPE_NAMES[chosen.type]} ${chosen.number}` : "Grant access, choose a ticket first"}
          data-tooltip={chosen ? undefined : "Choose a ticket first"}
          data-tooltip-align={chosen ? undefined : "end"}
        >
          Grant
        </Button>
        {isRow ? (
          <Button.Icon
            size="small"
            icon={XIcon}
            isLoading={busy === "reject"}
            disabled={isBusy}
            onClick={() => void reject()}
            aria-label={rejectLabel}
            data-tooltip="Reject request"
            data-tooltip-align="end"
          />
        ) : (
          <Button icon={XIcon} isLoading={busy === "reject"} disabled={isBusy} onClick={() => void reject()}>
            Reject
          </Button>
        )}
      </>
    );
  }

  if (access.status !== "active" || !access.ticket) {
    return null;
  }

  // The spinner stays on the confirm button while revoking.
  const isConfirming = actions.isConfirming || busy === "revoke";
  const revokeLabel = `Revoke access to ${TYPE_NAMES[access.ticket.type]} ${access.ticket.number}`;

  return (
    <>
      {isRow && access.draftedAt && (
        <Button.Link href={`/ticket-access/${access.id}`} variant="primary" size="small" icon={PenLineIcon}>
          Check draft
        </Button.Link>
      )}
      {/* One button in every state, so the focus stays on it when it asks "Revoke?". */}
      <Button
        size={size}
        variant={isConfirming ? "danger" : "default"}
        icon={BanIcon}
        iconOnly={isRow && !isConfirming}
        isLoading={busy === "revoke"}
        disabled={isBusy}
        onClick={revoke}
        aria-label={isConfirming ? `Confirm: revoke access to ${access.ticket.number}` : isRow ? revokeLabel : undefined}
        data-tooltip={isRow && !isConfirming ? "Revoke access" : undefined}
        data-tooltip-align={isRow && !isConfirming ? "end" : undefined}
      >
        {isConfirming ? "Revoke?" : isRow ? undefined : "Revoke"}
      </Button>
    </>
  );
}
