import { ExternalLinkIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { IconLink } from "@/components/Button/IconLink";
import { TicketBadge, type TicketType } from "@/components/TicketBadge/TicketBadge";
import { mergeClassName } from "@/lib/class-names";
import styles from "./TicketSelect.module.css";

export type TicketSelectProps = Omit<ComponentProps<"button">, "children" | "title" | "type"> & {
  // Ticket: badge type, number and title. Team or project: tag instead of the badge.
  ticketType?: TicketType;
  tag?: ReactNode;
  number?: string;
  title?: string;
  // E.g. the project or the customer; not shown in the cell variant.
  context?: ReactNode;
  // Shown while nothing is chosen.
  placeholder?: string;
  // cell: without border in table cells; the full title is in the tooltip.
  variant?: "default" | "cell";
};

// Opens the ticket picker; label it with aria-labelledby (the field label and the button itself).
export function TicketSelect({
  ticketType,
  tag,
  number,
  title,
  context,
  placeholder = "Choose a ticket",
  variant = "default",
  className,
  ...props
}: TicketSelectProps) {
  const isCell = variant === "cell";
  const isEmpty = !number && !title;
  const badge = ticketType ? <TicketBadge type={ticketType} /> : tag;

  return (
    <button
      className={mergeClassName(styles["ticket-select"], isCell ? styles["ticket-select--cell"] : undefined, className)}
      type="button"
      data-tooltip={isCell && title ? title : undefined}
      data-tooltip-align={isCell && title ? "start" : undefined}
      {...props}
    >
      {isEmpty ? (
        <span className={styles["ticket-select__placeholder"]}>{placeholder}</span>
      ) : (
        <>
          <span className={styles["ticket-select__line"]}>
            {badge}
            {number && <span className={styles["ticket-select__number"]}>{number}</span>}
            {!isCell && title && <span className={styles["ticket-select__title"]}>{title}</span>}
          </span>
          {isCell && title && <span className={styles["ticket-select__title"]}>{title}</span>}
          {!isCell && context && <span className={styles["ticket-select__context"]}>{context}</span>}
        </>
      )}
    </button>
  );
}

export type TicketSelectFieldProps = ComponentProps<"div"> & {
  // Link to the record in Odoo, opens in a new tab.
  odooHref?: string;
  // E.g. "Open PR 4479 in Odoo (new tab)".
  odooLabel?: string;
};

// The TicketSelect as children, the link to Odoo next to it.
export function TicketSelectField({ odooHref, odooLabel, className, children, ...props }: TicketSelectFieldProps) {
  return (
    <div className={mergeClassName(styles["ticket-select-field"], className)} {...props}>
      {children}
      {odooHref && (
        <IconLink
          className={styles["ticket-select-field__link"]}
          icon={ExternalLinkIcon}
          href={odooHref}
          target="_blank"
          rel="noopener"
          aria-label={odooLabel ?? "Open in Odoo (new tab)"}
          data-tooltip="Open in Odoo"
          data-tooltip-align="end"
        />
      )}
    </div>
  );
}
