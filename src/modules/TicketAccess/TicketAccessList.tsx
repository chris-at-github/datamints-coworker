import { formatDateTime } from "@/lib/date";
import { ACCESS_STATUS_LABELS, type TicketAccess } from "./access";
import { AccessTicket } from "./AccessTicket";
import { NotificationPermission } from "./NotificationPermission";
import styles from "./TicketAccess.module.css";
import { TicketAccessActions } from "./TicketAccessActions";

export type TicketAccessListProps = {
  // Pending first, then active, then revoked; each group latest first.
  accesses: TicketAccess[];
};

const formatOptional = (isoString: string | null) => (isoString ? formatDateTime(isoString) : "–");

// Start of Ticket Access: all requests and releases with their actions.
export function TicketAccessList({ accesses }: TicketAccessListProps) {
  return (
    <section className={styles["ticket-access__section"]}>
      <NotificationPermission />
      {accesses.length === 0 ? (
        <p className={styles["ticket-access__empty"]}>
          No releases yet. Claude Code requests one with the tool ticket_access_request, e.g. when it finds a ticket
          number in a commit; it shows up here as pending.
        </p>
      ) : (
        <AccessTable accesses={accesses} />
      )}
    </section>
  );
}

function AccessTable({ accesses }: TicketAccessListProps) {
  return (
    <table className={styles["ticket-access__table"]}>
      <thead>
        <tr>
          <th scope="col" className={styles["ticket-access__fill"]}>
            Ticket
          </th>
          <th scope="col">Status</th>
          <th scope="col">Granted</th>
          <th scope="col">Last communication</th>
          <th scope="col">
            <span className="visually-hidden">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {accesses.map((access) => (
          <tr key={access.id}>
            <td className={styles["ticket-access__fill"]}>
              <AccessTicket access={access} linkToDetail />
            </td>
            <td>
              <span className={styles["ticket-access__status"]} data-status={access.status}>
                {ACCESS_STATUS_LABELS[access.status]}
              </span>
              {access.draftedAt && access.status === "active" && (
                <span className={styles["ticket-access__draft"]}> · Draft to check</span>
              )}
            </td>
            <td className={styles["ticket-access__date"]}>{formatOptional(access.grantedAt)}</td>
            <td className={styles["ticket-access__date"]}>{formatOptional(access.lastActivityAt)}</td>
            <td>
              <TicketAccessActions access={access} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
