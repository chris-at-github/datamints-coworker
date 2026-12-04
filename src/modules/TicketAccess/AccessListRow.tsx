"use client";

import type { ReactNode } from "react";
import { Alert } from "@/components/Alert/Alert";
import { ListRow } from "@/components/ListRow/ListRow";
import type { TicketAccess } from "./access";
import { TicketAccessActions } from "./TicketAccessActions";
import { useAccessActions } from "./useAccessActions";

export type AccessListRowProps = {
  access: TicketAccess;
  // The ticket cell, rendered on the server.
  main: ReactNode;
  isChild?: boolean;
};

// One release in a card list: ticket cell, actions and an error below.
export function AccessListRow({ access, main, isChild }: AccessListRowProps) {
  const actions = useAccessActions(access);

  return (
    <ListRow
      main={main}
      isChild={isChild}
      actions={<TicketAccessActions access={access} actions={actions} context="row" />}
      full={actions.error ? <Alert variant="error">{actions.error}</Alert> : undefined}
    />
  );
}
