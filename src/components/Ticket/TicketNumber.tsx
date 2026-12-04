import { ExternalLinkIcon } from "lucide-react";
import { Icon } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Ticket.module.css";

export type TicketNumberProps = {
  number: string | number;
  // Odoo URL; without it the number is plain text.
  href?: string;
  // Accessible name of the link, e.g. "Open HD 5218 in Odoo (new tab)".
  label?: string;
  className?: string;
  // Shown instead of the number, e.g. only the icon in a table cell.
  iconOnly?: boolean;
  // Tooltip of the link, e.g. "Open in Odoo" next to an icon only.
  tooltip?: string;
};

// Number of a ticket; as a link it opens Odoo in a new tab.
export function TicketNumber({ number, href, label, className, iconOnly, tooltip }: TicketNumberProps) {
  const classes = mergeClassName(styles.ticket__number, className);
  if (!href) return <span className={classes}>{number}</span>;

  return (
    <a className={classes} href={href} target="_blank" rel="noopener" aria-label={label} data-tooltip={tooltip}>
      {!iconOnly && number}
      <Icon icon={ExternalLinkIcon} />
    </a>
  );
}
