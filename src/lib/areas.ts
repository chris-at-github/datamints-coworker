import { ClockIcon, HammerIcon, KeyRoundIcon } from "lucide-react";
import type { IconComponent } from "@/components/Icon/Icon";

// A tool of the Co-Worker with its own route; used by the app shell, the start
// page and the logo header of the tool.
export type Area = {
  name: string;
  path: string;
  icon: IconComponent;
  description: string;
};

export const TIMESHEET_AREA: Area = {
  name: "Timesheet",
  path: "/timesheet",
  icon: ClockIcon,
  description: "Record your working time, review the booking texts with AI and transfer them to Odoo.",
};

export const TICKET_FORGE_AREA: Area = {
  name: "Ticket Forge",
  path: "/ticket-forge",
  icon: HammerIcon,
  description: "Turn customer requirements from meeting notes or emails into Odoo tickets.",
};

export const TICKET_ACCESS_AREA: Area = {
  name: "Ticket Access",
  path: "/ticket-access",
  icon: KeyRoundIcon,
  description: "Release single Odoo tickets for Claude Code and see what it did with them.",
};

// Groups of the navigation, each with a label.
export const AREA_GROUPS: { name: string; areas: Area[] }[] = [
  { name: "Time", areas: [TIMESHEET_AREA] },
  { name: "Tickets", areas: [TICKET_FORGE_AREA, TICKET_ACCESS_AREA] },
];

export const AREAS = AREA_GROUPS.flatMap((group) => group.areas);

// The area of a path, including its sub routes.
export function isAreaActive(area: Area, pathname: string): boolean {
  return pathname === area.path || pathname.startsWith(`${area.path}/`);
}
