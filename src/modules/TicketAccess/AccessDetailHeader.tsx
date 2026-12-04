"use client";

import type { ReactNode } from "react";
import { Alert } from "@/components/Alert/Alert";
import { BackLink } from "@/components/BackLink/BackLink";
import { DetailHeader } from "@/components/DetailHeader/DetailHeader";
import type { TicketAccess } from "./access";
import { TicketAccessActions } from "./TicketAccessActions";
import { useAccessActions } from "./useAccessActions";

export type AccessDetailHeaderProps = {
  access: TicketAccess;
  // The large ticket cell, rendered on the server.
  ticket: ReactNode;
};

// The head of the detail page: back link, ticket, actions and an error below.
export function AccessDetailHeader({ access, ticket }: AccessDetailHeaderProps) {
  const actions = useAccessActions(access);

  return (
    <DetailHeader
      back={<BackLink href="/ticket-access">Back to the list</BackLink>}
      ticket={ticket}
      actions={<TicketAccessActions access={access} actions={actions} context="detail" />}
    >
      {actions.error && <Alert variant="error">{actions.error}</Alert>}
    </DetailHeader>
  );
}
