"use client";

import { BanIcon, CheckIcon, PenLineIcon, XIcon } from "lucide-react";
import { Button } from "@/components/Button";
import { getRowKey } from "@/modules/TicketPicker/tickets";
import type { TicketAccess } from "./access";
import type { useAccessActions } from "./useAccessActions";

const TYPE_NAMES = { helpdesk: "helpdesk ticket", project: "project task" } as const;
const TYPE_ABBREVIATIONS = { helpdesk: "HD", project: "PR" } as const;

export type TicketAccessActionsProps = {
  access: TicketAccess;
  actions: ReturnType<typeof useAccessActions>;
  // row: small buttons, icon only for reject and revoke; detail: buttons with text.
  context: "row" | "detail";
};

// Grant (one button per matching ticket if the number is ambiguous), reject or revoke;
// a release with a draft links to its detail page in the row.
export function TicketAccessActions({ access, actions, context }: TicketAccessActionsProps) {
  const { busy, grant, reject, revoke } = actions;
  const isBusy = busy !== null;
  const isRow = context === "row";
  const size = isRow ? "small" : "default";

  if (access.status === "pending") {
    const isAmbiguous = access.candidates.length > 1;
    const rejectLabel = `Reject request ${access.requestedNumber}`;

    return (
      <>
        {isAmbiguous ? (
          access.candidates.map((candidate) => (
            <Button
              key={getRowKey(candidate)}
              size={size}
              icon={CheckIcon}
              isLoading={busy === "grant"}
              disabled={isBusy}
              onClick={() => void grant(getRowKey(candidate))}
            >
              Grant {TYPE_ABBREVIATIONS[candidate.type]} {candidate.number}
            </Button>
          ))
        ) : (
          <Button size={size} icon={CheckIcon} isLoading={busy === "grant"} disabled={isBusy} onClick={() => void grant()}>
            Grant
          </Button>
        )}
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

  const revokeLabel = `Revoke access to ${TYPE_NAMES[access.ticket.type]} ${access.ticket.number}`;

  return (
    <>
      {isRow && access.draftedAt && (
        <Button.Link href={`/ticket-access/${access.id}`} variant="primary" size="small" icon={PenLineIcon}>
          Check draft
        </Button.Link>
      )}
      {isRow ? (
        <Button.Icon
          size="small"
          icon={BanIcon}
          isLoading={busy === "revoke"}
          disabled={isBusy}
          onClick={() => void revoke()}
          aria-label={revokeLabel}
          data-tooltip="Revoke access"
          data-tooltip-align="end"
        />
      ) : (
        <Button icon={BanIcon} isLoading={busy === "revoke"} disabled={isBusy} onClick={() => void revoke()}>
          Revoke
        </Button>
      )}
    </>
  );
}
