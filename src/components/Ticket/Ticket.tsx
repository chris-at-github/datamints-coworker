import Link from "next/link";
import type { ReactNode } from "react";
import { TicketBadge, type TicketType } from "@/components/TicketBadge/TicketBadge";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Ticket.module.css";

// small: in choices, options and child rows; default: in list rows; large: header of a detail page.
// Without a size the cell inherits the font size.
export type TicketSize = "small" | "default" | "large";

export type TicketProps = {
  // Badge in the first column; without it the cell has one column (team, project, ambiguous request).
  type?: TicketType;
  // "line" puts the badge in front of the title instead of its own column.
  badgePlacement?: "column" | "line";
  title: ReactNode;
  // Internal link of the title, e.g. the detail page.
  href?: string;
  // Element of the title when it is no link, e.g. "h1" in the large variant.
  titleAs?: "span" | "h1" | "h2" | "h3";
  // Language of the title; Odoo titles are German.
  titleLang?: string;
  // Number and project in the line below the title; the number is usually a TicketNumber.
  number?: ReactNode;
  project?: ReactNode;
  // Line with the last activity, e.g. a Live dot and relative times.
  activity?: ReactNode;
  // Extra information as small items, e.g. tags.
  meta?: ReactNode[];
  size?: TicketSize;
  // Finished entry: the title is not highlighted.
  isMuted?: boolean;
  // Spans instead of divs, so the cell may sit inside a button, e.g. an option of the Ticket Picker.
  isInline?: boolean;
  className?: string;
};

export function Ticket({
  type,
  badgePlacement = "column",
  title,
  href,
  titleAs: TitleTag = "span",
  titleLang,
  number,
  project,
  activity,
  meta,
  size,
  isMuted,
  isInline,
  className,
}: TicketProps) {
  const Box = isInline ? "span" : "div";
  const hasContext = Boolean(number) || Boolean(project);

  return (
    <Box
      className={mergeClassName(
        styles.ticket,
        size ? styles[`ticket--${size}`] : undefined,
        isMuted ? styles["ticket--muted"] : undefined,
        className,
      )}
    >
      {type && badgePlacement === "column" && (
        <span className={styles.ticket__type}>
          <TicketBadge type={type} />
        </span>
      )}
      <Box className={styles.ticket__line}>
        {type && badgePlacement === "line" && <TicketCellBadge type={type} />}
        {href ? (
          <Link className={styles.ticket__title} href={href} lang={titleLang}>
            {title}
          </Link>
        ) : (
          <TitleTag className={styles.ticket__title} lang={titleLang}>
            {title}
          </TitleTag>
        )}
      </Box>
      {hasContext && (
        <Box className={styles.ticket__context}>
          {number}
          {project && <span className={styles.ticket__project}>{project}</span>}
        </Box>
      )}
      {activity && <Box className={styles.ticket__activity}>{activity}</Box>}
      {meta && meta.length > 0 && (
        <Box className={styles.ticket__meta}>
          {meta.map((item, index) => (
            <span key={index} className={styles["ticket__meta-item"]}>
              {item}
            </span>
          ))}
        </Box>
      )}
    </Box>
  );
}

// Badge inside the title or meta line of a ticket, with the spacing of the cell.
export function TicketCellBadge({ type }: { type: TicketType }) {
  return <TicketBadge type={type} className={styles.ticket__badge} />;
}
