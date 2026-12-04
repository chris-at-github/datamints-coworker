"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Alert } from "@/components/Alert/Alert";
import { ListRow } from "@/components/ListRow/ListRow";
import type { TicketAccess } from "./access";
import { AccessChoiceGroup } from "./AccessChoiceGroup";
import { useAccessFlash } from "./AccessFlash";
import { TicketAccessActions } from "./TicketAccessActions";
import { useAccessActions } from "./useAccessActions";

export type AccessListRowProps = {
  access: TicketAccess;
  // The ticket cell, rendered on the server.
  main: ReactNode;
  isChild?: boolean;
};

// One release in a card list: ticket cell, actions, the tickets of an ambiguous number and an error below.
export function AccessListRow({ access, main, isChild }: AccessListRowProps) {
  const actions = useAccessActions(access);
  const isChoosing = access.status === "pending" && access.candidates.length > 1;
  const isFlashing = useAccessFlash().flashId === access.id;
  const row = useRef<HTMLDivElement>(null);

  // A granted release moved to "Active"; show where it went.
  useEffect(() => {
    if (isFlashing) {
      row.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [isFlashing]);

  return (
    <ListRow
      ref={row}
      main={main}
      isFlashing={isFlashing}
      isChild={isChild}
      actions={<TicketAccessActions access={access} actions={actions} context="row" />}
      full={[
        isChoosing && (
          <AccessChoiceGroup access={access} value={actions.choice} onChange={actions.choose} disabled={actions.busy !== null} />
        ),
        actions.error && <Alert variant="error">{actions.error}</Alert>,
      ]}
    />
  );
}
