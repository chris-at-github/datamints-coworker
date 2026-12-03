import Link from "next/link";
import { mergeClassName } from "@/lib/class-names";
import { formatDateTime } from "@/lib/date";
import {
  ACCESS_STATUS_LABELS,
  type AccessLogEntry,
  MESSAGE_SENT_TOOL,
  type MessageDraft,
  STAGE_CHANGED_TOOL,
  type TicketAccess,
} from "./access";
import { AccessTicket } from "./AccessTicket";
import { MessageDraftPanel } from "./MessageDraftPanel";
import styles from "./TicketAccess.module.css";
import { TicketAccessActions } from "./TicketAccessActions";

export type TicketAccessDetailProps = {
  access: TicketAccess;
  // Latest call first.
  log: AccessLogEntry[];
  // The open customer message draft; null without one.
  draft: MessageDraft | null;
  // Links into Odoo per model with an "{id}" placeholder; no link without one.
  recordUrlTemplates?: Partial<Record<string, string>>;
};

// Text and screen reader label of the link per model; files are downloads.
const RECORD_LINKS: Record<string, { label: string; describe: (id: number) => string }> = {
  "mail.message": { label: "Note", describe: (id) => `Open note ${id} in Odoo (new tab)` },
  "project.task": { label: "Task", describe: (id) => `Open task ${id} in Odoo (new tab)` },
  "ir.attachment": { label: "File", describe: (id) => `Download file ${id} from Odoo` },
};

// The Odoo record a call created; posted notes, created tasks and attached
// files link to Odoo.
function CreatedRecord({ entry, recordUrlTemplates }: { entry: AccessLogEntry; recordUrlTemplates?: Partial<Record<string, string>> }) {
  if (!entry.odooRecordId) {
    return "–";
  }

  // A sent customer message is a mail.message like a note.
  const link = entry.tool === MESSAGE_SENT_TOOL ? { ...RECORD_LINKS[entry.odooModel], label: "Message" } : RECORD_LINKS[entry.odooModel];
  const template = recordUrlTemplates?.[entry.odooModel];

  if (!link || !template) {
    return `${entry.odooModel} ${entry.odooRecordId}`;
  }

  return (
    <a
      href={template.replaceAll("{id}", String(entry.odooRecordId))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={link.describe(entry.odooRecordId)}
    >
      {link.label} {entry.odooRecordId}
    </a>
  );
}

// One release with its dates, actions and the log of its MCP calls.
export function TicketAccessDetail({ access, log, draft, recordUrlTemplates }: TicketAccessDetailProps) {
  return (
    <div className={styles["ticket-access__detail"]}>
      <p>
        <Link href="/ticket-access">Back to the list</Link>
      </p>
      <section className={styles["ticket-access__section"]}>
        <h2 className="display display--layout-2">Release</h2>
        <dl className={styles["ticket-access__summary"]}>
          <dt>Ticket</dt>
          <dd>
            <AccessTicket access={access} />
          </dd>
          <dt>Status</dt>
          <dd>
            <span className={styles["ticket-access__status"]} data-status={access.status}>
              {ACCESS_STATUS_LABELS[access.status]}
            </span>
          </dd>
          <dt>Requested as</dt>
          <dd>{access.requestedNumber}</dd>
          <dt>Requested</dt>
          <dd>{formatDateTime(access.requestedAt)}</dd>
          {access.grantedAt && (
            <>
              <dt>Granted</dt>
              <dd>{formatDateTime(access.grantedAt)}</dd>
            </>
          )}
          {access.revokedAt && (
            <>
              <dt>Revoked</dt>
              <dd>{formatDateTime(access.revokedAt)}</dd>
            </>
          )}
          <dt>Last communication</dt>
          <dd>{access.lastActivityAt ? formatDateTime(access.lastActivityAt) : "–"}</dd>
        </dl>
        <TicketAccessActions access={access} />
      </section>
      {draft && access.status === "active" && (
        <section className={styles["ticket-access__section"]}>
          <h2 className="display display--layout-2">Customer message</h2>
          <MessageDraftPanel key={draft.draftedAt} accessId={access.id} draft={draft} />
        </section>
      )}
      <section className={styles["ticket-access__section"]}>
        <h2 className="display display--layout-2">Log</h2>
        {log.length === 0 ? (
          <p className={styles["ticket-access__empty"]}>Claude Code has not used this release yet.</p>
        ) : (
          <table className={styles["ticket-access__table"]}>
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Tool</th>
                <th scope="col">Result</th>
                <th scope="col">Created in Odoo</th>
                <th scope="col" className={styles["ticket-access__fill"]}>
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              {log.map((entry) => (
                <tr key={entry.id}>
                  <td className={styles["ticket-access__date"]}>{formatDateTime(entry.createdAt)}</td>
                  <td>{[MESSAGE_SENT_TOOL, STAGE_CHANGED_TOOL].includes(entry.tool) ? entry.tool : <code>{entry.tool}</code>}</td>
                  <td>{entry.ok ? "OK" : "Failed"}</td>
                  <td>
                    <CreatedRecord entry={entry} recordUrlTemplates={recordUrlTemplates} />
                  </td>
                  <td className={mergeClassName(styles["ticket-access__fill"], entry.error ? styles["ticket-access__error"] : undefined)}>
                    {entry.error || entry.detail || "–"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
