import type { Metadata } from "next";
import { connection } from "next/server";
import { TICKET_ACCESS_AREA } from "@/lib/areas";
import { readTicketUrlTemplates } from "@/lib/odoo";
import { TicketLinksProvider } from "@/modules/Timesheet/TicketLinks";

// A template only reaches the next level, so the pages below need their own.
export const metadata: Metadata = {
  title: { default: TICKET_ACCESS_AREA.name, template: "%s | Datamints Co-Worker" },
};

export default async function TicketAccessLayout({ children }: LayoutProps<"/ticket-access">) {
  // Renders on every request, so the ticket links come from the current environment, not the build.
  await connection();

  // Each page brings its own head: the overview a page header, a release its detail header.
  return <TicketLinksProvider templates={readTicketUrlTemplates()}>{children}</TicketLinksProvider>;
}
