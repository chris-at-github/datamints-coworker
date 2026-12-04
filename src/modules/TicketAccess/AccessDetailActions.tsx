"use client";

import { Alert } from "@/components/Alert/Alert";
import type { TicketAccess } from "./access";
import { TicketAccessActions } from "./TicketAccessActions";
import { useAccessActions } from "./useAccessActions";

// The actions of a release on its detail page, with an error below.
export function AccessDetailActions({ access }: { access: TicketAccess }) {
  const actions = useAccessActions(access);

  return (
    <>
      <TicketAccessActions access={access} actions={actions} context="detail" />
      {actions.error && <Alert variant="error">{actions.error}</Alert>}
    </>
  );
}
