import { FolderIcon, LifeBuoyIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Icon } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./TicketBadge.module.css";

// HD = helpdesk ticket, PR = project task.
export type TicketType = "helpdesk" | "project";

const TYPES = {
  helpdesk: { icon: LifeBuoyIcon, abbreviation: "HD", name: "Helpdesk ticket" },
  project: { icon: FolderIcon, abbreviation: "PR", name: "Project task" },
} as const;

// Short type before a ticket number, e.g. "HD 5218".
export const ticketTypeAbbreviation = (type: TicketType) => TYPES[type].abbreviation;

export type TicketBadgeProps = Omit<ComponentProps<"span">, "children"> & {
  type: TicketType;
};

// Icon and abbreviation; screen readers also get the full name of the type, the tooltip shows it.
export function TicketBadge({ type, className, ...props }: TicketBadgeProps) {
  const { icon, abbreviation, name } = TYPES[type];

  return (
    <span className={mergeClassName(styles["ticket-badge"], className)} data-tooltip={name} {...props}>
      <Icon icon={icon} />
      {abbreviation}
      <span className="visually-hidden"> ({name})</span>
    </span>
  );
}
